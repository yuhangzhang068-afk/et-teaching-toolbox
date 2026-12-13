# 融合架构草案（FUSION_ARCHITECTURE_DRAFT）

> 已由 Claude Code 于 2026-12-13 预先批准，条件见 HANDOFF_DOUBAO §4 判定规则
> （F2、F3、F4 全部通过 → Frappe LMS + 路线 ③）。E2 实查结果见 `docs/research/PLATFORM_SURVEY.md`。

日期：2026-12-13。本文是设计文档，不含任何真实数据；演示内容全部为合成数据与原创短文。

## 1. 用哪些现成件

| 名称 | 版本 | 许可证 | 放哪层 | 借来做什么 |
| --- | --- | --- | --- | --- |
| Frappe LMS | v16.7.0（提交 `52b8c8c6e5e3193d9339d6cb43700131ddf14b83`） | AGPL-3.0（仓库 `license.txt` 全文） | 平台层（独立目录 `platform-demo/`，**不复制代码进我们的仓库**） | 课程>章节>课时、测验、作业与批改、批次与自助报名、证书 |
| Frappe Framework | 随 LMS 镜像 | MIT（2026-12-13 实查：`pyproject.toml` 的 `license = "MIT"`、`LICENSE` 文件、README 徽章） | 平台层（镜像内） | LMS 的底座，我们不直接用 |
| frappe-ui | 随 LMS 镜像（npm 上最新 1.3.0） | MIT | 平台层（镜像内） | LMS 的界面组件库，我们不直接用 |
| MariaDB 10.8、Redis | 随 compose | MariaDB：GPL-2.0；Redis：7.2 及以前 BSD-3-Clause，**8.0 起为 RSALv2 / SSPLv1 / AGPLv3 三选一**（`redis:alpine` 实际版本未查） | 平台层（容器内） | LMS 的数据库与缓存；只在本机容器里跑，不分发 |
| Vite | 8.4.2 | MIT | 工具层（E9 引入） | 把静态工具构建成 `dist/`，产物保持纯静态 |
| html2canvas 1.4.1、jsPDF 2.5.1、JSZip 3.10.1 | 现有版本不变 | MIT / MIT / MIT 或 GPL-3.0-or-later（双许可，按 MIT 用） | 工具层（E4 自托管到 `assets/vendor/`） | 海报导出 PDF/PNG、课程提交包 |
| Chart.js | 4.6.3 | MIT | 工具层（按需，只在模块内部） | 以后要更复杂的图时用；画在 `<canvas>` 上，不影响海报导出 |
| Playwright | 1.66.0 | Apache-2.0 | 工程层（`devDependencies`，已在用） | e2e 测试与演示截图脚本 |
| SheetJS 0.18.5 | 现有版本不变 | Apache-2.0 | 工具层（教师端） | 读写 xlsx；按已定决定不升级 |

不借：Moodle / Open edX / Canvas / Chamilo / ClassroomIO（E1、E2 的结论）；
Shoelace、simple-statistics、jstat、ECharts、D3（E1 的结论）。

## 2. 分层图

```mermaid
flowchart TB
  subgraph P["平台层（LMS，独立目录 platform-demo/，本地容器）"]
    LMS["Frappe LMS v16.7.0<br/>课程 / 章节 / 课时 / 测验 / 作业 / 批次"]
    DB[("MariaDB 10.8 + Redis")]
    LMS --> DB
  end

  subgraph C["内容层（全合成 + 原创）"]
    ART["科普短文（≤400 字/篇）"]
    VID["视频课时（公有领域 / 知识共享零许可链接）"]
    QUIZ["5 题测验"]
    ASG["作业：上传你的海报 PDF"]
  end

  subgraph T["工具层（我们自己的纯静态站，Vite 构建）"]
    W2["Week2 引物验证练习"]
    W4["Week4 口腔菌群海报生成"]
    EXP["导出：PDF / PNG / 提交包 zip"]
    W4 --> EXP
  end

  subgraph I["集成层（只用链接）"]
    L1["课时正文里的超链接<br/>→ 工具页面"]
    L2["作业附件<br/>← 导出的海报 PDF"]
  end

  C --> LMS
  L1 --> T
  EXP --> L2
  L2 --> LMS
```

## 3. 怎么连

- **课时里放哪个 URL**：章节 1「引物验证」的"外链课时"指向 Week2 页面，章节 2「口腔菌群海报」的"外链课时"
  指向海报页面。链接写成浏览器能直接打开的地址：
  `http://127.0.0.1:5500/index.html#week2` 与 `http://127.0.0.1:5500/index.html#week4`。
  **E2 实查确认：课时正文只能放链接，不能放 iframe**（LMS 的净化器会把 `<iframe>` 降级成链接），
  所以"在课程页里直接操作工具"做不到，学员点链接在新标签页打开工具页，导出 PDF 后回到课程页上传。
- **本地演示时**：静态站用 `npm start`（http-server，5500 端口）；LMS 用
  `docker --context colima-omicsflow compose -f platform-demo/docker-compose.yml up -d`（Web 端口 8000）。
  链接由**浏览器**打开，所以用 `127.0.0.1:5500`；如果容器内需要访问宿主机（例如在容器里跑脚本），
  用 `host.docker.internal:5500`。
- **以后部署**：静态站发布到 GitHub Pages，课时里的链接换成 Pages 地址（`https://<owner>.github.io/<repo>/#week2`）；
  LMS 仍然只在本地演示，不对外托管。

## 4. 我们自己写什么、多大（行数是估计，不是实测）

| 我们写的东西 | 内容 | 估计行数 |
| --- | --- | --- |
| 课程内容 | 2 个章节、5–6 个课时：2 篇原创科普短文（每篇 ≤400 字）、2 个外链课时、1 个视频课时、1 个 5 题测验、1 个作业 | 短文约 800 字；作为种子数据写在脚本里，约 120 行 |
| 种子脚本 `platform-demo/seed/seed_demo.py` | 可重复运行：建课程/章节/课时/测验/作业、建 1 名教师与 6 名学生、3 份作业提交、2 份测验结果、2 份批改与评语 | 约 250–350 行 |
| 合成海报 PDF | 用现有海报工具从合成数据导出 3 份，放 `docs/demo-data/` 或演示时现场生成 | 0 行（用现成工具） |
| 演示截图脚本 `scripts/platform_walkthrough.mjs` | Playwright 自动登录并截图（复用 `scripts/playwright_env.mjs`） | 约 150–200 行 |
| 复现说明 `docs/demo/PLATFORM_DEMO.md` | 怎么起、怎么登录、看什么 | 约 80 行 |
| compose 与环境变量 | `platform-demo/docker-compose.yml`（从上游 `docker/` 复制并改镜像地址）+ `platform-demo/.env.example` | 约 40 行 |
| 胶水 | 工具层本身不改功能；E4 把三个导出库自托管，E8 拆模块，E9 引入 Vite | 各自见对应步骤 |

合计估计：新增约 700–800 行（脚本 + 文档），**不含** LMS 本身。

## 5. 许可证策略

- **我们的仓库保持 MIT。** 不把 LMS 的任何代码复制进来。
- LMS 放在独立目录 `platform-demo/`，只含 `docker-compose.yml`、种子脚本、`.env.example` 与说明。
- **演示不对外托管**：AGPL-3.0 的网络条款只在"对外提供服务"时触发，作者的方案是本地演示加截图。
  实查：AGPL 的是 **LMS 应用本身**（`frappe/lms` 的 `license.txt`）；它依赖的 Frappe Framework
  在 2026-12-13 的 `develop` 分支上是 MIT。路线 ② 之所以不推荐，是因为我们的模块会与 AGPL 的 LMS 应用
  一起分发，而不是因为框架。
- 容器里跑的 MariaDB（GPL-2.0）与 Redis（8.0 起 RSALv2 / SSPLv1 / AGPLv3 三选一）只在**本机**运行，
  不随我们的仓库分发，也不构成对外服务。
- 上游来源登记在 `docs/THIRD_PARTY.md`：名称、地址、提交哈希、许可证、日期、用途、是否并入（并入＝否）。
- 视频课时只用公有领域或知识共享零许可的素材，并登记来源。
- 演示账号密码只写在 `platform-demo/.env.example`（演示专用、非真实；该文件被 `.gitignore` 忽略，不入库）。

## 6. 风险与未验证项

| 风险 / 未验证 | 影响 | 现在的处理 |
| --- | --- | --- |
| 中文界面只有 38% 已译（E2 的 F5） | 截图里会有英文残留，演示观感打折 | 如实呈现；P6 核对课程页与作业页是否正常，不做美化 |
| 课时不能放 iframe（E2 的 F2） | 工具与课程之间多一次跳转 | 架构按"链接"设计，不依赖 iframe |
| 作业批改只有通过/不通过 + 评语，没有百分制（E2 的 F3） | 演示里没有"打分"只有"判定 + 评语" | 种子数据按这个模型写 |
| 本机直连 Docker Hub 不可达 | 拉镜像要走镜像站 | 用两个镜像站并比对摘要；**未能**与官方源核对 |
| 三个镜像的 arm64 变体没有实跑过 | E5 可能起不来 | E5 的 P2 实跑；起不来按计划记"卡住"并清理 |
| LMS 在 8 GiB 虚拟机里的内存占用未实测 | 可能很慢 | E5 观察；不调整虚拟机配置（那需要作者授权） |
| 截图放哪：`docs/demo/` 不在去敏扫描的图片白名单里（白名单只有 `docs/images/` 与 `tests/fixtures/`） | 放 `docs/demo/` 会让 `npm run privacy` 失败 | **自行决定**：截图放 `docs/images/platform/`，说明文档放 `docs/demo/`；不去改扫描脚本的白名单 |
| 单张截图不能超过 2 MB（扫描脚本的大文件规则） | 大截图会挡住提交 | 截图后检查体积，超了就压缩 |
| Frappe LMS 是否支持 LTI 1.3、统一成绩册、公告讨论 | 若以后要做"工具即 LTI 工具"需要重查 | 本次不依赖，未验证 |
