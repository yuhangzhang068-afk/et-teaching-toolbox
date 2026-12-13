# 海报导出失败：`color()` 颜色函数

- 失败测试入库：`994aa73`
- 修复：`ab60239`
- 状态：现象与根因**已复现**（2026-12-13 在本地实际运行）

## 现象

Week4 第 7 步生成海报后：

- 点“导出 PDF”：没有下载文件，页面改为打开浏览器打印兜底窗口。
- 点“导出 PNG”：状态栏提示导出失败，没有文件下载。

12 种海报排版都能复现，与选用的变量、班级、组号无关。

## 发现方式

公开版加固期间由自动化测试发现。提交 `994aa73` 先把两个失败的端到端测试入库
（“导出 PDF 应下载到 PDF 文件”“导出 PNG 应下载到 PNG 文件”），保持失败状态，
作为“失败测试 → 定位 → 修复 → 通过”证据链的第一步；修复在下一个提交 `ab60239`。

## 根因

海报的 DOM 渲染在第 7 步卡片内部（`#posterCanvas` 在 `.card[data-step="7"]` 里）。
页面有一条装饰规则给每个步骤卡片的标题竖条加光晕：

```css
/* 修复前，assets/css/components.css */
.card[data-step] h2::before {
  background: var(--step-color) !important;
  box-shadow: 0 0 0 5px color-mix(in srgb, var(--step-color) 18%, transparent) !important;
}
```

这条规则的选择器是 `.card[data-step] h2`，海报标题 `h2.poster-title` 也在其中，
所以光晕同时作用到了海报上。浏览器把 `color-mix()` 计算成 `color(srgb … / 0.18)`，
而导出海报用的 html2canvas 1.4.1 只认 `rgb` / `rgba` / `hsl` 和颜色名，不认识
`color()`，于是整张海报截图抛错：PDF 走打印兜底，PNG 直接失败。

## 证据

修复前（`994aa73` 的代码树）里，这条规则在 `assets/css/components.css` 第 3194 行。

在同一个页面里读海报标题伪元素的计算样式：

| 代码 | `h2.poster-title::before` 的 `box-shadow` |
| --- | --- |
| 修复前（`994aa73`） | `color(srgb 0.145098 0.388235 0.921569 / 0.18) 0px 0px 0px 5px` |
| 当前代码 | `rgba(37, 99, 235, 0.18) 0px 0px 0px 5px` |

状态栏文本（修复前，PNG）：

```
PNG 导出失败：Attempting to parse an unsupported color function "color"
```

## 复现记录

2026-12-13 在本地实际运行，用 Playwright 走完“抽签 → 填矩阵 → 生成海报”，
然后点导出按钮并等 30 秒。三种情况：

| 情况 | 海报子树里的不支持写法 | PNG 导出 | PDF 导出 |
| --- | --- | --- | --- |
| 当前代码 | 无 | 下载成功，702210 字节，文件头 `89 50 4e 47` | 未在本次复现 |
| 当前代码 + 注入修复前的 `color-mix` 规则 | `h2.poster-title::before {box-shadow: color(srgb … / 0.18) …}` | 30 秒内没有下载，状态栏报不支持 `color` | 未在本次复现 |
| 修复前代码树（`994aa73`） | 同上 | 30 秒内没有下载，状态栏报不支持 `color` | 30 秒内没有下载，改为打开打印兜底窗口 |

三种情况都没有未捕获的脚本错误——失败被导出逻辑接住了，所以页面上只看得到状态栏提示。

复现方法（脚本是一次性的，没有入库）：把 `994aa73` 的代码树导出到 `.cache/` 下
（`git archive 994aa73 | tar -x -C .cache/wt-994aa73`），用静态服务器分别起当前代码和
这棵旧树，调用 `tests/e2e/helpers.js` 的 `generatePoster(page)`，然后
读计算样式、点 `#exportPngButton` / `#exportPdfButton`、读 `#exportStatus`。

## 修复

`ab60239` 没有改海报，也没有改导出逻辑，只改了装饰规则的颜色来源：为 7 个步骤色各定义
一个等价的 rgba 光晕变量，规则改用变量。

```css
/* 修复后 */
:root {
  --step-1-glow: rgba(99, 102, 241, 0.18);
  /* … --step-2-glow 到 --step-7-glow 同理 */
}
.card[data-step] { --step-color-glow: var(--step-1-glow); }
.card[data-step] h2::before {
  box-shadow: 0 0 0 5px var(--step-color-glow) !important;
}
```

## 回归测试

- `tests/e2e/week4-flow.spec.js`：“导出 PDF 应下载到 PDF 文件”“导出 PNG 应下载到 PNG 文件”
  （`994aa73` 入库时失败，`ab60239` 之后通过）。
- “海报在 12 种排版下都不含导出库不认识的颜色写法”：逐个排版扫描 `#posterCanvas` 子树
  （含 `::before` / `::after`）的全部计算样式，匹配
  `color(` / `oklch(` / `oklab(` / `lab(` / `lch(` / `color-mix(`。撤回修复时它会报出
  `h2.poster-title::before`。
- “导出库加载不了时，PDF 导出退回浏览器打印窗口并说明原因”：屏蔽 jsDelivr 后走打印兜底。

## 未验证

- 提交 `ab60239` 的说明里写“套用新旧规则截图，整页 PNG 的字节完全相同”“12 个步骤标题的
  计算样式差值不超过 1.3e-4”。本次只核对了海报标题一个伪元素的计算样式，没有做整页
  逐字节对比，这两条**未验证**。
- 修复前 PDF 打开的打印兜底窗口里的内容没有逐项检查，只确认了“没有下载、打开了新窗口、
  状态栏提示走打印兜底”。
