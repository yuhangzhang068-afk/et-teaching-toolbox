# 借用记录（视觉与平台升级批次）

按 `DOUBAO_COMMON_RULES.md` §7 逐条记录：需求、候选表、选择与理由、没选的为什么没选。

- 星数、许可证、最近更新、是否归档都是 GitHub API 的查询值，查询日期写在每条记录里；没查到的写"未核实"，不填数字。
- 起点是 `BORROW_FINDINGS_20261214.md`（在仓库外，不入库）里已经查过的候选，本文件只记本批各步的扫描结果。
- 与 `docs/research/BORROW_LIST.md`（E1 的总清单）的分工：那份是"借 / 不借 / 暂缓"的全局清单，本文件是第三批每一步的扫描过程。

## 海报页样式（提交 `4da185c`）

**本条为事后补记**：该步提交时没有写借用记录，扫描过程按当时的做法与 2026-12-13/14 的复核值补齐。

**需求**：胶图展示区改成深色凝胶底加泳道条纹；Q6/Q7 条形图标签换行、条色与数值色调整；关联分析图例移到柱图上方、奇数张列联表的最后一张居中；导出的 PDF/PNG 必须同步变化。

**候选表**（GitHub API，查询日期 2026-12-13/14）

| 名称 | 许可证 | 星数 | 最近更新 | 是否归档 | 能否直接满足 | 体积与依赖代价 |
| --- | --- | --- | --- | --- | --- | --- |
| [observablehq/plot](https://github.com/observablehq/plot) | ISC | 5456 | 2026-12-12 | 否 | 部分：能画 SVG 条形图，不提供凝胶图 | 新增 npm 依赖；要重写图表与导出用例 |
| [chartjs/Chart.js](https://github.com/chartjs/Chart.js) | MIT | 67870 | 2026-12-12 | 否 | 部分：canvas 图表，导出要重新验证 | 新增 npm 依赖 |
| [apache/echarts](https://github.com/apache/echarts) | Apache-2.0 | 67936 | 2026-12-10 | 否 | 部分：同 Chart.js | 新增 npm 依赖，体积更大 |
| [plotly/plotly.js](https://github.com/plotly/plotly.js) | MIT | 18409 | 2026-12-12 | 否 | 部分：同 Chart.js | 新增 npm 依赖，体积最大 |
| [argyleink/open-props](https://github.com/argyleink/open-props) | MIT | 5605 | 2026-10-11 | 否 | 部分：能统一色阶与间距 | 新增一份 CSS 依赖 |
| [picocss/pico](https://github.com/picocss/pico) | MIT | 16788 | 2026-10-04 | **是** | — | 排除（已归档） |
| [shoelace-style/shoelace](https://github.com/shoelace-style/shoelace) | MIT | 13809 | 2026-05-14 | **是** | — | 排除（已归档） |
| [Govinde18/Gel-Electrophoresis-simulator](https://github.com/Govinde18/Gel-Electrophoresis-simulator) | 无许可证 | 2 | 2026-08-19 | 否 | — | 排除（无许可证） |
| [walbermartin/Gel-Simulator](https://github.com/walbermartin/Gel-Simulator) | MIT | 1 | 2021-10-31 | 否 | 不能：Python 脚本，页面里用不了 | — |
| [Leonidas-Adi/DeCodeX-Sanger](https://github.com/Leonidas-Adi/DeCodeX-Sanger) | GPL-3.0 | 0 | 2026-09-07 | 否 | — | 排除（GPL 不并入） |
| [thepacket/virge](https://github.com/thepacket/virge) | MIT | 0 | 2026-09-02 | 否 | 未核实：范围是模拟酶切与电泳，能否单独复用渲染实现没看 | — |
| [sefayilmaz-bio/restriction-gel-sim](https://github.com/sefayilmaz-bio/restriction-gel-sim) | 无许可证 | 0 | 2026-11-29 | 否 | — | 排除（无许可证） |

**选择与理由**：全部用现有的 CSS 与 HTML 实现，没有新增依赖。胶图区是一个渐变底色的容器加 8 个绝对定位的泳道条纹；条形图沿用手写 SVG，只改标签换行与颜色。理由有三条：

1. 需求是"底色、泳道条纹、标签换行、颜色"，每项都是几行 CSS。
2. 自托管的 html2canvas 1.4.1 的背景解析器只识别 `linear-gradient` 与 `radial-gradient`，不识别 `repeating-linear-gradient`；用独立元素画泳道，导出图里才会同步出现条纹。
3. 换图表库会动到导出链路和已有的"12 种排版"用例，风险大于收益。

**没选的为什么没选**

- 四个图表库都能画条形图，但本步只改标签与颜色；替换手写 SVG 要重写图表和导出用例。
- Open Props 能统一令牌，但本步只改四处颜色与间距，新增依赖不划算。
- 凝胶渲染：搜索 `gel electrophoresis svg` 没有结果，`gel electrophoresis simulator` 的结果见上表——无许可证与 GPL 的排除，MIT 的两个一个不是浏览器端、一个范围超出"底色加条纹"。`thepacket/virge` 记为以后做真实凝胶图时的候选。

## 其余页面（提交 `ea21b10`）

**本条为事后补记**，同上一条。

**需求**：抽签页"当前选择"卡片与舞台等宽；Week2 摘要表加斑马纹、"未填写"弱化；首页加一行副标题与"纯前端 · 零后端"标签、卡片顶部条改单色；助手"菌菌"改成默认折叠的胶囊按钮。

**候选表**（GitHub API，查询日期 2026-12-13/14）

| 名称 | 许可证 | 星数 | 最近更新 | 是否归档 | 能否直接满足 | 体积与依赖代价 |
| --- | --- | --- | --- | --- | --- | --- |
| [argyleink/open-props](https://github.com/argyleink/open-props) | MIT | 5605 | 2026-10-11 | 否 | 部分：能提供间距与色阶变量 | 新增一份 CSS 依赖 |
| [tailwindlabs/tailwindcss](https://github.com/tailwindlabs/tailwindcss) | MIT | 99155 | 2026-12-09 | 否 | 部分：类名可用，但要重排现有样式 | 新增构建步骤 |
| [shoelace-style/webawesome](https://github.com/shoelace-style/webawesome) | MIT | 1430 | 2026-12-11 | 否 | 不能：提供的是组件，不是这五处样式 | 新增依赖与构建 |
| [picocss/pico](https://github.com/picocss/pico) | MIT | 16788 | 2026-10-04 | **是** | — | 排除（已归档） |
| [shoelace-style/shoelace](https://github.com/shoelace-style/shoelace) | MIT | 13809 | 2026-05-14 | **是** | — | 排除（已归档） |

**选择与理由**：在现有的 `assets/css/*.css` 里改规则，`index.html` 与 `app-controller.js` 只改初始折叠状态，没有新增依赖。理由：五处需求都是"等宽、斑马纹、弱化、单色、默认折叠"，每处 1–6 行 CSS；引入令牌库或组件库要重排现有样式结构，超出"只改展示样式"的范围。

**没选的为什么没选**：见上表"能否直接满足"与"体积与依赖代价"两列；两个已归档的按 §7.5 排除。

## 平台演示内容

**需求**：课程标题、简介、讲师设置与讲义排版（小标题、列表、提示框、行宽与行高、文末直达工具的按钮），课程里保留"合成数据、演示用途"的说明。

**候选表**（GitHub API，查询日期 2026-12-13/14）

| 名称 | 许可证 | 星数 | 最近更新 | 是否归档 | 能否直接满足 | 体积与依赖代价 |
| --- | --- | --- | --- | --- | --- | --- |
| LMS 自带的 `markdown` 块与 rich 级清洗（[frappe/lms](https://github.com/frappe/lms) v16.7.0） | AGPL-3.0（只读使用，不并入） | 3487 | 2026-12-12 | 否 | 能：整篇 HTML 放在一个块里，`div`、`style`、列表、链接都保留 | 0（平台已有能力） |
| Editor.js 核心（[codex-team/editor.js](https://github.com/codex-team/editor.js)） | Apache-2.0 | 32021 | 2026-12-13 | 否 | 间接：提供 header / list / paragraph 块 | 0（LMS 已带） |
| [vishaltelangre/editorjs-alert](https://github.com/vishaltelangre/editorjs-alert) | MIT | 66 | 2025-02-20 | 否 | 不能直接用：LMS 没有注册这个块 | 要改 LMS 前端源码并重建镜像 |
| [webdevmurad/editorjs-callout](https://github.com/webdevmurad/editorjs-callout) | MIT | 0 | 2026-12-11 | 否 | 同上 | 同上 |
| [PirateDevCom/editorjs-alerts](https://github.com/PirateDevCom/editorjs-alerts) | MIT | 2 | 2024-09-08 | 否 | 同上 | 同上 |
| [lokeshpahal/editorjs-text-alert-tune](https://github.com/lokeshpahal/editorjs-text-alert-tune) | Apache-2.0 | 1 | 2022-10-05 | 否 | 同上（是 tune，不是块） | 同上 |
| [zignis/alert-renderer](https://github.com/zignis/alert-renderer) | Apache-2.0 | 0 | 2022-01-03 | 否 | 同上 | 同上 |
| [uk2459644/-editorjs-alert-uk](https://github.com/uk2459644/-editorjs-alert-uk) | 无许可证 | 0 | 2022-03-08 | 否 | — | 排除（无许可证） |
| [openstax/osbooks-microbiology](https://github.com/openstax/osbooks-microbiology) | 仓库 LICENSE 是 CC BY-NC-SA 4.0（GitHub 标 NOASSERTION） | 1 | 2026-11-18 | 否 | 内容可改编，但许可与预期不一致 | 要署名并登记 THIRD_PARTY |
| [tailwindlabs/tailwindcss](https://github.com/tailwindlabs/tailwindcss) | MIT | 99155 | 2026-12-09 | 否 | 不能直接用：课时内容是数据，构建产物不保证含某个类 | 0（宿主已用） |
| [argyleink/open-props](https://github.com/argyleink/open-props) | MIT | 5605 | 2026-10-11 | 否 | 不能直接用：行内样式用不了 CSS 变量 | 新增一份 CSS 依赖 |
| LMS 课程 ZIP 导入导出（`frappe/lms` 的 `course_import_export.py`） | AGPL-3.0（只读使用） | 3487 | 2026-12-12 | 否 | 能，但种子脚本已跑通 | 0 |

**选择与理由**：采用 LMS 自带的 `markdown` 块与 rich 级清洗，没有新增依赖。整篇讲义放在一个块里，行宽与行高写在这一个包裹层上；小标题用 `<h3>`，要点用 `<ul>`，提示框用带浅蓝左边框的 `<div>`，文末按钮用带行内样式的 `<a>`。课程内容沿用已经写好的原创短文，只重排结构，不改文字含义。

依据来自 LMS v16.7.0 的源码（本地只读）：

- `frontend/src/utils/index.js` 的 `getEditorTools()` 注册了 `markdown` 块，未注册的块会落到 `stub`。
- `frontend/src/utils/markdownParser.js` 的 `render()` 用 `sanitizeAt('rich', this.text)` 渲染块内容。
- `frontend/src/directives/safeHtmlLevels.ts` 的 rich 级是"禁用表单类标签"的黑名单，注释写明保留 `div`、`span`、`class`、`style`、表格与代码。
- DOMPurify 3.2.6 的默认属性白名单含 `style`（`dist/purify.cjs.js`），所以 `sanitizeEditorJs` 的默认清洗不会删掉行内样式。

**没选的为什么没选**

- 社区的 callout / alert 插件：LMS v16.7.0 没有注册它们，要用就得改 LMS 前端源码再重建镜像。那是把 AGPL 应用的改动带进本仓库（§7.5 排除），而且种子写出的 JSON 会依赖官方镜像里不存在的块。
- Tailwind 类名与 Open Props 变量：课时内容是数据，宿主构建产物不保证包含这些类或变量，行内样式是唯一稳的写法。
- OpenStax 教材改编：起点笔记（`BORROW_FINDINGS_20261214.md`）写的是 CC BY 4.0，本次实查仓库 LICENSE 是 CC BY-NC-SA 4.0；openstax.org 的书页是脚本渲染，没有取到许可文本（未核实）。许可没核清之前不改编。另外本步只改排版，讲义文字已有原创版本。
- 课程 ZIP 导入：种子脚本已跑通，按起点笔记"若种子脚本已跑通就不用动"。

**需要更正的一处**：起点笔记里"OpenStax 的微生物学等教材为 CC BY 4.0"与本次实查不一致（仓库 LICENSE 为 CC BY-NC-SA 4.0，书页许可未核实）。后续若要改编开放教材，先核清具体书目的许可再动。

## README 首屏（需求：一句话定位 + 三张等比例缩略图 + 技术栈）

**先搜后写，范围有限**：这一步没有可装的依赖，要借的是版式写法。看了四种做法：

| 候选 | 许可证 | 能否直接满足 | 结论 |
|---|---|---|---|
| GitHub 原生 Markdown 表格放图片 | 平台功能 | 能放，但图片宽度不能控制，三张图高度不同会参差 | 不够 |
| HTML `<table>` + `<img>`（GitHub README 允许的标签） | 平台功能 | 能：等宽三列、可加链接与图注 | **采用** |
| shields.io 技术栈徽章 | 服务；徽章为外链图片 | 能，但每个徽章都是一次外部请求，文字行同样表达得清楚 | 没选：本仓库其余地方已经零外链 |
| 同批次姊妹项目 OmicsFlow 的首屏写法 | MIT（同作者） | 结构可参考：一句话 + 截图 + 命令 | 参考了版式，没有复制内容 |

**选择**：三张图统一裁成 800×500（16:10，取左上区域后缩放），放在 `docs/images/hero/`；用 HTML 表格排版。
没有新增依赖。缩略图由原截图一次性生成，原图不动。
