/*
 * 《ET创新实验》教学工具箱
 * Copyright © 2026 Zhang Yuhang (张宇航). SPDX-License-Identifier: MIT
 *
 * 生成 README 用的截图：npm run screenshots
 *
 * 截图全部来自合成示例数据。页面流程与端到端测试共用同一套辅助函数（tests/e2e/helpers.js），
 * 所以截图里的状态就是测试覆盖到的状态。需要先运行 npm run browser:install。
 * 脚本会自己启动本地服务器（5500 端口已被占用时直接复用）。
 * 先写到 .cache/screenshots，全部成功后才复制到 docs/images；中途失败不会留下半成品。
 */

import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

import { repoRoot, useProjectLocalPlaywrightPaths } from "./playwright_env.mjs";

useProjectLocalPlaywrightPaths();
const { chromium } = await import("@playwright/test");
const { drawLottery, fillMatrixFromData, TINY_PNG } = await import("../tests/e2e/helpers.js");

const BASE_URL = "http://127.0.0.1:5500";
const stagingDir = path.join(repoRoot, ".cache", "screenshots");
const outputDir = path.join(repoRoot, "docs", "images");
fs.rmSync(stagingDir, { recursive: true, force: true });
fs.mkdirSync(stagingDir, { recursive: true });

async function isServerRunning() {
  try {
    const response = await fetch(`${BASE_URL}/index.html`, { signal: AbortSignal.timeout(2000) });
    return response.ok;
  } catch {
    return false;
  }
}

let server = null;
if (!(await isServerRunning())) {
  server = spawn("npx", ["http-server", ".", "-p", "5500", "-c-1", "-s"], { cwd: repoRoot, stdio: "ignore" });
  for (let attempt = 0; attempt < 50 && !(await isServerRunning()); attempt += 1) {
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  if (!(await isServerRunning())) {
    server.kill();
    throw new Error("本地服务器没有启动成功");
  }
}

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
const shot = { animations: "disabled" };
const save = async (target, name, options = {}) => {
  await target.screenshot({ ...shot, ...options, path: path.join(stagingDir, name) });
  console.log(`已保存 ${name}`);
};
// 按两个元素的边界截取整页中的一段。四条边缘都落在卡片之外，
// 所以不会像视口截图那样把某张卡片从中间切开。fromSelector 传 null 表示从页面顶部开始。
const saveBand = async (page, name, fromSelector, toSelector) => {
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  const clip = await page.evaluate(([from, to]) => {
    // 同一个类名在多个页面容器里都有，只取当前可见的那一个。
    const pick = (selector) => {
      const nodes = [...document.querySelectorAll(selector)];
      return nodes.find((node) => node.offsetParent !== null) || nodes[0];
    };
    const start = from ? pick(from).getBoundingClientRect() : null;
    const end = pick(to).getBoundingClientRect();
    const x = start ? Math.max(0, Math.floor(Math.min(start.left, end.left) + window.scrollX - 16)) : 0;
    const y = start ? Math.max(0, Math.floor(start.top + window.scrollY - 16)) : 0;
    const right = start ? Math.ceil(Math.max(start.right, end.right) + window.scrollX + 16) : window.innerWidth;
    const bottom = Math.ceil(end.bottom + window.scrollY + 16);
    return { x, y, width: right - x, height: bottom - y };
  }, [fromSelector, toSelector]);
  await page.screenshot({ ...shot, fullPage: true, clip, path: path.join(stagingDir, name) });
  console.log(`已保存 ${name}（${clip.width}×${clip.height}）`);
};

let completed = false;
try {
  // 1. 首页
  let page = await context.newPage();
  await page.goto(`${BASE_URL}/index.html`);
  await page.locator("#enterWeek4Btn").waitFor();
  await saveBand(page, "landing.png", null, ".site-footer");

  // 2. Week2：给 Pair A 填一组合格的数据并保存判定
  await page.goto(`${BASE_URL}/index.html#week2`);
  await page.locator("#week2ProductLength").waitFor();
  await page.locator('input[name="week2Hit"][value="yes"]').check();
  await page.fill("#week2ProductLength", "103");
  for (const [id, value] of Object.entries({
    week2ForwardLength: "20", week2ForwardTm: "60", week2ForwardGc: "55", week2ForwardSelf: "4", week2ForwardSelf3: "2",
    week2ReverseLength: "22", week2ReverseTm: "60", week2ReverseGc: "50", week2ReverseSelf: "5", week2ReverseSelf3: "1",
  })) {
    await page.fill(`#${id}`, value);
  }
  await page.selectOption("#week2StudentTargeting", "合格");
  await page.selectOption("#week2StudentProductLength", "合格");
  // Pair A 没有 PCR Template，靶点逻辑一项由页面自动置为“不考察”并禁用，不需要也不能选。
  const targetLogic = page.locator("#week2StudentTargetLogic");
  if (await targetLogic.isEnabled()) {
    await targetLogic.selectOption("不考察");
  }
  await page.selectOption("#week2StudentPrimerParams", "合格");
  await page.selectOption("#week2StudentOverall", "适合");
  await page.fill("#week2StudentRationale", "命中目标产物，长度与预期一致，理化参数均在课堂阈值内。");
  await page.click("#week2SavePairBtn");
  await page.waitForTimeout(500);
  await saveBand(page, "week2-data.png", "#week2Step3", "#week2Step3");
  await saveBand(page, "week2-judgement.png", "#week2Step4", "#week2Step5");

  // 3–5. Week4：抽签、关联分析、海报
  await page.goto(`${BASE_URL}/index.html#week4`);
  await page.locator("#dataCheckPanel .check-item").nth(7).waitFor();
  await page.selectOption("#classSelect", "示例班C");
  await page.selectOption("#groupSelect", "1");
  await drawLottery(page);
  // 菌菌助手默认折叠成胶囊按钮，不会盖住下面的卡片；万一它被展开，截图前先收起。
  if (await page.locator("#junjunGuideDock:not(.is-collapsed)").count()) {
    await page.click("#junjunGuideToggle");
  }
  await page.waitForTimeout(600);
  await saveBand(page, "week4-lottery.png", "#stepCard3", "#stepCard3");

  await fillMatrixFromData(page, "示例班C", "1");
  await page.click("#submitMatrixButton");
  // 分析变量保持本组抽中的指标，和第 3 步抽签结果、海报里的指标一致。
  await page.locator("#associationPanel .contingency-card").nth(4).waitFor();
  await page.waitForTimeout(600);
  await saveBand(page, "week4-association.png", "#stepCard5", ".contingency-grid");

  await page.check("#hideMemberNames");
  await page.fill("#posterTitle", "第 1 组问卷线索与口腔菌群检出特征分析");
  await page.fill("#gelInterpretation", "NTC 未见条带，阳性对照均检出；目标条带位于预期大小附近。");
  await page.fill("#studentConclusion", "本组结果提示植物硝酸盐暴露指数与奈瑟菌、罗斯氏菌检出存在关联线索；样本量较小，不能作因果推断。");
  await page.setInputFiles("#gelImageInput", { name: "gel.png", mimeType: "image/png", buffer: TINY_PNG });
  await page.click("#confirmModalOkBtn");
  await page.click("#generatePosterButton");
  await page.locator("#posterCanvas").waitFor();
  await page.waitForTimeout(800);
  // 海报顶部会被页面的吸顶步骤条盖住，所以不用元素截图，改成截整页里的一段。
  await saveBand(page, "poster-preview.png", "#posterCanvas", "#posterCanvas");
  await page.close();

  // 6. 教师端数据管理工具
  page = await context.newPage();
  await page.goto(`${BASE_URL}/admin.html`);
  await page.waitForLoadState("load");
  await page.waitForTimeout(1200);
  await save(page, "admin.png", { fullPage: true });
  await page.close();
  completed = true;
} finally {
  await browser.close();
  server?.kill();
  if (!completed) {
    fs.rmSync(stagingDir, { recursive: true, force: true });
  }
}

fs.mkdirSync(outputDir, { recursive: true });
for (const name of fs.readdirSync(stagingDir)) {
  fs.copyFileSync(path.join(stagingDir, name), path.join(outputDir, name));
  const size = fs.statSync(path.join(outputDir, name)).size;
  console.log(`  ${name}  ${(size / 1024).toFixed(0)} KB`);
}
