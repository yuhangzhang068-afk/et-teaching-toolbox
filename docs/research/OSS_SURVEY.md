# 开源调研：相近项目与可借用的工具

查询日期：2026-12-13。所有版本号、许可证、发布日期和体积都是当天实际查询的结果，
查询方法见文末。**本文只是调研，没有引入任何一个库，仓库的依赖清单没有变化。**

## 0. 结论摘要

- **统计库：建议现在不换。** 两个候选都不含 Fisher 精确检验，卡方也只能部分替代，
  而页面显示的数值必须与 scipy 夹具逐项一致。换库要先补特征测试。
- **图表库：只有真需要更复杂的图时才引入，首选 Chart.js。** 它画在 `<canvas>` 上，
  html2canvas 能截到；ECharts 体积大十倍，uPlot 适合时序，D3 输出 SVG 有导出风险。
- **国际化：i18next 最省事**（有全局构建，不需构建步骤）。Lingui 需要 Babel，等引入 Vite 之后再考虑。
- **设计体系：整体引入 Pico / water.css 会和现有 CSS 冲突；Open Props 可以只取变量，
  但要避开它的 oklch 变量；Shoelace 风险最高**——它用 Shadow DOM，而现有的海报导出防回归
  测试扫不到 Shadow DOM 内部，等于把护栏拆了。

## 1. 相近的开源项目

在 GitHub 上按"教学工具、微生物组或生物教学可视化、海报或报告生成"三个方向挑了 8 个。
星标、许可证、最近推送时间取自 GitHub API。

| 项目 | 星标 | 许可证 | 最近推送 | 一句话：可借鉴什么 |
| --- | --- | --- | --- | --- |
| [galaxyproject/galaxy](https://github.com/galaxyproject/galaxy) | 1918 | MIT（`LICENSE.txt` 写明自 2026-02-25 起全部为 MIT） | 2026-12-12 | 生物信息教学平台的事实标准：它的训练材料（GTN）把"工具 + 步骤 + 数据"组织成可复用的教程，值得学它的课程内容结构 |
| [rachis-org/rachis](https://github.com/rachis-org/rachis) | 534 | BSD-3-Clause | 2026-12-11 | 原 QIIME 2 框架（仓库已改名）。它的"分析流程有记录、可重放"的做法值得借鉴：每一步的输入输出和参数都能追溯 |
| [joey711/phyloseq](https://github.com/joey711/phyloseq) | 654 | AGPL-3（`DESCRIPTION`） | 2026-02-27 | R 语言的微生物组可视化包。它的图表选型（堆叠构成、丰度条形图）正是 Week4 海报现在用的形式，可以对照它的默认配色和排序 |
| [vega/vega-lite](https://github.com/vega/vega-lite) | 5582 | BSD-3-Clause | 2026-12-10 | 用 JSON 描述图表的语法。如果以后要让教师自己定义图表，这种"数据 + 规格 → 图"的分离方式值得借鉴 |
| [h5p/h5p-php-library](https://github.com/h5p/h5p-php-library) | 157 | GPL-3.0 | 2026-12-08 | 交互式教学内容（拖拽、填空、测验）的现成组件库。平台化之后"科普文章 + 测验"可以直接借用这类内容类型，不必自己写 |
| [pagedjs/pagedjs](https://github.com/pagedjs/pagedjs) | 1583 | MIT | 2026-12-09 | 在浏览器里把 HTML 分页并生成可打印的 PDF。海报导出现在是"截图 + jsPDF"，如果以后要出多页讲义或试卷，它的分页思路值得看 |
| [brentthorne/posterdown](https://github.com/brentthorne/posterdown) | 880 | MIT + file LICENSE（`DESCRIPTION`） | 2021-12-15 | 用 RMarkdown 生成学术海报 PDF。它证明了"内容与版式分离"能覆盖很多排版需求；但仓库 2021 年后没有更新，只适合读思路 |
| [marp-team/marp](https://github.com/marp-team/marp) | 12843 | MIT | 2026-11-07 | Markdown 转幻灯片与 PDF。它的主题系统（同一份内容换一套 CSS 就是另一种版式）和 Week4 的 12 种海报排版是同一个思路 |

补充：[quarto-dev/quarto-cli](https://github.com/quarto-dev/quarto-cli)（6269 星，MIT，最近推送
2026-12-11）是科学出版工具，能力覆盖上面几项，但它是一个完整的出版系统，和"纯静态教学页"的
定位差距较大，这里只列出，不展开。

## 2. 可借用的工具

### 2.1 设计体系与组件

| 库 | 版本（最近发布） | 许可证 | 压缩后体积 | 与现有代码的兼容风险 | 是否影响海报导出 |
| --- | --- | --- | --- | --- | --- |
| [@picocss/pico](https://www.npmjs.com/package/@picocss/pico) | 2.1.1（2025-03-15） | MIT | `css/pico.min.css` 实测 gzip **11.4 KB** | 中。它是"语义化标签 + 整站重置"的风格，会覆盖现有 `assets/css/` 的全局样式，改造面大 | 间接。实测该文件不含 html2canvas 不认识的颜色写法，但它会渗进海报（海报在页面 DOM 内），需要靠现有回归测试盯着 |
| [open-props](https://www.npmjs.com/package/open-props) | 1.7.23（2026-01-31） | MIT | `open-props.min.css` 实测 gzip **7.5 KB**；可以只引单个文件 | 低。只提供 CSS 变量，不改任何元素样式 | **有风险。** 实测主文件含 **16 处 `oklch(`**，和"导出失败"案例同一个根因：海报里只要用到这些变量，html2canvas 1.4.1 就会失败 |
| [@shoelace-style/shoelace](https://www.npmjs.com/package/@shoelace-style/shoelace) | 2.20.1（2025-03-11） | MIT | 主题 `light.css` gzip 4.1 KB，自动加载器 0.7 KB；全量按需加载约 104.7 KB（bundlephobia） | 高。只有 ES 模块，没有全局构建，需要 import map 或打包 | **高风险，见 3.3** |
| [water.css](https://www.npmjs.com/package/water.css) | 2.1.1（2021-08-11） | MIT | `out/water.min.css` 实测 gzip **3.5 KB** | 中。和 Pico 同类问题；2021 年之后没有更新 | 间接，同 Pico |

### 2.2 图表

现状：页面和海报里的图表都是用 `div` + CSS 画的条形图和堆叠图（`app-controller.js` 里的
`bar-chart`、`stacked-chart`、`poster-mini-bar`），没有用任何图表库。

| 库 | 版本（最近发布） | 许可证 | 压缩后体积 | 与现有代码的兼容风险 | 是否影响海报导出 |
| --- | --- | --- | --- | --- | --- |
| [chart.js](https://www.npmjs.com/package/chart.js) | 4.6.3（2026-12-06） | MIT | `dist/chart.umd.js` 实测 gzip **73.4 KB** | 低。有全局构建，可以像现在的 html2canvas 一样用 `<script>` 引入 | 小。画在 `<canvas>` 上，html2canvas 1.4.1 能截到（见 3.2）；清晰度和缩放需要实测 |
| [echarts](https://www.npmjs.com/package/echarts) | 6.1.0（2026-05-19） | Apache-2.0 | `dist/echarts.min.js` 实测 gzip **360.4 KB** | 中。体积是 Chart.js 的五倍，对一个静态教学页偏重 | 小。默认画在 `<canvas>`，可选 SVG 渲染（SVG 有风险，见 3.2） |
| [uplot](https://www.npmjs.com/package/uplot) | 1.6.32（2025-03-14） | MIT | `dist/uPlot.iife.min.js` 实测 gzip **21.6 KB** | 低 | 小（`<canvas>`） |
| [d3](https://www.npmjs.com/package/d3) | 7.9.2（2026-11-03） | ISC | 全量 `dist/d3.min.js` 实测 gzip **91.2 KB**；只取 [d3-array](https://www.npmjs.com/package/d3-array) 3.2.5 是 **5.8 KB**（bundlephobia） | 中。默认输出 SVG，要自己写坐标轴、提示等 | **有风险。** html2canvas 把内联 SVG 序列化成图片再画（见 3.2），外链资源和字体可能丢 |

### 2.3 统计库

现状：控制器里自己实现了中位数、Pearson 卡方（`chiSquareTest2x2`、`chiSquarePValueDf1`）
和 Fisher 精确检验（`fisherExactTwoSided`）。Python 生成器里有一份镜像实现，
`tests/python/test_generate_synthetic_week4.py` 用 **scipy 1.16.3** 的 `fisher_exact` 和 `chi2.sf`
输出做对照：Fisher 要求误差不超过 1e-10；卡方统计量不超过 1e-9，P 值不超过
`max(2e-7, 1e-5 × P)`（页面的卡方 P 值用 erf 近似，误差约 1e-7）。
规则：只显示原始 P 值，不做多重检验校正。

| 库 | 版本（最近发布） | 许可证 | 压缩后体积 | 与现有代码的兼容风险 | 是否影响海报导出 |
| --- | --- | --- | --- | --- | --- |
| [simple-statistics](https://www.npmjs.com/package/simple-statistics) | 8.0.0（2026-10-28） | ISC | `dist/simple-statistics.min.js` 实测 gzip **10.2 KB** | 高（功能缺口）。实测它的导出里**没有 Fisher 精确检验**；`chiSquaredGoodnessOfFit` 返回的是"是否拒绝"的布尔值，不是 P 值；`chiSquaredDistributionTable` 是临界值表 | 无（纯计算） |
| [jstat](https://www.npmjs.com/package/jstat) | 1.9.6（2022-11-21） | MIT（仓库 `LICENSE`；npm 元数据未标注许可证） | `dist/jstat.min.js` 实测 gzip **20.6 KB** | 中。它有 `jStat.chisquare.cdf`（基于不完全伽马函数），可以给出卡方 P 值；但实测**没有 Fisher 精确检验**。仓库 2022 年后没有新版本 | 无（纯计算） |

结论：两个库都补不齐 Fisher 精确检验这一块，最多是"卡方 P 值改用 jStat，Fisher 保留自己的实现"，
而这会让两份实现并存，收益很小。

### 2.4 国际化

现状：界面是中文，README 是英文在前。没有国际化框架，字符串直接写在模板里。

| 库 | 版本（最近发布） | 许可证 | 压缩后体积 | 与现有代码的兼容风险 | 是否影响海报导出 |
| --- | --- | --- | --- | --- | --- |
| [i18next](https://www.npmjs.com/package/i18next) | 27.2.12（2026-12-11） | MIT | `dist/umd/i18next.min.js` 实测 gzip **15.9 KB** | 中。有全局构建，不需构建步骤；但 7000 行的控制器里字符串是散落的，抽词条是主要工作量 | 无。海报文字是 DOM 文本 |
| [@lingui/core](https://www.npmjs.com/package/@lingui/core) | 6.13.0（2026-12-11） | MIT | 只有 ES 模块 `dist/index.mjs` | 高。它的依赖里有 `@lingui/babel-plugin-lingui-macro`，**需要构建步骤**，与"无构建"冲突 | 无 |
| [intl-messageformat](https://www.npmjs.com/package/intl-messageformat) | 12.2.1（2026-11-23） | BSD-3-Clause | `intl-messageformat.iife.js` 实测 gzip **15.4 KB** | 中。ICU MessageFormat，复数、性别等语法规则更严谨；但语言包加载、回退要自己写 | 无 |

## 3. 与本项目直接相关的三个技术事实

这三条决定了上表的"是否影响海报导出"，都是查 html2canvas 1.4.1 的发布文件
（`dist/html2canvas.js`，441542 字节）得出的。

### 3.1 它只认 rgb / rgba / hsl 和颜色名

`color()`、`oklch()`、`color-mix()` 都不认。这正是 `docs/case-studies/poster-export-color-function.md`
里那次导出失败的根因。所以任何会往海报里注入现代颜色写法的库（实测 Open Props 主文件有
16 处 `oklch(`）都会让导出整体失败。

### 3.2 `<canvas>` 能截到，内联 SVG 会被序列化成图片

- canvas：解析器里有 `isCanvasElement` 分支，克隆时用 `drawImage` 把原画布内容画进克隆（源码
  第 4769、5363、6883 行附近）。所以 Chart.js / ECharts / uPlot 这类画在 canvas 上的库，
  导出路径和现在的 DOM 截图是兼容的。
- SVG：`SVGElementContainer` 用 `XMLSerializer` 把 SVG 序列化成 `data:image/svg+xml` 再当图片画。
  字体、外链图片、`foreignObject` 都可能在序列化后丢失，D3 这类 SVG 图表需要实测。

### 3.3 Shadow DOM 是"半支持"，而且现有护栏扫不到它

- 解析器确实会进入 shadow root（源码第 4752 行：`if (childNode.shadowRoot) parseNodeTree(...)`），
  克隆器也会处理 `<slot>` 的 `assignedNodes`（第 5407 行附近）。
- 但整个文件里 **`adoptedStyleSheets` 出现 0 次**：Web Components 的样式表不会跟着克隆走。
  克隆器对自定义元素会置 `copyStyles = true`（逐条复制计算样式），所以可能补回来一部分。
  **实际导出效果未实测。**
- 更要紧的是：`tests/e2e/week4-flow.spec.js` 里"海报在 12 种排版下都不含导出库不认识的颜色写法"
  这个回归测试用的是 `root.querySelectorAll("*")`，**它不会进入 Shadow DOM**。如果海报里放
  Shoelace 组件，这个测试就看不见组件内部的样式，护栏等于失效。

## 4. 推荐顺序与理由

由作者选，下面只是建议。

1. **统计库：先不换。** 两个候选都缺 Fisher 精确检验；卡方 P 值即使换成 jStat，也要先用
   上面那组 scipy 对照值做特征测试，证明页面数值不变。换库会让"控制器实现 + Python 镜像"
   之外再多一份实现，收益小、风险高。
2. **国际化：i18next。** 有全局构建，符合现在"无构建 + CDN 引入"的做法；抽词条的工作量
   和选哪个库无关，早做早好。Lingui 等第二阶段引入 Vite 之后再评估。
3. **图表：Chart.js，且只在确实需要更复杂的图时才引入。** 现在的 CSS 条形图已经够用；
   真要换，canvas 对导出最友好。ECharts 体积过大，uPlot 面向时序数据，D3 要自己补齐
   坐标轴和提示。
4. **设计体系：Open Props 的部分变量，或干脆不引入。**
   - Open Props 可以只引需要的文件，但要避开 `oklch` 变量，并在引入后跑一遍导出回归测试。
   - Pico / water.css 是整站风格，会和现有 CSS 体系正面冲突。
   - Shoelace 排最后：Shadow DOM + 现有护栏扫不到 + 实际导出效果未实测。
5. **无论选哪条，导出回归测试都要先加强**：把扫描范围扩到 Shadow DOM，并保留
   "12 种排版 + 导出文件头"这两个测试。

## 5. 未验证的部分

- Shoelace 组件在海报里导出成什么样（3.3 只是读源码得出的推断，没有实际渲染）。
- Chart.js / ECharts 画布在 html2canvas 截图里的清晰度与缩放表现。
- D3 的 SVG 图表导出后字体是否丢失。
- jStat 的 `chisquare.cdf` 与 scipy 的数值差多少（没有跑数值对比）。
- Open Props 的 16 处 `oklch(` 具体是哪些变量、是否落在海报会用到的颜色上（只数了数量）。
- 上面所有体积都是 gzip 级别 9 的实测值或 bundlephobia 的值，**没有**在真实页面里测首屏加载时间。

## 6. 查询方法

- 版本、许可证、发布日期：npm registry `https://registry.npmjs.org/<包名>` 的 `dist-tags.latest`
  和 `time` 字段。
- 体积：从 jsDelivr 下载实际文件，用 Node 的 `zlib.gzipSync`（级别 9）量；ESM 入口的全量体积
  取自 bundlephobia API（`https://bundlephobia.com/api/size?package=<包名>@<版本>`）。
  bundlephobia 对纯 CSS 包的数字不可靠，所以 CSS 一律以实测为准。
- 颜色写法扫描：对下载到的 CSS / JS 文件匹配
  `color(`、`oklch(`、`oklab(`、`lab(`、`lch(`、`color-mix(`。
- html2canvas 的行为：读 `https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.js`。
- GitHub 项目的星标、许可证、最近推送时间：GitHub REST API `/repos/<owner>/<repo>` 和
  `/license`；许可证以仓库里的许可证文件或 `DESCRIPTION` 为准，因为 API 的 SPDX 字段对部分
  仓库返回 `NOASSERTION`。
- 查询脚本是一次性的，放在 `.cache/`，没有入库。
