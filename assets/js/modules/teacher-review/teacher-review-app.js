/*
 * 《ET创新实验》教学工具箱 · 教师离线汇总工具
 * Copyright © 2026 Zhang Yuhang (张宇航). SPDX-License-Identifier: MIT
 */

"use strict";

const state = {
  submissions: [],
  issues: [],
};

const MIN_SCHEMA_VERSION = "4.3.0";

const fileInput = document.getElementById("reviewFileInput");
const dropzone = document.getElementById("reviewDropzone");
const statsEl = document.getElementById("reviewStats");
const issuesEl = document.getElementById("reviewIssues");
const tableBody = document.querySelector("#reviewTable tbody");
const clearBtn = document.getElementById("clearReviewBtn");
const exportCsvBtn = document.getElementById("exportReviewCsvBtn");
const exportReportBtn = document.getElementById("exportReviewReportBtn");

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;",
  }[ch]));
}

function timestamp() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}_${pad(d.getHours())}${pad(d.getMinutes())}`;
}

function downloadText(content, filename, mime = "text/plain") {
  const blob = new Blob([content], { type: `${mime};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

async function parseFile(file) {
  if (file.name.toLowerCase().endsWith(".zip")) {
    if (!window.JSZip) {
      state.issues.push(issue("error", file.name, "JSZip 未加载，无法读取 zip 提交包。"));
      return;
    }
    const zip = await window.JSZip.loadAsync(file);
    const workspaceEntry = zip.file(/(^|\/)workspace\.json$/i)[0];
    if (!workspaceEntry) {
      state.issues.push(issue("error", file.name, "zip 中未找到 workspace.json。"));
      return;
    }
    const text = await workspaceEntry.async("string");
    addSubmission(JSON.parse(text), file.name);
    return;
  }

  const text = await file.text();
  const json = JSON.parse(text);
  if (json && json.schemaVersion && (json.finalStudentMatrix || json.className || json.groupId)) {
    addSubmission(json, file.name);
  } else {
    state.issues.push(issue("warning", file.name, "该 JSON 不是标准 workspace.json，已跳过。"));
  }
}

function addSubmission(workspace, sourceFileName) {
  const row = normalizeWorkspace(workspace, sourceFileName);
  row.issues = validateSubmission(row, workspace);
  row.warningCount = row.issues.filter((i) => i.level === "warning").length;
  row.errorCount = row.issues.filter((i) => i.level === "error").length;
  state.submissions.push(row);
}

function normalizeWorkspace(workspace, sourceFileName) {
  return {
    className: workspace.className || workspace.classId || "",
    groupId: workspace.groupId || "",
    anonymousCode: workspace.anonymousCode || workspace.sampleId || "",
    memberRank: workspace.memberRank || "",
    selectedIndex: workspace.selectedIndex || workspace.lockedPosterVariable || workspace.lockedPosterVariableKey || workspace.analysisVariable || "",
    posterTitle: workspace.posterTitle || workspace.title || "",
    exportTime: workspace.exportTime || workspace.savedAt || "",
    hasMatrix: !!workspace.finalStudentMatrix,
    hasConclusion: !!String(workspace.studentConclusion || "").trim(),
    hasGelInterpretation: !!String(workspace.gelInterpretation || "").trim(),
    schemaVersion: workspace.schemaVersion || workspace.version || "",
    dataVersion: workspace.dataVersion || workspace.dataMeta?.datasetVersion || "",
    finalStudentMatrix: workspace.finalStudentMatrix || null,
    sourceFileName,
  };
}

function validateSubmission(row, workspace) {
  const issues = [];
  if (!row.className) issues.push(issue("error", row.sourceFileName, "缺少 className。"));
  if (!row.groupId) issues.push(issue("error", row.sourceFileName, "缺少 groupId。"));
  if (!row.anonymousCode) issues.push(issue("warning", row.sourceFileName, "缺少 anonymousCode。"));
  if (!row.hasMatrix) issues.push(issue("error", row.sourceFileName, "缺少 finalStudentMatrix。"));
  if (!row.hasConclusion) issues.push(issue("warning", row.sourceFileName, "缺少 studentConclusion。"));
  if (isOlderSchema(row.schemaVersion, MIN_SCHEMA_VERSION)) {
    issues.push(issue("warning", row.sourceFileName, `schemaVersion 可能过旧：${row.schemaVersion || "未填写"}。`));
  }
  if (row.finalStudentMatrix && !isMatrixComplete(row.finalStudentMatrix)) {
    issues.push(issue("error", row.sourceFileName, "finalStudentMatrix 不完整，存在空值或非 0/1 值。"));
  }
  return issues;
}

function isMatrixComplete(matrix) {
  return Object.values(matrix || {}).every((row) =>
    Object.values(row || {}).every((value) => value === 0 || value === 1)
  );
}

function isOlderSchema(version, minVersion) {
  const parse = (v) => String(v || "0").split(".").map((x) => parseInt(x, 10) || 0);
  const a = parse(version);
  const b = parse(minVersion);
  for (let i = 0; i < Math.max(a.length, b.length); i += 1) {
    if ((a[i] || 0) < (b[i] || 0)) return true;
    if ((a[i] || 0) > (b[i] || 0)) return false;
  }
  return false;
}

function issue(level, sourceFileName, message) {
  return { level, sourceFileName, message };
}

function runCrossSubmissionChecks() {
  const issues = [];
  const byCode = new Map();
  const byGroup = new Map();
  const dataVersions = new Set();

  state.submissions.forEach((row) => {
    if (row.anonymousCode) {
      const arr = byCode.get(row.anonymousCode) || [];
      arr.push(row);
      byCode.set(row.anonymousCode, arr);
    }
    if (row.className || row.groupId) {
      const key = `${row.className}__${row.groupId}`;
      const arr = byGroup.get(key) || [];
      arr.push(row);
      byGroup.set(key, arr);
    }
    if (row.dataVersion) dataVersions.add(row.dataVersion);
  });

  byCode.forEach((rows, code) => {
    if (rows.length > 1) {
      issues.push(issue("error", rows.map((r) => r.sourceFileName).join("、"), `重复 anonymousCode：${code}。`));
    }
  });
  byGroup.forEach((rows, key) => {
    if (rows.length > 1) {
      issues.push(issue("warning", rows.map((r) => r.sourceFileName).join("、"), `同一班级/组号存在多份提交：${key.replace("__", " / ")}。`));
    }
  });
  if (dataVersions.size > 1) {
    issues.push(issue("warning", "全部文件", `dataVersion 不一致：${[...dataVersions].join("、")}。`));
  }
  state.issues = [
    ...state.issues,
    ...state.submissions.flatMap((row) => row.issues),
    ...issues,
  ];
}

function render() {
  const total = state.submissions.length;
  const errorCount = state.issues.filter((i) => i.level === "error").length;
  const warningCount = state.issues.filter((i) => i.level === "warning").length;
  statsEl.innerHTML = [
    stat("提交数", total),
    stat("错误", errorCount),
    stat("警告", warningCount),
    stat("班级数", new Set(state.submissions.map((s) => s.className).filter(Boolean)).size),
  ].join("");

  issuesEl.innerHTML = state.issues.length
    ? state.issues.map((i) => `<div class="issue ${i.level}"><strong>${escapeHtml(i.level)}</strong> · ${escapeHtml(i.sourceFileName)}：${escapeHtml(i.message)}</div>`).join("")
    : (total ? '<div class="issue">未发现错误或警告。</div>' : "尚未上传文件。");

  tableBody.innerHTML = state.submissions.map((row) => `
    <tr>
      <td>${escapeHtml(row.className)}</td>
      <td>${escapeHtml(row.groupId)}</td>
      <td>${escapeHtml(row.anonymousCode)}</td>
      <td>${escapeHtml(row.memberRank)}</td>
      <td>${escapeHtml(row.selectedIndex)}</td>
      <td>${escapeHtml(row.posterTitle)}</td>
      <td>${escapeHtml(row.exportTime)}</td>
      <td>${row.hasMatrix ? "true" : "false"}</td>
      <td>${row.hasConclusion ? "true" : "false"}</td>
      <td>${row.hasGelInterpretation ? "true" : "false"}</td>
      <td>${row.warningCount}</td>
      <td>${row.errorCount}</td>
      <td>${escapeHtml(row.sourceFileName)}</td>
    </tr>
  `).join("");

  exportCsvBtn.disabled = total === 0;
  exportReportBtn.disabled = total === 0;
}

function stat(label, value) {
  return `<div class="stat"><strong>${escapeHtml(value)}</strong><span>${escapeHtml(label)}</span></div>`;
}

async function handleFiles(files) {
  state.issues = [];
  state.submissions = [];
  for (const file of files) {
    try {
      await parseFile(file);
    } catch (err) {
      state.issues.push(issue("error", file.name, `解析失败：${err?.message || err}`));
    }
  }
  runCrossSubmissionChecks();
  render();
}

function toCsv() {
  const headers = [
    "className", "groupId", "anonymousCode", "memberRank", "selectedIndex",
    "posterTitle", "exportTime", "hasMatrix", "hasConclusion",
    "hasGelInterpretation", "warningCount", "errorCount", "sourceFileName",
  ];
  const rows = [headers, ...state.submissions.map((row) => headers.map((h) => row[h]))];
  return rows.map((row) => row.map(csvEscape).join(",")).join("\n") + "\n";
}

function csvEscape(value) {
  const text = String(value ?? "");
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function buildReport() {
  const ts = new Date().toLocaleString("zh-CN");
  return [
    "# 《ET创新实验》Week4 提交汇总报告",
    "",
    `生成时间：${ts}`,
    `提交数：${state.submissions.length}`,
    `错误数：${state.issues.filter((i) => i.level === "error").length}`,
    `警告数：${state.issues.filter((i) => i.level === "warning").length}`,
    "",
    "## 错误 / 警告",
    "",
    ...(state.issues.length ? state.issues.map((i) => `- [${i.level}] ${i.sourceFileName}：${i.message}`) : ["无。"]),
    "",
    "## 提交列表",
    "",
    "| 班级 | 组号 | 匿名编码 | 指标 | 导出时间 | 错误 | 警告 | 来源文件 |",
    "|------|------|----------|------|----------|------|------|----------|",
    ...state.submissions.map((s) =>
      `| ${s.className} | ${s.groupId} | ${s.anonymousCode} | ${s.selectedIndex} | ${s.exportTime} | ${s.errorCount} | ${s.warningCount} | ${s.sourceFileName} |`
    ),
  ].join("\n");
}

fileInput?.addEventListener("change", () => {
  if (fileInput.files?.length) handleFiles([...fileInput.files]);
});

dropzone?.addEventListener("dragover", (event) => {
  event.preventDefault();
  dropzone.classList.add("dragover");
});
dropzone?.addEventListener("dragleave", () => dropzone.classList.remove("dragover"));
dropzone?.addEventListener("drop", (event) => {
  event.preventDefault();
  dropzone.classList.remove("dragover");
  if (event.dataTransfer.files?.length) handleFiles([...event.dataTransfer.files]);
});

clearBtn?.addEventListener("click", () => {
  state.submissions = [];
  state.issues = [];
  if (fileInput) fileInput.value = "";
  render();
});

exportCsvBtn?.addEventListener("click", () => {
  downloadText(toCsv(), `ET_WEEK4_REVIEW_SUMMARY_${timestamp()}.csv`, "text/csv");
});

exportReportBtn?.addEventListener("click", () => {
  downloadText(buildReport(), `REVIEW_REPORT_${timestamp()}.md`, "text/markdown");
});

render();
