/*
 * 《ET创新实验》教学工具箱 · 教师端数据管理工具
 * Copyright © 2026 Zhang Yuhang (张宇航). SPDX-License-Identifier: MIT
 * admin-app.js — 主向导控制器（步骤管理、UI 渲染、事件绑定）
 */

"use strict";

import { escapeHtml, generateTimestamp, downloadFile } from "./admin-core.js";
import { downloadTemplate, guessSheetMapping, KNOWN_SHEET_NAMES } from "./admin-template.js";
import {
  readWorkbook, sheetToRawRows, extractHeadersAndData,
  guessStudentMappings, guessGelMappings,
  detectQuestionColumns, detectGelTargetColumns,
  parseCourseConfig, parseQuestionConfig, parseIndexConfig,
  parseTargetConfig, parseStudents, parseQuestionnaireData, parseGelMatrix,
} from "./admin-parser.js";
import { runAllValidation } from "./admin-validator.js";
import {
  mergeSamplesWithQuestionnaire, computeAllIndices, mergeGelData,
} from "./admin-calculator.js";
import {
  buildDataObject, downloadDataJson, downloadDataJs, downloadImportReport,
} from "./admin-exporter.js";

// ── 全局状态 ─────────────────────────────────────────────────────────────────

const state = {
  currentStep: 1,
  fileName: null,
  workbook: null,
  sheetNames: [],

  // Step 2: sheet 选择
  sheetSelection: {},   // category → sheetName

  // Step 3: 表头行
  headerRows: {},       // sheetName → headerRowIndex (0-based)

  // Step 4: 字段映射
  studentMappings: {},  // fieldKey → { col, confidence }
  gelIdCol: null,
  gelClassCol: null,
  questionCols: [],     // 问卷题目列名
  gelTargetCols: [],    // 胶图菌种列名

  // 解析结果
  courseConfig: {},
  students: [],
  questionConfig: {},
  questionnaireData: [],
  indexConfig: {},
  targetConfig: {},
  gelData: [],

  // 计算结果
  finalSamples: [],
  validationResult: null,
};

// ── 工具 ─────────────────────────────────────────────────────────────────────

function $(id) { return document.getElementById(id); }
function show(id) { const el = $(id); if (el) el.style.display = ""; }
function hide(id) { const el = $(id); if (el) el.style.display = "none"; }
function setText(id, text) { const el = $(id); if (el) el.textContent = text; }

function setHtml(id, html) {
  const el = $(id);
  if (el) el.innerHTML = html;
}

function msgHtml(level, code, msg, detail) {
  const labels = { error: "错误", warning: "警告", info: "提示", success: "成功" };
  const cls = level === "error" ? "msg-error" : level === "warning" ? "msg-warning" :
              level === "success" ? "msg-success" : "msg-info";
  return `<div class="msg ${cls}">
    <strong>[${escapeHtml(code)}]</strong>
    ${escapeHtml(msg)}
    ${detail ? `<div class="detail">${escapeHtml(detail)}</div>` : ""}
  </div>`;
}

function renderMsgList(items) {
  if (!items || items.length === 0) return '<div class="msg msg-success">✓ 无问题</div>';
  return '<ul class="msg-list">' + items.map((m) =>
    `<li>${msgHtml(m.level, m.code, m.msg, m.detail)}</li>`
  ).join("") + "</ul>";
}

// ── 步骤导航 ─────────────────────────────────────────────────────────────────

function goToStep(n) {
  state.currentStep = n;
  document.querySelectorAll(".step-panel").forEach((el) => el.classList.remove("active"));
  document.querySelectorAll(".step-nav-item").forEach((el) => {
    const sn = parseInt(el.dataset.step, 10);
    el.classList.toggle("active", sn === n);
    el.classList.toggle("done", sn < n);
  });
  const panel = $(`step-${n}`);
  if (panel) {
    panel.classList.add("active");
    panel.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  renderStep(n);
}

// ── 各步骤渲染 ───────────────────────────────────────────────────────────────

function renderStep(n) {
  if (n === 2) renderStep2();
  if (n === 3) renderStep3();
  if (n === 4) renderStep4();
  if (n === 5) renderStep5();
  if (n === 6) renderStep6();
}

// Step 2: Sheet 选择
function renderStep2() {
  const container = $("sheet-mapping-form");
  if (!container) return;

  const categories = {
    students:           "学生名单（必填）",
    questionnaire_data: "问卷数据（必填）",
    question_config:    "题目配置（必填）",
    index_config:       "指标配置（必填）",
    target_config:      "菌种配置（选填）",
    gel_matrix:         "胶图矩阵（选填）",
    course_config:      "课程配置（必填）",
  };

  const guess = guessSheetMapping(state.sheetNames);
  let html = "";
  for (const [cat, label] of Object.entries(categories)) {
    const guessed = guess[cat];
    if (guessed && !state.sheetSelection[cat]) state.sheetSelection[cat] = guessed;
    const current = state.sheetSelection[cat] || "";
    html += `<div class="sheet-grid">
      <div class="sheet-label">${escapeHtml(label)}</div>
      <select id="sheet-sel-${cat}" data-category="${cat}">
        <option value="">（不导入）</option>
        ${state.sheetNames.map((n) => `<option value="${escapeHtml(n)}" ${n === current ? "selected" : ""}>${escapeHtml(n)}</option>`).join("")}
      </select>
    </div>`;
  }
  container.innerHTML = html;

  container.querySelectorAll("select").forEach((sel) => {
    sel.addEventListener("change", () => {
      state.sheetSelection[sel.dataset.category] = sel.value || null;
    });
  });
}

// Step 3: 表头行选择
function renderStep3() {
  const container = $("header-row-form");
  if (!container) return;

  const activeCategories = Object.entries(state.sheetSelection)
    .filter(([, v]) => v)
    .map(([cat, sheet]) => ({ cat, sheet }));

  if (activeCategories.length === 0) {
    container.innerHTML = '<div class="msg msg-warning">请先在上一步选择 Sheet。</div>';
    return;
  }

  let html = "";
  for (const { cat, sheet } of activeCategories) {
    const rows = sheetToRawRows(state.workbook, sheet);
    const current = state.headerRows[sheet] ?? 0;
    // 预览前 8 行
    const previewRows = rows.slice(0, Math.min(8, rows.length));
    html += `<div class="card" style="margin-bottom:16px;">
      <h3>${escapeHtml(cat)} → ${escapeHtml(sheet)}</h3>
      <div class="form-row">
        <label for="hdr-${escapeHtml(sheet)}">表头行（第几行，1起算）</label>
        <input type="number" id="hdr-${escapeHtml(sheet)}" min="1" max="${rows.length}"
          value="${current + 1}" data-sheet="${escapeHtml(sheet)}" style="width:100px">
        <span class="hint">通常为第 1 行</span>
      </div>
      <div class="data-table-wrap" style="max-height:180px;overflow:auto;">
        <table>
          <tbody>
            ${previewRows.map((row, ri) =>
              `<tr style="${ri === current ? "background:#e8f0fa;font-weight:700;" : ""}">
                <td style="background:#f1f5f9;color:#888;width:36px;">${ri + 1}</td>
                ${row.slice(0, 12).map((cell) => `<td>${escapeHtml(String(cell ?? ""))}</td>`).join("")}
              </tr>`
            ).join("")}
          </tbody>
        </table>
      </div>
    </div>`;
  }
  container.innerHTML = html;

  container.querySelectorAll("input[type=number]").forEach((inp) => {
    inp.addEventListener("change", () => {
      const sheet = inp.dataset.sheet;
      const val = Math.max(1, parseInt(inp.value, 10) || 1);
      state.headerRows[sheet] = val - 1;
    });
  });
}

// Step 4: 字段映射
function renderStep4() {
  const container = $("mapping-form");
  if (!container) return;

  // 重新解析各 sheet 数据
  parseAllSheets();

  let html = "";

  // ── 学生名单字段映射
  const stuSheet = state.sheetSelection["students"];
  if (stuSheet) {
    const rows = sheetToRawRows(state.workbook, stuSheet);
    const hdrIdx = state.headerRows[stuSheet] ?? 0;
    const { headers } = extractHeadersAndData(rows, hdrIdx);
    const guess = guessStudentMappings(headers);
    Object.assign(state.studentMappings, guess);

    html += `<div class="card"><h2>学生名单字段映射（必填）</h2>
      <p class="hint" style="margin-bottom:12px;">请确认每个字段对应的 Excel 列名。高置信度（绿色）为自动识别，低置信度（橙色）需人工确认。</p>`;
    for (const [field, { col, confidence }] of Object.entries(state.studentMappings)) {
      const confLabel = confidence === "high" ? '<span class="confidence-high">● 高置信度</span>'
                      : confidence === "low"  ? '<span class="confidence-low">● 低置信度，请确认</span>'
                      :                         '<span class="confidence-none">● 未识别，请手动选择</span>';
      html += `<div class="mapping-grid">
        <div class="mapping-label">${escapeHtml(field)}</div>
        <select id="map-stu-${escapeHtml(field)}" data-field="${escapeHtml(field)}">
          <option value="">（不映射）</option>
          ${headers.map((h) => `<option value="${escapeHtml(h)}" ${h === col ? "selected" : ""}>${escapeHtml(h)}</option>`).join("")}
        </select>
        <div>${confLabel}</div>
      </div>`;
    }
    html += "</div>";
  }

  // ── 问卷数据：id/className 映射 + 自动检测题目列
  const qdSheet = state.sheetSelection["questionnaire_data"];
  if (qdSheet) {
    const rows = sheetToRawRows(state.workbook, qdSheet);
    const hdrIdx = state.headerRows[qdSheet] ?? 0;
    const { headers } = extractHeadersAndData(rows, hdrIdx);
    const qCols = detectQuestionColumns(headers);
    state.questionCols = qCols;
    const idGuess = headers.find((h) => /^id$/i.test(h.trim())) || headers.find((h) => /编号|id|code/i.test(h)) || headers[0];
    const clsGuess = headers.find((h) => /班级|class/i.test(h)) || "";

    html += `<div class="card"><h2>问卷数据字段映射</h2>
      <div class="form-grid" style="margin-bottom:12px;">
        <div class="form-row">
          <label>id 列（匿名编码）</label>
          <select id="map-qd-id">
            ${headers.map((h) => `<option value="${escapeHtml(h)}" ${h === idGuess ? "selected" : ""}>${escapeHtml(h)}</option>`).join("")}
          </select>
        </div>
        <div class="form-row">
          <label>className 列（班级）</label>
          <select id="map-qd-class">
            <option value="">（无此列）</option>
            ${headers.map((h) => `<option value="${escapeHtml(h)}" ${h === clsGuess ? "selected" : ""}>${escapeHtml(h)}</option>`).join("")}
          </select>
        </div>
      </div>
      <div class="msg msg-info">
        <strong>自动识别到 ${qCols.length} 个题目列</strong>
        ${escapeHtml(qCols.join("、") || "（未识别到题目列，请检查列名格式，应为 Q2、Q3 等）")}
      </div>
    </div>`;
  }

  // ── 胶图矩阵：id/className + 菌种列
  const gelSheet = state.sheetSelection["gel_matrix"];
  if (gelSheet) {
    const rows = sheetToRawRows(state.workbook, gelSheet);
    const hdrIdx = state.headerRows[gelSheet] ?? 0;
    const { headers } = extractHeadersAndData(rows, hdrIdx);
    const gelCols = detectGelTargetColumns(headers);
    state.gelTargetCols = gelCols;
    const idGuess = headers.find((h) => /^id$/i.test(h.trim())) || headers[0];
    const clsGuess = headers.find((h) => /班级|class/i.test(h)) || "";

    html += `<div class="card"><h2>胶图矩阵字段映射</h2>
      <div class="form-grid" style="margin-bottom:12px;">
        <div class="form-row">
          <label>id 列（匿名编码）</label>
          <select id="map-gel-id">
            ${headers.map((h) => `<option value="${escapeHtml(h)}" ${h === idGuess ? "selected" : ""}>${escapeHtml(h)}</option>`).join("")}
          </select>
        </div>
        <div class="form-row">
          <label>className 列（班级）</label>
          <select id="map-gel-class">
            <option value="">（无此列）</option>
            ${headers.map((h) => `<option value="${escapeHtml(h)}" ${h === clsGuess ? "selected" : ""}>${escapeHtml(h)}</option>`).join("")}
          </select>
        </div>
      </div>
      <div class="msg msg-info">
        <strong>自动识别到 ${gelCols.length} 个菌种列</strong>
        ${escapeHtml(gelCols.join("、") || "（未识别到菌种列）")}
      </div>
    </div>`;
  }

  container.innerHTML = html || '<div class="msg msg-warning">未选择任何 Sheet，请返回上一步。</div>';

  // 绑定学生映射 select 变化
  container.querySelectorAll("[id^='map-stu-']").forEach((sel) => {
    sel.addEventListener("change", () => {
      const field = sel.dataset.field;
      if (state.studentMappings[field]) {
        state.studentMappings[field].col = sel.value || null;
      }
    });
  });
}

// Step 5: 校验结果渲染
function renderStep5() {
  // 重新解析+校验
  parseAllSheets();
  computeAndValidate();

  const vr = state.validationResult;
  if (!vr) return;

  const summaryEl = $("validation-summary");
  if (summaryEl) {
    if (vr.hasBlockingErrors) {
      summaryEl.className = "summary-bar summary-error";
      summaryEl.innerHTML = `✗ 发现 ${vr.errors.length} 个错误，必须修正后才能继续。`;
    } else if (vr.warnings.length > 0) {
      summaryEl.className = "summary-bar summary-warn";
      summaryEl.innerHTML = `⚠ 发现 ${vr.warnings.length} 个警告，建议确认后继续。`;
    } else {
      summaryEl.className = "summary-bar summary-pass";
      summaryEl.innerHTML = `✓ 校验通过，共 ${vr.infos.length} 条提示信息。`;
    }
  }

  setHtml("validation-errors",   renderMsgList(vr.errors));
  setHtml("validation-warnings", renderMsgList(vr.warnings));
  setHtml("validation-infos",    renderMsgList(vr.infos));

  const nextBtn = $("btn-step5-next");
  if (nextBtn) nextBtn.disabled = vr.hasBlockingErrors;
}

// Step 6: 数据预览
function renderStep6() {
  // 统计数字
  const samples = state.finalSamples;
  const classes = [...new Set(samples.map((s) => s.className).filter(Boolean))];
  const idxKeys = Object.keys(state.indexConfig);
  const gelKeys = Object.keys(state.targetConfig);

  setHtml("preview-stats", `
    <div class="stat-grid">
      <div class="stat-box"><div class="stat-num">${samples.length}</div><div class="stat-label">样本总数</div></div>
      <div class="stat-box"><div class="stat-num">${classes.length}</div><div class="stat-label">班级数</div></div>
      <div class="stat-box"><div class="stat-num">${state.questionCols.length}</div><div class="stat-label">问卷题目</div></div>
      <div class="stat-box"><div class="stat-num">${idxKeys.length}</div><div class="stat-label">计算指标</div></div>
      <div class="stat-box"><div class="stat-num">${gelKeys.length}</div><div class="stat-label">菌种靶标</div></div>
    </div>
  `);

  // 样本表格预览（前 20 行）
  const previewSamples = samples.slice(0, 20);
  if (previewSamples.length === 0) {
    setHtml("preview-table", '<div class="msg msg-warning">无样本数据。</div>');
    return;
  }

  // 构建展示列
  const showCols = ["id", "className", "group", "memberRank",
    ...idxKeys.flatMap((k) => [`${k}_raw`, k]),
    ...gelKeys,
  ].filter((c) => previewSamples.some((s) => s[c] !== undefined));

  const thead = showCols.map((c) => `<th>${escapeHtml(c)}</th>`).join("");
  const tbody = previewSamples.map((s) =>
    `<tr>${showCols.map((c) => {
      const v = s[c];
      if (v === null || v === undefined) return `<td class="cell-null">—</td>`;
      if (typeof v === "string" && v.startsWith("__UNRECOGNIZED__")) return `<td class="cell-error">${escapeHtml(v.replace("__UNRECOGNIZED__:", "⚠ "))}</td>`;
      return `<td>${escapeHtml(String(v))}</td>`;
    }).join("")}</tr>`
  ).join("");

  setHtml("preview-table", `
    <div class="data-table-wrap" style="max-height:400px;overflow:auto;">
      <table><thead><tr>${thead}</tr></thead><tbody>${tbody}</tbody></table>
    </div>
    ${samples.length > 20 ? `<p class="hint" style="margin-top:6px;">仅展示前 20 行，共 ${samples.length} 条。</p>` : ""}
  `);
}

// ── 数据解析 ─────────────────────────────────────────────────────────────────

function parseAllSheets() {
  if (!state.workbook) return;

  // course_config
  const ccSheet = state.sheetSelection["course_config"];
  if (ccSheet) {
    const rows = sheetToRawRows(state.workbook, ccSheet);
    const { dataRows } = extractHeadersAndData(rows, state.headerRows[ccSheet] ?? 0);
    state.courseConfig = parseCourseConfig(dataRows);
  }

  // question_config
  const qcSheet = state.sheetSelection["question_config"];
  if (qcSheet) {
    const rows = sheetToRawRows(state.workbook, qcSheet);
    const { dataRows } = extractHeadersAndData(rows, state.headerRows[qcSheet] ?? 0);
    state.questionConfig = parseQuestionConfig(dataRows);
  }

  // index_config
  const icSheet = state.sheetSelection["index_config"];
  if (icSheet) {
    const rows = sheetToRawRows(state.workbook, icSheet);
    const { dataRows } = extractHeadersAndData(rows, state.headerRows[icSheet] ?? 0);
    state.indexConfig = parseIndexConfig(dataRows);
  }

  // target_config
  const tcSheet = state.sheetSelection["target_config"];
  if (tcSheet) {
    const rows = sheetToRawRows(state.workbook, tcSheet);
    const { dataRows } = extractHeadersAndData(rows, state.headerRows[tcSheet] ?? 0);
    state.targetConfig = parseTargetConfig(dataRows);
  }

  // students
  const stuSheet = state.sheetSelection["students"];
  if (stuSheet) {
    const rows = sheetToRawRows(state.workbook, stuSheet);
    const { dataRows } = extractHeadersAndData(rows, state.headerRows[stuSheet] ?? 0);
    state.students = parseStudents(dataRows, state.studentMappings);
  }

  // questionnaire_data
  const qdSheet = state.sheetSelection["questionnaire_data"];
  if (qdSheet) {
    const rows = sheetToRawRows(state.workbook, qdSheet);
    const { headers, dataRows } = extractHeadersAndData(rows, state.headerRows[qdSheet] ?? 0);
    if (state.questionCols.length === 0) state.questionCols = detectQuestionColumns(headers);
    const idCol = $("map-qd-id")?.value || headers[0] || "id";
    const clsCol = $("map-qd-class")?.value || "";
    state.questionnaireData = parseQuestionnaireData(dataRows, idCol, clsCol, state.questionCols);
  }

  // gel_matrix
  const gelSheet = state.sheetSelection["gel_matrix"];
  if (gelSheet) {
    const rows = sheetToRawRows(state.workbook, gelSheet);
    const { headers, dataRows } = extractHeadersAndData(rows, state.headerRows[gelSheet] ?? 0);
    if (state.gelTargetCols.length === 0) state.gelTargetCols = detectGelTargetColumns(headers);
    const idCol = $("map-gel-id")?.value || headers[0] || "id";
    const clsCol = $("map-gel-class")?.value || "";
    state.gelData = parseGelMatrix(dataRows, idCol, clsCol, state.gelTargetCols, state.targetConfig);
  }
}

function computeAndValidate() {
  // 合并 + 计算
  const merged = mergeSamplesWithQuestionnaire(state.students, state.questionnaireData);
  const { enrichedSamples, calcErrors } = computeAllIndices(merged, state.indexConfig, state.questionConfig);
  state.finalSamples = mergeGelData(enrichedSamples, state.gelData);

  // 校验
  state.validationResult = runAllValidation({
    courseConfig: state.courseConfig,
    students: state.students,
    questionnaireData: state.questionnaireData,
    gelData: state.gelData,
    questionConfig: state.questionConfig,
    indexConfig: state.indexConfig,
    targetConfig: state.targetConfig,
    questionCols: state.questionCols,
  });

  // 将计算错误追加到校验结果
  if (calcErrors.length > 0) {
    state.validationResult.warnings.push({
      level: "warning",
      code: "CALC_PARTIAL_ERROR",
      msg: `${calcErrors.length} 个指标计算出现部分异常（通常为缺失值，已以 null 填充）。`,
      detail: calcErrors.slice(0, 5).map((e) => `id=${e.id} ${e.indexKey}: ${e.error}`).join("；"),
    });
  }
}

// ── 事件绑定 ──────────────────────────────────────────────────────────────────

export function initAdminApp() {
  // 模板下载
  $("btn-download-template")?.addEventListener("click", () => {
    try { downloadTemplate(); }
    catch (e) { alert("模板生成失败：" + e.message); }
  });

  // Step 1 → Step 2
  $("btn-step1-next")?.addEventListener("click", () => goToStep(2));

  // 文件拖放区
  const dropzone = $("dropzone");
  const fileInput = $("file-input");

  dropzone?.addEventListener("click", () => fileInput?.click());
  dropzone?.addEventListener("dragover", (e) => { e.preventDefault(); dropzone.classList.add("dragover"); });
  dropzone?.addEventListener("dragleave", () => dropzone.classList.remove("dragover"));
  dropzone?.addEventListener("drop", (e) => {
    e.preventDefault();
    dropzone.classList.remove("dragover");
    const file = e.dataTransfer.files[0];
    if (file) handleFileUpload(file);
  });

  fileInput?.addEventListener("change", () => {
    if (fileInput.files[0]) handleFileUpload(fileInput.files[0]);
  });

  // 步骤按钮
  $("btn-step2-next")?.addEventListener("click", () => {
    const required = ["course_config", "students", "questionnaire_data", "question_config", "index_config"];
    const missing = required.filter((c) => !state.sheetSelection[c]);
    if (missing.length > 0) {
      alert(`以下必填 Sheet 未选择：${missing.join("、")}。请先选择后再继续。`);
      return;
    }
    goToStep(3);
  });

  $("btn-step3-back")?.addEventListener("click", () => goToStep(2));
  $("btn-step3-next")?.addEventListener("click", () => goToStep(4));
  $("btn-step4-back")?.addEventListener("click", () => goToStep(3));
  $("btn-step4-next")?.addEventListener("click", () => goToStep(5));
  $("btn-step5-back")?.addEventListener("click", () => goToStep(4));
  $("btn-step5-next")?.addEventListener("click", () => goToStep(6));
  $("btn-step6-back")?.addEventListener("click", () => goToStep(5));
  $("btn-step6-next")?.addEventListener("click", () => goToStep(7));

  // Step 7 导出按钮
  $("btn-export-json")?.addEventListener("click", () => {
    try { downloadDataJson(state); }
    catch (e) { alert("JSON 导出失败：" + e.message); }
  });
  $("btn-export-js")?.addEventListener("click", () => {
    try { downloadDataJs(state); }
    catch (e) { alert("JS 导出失败：" + e.message); }
  });
  $("btn-export-report")?.addEventListener("click", () => {
    try { downloadImportReport(state, state.validationResult); }
    catch (e) { alert("报告导出失败：" + e.message); }
  });
  $("btn-export-all")?.addEventListener("click", async () => {
    try {
      downloadDataJson(state);
      await new Promise((r) => setTimeout(r, 300));
      downloadDataJs(state);
      await new Promise((r) => setTimeout(r, 300));
      downloadImportReport(state, state.validationResult);
    } catch (e) { alert("批量导出失败：" + e.message); }
  });
}

// ── 文件处理 ─────────────────────────────────────────────────────────────────

async function handleFileUpload(file) {
  const statusEl = $("upload-status");
  if (statusEl) statusEl.innerHTML = '<span class="spinner"></span> 正在解析文件…';

  try {
    const { workbook, sheetNames } = await readWorkbook(file);
    state.workbook = workbook;
    state.sheetNames = sheetNames;
    state.fileName = file.name;
    // 重置下游状态
    state.sheetSelection = {};
    state.headerRows = {};
    state.studentMappings = {};
    state.questionCols = [];
    state.gelTargetCols = [];

    if (statusEl) statusEl.innerHTML = `
      <div class="msg msg-success">
        <strong>文件解析成功</strong>
        ${escapeHtml(file.name)}，共识别到 ${sheetNames.length} 个 Sheet：${sheetNames.map((n) => `<em>${escapeHtml(n)}</em>`).join("、")}
      </div>`;

    const nextBtn = $("btn-step1-next");
    if (nextBtn) nextBtn.disabled = false;
  } catch (e) {
    if (statusEl) statusEl.innerHTML = `<div class="msg msg-error"><strong>解析失败</strong>${escapeHtml(e.message)}</div>`;
  }
}
