# 架构说明

本文说明模块边界、数据流，以及当前真实存在的技术债务。写于 2026-12-13，对应
v4.4.0 公开版基线。

## 1. 总览

纯静态网站：HTML + CSS + 原生 ES 模块。没有后端、没有数据库、没有构建步骤，
也没有运行时依赖需要安装。

第三方库随仓库分发：自托管在 `assets/vendor/`（带原许可证文本），页面引用带 SRI（`integrity`），
打开页面时不发任何站外请求。

| 库 | 版本 | 用在哪里 |
| --- | --- | --- |
| html2canvas | 1.4.1 | 海报导出时截取 DOM |
| jsPDF | 2.5.1 | 海报导出 A4 横版 PDF |
| JSZip | 3.10.1 | 学生提交包打包 |
| SheetJS | 0.18.5 | 教师端解析与生成 Excel |

版本按已定决定不变。库文件加载不了时，PDF 导出退回浏览器打印，提交包退回逐文件下载。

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

**控制器过大。** `assets/js/modules/app-controller.js` 拆分前有 7167 行，现在 6512 行，仍承担
Week2、Week4、抽签、矩阵、关联分析、海报、导出、草稿和探索助手等几乎全部学生端逻辑；
路由与首页入口已拆到 `assets/js/modules/landing.js`。它是当前唯一实际运行的学生端控制层。

**未加载的模块已清理。** 拆分前 `assets/js/` 下共 31 个 JS 模块，从任一页面出发沿 `import`
链可达的只有 12 个，其余 19 个既不被任何页面加载、也不被测试引用，都是早期模块化时建立的
边界文件。其中 5 个在本次拆分里接上了真实实现并被控制器 import：`core/random.js`、
`core/stats.js`、`core/storage.js`、`modules/week4/week4-data-access.js`、
`modules/week2/week2-evaluate.js`；另外 14 个（共 125 行）在逐个 `git grep` 确认零代码引用后
删除：

```
assets/js/core/dom.js                          assets/js/modules/week4/week4-association.js
assets/js/core/export.js                       assets/js/modules/week4/week4-charts.js
assets/js/modules/router.js                    assets/js/modules/week4/week4-controller.js
assets/js/modules/week2/week2-controller.js    assets/js/modules/week4/week4-draft.js
assets/js/modules/week2/week2-export.js        assets/js/modules/week4/week4-gel.js
assets/js/modules/week2/week2-render.js        assets/js/modules/week4/week4-lottery.js
                                               assets/js/modules/week4/week4-poster.js
                                               assets/js/modules/week4/week4-raw-data.js
```

`README_CHANGELOG.md` 与 `docs/test-reports/` 里仍提到这些文件，那是当时的记录，不代表文件还在。

**统计逻辑已合并为一份。** 拆分前控制器内有一份（实际运行）、未加载的
`assets/js/core/stats.js` 里有一份；现在只有 `core/stats.js` 一份，控制器改为 import。
交接记录称两份的已知差异只有 `median`（core 版多一个空数组保护，对空数组同样返回 NaN），
其余逐字相同。特征测试见 `tests/unit/format-pvalue.test.js` 与 `tests/unit/stats-2x2.test.js`。

**第三方库已自托管。** 四个库放在 `assets/vendor/`，带原许可证文本与 SRI；见第 1 节。

**有了构建，没有静态检查。** `npm run build`（Vite 8.4.2）把六个页面打成一个纯静态的
`dist/`，资源引用是相对路径，可以放在任意子目录；`dist/` 不入库。资源版本号
（`?v=4.4.0`）仍是手工维护，产物里由 Vite 的内容哈希取代；没有 ESLint、Prettier，
也没有无障碍检查。构建产物里没有源码文件，所以 `diagnostics.html` 在 `dist/` 上改读
构建时写出的 `build-info.json`（版本号、构建时间、控制器模块状态）；源码目录下仍读控制器源码。

## 5. 第二阶段计划（尚未开始）

顺序与取舍如下，均需作者批准后才动工：

1. **A 架构（排最前）**：拆分 `app-controller.js`（已拆出 6 个模块，7167 → 6512 行）、清理
   未加载文件（已删 14 个）、引入 Vite（已做，见第 4 节），产物保持纯静态。无论平台选哪条路线，
   海报与引物都要先成为独立模块。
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

**路由只剩一种写法。** 拆分前 `assets/js/modules/router.js`（从未被任何文件 `import`）与控制器
各有一套“当前是哪个视图”的写法，对浏览器历史和 `hashchange` 的处理不一致；`router.js` 已在
清理未加载文件时删除，现在只有 `assets/js/modules/landing.js` 这一套：

- 切换视图用 `window.history.replaceState(null, "", nextUrl)`，不新增浏览器历史记录；
- `hashchange` 由 `initCourseShell()` 监听，地址栏变化会切到对应视图。

e2e 用例 `tests/e2e/routing.spec.js` 的“应用内切换视图不新增浏览器历史记录”锁定的是这套行为。

`initCourseShell()` 里还有两处 `window.location.hash.replace("#", "")` 的内联写法（`hashchange`
监听与首屏路由各一处），是同一段逻辑的两次实现，将来可以合并成一个函数。本次只记录，不改行为。
