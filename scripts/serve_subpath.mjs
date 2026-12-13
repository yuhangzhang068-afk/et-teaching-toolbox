/*
 * 《ET创新实验》教学工具箱
 * Copyright © 2026 Zhang Yuhang (张宇航). SPDX-License-Identifier: MIT
 *
 * 模拟 GitHub Pages 的子路径部署：把 dist/ 挂在 /<仓库名>/ 前缀下（默认 /et-teaching-toolbox/）。
 * 只用于本地冒烟（npm run test:e2e:pages），只用 Node 自带模块，不依赖第三方包。
 *
 * 与真实 Pages 一致的地方：前缀之外的路径一律 404（所以页面里写死的绝对路径会在这里暴露）。
 *
 * 用法：node scripts/serve_subpath.mjs [--dir dist] [--port 5501] [--prefix /et-teaching-toolbox/]
 */

import { createReadStream, statSync } from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function readArg(name, fallback) {
  const index = process.argv.indexOf(`--${name}`);
  return index > 0 && process.argv[index + 1] ? process.argv[index + 1] : fallback;
}

const dir = path.resolve(repoRoot, readArg("dir", process.env.ET_SERVE_DIR || "dist"));
const port = Number(readArg("port", process.env.PORT || 5501));
const prefix = `/${readArg("prefix", "/et-teaching-toolbox/").replace(/^\/+|\/+$/g, "")}/`;

const MIME_TYPES = {
  ".css": "text/css; charset=utf-8",
  ".gif": "image/gif",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".jpeg": "image/jpeg",
  ".jpg": "image/jpeg",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".map": "application/json; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".pdf": "application/pdf",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
  ".webp": "image/webp",
  ".woff": "font/woff",
  ".woff2": "font/woff2",
};

function sendText(response, status, body) {
  response.writeHead(status, { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" });
  response.end(body);
}

const server = http.createServer((request, response) => {
  if (request.method !== "GET" && request.method !== "HEAD") {
    sendText(response, 405, "Method Not Allowed");
    return;
  }

  let pathname;
  try {
    pathname = decodeURIComponent(new URL(request.url, "http://127.0.0.1").pathname);
  } catch {
    sendText(response, 400, "Bad Request");
    return;
  }

  if (!pathname.startsWith(prefix)) {
    sendText(response, 404, `Not Found: ${pathname}（本服务只提供 ${prefix} 前缀下的内容）`);
    return;
  }

  let relative = pathname.slice(prefix.length);
  if (relative === "" || relative.endsWith("/")) relative += "index.html";
  const filePath = path.resolve(dir, relative);
  // 不允许跳出 dist/（比如 /et-teaching-toolbox//etc/passwd）
  if (filePath !== dir && !filePath.startsWith(`${dir}${path.sep}`)) {
    sendText(response, 403, "Forbidden");
    return;
  }

  let stats = null;
  try {
    stats = statSync(filePath);
  } catch {
    stats = null;
  }
  if (!stats || !stats.isFile()) {
    sendText(response, 404, `Not Found: ${pathname}`);
    return;
  }

  response.writeHead(200, {
    "Content-Type": MIME_TYPES[path.extname(filePath).toLowerCase()] || "application/octet-stream",
    "Content-Length": stats.size,
    "Cache-Control": "no-store",
  });
  if (request.method === "HEAD") {
    response.end();
    return;
  }
  createReadStream(filePath).pipe(response);
});

server.listen(port, "127.0.0.1", () => {
  console.log(`子路径服务已启动：http://127.0.0.1:${port}${prefix}（目录 ${dir}）`);
});
