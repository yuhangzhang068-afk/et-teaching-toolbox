/*
 * 《ET创新实验》教学工具箱
 * Copyright © 2026 Zhang Yuhang (张宇航). SPDX-License-Identifier: MIT
 *
 * Vite 构建配置：产物是纯静态文件（dist/），不引入任何运行时框架，页面逻辑仍是原生 ES 模块。
 *
 * - 六个页面都是入口（多页应用），构建后文件名不变，页面之间的相对链接照常可用；
 * - base 用相对路径，dist/ 放在任意子目录（包括 GitHub Pages 的 /<仓库名>/）都能直接打开；
 * - 站外 CDN 脚本（html2canvas、jsPDF、JSZip、SheetJS）保持原样，不打包；
 * - HTML 里用 <a href> 链接的根目录文本文件（LICENSE、LICENSE_NOTICE.txt）Vite 不会处理，
 *   由 copyRootTextFiles 插件原样复制到 dist/。
 */

import { copyFileSync, existsSync } from "node:fs";
import path from "node:path";
import { defineConfig } from "vite";

const ROOT_TEXT_FILES = ["LICENSE", "LICENSE_NOTICE.txt"];

/** 把 HTML 用 <a href> 链接的根目录文本文件原样复制到产物目录。 */
function copyRootTextFiles() {
  let rootDir = process.cwd();
  let outDir = path.resolve(rootDir, "dist");
  return {
    name: "copy-root-text-files",
    configResolved(config) {
      rootDir = config.root;
      outDir = path.resolve(config.root, config.build.outDir);
    },
    closeBundle() {
      for (const name of ROOT_TEXT_FILES) {
        const from = path.resolve(rootDir, name);
        if (existsSync(from)) copyFileSync(from, path.join(outDir, name));
      }
    },
  };
}

export default defineConfig({
  base: "./",
  build: {
    outDir: "dist",
    emptyOutDir: true,
    rollupOptions: {
      input: {
        index: "index.html",
        admin: "admin.html",
        diagnostics: "diagnostics.html",
        maintainer: "maintainer.html",
        "student-preview": "student-preview.html",
        "teacher-review": "teacher-review.html",
      },
    },
  },
  plugins: [copyRootTextFiles()],
});
