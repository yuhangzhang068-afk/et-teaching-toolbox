/*
 * 《ET创新实验》教学工具箱 · 教师端数据管理工具
 * Copyright © 2026 Zhang Yuhang (张宇航). SPDX-License-Identifier: MIT
 * admin-parser.js — Excel 解析、Sheet 读取、字段猜测
 */

"use strict";

import {
  guessFieldMappings,
  STUDENT_FIELD_ALIASES,
  GEL_FIELD_ALIASES,
  normalizeKey,
  parseListString,
  parseBooleanValue,
  safeParseFloat,
  GEL_POSITIVE_VALUES,
  GEL_NEGATIVE_VALUES,
} from "./admin-core.js";

// 中文教师模板表头 → 内部程序字段。解析前统一规范化，方便模板对教师友好。
const COLUMN_ALIASES = {
  key: ["key", "配置项", "配置键"],
  value: ["value", "配置值", "值"],

  questionKey: ["questionKey", "题目编号", "题目键名"],
  conceptId: ["conceptId", "概念编号", "题目概念编号"],
  questionText: ["questionText", "题目内容", "题目文字"],
  minScore: ["minScore", "最低分", "最小分值"],
  maxScore: ["maxScore", "最高分", "最大分值"],
  reverseScore: ["reverseScore", "是否反向计分", "反向计分"],
  dimension: ["dimension", "维度", "所属维度"],
  includeInChart: ["includeInChart", "是否纳入图表", "纳入图表"],
  crossYearComparable: ["crossYearComparable", "跨年可比", "是否跨年可比"],
  mergeStrategy: ["mergeStrategy", "合并策略"],

  indexKey: ["indexKey", "指标编号"],
  indexConceptId: ["indexConceptId", "指标概念编号"],
  indexName: ["indexName", "指标名称"],
  fullName: ["fullName", "英文全称", "完整名称"],
  description: ["description", "指标说明", "说明"],
  sourceQuestions: ["sourceQuestions", "组成题目", "源题目"],
  formulaType: ["formulaType", "计算方法", "公式类型"],
  weights: ["weights", "权重"],
  reverseQuestions: ["reverseQuestions", "反向题目"],
  outputScale: ["outputScale", "输出量程", "标准化满分"],
  highLowMethod: ["highLowMethod", "高低分组方法"],
  lowLabel: ["lowLabel", "低分标签"],
  highLabel: ["highLabel", "高分标签"],
  interpretationHint: ["interpretationHint", "解释提示"],
  formulaSignature: ["formulaSignature", "公式签名"],

  targetKey: ["targetKey", "菌种编号", "靶标编号"],
  targetConceptId: ["targetConceptId", "菌种概念编号", "靶标概念编号"],
  shortName: ["shortName", "短名称", "显示短名"],
  displayName: ["displayName", "中文名称", "显示名称"],
  latinName: ["latinName", "拉丁名", "学名"],
  resultColumn: ["resultColumn", "胶图列名", "结果列名"],
  dataType: ["dataType", "数据类型"],
  detectionMethod: ["detectionMethod", "检测方法"],
  positiveNegativeRule: ["positiveNegativeRule", "阴阳性规则", "阴性阳性规则"],
  includeInAssociation: ["includeInAssociation", "是否参与关联分析", "参与关联分析"],
  positiveValues: ["positiveValues", "阳性值"],
  negativeValues: ["negativeValues", "阴性值"],
  expectedBp: ["expectedBp", "预期条带bp", "预期bp"],
};

const HEADER_TO_CANONICAL = Object.fromEntries(
  Object.entries(COLUMN_ALIASES).flatMap(([canonical, aliases]) =>
    aliases.map((alias) => [normalizeKey(alias), canonical])
  )
);

function normalizeDataRows(dataRows) {
  return dataRows.map((row) => {
    const out = { ...row };
    for (const [header, value] of Object.entries(row)) {
      const canonical = HEADER_TO_CANONICAL[normalizeKey(header)];
      if (canonical && out[canonical] === undefined) {
        out[canonical] = value;
      }
    }
    return out;
  });
}

// ── Excel 读取 ────────────────────────────────────────────────────────────────

/**
 * 从 File 对象读取 ArrayBuffer，解析为 XLSX Workbook
 * @returns {Promise<{workbook: object, sheetNames: string[]}>}
 */
export function readWorkbook(file) {
  return new Promise((resolve, reject) => {
    if (!window.XLSX) {
      reject(new Error("SheetJS 库尚未加载。"));
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target.result);
        const workbook = window.XLSX.read(data, { type: "array", cellText: false, cellDates: true });
        resolve({ workbook, sheetNames: workbook.SheetNames });
      } catch (err) {
        reject(new Error(`文件解析失败：${err.message}`));
      }
    };
    reader.onerror = () => reject(new Error("文件读取失败。"));
    reader.readAsArrayBuffer(file);
  });
}

/**
 * 将 Workbook 中的某个 sheet 解析为二维数组（原始字符串/数字）
 * @param {object} workbook - SheetJS workbook
 * @param {string} sheetName
 * @returns {any[][]} rows
 */
export function sheetToRawRows(workbook, sheetName) {
  const sheet = workbook.Sheets[sheetName];
  if (!sheet) return [];
  return window.XLSX.utils.sheet_to_json(sheet, {
    header: 1,
    raw: true,
    defval: "",
    blankrows: false,
  });
}

/**
 * 从二维数组中提取表头行和数据行
 * @param {any[][]} rawRows
 * @param {number} headerRowIndex - 0-based 行号
 * @returns {{ headers: string[], dataRows: Record<string,any>[] }}
 */
export function extractHeadersAndData(rawRows, headerRowIndex = 0) {
  if (!rawRows || rawRows.length <= headerRowIndex) {
    return { headers: [], dataRows: [] };
  }
  const headerRow = rawRows[headerRowIndex];
  const headers = headerRow.map((h) =>
    h === null || h === undefined ? "" : String(h).trim()
  );

  const dataRows = [];
  for (let i = headerRowIndex + 1; i < rawRows.length; i++) {
    const row = rawRows[i];
    // 跳过全空行
    if (row.every((v) => v === null || v === undefined || v === "")) continue;
    const obj = {};
    headers.forEach((h, j) => {
      obj[h] = row[j] !== undefined && row[j] !== null ? row[j] : "";
    });
    dataRows.push(obj);
  }
  return { headers, dataRows };
}

// ── 字段猜测 ────────────────────────────────────────────────────────────────

export function guessStudentMappings(headers) {
  return guessFieldMappings(headers, STUDENT_FIELD_ALIASES);
}

export function guessGelMappings(headers) {
  return guessFieldMappings(headers, GEL_FIELD_ALIASES);
}

/**
 * 从 questionnaire_data headers 中识别题目列（格式 Qn 或 qn）
 */
export function detectQuestionColumns(headers) {
  return headers.filter((h) => /^q\d+$/i.test(h.trim()));
}

/**
 * 从 gel_matrix headers 中识别菌种列（排除 id、className 等已知非菌种列）
 */
export function detectGelTargetColumns(headers) {
  const EXCLUDED = new Set(["id", "classname", "className", "班级", "匿名编码", "编号", "备注"]);
  const normExcluded = new Set([...EXCLUDED].map(normalizeKey));
  return headers.filter((h) => {
    const norm = normalizeKey(h);
    return norm && !normExcluded.has(norm);
  });
}

// ── course_config 解析 ────────────────────────────────────────────────────────

/**
 * 将 course_config sheet 解析为 {key: value} 对象
 */
export function parseCourseConfig(dataRows, keyCol = "key", valueCol = "value") {
  const config = {};
  for (const row of normalizeDataRows(dataRows)) {
    const k = String(row[keyCol] ?? "").trim();
    const v = row[valueCol];
    if (k) config[k] = v !== undefined && v !== null ? String(v).trim() : "";
  }
  return config;
}

// ── question_config 解析 ──────────────────────────────────────────────────────

export function parseQuestionConfig(dataRows) {
  const questions = {};
  for (const row of normalizeDataRows(dataRows)) {
    const key = String(row["questionKey"] ?? "").trim();
    if (!key) continue;
    const minScore = safeParseFloat(row["minScore"]) ?? 0;
    const maxScore = safeParseFloat(row["maxScore"]) ?? 4;
    const reverseScore = parseBooleanValue(row["reverseScore"]) ?? false;
    const includeInChart = parseBooleanValue(row["includeInChart"]) ?? true;
    questions[key] = {
      questionKey: key,
      conceptId: String(row["conceptId"] ?? key).trim(),
      questionText: String(row["questionText"] ?? "").trim(),
      minScore,
      maxScore,
      reverseScore,
      dimension: String(row["dimension"] ?? "").trim(),
      includeInChart,
      crossYearComparable: parseBooleanValue(row["crossYearComparable"]) ?? null,
      mergeStrategy: String(row["mergeStrategy"] ?? "manual_confirm").trim(),
    };
  }
  return questions;
}

// ── index_config 解析 ─────────────────────────────────────────────────────────

export function parseIndexConfig(dataRows) {
  const indices = {};
  for (const row of normalizeDataRows(dataRows)) {
    const key = String(row["indexKey"] ?? "").trim();
    if (!key) continue;
    const sourceQuestions = parseListString(row["sourceQuestions"]);
    const weights = parseListString(row["weights"]).map((w) => parseFloat(w)).filter(Number.isFinite);
    const reverseQuestions = parseListString(row["reverseQuestions"]);
    const outputScale = safeParseFloat(row["outputScale"]) ?? 100;
    indices[key] = {
      indexKey: key,
      indexConceptId: String(row["indexConceptId"] ?? key).trim(),
      indexName: String(row["indexName"] ?? "").trim(),
      fullName: String(row["fullName"] ?? "").trim(),
      description: String(row["description"] ?? "").trim(),
      sourceQuestions,
      formulaType: String(row["formulaType"] ?? "sum_scaled").trim(),
      weights: weights.length > 0 ? weights : null,
      reverseQuestions,
      outputScale,
      highLowMethod: String(row["highLowMethod"] ?? "median").trim(),
      lowLabel: String(row["lowLabel"] ?? "低评分组").trim(),
      highLabel: String(row["highLabel"] ?? "高评分组").trim(),
      interpretationHint: String(row["interpretationHint"] ?? "").trim(),
      crossYearComparable: parseBooleanValue(row["crossYearComparable"]) ?? null,
      mergeStrategy: String(row["mergeStrategy"] ?? "manual_confirm").trim(),
      formulaSignature: String(row["formulaSignature"] ?? "").trim(),
    };
  }
  return indices;
}

// ── target_config 解析 ────────────────────────────────────────────────────────

export function parseTargetConfig(dataRows) {
  const targets = {};
  for (const row of normalizeDataRows(dataRows)) {
    const key = String(row["targetKey"] ?? "").trim();
    if (!key) continue;
    const includeInAssociation = parseBooleanValue(row["includeInAssociation"]) ?? true;
    targets[key] = {
      targetKey: key,
      targetConceptId: String(row["targetConceptId"] ?? key).trim(),
      shortName: String(row["shortName"] ?? "").trim(),
      displayName: String(row["displayName"] ?? "").trim(),
      latinName: String(row["latinName"] ?? "").trim(),
      resultColumn: String(row["resultColumn"] ?? "").trim(),
      dataType: String(row["dataType"] ?? "binary_pcr").trim(),
      detectionMethod: String(row["detectionMethod"] ?? "").trim(),
      positiveNegativeRule: String(row["positiveNegativeRule"] ?? "").trim(),
      includeInAssociation,
      positiveValues: parseListString(row["positiveValues"]),
      negativeValues: parseListString(row["negativeValues"]),
      expectedBp: safeParseFloat(row["expectedBp"]) ?? null,
      crossYearComparable: parseBooleanValue(row["crossYearComparable"]) ?? null,
      mergeStrategy: String(row["mergeStrategy"] ?? "manual_confirm").trim(),
    };
  }
  return targets;
}

// ── students 解析 ─────────────────────────────────────────────────────────────

/**
 * 解析 students sheet 数据行
 * @param {Record<string,any>[]} dataRows
 * @param {{col: string, confidence: string}} mappings - 字段→列名映射
 */
export function parseStudents(dataRows, mappings) {
  return dataRows.map((row, i) => {
    const get = (field) => {
      const col = mappings[field]?.col;
      return col ? row[col] : undefined;
    };
    return {
      _rowIndex: i + 2,
      className: String(get("className") ?? "").trim(),
      group:     String(get("group") ?? "").trim(),
      memberRank:String(get("memberRank") ?? "").trim(),
      id:        String(get("id") ?? "").trim(),
    };
  }).filter((s) => s.id);
}

// ── questionnaire_data 解析 ───────────────────────────────────────────────────

/**
 * 解析问卷数据行
 * @param {Record<string,any>[]} dataRows
 * @param {string} idCol - id 列名
 * @param {string} classNameCol - className 列名
 * @param {string[]} questionCols - 题目列名数组
 */
export function parseQuestionnaireData(dataRows, idCol, classNameCol, questionCols) {
  return dataRows.map((row, i) => {
    const id = String(row[idCol] ?? "").trim();
    const className = String(row[classNameCol] ?? "").trim();
    const entry = { _rowIndex: i + 2, id, className };
    for (const col of questionCols) {
      const v = row[col];
      const n = safeParseFloat(v);
      entry[col] = n;
    }
    return entry;
  }).filter((r) => r.id);
}

// ── gel_matrix 解析 ───────────────────────────────────────────────────────────

/**
 * 解析胶图矩阵数据行（将各菌种列值转换为 0/1 或 null）
 * @param {Record<string,any>[]} dataRows
 * @param {string} idCol
 * @param {string} classNameCol
 * @param {string[]} targetCols - 菌种列名数组
 * @param {Record<string,{resultColumn: string}>} targetConfig - 菌种配置（用于 resultColumn→targetKey 映射）
 * @returns {{id, className, _rowIndex, [gelKey]: 0|1|null}[]}
 */
export function parseGelMatrix(dataRows, idCol, classNameCol, targetCols, targetConfig) {
  // 建立 resultColumn → targetKey 映射
  const colToKey = {};
  const keyToConfig = {};
  for (const [key, cfg] of Object.entries(targetConfig)) {
    if (cfg.resultColumn) colToKey[cfg.resultColumn] = key;
    // 也支持直接用 targetKey 作列名
    colToKey[key] = key;
    keyToConfig[key] = cfg;
  }

  return dataRows.map((row, i) => {
    const id = String(row[idCol] ?? "").trim();
    const className = String(row[classNameCol] ?? "").trim();
    const entry = { _rowIndex: i + 2, id, className };

    for (const col of targetCols) {
      const gelKey = colToKey[col] || `gel_${col}`;
      const cfg = keyToConfig[gelKey] || {};
      const positives = new Set([
        ...GEL_POSITIVE_VALUES,
        ...(cfg.positiveValues || []).map((v) => String(v).trim().toLowerCase()),
      ]);
      const negatives = new Set([
        ...GEL_NEGATIVE_VALUES,
        ...(cfg.negativeValues || []).map((v) => String(v).trim().toLowerCase()),
      ]);
      const rawVal = row[col];
      const strVal = String(rawVal ?? "").trim().toLowerCase();
      // 解析胶图值
      if (strVal === "" || rawVal === null || rawVal === undefined) {
        entry[gelKey] = null;
      } else if (positives.has(strVal)) {
        entry[gelKey] = 1;
      } else if (negatives.has(strVal)) {
        entry[gelKey] = 0;
      } else {
        entry[gelKey] = `__UNRECOGNIZED__:${rawVal}`;
      }
    }
    return entry;
  }).filter((r) => r.id);
}
