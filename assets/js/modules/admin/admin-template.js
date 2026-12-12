/*
 * 《ET创新实验》教学工具箱 · 教师端数据管理工具
 * Copyright © 2026 Zhang Yuhang (张宇航). SPDX-License-Identifier: MIT
 * admin-template.js — 标准 Excel 模板生成
 *
 * 依赖：window.XLSX（SheetJS，由 admin.html 中 <script> 标签加载）
 *
 * 模板里的示例行（students / questionnaire_data / gel_matrix）全部是合成示例数据。
 */

"use strict";

import { downloadFile } from "./admin-core.js";

// ── Sheet 定义 ────────────────────────────────────────────────────────────────

const COURSE_CONFIG_ROWS = [
  ["配置项", "配置值", "说明（填写时可删除此列）"],
  ["datasetId", "ET_WEEK4_2026_MULTI_CLASS", "数据集唯一编号；同一批导入数据保持一致"],
  ["datasetVersion", "2026.1", "数据集版本；数据修订时递增"],
  ["courseYear", "2026", "课程年度，用于后续按年度筛选"],
  ["schemaVersion", "4.2.0", "数据结构版本"],
  ["compatibleGroup", "ET_WEEK4_ORAL_MICROBIOME_V1", "兼容组；同组才进入兼容性检查，不代表自动合并"],
  ["dataDescription", "示例班A、示例班B、示例班C Week4 教学数据", "数据说明"],
  ["courseName", "ET创新实验", "课程名称"],
  ["year", "2026", "学年"],
  ["projectName", "人体口腔菌群特征探究", "课题名称"],
  ["defaultClass", "示例班C", "默认显示班级"],
  ["exportPrefix", "ET_Week4", "导出文件名前缀"],
  ["dataSource", "手工导入", "数据来源描述"],
];

const STUDENTS_ROWS = [
  ["班级", "组号", "组内序号", "匿名编码", "备注（可选）"],
  ["示例班A", "1", "S1", "A01", ""],
  ["示例班A", "1", "S2", "A02", ""],
  ["示例班A", "1", "S3", "A03", ""],
  ["示例班A", "1", "S4", "A04", ""],
  ["示例班A", "2", "S1", "A05", ""],
  ["示例班C", "1", "S1", "C01", ""],
  ["示例班C", "1", "S2", "C02", ""],
];

const QUESTION_CONFIG_ROWS = [
  ["题目编号", "概念编号", "题目内容", "最低分", "最高分", "是否反向计分", "维度", "是否纳入图表", "跨年可比", "合并策略"],
  ["Q2", "diet_sugar_drink_freq", "含糖饮料频率", 0, 4, "false", "SAP", "true", "true", "direct_merge"],
  ["Q3", "diet_sweet_snack_freq", "甜食/含糖零食频率", 0, 4, "false", "SAP", "true", "true", "direct_merge"],
  ["Q4", "diet_after_brushing_sugar", "晚上刷牙后再进食/饮用含糖饮品", 0, 4, "false", "SAP", "true", "true", "direct_merge"],
  ["Q5", "diet_acidic_drink_freq", "酸性饮料频率", 0, 4, "false", "SAP", "true", "true", "direct_merge"],
  ["Q6", "diet_leafy_green_freq", "深绿色叶菜摄入频率", 0, 4, "false", "PNE", "true", "true", "direct_merge"],
  ["Q7", "diet_nitrate_veg_freq", "甜菜根/蔬菜汁/生食蔬菜或沙拉频率", 0, 4, "false", "PNE", "true", "true", "direct_merge"],
  ["Q8", "diet_processed_meat_freq", "加工肉/腌制肉摄入频率", 0, 4, "false", "", "false", "true", "direct_merge"],
  ["Q9", "oral_brushing_freq", "每天刷牙频率", 0, 4, "false", "BCI", "true", "true", "direct_merge"],
  ["Q10", "oral_brushing_duration", "每次刷牙时长", 0, 4, "false", "BCI", "true", "true", "direct_merge"],
  ["Q11", "oral_floss_freq", "牙线/齿间刷使用频率", 0, 4, "false", "BCI", "true", "true", "direct_merge"],
  ["Q12", "oral_rinse_after_meal", "进食或加餐后清水漱口频率", 0, 4, "false", "BCI", "true", "true", "direct_merge"],
  ["Q13", "oral_tongue_cleaning", "舌苔清洁频率", 0, 4, "false", "BCI", "true", "true", "direct_merge"],
  ["Q14", "gum_bleeding_freq", "刷牙或牙线时牙龈出血频率", 0, 4, "false", "GIP", "true", "true", "direct_merge"],
  ["Q15", "gum_swelling_discomfort", "牙龈肿胀、发红或按压不适", 0, 4, "false", "GIP", "true", "true", "direct_merge"],
  ["Q16", "oral_halitosis_notice", "明显口气或被他人提醒", 0, 4, "false", "GIP", "true", "true", "direct_merge"],
  ["Q17", "host_sleep_duration", "平均每晚睡眠时长", 0, 4, "false", "HSD", "true", "true", "direct_merge"],
  ["Q18", "host_late_sleep_freq", "较晚入睡频率", 0, 4, "false", "HSD", "true", "true", "direct_merge"],
  ["Q19", "host_stress_level", "主观压力水平", 0, 4, "false", "HSD", "true", "true", "direct_merge"],
  ["Q20", "host_dry_mouth_breathing", "口干、口呼吸或晨起口腔较干", 0, 4, "false", "HSD", "true", "true", "direct_merge"],
  ["Q21", "medicine_antibiotics_recent", "过去1个月抗生素使用", 0, 4, "false", "", "false", "true", "direct_merge"],
  ["Q22", "medicine_mouthwash_recent", "连续使用抑菌型漱口水", 0, 4, "false", "", "false", "true", "direct_merge"],
  ["Q23", "habit_smoking_vaping", "吸烟或电子烟情况", 0, 4, "false", "", "false", "true", "direct_merge"],
];

// questionnaire_data 样例行（动态列：匿名编码、班级后跟所有问卷题目）
const QUESTIONNAIRE_HEADERS = ["匿名编码", "班级",
  "Q2","Q3","Q4","Q5","Q6","Q7","Q8","Q9","Q10","Q11","Q12","Q13",
  "Q14","Q15","Q16","Q17","Q18","Q19","Q20","Q21","Q22","Q23"];
const QUESTIONNAIRE_ROWS = [
  QUESTIONNAIRE_HEADERS,
  ["A01","示例班A", 1,3,2,0,2,3,0,1,2,2,3,1,2,0,1,3,1,2,0,0,1,0],
  ["A02","示例班A", 3,1,4,2,1,2,3,2,1,0,2,4,1,3,0,1,2,0,3,1,0,2],
  ["C01","示例班C", 0,2,1,3,4,2,1,0,3,2,1,4,2,0,1,3,2,4,1,0,0,1],
];

const INDEX_CONFIG_ROWS = [
  ["指标编号","指标概念编号","指标名称","英文全称","指标说明","组成题目","计算方法","权重","反向题目","输出量程","高低分组方法","低分标签","高分标签","解释提示","跨年可比","合并策略","公式签名"],
  ["SAP","idx_sugar_acid_pressure","糖酸压力指数","Sugar-Acid Pressure Index","糖酸暴露压力评分","Q2,Q3,Q4,Q5","sum_scaled","","","100","median","低评分组","高评分组","分数越高，提示糖酸暴露压力越大。","true","direct_merge","sum_scaled:Q2,Q3,Q4,Q5:scale100"],
  ["PNE","idx_plant_nitrate_exposure","植物硝酸盐暴露指数","Plant Nitrate Exposure Index","植物来源硝酸盐底物暴露评分","Q6,Q7","sum_scaled","","","100","median","低评分组","高评分组","分数越高，提示植物来源硝酸盐底物暴露越高。","true","direct_merge","sum_scaled:Q6,Q7:scale100"],
  ["BCI","idx_biofilm_control","菌斑控制指数","Biofilm Control Index","日常菌斑控制行为评分","Q9,Q10,Q11,Q12,Q13","sum_scaled","","","100","median","低评分组","高评分组","分数越高，提示日常菌斑控制行为越充分。","true","direct_merge","sum_scaled:Q9,Q10,Q11,Q12,Q13:scale100"],
  ["GIP","idx_gingival_inflammation_proxy","牙龈炎症代理指数","Gingival Inflammation Proxy Index","牙龈炎症相关症状评分","Q14,Q15,Q16","sum_scaled","","","100","median","低评分组","高评分组","分数越高，提示近期牙龈炎症相关症状越明显。","true","direct_merge","sum_scaled:Q14,Q15,Q16:scale100"],
  ["HSD","idx_host_status_disturbance","宿主状态扰动指数","Host Status Disturbance Index","宿主状态扰动评分","Q17,Q18,Q19,Q20","sum_scaled","","","100","median","低评分组","高评分组","分数越高，提示睡眠、压力、口干/口呼吸等宿主状态扰动越明显。","true","direct_merge","sum_scaled:Q17,Q18,Q19,Q20:scale100"],
];

const TARGET_CONFIG_ROWS = [
  ["菌种编号","菌种概念编号","短名称","中文名称","拉丁名","胶图列名","数据类型","检测方法","阴阳性规则","是否参与关联分析","阳性值","阴性值","预期条带bp","跨年可比","合并策略"],
  ["gel_16S","target_16s_control","16S","16S rRNA 内参","","16S","binary_pcr","endpoint_pcr_gel","1_vs_0_default","false","1,+,阳性","0,-,阴性","460","true","direct_merge"],
  ["gel_Ss","target_streptococcus_sanguinis","S. sanguinis","链球菌 S. sanguinis","Streptococcus sanguinis","Ss","binary_pcr","endpoint_pcr_gel","1_vs_0_default","true","1,+,阳性","0,-,阴性","475","true","direct_merge"],
  ["gel_N","target_neisseria","Neisseria","奈瑟菌 Neisseria","Neisseria","N","binary_pcr","endpoint_pcr_gel","1_vs_0_default","true","1,+,阳性","0,-,阴性","103","true","direct_merge"],
  ["gel_R","target_rothia","Rothia","罗斯氏菌 Rothia","Rothia","R","binary_pcr","endpoint_pcr_gel","1_vs_0_default","true","1,+,阳性","0,-,阴性","842","true","direct_merge"],
  ["gel_Sm","target_streptococcus_mutans","S. mutans","变形链球菌 S. mutans","Streptococcus mutans","Sm","binary_pcr","endpoint_pcr_gel","1_vs_0_default","true","1,+,阳性","0,-,阴性","517","true","direct_merge"],
  ["gel_Pg","target_porphyromonas_gingivalis","P. gingivalis","牙龈卟啉单胞菌 P. gingivalis","Porphyromonas gingivalis","Pg","binary_pcr","endpoint_pcr_gel","1_vs_0_default","true","1,+,阳性","0,-,阴性","404","true","direct_merge"],
];

const GEL_MATRIX_ROWS = [
  ["匿名编码", "班级", "16S", "Ss", "N", "R", "Sm", "Pg"],
  ["A01", "示例班A",  1, 0, 1, 0, 1, 0],
  ["A02", "示例班A",  1, 1, 0, 1, 0, 0],
  ["C01", "示例班C",  1, 0, 0, 1, 1, 0],
];

const INSTRUCTION_ROWS = [
  ["使用说明", "填写要求", "常见错误"],
  ["总体流程", "教师/助教只维护本 Excel 模板；admin.html 会在浏览器本地生成 data.generated.js、data.generated.json 和报告。", "不要直接编辑最终 week4-data.js；生成文件需由维护者审核后部署。"],
  ["course_config", "选填。填写课程名称、年份、默认班级、数据来源等配置。配置项请保留英文 key。", "defaultClass 应与 students 中的班级一致。"],
  ["students", "必填。每行一名学生，班级、组号、组内序号、匿名编码都必填。", "匿名编码重复、班级为空、组号为空会阻断导出。"],
  ["question_config", "必填。每行一道问卷题目，题目编号建议使用 Q2、Q3 等格式。", "最低分/最高分需为数字；是否反向计分填 true/false 或 是/否。"],
  ["questionnaire_data", "必填。每行一名学生作答，前两列为匿名编码和班级，后续每列一道题。", "题目列名必须能与 question_config 的题目编号对应。"],
  ["index_config", "必填。组成题目用逗号分隔；计算方法仅支持 sum、mean、sum_scaled、weighted_sum、weighted_sum_scaled、reverse_sum_scaled、threshold_binary。", "权重数量必须与组成题目数量一致；不支持任意 JS 公式。"],
  ["target_config", "选填。每行一个菌种/靶标，胶图列名对应 gel_matrix 中的列。", "菌种编号建议以 gel_ 开头，例如 gel_Pg。"],
  ["gel_matrix", "选填。每行一名学生，每个菌种列填 0/1、+/-、阳性/阴性、有/无等。", "无法识别的胶图值会阻断导出。"],
  ["安全边界", "本工具不会上传服务器，不会保存到服务器，不会自动发布。", "维护者口令如后续添加，也只能作为防误触提醒，不是严格安全认证。"],
  ["跨年度字段", "datasetId、datasetVersion、courseYear、compatibleGroup、conceptId 等字段用于后续兼容性检查。", "这些字段不会触发自动合并；无法确认兼容的变量必须人工确认。"],
];

// ── 工具函数 ──────────────────────────────────────────────────────────────────

function makeSheet(rows) {
  if (!window.XLSX) throw new Error("SheetJS (XLSX) 未加载");
  return window.XLSX.utils.aoa_to_sheet(rows);
}

function setColumnWidths(sheet, widths) {
  sheet["!cols"] = widths.map((w) => ({ wch: w }));
}

// ── 主函数 ────────────────────────────────────────────────────────────────────

/**
 * 生成标准 Excel 模板 Workbook
 */
export function buildTemplateWorkbook() {
  if (!window.XLSX) {
    throw new Error("SheetJS 库尚未加载，无法生成模板。");
  }
  const wb = window.XLSX.utils.book_new();

  const instructionSheet = makeSheet(INSTRUCTION_ROWS);
  setColumnWidths(instructionSheet, [18, 80, 54]);
  window.XLSX.utils.book_append_sheet(wb, instructionSheet, "使用说明");

  const courseSheet = makeSheet(COURSE_CONFIG_ROWS);
  setColumnWidths(courseSheet, [20, 25, 40]);
  window.XLSX.utils.book_append_sheet(wb, courseSheet, "course_config");

  const studentsSheet = makeSheet(STUDENTS_ROWS);
  setColumnWidths(studentsSheet, [12, 8, 12, 12, 20]);
  window.XLSX.utils.book_append_sheet(wb, studentsSheet, "students");

  const qcSheet = makeSheet(QUESTION_CONFIG_ROWS);
  setColumnWidths(qcSheet, [14, 26, 40, 10, 10, 14, 14, 14, 12, 14]);
  window.XLSX.utils.book_append_sheet(wb, qcSheet, "question_config");

  const qdSheet = makeSheet(QUESTIONNAIRE_ROWS);
  window.XLSX.utils.book_append_sheet(wb, qdSheet, "questionnaire_data");

  const icSheet = makeSheet(INDEX_CONFIG_ROWS);
  setColumnWidths(icSheet, [10, 28, 22, 36, 30, 24, 18, 16, 18, 12, 14, 12, 12, 40, 12, 14, 36]);
  window.XLSX.utils.book_append_sheet(wb, icSheet, "index_config");

  const tcSheet = makeSheet(TARGET_CONFIG_ROWS);
  setColumnWidths(tcSheet, [12, 30, 16, 24, 30, 14, 16, 20, 18, 20, 16, 16, 12, 12, 14]);
  window.XLSX.utils.book_append_sheet(wb, tcSheet, "target_config");

  const gmSheet = makeSheet(GEL_MATRIX_ROWS);
  window.XLSX.utils.book_append_sheet(wb, gmSheet, "gel_matrix");

  return wb;
}

/**
 * 下载标准 Excel 模板
 */
export function downloadTemplate() {
  const wb = buildTemplateWorkbook();
  const wbout = window.XLSX.write(wb, { bookType: "xlsx", type: "array" });
  const blob = new Blob([wbout], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "ET_Teaching_Toolbox_数据导入标准模板.xlsx";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

/**
 * 已知 sheet 名称（用于初始映射建议）
 */
export const KNOWN_SHEET_NAMES = {
  course_config:      ["course_config", "课程配置", "config", "配置"],
  students:           ["students", "学生名单", "名单", "student"],
  question_config:    ["question_config", "题目配置", "问卷配置", "questions"],
  questionnaire_data: ["questionnaire_data", "问卷数据", "答卷数据", "questionnaire"],
  index_config:       ["index_config", "指标配置", "index", "indices"],
  target_config:      ["target_config", "菌种配置", "靶标配置", "targets", "target"],
  gel_matrix:         ["gel_matrix", "胶图矩阵", "胶图", "gel", "matrix"],
};

/**
 * 根据 workbook 中实际存在的 sheet 名称，猜测各类别对应的 sheet
 */
export function guessSheetMapping(sheetNames) {
  const result = {};
  const lowerNames = sheetNames.map((n) => n.toLowerCase().replace(/[\s_\-]/g, ""));

  for (const [category, aliases] of Object.entries(KNOWN_SHEET_NAMES)) {
    let found = null;
    for (const alias of aliases) {
      const normAlias = alias.toLowerCase().replace(/[\s_\-]/g, "");
      const idx = lowerNames.indexOf(normAlias);
      if (idx !== -1) { found = sheetNames[idx]; break; }
    }
    // 包含匹配兜底
    if (!found) {
      for (const alias of aliases) {
        const normAlias = alias.toLowerCase().replace(/[\s_\-]/g, "");
        const idx = lowerNames.findIndex((n) => n.includes(normAlias));
        if (idx !== -1) { found = sheetNames[idx]; break; }
      }
    }
    result[category] = found || null;
  }
  return result;
}
