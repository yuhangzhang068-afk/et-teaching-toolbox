# 借用清单（BORROW_LIST）

查询日期：2026-12-13。版本、许可证、体积都是当天实际查询的结果，查询方法见文末。
结论列按 `HANDOFF_DOUBAO.md` §3 已定的默认值填写；实查没有推翻任何一条默认值。
**本文是清单，没有引入任何一个库，仓库的依赖清单没有变化。**

与 `docs/research/OSS_SURVEY.md` 的分工：那份是前期调研（相近项目 + 设计体系/图表/统计/国际化），
本文件把它整理成"借 / 不借 / 暂缓"的执行清单，并补上平台、构建、测试、内容四类。
凡本文引用 OSS_SURVEY 的数字，都标注"（复核自 OSS_SURVEY，2026-12-13 同日查询）"。

## 0. 结论摘要

| 类别 | 借 | 不借 | 暂缓 |
| --- | --- | --- | --- |
| LMS 底座 | Frappe LMS（主） | Open edX、Canvas、ClassroomIO | Moodle（备选，仅在 E2 判定规则翻转时用） |
| 设计体系 | — | Shoelace | Pico.css、Open Props |
| 图表 | Chart.js（只在模块内部用） | ECharts、D3、uPlot | — |
| 统计 | — | simple-statistics、jStat | — |
| 国际化 | — | — | i18next |
| 构建 | Vite（E9） | — | — |
| 测试 | Playwright（已在用，保持） | — | — |
| 平台内容 | — | — | h5p、Frappe LMS 自带 Editor 块（只评估能否嵌入） |

## 1. LMS 底座

| 候选 | 版本 / 最近发布 | 许可证 | 仓库体积（GitHub `size`，KB） | 星标 | 结论 | 理由 |
| --- | --- | --- | --- | --- | --- | --- |
| [frappe/lms](https://github.com/frappe/lms) | v16.7.0，2026-12-09 | AGPL-3.0 | 140,314 | 3487 | **借（主）** | 课程>章节>课时、测验、作业、批次、证书齐全；带 docker compose 与演示数据；`lms/locale/zh.po` 存在。AGPL 只影响"对外提供服务"，本地演示不触发（详见 E2、E3） |
| [moodle/moodle](https://github.com/moodle/moodle) | tag v5.3.2（仓库无 GitHub Release，版本取 tag） | GPL-3.0 | 1,014,424 | 7711 | **暂缓（备选）** | 体量是 Frappe LMS 的 7 倍，界面传统；只在 E2 判定规则翻转时启用 |
| [openedx/edx-platform](https://github.com/openedx/edx-platform) | 仓库最新 Release 是 2015 年的 `named-release/birch`，日常用分支发布（未验证具体版本号） | AGPL-3.0 | 2,348,815 | 8270 | **不借** | 体量过大，不适合笔记本演示 |
| [instructure/canvas-lms](https://github.com/instructure/canvas-lms) | `master` 最后提交 2026-04-30；最新带日期 tag `release/2026-05-20.143` | AGPL-3.0 | 2,263,176 | 6949 | **不借** | 公开仓库与官方 2026-11-21 发布说明不一致（原因未核实），不适合做底座 |
| [chamilo/chamilo-lms](https://github.com/chamilo/chamilo-lms) | v3.0.2，2026-11-03 | GPL-3.0 | 1,739,012 | 1056 | **不借** | PHP + MySQL 栈，与 Frappe LMS 同为 GPL 系但体量大 12 倍，没有理由替换默认项 |
| [classroomio/classroomio](https://github.com/classroomio/classroomio) | v1.0.3，2026-12-07 | AGPL-3.0 | 498,883 | 1757 | **不借** | 面向企业客户教育（Customer Education），定位不符 |

与纯静态站 / 海报导出的兼容性：LMS 只通过**链接或 iframe** 与我们的静态工具相连，不进我们的页面 DOM，
所以对海报导出**没有影响**；海报导出的 PDF 走 LMS 的作业附件通道。

## 2. 设计体系

| 候选 | 版本 / 最近发布 | 许可证 | 体积 | 结论 | 理由 |
| --- | --- | --- | --- | --- | --- |
| [@picocss/pico](https://www.npmjs.com/package/@picocss/pico) | 2.1.1，2025-03-15 | MIT | npm 解包 19.6 MB；`css/pico.min.css` 实测 gzip 11.4 KB（复核自 OSS_SURVEY） | **暂缓** | 整站重置，会和现有 `assets/css/` 冲突；平台界面会接管大部分视觉，等平台定了再看 |
| [open-props](https://www.npmjs.com/package/open-props) | 1.7.23，2026-01-31 | MIT | npm 解包 1.29 MB；`open-props.min.css` 实测 gzip 7.5 KB（复核自 OSS_SURVEY） | **暂缓** | 主文件含 16 处 `oklch(`，与"导出失败"案例同根因；需要时可只取不含 oklch 的单个文件 |
| [@shoelace-style/shoelace](https://www.npmjs.com/package/@shoelace-style/shoelace) | 2.20.1，2025-03-11 | MIT | npm 解包 8.35 MB；主题 gzip 4.1 KB（复核自 OSS_SURVEY） | **不借** | Shadow DOM 会让现有"12 种排版颜色写法"回归测试扫不到组件内部，护栏失效 |

## 3. 图表

| 候选 | 版本 / 最近发布 | 许可证 | 体积 | 结论 | 理由 |
| --- | --- | --- | --- | --- | --- |
| [chart.js](https://www.npmjs.com/package/chart.js) | 4.6.3，2026-12-06 | MIT | npm 解包 6.60 MB；`dist/chart.umd.js` 实测 gzip 73.4 KB（复核自 OSS_SURVEY） | **借（按需）** | 画在 `<canvas>` 上，html2canvas 1.4.1 能截到；有全局构建，可像现有 vendor 库一样用 `<script>` 引入。只在模块内部用，不动海报 |
| [echarts](https://www.npmjs.com/package/echarts) | 6.1.0，2026-05-19 | Apache-2.0 | npm 解包 60.3 MB；`dist/echarts.min.js` 实测 gzip 360.4 KB（复核自 OSS_SURVEY） | **不借** | 体积是 Chart.js 的五倍 |
| [d3](https://www.npmjs.com/package/d3) | 7.9.2，2026-11-03 | ISC | `dist/d3.min.js` 实测 gzip 91.2 KB（复核自 OSS_SURVEY） | **不借** | 默认输出 SVG，序列化后字体与外链资源可能丢，导出有风险 |
| [uplot](https://www.npmjs.com/package/uplot) | 1.6.32，2025-03-14 | MIT | `dist/uPlot.iife.min.js` 实测 gzip 21.6 KB（复核自 OSS_SURVEY） | **不借** | 面向时序数据，与本项目的分类/构成图不匹配 |

## 4. 统计

| 候选 | 版本 / 最近发布 | 许可证 | 体积 | 结论 | 理由 |
| --- | --- | --- | --- | --- | --- |
| [simple-statistics](https://www.npmjs.com/package/simple-statistics) | 8.0.0，2026-10-28 | ISC | npm 解包 1.40 MB；`dist/simple-statistics.min.js` 实测 gzip 10.2 KB（复核自 OSS_SURVEY） | **不借** | 实测没有 Fisher 精确检验；`chiSquaredGoodnessOfFit` 只返回是否拒绝 |
| [jstat](https://www.npmjs.com/package/jstat) | 1.9.6，2022-11-21 | 仓库 `LICENSE` 为 MIT（npm 元数据未标注许可证） | npm 解包 0.71 MB；`dist/jstat.min.js` 实测 gzip 20.6 KB（复核自 OSS_SURVEY） | **不借** | 同样没有 Fisher；2022 年后无新版本 |

统计库的替换必须与现有 scipy 夹具逐项一致，两个候选都补不齐，收益小于风险。

## 5. 国际化

| 候选 | 版本 / 最近发布 | 许可证 | 体积 | 结论 | 理由 |
| --- | --- | --- | --- | --- | --- |
| [i18next](https://www.npmjs.com/package/i18next) | 27.2.12，2026-12-11 | MIT | npm 解包 0.63 MB；`dist/umd/i18next.min.js` 实测 gzip 15.9 KB（复核自 OSS_SURVEY） | **暂缓** | B 项，平台选定后再做；抽词条的工作量与选哪个库无关 |

## 6. 构建与测试

| 候选 | 版本 / 最近发布 | 许可证 | 体积 | 结论 | 理由 |
| --- | --- | --- | --- | --- | --- |
| [vite](https://www.npmjs.com/package/vite) | 8.4.2，2026-12-08 | MIT | npm 解包 2.58 MB | **借（E9）** | 产物可保持纯静态；`npm run build` 出 `dist/`。只在 E8 全绿后引入 |
| [@playwright/test](https://www.npmjs.com/package/@playwright/test) | 1.66.0，2026-12-10 | Apache-2.0 | npm 解包 28.5 KB（不含浏览器；浏览器另算） | **借（保持）** | 已在 `devDependencies`（`^1.66.0`），e2e 与截图脚本共用 |

## 7. 平台内容

| 候选 | 版本 / 最近发布 | 许可证 | 体积 | 结论 | 理由 |
| --- | --- | --- | --- | --- | --- |
| [h5p/h5p-php-library](https://github.com/h5p/h5p-php-library) | 未发布 tag（未验证版本号）；最近推送 2026-12-08 | GPL-3.0 | 仓库 157 星（复核自 OSS_SURVEY） | **暂缓** | 只评估能否嵌进 LMS，不做；GPL 不并入我们的仓库 |
| Frappe LMS 自带 Editor 块 | 随 LMS v16.7.0 | AGPL-3.0 | 属于 LMS | **暂缓** | 评估"课时里能不能放链接/iframe"，结论写进 E2 的 F2；不复制其代码 |

## 8. 额外检索（GitHub topic，每 topic 按星标前 10）

### `topic:lms`

| 仓库 | 星标 | 许可证 | 一句话 |
| --- | --- | --- | --- |
| SWE-agent/SWE-agent | 20974 | MIT | 与 LMS 无关（搜索命中的是 "learning" 语义），不采用 |
| snapcast/snapcast | 8142 | GPL-3.0 | 无关（同名缩写），不采用 |
| frappe/lms | 3487 | AGPL-3.0 | 已列为默认主选 |
| learnhouse/learnhouse | 2547 | AGPL-3.0 | Next.js + Postgres 的新平台，界面现代；AGPL 且需 Postgres，暂列观察，不进本次候选 |
| classroomio/classroomio | 1757 | AGPL-3.0 | 已排除（企业客户教育） |
| codelitdev/courselit | 1314 | AGPL-3.0 | 面向"卖课"，与教学平台定位不符，不采用 |
| sakaiproject/sakai | 1249 | ECL-2.0 | Java 栈、体量大，不采用 |
| xiaochong0302/course-tencent-cloud | 1178 | GPL-2.0 | 网校/知识付费系统，不采用 |
| overhangio/tutor | 1137 | AGPL-3.0 | Open edX 的 Docker 发行版；底座本身已排除，不采用 |
| chamilo/chamilo-lms | 1056 | GPL-3.0 | 已评估，不采用 |

### `topic:education`

| 仓库 | 星标 | 许可证 | 一句话 |
| --- | --- | --- | --- |
| freeCodeCamp/freeCodeCamp | 460214 | BSD-3-Clause | 课程内容与测验的组织方式可参考；代码体量太大，不借 |
| EbookFoundation/free-programming-books | 403718 | CC-BY-4.0 | 书单目录，不适用 |
| TheAlgorithms/Python | 226789 | MIT | 算法教学代码，不适用 |
| DigitalPlatDev/FreeDomain | 211009 | AGPL-3.0 | 无关，不采用 |
| getify/You-Dont-Know-JS | 184847 | NOASSERTION | 书籍内容，不适用 |
| krahets/hello-algo | 133252 | NOASSERTION | 动画图解教程，**"图解 + 交互"的呈现方式值得学**，代码不借 |
| Chalarangelo/30-seconds-of-code | 129734 | CC-BY-4.0 | 短文卡片式内容，不适用 |
| microsoft/Web-Dev-For-Beginners | 97319 | MIT | "每课一文 + 一练"的课程结构可参考，内容不适用 |
| microsoft/ML-For-Beginners | 92770 | MIT | 同上；它的"12 周 × 课程 + 测验"结构是平台内容的现成模板 |
| FreeCodeCampChina/freecodecamp.cn | 37790 | NOASSERTION | 2023 年后未更新，不采用 |

### `topic:poster-generator`

| 仓库 | 星标 | 许可证 | 一句话 |
| --- | --- | --- | --- |
| TrueMyst/BeatPrints | 1065 | NOASSERTION | 音乐海报生成，无许可证，不采用 |
| Eful97/Pictorium | 112 | AGPL-3.0 | 影视海报，AGPL，不采用 |
| howardz27/poster-generator-skill | 53 | MIT | Agent Skill（纯文本版式规则），不是浏览器端工具，不采用 |
| whyubel1eve/web-image-skill | 42 | MIT | 用 HTML/CSS 渲染出图的思路和我们一样，可读；不引入 |
| sigoden/dynimgen | 31 | Apache-2.0 | 2022 年后未更新，不采用 |
| wendaoai/wendao-content-workbench | 17 | 无 | 自媒体工作台，不采用 |
| dabodamjan/poster-maker | 17 | MIT | 生成可编辑 HTML/CSS 海报，思路可读；不引入 |
| logog782-cmyk/linkly-quote-cards | 13 | MIT | 金句卡，不适用 |
| poster-design（仓库 owner 是纯数字账号） | 13 | 无 | 无许可证、无描述，不采用 |
| beatra-ai/ai-poster-maker-skill | 8 | MIT-0 | Agent Skill，不采用 |

### `topic:bioinformatics-education`

该 topic 只有 3 个仓库，按星标排序：

| 仓库 | 星标 | 许可证 | 一句话 |
| --- | --- | --- | --- |
| babasaraki/intro-bioinfo | 1 | NOASSERTION | 47 个模块的本科生生信课程（讲义 + 实验 + 答案），可参考课程内容粒度；无许可证，不并入 |
| Runix-lab/ai4s-for-programmers | 1 | MIT | AI for Science 课程，可参考章节结构；不并入 |
| biopelayo/COURSES | 0 | 无 | 准备中的教学材料仓库，不采用 |

## 9. 查询方法

- npm 包（版本、许可证、解包体积）：`https://registry.npmjs.org/<包名>` 的 `dist-tags.latest`、
  `versions[latest].license`、`versions[latest].dist.unpackedSize`。
- GitHub 仓库（星标、许可证、最近推送、仓库体积）：`gh api repos/<owner>/<repo>`；
  Release：`gh api repos/<owner>/<repo>/releases/latest`；无 Release 的用 `gh api repos/<owner>/<repo>/tags`。
  许可证以 API 的 SPDX 字段为准，字段为 `NOASSERTION` 或缺失时写"无 / 未标注"。
- Topic 检索：`gh api search/repositories -f q="topic:<名>" -f sort=stars -f order=desc -f per_page=10`。
- 复核自 `OSS_SURVEY.md` 的 gzip 体积：那份文件当天用 jsDelivr 实际文件 + `zlib.gzipSync`（级别 9）量的；
  本文不重复下载，只引用并标注来源。
- 原始 JSON 缓存在 `.cache/gh/`（未入库）。

## 10. 未验证

- Moodle v5.3.2 的发布日期（仓库无 Release，只核对了 tag 名）。
- Open edX 当前版本号（仓库 Release 停留在 2015 年，未去查分支版本文件）。
- h5p/h5p-php-library 的版本号。
- Frappe LMS 的 arm64 镜像、中文翻译完成率、课时能否放 iframe：留给 E2 的 F1、F2、F5 实查。
- 各 LMS 的实际部署资源占用：未实测，留给 E5。
