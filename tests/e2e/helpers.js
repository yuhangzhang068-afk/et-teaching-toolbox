/*
 * 《ET创新实验》教学工具箱
 * Copyright © 2026 Zhang Yuhang (张宇航). SPDX-License-Identifier: MIT
 *
 * 端到端测试共用的辅助函数。测试用的数据来自合成示例数据文件和它的关联分析参考值。
 */

import { readFileSync } from "node:fs";
import { expect } from "@playwright/test";

import { WEEK4_DATA as DATA } from "../../assets/js/data/week4-data.js";

export const reference = JSON.parse(
  readFileSync(new URL("../../tests/fixtures/synthetic-association-reference.json", import.meta.url), "utf8")
);

// 2×2 像素的 PNG，用来测试胶图上传
export const TINY_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAFElEQVR4nGP4z8DwHwyBLAAVCQj5Y8o9mwAAAABJRU5ErkJggg==",
  "base64"
);

const GEL_KEYS = Object.keys(DATA.gelTargets);

export function allSamples() {
  return DATA.meta.availableClasses.flatMap((classId) => DATA.classes[classId].samples);
}

/** 收集页面加载过程中的脚本错误、控制台错误和失败的请求。站外 CDN 的失败单独记录，不算失败。 */
export function collectProblems(page) {
  const local = [];
  const remote = [];
  // 本机（任何端口）都算本地：常规 e2e 用 5500，子路径冒烟用 5501
  const isLocal = (url) => !url.startsWith("http") || /^https?:\/\/(127\.0\.0\.1|localhost)([:/]|$)/.test(url);
  const bucket = (url) => (isLocal(url) ? local : remote);
  page.on("pageerror", (error) => local.push(`未捕获的脚本错误：${error.message}`));
  page.on("console", (message) => {
    if (message.type() === "error") local.push(`控制台错误：${message.text()}`);
  });
  page.on("requestfailed", (request) =>
    bucket(request.url()).push(`请求失败：${request.url()}（${request.failure()?.errorText}）`)
  );
  page.on("response", (response) => {
    if (response.status() >= 400) bucket(response.url()).push(`HTTP ${response.status()}：${response.url()}`);
  });
  return { local, remote };
}

/** 与页面 formatPValue 相同的显示规则：保留三位小数；贴近 0.05 时多保留位数，让显示的数字与星号一致 */
export function displayedPValue(pValue) {
  if (pValue < 0.001) return "<0.001";
  for (let digits = 3; digits < 10; digits += 1) {
    const text = pValue.toFixed(digits);
    if (Number(text) < 0.05 === pValue < 0.05) return text;
  }
  return String(pValue);
}

export async function openWeek4(page, path = "/index.html") {
  await page.goto(`${path}#week4`);
  await week4Ready(page);
}

/** 重新加载当前页面（地址只变 hash 时浏览器不会重新加载，所以不能靠 goto） */
export async function reloadWeek4(page) {
  await page.reload();
  await week4Ready(page);
}

async function week4Ready(page) {
  await expect(page.locator("#week4Page")).toBeVisible();
  // 数据检查逐项出现，一共 8 项（最后一项是合成数据的“数据性质”说明）
  await expect(page.locator("#dataCheckPanel .check-item")).toHaveCount(8);
}

/** 触发一次下载并读出文件内容。trigger 里执行会产生下载的操作（例如点击导出按钮）。 */
export async function downloadBytes(page, trigger) {
  const downloadPromise = page.waitForEvent("download", { timeout: 90000 });
  await trigger();
  const download = await downloadPromise;
  const stream = await download.createReadStream();
  const chunks = [];
  for await (const chunk of stream) chunks.push(chunk);
  return { name: download.suggestedFilename(), bytes: Buffer.concat(chunks) };
}

/** 摸牌并确认揭晓，返回本组抽到的指标代码（如 PNE） */
export async function drawLottery(page) {
  await page.locator("#lotteryPanel button").first().click();
  const okButton = page.locator("#lotteryCinematicOkBtn");
  await expect(okButton).toBeVisible({ timeout: 15000 });
  await okButton.click();
  const panel = page.locator("#lotteryPanel");
  await expect(panel).toContainText("分析任务已解锁");
  const text = await panel.innerText();
  return /分析任务已解锁\s+([A-Z]{3})/.exec(text)[1];
}

/** 按合成数据里的胶图结果填写本组 0/1 矩阵：阴性对照全 0，阳性对照全 1，样本行照抄 */
export async function fillMatrixFromData(page, className, groupId) {
  const members = DATA.classes[className].samples.filter((sample) => sample.group === String(groupId));
  const valueFor = (sampleId, gelKey) => {
    if (sampleId === "__NTC__") return "0";
    if (sampleId === "__PC__") return "1";
    return String(members.find((sample) => sample.id === sampleId)[gelKey]);
  };
  for (const sampleId of ["__NTC__", "__PC__", ...members.map((sample) => sample.id)]) {
    for (const gelKey of GEL_KEYS) {
      await page
        .locator(`#groupMatrixPanel select[data-sample-id="${sampleId}"][data-gel-key="${gelKey}"]`)
        .selectOption(valueFor(sampleId, gelKey));
    }
  }
}

/** 把页面推进到“海报已生成”的状态 */
export async function generatePoster(page, { className = "示例班C", groupId = "1", title = "冒烟测试海报" } = {}) {
  await page.selectOption("#classSelect", className);
  await page.selectOption("#groupSelect", groupId);
  const indexKey = await drawLottery(page);
  await fillMatrixFromData(page, className, groupId);
  await page.locator("#submitMatrixButton").click();
  await expect(page.locator("#matrixValidationMessage")).toContainText("完全一致");
  await page.check("#hideMemberNames");
  await page.fill("#posterTitle", title);
  await page.fill("#gelInterpretation", "NTC 未见条带，阳性对照均检出。");
  await page.fill("#studentConclusion", "本组结果仅作探索性分析。");
  await page.setInputFiles("#gelImageInput", { name: "gel.png", mimeType: "image/png", buffer: TINY_PNG });
  const modal = page.locator("#confirmModalOverlay");
  await expect(modal).toBeVisible();
  await expect(modal).toContainText("上传前学术规范确认");
  await page.locator("#confirmModalOkBtn").click();
  await expect(modal).toBeHidden();
  await expect(page.locator("#gelPreviewPanel")).toContainText("gel.png");
  await page.locator("#generatePosterButton").click();
  await expect(page.locator("#posterCanvas")).toBeVisible({ timeout: 20000 });
  await expect(page.locator("#exportStatus")).toContainText("海报预览已刷新");
  return indexKey;
}
