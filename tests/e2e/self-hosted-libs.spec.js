/*
 * 《ET创新实验》教学工具箱
 * Copyright © 2026 Zhang Yuhang (张宇航). SPDX-License-Identifier: MIT
 *
 * 自托管的导出库（html2canvas / jsPDF / JSZip）：
 * 1. 页面引用的是本地文件，并带 SRI，摘要与文件内容一致；
 * 2. 断网（拦截所有站外请求）时页面照常打开，不再请求任何站外地址。
 *
 * admin.html 的 SheetJS 仍走 CDN（按已定决定不动），所以不在"断网"用例的范围内。
 */

import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

import { expect, test } from "@playwright/test";

import { collectProblems } from "./helpers.js";

const VENDOR_DIR = new URL("../../assets/vendor/", import.meta.url);

const LIBS = [
  { file: "html2canvas-1.4.1.min.js", pages: ["/index.html", "/student-preview.html", "/diagnostics.html"] },
  { file: "jspdf-2.5.1.umd.min.js", pages: ["/index.html", "/student-preview.html", "/diagnostics.html"] },
  { file: "jszip-3.10.1.min.js", pages: ["/index.html", "/student-preview.html", "/teacher-review.html"] },
];

const OFFLINE_PAGES = ["/index.html", "/student-preview.html", "/teacher-review.html", "/diagnostics.html"];

function sriOf(file) {
  const bytes = readFileSync(new URL(file, VENDOR_DIR));
  return `sha384-${createHash("sha384").update(bytes).digest("base64")}`;
}

function readPage(path) {
  return readFileSync(new URL(`../..${path}`, import.meta.url), "utf8");
}

test("页面引用的自托管库带 SRI，且摘要与文件一致", async () => {
  for (const { file, pages } of LIBS) {
    const expected = sriOf(file);
    for (const path of pages) {
      const html = readPage(path);
      const tag = new RegExp(`<script src="\\./assets/vendor/${file.replace(/\./g, "\\.")}" integrity="([^"]+)"></script>`);
      const match = tag.exec(html);
      expect(match, `${path} 里没有找到 ${file} 的本地引用`).not.toBeNull();
      expect(match[1], `${path} 的 ${file} 摘要与文件不一致`).toBe(expected);
    }
  }
});

test("页面不再引用导出库的 CDN 地址", async () => {
  for (const path of OFFLINE_PAGES) {
    const html = readPage(path);
    expect(html, path).not.toMatch(/cdn\.jsdelivr\.net\/npm\/(html2canvas|jspdf|jszip)/);
  }
});

test("导出库从本地加载并可用", async ({ page }) => {
  await page.goto("/index.html#week4");
  await expect(page.locator("#week4Page")).toBeVisible();

  const libs = await page.evaluate(() => ({
    html2canvas: typeof window.html2canvas,
    jsPDF: typeof window.jspdf?.jsPDF,
    JSZip: typeof window.JSZip,
  }));
  expect(libs).toEqual({ html2canvas: "function", jsPDF: "function", JSZip: "function" });
});

test("断网时页面照常打开，不再请求任何站外地址", async ({ page, context }) => {
  const external = [];
  await context.route(/^https?:\/\/(?!127\.0\.0\.1:5500\/)/, (route) => {
    external.push(route.request().url());
    return route.abort();
  });

  const problems = collectProblems(page);
  for (const path of OFFLINE_PAGES) {
    const response = await page.goto(path);
    expect(response.status(), path).toBe(200);
    await page.waitForLoadState("load");
    await expect(page.locator("h1").first()).toBeVisible();
  }

  expect(external, external.join("\n")).toEqual([]);
  expect(problems.local, problems.local.join("\n")).toEqual([]);
  expect(problems.remote, problems.remote.join("\n")).toEqual([]);
});
