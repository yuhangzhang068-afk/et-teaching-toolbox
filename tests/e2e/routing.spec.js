/*
 * 《ET创新实验》教学工具箱
 * Copyright © 2026 Zhang Yuhang (张宇航). SPDX-License-Identifier: MIT
 *
 * 特征测试：路由的现有行为（首页 / Week2 / Week4 三个视图，hash 标识当前视图，
 * 应用内切换用 history.replaceState，不新增浏览器历史记录）。这些行为是作者确认过要保持的，
 * 以后升级构建工具或路由时，这个测试用来防止无意中改变。
 */

import { expect, test } from "@playwright/test";

import { collectProblems } from "./helpers.js";

const VIEWS = {
  landing: { id: "landingPage", hash: "", title: "《ET创新实验》教学工具箱" },
  week2: { id: "week2Page", hash: "#week2", title: "《ET创新实验》Week2 Primer-BLAST 引物验证" },
  week4: { id: "week4Page", hash: "#week4", title: "《ET创新实验》Week4 口腔菌群海报生成器" },
};

async function expectView(page, view) {
  for (const [name, spec] of Object.entries(VIEWS)) {
    const target = page.locator(`#${spec.id}`);
    if (name === view) await expect(target).toBeVisible();
    else await expect(target).toBeHidden();
  }
  await expect(page).toHaveTitle(VIEWS[view].title);
  expect(new URL(page.url()).hash).toBe(VIEWS[view].hash);
  expect(await page.evaluate(() => document.body.dataset.activePage)).toBe(view);
}

async function openLanding(page) {
  await page.goto("/index.html");
  await expect(page.locator("#enterWeek4Btn")).toBeVisible();
}

test("首页默认显示周次选择，地址不带视图标记", async ({ page }) => {
  await openLanding(page);
  await expectView(page, "landing");
});

test("进入 Week2：视图、标题和地址一起切换", async ({ page }) => {
  await openLanding(page);
  await page.locator("#enterWeek2Btn").click();
  await expectView(page, "week2");
});

test("进入 Week4 再返回首页", async ({ page }) => {
  await openLanding(page);
  await page.locator("#enterWeek4Btn").click();
  await expectView(page, "week4");
  await page.locator("#week4Page").getByRole("button", { name: "返回周次选择" }).click();
  await expectView(page, "landing");
});

for (const [name, spec] of Object.entries(VIEWS)) {
  test(`直接用地址打开 ${spec.hash || "（无标记）"} 进入 ${name} 视图`, async ({ page }) => {
    await page.goto(`/index.html${spec.hash}`);
    await expectView(page, name);
  });
}

test("无法识别的视图标记回到首页，地址保持原样", async ({ page }) => {
  await page.goto("/index.html#not-a-view");
  await expect(page.locator("#landingPage")).toBeVisible();
  await expect(page.locator("#week2Page")).toBeHidden();
  await expect(page.locator("#week4Page")).toBeHidden();
  await expect(page).toHaveTitle(VIEWS.landing.title);
  expect(await page.evaluate(() => document.body.dataset.activePage)).toBe("landing");
  expect(new URL(page.url()).hash).toBe("#not-a-view");
});

test("应用内切换视图不新增浏览器历史记录", async ({ page }) => {
  await openLanding(page);
  const before = await page.evaluate(() => history.length);

  await page.locator("#enterWeek2Btn").click();
  await expectView(page, "week2");
  await page.locator("#week2Page").getByRole("button", { name: "返回周次选择" }).click();
  await expectView(page, "landing");
  await page.locator("#enterWeek4Btn").click();
  await expectView(page, "week4");

  expect(await page.evaluate(() => history.length)).toBe(before);
  // replaceState 传入的状态是 null，页面没有依赖历史状态
  expect(await page.evaluate(() => history.state)).toBeNull();
});

test("地址栏的视图标记变化时切换视图", async ({ page }) => {
  await page.goto("/index.html#week2");
  await expectView(page, "week2");
  await page.evaluate(() => {
    window.location.hash = "week4";
  });
  await expectView(page, "week4");
});

test("维护者预览页的路由与学生端一致", async ({ page }) => {
  const problems = collectProblems(page);
  await page.goto("/student-preview.html");
  await expect(page.locator("#enterWeek4Btn")).toBeVisible();
  await page.locator("#enterWeek4Btn").click();
  await expectView(page, "week4");
  expect(problems.local).toEqual([]);
});
