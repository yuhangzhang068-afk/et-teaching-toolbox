/*
 * 《ET创新实验》教学工具箱
 * Copyright © 2026 Zhang Yuhang (张宇航). SPDX-License-Identifier: MIT
 *
 * 运行 Playwright 的安装与测试命令（npm run test:e2e、npm run browser:install）。
 */

import { spawnSync } from "node:child_process";
import path from "node:path";

import { repoRoot, useProjectLocalPlaywrightPaths } from "./playwright_env.mjs";

const cli = path.join(repoRoot, "node_modules", "@playwright", "test", "cli.js");

const [command, ...rest] = process.argv.slice(2);
if (command !== "install" && command !== "test") {
  console.error("用法：node scripts/e2e.mjs <install|test> [参数…]");
  process.exit(2);
}

useProjectLocalPlaywrightPaths();
const result = spawnSync(process.execPath, [cli, command, ...rest], { stdio: "inherit", cwd: repoRoot });
process.exit(result.status ?? 1);
