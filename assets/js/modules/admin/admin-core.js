/*
 * 《ET创新实验》教学工具箱 · 教师端数据管理工具
 * Copyright © 2026 Zhang Yuhang (张宇航). SPDX-License-Identifier: MIT
 * admin-core.js — 常量、别名映射、通用工具函数
 */

"use strict";

// ── 支持的公式类型 ─────────────────────────────────────────────────────────────

export const SUPPORTED_FORMULA_TYPES = [
  "sum",
  "mean",
  "sum_scaled",
  "weighted_sum",
  "weighted_sum_scaled",
  "reverse_sum_scaled",
  "threshold_binary",
];

// ── 字段别名映射（标准键 → 可识别的别名列表）──────────────────────────────────

export const STUDENT_FIELD_ALIASES = {
  className:  ["班级", "教学班", "上课班级", "class", "classname", "班"],
  group:      ["组号", "小组", "组", "group", "第几组", "小组号"],
  memberRank: ["组内序号", "s编号", "成员序号", "s", "rank", "memberrank", "序号"],
  id:         ["匿名编码", "编号", "样本编号", "id", "code", "anonymousid", "匿名"],
};

export const GEL_FIELD_ALIASES = {
  id:        ["匿名编码", "编号", "样本编号", "id", "code", "anonymousid", "匿名"],
  className: ["班级", "教学班", "上课班级", "class", "classname", "班"],
};

// 胶图阳性/阴性值别名
export const GEL_POSITIVE_VALUES = new Set(["1", "1.0", "+", "阳性", "有", "yes", "positive", "pos", "p", "y"]);
export const GEL_NEGATIVE_VALUES = new Set(["0", "0.0", "-", "阴性", "无", "no", "negative", "neg", "n"]);

// ── 通用工具 ────────────────────────────────────────────────────────────────────

/**
 * HTML 转义（用于将用户数据渲染进 innerHTML）
 */
export function escapeHtml(str) {
  if (str === null || str === undefined) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * 格式化数字，最多 dp 位小数
 */
export function formatNum(n, dp = 4) {
  if (!Number.isFinite(n)) return String(n);
  const factor = Math.pow(10, dp);
  return String(Math.round(n * factor) / factor);
}

/**
 * 生成 YYYYMMDD_HHMM 格式时间戳
 */
export function generateTimestamp() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return (
    `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}` +
    `_${pad(d.getHours())}${pad(d.getMinutes())}`
  );
}

/**
 * 将字符串规范化为小写无空格形式（用于别名比较）
 */
export function normalizeKey(s) {
  return String(s ?? "").toLowerCase().replace(/[\s_\-·。，、]/g, "");
}

/**
 * 根据别名表猜测字段匹配的列名
 * @param {string[]} headers - Excel 列标题
 * @param {Record<string, string[]>} aliasMap - 字段别名映射
 * @returns {Record<string, {col: string, confidence: "high"|"low"|null}>}
 */
export function guessFieldMappings(headers, aliasMap) {
  const result = {};
  const normHeaders = headers.map(normalizeKey);

  for (const [field, aliases] of Object.entries(aliasMap)) {
    let found = null;
    let confidence = null;

    // 优先：精确匹配（规范化后完全相同）
    for (const alias of aliases) {
      const normAlias = normalizeKey(alias);
      const idx = normHeaders.indexOf(normAlias);
      if (idx !== -1) {
        found = headers[idx];
        confidence = "high";
        break;
      }
    }

    // 降级：包含匹配
    if (!found) {
      for (const alias of aliases) {
        const normAlias = normalizeKey(alias);
        const idx = normHeaders.findIndex((h) => h.includes(normAlias) || normAlias.includes(h));
        if (idx !== -1) {
          found = headers[idx];
          confidence = "low";
          break;
        }
      }
    }

    result[field] = { col: found, confidence };
  }

  return result;
}

/**
 * 解析胶图值为 0 或 1。返回 null 表示无法识别。
 */
export function parseGelValue(raw) {
  const s = String(raw ?? "").trim().toLowerCase();
  if (s === "") return null;
  if (GEL_POSITIVE_VALUES.has(s)) return 1;
  if (GEL_NEGATIVE_VALUES.has(s)) return 0;
  return null; // 无法识别
}

/**
 * 解析 boolean-like 字符串为 true/false。返回 null 表示无法识别。
 */
export function parseBooleanValue(raw) {
  const s = String(raw ?? "").trim().toLowerCase();
  if (["true", "yes", "1", "是", "y"].includes(s)) return true;
  if (["false", "no", "0", "否", "n"].includes(s)) return false;
  return null;
}

/**
 * 解析用逗号或空格分隔的字符串列表
 */
export function parseListString(s) {
  if (!s) return [];
  return String(s).split(/[,，\s]+/).map((x) => x.trim()).filter(Boolean);
}

/**
 * 安全地将值解析为数字。返回 null 表示无法解析。
 */
export function safeParseFloat(v) {
  if (v === null || v === undefined || v === "") return null;
  const n = parseFloat(v);
  return Number.isFinite(n) ? n : null;
}

/**
 * 下载文件
 */
export function downloadFile(content, filename, mimeType = "text/plain") {
  const blob = new Blob([content], { type: mimeType + ";charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
