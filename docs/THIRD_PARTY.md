# 第三方组件登记

本文件登记项目实际用到的第三方组件：名称、地址、版本或提交哈希、许可证、登记日期、用途、
是否并入本仓库。"并入"指代码或文件被复制进本仓库（保留原许可证文本）；只作为依赖安装、
或只在作者本机容器里运行的镜像，不算并入。

版本与许可证都是实查的（npm registry、装好的 Python 包元数据、镜像站返回的摘要），登记日期
是实查当天。查不到的项目写"未查"，不猜。

## 1. 构建与测试工具（npm 依赖，不并入）

| 名称 | 地址 | 版本 | 许可证 | 登记日期 | 用途 | 是否并入 |
| --- | --- | --- | --- | --- | --- | --- |
| Vite | https://github.com/vitejs/vite | 8.4.2 | MIT | 2026-12-13 | `npm run build` 把六个页面构建成纯静态的 `dist/` | 否（devDependency，产物不含 Vite 运行时） |
| Playwright（`@playwright/test`） | https://github.com/microsoft/playwright | 1.66.0 | Apache-2.0 | 2026-12-13 | 端到端测试、截图脚本、平台演示走查脚本 | 否（devDependency） |
| http-server | https://github.com/http-party/http-server | 14.1.1 | MIT | 2026-12-13 | `npm start` 本地预览；e2e 的 webServer | 否（devDependency） |
| rolldown | https://github.com/rolldown/rolldown | 1.4.0 | MIT | 2026-12-13 | Vite 8 的打包器（`npm run build`） | 否（Vite 的依赖） |
| `@rolldown/binding-darwin-arm64` | https://github.com/rolldown/rolldown | 1.4.0 | MIT | 2026-12-13 | rolldown 的原生绑定（按平台安装：本机是 darwin-arm64，其他平台装对应包） | 否（依赖） |

版本与许可证取自 `node_modules/` 里实际安装的 `package.json`（实查）。其余传递依赖
（例如 `@oxc-project/types` 0.161.0，MIT）只在 `node_modules/` 里，不随仓库分发；
要看完整清单运行 `npm ls --all`。构建产物 `dist/` 不入库。

## 2. Python 依赖（不并入）

| 名称 | 地址 | 版本 | 许可证 | 登记日期 | 用途 | 是否并入 |
| --- | --- | --- | --- | --- | --- | --- |
| openpyxl | https://openpyxl.readthedocs.io | 3.1.5 | MIT | 2026-12-13 | 数据生成器读写 xlsx；`npm run test:python`、`npm run data:check` 需要 | 否（CI 里 `pip install openpyxl`） |

## 3. 页面运行时加载的库

### 3.1 自托管（并入本仓库）

分支 `feat/self-host-cdn` 已合并到 `main`：四个库都放在 `assets/vendor/`，随库带原许可证文本，
页面引用带 `integrity="sha384-…"`（SRI）。

| 名称 | 地址 | 版本 | 许可证 | 登记日期 | 用途 | 是否并入 |
| --- | --- | --- | --- | --- | --- | --- |
| html2canvas | https://github.com/niklasvh/html2canvas | 1.4.1 | MIT（`assets/vendor/html2canvas-1.4.1.LICENSE.txt`） | 2026-12-13 | 海报导出 PNG / PDF 时截取 DOM | 是：`assets/vendor/html2canvas-1.4.1.min.js` |
| jsPDF | https://github.com/parallax/jsPDF | 2.5.1 | MIT（`assets/vendor/jspdf-2.5.1.LICENSE.txt`） | 2026-12-13 | 海报导出 A4 横版 PDF | 是：`assets/vendor/jspdf-2.5.1.umd.min.js` |
| JSZip | https://github.com/Stuk/jszip | 3.10.1 | MIT 或 GPL-3.0-or-later（双许可，按 MIT 用；`assets/vendor/jszip-3.10.1.LICENSE.txt`） | 2026-12-13 | 课程提交包 zip | 是：`assets/vendor/jszip-3.10.1.min.js` |
| SheetJS（`xlsx`） | https://github.com/SheetJS/sheetjs | 0.18.5 | Apache-2.0（`assets/vendor/xlsx-0.18.5.LICENSE.txt`） | 2026-12-13 | 教师端（`admin.html`）读写 xlsx | 是：`assets/vendor/xlsx-0.18.5.full.min.js` |

SheetJS 的版本按已定决定不升级（仍是 0.18.5），只是从 CDN 改成本地加载；
自托管之后六个页面打开时没有任何站外网络请求（`tests/e2e/self-hosted-libs.spec.js` 会断言）。

校验记录（2026-12-13）：

- 来源：npm registry 的官方压缩包（`https://registry.npmjs.org/<包>/-/<包>-<版本>.tgz`），
  只解包读取 `dist/` 与许可证文件，**没有执行任何安装脚本**。
- 四个文件与此前页面引用的 jsDelivr 地址（`https://cdn.jsdelivr.net/npm/<包>@<版本>/dist/<文件>`）
  **逐字节一致**（sha256 相同）。
- 页面引用带 SRI（`integrity="sha384-…"`），摘要由
  `openssl dgst -sha384 -binary FILE | openssl base64 -A` 计算；
  `tests/e2e/self-hosted-libs.spec.js` 会重新计算并比对，防止文件被改动后摘要过期。
- 压缩包 sha256（仅记录，未入库）：html2canvas 1.4.1
  `542536a762933dadf7605b275ae096a31734ab3cf488069b7d75523c309f5b12`；
  jsPDF 2.5.1 `106070cae9e15de91e02ad40fdbf5cda97d41f390f06d46f5b06c2a623b09e97`；
  JSZip 3.10.1 `5117f4a2a645aeb307bf3b829c575ad58135cc97e75291e594532ab5b5b21b23`；
  SheetJS 0.18.5 `5b23e25faa2472e50679e5f6ee52fced3ae4c4b1e46e8dfebb221c59747461ee`。
- `dist/xlsx.full.min.js` 的 sha256（与 jsDelivr 上同一个文件相同）：
  `c9506197caf809a075b6dee1da0d36fb19da7158ffe8a88e7b0c96c5d8623c99`。

### 3.2 从 CDN 加载（不并入）

目前没有：页面运行时用到的库都已自托管。以后若再引入站外资源，先在这里登记一行。

导出库加载不了时的兜底（PDF 导出退回浏览器打印窗口、提交包退回逐个文件下载）仍然保留，
`tests/e2e/week4-flow.spec.js` 里改成拦截本地文件来模拟"库没加载成功"。

## 4. 教学平台演示用的镜像（不并入，只在作者本机容器里跑）

演示不对外提供服务、不分发镜像，镜像用完已删除（`docker compose down -v` + `docker rmi`）。
摘要取自镜像站（`ghcr.nju.edu.cn`、`docker.m.daocloud.io`），**未与官方源核对**。

| 镜像 | 摘要 | 里面是什么 | 许可证 | 登记日期 | 用途 | 是否并入 |
| --- | --- | --- | --- | --- | --- | --- |
| `ghcr.io/frappe/lms:v16.7.0` | index `sha256:4b92b27c4b2b8ad95e208a179d48ef556f1f2a8010abd612df6b059d2a2ec495`；amd64 manifest `sha256:83b799f64505efafa2a920c6d6d1e5ed1de6d42249aec8363424e761e032783d` | 实测只有 Frappe Framework 16.65.0，没有 LMS 与 payments | 框架 MIT | 2026-12-13 | 基础镜像 | 否 |
| `et-lms-demo:v16.7.0`（本项目用 `platform-demo/Dockerfile` 在基础镜像上构建） | 本地镜像 ID `sha256:465abfc2f43f3bdf2cd4c73d85b2a0cd2cc83a30446561425e17584bbdae9aaf` | Frappe Framework 16.65.0 + payments 16.0.2 + lms 16.7.0 | 框架 MIT；payments MIT；LMS 应用 AGPL-3.0 | 2026-12-13 | 演示站点 | 否 |
| `docker.m.daocloud.io/library/mariadb:11.8` | `sha256:f9c8e1499321d4fef75cd16828bfa6e64a108710ab50c27a27e27812f22afc24` | MariaDB 11.8 | GPL-2.0 | 2026-12-13 | 演示站点数据库 | 否 |
| `docker.m.daocloud.io/library/redis:6.2-alpine` | `sha256:3f9c6e23ed6bea3b41d0ef709fc164c1a0b7c00d5a21a60e0e9c33ada5496881` | Redis 6.2 | BSD-3-Clause | 2026-12-13 | 演示站点缓存与队列 | 否 |

镜像里的应用（版本取自容器内实查）：

| 名称 | 地址 | 版本 / 提交 | 许可证 | 登记日期 | 用途 | 是否并入 |
| --- | --- | --- | --- | --- | --- | --- |
| Frappe LMS（`lms` 应用） | https://github.com/frappe/lms | v16.7.0，tag 提交 `52b8c8c6e5e3193d9339d6cb43700131ddf14b83` | AGPL-3.0（仓库 `license.txt`） | 2026-12-13 | 课程 > 章节 > 课时、测验、作业与批改、批次 | 否（只在容器里跑） |
| Frappe Framework | https://github.com/frappe/frappe | 16.65.0 | MIT | 2026-12-13 | LMS 的底座，我们不直接用 | 否 |
| payments | https://github.com/frappe/payments | 16.0.2 | MIT | 2026-12-13 | LMS 依赖的应用 | 否 |

## 5. 并入本仓库的第三方文件

| 文件 | 来源 | 上游提交 | 许可证 | 登记日期 | 改动 | 是否并入 |
| --- | --- | --- | --- | --- | --- | --- |
| `platform-demo/docker-compose.yml` | 改写自 [frappe/frappe_docker](https://github.com/frappe/frappe_docker) 的 `pwd.yml` | `main` 分支 `630d41287eb4521db0df442e7801012873f42391` | AGPL-3.0（按上游许可证对待；本仓库其余部分仍是 MIT） | 2026-12-13 | 换镜像、每个服务写明 `platform: linux/amd64`、数据库与缓存改用镜像站地址、建站时装的 app 换成 lms、口令改从环境变量读；改动清单见文件头注释 | **是**（一个文件） |

自托管的四个库（`assets/vendor/`，见第 3.1 节）同样是并入本仓库的第三方文件，许可证文本随库存放。

`platform-demo/` 里的 `Dockerfile`、`seed/seed_demo.py`、`.env.example` 是本项目原创（MIT）。

## 6. 演示素材（全部自制或合成，不含第三方素材）

| 素材 | 怎么来的 |
| --- | --- |
| 3 份海报 PDF（作业附件） | 本项目的海报工具从合成数据导出，`scripts/make_demo_posters.mjs` 生成 |
| 课程封面 PNG | `scripts/make_demo_posters.mjs` 用 CSS 生成 |
| 视频课时的视频（webm） | 脚本录的一段文字卡，说明里注明是合成素材 |
| 科普短文、测验题、评语 | 原创，全部写在 `platform-demo/seed/seed_demo.py` 里 |
| 课程数据、演示账号 | 合成数据与 `@example.com` 演示账号，不对应任何真实班级 |

## 7. 调研过但没有用的

Moodle、Open edX、Canvas、Chamilo、ClassroomIO、LearnHouse（平台底座）；Shoelace、
simple-statistics、jStat、ECharts、D3、Chart.js、Pico.css、Open Props、H5P、i18next。
结论与依据见 `docs/research/BORROW_LIST.md`、`docs/research/PLATFORM_SURVEY.md`、
`docs/research/OSS_SURVEY.md`。这些都没有进入仓库。
