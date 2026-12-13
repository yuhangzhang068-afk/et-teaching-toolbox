/*
 * 《ET创新实验》教学工具箱
 * Copyright © 2026 Zhang Yuhang (张宇航). SPDX-License-Identifier: MIT
 *
 * 生成平台演示用的三份合成海报 PDF（学生作业附件）、一张课程封面 PNG 和一段合成演示视频：
 *   node scripts/make_demo_posters.mjs [输出目录]
 * 默认输出到 .cache/platform-demo/assets/（不入库）。
 *
 * 海报由本项目的海报工具从合成示例数据导出，和端到端测试走同一套辅助函数；
 * 封面是纯 CSS 画的一张卡片；视频是 Playwright 录下的一张文字卡（webm），不含任何第三方影像。
 * 需要先运行 npm run browser:install。
 */

import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

import { repoRoot, useProjectLocalPlaywrightPaths } from "./playwright_env.mjs";

useProjectLocalPlaywrightPaths();
const { chromium } = await import("@playwright/test");
const { downloadBytes, generatePoster, openWeek4 } = await import("../tests/e2e/helpers.js");

const BASE_URL = "http://127.0.0.1:5500";
const outputDir = path.resolve(process.argv[2] ?? path.join(repoRoot, ".cache", "platform-demo", "assets"));
fs.mkdirSync(outputDir, { recursive: true });

const POSTERS = [
  { groupId: "1", title: "演示海报：第 1 组" },
  { groupId: "2", title: "演示海报：第 2 组" },
  { groupId: "3", title: "演示海报：第 3 组" },
];

// 视频课时的文字卡：纯文字、纯合成，用来证明课时里能放视频，不承担教学内容的真实性。
const VIDEO_CARD = `<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="utf-8" />
    <title>口腔里的微生物世界（合成演示素材）</title>
    <style>
      body {
        margin: 0;
        height: 100vh;
        display: flex;
        flex-direction: column;
        justify-content: center;
        padding: 0 72px;
        background: #0f172a;
        color: #f8fafc;
        font-family: "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
      }
      h1 { font-size: 44px; margin: 0 0 24px; }
      p { font-size: 26px; line-height: 1.7; margin: 0 0 12px; }
      .note { margin-top: 36px; font-size: 18px; color: #94a3b8; }
    </style>
  </head>
  <body>
    <h1>口腔里的微生物世界</h1>
    <p>口腔里住着数百种细菌，它们与宿主共同构成口腔微生态。</p>
    <p>16S rRNA 测序可以看有哪些细菌、各占多少比例。</p>
    <p>菌群组成与疾病之间的关联不等于因果。</p>
    <p class="note">本视频是脚本生成的合成演示素材，不含任何第三方影像。</p>
  </body>
</html>`;

// 课程封面：纯 CSS 绘制，不含任何第三方图片。课程卡片没有封面时只显示一块深色渐变，太素。
const COVER_CARD = `<!doctype html>
<html lang="zh-CN">
  <head>
    <meta charset="utf-8" />
    <title>ET 创新实验（演示）封面</title>
    <style>
      body {
        margin: 0;
        width: 1200px;
        height: 630px;
        overflow: hidden;
        position: relative;
        background: linear-gradient(135deg, #0f766e 0%, #0f172a 100%);
        color: #f8fafc;
        font-family: "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
      }
      .band {
        position: absolute;
        inset: 0;
        background:
          radial-gradient(circle at 82% 18%, rgba(56, 189, 248, 0.35), transparent 45%),
          radial-gradient(circle at 12% 88%, rgba(250, 204, 21, 0.22), transparent 42%);
      }
      .content { position: absolute; left: 72px; top: 148px; }
      h1 { font-size: 78px; margin: 0 0 22px; letter-spacing: 3px; }
      p { font-size: 32px; margin: 0 0 12px; color: #cbd5f5; }
      .bars { position: absolute; right: 72px; bottom: 96px; display: flex; gap: 12px; align-items: flex-end; }
      .bars span { display: block; width: 18px; border-radius: 9px; background: rgba(248, 250, 252, 0.5); }
    </style>
  </head>
  <body>
    <div class="band"></div>
    <div class="content">
      <h1>ET 创新实验</h1>
      <p>引物验证 · 口腔菌群海报</p>
      <p>合成示例数据 · 演示课程</p>
    </div>
    <div class="bars">
      <span style="height: 46px"></span>
      <span style="height: 78px"></span>
      <span style="height: 112px"></span>
      <span style="height: 86px"></span>
      <span style="height: 58px"></span>
    </div>
  </body>
</html>`;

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
let completed = false;
try {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
  for (const poster of POSTERS) {
    const page = await context.newPage();
    await openWeek4(page, `${BASE_URL}/index.html`);
    await generatePoster(page, { className: "示例班C", groupId: poster.groupId, title: poster.title });
    const { bytes } = await downloadBytes(page, () => page.locator("#exportPdfButton").click());
    const target = path.join(outputDir, `poster-group${poster.groupId}.pdf`);
    // jsPDF 导出的文件结尾是 %%EOF 且没有换行；Frappe 上传 PDF 时会用 pypdf 检查是否含脚本，
    // pypdf 找不到结尾换行会报 "Stream has ended unexpectedly"，所以这里补一个换行。
    const needsNewline = bytes.length > 0 && bytes[bytes.length - 1] !== 0x0a;
    fs.writeFileSync(target, needsNewline ? Buffer.concat([bytes, Buffer.from("\n")]) : bytes);
    console.log(`已保存 ${path.relative(repoRoot, target)}（${bytes.length} 字节）`);
    await page.close();
  }
  await context.close();

  // 课程封面：一张静态 PNG。
  const coverContext = await browser.newContext({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  const coverPage = await coverContext.newPage();
  await coverPage.setContent(COVER_CARD, { waitUntil: "load" });
  const coverTarget = path.join(outputDir, "course-cover.png");
  await coverPage.screenshot({ path: coverTarget });
  await coverContext.close();
  console.log(`已保存 ${path.relative(repoRoot, coverTarget)}（${fs.statSync(coverTarget).size} 字节）`);

  // 录一段 6 秒的文字卡视频。Playwright 在关闭 context 时写出文件，文件名是随机生成的。
  const videoDir = path.join(outputDir, "video-tmp");
  fs.rmSync(videoDir, { recursive: true, force: true });
  fs.mkdirSync(videoDir, { recursive: true });
  const videoContext = await browser.newContext({
    viewport: { width: 1280, height: 720 },
    recordVideo: { dir: videoDir, size: { width: 1280, height: 720 } },
  });
  const card = await videoContext.newPage();
  await card.setContent(VIDEO_CARD, { waitUntil: "load" });
  await card.waitForTimeout(6000);
  const video = card.video();
  await videoContext.close();
  const recorded = await video.path();
  const videoTarget = path.join(outputDir, "demo-oral-microbiome.webm");
  fs.copyFileSync(recorded, videoTarget);
  fs.rmSync(videoDir, { recursive: true, force: true });
  console.log(`已保存 ${path.relative(repoRoot, videoTarget)}（${fs.statSync(videoTarget).size} 字节）`);
  completed = true;
} finally {
  await browser.close();
  if (server) server.kill();
}

if (!completed) {
  process.exitCode = 1;
}
