/*
 * 《ET创新实验》教学工具箱 · 教师端数据管理工具
 * Copyright © 2026 Zhang Yuhang (张宇航). SPDX-License-Identifier: MIT
 * admin-exporter.js — 数据导出（data.generated.js / .json / IMPORT_REPORT）
 */

"use strict";

import { generateTimestamp, formatNum, downloadFile } from "./admin-core.js";
import { WEEK4_DATA as EXISTING_WEEK4_DATA } from "../../data/week4-data.js";

// ── 生成兼容 WEEK4_DATA 结构的对象 ───────────────────────────────────────────

/**
 * 根据 state.parsedData 生成与现有 week4-data.js 兼容的数据对象
 * @param {object} state - admin-app.js 中的 state 对象
 * @returns {object} WEEK4_DATA compatible object
 */
export function buildDataObject(state) {
  const { courseConfig, finalSamples, questionConfig, indexConfig, targetConfig } = state;

  const availableClasses = [...new Set(finalSamples.map((s) => s.className).filter(Boolean))].sort((a, b) => {
    const na = parseInt(a, 10), nb = parseInt(b, 10);
    return Number.isFinite(na) && Number.isFinite(nb) ? na - nb : a.localeCompare(b);
  });

  const defaultClass = courseConfig.defaultClass || availableClasses[0] || "";
  const datasetId = courseConfig.datasetId || "ET_WEEK4_GENERATED";
  const datasetVersion = courseConfig.datasetVersion || "1.0";
  const courseYear = courseConfig.courseYear || courseConfig.year || "";
  const schemaVersion = courseConfig.schemaVersion || "4.2.0";
  const compatibleGroup = courseConfig.compatibleGroup || "ET_WEEK4_ORAL_MICROBIOME_V1";

  // 按班级分组样本
  const classSamples = {};
  for (const cls of availableClasses) classSamples[cls] = [];
  for (const s of finalSamples) {
    if (s.className) (classSamples[s.className] = classSamples[s.className] || []).push(s);
  }

  // 构建 classes 对象
  const classes = {};
  for (const cls of availableClasses) {
    const samples = classSamples[cls] || [];
    // 构建 groups 映射 {groupNum: [id, id, ...]}
    const groups = {};
    for (const s of samples) {
      if (s.group) {
        (groups[s.group] = groups[s.group] || []).push(s.id);
      }
    }
    const hasGel = samples.some((s) => Object.keys(s).some((k) => k.startsWith("gel_") && s[k] !== null));
    classes[cls] = {
      meta: {
        className: cls,
        sampleCount: samples.length,
        dataSource: courseConfig.dataSource || "管理工具导入",
        datasetId,
        datasetVersion,
        courseYear,
        compatibleGroup,
        hasGelMatrix: hasGel,
        gelMatrixStatus: hasGel ? "available" : "missing",
      },
      groups,
      samples: samples.map((s) => cleanSampleForExport(withDatasetFields(s, courseConfig))),
    };
  }

  // 默认班级样本
  const defaultSamples = (classSamples[defaultClass] || finalSamples)
    .map((s) => cleanSampleForExport(withDatasetFields(s, courseConfig)));

  // questionLabels
  const questionLabels = {};
  for (const [k, cfg] of Object.entries(questionConfig)) {
    questionLabels[k] = cfg.questionText || k;
  }

  // indexConfig for output (only what the app needs)
  const indexConfigOut = {};
  for (const [k, cfg] of Object.entries(indexConfig)) {
    indexConfigOut[k] = {
      name: cfg.indexName || k,
      fullName: cfg.fullName || cfg.indexName || k,
      questions: cfg.sourceQuestions || [],
      interpretation: cfg.interpretationHint || "",
      indexConceptId: cfg.indexConceptId || k,
      formulaType: cfg.formulaType || "",
      weights: cfg.weights || null,
      reverseQuestions: cfg.reverseQuestions || [],
      outputScale: cfg.outputScale ?? null,
      highLowMethod: cfg.highLowMethod || "",
      crossYearComparable: cfg.crossYearComparable,
      mergeStrategy: cfg.mergeStrategy || "manual_confirm",
      formulaSignature: cfg.formulaSignature || buildFormulaSignature(cfg, questionConfig),
    };
  }

  // gelTargets for output
  const gelTargets = {};
  for (const [k, cfg] of Object.entries(targetConfig)) {
    gelTargets[k] = {
      displayName: cfg.shortName || cfg.displayName || k,
      fullName: cfg.displayName || k,
      expectedBp: cfg.expectedBp || null,
      targetConceptId: cfg.targetConceptId || k,
      dataType: cfg.dataType || "binary_pcr",
      detectionMethod: cfg.detectionMethod || "",
      positiveNegativeRule: cfg.positiveNegativeRule || buildPositiveNegativeRule(cfg),
      positiveValues: cfg.positiveValues || [],
      negativeValues: cfg.negativeValues || [],
      crossYearComparable: cfg.crossYearComparable,
      mergeStrategy: cfg.mergeStrategy || "manual_confirm",
    };
  }

  const questionConfigDetails = {};
  for (const [k, cfg] of Object.entries(questionConfig)) {
    questionConfigDetails[k] = {
      questionKey: k,
      conceptId: cfg.conceptId || k,
      minScore: cfg.minScore,
      maxScore: cfg.maxScore,
      reverseScore: !!cfg.reverseScore,
      scoreRange: `${cfg.minScore ?? 0}-${cfg.maxScore ?? 4}`,
      scoreDirection: cfg.reverseScore ? "reverse" : "forward",
      dimension: cfg.dimension || "",
      includeInChart: !!cfg.includeInChart,
      crossYearComparable: cfg.crossYearComparable,
      mergeStrategy: cfg.mergeStrategy || "manual_confirm",
    };
  }

  return {
    meta: {
      project: `《ET创新实验》：${courseConfig.projectName || "人体口腔菌群特征探究"} ${courseConfig.courseName || "Week4"} 数据`,
      version: `${schemaVersion}-generated`,
      schemaVersion,
      datasetId,
      datasetVersion,
      courseYear,
      compatibleGroup,
      dataDescription: courseConfig.dataDescription || "",
      className: defaultClass,
      defaultClassName: defaultClass,
      availableClasses,
      sampleCount: (classSamples[defaultClass] || finalSamples).length,
      dataSource: courseConfig.dataSource || "管理工具导入",
      generatedAt: new Date().toISOString(),
      hasGelMatrix: finalSamples.some((s) => Object.keys(s).some((k) => k.startsWith("gel_"))),
      gelMatrixStatus: "available",
    },
    classes,
    samples: defaultSamples,
    questionLabels,
    questionConfig: questionConfigDetails,
    scoreOptionLabels: { 0: "A / 0分", 1: "B / 1分", 2: "C / 2分", 3: "D / 3分", 4: "E / 4分" },
    questionOptions: buildQuestionOptions(questionConfig),
    indexConfig: indexConfigOut,
    gelTargets,
  };
}

function buildFormulaSignature(cfg, questionConfig) {
  const conceptIds = (cfg.sourceQuestions || []).map((q) => questionConfig[q]?.conceptId || q);
  const parts = [
    cfg.formulaType || "",
    conceptIds.join(","),
    (cfg.weights || []).join(","),
    (cfg.reverseQuestions || []).map((q) => questionConfig[q]?.conceptId || q).join(","),
    String(cfg.outputScale ?? ""),
    cfg.highLowMethod || "",
  ];
  return parts.join("|");
}

function buildPositiveNegativeRule(cfg) {
  const pos = (cfg.positiveValues || []).join(",");
  const neg = (cfg.negativeValues || []).join(",");
  return `${cfg.dataType || "binary_pcr"}:${cfg.detectionMethod || ""}:pos=${pos}:neg=${neg}`;
}

/**
 * 清理单个样本，移除内部字段（_rowIndex 等），规范化数值
 */
function cleanSampleForExport(s) {
  const out = {};
  for (const [k, v] of Object.entries(s)) {
    if (k.startsWith("_")) continue; // 跳过内部字段
    if (typeof v === "number" && !Number.isFinite(v)) {
      out[k] = null;
    } else if (typeof v === "string" && v.startsWith("__UNRECOGNIZED__")) {
      out[k] = null;
    } else {
      out[k] = v !== undefined ? v : null;
    }
  }
  return out;
}

function withDatasetFields(sample, courseConfig = {}) {
  return {
    datasetId: courseConfig.datasetId || "ET_WEEK4_GENERATED",
    datasetVersion: courseConfig.datasetVersion || "1.0",
    courseYear: courseConfig.courseYear || courseConfig.year || "",
    compatibleGroup: courseConfig.compatibleGroup || "ET_WEEK4_ORAL_MICROBIOME_V1",
    ...sample,
  };
}

/**
 * 从 questionConfig 构建 questionOptions（选项文字为通用占位符）
 */
function buildQuestionOptions(questionConfig) {
  const opts = {};
  for (const [k, cfg] of Object.entries(questionConfig)) {
    const max = cfg.maxScore ?? 4;
    const min = cfg.minScore ?? 0;
    opts[k] = Array.from({ length: max - min + 1 }, (_, i) => `选项 ${i + min}`);
  }
  return opts;
}

// ── 导出函数 ─────────────────────────────────────────────────────────────────

export function downloadDataJson(state) {
  const dataObj = buildDataObject(state);
  const json = JSON.stringify(dataObj, null, 2);
  downloadFile(json, "data.generated.json", "application/json");
  return dataObj;
}

export function downloadDataJs(state) {
  const dataObj = buildDataObject(state);
  const json = JSON.stringify(dataObj, null, 2);
  const ts = generateTimestamp();
  const js = `/*
 * 《ET创新实验》教学工具箱 · 自动生成数据文件
 * 生成时间：${new Date().toLocaleString("zh-CN")}
 * 由教师端数据管理工具 (admin.html) 生成
 * Copyright © 2026 Zhang Yuhang (张宇航). SPDX-License-Identifier: MIT
 *
 * 使用方法：
 *   将此文件内容替换 assets/js/data/week4-data.js 的 export const WEEK4_DATA = {...} 部分，
 *   或在 index.html 中将 week4-data.js 替换为本文件（确保导出名称一致）。
 *
 * 注意：请在替换前备份原始数据文件，并在课程结束后核查数据是否完整。
 */

export const WEEK4_DATA = ${json};

if (typeof window !== "undefined") {
  window.ET_WEEK4_DATA = WEEK4_DATA;
}
`;
  downloadFile(js, "data.generated.js", "application/javascript");
}

// ── 生成导入报告 ─────────────────────────────────────────────────────────────

export function downloadImportReport(state, validationResult) {
  const ts = generateTimestamp();
  const now = new Date().toLocaleString("zh-CN");
  const { courseConfig, students, questionnaireData, gelData,
          questionConfig, indexConfig, targetConfig, questionCols,
          sheetSelection, fileName } = state;

  const availableClasses = [...new Set((students || []).map((s) => s.className).filter(Boolean))];
  const classCounts = {};
  (students || []).forEach((s) => { if (s.className) classCounts[s.className] = (classCounts[s.className] || 0) + 1; });

  // 胶图阳性统计
  const gelStats = {};
  for (const row of (gelData || [])) {
    for (const [k, v] of Object.entries(row)) {
      if (k.startsWith("gel_") && v === 1) {
        gelStats[k] = (gelStats[k] || 0) + 1;
      }
    }
  }
  const gelTotal = (gelData || []).length;

  const lines = [
    `# 《ET创新实验》数据导入报告`,
    ``,
    `生成时间：${now}`,
    `原始文件：${fileName || "未知"}`,
    ``,
    `---`,
    ``,
    `## 课程基本信息`,
    ``,
    `| 配置项 | 值 |`,
    `|--------|-----|`,
    ...Object.entries(courseConfig || {}).map(([k, v]) => `| ${k} | ${v} |`),
    ``,
    `---`,
    ``,
    `## 导入概况`,
    ``,
    `| 项目 | 值 |`,
    `|------|-----|`,
    `| 学生总人数 | ${(students || []).length} |`,
    `| 班级数 | ${availableClasses.length}（${availableClasses.join("、")}）|`,
    `| 问卷数据条数 | ${(questionnaireData || []).length} |`,
    `| 问卷题目数 | ${(questionCols || []).length}（${(questionCols || []).join("、")}）|`,
    `| 指标数 | ${Object.keys(indexConfig || {}).length}（${Object.keys(indexConfig || {}).join("、")}）|`,
    `| 胶图记录数 | ${gelTotal} |`,
    `| 菌种数 | ${Object.keys(targetConfig || {}).length}（${Object.keys(targetConfig || {}).join("、")}）|`,
    ``,
    `### 各班人数`,
    ``,
    `| 班级 | 人数 |`,
    `|------|------|`,
    ...availableClasses.map((cls) => `| ${cls} | ${classCounts[cls] || 0} |`),
    ``,
    `---`,
    ``,
    `## Sheet 映射`,
    ``,
    `| 数据类别 | 使用 Sheet |`,
    `|---------|-----------|`,
    ...Object.entries(sheetSelection || {}).map(([cat, sheet]) => `| ${cat} | ${sheet || "（未选择）"} |`),
    ``,
    `---`,
    ``,
    `## 校验结果`,
    ``,
    `### 错误（${(validationResult?.errors || []).length} 项）`,
    ``,
    ...((validationResult?.errors || []).length === 0
      ? ["无错误。"]
      : (validationResult?.errors || []).map((e) => `- **[${e.code}]** ${e.msg}${e.detail ? `\n  > ${e.detail}` : ""}`)),
    ``,
    `### 警告（${(validationResult?.warnings || []).length} 项）`,
    ``,
    ...((validationResult?.warnings || []).length === 0
      ? ["无警告。"]
      : (validationResult?.warnings || []).map((w) => `- **[${w.code}]** ${w.msg}${w.detail ? `\n  > ${w.detail}` : ""}`)),
    ``,
    `### 信息`,
    ``,
    ...((validationResult?.infos || []).map((i) => `- ${i.msg}`)),
    ``,
    `---`,
    ``,
    `## 胶图阳性统计`,
    ``,
    `| 菌种 | 阳性人数 | 阳性率 |`,
    `|------|---------|--------|`,
    ...(gelTotal > 0
      ? Object.entries(gelStats).map(([k, n]) => `| ${k} | ${n} | ${Math.round(n / gelTotal * 100)}% |`)
      : ["| — | — | — |"]),
    ``,
    `---`,
    ``,
    `## 指标计算摘要`,
    ``,
    `| 指标键 | 指标名称 | 公式类型 | 源题目 | 输出量程 |`,
    `|--------|---------|---------|--------|---------|`,
    ...Object.entries(indexConfig || {}).map(([k, cfg]) =>
      `| ${k} | ${cfg.indexName} | ${cfg.formulaType} | ${(cfg.sourceQuestions || []).join("、")} | ${cfg.outputScale} |`
    ),
    ``,
    `---`,
    ``,
    `*本报告由《ET创新实验》教学工具箱管理工具自动生成，版权所有 © 2026 张宇航。*`,
  ];

  const md = lines.join("\n");
  downloadFile(md, `IMPORT_REPORT_${ts}.md`, "text/markdown");

  // 同时生成 JSON 版本报告
  const reportJson = {
    generatedAt: new Date().toISOString(),
    fileName: state.fileName || "未知",
    courseConfig,
    summary: {
      studentCount: (students || []).length,
      classCount: availableClasses.length,
      classes: availableClasses,
      questionnaireCount: (questionnaireData || []).length,
      questionCount: (questionCols || []).length,
      indexCount: Object.keys(indexConfig || {}).length,
      gelCount: gelTotal,
      targetCount: Object.keys(targetConfig || {}).length,
    },
    sheetMapping: sheetSelection,
    validation: {
      errorCount: (validationResult?.errors || []).length,
      warningCount: (validationResult?.warnings || []).length,
      errors: validationResult?.errors || [],
      warnings: validationResult?.warnings || [],
    },
    gelPositiveStats: gelStats,
  };
  downloadFile(JSON.stringify(reportJson, null, 2), `IMPORT_REPORT_${ts}.json`, "application/json");

  downloadCompatibilityReport(state, validationResult, ts);
}

// ── 生成现有 Week4 数据结构兼容性报告 ───────────────────────────────────────

export function downloadCompatibilityReport(state, validationResult, ts = generateTimestamp()) {
  const dataObj = buildDataObject(state);
  const sample = dataObj.samples?.[0] || Object.values(dataObj.classes || {})[0]?.samples?.[0] || {};
  const datasetMeta = dataObj.meta || {};
  const existingMeta = EXISTING_WEEK4_DATA?.meta || {};
  const variableMergeRows = buildVariableMergeRows(state, dataObj, EXISTING_WEEK4_DATA);
  const directMergeRows = variableMergeRows.filter((r) => r.status === "direct_merge");
  const manualConfirmRows = variableMergeRows.filter((r) => r.status === "manual_confirm");
  const neverMergeRows = variableMergeRows.filter((r) => r.status === "never_merge");
  const topLevelExpected = [
    "meta", "classes", "samples", "questionLabels", "scoreOptionLabels",
    "questionOptions", "indexConfig", "gelTargets",
  ];
  const requiredSampleFields = ["id", "className", "group", "memberRank"];
  const indexKeys = Object.keys(state.indexConfig || {});
  const questionKeys = Object.keys(state.questionConfig || {});
  const gelKeys = Object.keys(state.targetConfig || {});
  const generatedTopLevel = Object.keys(dataObj);
  const missingTopLevel = topLevelExpected.filter((k) => !(k in dataObj));
  const missingSampleFields = [
    ...requiredSampleFields,
    ...questionKeys,
    ...indexKeys.flatMap((k) => [`${k}_raw`, k]),
    ...gelKeys,
  ].filter((k) => !(k in sample));

  const lines = [
    "# 《ET创新实验》生成数据兼容性报告",
    "",
    `生成时间：${new Date().toLocaleString("zh-CN")}`,
    `原始文件：${state.fileName || "未知"}`,
    "",
    "## 数据集版本",
    "",
    "| 项目 | 值 |",
    "|------|----|",
    `| 当前数据集 datasetId | ${datasetMeta.datasetId || "未填写"} |`,
    `| 当前数据集 datasetVersion | ${datasetMeta.datasetVersion || "未填写"} |`,
    `| 当前课程年度 courseYear | ${datasetMeta.courseYear || "未填写"} |`,
    `| 当前兼容组 compatibleGroup | ${datasetMeta.compatibleGroup || "未填写"} |`,
    `| 已有数据版本 | ${existingMeta.version || "当前静态 week4-data.js 未记录版本"} |`,
    `| 已有数据 compatibleGroup | ${existingMeta.compatibleGroup || "未记录"} |`,
    "",
    "## 兼容目标",
    "",
    "生成的 `data.generated.js` 采用 `export const WEEK4_DATA = {...}` 并同步挂载 `window.ET_WEEK4_DATA`。结构参考当前 `assets/js/data/week4-data.js`，用于通过替换数据文件供学生端读取。",
    "",
    "## 顶层字段对照",
    "",
    "| 当前学生端依赖字段 | 生成结果 |",
    "|------------------|----------|",
    ...topLevelExpected.map((k) => `| ${k} | ${k in dataObj ? "已生成" : "缺失"} |`),
    "",
    "## 样本字段对照",
    "",
    "| 字段类别 | 字段 | 生成结果 |",
    "|----------|------|----------|",
    ...requiredSampleFields.map((k) => `| 基础字段 | ${k} | ${k in sample ? "已生成" : "缺失"} |`),
    ...questionKeys.map((k) => `| 问卷题目 | ${k} | ${k in sample ? "已生成" : "缺失"} |`),
    ...indexKeys.flatMap((k) => [
      `| 指标原始分 | ${k}_raw | ${`${k}_raw` in sample ? "已生成" : "缺失"} |`,
      `| 指标标准化分 | ${k} | ${k in sample ? "已生成" : "缺失"} |`,
    ]),
    ...gelKeys.map((k) => `| 胶图字段 | ${k} | ${k in sample ? "已生成" : "缺失"} |`),
    "",
    "## 跨版本变量合并状态",
    "",
    "| 类型 | 变量 | 合并状态 | 原因 |",
    "|------|------|----------|------|",
    ...variableMergeRows.map((r) => `| ${r.type} | ${r.key} | ${r.status} | ${r.reason} |`),
    "",
    "### 可合并变量",
    "",
    directMergeRows.length
      ? directMergeRows.map((r) => `- ${r.type} ${r.key}`).join("\n")
      : "无。当前已有数据缺少跨年度概念元数据时，工具不会擅自判定 direct_merge。",
    "",
    "### 需人工确认变量",
    "",
    manualConfirmRows.length
      ? manualConfirmRows.map((r) => `- ${r.type} ${r.key}：${r.reason}`).join("\n")
      : "无。",
    "",
    "### 不可合并变量",
    "",
    neverMergeRows.length
      ? neverMergeRows.map((r) => `- ${r.type} ${r.key}：${r.reason}`).join("\n")
      : "无。",
    "",
    "## 自动补齐字段",
    "",
    "- `meta.generatedAt`：生成时间。",
    "- `questionOptions`：按 `minScore/maxScore` 生成通用占位选项文字。",
    "- `scoreOptionLabels`：生成 0-4 分通用标签。",
    "- `classes[*].groups`：按学生名单中的班级与组号自动汇总。",
    "- `classes[*].meta.hasGelMatrix/gelMatrixStatus`：按样本胶图字段自动判断。",
    "- `meta.datasetId/datasetVersion/courseYear/compatibleGroup` 与样本同名字段：用于后续按年度、班级、兼容组筛选。",
    "- `questionConfig`、`indexConfig`、`gelTargets` 中的 conceptId / mergeStrategy / rule fields：用于后续跨版本兼容性检查。",
    "",
    "## 缺失与风险",
    "",
    missingTopLevel.length === 0 ? "- 顶层字段未发现缺失。" : `- 顶层字段缺失：${missingTopLevel.join("、")}。`,
    missingSampleFields.length === 0 ? "- 样本字段未发现缺失。" : `- 样本字段缺失：${missingSampleFields.join("、")}。`,
    "- 生成工具不重构 Week4 主流程；动态题目和菌种是否在所有学生端图表中达到教学预期，仍需本地替换数据后人工回归。",
    "- `questionOptions` 不能还原原问卷选项原文，只提供通用分值占位；如课堂展示需要完整选项文案，应在数据配置中另行补充。",
    "- `highLowMethod` 当前写入配置并参与报告，但学生端现有高低分组逻辑仍以当前 Week4 模块实现为准。",
    "- 本工具第一版只做兼容性标记，不自动执行跨年度数据合并。",
    "- 建议分析范围：默认使用当前导入数据集；只有 direct_merge 变量适合进入兼容数据集合并，manual_confirm 变量需维护者审阅后再纳入。",
    "",
    "## 校验状态",
    "",
    `- 错误：${(validationResult?.errors || []).length} 项`,
    `- 警告：${(validationResult?.warnings || []).length} 项`,
    "",
    "## 本地回归建议",
    "",
    "1. 备份当前 `assets/js/data/week4-data.js`。",
    "2. 用 `data.generated.js` 替换后启动本地静态服务器。",
    "3. 检查首页、Week4 班级选择、组号选择、抽卡、单题图、关联分析、胶图矩阵、海报预览和导出功能。",
    "4. 若存在控制台错误或图表数据异常，停止部署并回到 Excel 模板修正。",
  ];

  const report = {
    generatedAt: new Date().toISOString(),
    fileName: state.fileName || "未知",
    dataset: {
      datasetId: datasetMeta.datasetId || null,
      datasetVersion: datasetMeta.datasetVersion || null,
      courseYear: datasetMeta.courseYear || null,
      compatibleGroup: datasetMeta.compatibleGroup || null,
      existingVersion: existingMeta.version || null,
      existingCompatibleGroup: existingMeta.compatibleGroup || null,
    },
    topLevelExpected,
    generatedTopLevel,
    missingTopLevel,
    sampleFields: Object.keys(sample),
    missingSampleFields,
    generatedClassCount: Object.keys(dataObj.classes || {}).length,
    generatedSampleCount: dataObj.samples?.length || 0,
    variableMergeRows,
    mergeSummary: {
      direct_merge: directMergeRows.length,
      manual_confirm: manualConfirmRows.length,
      never_merge: neverMergeRows.length,
    },
    validation: {
      errorCount: (validationResult?.errors || []).length,
      warningCount: (validationResult?.warnings || []).length,
    },
  };

  downloadFile(lines.join("\n"), `COMPATIBILITY_REPORT_${ts}.md`, "text/markdown");
  downloadFile(JSON.stringify(report, null, 2), `COMPATIBILITY_REPORT_${ts}.json`, "application/json");
}

function buildVariableMergeRows(state, dataObj, existingData) {
  return [
    ...Object.entries(dataObj.questionConfig || {}).map(([key, cfg]) =>
      assessQuestionMerge(key, cfg, existingData)
    ),
    ...Object.entries(dataObj.indexConfig || {}).map(([key, cfg]) =>
      assessIndexMerge(key, cfg, dataObj.questionConfig || {}, existingData)
    ),
    ...Object.entries(dataObj.gelTargets || {}).map(([key, cfg]) =>
      assessTargetMerge(key, cfg, existingData)
    ),
  ];
}

function assessQuestionMerge(key, cfg, existingData) {
  const labelExists = !!existingData?.questionLabels?.[key];
  if (!labelExists) return mergeRow("question", key, "manual_confirm", "已有数据中未找到同名题目。");
  if (!cfg.conceptId) return mergeRow("question", key, "manual_confirm", "缺少 conceptId，无法确认跨年兼容。");
  const hasExistingConcept = !!existingData?.questionConfig?.[key]?.conceptId;
  if (!hasExistingConcept) return mergeRow("question", key, "manual_confirm", "已有数据缺少 conceptId/scoreRange/scoreDirection 元数据。");
  const oldCfg = existingData.questionConfig[key];
  const sameRule = oldCfg.conceptId === cfg.conceptId &&
    oldCfg.scoreRange === cfg.scoreRange &&
    oldCfg.scoreDirection === cfg.scoreDirection;
  return sameRule
    ? mergeRow("question", key, "direct_merge", "conceptId、scoreRange、scoreDirection 一致。")
    : mergeRow("question", key, "never_merge", "conceptId、分值范围或计分方向发生实质变化。");
}

function assessIndexMerge(key, cfg, questionConfig, existingData) {
  const oldCfg = existingData?.indexConfig?.[key];
  if (!oldCfg) return mergeRow("index", key, "manual_confirm", "已有数据中未找到同名指标。");
  if (!cfg.indexConceptId) return mergeRow("index", key, "manual_confirm", "缺少 indexConceptId，无法确认跨年兼容。");
  if (!oldCfg.indexConceptId) return mergeRow("index", key, "manual_confirm", "已有数据缺少 indexConceptId/formulaType/sourceQuestionConceptIds 元数据。");
  const sourceConcepts = (cfg.questions || []).map((q) => questionConfig[q]?.conceptId || q);
  const oldSourceConcepts = oldCfg.sourceQuestionConceptIds || oldCfg.questions || [];
  const sameRule = oldCfg.indexConceptId === cfg.indexConceptId &&
    oldCfg.formulaType === cfg.formulaType &&
    JSON.stringify(oldSourceConcepts) === JSON.stringify(sourceConcepts) &&
    JSON.stringify(oldCfg.weights || null) === JSON.stringify(cfg.weights || null) &&
    JSON.stringify(oldCfg.reverseQuestions || []) === JSON.stringify(cfg.reverseQuestions || []) &&
    Number(oldCfg.outputScale) === Number(cfg.outputScale) &&
    String(oldCfg.highLowMethod || "") === String(cfg.highLowMethod || "");
  return sameRule
    ? mergeRow("index", key, "direct_merge", "指标概念、题目概念集合、公式和分组规则一致。")
    : mergeRow("index", key, "never_merge", "指标概念、题目集合、公式、权重、反向题或分组规则不一致。");
}

function assessTargetMerge(key, cfg, existingData) {
  const oldCfg = existingData?.gelTargets?.[key];
  if (!oldCfg) return mergeRow("target", key, "manual_confirm", "已有数据中未找到同名菌种字段。");
  if (!cfg.targetConceptId) return mergeRow("target", key, "manual_confirm", "缺少 targetConceptId，无法确认跨年兼容。");
  if (!oldCfg.targetConceptId) return mergeRow("target", key, "manual_confirm", "已有数据缺少 targetConceptId/dataType/detectionMethod/positiveNegativeRule 元数据。");
  const sameRule = oldCfg.targetConceptId === cfg.targetConceptId &&
    oldCfg.dataType === cfg.dataType &&
    oldCfg.detectionMethod === cfg.detectionMethod &&
    oldCfg.positiveNegativeRule === cfg.positiveNegativeRule;
  return sameRule
    ? mergeRow("target", key, "direct_merge", "菌种概念、数据类型、检测方法和阴阳性规则一致。")
    : mergeRow("target", key, "never_merge", "菌种概念、数据类型、检测方法或阴阳性规则不一致。");
}

function mergeRow(type, key, status, reason) {
  return { type, key, status, reason };
}
