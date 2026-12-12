/*
 * 《ET创新实验》教学工具箱
 * Copyright © 2026 Zhang Yuhang (张宇航). SPDX-License-Identifier: MIT
 *
 * 语法检查（npm run lint）：JavaScript 模块用 node --check，Python 脚本用 compile()。
 * 只检查“能不能被解析”，不做风格或质量规则；更完整的静态检查在后续引入 ESLint。
 */

import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const JS_ROOTS = ["assets/js", "scripts", "tests"];
const PY_ROOTS = ["scripts", "tests/python"];
const SKIP_DIRS = new Set(["node_modules", "__pycache__"]);

function walk(dir, extensions, found = []) {
  if (!fs.existsSync(dir)) return found;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.has(entry.name)) walk(full, extensions, found);
    } else if (extensions.includes(path.extname(entry.name))) {
      found.push(full);
    }
  }
  return found;
}

function relative(file) {
  return path.relative(repoRoot, file).split(path.sep).join("/");
}

let failed = false;

const jsFiles = JS_ROOTS.flatMap((dir) => walk(path.join(repoRoot, dir), [".js", ".mjs"]));
for (const file of jsFiles) {
  const result = spawnSync(process.execPath, ["--check", file], { encoding: "utf8" });
  if (result.status !== 0) {
    failed = true;
    console.error(`语法错误：${relative(file)}\n${result.stderr}`);
  }
}

const pyFiles = PY_ROOTS.flatMap((dir) => walk(path.join(repoRoot, dir), [".py"]));
const pyCheck = spawnSync(
  "python3",
  ["-c", "import sys\nfor name in sys.argv[1:]:\n    compile(open(name, encoding='utf-8').read(), name, 'exec')\n", ...pyFiles],
  { encoding: "utf8" }
);
if (pyCheck.error) {
  failed = true;
  console.error(`无法运行 python3：${pyCheck.error.message}`);
} else if (pyCheck.status !== 0) {
  failed = true;
  console.error(pyCheck.stderr);
}

if (failed) process.exit(1);
console.log(`语法检查通过：${jsFiles.length} 个 JavaScript 文件，${pyFiles.length} 个 Python 文件。`);
