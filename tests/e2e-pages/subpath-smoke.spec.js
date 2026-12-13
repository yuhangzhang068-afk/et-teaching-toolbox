/*
 * 《ET创新实验》教学工具箱
 * Copyright © 2026 Zhang Yuhang (张宇航). SPDX-License-Identifier: MIT
 *
 * 子路径冒烟：dist/ 挂在 /et-teaching-toolbox/ 前缀下（模拟 GitHub Pages）时，
 * 首页、Week2 判定、Week4 抽签、海报生成与 PDF/PNG 导出、教师页都能跑通；
 * 并且没有任何请求落到前缀之外（写死的绝对路径在这里会 404）。
 *
 * 用例放在 tests/e2e-pages/，不混进 tests/e2e/（那套跑在站点根或 dist 根上）。
 */

import { readFileSync } from "node:fs";

import { expect, test } from "@playwright/test";

import { WEEK2_DATA } from "../../assets/js/data/week2-data.js";
import { collectProblems, downloadBytes, drawLottery, generatePoster, openWeek4 } from "../e2e/helpers.js";

test.setTimeout(120000);

/** 记录落到前缀之外的请求，并收集脚本错误、控制台错误和失败请求。 */
function watch(page, baseURL) {
  const origin = new URL(baseURL).origin;
  const prefixPath = new URL(baseURL).pathname;
  const problems = collectProblems(page);
  const outside = [];
  page.on("request", (request) => {
    const url = request.url();
    if (!url.startsWith("http")) return; // data: / blob: 不算
    if (!url.startsWith(`${origin}${prefixPath}`)) outside.push(url);
  });
  return { problems, outside };
}

function assertClean({ problems, outside }, label) {
  expect(problems.local, `${label}：${problems.local.join("\n")}`).toEqual([]);
  expect(outside, `${label}：有请求落到前缀之外\n${outside.join("\n")}`).toEqual([]);
}

test("首页在子路径下能打开", async ({ page, baseURL }) => {
  const guard = watch(page, baseURL);

  const response = await page.goto("index.html");
  expect(response.status()).toBe(200);
  await expect(page.locator("h1").filter({ hasText: "《ET创新实验》教学工具箱" }).first()).toBeVisible();

  assertClean(guard, "首页");
});

test("Week2 填完一对引物后出现系统判定", async ({ page, baseURL }) => {
  const guard = watch(page, baseURL);

  await page.goto("index.html#week2");
  await expect(page.locator("#week2Page")).toBeVisible();

  // 第一对引物：命中目标产物，产物长度填预期值，理化参数都落在课堂阈值内
  const pair = WEEK2_DATA.pairs[0];
  await page.check('input[name="week2Hit"][value="yes"]');
  await page.fill("#week2ProductLength", String(pair.expectedProductLength ?? 300));
  if (pair.template) {
    const passOption = WEEK2_DATA.locationOptions.find((option) => option.pass);
    await page.selectOption("#week2LocationSelect", passOption.value);
  }
  for (const [side, tm] of [["week2Forward", "60"], ["week2Reverse", "60.5"]]) {
    await page.fill(`#${side}Length`, "20");
    await page.fill(`#${side}Tm`, tm);
    await page.fill(`#${side}Gc`, "50");
    await page.fill(`#${side}Self`, "2");
    await page.fill(`#${side}Self3`, "1");
  }

  // 第 4 步的判定面板：靶向性 / 产物长度 / 靶点逻辑 / 理化参数 四项，顺序固定
  await expect(page.locator("#week2JudgePanel .judge-item")).toHaveCount(4);
  const heads = await page
    .locator("#week2JudgePanel .judge-item-head")
    .evaluateAll((elements) => elements.map((element) => element.textContent.replace(/\s+/g, " ").trim()));
  // 第一对引物没有 PCR Template，靶点逻辑不考察
  expect(heads).toEqual([
    "靶向性 未触发提醒",
    "产物长度 未触发提醒",
    pair.template ? "靶点逻辑 未触发提醒" : "靶点逻辑 不考察",
    "理化参数 未触发提醒",
  ]);

  assertClean(guard, "Week2");
});

test("Week4 能抽签", async ({ page, baseURL }) => {
  const guard = watch(page, baseURL);

  await openWeek4(page, "index.html");
  // 抽签按钮要先选好班级和组号才出现
  await page.selectOption("#classSelect", "示例班C");
  await page.selectOption("#groupSelect", "1");
  const indexKey = await drawLottery(page);
  expect(indexKey).toMatch(/^[A-Z]{3}$/);

  assertClean(guard, "Week4 抽签");
});

test("海报能生成，并导出 PDF 与 PNG", async ({ page, baseURL }) => {
  const guard = watch(page, baseURL);

  await openWeek4(page, "index.html");
  await generatePoster(page);

  const pdf = await downloadBytes(page, () => page.locator("#exportPdfButton").click());
  expect(pdf.name).toMatch(/^ET_Week4_海报_示例班C_第1组_小组层面_\d{8}_\d{4}\.pdf$/);
  expect(pdf.bytes.subarray(0, 5).toString("latin1")).toBe("%PDF-");
  expect(pdf.bytes.byteLength).toBeGreaterThan(10000);

  const png = await downloadBytes(page, () => page.locator("#exportPngButton").click());
  expect(png.name).toMatch(/^ET_Week4_海报_示例班C_第1组_小组层面_\d{8}_\d{4}\.png$/);
  expect([...png.bytes.subarray(0, 8)]).toEqual([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  expect(png.bytes.byteLength).toBeGreaterThan(10000);

  assertClean(guard, "海报导出");
});

test("教师页在子路径下能打开", async ({ page, baseURL }) => {
  const guard = watch(page, baseURL);

  const response = await page.goto("teacher-review.html");
  expect(response.status()).toBe(200);
  await expect(page.locator("h1").filter({ hasText: "教师离线汇总工具" }).first()).toBeVisible();

  assertClean(guard, "教师页");
});

test("产物里的资源引用都是相对路径", () => {
  const dist = new URL("../../dist/", import.meta.url);
  for (const name of ["index.html", "student-preview.html", "admin.html", "maintainer.html", "teacher-review.html", "diagnostics.html"]) {
    const html = readFileSync(new URL(name, dist), "utf8");
    // 以单斜杠开头的 src / href 在子路径下会落到站点根，GitHub Pages 上就是 404
    expect(html, `${name} 里有根绝对路径引用`).not.toMatch(/(?:src|href)="\/(?!\/)/);
  }
});
