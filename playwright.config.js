/*
 * 《ET创新实验》教学工具箱
 * Copyright © 2026 Zhang Yuhang (张宇航). SPDX-License-Identifier: MIT
 *
 * Playwright 配置：npm run test:e2e（浏览器位置见 scripts/e2e.mjs）。
 */

import { defineConfig } from "@playwright/test";

const PORT = 5500;
const BASE_URL = `http://127.0.0.1:${PORT}`;

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  retries: 0,
  reporter: [["list"]],
  use: {
    baseURL: BASE_URL,
    viewport: { width: 1280, height: 900 },
    // 失败时保留截图和跟踪记录（在 test-results/ 里），CI 会把它们作为 artifact 上传
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
  },
  webServer: {
    // ET_SERVE_DIR=dist 可以让同一套用例跑在构建产物上
    command: `npx http-server ${process.env.ET_SERVE_DIR || "."} -p ${PORT} -c-1 -s`,
    url: BASE_URL,
    reuseExistingServer: !process.env.CI,
    timeout: 30_000,
  },
  projects: [{ name: "chromium" }],
});
