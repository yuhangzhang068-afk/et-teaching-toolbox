# 第三方组件登记（THIRD_PARTY）

登记规则：凡是从外部下载、并入本仓库的内容都要在这里登记一行——名称、地址、版本或提交哈希、
许可证、日期、用途、是否并入。**并入的组件保留原许可证文本**（放在 `assets/vendor/` 旁边）。

## 并入本仓库的组件

| 名称 | 地址 | 版本 / 提交 | 许可证 | 登记日期 | 用途 | 是否并入 |
| --- | --- | --- | --- | --- | --- | --- |
| html2canvas | `https://www.npmjs.com/package/html2canvas` | 1.4.1 | MIT（`assets/vendor/html2canvas-1.4.1.LICENSE.txt`） | 2026-12-13 | 海报导出 PDF / PNG 时把 DOM 截成画布 | 是：`assets/vendor/html2canvas-1.4.1.min.js` |
| jsPDF | `https://www.npmjs.com/package/jspdf` | 2.5.1 | MIT（`assets/vendor/jspdf-2.5.1.LICENSE.txt`） | 2026-12-13 | 把画布内容写成 PDF | 是：`assets/vendor/jspdf-2.5.1.umd.min.js` |
| JSZip | `https://www.npmjs.com/package/jszip` | 3.10.1 | MIT 或 GPL-3.0-or-later，双许可，按 MIT 使用（`assets/vendor/jszip-3.10.1.LICENSE.txt`） | 2026-12-13 | 课程提交包打包成 zip | 是：`assets/vendor/jszip-3.10.1.min.js` |

### 校验记录（2026-12-13）

- 来源：npm registry 的官方压缩包（`https://registry.npmjs.org/<包>/-/<包>-<版本>.tgz`），
  只解包读取 `dist/` 与许可证文件，**没有执行任何安装脚本**。
- 三个文件与此前页面引用的 jsDelivr 地址（`https://cdn.jsdelivr.net/npm/<包>@<版本>/dist/<文件>`）
  **逐字节一致**（sha256 相同）。
- 页面引用带 SRI（`integrity="sha384-…"`），摘要由
  `openssl dgst -sha384 -binary FILE | openssl base64 -A` 计算；`tests/e2e/self-hosted-libs.spec.js`
  会重新计算并比对，防止文件被改动后摘要过期。
- 压缩包 sha256（仅记录，未入库）：
  html2canvas 1.4.1 `542536a762933dadf7605b275ae096a31734ab3cf488069b7d75523c309f5b12`；
  jsPDF 2.5.1 `106070cae9e15de91e02ad40fdbf5cda97d41f390f06d46f5b06c2a623b09e97`；
  JSZip 3.10.1 `5117f4a2a645aeb307bf3b829c575ad58135cc97e75291e594532ab5b5b21b23`。

## 只评估、不并入的组件

| 名称 | 地址 | 版本 / 提交 | 许可证 | 登记日期 | 用途 | 是否并入 |
| --- | --- | --- | --- | --- | --- | --- |
| Frappe LMS | `https://github.com/frappe/lms` | tag v16.7.0，提交 `52b8c8c6e5e3193d9339d6cb43700131ddf14b83` | AGPL-3.0 | 2026-12-13 | 教学平台演示的底座（本地容器运行） | **否**：不复制任何代码进本仓库；只读查看过 tag 压缩包 |
