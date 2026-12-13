/*
 * 《ET创新实验》教学工具箱
 * Copyright © 2026 Zhang Yuhang (张宇航). SPDX-License-Identifier: MIT
 *
 * Vite 构建配置：产物是纯静态文件（dist/），不引入任何运行时框架，页面逻辑仍是原生 ES 模块。
 *
 * - 六个页面都是入口（多页应用），构建后文件名不变，页面之间的相对链接照常可用；
 * - base 用相对路径，dist/ 放在任意子目录（包括 GitHub Pages 的 /<仓库名>/）都能直接打开；
 * - 页面用普通 <script src> 引用的自托管库（assets/vendor/，带 integrity）Vite 既不打包也不复制：
 *   标签原样保留（src 与 integrity 都不动），文件由 copyStaticFiles 插件整目录复制过去，
 *   这样摘要和文件内容在产物里仍然对得上；
 * - HTML 里用 <a href> 链接的根目录文本文件（LICENSE、LICENSE_NOTICE.txt）Vite 不会处理，
 *   同样由 copyStaticFiles 插件原样复制到 dist/；
 * - 产物里没有源码文件，所以构建时由 writeBuildInfo 插件写出 dist/build-info.json
 *   （版本号取 package.json、构建时间、控制器模块状态），diagnostics.html 读不到源码路径时回退读它。
 */

import { copyFileSync, cpSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { defineConfig } from "vite";

const ROOT_TEXT_FILES = ["LICENSE", "LICENSE_NOTICE.txt"];
const VENDOR_DIRS = ["assets/vendor"];

/** 把 Vite 不处理的静态文件（根目录文本文件、assets/vendor/ 整目录）原样复制到产物目录。 */
function copyStaticFiles() {
  let rootDir = process.cwd();
  let outDir = path.resolve(rootDir, "dist");
  return {
    name: "copy-static-files",
    configResolved(config) {
      rootDir = config.root;
      outDir = path.resolve(config.root, config.build.outDir);
    },
    closeBundle() {
      for (const name of ROOT_TEXT_FILES) {
        const from = path.resolve(rootDir, name);
        if (existsSync(from)) copyFileSync(from, path.join(outDir, name));
      }
      for (const dir of VENDOR_DIRS) {
        const from = path.resolve(rootDir, dir);
        if (existsSync(from)) cpSync(from, path.join(outDir, dir), { recursive: true });
      }
    },
  };
}

/** 构建时写出 dist/build-info.json：产物里没有源码文件，诊断页靠它显示版本与控制器状态。 */
function writeBuildInfo() {
  let rootDir = process.cwd();
  let outDir = path.resolve(rootDir, "dist");
  return {
    name: "write-build-info",
    apply: "build",
    configResolved(config) {
      rootDir = config.root;
      outDir = path.resolve(config.root, config.build.outDir);
    },
    closeBundle() {
      const pkg = JSON.parse(readFileSync(path.resolve(rootDir, "package.json"), "utf8"));
      const controllerModule = "assets/js/modules/app-controller.js";
      const source = readFileSync(path.resolve(rootDir, controllerModule), "utf8");
      const info = {
        name: pkg.name,
        version: pkg.version,
        builtAt: new Date().toISOString(),
        controller: {
          module: controllerModule,
          schemaVersion: source.match(/CURRENT_SCHEMA_VERSION\s*=\s*"([^"]+)"/)?.[1] ?? null,
          bundled: true,
          sourceInOutput: existsSync(path.join(outDir, controllerModule)),
        },
      };
      writeFileSync(path.join(outDir, "build-info.json"), `${JSON.stringify(info, null, 2)}\n`);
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
  plugins: [copyStaticFiles(), writeBuildInfo()],
});
