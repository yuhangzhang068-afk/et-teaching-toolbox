/*
 * 《ET创新实验》教学工具箱
 * Copyright © 2026 Zhang Yuhang (张宇航). SPDX-License-Identifier: MIT
 *
 * 手机视口与慢网络下的页面表现。
 */

import { expect, test } from "@playwright/test";

import { drawLottery, openWeek4 } from "./helpers.js";

const overflow = (page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

test.describe("手机视口 390×844", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("Week4：抽签确认按钮可点，页面不横向撑宽，七个步骤都可见", async ({ page }) => {
    await openWeek4(page);
    await page.selectOption("#classSelect", "示例班C");
    await page.selectOption("#groupSelect", "1");
    await drawLottery(page);
    await page.locator("#generatePosterButton").click();
    await expect(page.locator("#exportStatus")).toContainText("海报预览已刷新");
    expect(await overflow(page)).toBe(0);
    for (const button of await page.locator(".step-nav-btn").all()) {
      const box = await button.boundingBox();
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(390);
    }
  });

  test("数据管理页不横向撑宽", async ({ page }) => {
    await page.goto("/admin.html");
    await expect(page.locator(".admin-header")).toBeVisible();
    expect(await overflow(page)).toBe(0);
  });
});

test("揭晓完成后不再显示读取中徽标", async ({ page }) => {
  await openWeek4(page);
  await page.selectOption("#classSelect", "示例班C");
  await page.selectOption("#groupSelect", "1");
  await page.locator("#lotteryPanel button").first().click();
  await expect(page.locator("#lotteryCinematicOkBtn")).toBeEnabled();
  const badge = await page
    .locator(".lottery-cinematic-cardzone")
    .evaluate((element) => getComputedStyle(element, "::before").content);
  expect(badge).toBe("none");
});

test("诊断页：导出库迟迟下载不完时，自动检查仍能出结果", async ({ page }) => {
  await page.route("**/assets/vendor/*.js", () => {});
  await page.goto("/diagnostics.html", { waitUntil: "commit" });
  await expect(page.locator("#summaryText")).toContainText("自动检查通过", { timeout: 15000 });
  await expect(page.locator("#infoDataVersion")).not.toContainText("读取中");
});
