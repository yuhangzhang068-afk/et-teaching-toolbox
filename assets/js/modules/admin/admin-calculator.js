/*
 * 《ET创新实验》教学工具箱 · 教师端数据管理工具
 * Copyright © 2026 Zhang Yuhang (张宇航). SPDX-License-Identifier: MIT
 * admin-calculator.js — 指标计算（支持的公式类型实现）
 *
 * 支持的 formulaType：
 *   sum              — 原始求和
 *   mean             — 平均值
 *   sum_scaled       — 求和后线性缩放到 outputScale
 *   weighted_sum     — 加权求和
 *   weighted_sum_scaled — 加权求和后缩放
 *   reverse_sum_scaled  — 含反向计分，再缩放
 *   threshold_binary — 按阈值生成 0/1（可选扩展）
 *
 * 注意：不使用 eval，所有计算均为显式运算。
 */

"use strict";

import { SUPPORTED_FORMULA_TYPES } from "./admin-core.js";

// ── 辅助 ───────────────────────────────────────────────────────────────────────

function getQuestionScore(sample, questionKey) {
  const v = sample[questionKey];
  if (v === null || v === undefined || v === "") return null;
  const n = parseFloat(v);
  return Number.isFinite(n) ? n : null;
}

/**
 * 计算单个指标
 * @param {Record<string,any>} sample - 问卷数据行（已合并 className/group 等字段）
 * @param {object} indexCfg - 单个指标配置
 * @param {Record<string,{minScore,maxScore}>} questionConfig
 * @returns {{ raw: number|null, scaled: number|null, error: string|null }}
 */
export function computeIndex(sample, indexCfg, questionConfig) {
  const {
    indexKey,
    formulaType,
    sourceQuestions,
    weights,
    reverseQuestions = [],
    outputScale = 100,
  } = indexCfg;

  if (!SUPPORTED_FORMULA_TYPES.includes(formulaType)) {
    return { raw: null, scaled: null, error: `不支持的公式类型：${formulaType}` };
  }

  if (!sourceQuestions || sourceQuestions.length === 0) {
    return { raw: null, scaled: null, error: "sourceQuestions 为空" };
  }

  const reverseSet = new Set(reverseQuestions || []);

  // 提取各题原始分，并应用反向计分
  const scores = sourceQuestions.map((qk) => {
    const raw = getQuestionScore(sample, qk);
    if (raw === null) return null;
    if (reverseSet.has(qk)) {
      const cfg = questionConfig[qk];
      const maxScore = cfg?.maxScore ?? 4;
      const minScore = cfg?.minScore ?? 0;
      return minScore + maxScore - raw; // 反向计分：reversed = min + max - raw
    }
    return raw;
  });

  // 如果有 null（缺失），判断是否全部缺失
  const allNull = scores.every((s) => s === null);
  if (allNull) return { raw: null, scaled: null, error: "所有题目均缺失" };

  // 用 0 填充缺失值（或可改为跳过）
  const hasNull = scores.some((s) => s === null);

  // 计算 maxPossible（用于缩放）
  const maxPerQuestion = sourceQuestions.map((qk) => {
    const cfg = questionConfig[qk];
    return cfg?.maxScore ?? 4;
  });

  let raw = null;
  let scaled = null;
  let error = null;

  if (formulaType === "sum") {
    raw = scores.reduce((acc, s) => acc + (s ?? 0), 0);
    scaled = raw;

  } else if (formulaType === "mean") {
    const valid = scores.filter((s) => s !== null);
    raw = valid.length > 0 ? valid.reduce((a, b) => a + b, 0) / valid.length : null;
    scaled = raw;

  } else if (formulaType === "sum_scaled") {
    const sumRaw = scores.reduce((acc, s) => acc + (s ?? 0), 0);
    const maxPossible = maxPerQuestion.reduce((a, b) => a + b, 0);
    raw = sumRaw;
    scaled = maxPossible > 0 ? (sumRaw / maxPossible) * outputScale : null;

  } else if (formulaType === "weighted_sum") {
    if (!weights || weights.length !== scores.length) {
      return { raw: null, scaled: null, error: "weights 数量与 sourceQuestions 不匹配" };
    }
    raw = scores.reduce((acc, s, i) => acc + (s ?? 0) * weights[i], 0);
    scaled = raw;

  } else if (formulaType === "weighted_sum_scaled") {
    if (!weights || weights.length !== scores.length) {
      return { raw: null, scaled: null, error: "weights 数量与 sourceQuestions 不匹配" };
    }
    raw = scores.reduce((acc, s, i) => acc + (s ?? 0) * weights[i], 0);
    const maxWeightedSum = maxPerQuestion.reduce((acc, m, i) => acc + m * weights[i], 0);
    scaled = maxWeightedSum > 0 ? (raw / maxWeightedSum) * outputScale : null;

  } else if (formulaType === "reverse_sum_scaled") {
    // 含反向计分后按 sum_scaled 处理（反向计分已在上方处理）
    const sumRaw = scores.reduce((acc, s) => acc + (s ?? 0), 0);
    const maxPossible = maxPerQuestion.reduce((a, b) => a + b, 0);
    raw = sumRaw;
    scaled = maxPossible > 0 ? (sumRaw / maxPossible) * outputScale : null;

  } else if (formulaType === "threshold_binary") {
    // threshold_binary：sourceQuestions 只有一个，按 outputScale 的一半为阈值
    const v = scores[0];
    raw = v;
    const threshold = outputScale / 2;
    scaled = v !== null ? (v >= threshold ? 1 : 0) : null;

  } else {
    return { raw: null, scaled: null, error: `未实现的公式类型：${formulaType}` };
  }

  // 四舍五入到 4 位小数
  if (scaled !== null && Number.isFinite(scaled)) {
    scaled = Math.round(scaled * 10000) / 10000;
  }

  return { raw, scaled, error: hasNull && raw !== null ? "部分题目缺失（已以0填充）" : null };
}

/**
 * 对所有合并样本计算所有指标，返回每个样本追加了指标字段的新对象
 * @param {Array<Record<string,any>>} samples - 合并后的问卷+学生数据
 * @param {Record<string,object>} indexConfig
 * @param {Record<string,object>} questionConfig
 * @returns {{ enrichedSamples: Array, calcErrors: Array }}
 */
export function computeAllIndices(samples, indexConfig, questionConfig) {
  const enrichedSamples = [];
  const calcErrors = [];

  for (const sample of samples) {
    const enriched = { ...sample };

    for (const [indexKey, indexCfg] of Object.entries(indexConfig)) {
      const result = computeIndex(sample, indexCfg, questionConfig);

      // 写入 _raw 和 scaled 字段
      enriched[`${indexKey}_raw`] = result.raw;
      enriched[indexKey] = result.scaled;

      if (result.error) {
        calcErrors.push({
          id: sample.id,
          indexKey,
          error: result.error,
        });
      }
    }

    enrichedSamples.push(enriched);
  }

  return { enrichedSamples, calcErrors };
}

/**
 * 将问卷数据与学生名单合并，以学生名单为准
 * @param {Array} students
 * @param {Array} questionnaireData
 * @returns {Array} merged samples
 */
export function mergeSamplesWithQuestionnaire(students, questionnaireData) {
  const qMap = {};
  for (const q of questionnaireData) {
    if (q.id) qMap[q.id] = q;
  }

  return students.map((stu) => {
    const q = qMap[stu.id] || {};
    return {
      id: stu.id,
      className: stu.className,
      group: stu.group,
      memberRank: stu.memberRank,
      ...q,
      // 覆盖确保学生名单字段优先
      id: stu.id,
      className: stu.className,
      group: stu.group,
      memberRank: stu.memberRank,
    };
  });
}

/**
 * 将胶图数据合并到样本中
 * @param {Array} samples - enrichedSamples（已含指标值）
 * @param {Array} gelData - parseGelMatrix 的输出
 * @returns {Array} final samples
 */
export function mergeGelData(samples, gelData) {
  const gelMap = {};
  for (const g of gelData) {
    if (g.id) gelMap[g.id] = g;
  }

  return samples.map((s) => {
    const gel = gelMap[s.id] || {};
    const gelFields = {};
    for (const [k, v] of Object.entries(gel)) {
      if (k.startsWith("gel_")) {
        // 将 __UNRECOGNIZED__ 值替换为 null（校验阶段已报错）
        gelFields[k] = (typeof v === "string" && v.startsWith("__UNRECOGNIZED__")) ? null : v;
      }
    }
    return { ...s, ...gelFields };
  });
}
