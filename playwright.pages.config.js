/*
 * 《ET创新实验》教学工具箱
 * Copyright © 2026 Zhang Yuhang (张宇航). SPDX-License-Identifier: MIT
 *
 * 子路径冒烟配置：把 dist/ 挂在 /et-teaching-toolbox/ 前缀下（模拟 GitHub Pages），
 * 跑 tests/e2e-pages/ 里的用例。用法：npm run test:e2e:pages（会先 npm run build）。
 *
 * 端口与前缀和 playwright.config.js（5500、站点根）错开，两套不会互相干扰。
 */

import { defineConfig } from "@playwright/test";

const PORT = 5501;
const PREFIX = "/et-teaching-toolbox/";
const BASE_URL = `http://127.0.0.1:${PORT}${PREFIX}`;

export default defineConfig({
  testDir: "./tests/e2e-pages",
  fullyParallel: true,
  retries: 0,
  reporter: [["list"]],
  use: {
    baseURL: BASE_URL,
    viewport: { width: 1280, height: 900 },
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
  },
  webServer: {
    command: `node scripts/serve_subpath.mjs --dir dist --port ${PORT} --prefix ${PREFIX}`,
    url: BASE_URL,
    // 不复用已有服务：端口上如果还挂着别的服务，冒烟结果就不可信
    reuseExistingServer: false,
    timeout: 30_000,
  },
  projects: [{ name: "chromium" }],
});
