# 架构说明

本文说明模块边界、数据流，以及当前真实存在的技术债务。写于 2026-12-13，对应
v4.4.0 公开版基线。

## 1. 总览

纯静态网站：HTML + CSS + 原生 ES 模块。没有后端、没有数据库、没有构建步骤，
也没有运行时依赖需要安装。

第三方库不随仓库分发，而是从 jsDelivr CDN 加载：

| 库 | 版本 | 用在哪里 |
| --- | --- | --- |
| html2canvas | 1.4.1 | 海报导出时截取 DOM |
| jsPDF | 2.5.1 | 海报导出 A4 横版 PDF |
| JSZip | 3.10.1 | 学生提交包打包 |
| SheetJS | 0.18.5 | 教师端解析与生成 Excel |

CDN 不可达时，PDF 导出退回浏览器打印，提交包退回逐文件下载。已决定改为自托管
并加 SRI（版本不变），尚未实施。

## 2. 页面与入口

| 页面 | 入口模块 | 说明 |
| --- | --- | --- |
| `index.html` | `assets/js/main.js` | 学生端（Week2 + Week4） |
| `student-preview.html` | `assets/js/main.js` | 学生端加维护者预览条 |
| `admin.html` | 内联 module → `modules/admin/admin-app.js` | 教师端数据管理工具 |
| `teacher-review.html` | `modules/teacher-review/teacher-review-app.js` | 教师离线汇总工具 |
| `diagnostics.html` | 内联脚本 | 系统诊断，不引用 `assets/js` 下的模块 |
| `maintainer.html` | 无脚本入口 | 维护者入口页 |

`assets/js/main.js` 只做三件事：导入两个数据文件、挂到 `window`、调用
`bootstrapApp()`。学生端的全部逻辑在 `assets/js/modules/app-controller.js`。

## 3. 数据流（学生端）

1. 浏览器加载 `index.html`，ES 模块加载 `main.js`，再加载
   `data/week4-data.js`、`data/week2-data.js` 与 `app-controller.js`。
2. 路由用 URL hash 配合 `history.replaceState`，不使用 `pushState`。
3. **Week2**：`week2-data.js` 提供 9 对引物案例与课堂阈值；学生填写
   Primer-BLAST 关键证据 → 页面给出辅助提示 → 学生自行判定四项与综合结论 →
   结果写入 `localStorage` → 可导出 JSON、PDF 或文本摘要。
4. **Week4**：选择班级、组号与样本 → 任务卡抽签确定本组指标 → 录入并提交本组
   0/1 矩阵 → 选择分析变量做 2×2 列联分析 → 渲染海报 DOM → 导出时用
   html2canvas 截取、jsPDF 输出 A4 横版 PDF 或 PNG。
5. **统计**：总样本量 ≥ 40、所有理论频数 ≥ 5 且所有观察频数 ≥ 5 时用 Pearson
   卡方，否则用 Fisher 精确检验。页面只显示原始 P 值，不做多重检验校正。
6. **本地存储**：文字草稿存 `localStorage`，胶图存 IndexedDB（避免超出
   localStorage 配额）。没有任何数据上传到服务器。

## 4. 现状与债务

以下都是当前真实状态，不是待办的美化描述。

**控制器过大。** `assets/js/modules/app-controller.js` 有 7167 行，承担路由、
Week2、Week4、抽签、矩阵、关联分析、海报、导出、草稿和探索助手等几乎全部学生端
逻辑。它是当前唯一实际运行的学生端控制层。

**19 个模块从未被加载。** `assets/js/` 下共 31 个 JS 模块，从任一页面出发沿
`import` 链可达的只有 12 个；其余 19 个既不被任何页面加载，也不被测试引用：

```
assets/js/core/dom.js            assets/js/modules/week4/week4-association.js
assets/js/core/export.js         assets/js/modules/week4/week4-charts.js
assets/js/core/random.js         assets/js/modules/week4/week4-controller.js
assets/js/core/stats.js          assets/js/modules/week4/week4-data-access.js
assets/js/core/storage.js        assets/js/modules/week4/week4-draft.js
assets/js/modules/router.js      assets/js/modules/week4/week4-gel.js
assets/js/modules/week2/week2-controller.js   assets/js/modules/week4/week4-lottery.js
assets/js/modules/week2/week2-evaluate.js     assets/js/modules/week4/week4-poster.js
assets/js/modules/week2/week2-export.js       assets/js/modules/week4/week4-raw-data.js
assets/js/modules/week2/week2-render.js
```

它们是早期模块化时建立的边界文件，属于死代码。仓库里的文档和变更记录提到过它们，
但没有任何代码引用。

**统计逻辑有两份实现。** 一份在控制器内（实际运行），一份在未加载的
`assets/js/core/stats.js`。交接记录称两者已知差异只有 `median`；这一点本次未核验。
合并前必须有特征测试证明页面显示的数值不变。
`stats.js` 的 `formatPValue` 原本是 `p.toFixed(3)`，会把 0.0496 显示成 0.050，
与图例“* 表示 P < 0.05”对不上；现已与控制器里已修复的版本逐值一致，
特征测试见 `tests/unit/stats-format-pvalue.test.js`。

**第三方库依赖 CDN。** 见第 1 节。

**没有构建与静态检查。** 资源版本号（`?v=4.4.0`）手工维护；没有 ESLint、
Prettier，也没有无障碍检查。

## 5. 第二阶段计划（尚未开始）

顺序与取舍如下，均需作者批准后才动工：

1. **A 架构（排最前）**：拆分 `app-controller.js`、清理 19 个未加载文件、引入
   Vite，产物保持纯静态。无论平台选哪条路线，海报与引物都要先成为独立模块。
2. **B 美化与 i18n**：暂缓，等平台选型确定后再做，因为平台界面会接管大部分视觉。
3. **C 功能**：图表库与统计库（必须与现有参考值逐项一致）、GitHub Pages 演示、
   中英文切换。
4. **D 工程**：ESLint、Prettier、axe，只修高优先级问题。

拆分前先用测试固定行为，拆完必须全绿。

## 6. 平台化计划（尚未实现）

作者计划把这个网站做成一个更完整的教学平台的一部分：教师能发布与批改作业、
学生能学习科普文章与视频并参加测验，海报生成与引物验证只是其中的两个模块。
作者的原则是借用成熟开源方案，不从零自建；平台选型调研仍在进行中。

**当前仓库里只有这两个模块的静态页面**：没有账号与角色、没有课程管理、没有作业
提交与批改、没有测验、没有成绩册。以上都是计划，不是已有功能。

## 7. 已知问题（只记录，不改行为）

**路由有两种写法，可观察行为不一致。**

`assets/js/modules/router.js` 与 `assets/js/modules/landing.js` 都管"当前
是哪个视图"，但写法不同（`landing.js` 里的这部分原来在控制器 `app-controller.js` 里，E8 拆分时搬出）：

| | `router.js` 的 `setRoute()` | `landing.js` 的 `setActiveCoursePage()` |
| --- | --- | --- |
| 写法 | `window.location.hash = …` | `window.history.replaceState(null, "", nextUrl)` |
| 浏览器历史 | **新增一条记录** | 不新增 |
| `hashchange` 事件 | 会触发 | 不触发 |

`landing.js` 在 `initCourseShell()` 里还内联了两处 `window.location.hash.replace("#", "")`，
与 `router.js` 的 `getRouteFromHash()` 是同一段逻辑的两次实现；`router.js` 目前没有被
任何文件 `import`（属于第 4 节列出的未加载模块）。

e2e 用例 `tests/e2e/routing.spec.js` 的“应用内切换视图不新增浏览器历史记录”锁定的是
`landing.js` 这条路径的行为。若将来改用 `router.js` 的写法，同一次切换会多出一条历史记录，
按浏览器的后退键会先退回上一个视图而不是离开页面。

本次只记录，不改行为。
