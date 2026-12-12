/*
 * 《ET创新实验》教学工具箱 · 教师端数据管理工具
 * Copyright © 2026 Zhang Yuhang (张宇航). SPDX-License-Identifier: MIT
 * admin-validator.js — 数据校验（学生、问卷、胶图、指标配置）
 */

"use strict";

import { SUPPORTED_FORMULA_TYPES } from "./admin-core.js";

const SUPPORTED_MERGE_STATUSES = ["direct_merge", "manual_confirm", "never_merge"];

// ── 校验结果构造 ────────────────────────────────────────────────────────────────

function err(code, msg, detail = null) {
  return { level: "error", code, msg, detail };
}
function warn(code, msg, detail = null) {
  return { level: "warning", code, msg, detail };
}
function info(code, msg, detail = null) {
  return { level: "info", code, msg, detail };
}

// ── 数据集兼容元数据校验 ────────────────────────────────────────────────────

export function validateCourseConfig(courseConfig) {
  const errors = [], warnings = [], infos = [];
  const required = ["datasetId", "datasetVersion", "courseYear", "compatibleGroup"];
  const missing = required.filter((key) => !String(courseConfig?.[key] ?? "").trim());
  if (missing.length > 0) {
    warnings.push(warn("CFG_DATASET_META", `course_config 未填写跨年度兼容字段：${missing.join("、")}。这些字段不影响本次数据生成，但兼容性报告中对应变量会标记为 manual_confirm。`));
  }
  infos.push(info(
    "CFG_DATASET_SUMMARY",
    `数据集：${courseConfig?.datasetId || "未填写"} / ${courseConfig?.datasetVersion || "未填写"} / ${courseConfig?.courseYear || courseConfig?.year || "未填写"}。`
  ));
  return { errors, warnings, infos };
}

function validateMergeStrategy(value, scope, key, errors) {
  const strategy = String(value || "manual_confirm").trim();
  if (!SUPPORTED_MERGE_STATUSES.includes(strategy)) {
    errors.push(err("META_MERGE_STRATEGY", `${scope} ${key} 的 mergeStrategy="${strategy}" 不合法，应为 ${SUPPORTED_MERGE_STATUSES.join(" / ")}。`));
  }
}

// ── 学生名单校验 ──────────────────────────────────────────────────────────────

/**
 * @param {Array} students - parseStudents 的输出
 * @returns {{errors, warnings, infos}}
 */
export function validateStudents(students) {
  const errors = [], warnings = [], infos = [];

  if (!students || students.length === 0) {
    errors.push(err("STU_EMPTY", "学生名单为空，请检查是否选择了正确的 Sheet 和表头行。"));
    return { errors, warnings, infos };
  }

  // id 不能为空
  const emptyId = students.filter((s) => !s.id);
  if (emptyId.length > 0) {
    errors.push(err("STU_ID_EMPTY", `${emptyId.length} 行 id（匿名编码）为空。`, emptyId.map((s) => `第${s._rowIndex}行`).join("、")));
  }

  // id 重复
  const idCounts = {};
  students.forEach((s) => { if (s.id) idCounts[s.id] = (idCounts[s.id] || 0) + 1; });
  const duplicateIds = Object.entries(idCounts).filter(([, n]) => n > 1).map(([id]) => id);
  if (duplicateIds.length > 0) {
    errors.push(err("STU_ID_DUP", `存在重复的匿名编码：${duplicateIds.join("、")}。`));
  }

  // className 不能为空
  const emptyClass = students.filter((s) => !s.className);
  if (emptyClass.length > 0) {
    errors.push(err("STU_CLASS_EMPTY", `${emptyClass.length} 行 className（班级）为空。`, emptyClass.map((s) => `第${s._rowIndex}行 id=${s.id}`).join("、")));
  }

  // group 不能为空
  const emptyGroup = students.filter((s) => !s.group);
  if (emptyGroup.length > 0) {
    errors.push(err("STU_GROUP_EMPTY", `${emptyGroup.length} 行 group（组号）为空。`, emptyGroup.map((s) => `第${s._rowIndex}行 id=${s.id}`).join("、")));
  }

  // memberRank 格式检查（S1、S2……，允许不同组人数）
  const rankPattern = /^[Ss]\d+$/;
  const badRank = students.filter((s) => s.memberRank && !rankPattern.test(s.memberRank));
  if (badRank.length > 0) {
    warnings.push(warn("STU_RANK_FMT", `${badRank.length} 行 memberRank 格式不符合 S+正整数（如 S1、S5）规范。`, badRank.map((s) => `第${s._rowIndex}行 id=${s.id} rank=${s.memberRank}`).join("、")));
  }

  // 每班人数统计
  const classCounts = {};
  students.forEach((s) => {
    if (s.className) classCounts[s.className] = (classCounts[s.className] || 0) + 1;
  });
  infos.push(info("STU_CLASS_SUMMARY", `检测到 ${Object.keys(classCounts).length} 个班级：` + Object.entries(classCounts).map(([c, n]) => `${c}（${n}人）`).join("、") + "。"));

  // 每组人数检查
  const groupCounts = {};
  students.forEach((s) => {
    if (s.className && s.group) {
      const key = `${s.className}-${s.group}`;
      groupCounts[key] = (groupCounts[key] || 0) + 1;
    }
  });
  const abnormalGroups = Object.entries(groupCounts).filter(([, n]) => n < 2 || n > 6);
  if (abnormalGroups.length > 0) {
    warnings.push(warn("STU_GROUP_SIZE", `以下组的人数异常（正常应为 2–6 人）：${abnormalGroups.map(([k, n]) => `${k}（${n}人）`).join("、")}。`));
  }

  infos.push(info("STU_TOTAL", `学生名单共 ${students.length} 人。`));
  return { errors, warnings, infos };
}

// ── 问卷数据校验 ─────────────────────────────────────────────────────────────

/**
 * @param {Array} qData - parseQuestionnaireData 的输出
 * @param {string[]} questionCols - 实际检测到的题目列
 * @param {Record<string,{minScore,maxScore}>} questionConfig
 * @param {Set<string>} validIds - 学生名单中已知的 id 集合
 */
export function validateQuestionnaire(qData, questionCols, questionConfig, validIds) {
  const errors = [], warnings = [], infos = [];

  if (!qData || qData.length === 0) {
    errors.push(err("QD_EMPTY", "问卷数据为空，请检查 Sheet 选择和表头行。"));
    return { errors, warnings, infos };
  }

  // id 是否重复
  const idCounts = {};
  qData.forEach((r) => { if (r.id) idCounts[r.id] = (idCounts[r.id] || 0) + 1; });
  const dupIds = Object.keys(idCounts).filter((id) => idCounts[id] > 1);
  if (dupIds.length > 0) {
    errors.push(err("QD_ID_DUP", `问卷数据中存在重复 id：${dupIds.join("、")}。`));
  }

  // id 是否能在学生名单中找到
  if (validIds && validIds.size > 0) {
    const notInStudents = qData.filter((r) => r.id && !validIds.has(r.id));
    if (notInStudents.length > 0) {
      errors.push(err("QD_ID_NOT_IN_STU", `${notInStudents.length} 条问卷记录的 id 在学生名单中找不到：${notInStudents.slice(0, 5).map((r) => r.id).join("、")}${notInStudents.length > 5 ? "…" : ""}。`));
    }
    const inStuNotInQ = [...validIds].filter((id) => !idCounts[id]);
    if (inStuNotInQ.length > 0) {
      warnings.push(warn("QD_STU_NOT_IN_Q", `${inStuNotInQ.length} 名学生在问卷数据中没有对应记录（可能正常，如部分班级不在本次导入中）。`));
    }
  }

  // 检查每道题的分值范围
  let outOfRangeCount = 0;
  const outOfRangeExamples = [];
  for (const row of qData) {
    for (const col of questionCols) {
      const v = row[col];
      const cfg = questionConfig[col];
      if (cfg && v !== null && v !== undefined && v !== "") {
        const n = parseFloat(v);
        if (Number.isFinite(n) && (n < cfg.minScore || n > cfg.maxScore)) {
          outOfRangeCount++;
          if (outOfRangeExamples.length < 5) {
            outOfRangeExamples.push(`id=${row.id} ${col}=${v}（应在${cfg.minScore}–${cfg.maxScore}）`);
          }
        }
      }
      // 检查空值
      if (v === null || v === undefined || v === "" || (typeof v === "number" && !Number.isFinite(v))) {
        // 只作为警告，不报错
      }
    }
  }
  if (outOfRangeCount > 0) {
    errors.push(err("QD_SCORE_RANGE", `${outOfRangeCount} 处问卷分值超出 minScore/maxScore 范围。示例：${outOfRangeExamples.join("；")}。`));
  }

  // 检查缺失值
  let missingCount = 0;
  for (const row of qData) {
    for (const col of questionCols) {
      const v = row[col];
      if (v === null || v === undefined || v === "" || (typeof v === "number" && !Number.isFinite(v))) {
        missingCount++;
      }
    }
  }
  if (missingCount > 0) {
    warnings.push(warn("QD_MISSING", `问卷数据中共有 ${missingCount} 处缺失值。缺失题目将被赋值为 null，不参与指标计算（该样本该指标为 NaN）。`));
  }

  infos.push(info("QD_SUMMARY", `问卷数据共 ${qData.length} 条，包含题目列：${questionCols.join("、")}。`));

  for (const [key, cfg] of Object.entries(questionConfig || {})) {
    if (!cfg.conceptId) {
      warnings.push(warn("QCFG_CONCEPT_ID", `题目 ${key} 缺少 conceptId，跨年度兼容性报告会标记为 manual_confirm。`));
    }
    validateMergeStrategy(cfg.mergeStrategy, "题目", key, errors);
  }
  return { errors, warnings, infos };
}

// ── 指标配置校验 ─────────────────────────────────────────────────────────────

/**
 * @param {Record<string,object>} indexConfig
 * @param {string[]} availableQuestionKeys - question_config 中存在的题目键
 */
export function validateIndexConfig(indexConfig, availableQuestionKeys) {
  const errors = [], warnings = [], infos = [];

  if (!indexConfig || Object.keys(indexConfig).length === 0) {
    errors.push(err("IDX_EMPTY", "指标配置为空。"));
    return { errors, warnings, infos };
  }

  const qKeySet = new Set(availableQuestionKeys);

  for (const [key, cfg] of Object.entries(indexConfig)) {
    // formulaType 合法性
    if (!SUPPORTED_FORMULA_TYPES.includes(cfg.formulaType)) {
      errors.push(err("IDX_FORMULA", `指标 ${key} 的 formulaType="${cfg.formulaType}" 不受支持。支持：${SUPPORTED_FORMULA_TYPES.join("、")}。`));
    }

    // sourceQuestions 存在性
    if (!cfg.sourceQuestions || cfg.sourceQuestions.length === 0) {
      errors.push(err("IDX_NO_SRC", `指标 ${key} 的 sourceQuestions 为空。`));
    } else {
      const missing = cfg.sourceQuestions.filter((q) => !qKeySet.has(q));
      if (missing.length > 0) {
        errors.push(err("IDX_SRC_MISSING", `指标 ${key} 的 sourceQuestions 中不存在的题目：${missing.join("、")}。`));
      }
    }

    // weights 数量
    if (["weighted_sum", "weighted_sum_scaled"].includes(cfg.formulaType)) {
      if (!cfg.weights || cfg.weights.length === 0) {
        errors.push(err("IDX_WEIGHTS_EMPTY", `指标 ${key} 使用 ${cfg.formulaType}，但 weights 为空。`));
      } else if (cfg.weights.length !== cfg.sourceQuestions.length) {
        errors.push(err("IDX_WEIGHTS_MISMATCH", `指标 ${key} 的 weights 数量（${cfg.weights.length}）与 sourceQuestions 数量（${cfg.sourceQuestions.length}）不一致。`));
      }
    }

    // reverseQuestions 属于 sourceQuestions
    if (cfg.reverseQuestions && cfg.reverseQuestions.length > 0) {
      const srcSet = new Set(cfg.sourceQuestions || []);
      const invalidReverse = cfg.reverseQuestions.filter((q) => !srcSet.has(q));
      if (invalidReverse.length > 0) {
        errors.push(err("IDX_REVERSE_INVALID", `指标 ${key} 的 reverseQuestions 中不属于 sourceQuestions 的题目：${invalidReverse.join("、")}。`));
      }
    }

    // outputScale 必须是正数
    if (cfg.outputScale !== null && !Number.isFinite(cfg.outputScale)) {
      errors.push(err("IDX_OUTPUT_SCALE", `指标 ${key} 的 outputScale 不是有效数字。`));
    }

    if (!cfg.indexConceptId) {
      warnings.push(warn("IDX_CONCEPT_ID", `指标 ${key} 缺少 indexConceptId，跨年度兼容性报告会标记为 manual_confirm。`));
    }
    validateMergeStrategy(cfg.mergeStrategy, "指标", key, errors);
  }

  infos.push(info("IDX_SUMMARY", `指标配置共 ${Object.keys(indexConfig).length} 个：${Object.keys(indexConfig).join("、")}。`));
  return { errors, warnings, infos };
}

// ── 胶图数据校验 ─────────────────────────────────────────────────────────────

/**
 * @param {Array} gelData - parseGelMatrix 的输出
 * @param {Record<string,object>} targetConfig
 * @param {Set<string>} validIds
 */
export function validateGelMatrix(gelData, targetConfig, validIds) {
  const errors = [], warnings = [], infos = [];

  if (!gelData || gelData.length === 0) {
    warnings.push(warn("GEL_EMPTY", "胶图矩阵数据为空（如本次不导入胶图数据，可忽略此警告）。"));
    return { errors, warnings, infos };
  }

  // 检查 resultColumn 是否在胶图数据中
  // （这部分在 parser 层面已经做了 resultColumn→gelKey 映射，这里检查 gelKey 是否出现在数据中）
  const gelKeys = Object.keys(targetConfig);
  const sampleGelKeys = gelData.length > 0 ? Object.keys(gelData[0]).filter((k) => k.startsWith("gel_")) : [];
  for (const [targetKey, cfg] of Object.entries(targetConfig)) {
    if (!sampleGelKeys.includes(targetKey)) {
      warnings.push(warn("GEL_COL_MISSING", `target_config 中 ${targetKey}（resultColumn=${cfg.resultColumn}）在胶图矩阵中未找到对应列。`));
    }
    if (!cfg.targetConceptId || !cfg.dataType || !cfg.detectionMethod || !cfg.positiveNegativeRule) {
      warnings.push(warn("GEL_TARGET_META", `${targetKey} 缺少 targetConceptId/dataType/detectionMethod/positiveNegativeRule 中的部分字段，跨年度兼容性报告会标记为 manual_confirm。`));
    }
    validateMergeStrategy(cfg.mergeStrategy, "菌种", targetKey, errors);
  }

  // 无法识别的胶图值
  const unrecognized = [];
  for (const row of gelData) {
    for (const k of Object.keys(row)) {
      if (k.startsWith("gel_") && typeof row[k] === "string" && row[k].startsWith("__UNRECOGNIZED__")) {
        const rawVal = row[k].replace("__UNRECOGNIZED__:", "");
        unrecognized.push({ id: row.id, field: k, rawVal });
      }
    }
  }
  if (unrecognized.length > 0) {
    errors.push(err("GEL_BAD_VALUE", `${unrecognized.length} 处胶图值无法识别（既不是阳性也不是阴性）。示例：${unrecognized.slice(0, 5).map((x) => `id=${x.id} ${x.field}="${x.rawVal}"`).join("；")}。`));
  }

  // id 在学生名单中找不到
  if (validIds && validIds.size > 0) {
    const notInStudents = gelData.filter((r) => r.id && !validIds.has(r.id));
    if (notInStudents.length > 0) {
      errors.push(err("GEL_ID_NOT_IN_STU", `${notInStudents.length} 条胶图记录的 id 在学生名单中找不到：${notInStudents.slice(0, 5).map((r) => r.id).join("、")}${notInStudents.length > 5 ? "…" : ""}。`));
    }
  }

  // 胶图阳性统计
  const positiveStats = {};
  for (const row of gelData) {
    for (const k of Object.keys(row)) {
      if (k.startsWith("gel_") && row[k] === 1) {
        positiveStats[k] = (positiveStats[k] || 0) + 1;
      }
    }
  }
  const statStr = Object.entries(positiveStats).map(([k, n]) => `${k}：${n}/${gelData.length}（${Math.round(n / gelData.length * 100)}%）`).join("；");
  infos.push(info("GEL_POSITIVE_STATS", `胶图阳性统计（基于当前导入 ${gelData.length} 条）：${statStr || "暂无阳性记录"}。`));

  return { errors, warnings, infos };
}

// ── 汇总 ─────────────────────────────────────────────────────────────────────

export function runAllValidation(parsed) {
  const { courseConfig, students, questionnaireData, gelData, questionConfig, indexConfig, targetConfig, questionCols } = parsed;
  const validIds = new Set((students || []).map((s) => s.id).filter(Boolean));
  const qKeys = Object.keys(questionConfig || {});

  const cfgResult  = validateCourseConfig(courseConfig || {});
  const stuResult  = validateStudents(students || []);
  const qdResult   = validateQuestionnaire(questionnaireData || [], questionCols || [], questionConfig || {}, validIds);
  const idxResult  = validateIndexConfig(indexConfig || {}, qKeys);
  const gelResult  = validateGelMatrix(gelData || [], targetConfig || {}, validIds);

  const allErrors   = [...cfgResult.errors,   ...stuResult.errors,   ...qdResult.errors,   ...idxResult.errors,   ...gelResult.errors];
  const allWarnings = [...cfgResult.warnings, ...stuResult.warnings, ...qdResult.warnings, ...idxResult.warnings, ...gelResult.warnings];
  const allInfos    = [...cfgResult.infos,    ...stuResult.infos,    ...qdResult.infos,    ...idxResult.infos,    ...gelResult.infos];

  return {
    errors: allErrors,
    warnings: allWarnings,
    infos: allInfos,
    hasBlockingErrors: allErrors.length > 0,
  };
}
