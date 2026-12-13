/*
 * 《ET创新实验》教学工具箱
 * Copyright © 2026 Zhang Yuhang (张宇航). SPDX-License-Identifier: MIT
 *
 * 让 Playwright 把测试浏览器和运行时临时文件放在项目的 .cache/ 里，
 * 这样克隆、安装、测试都不会往项目目录之外写文件；设置了对应的环境变量时以它为准。
 * 必须在加载 Playwright 之前调用：同进程里要用 Playwright 时，先调用本函数，再用动态 import 加载它。
 * （scripts/e2e.mjs 把 Playwright 作为子进程启动，调用顺序不受影响。）
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

export function useProjectLocalPlaywrightPaths() {
  const tempDir = path.join(repoRoot, ".cache", "tmp");
  fs.mkdirSync(tempDir, { recursive: true });
  process.env.PLAYWRIGHT_BROWSERS_PATH ??= path.join(repoRoot, ".cache", "ms-playwright");
  process.env.TMPDIR ??= tempDir;
}
