/*
 * 《ET创新实验》教学工具箱
 * Copyright © 2026 张宇航. All rights reserved.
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
