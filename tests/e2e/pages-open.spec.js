/*
 * 《ET创新实验》教学工具箱
 * Copyright © 2026 Zhang Yuhang (张宇航). SPDX-License-Identifier: MIT
 *
 * 冒烟测试：六个页面都能打开，本地资源全部加载，没有脚本错误。
 */

import { expect, test } from "@playwright/test";

import { collectProblems } from "./helpers.js";

// ET_SERVE_DIR=dist 时服务的是构建产物：产物里没有源码文件，诊断页回退读 build-info.json。
const isDist = process.env.ET_SERVE_DIR === "dist";

const PAGES = [
  { path: "/index.html", heading: "《ET创新实验》教学工具箱" },
  { path: "/student-preview.html", heading: "《ET创新实验》教学工具箱" },
  { path: "/admin.html", heading: "《ET创新实验》数据管理工具" },
  { path: "/maintainer.html", heading: "维护者入口" },
  { path: "/teacher-review.html", heading: "教师离线汇总工具" },
  { path: "/diagnostics.html", heading: "系统诊断 · 部署验收" },
];

for (const { path, heading } of PAGES) {
  test(`${path} 能打开，本地资源全部加载，没有脚本错误`, async ({ page, request }) => {
    const problems = collectProblems(page);

    const response = await page.goto(path);
    expect(response.status(), path).toBe(200);
    await page.waitForLoadState("load");

    await expect(page.locator("h1").filter({ hasText: heading }).first()).toBeVisible();
    expect(problems.local, problems.local.join("\n")).toEqual([]);

    if (isDist && path === "/diagnostics.html") {
      // 产物里没有源码文件：诊断页显示的版本号来自构建时写出的 build-info.json
      const info = await (await request.get("/build-info.json")).json();
      expect(info.controller.sourceInOutput, "产物里不应有控制器源码").toBe(false);
      expect(Number.isNaN(Date.parse(info.builtAt)), "构建时间应是 ISO 日期").toBe(false);
      await expect(page.locator("#infoSchemaVersion")).toHaveText(info.controller.schemaVersion);
      await expect(page.locator("#infoPageVersion")).toHaveText(info.version);
    }

    // 所有第三方库都已自托管在 assets/vendor/，正常情况下这里应该是空的。
    // 站外失败只记录，不让冒烟测试失败（"没有任何站外请求"由 self-hosted-libs.spec.js 断言）。
    test.info().annotations.push({
      type: "站外资源",
      description: problems.remote.length ? problems.remote.join("\n") : "没有请求站外资源",
    });
  });
}
