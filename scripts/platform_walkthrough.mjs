/*
 * 《ET创新实验》教学工具箱
 * Copyright © 2026 Zhang Yuhang (张宇航). SPDX-License-Identifier: MIT
 *
 * 平台演示的自动截图：登录本地 LMS，按"教师看目录与批改 → 学员看课时与作业"走一遍并截图。
 * 先写到 .cache/platform-shots/，全部成功后才复制到 docs/images/platform/。
 *
 * 用法（需要先按 docs/demo/PLATFORM_DEMO.md 把平台跑起来，并跑过种子脚本）：
 *   DEMO_USER_PASSWORD=<演示口令> node scripts/platform_walkthrough.mjs
 *
 * 环境变量：
 *   PLATFORM_URL        默认 http://localhost:8080
 *   ADMIN_PASSWORD      站点管理员口令，默认 admin（没有演示口令时退回管理员登录）
 *   DEMO_USER_PASSWORD  演示教师与学生的口令；没有时只截教师视角里能看到的部分
 */

import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

import { repoRoot, useProjectLocalPlaywrightPaths } from "./playwright_env.mjs";

useProjectLocalPlaywrightPaths();
const { chromium } = await import("@playwright/test");

const BASE_URL = (process.env.PLATFORM_URL ?? "http://localhost:8080").replace(/\/$/, "");
const LMS = `${BASE_URL}/lms`;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD ?? "admin";
const DEMO_USER_PASSWORD = process.env.DEMO_USER_PASSWORD ?? readEnvFileValue("DEMO_USER_PASSWORD");
const TEACHER_EMAIL = "teacher.demo@example.com";
const STUDENT_EMAIL = "student01.demo@example.com";

const COURSE_TITLE = "ET 创新实验：引物验证与口腔菌群海报";
// 种子脚本建出来的课程名（SEED_SUMMARY 里的 course），课时地址要用它。
// LMS 的 generate_slug 只保留 a-z0-9，标题里的中文被丢掉后仍然是 "et"。
const COURSE_NAME = "et";

const stagingDir = path.join(repoRoot, ".cache", "platform-shots");
const outputDir = path.join(repoRoot, "docs", "images", "platform");
fs.rmSync(stagingDir, { recursive: true, force: true });
fs.mkdirSync(stagingDir, { recursive: true });

function readEnvFileValue(key) {
  const envPath = path.join(repoRoot, "platform-demo", ".env");
  if (!fs.existsSync(envPath)) return undefined;
  for (const line of fs.readFileSync(envPath, "utf8").split("\n")) {
    const match = new RegExp(`^\\s*${key}\\s*=\\s*(.*)$`).exec(line);
    if (match) return match[1].trim();
  }
  return undefined;
}

async function isStaticServerRunning() {
  try {
    const response = await fetch("http://127.0.0.1:5500/index.html", { signal: AbortSignal.timeout(2000) });
    return response.ok;
  } catch {
    return false;
  }
}

let staticServer = null;
async function ensureStaticServer() {
  if (await isStaticServerRunning()) return;
  staticServer = spawn("npx", ["http-server", ".", "-p", "5500", "-c-1", "-s"], { cwd: repoRoot, stdio: "ignore" });
  for (let attempt = 0; attempt < 50 && !(await isStaticServerRunning()); attempt += 1) {
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  if (!(await isStaticServerRunning())) {
    throw new Error("静态工具的本地服务器没有启动成功");
  }
}

async function login(page, email, password) {
  await page.goto(`${BASE_URL}/login`, { waitUntil: "networkidle" });
  await page.fill("#login_email", email);
  await page.fill("#login_password", password);
  // v16 的登录页是前端渲染的，提交按钮没有 id，直接在口令框里回车提交最稳。
  await page.press("#login_password", "Enter");
  await page.waitForURL((url) => !url.pathname.startsWith("/login"), { timeout: 60000 });
  await page.waitForLoadState("networkidle");
}

async function shoot(page, name, { fullPage = false } = {}) {
  const target = path.join(stagingDir, name);
  await page.screenshot({ path: target, fullPage, animations: "disabled" });
  const size = fs.statSync(target).size;
  console.log(`已保存 ${name}（${size} 字节）`);
  if (size > 1.9 * 1024 * 1024) {
    throw new Error(`${name} 超过 2 MB，去敏扫描会拒绝入库`);
  }
}

async function openCourse(page) {
  await page.goto(`${LMS}/courses`, { waitUntil: "networkidle" });
  await page.waitForTimeout(1200);
  await page.getByText(COURSE_TITLE, { exact: true }).first().click();
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(1200);
}

/** 直接打开某个课时。课时的地址是 /lms/courses/<课程名>/learn/<章序号>-<课时序号>，
 *  比在课程页上点标题稳：章节默认折叠，标题后面还跟着"已完成"之类的状态文字。 */
async function openLesson(page, lessonKey, lessonTitle) {
  await page.goto(`${LMS}/courses/${COURSE_NAME}/learn/${lessonKey}`, { waitUntil: "networkidle" });
  await page.waitForTimeout(1500);
  console.log(`进入课时 ${lessonTitle}：${page.url()}`);
}

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
const page = await context.newPage();
const problems = [];
const watch = (target) => {
  target.on("pageerror", (error) => problems.push(`脚本错误：${error.message}`));
  target.on("response", (response) => {
    if (response.status() >= 500) problems.push(`HTTP ${response.status()}：${response.url()}`);
  });
};
watch(page);

let completed = false;
try {
  // ---------------------------------------------------------------- 教师视角
  if (DEMO_USER_PASSWORD) {
    await login(page, TEACHER_EMAIL, DEMO_USER_PASSWORD);
  } else {
    await login(page, "Administrator", ADMIN_PASSWORD);
  }

  await page.goto(`${LMS}/courses`, { waitUntil: "networkidle" });
  await page.waitForTimeout(1500);
  await shoot(page, "01-course-list.png");

  await openCourse(page);
  await shoot(page, "02-course-detail.png");

  await page.goto(`${LMS}/assignments/submissions`, { waitUntil: "networkidle" });
  await page.waitForTimeout(2000);
  await shoot(page, "03-assignment-submissions.png");

  await page.getByText("演示学生01", { exact: true }).first().click();
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(2000);
  await shoot(page, "04-grading.png");

  await page.goto(`${LMS}/quizzes/submissions`, { waitUntil: "networkidle" });
  await page.waitForTimeout(2000);
  await shoot(page, "05-quiz-submissions.png");

  // ---------------------------------------------------------------- 学员视角
  if (DEMO_USER_PASSWORD) {
    // 新建一个浏览器上下文：同一个上下文里已经带着教师登录的 Cookie，
    // 直接打开 /login 会被重定向回首页，找不到登录框。
    const studentContext = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
    const studentPage = await studentContext.newPage();
    watch(studentPage);
    await login(studentPage, STUDENT_EMAIL, DEMO_USER_PASSWORD);

    await studentPage.goto(`${LMS}/courses`, { waitUntil: "networkidle" });
    await studentPage.waitForTimeout(1500);
    await shoot(studentPage, "06-student-course-list.png");

    await openLesson(studentPage, "1-1", "什么是引物特异性");
    await shoot(studentPage, "07-lesson-article.png");

    await openLesson(studentPage, "1-3", "引物验证小测验");
    await shoot(studentPage, "08-lesson-quiz.png");

    await openLesson(studentPage, "2-3", "动手：生成你的海报");
    await shoot(studentPage, "09-lesson-poster-link.png");

    // 课时里的外链指向本项目的静态工具，点开截一张，证明链接真的能用。
    await ensureStaticServer();
    const toolPage = await context.newPage();
    watch(toolPage);
    await toolPage.goto("http://127.0.0.1:5500/index.html#week4", { waitUntil: "networkidle" });
    await toolPage.waitForTimeout(1500);
    await shoot(toolPage, "10-poster-tool.png");
    await toolPage.close();

    await openLesson(studentPage, "2-2", "视频：口腔里的微生物世界");
    await studentPage.waitForTimeout(2000);
    await shoot(studentPage, "11-lesson-video.png");

    await openLesson(studentPage, "2-4", "作业：上传你的海报 PDF");
    await shoot(studentPage, "12-assignment-submission.png");

    await openCourse(studentPage);
    await shoot(studentPage, "13-student-progress.png");

    await studentPage.close();
    await studentContext.close();
  } else {
    console.log("没有 DEMO_USER_PASSWORD，跳过学员视角");
  }

  completed = true;
} catch (error) {
  problems.push(`流程中断：${error.message}`);
} finally {
  await browser.close();
  if (staticServer) staticServer.kill();
}

if (problems.length) {
  console.log("截图过程中出现的问题：");
  for (const problem of problems) console.log(`  - ${problem}`);
}

if (completed) {
  fs.mkdirSync(outputDir, { recursive: true });
  for (const name of fs.readdirSync(stagingDir).sort()) {
    fs.copyFileSync(path.join(stagingDir, name), path.join(outputDir, name));
  }
  console.log(`已复制到 ${path.relative(repoRoot, outputDir)}`);
} else {
  process.exitCode = 1;
}
