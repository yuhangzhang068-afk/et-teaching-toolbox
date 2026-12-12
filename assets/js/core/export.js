/*
 * 《ET创新实验》教学工具箱
 * Copyright © 2026 Zhang Yuhang (张宇航). SPDX-License-Identifier: MIT
 */

export function getExportLibraries() {
  return {
    html2canvas: window.html2canvas,
    jsPDF: window.jspdf?.jsPDF,
  };
}

export function hasCanvasExportSupport() {
  const { html2canvas, jsPDF } = getExportLibraries();
  return Boolean(html2canvas && jsPDF);
}
