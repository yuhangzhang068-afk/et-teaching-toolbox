/*
 * 《ET创新实验》教学工具箱
 * Copyright © 2026 Zhang Yuhang (张宇航). SPDX-License-Identifier: MIT
 *
 * 清理本地生成的临时目录：npm run clean。
 * 只删 .cache/、test-results/、playwright-report/ 三个目录，不碰 node_modules，
 * 也不碰任何受版本控制的文件。
 */

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const TARGETS = [".cache", "test-results", "playwright-report"];

let failed = false;

for (const name of TARGETS) {
  const target = path.join(repoRoot, name);
  if (!fs.existsSync(target)) {
    console.log(`跳过 ${name}（不存在）`);
    continue;
  }

  // 目录里有受版本控制的文件就不删，宁可留着也不冒丢文件的风险。
  const tracked = execFileSync("git", ["ls-files", "--", name], { cwd: repoRoot, encoding: "utf8" }).trim();
  if (tracked) {
    console.error(`拒绝删除 ${name}：里面有受版本控制的文件`);
    failed = true;
    continue;
  }

  const hadBrowsers = name === ".cache" && fs.existsSync(path.join(target, "ms-playwright"));
  fs.rmSync(target, { recursive: true, force: true });
  console.log(`已删除 ${name}`);
  if (hadBrowsers) console.log("  提示：测试浏览器也在里面，下次跑端到端测试前先执行 npm run browser:install");
}

process.exit(failed ? 1 : 0);
