/*
 * 《ET创新实验》教学工具箱
 * Copyright © 2026 Zhang Yuhang (张宇航). SPDX-License-Identifier: MIT
 *
 * 运行 Playwright 的安装与测试命令。浏览器和运行时的临时文件默认放在项目的 .cache/ 里，
 * 这样克隆、安装、测试都不会往项目目录之外写文件；设置了对应的环境变量时以它为准。
 */

import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const cli = path.join(repoRoot, "node_modules", "@playwright", "test", "cli.js");

const [command, ...rest] = process.argv.slice(2);
if (command !== "install" && command !== "test") {
  console.error("用法：node scripts/e2e.mjs <install|test> [参数…]");
  process.exit(2);
}

const tempDir = path.join(repoRoot, ".cache", "tmp");
fs.mkdirSync(tempDir, { recursive: true });
process.env.PLAYWRIGHT_BROWSERS_PATH ??= path.join(repoRoot, ".cache", "ms-playwright");
process.env.TMPDIR ??= tempDir;
const result = spawnSync(process.execPath, [cli, command, ...rest], { stdio: "inherit", cwd: repoRoot });
process.exit(result.status ?? 1);
