# 《ET创新实验》教学工具箱 · 维护变更记录

> 本文件给维护者阅读，不会出现在学生页面正文。
>
> **公开版说明**：本记录来自作者的私有仓库，公开版已脱敏——班级名统一写作示例班A–D，真实匿名编码写作 `[已脱敏]`，内部数据文件名写作 `[内部数据文件，已脱敏]`。文中提到的 `docs/demo-data/`、`docs/analysis-reports/`、`outputs/` 以及“真实数据 demo”都指私有仓库里的文件，公开仓库不包含它们；公开仓库里的 Week4 数据是合成示例数据。

---

## 2026-07-30 · v4.4.0 示例班D数据与关联分析规则更新

### 本次变更

1. **新增 5 份示例班D样本**：[已脱敏]–[已脱敏] 作为“示例班D / 示例班D学员”单独存放，与 示例班A、示例班B、示例班C合并分析，总样本数由 46 更新为 51。
2. **问卷与胶图同步**：录入 Q2–Q23 赋分、五个综合指数及六个胶图 0/1 字段；[已脱敏]–[已脱敏] 同属第 1 组，组内序号为 S1–S5。
3. **编码质量处理**：源问卷中的 `[已脱敏]` 按统一编号规则规范化为 `[已脱敏]`；原始 Excel Sheet 保留源值，整合数据和网站使用 `[已脱敏]`。
4. **保留均衡中位数分组**：比较严格中位数、两端 40%、上下三分位和排序平分后，没有发现同时兼顾统计解释、样本利用率与结果数量的更优统一方法。
5. **Fisher 保守规则**：总样本量 ≥ 40、所有理论频数 ≥ 5 且所有观察频数 ≥ 5 时才使用 Pearson；否则使用 Fisher。列联表卡片新增观察频数最小值和四格理论频数展示。
6. **五人组支持**：Week4 组内序号按当前组真实数据动态生成，支持示例班D的 S5。
7. **版本更新**：Week4 数据、页面缓存参数和 workspace schema 同步为 `4.4.0`。
8. **维护者包文档修复**：修正发布脚本压缩阶段误删 `docs/` 的既有问题，确保维护者 ZIP 实际包含统计复核和测试报告。

### 新增文档与数据

- `docs/analysis-reports/GROUPING_METHOD_REVIEW_20260730.md`
- `[内部数据文件，已脱敏]`
- `docs/test-reports/TEST_REPORT_v4.4.0.md`

---

## 2026-06-07 · v4.3.2 维护者学生端预览返回路径优化

### 本次变更

1. **新增 `student-preview.html`**：由 `index.html` 自动生成，仅改动 4 处（顶部注释、`<title>`、注入预览条 `<style>`、注入预览条 `<div>`），所有学生端业务逻辑、数据引用、CSS/JS 路径保持完全一致。
2. **预览条**：页面顶部固定显示 36px 深色条，包含"维护者预览"徽章、说明文字和"← 返回维护者入口"链接；通过 `body { padding-top: 36px !important }` 防止遮挡内容。
3. **`maintainer.html`**：学生端预览入口从 `index.html` 改为 `student-preview.html`；补充说明预览版带有返回入口，正式学生包不受影响。
4. **维护者工具导航条**：`admin.html`、`teacher-review.html`、`diagnostics.html` 中所有"学生端预览"导航链接统一改为 `student-preview.html`。
5. **打包规则**：`student-deploy-package` 新增排除 `student-preview.html`；`maintainer-toolkit-package` 自动包含。
6. **未修改学生端正式 `index.html`**：业务逻辑、课程数据、Week2/Week4 功能均未改动。

### 不影响范围

- 正式学生部署包中的 `index.html` 未做任何修改，学生端访问体验不变
- 维护者工具（数据管理、汇总、诊断）业务逻辑未改动
- `diagnostics.html` JS 中 `fetchText("./index.html")` 仍指向 `index.html`（诊断的是正式文件，不是预览版）

---

## 2026-06-04 · v4.3.1 维护者页面导航优化

### 本次变更

1. **新增 `assets/css/maintainer-nav.css`**：统一维护者工具导航条样式，供 `admin.html`、`teacher-review.html`、`diagnostics.html` 引用。
2. **`admin.html`**：顶部 header 由单链接"返回学生端主页"改为双链接"← 维护者入口 / 学生端预览"；header 下方新增工具导航条。
3. **`teacher-review.html`**：顶部 header 链接更新为"← 维护者入口 / 学生端预览"；header 下方新增工具导航条。
4. **`diagnostics.html`**：页面顶部（container 外）插入全宽工具导航条；footer 由单链接改为"← 返回维护者入口 / 学生端预览"。
5. **`maintainer.html`**：工具卡片区新增一句提示："进入任一工具页面后，可通过页面顶部的 '← 维护者入口' 或导航条随时回到本页。"
6. **打包规则**：`student-deploy-package` 新增排除 `assets/css/maintainer-nav.css`；`maintainer-toolkit-package` 自动包含。
7. **未修改任何业务逻辑**：Week2/Week4 学生端逻辑、统计计算、导出逻辑、课程数据均未改动。

### 不影响范围

- `index.html`（学生端）不包含任何维护者入口
- `assets/js/data/week2-data.js` / `week4-data.js` 未修改
- `assets/js/modules/app-controller.js` 未修改
- 数据管理、诊断、教师汇总业务逻辑未修改

---

## 2026-06-03 · v4.3.0 学生标准提交包与教师离线汇总工具

### 本次变更

1. **Week4 新增“导出课程提交包”**：学生端可本地导出标准提交包；JSZip 可用时生成 zip，加载失败时降级为逐文件下载。
2. **提交包内容**：包含 `workspace.json`、`metadata.json`、`matrix.csv`、`student_summary.txt`、`README_SUBMISSION.txt`。第一版不强制打包 PNG/PDF，避免重复触发现有海报导出流程。
3. **新增 `teacher-review.html`**：教师/助教离线汇总工具，支持上传多个 `workspace.json` 或提交包 zip，生成汇总表、错误/警告列表、CSV 和 `REVIEW_REPORT_*`。
4. **新增教师汇总模块与样式**：`assets/js/modules/teacher-review/teacher-review-app.js` 与 `assets/css/teacher-review.css`。
5. **发布包边界更新**：学生部署包排除 `teacher-review.html` 及其专用 JS/CSS；维护者工具包包含教师汇总工具。
6. **未修改课程数据**：`assets/js/data/week4-data.js` 与 Week2 数据未改动。

### 支持功能

- 学生提交包文件名按班级、组号、匿名编码、时间生成，并清理非法字符。
- 缺少匿名编码、组号、矩阵等关键字段时，导出前提示确认。
- `matrix.csv` 动态读取当前 `gelTargets`，不写死菌种数量。
- 教师端检查缺少 className/groupId/anonymousCode、重复 anonymousCode、同组重复提交、缺少矩阵、缺少结论、schemaVersion 过旧和 dataVersion 不一致。

### 已知限制

- 第一版提交包不自动生成 poster.png / poster.pdf；学生仍可使用现有 PDF/PNG 按钮单独导出海报。
- zip 打包依赖 JSZip CDN；若加载失败会自动逐文件下载。
- 教师端 zip 读取同样依赖 JSZip CDN；加载失败时请上传单独的 `workspace.json`。

### 受影响文件

- `index.html`
- `assets/js/modules/app-controller.js`
- `teacher-review.html`（新增）
- `assets/css/teacher-review.css`（新增）
- `assets/js/modules/teacher-review/teacher-review-app.js`（新增）
- `scripts/build_release_package.py`
- `README_DEPLOY.md`
- `README_CHANGELOG.md`
- `docs/test-reports/TEST_REPORT_v4.3.0.md`（新增）

---

## 2026-06-03 · v4.2.0 教师端本地数据管理工具

### 本次变更

新增 `admin.html` 教师端本地数据管理工具，支持 Excel 上传 → 字段映射 → 数据校验 → 指标计算 → 导出数据文件，全程在浏览器本地运行，不上传服务器。

1. **新增 `admin.html`**：7 步向导式 UI（上传 / Sheet 选择 / 表头行 / 字段映射 / 校验 / 预览 / 导出），页面明确提示不会修改线上数据，生成文件需维护者审核后部署。
2. **新增 `assets/css/admin.css`**：管理工具独立样式，不影响学生端页面。
3. **新增 `assets/js/modules/admin/`**：6 个功能模块：
   - `admin-core.js`：常量、别名映射、通用工具
   - `admin-template.js`：中文友好的标准 Excel 模板生成与下载，包含“使用说明”Sheet
   - `admin-parser.js`：Excel 解析、字段猜测、数据提取
   - `admin-validator.js`：全面数据校验（学生/问卷/指标/胶图）
   - `admin-calculator.js`：7 种公式类型指标计算
   - `admin-exporter.js`：生成兼容 WEEK4_DATA 格式的数据文件、导入报告和兼容性报告
   - `admin-app.js`：主向导控制器
4. **更新发布包脚本**：`scripts/build_release_package.py` 现在生成 `student-deploy-package` 与 `maintainer-toolkit-package` 两类包；学生包默认排除 `admin.html`、`teacher-review.html`、`diagnostics.html` 和 admin 专用资源。
5. **新增跨年度兼容元数据预留**：模板、解析器和导出数据保留 `datasetId`、`datasetVersion`、`courseYear`、`compatibleGroup`、题目/指标/菌种 conceptId 与 mergeStrategy；兼容性报告按变量标记 `direct_merge` / `manual_confirm` / `never_merge`。第一版只做标记和报告，不自动合并跨年度数据。
6. **新增真实数据 demo**：`docs/demo-data/` 下提供由当前 Week4 真实数据回填的 demo Excel、demo JSON 和 demo `data.generated.js`。
7. **新增 demo 生成脚本**：`scripts/generate_admin_demo_data.py` 可从当前 `assets/js/data/week4-data.js` 重新生成 demo 文件。
8. **更新 `README_DEPLOY.md`**：新增双包发布说明、admin.html 访问方式、安全边界和 SheetJS CDN 说明。
9. **未修改学生端**：Week2 / Week4 功能、课程数据、路由逻辑均未改动。

### 支持的配置变化

- 菌种名称和数量变化
- 问卷题目内容和数量变化
- 指标名称、题目组合、公式类型变化
- 胶图值格式变化（0/1、+/-、阳性/阴性、有/无等）
- `target_config` 中每个菌种可配置阳性值和阴性值别名

### 支持的公式类型

`sum` / `mean` / `sum_scaled` / `weighted_sum` / `weighted_sum_scaled` / `reverse_sum_scaled` / `threshold_binary`

### 受影响文件

- `admin.html`（新增）
- `assets/css/admin.css`（新增）
- `assets/js/modules/admin/*.js`（新增，7 个文件）
- `README_DEPLOY.md`（更新）
- `README_CHANGELOG.md`
- `docs/test-reports/TEST_REPORT_v4.2.0.md`（新增）
- `scripts/build_release_package.py`
- `scripts/generate_admin_demo_data.py`（新增）
- `docs/demo-data/admin_demo_from_current_week4_data.xlsx`（新增）
- `docs/demo-data/admin_demo_from_current_week4_data.json`（新增）
- `docs/demo-data/data.generated.demo.js`（新增）

### 回归建议

- 访问 `admin.html`，确认页面正常打开
- 点击"下载标准模板"，确认 Excel 生成正常
- 上传标准模板，确认 Sheet 识别正常
- 首页、Week2、Week4 功能确认无回归

---

## 2026-06-03 · v4.1.0 交付保护与部署验收增强

### 本次变更

1. **页面版权说明**：首页、Week2 与 Week4 footer 版权文字扩展为完整格式，包含"设计、开发与维护：张宇航"及使用限制说明；`index.html` 增加 HTML 头部版权注释。
2. **源码版权注释**：为主要 CSS、`assets/js/core/*.js`、Week2 / Week4 过渡模块补充版权注释。
3. **新增 LICENSE_NOTICE.txt**：根目录新增完整版权说明文件，内容包括版权人、授权范围、受保护内容及本地部署条件。
4. **新增 README_DEPLOY.md**：部署说明文档，含部署方式、所需文件清单、排除文件说明、服务器注意事项、浏览器兼容建议、部署后验收清单及常见问题。
5. **新增部署包生成脚本** `scripts/build_release_package.py`：自动生成干净的部署 zip 包，排除 `.git`、`.claude`、`node_modules`、系统文件等，附 `RELEASE_MANIFEST.txt`。
6. **新增系统诊断页面** `diagnostics.html`：面向维护者的部署验收页，自动检查数据加载、浏览器能力、CDN 依赖，显示版本信息，并列出需人工确认的项目。
7. **更新 .gitignore**：新增 `release/`、`__pycache__/`、`*.pyc`。
8. **版本升级**：`index.html` 静态资源参数、Week4 数据版本、schema version 和模块注释同步升级为 `4.1.0`。
9. **未修改业务功能**：Week2 / Week4 功能逻辑、课程数据内容、路由与统计算法均未改动。

### 受影响文件

- `index.html`（首页 / Week2 / Week4 footer 版权文字 + 头部注释）
- `assets/css/components.css`、`layout.css`、`week2.css`、`week4.css`、`poster.css`、`raw-data-modal.css`
- `assets/js/core/dom.js`、`export.js`、`random.js`、`stats.js`、`storage.js`
- `.gitignore`
- `LICENSE_NOTICE.txt`（新增）
- `README_DEPLOY.md`（新增）
- `diagnostics.html`（新增）
- `scripts/build_release_package.py`（新增）
- `README_CHANGELOG.md`
- `docs/test-reports/TEST_REPORT_v4.1.0.md`（新增）

### 回归建议

- 访问首页、Week2、Week4，确认 footer 版权信息显示正常、不影响布局。
- 访问 `diagnostics.html`，确认自动检查项全部通过。
- 运行 `python3 scripts/build_release_package.py`，确认 zip 包生成正常、不含 `.git` 等敏感文件。

---

## 2026-05-31 · v4.0.0-rc3 版权声明补充

### 本次变更

1. **新增版权文件**：新增 `COPYRIGHT.md`，记录项目名称、版权人、年份、使用范围、保留权利和授权说明。
2. **学生页面轻量版权信息**：在 Week2 与 Week4 页面 footer 中加入“版权所有 © 2026 张宇航。保留所有权利。”，不影响学生端主流程。
3. **主要源码版权注释**：在 `assets/js/main.js`、`assets/js/modules/app-controller.js`、`assets/js/data/week2-data.js`、`assets/js/data/week4-data.js`、`assets/css/base.css` 增加简洁版权注释。
4. **版本升级**：`index.html` 静态资源参数、Week4 数据版本、schema version 和模块注释同步升级为 `4.0.0-rc3`。
5. **测试报告**：新增 `docs/test-reports/TEST_REPORT_v4.0.0-rc3.md`。

### 受影响文件

- `COPYRIGHT.md`
- `index.html`
- `assets/css/base.css`
- `assets/js/main.js`
- `assets/js/data/week2-data.js`
- `assets/js/data/week4-data.js`
- `assets/js/modules/app-controller.js`
- `assets/js/modules/week2/*`
- `assets/js/modules/week4/*`
- `README_CHANGELOG.md`
- `docs/test-reports/TEST_REPORT_v4.0.0-rc3.md`

### 回归建议

- 检查 Week2 / Week4 footer 中版权信息显示简洁、不遮挡主流程。
- 检查 `COPYRIGHT.md` 内容是否符合对外交付口径。
- 回归首页进入 Week2 / Week4 与返回周次选择按钮，确认版本升级未影响路由。

---

## 2026-05-31 · v4.0.0-rc2 重构回归 Bug 修复

### 本次变更

1. **修复 Week2 返回周次选择按钮**：header 装饰伪元素不再拦截鼠标事件，返回按钮提升点击层级；课程壳层改为统一委托处理所有 `[data-route]` 元素，避免模块化后只绑定部分按钮。
2. **检查 Week4 路由按钮**：Week4 返回按钮使用同一套 `[data-route="landing"]` 逻辑，随本次修复一起覆盖；首页进入 Week2 / Week4 按钮也统一补充 `data-route`。
3. **补充重构后路由回归测试**：新增 rc2 测试报告，记录首页、Week2、Week4、hashchange、前进/后退和页面状态同步的测试清单。
4. **完善交付包清理规则**：补充 `.gitignore`，排除 `.DS_Store`、`__MACOSX/`、R 本地文件、`.claude/settings.local.json`、`node_modules/`、`dist/`、`.cache/`、临时文件和备份文件。
5. **版本升级**：`index.html` 静态资源参数、Week4 数据版本、schema version 和模块注释同步升级为 `4.0.0-rc2`。

### 受影响文件

- `index.html`
- `.gitignore`
- `assets/css/components.css`
- `assets/css/layout.css`
- `assets/js/data/week4-data.js`
- `assets/js/modules/app-controller.js`
- `assets/js/modules/week2/*`
- `assets/js/modules/week4/*`
- `README_CHANGELOG.md`
- `docs/test-reports/TEST_REPORT_v4.0.0-rc2.md`

### 回归建议

- 从首页分别进入 Week2 / Week4，再点击“返回周次选择”，确认页面、URL hash、`body[data-active-page]` 和标题同步恢复。
- 在 `#week2`、`#week4` 直接打开页面，检查浏览器前进/后退与 `hashchange` 仍可切换页面。
- Week2 回归 Pair 选择、输入、判定提示、草稿恢复和导出入口。
- Week4 回归班级切换、组号/匿名编码联动、抽卡揭晓、第 4 步单题图、第 5 步关联分析、原始数据弹窗、胶图上传/恢复、0/1 矩阵、海报预览和导出。
- 打包对外交付前确认 zip 不包含 `.git/`、`.DS_Store`、`__MACOSX/`、`.Rhistory`、`.claude/settings.local.json`。

---

## 2026-05-31 · v4.0.0-rc1 前端模块化重构

### 本次变更

1. **静态资源目录化**：新增 `assets/css`、`assets/js/core`、`assets/js/data`、`assets/js/modules` 目录。`index.html` 保持唯一入口，资源版本参数升级为 `4.0.0-rc1`。
2. **数据迁移**：原 `data.js` 拆分为 `assets/js/data/week4-data.js` 与 `assets/js/data/week2-data.js`，导出 `WEEK4_DATA` / `WEEK2_DATA`，同时兼容挂载到 `window.ET_WEEK4_DATA` / `window.ET_WEEK2_DATA`。
3. **JS 模块边界**：新增 `assets/js/main.js` 作为初始化入口；新增 `core/random.js`、`core/stats.js`、`core/dom.js`、`core/storage.js`、`core/export.js`。为降低一次性 ESM 迁移风险，当前稳定运行控制层迁移至 `assets/js/modules/app-controller.js` 并通过 `bootstrapApp()` 启动，Week2/Week4 子模块先建立清晰文件边界，后续可继续从控制层逐步剥离。
4. **CSS 拆分**：原 `style.css` 按原 cascade 顺序拆分为 `base.css`、`week4.css`、`poster.css`、`raw-data-modal.css`、`components.css`、`layout.css`、`week2.css`。保留原视觉风格与选择器，不改学生端主要流程。
5. **版本升级**：Week4 schema version 与数据版本升级为 `4.0.0-rc1`。

### 受影响文件

- `index.html`
- `assets/css/*`
- `assets/js/main.js`
- `assets/js/core/*`
- `assets/js/data/*`
- `assets/js/modules/*`
- `README_CHANGELOG.md`
- `TEST_REPORT_v4.0.0-rc1.md`

### 回归建议

- 使用本地静态服务器访问页面，确认首页、Week2、Week4 均可打开。
- 回归 Week4 示例班A/示例班B/示例班C切换、抽卡揭晓、第 4 步单题分布、第 5 步关联分析、原始数据弹窗、胶图上传、0/1 矩阵、海报预览与导出。
- 检查完整胶图 46 样本下所有综合指数和单题变量仍为高/低组 23/23。
- 检查浏览器控制台是否有资源加载错误或模块加载错误。

---

## 2026-05-31 · v3.24.0 Week4 均衡中位数分组与原始数据概览

### 本次变更

1. **均衡中位数分组**：Week4 第 5 步的综合指数与单题变量统一使用 `balanced_median_seeded_tie_split`。页面仍展示三班合并样本中位数；当样本等于中位数导致人数不均时，使用固定随机种子稳定分配，使 46 个完整胶图样本的高评分组/低评分组保持 23/23。
2. **GIP 中位数解释**：核查 `GIP = Q14 + Q15 + Q16`，`GIP_raw` 与标准化 `GIP` 一致。当前 46 个完整胶图样本中有 25 个 `GIP_raw=0`，因此中位数为 0 属于数据分布结果。学生页面以通用教学语言解释“中位数为 0”的含义，不硬编码为 GIP 专属说明。
3. **原始数据概览弹窗**：第 5 步变量选择旁新增“查看该变量原始数据”按钮。抽卡揭晓前禁用；揭晓后可查看变量说明、分布条形图、高低分组预览和匿名样本明细表，并高亮当前匿名编码样本。16S 显示为内参说明，不纳入关联统计。
4. **版本升级**：`CURRENT_SCHEMA_VERSION`、`data.js meta.version`、`index.html ?v=` 均升级为 `3.24.0`。

### 受影响文件

- `app.js`（均衡分组、GIP 通用解释、原始数据弹窗渲染与事件）
- `index.html`（第 5 步按钮、原始数据弹窗容器、资源版本参数）
- `style.css`（`raw-data-`、`variable-data-`、`balanced-split-` 相关样式）
- `data.js`（`meta.version`）
- `README_CHANGELOG.md`
- `TEST_REPORT_v3.24.0.md`

### 回归建议

- 检查所有综合指数和所有单题变量在三班合并完整胶图样本中均为高评分组 23 人、低评分组 23 人。
- 选择 GIP 时确认中位数为 0 的解释清楚、正式，且不出现开发者语言。
- 抽卡揭晓前确认原始数据按钮不可用；揭晓后确认弹窗可打开、关闭，并随变量选择更新。
- 检查当前匿名编码样本在弹窗明细表中高亮，表格只显示匿名编码。
- 检查 16S 只作为内参展示，不进入第 5 步关联统计检验。
- 回归 Week2 进入、Week4 班级切换、第 5 步关联分析和海报导出。

---

## 2026-05-28 · v3.23.2 Week4 胶图 IndexedDB 持久化与抽卡揭晓 UI 修复

### 本次变更（仅修复，未重构架构）

1. **胶图持久化（IndexedDB）**：上传胶图时，DataURL 同步写入浏览器 IndexedDB（`ET_Week4_GelImages` 库，`gelImages` 对象仓库）。草稿快照记录存储 key（`uploadedGelImageStorageKey`）。恢复工作区时，若 localStorage 快照中无 DataURL（因 QuotaExceededError 降级保存），自动异步从 IndexedDB 读取并还原胶图预览。切换班级时清除 `currentGelStorageKey`。无任何技术细节显示在学生页面。
2. **抽卡揭晓后 UI 立即切换**：`renderLotteryPanel()` 在渲染 `.lottery-draw-stage` 时根据 `lotteryRevealedForCurrentGroup` 状态直接附加 `is-revealed` CSS 类，使揭晓结果面板在主页面刷新/恢复后立即可见，不再停留在"摸牌揭晓"卡面。
3. `CURRENT_SCHEMA_VERSION` 升级为 `"3.23.2"`，`data.js meta.version`、`index.html ?v=` 同步更新。

### 受影响文件

- `app.js`（`renderGelPreview`、`collectDraftSnapshot`、`applyDraft`、班级切换处理器、`renderLotteryPanel`、新增 IndexedDB 辅助函数）
- `data.js`（`meta.version`）
- `index.html`（`?v=` 缓存参数）

### 回归建议

- 上传胶图 → 刷新 → 恢复：胶图应正常显示（即使 localStorage 因大图超出配额）。
- 大图（> 3 MB）触发 QuotaExceededError 后，胶图仍应从本地存储恢复，其他字段不受影响。
- 抽卡确认揭晓后，主页面第 3 步区域应立即显示指标名称，不再显示"本组任务卡尚未公开"。
- 刷新恢复后，抽卡揭晓状态应保持（仍显示指标，不回退为摸牌卡面）。
- Week2 相关功能不受影响。

---

## 2026-05-28 · v3.23.1 Week4 草稿恢复与抽卡揭晓 Bug 修复

### 本次变更（仅修复，未重构架构）

1. **胶图恢复 — 处理 localStorage 配额溢出**：`saveDraft()` 新增双层 try/catch。若胶图 DataURL 过大导致 `localStorage.setItem()` 抛出 `QuotaExceededError`，改为降级保存（移除 DataURL，其余字段不受影响）并在控制台 warning；学生页面不显示错误信息。

2. **0/1 矩阵恢复 — 确保 finalStudentMatrix 在 renderGroupMatrixPanel 之前就位**：`applyDraft()` 将 `finalStudentMatrix`、`finalStudentMatrixGroupId`、`matrixSubmitCount` 的赋值移至 `resetMatrixState()` 之后、`renderGroupMatrixPanel()` 调用之前。`renderGroupMatrixPanel` 内部原有的 `restoredMatrix` 检查逻辑因此能正确拿到已确认矩阵并填充 select，避免恢复后全部空白。

3. **抽卡首次揭晓 — 创建 `revealLotteryForCurrentGroup()` 统一函数**：
   - 原代码 `lotteryCinematicOkBtn` 有两个独立监听器（`initWeek4EventListeners` 中只关闭遮罩、`v320HookLotteryConfirm` 中只更新数据），两者均不调用 `renderLotteryPanel()`，导致主页面仍显示"本组任务卡尚未公开"。
   - 新增 `revealLotteryForCurrentGroup({ closeOverlay, save })` 统一函数，一次性完成：`lotteryRevealedForCurrentGroup = true` → `renderLotteryPanel()` → 刷新图表面板 → `closeLotteryCinematic()` → `scheduleDraftSave()`。
   - 移除 `initWeek4EventListeners` 中的重复监听器，`v320HookLotteryConfirm` 改为调用统一函数。

4. **兼容旧草稿**：无 `finalStudentMatrix`、`uploadedGelImageDataUrl`、`uploadedGelImageName` 字段的旧草稿继续通过原有 `studentMatrixDraft` 分支恢复，不报错。

### 涉及文件

- `app.js`（`CURRENT_SCHEMA_VERSION` → 3.23.1、`saveDraft`、`applyDraft`、`revealLotteryForCurrentGroup`、`v320HookLotteryConfirm`、`initWeek4EventListeners`）
- `data.js`（`meta.version` → 3.23.1）
- `index.html`（`?v=` 缓存参数 → 3.23.1）
- `README_CHANGELOG.md`
- `TEST_REPORT_v3.23.1.md`（新增）

### 回归建议

- Week2 保存/恢复/导出不受影响。
- Week4 示例班A/示例班B/示例班C切换、第4步/第5步三班合并分析不受影响。
- 胶图上传后立即刷新，检查是否能恢复（大图需注意 localStorage 限制，此时只恢复文字信息属正常）。
- 首次点击抽卡确认后，主页面应立即显示已揭晓指标而不是"本组任务卡尚未公开"。
- 再看一次揭晓动画后，主页面不应回到未公开状态。

---

## 2026-05-28 · v3.23.0 Week4 多班级胶图矩阵与恢复流程增强

### 本次变更

1. **版本升级至 v3.23.0**：`data.js` 中 Week4 数据版本、`app.js` schema 版本和 `index.html` 静态资源版本参数同步升级。
2. **示例班A、示例班B胶图 0/1 矩阵接入**：根据 `[内部数据文件，已脱敏]`，为 示例班A和示例班B样本补入 `gel_16S`、`gel_Ss`、`gel_N`、`gel_R`、`gel_Sm`、`gel_Pg`。
3. **胶图矩阵状态更新**：示例班A和示例班B `meta.hasGelMatrix` 改为 `true`，`gelMatrixStatus` 改为 `available`，并记录 `gelMatrixSource`。
4. **组内序号与组内顺序校正**：示例班A和示例班B样本补入 `memberRank`，并按 Excel 中组内序号重排 `groups`。特别校正 示例班B 3组顺序为 `[已脱敏] / [已脱敏] / [已脱敏] / [已脱敏]`，避免 [已脱敏] 与 [已脱敏] 混淆。
5. **第4步使用三班合并问卷数据**：新增 `getAllClassSamples()`、`getCombinedQuestionnaireSamples()`，单题条形图、饼图和海报单题图统一使用 示例班A + 示例班B + 示例班C合并样本。
6. **第5步使用三班合并关联样本**：新增 `hasCompleteGelFields()`、`getCombinedAssociationSamples()`，关联分析使用三班合并且胶图字段完整的样本；班级选择、组号选择、匿名编码选择和本组矩阵仍使用当前班级数据。
7. **统计方法规则统一**：新增 `getAssociationMethod()` 与 `getAssociationMethodNote()`。总样本量 ≥ 40 且所有理论频数 ≥ 5 时使用 Pearson 卡方检验，否则使用 Fisher 精确检验。
8. **Week4 恢复流程增强**：工作区草稿/JSON 现在保存和恢复已上传胶图 DataURL、文件名、抽签状态、海报样式、矩阵草稿、最终矩阵、成员信息、隐藏姓名状态、标题、说明和结论等字段；恢复顺序调整为先恢复班级，再恢复班级相关选项和内容。
9. **海报风格切换减卡顿**：新增统计结果缓存和海报预览防抖，单纯切换海报布局/主题时避免重复进行高成本统计计算。
10. **Week2 未做功能改动**：保留此前学生自主判定、9 对统一导出和草稿恢复逻辑。

### 涉及文件

- `data.js`
- `app.js`
- `index.html`
- `README_CHANGELOG.md`
- `TEST_REPORT_v3.23.0.md`

### 回滚注意事项

1. 回滚 `data.js` 时需同时恢复 示例班A/示例班B `hasGelMatrix`、`gelMatrixStatus` 和样本胶图字段，否则第5步会继续认为三班胶图数据可用。
2. 回滚 `app.js` 时需同步回滚 `CURRENT_SCHEMA_VERSION` 和合并样本访问函数，避免页面文案与统计口径不一致。
3. 若只回滚数据、不回滚代码，第4步和第5步会仍尝试读取三班合并数据；请确保每个班级样本结构完整。
4. 旧版工作区 JSON 仍会尽量兼容导入；新版工作区包含胶图 DataURL，文件可能明显增大。

## 2026-05-19 · Week2 学生自主判定与打印汇总调整

1. Week2 ΔTm 阈值回调为 ≤5°C，其他理化参数阈值保持不变。
2. Week2 第 4 步改为系统辅助提示，不再由系统写入最终综合判定或最终结论。
3. Week2 第 5 步新增学生自主判定与一句话依据，并将其纳入 Pair 保存、9 对进度、JSON、复制摘要和打印汇总。
4. Week2 打印汇总改为数据记录表，顶部学生信息使用独立布局，避免步骤编号或装饰元素遮挡匿名编码。
5. 新增 Organism 候选项选择提示和多个结果时的记录选择提示。
6. Week4 未做功能改动。

## 2026-05-16 · Week2 Primer-BLAST v2.6 对齐

### 本次变更

1. **9 对引物数据同步至 v2.6**：Pair G 更名为"长片段产物示例"，Pair H 移除 PCR Template（D90213 → 不填），Pair C/I 观察重点明确为 gtfB 区域，Pair A/B/D/E/F 不再显示观察重点（focus 字段置空）。
2. **落位逻辑简化为二选一**：`locationOptions` 精简为 `inTarget`（在目标区域，合格）和 `offTarget`（不在目标区域，不合格），删除旧选项（位于目标区域附近、跨越不同基因、页面未显示明确基因名、未命中无法判断落位等）。
3. **有模板 Pair 仅限 Pair C、Pair I**：Pair H 移除模板后不再考察落位，行为与无模板 Pair 一致。
4. **命中判为否时落位自动置空**：`updateWeek2HitDependentControls` 改为 `locationSelect.value = ""` 而非原来的 `"miss"`（该选项已不存在）。
5. **靶点逻辑文案更新**：合格原因改为"产物落位在目标区域，靶点逻辑合格。"；不合格原因改为"产物落位不在目标区域，靶点逻辑不合格。"
6. **全报表同步**：`renderWeek2FullReport` 中无模板 Pair 的落位列显示"不考察"而非原始空值。
7. **步骤标题徽章**：5 个 Week2 步骤 `section` 标签加入 `data-step="1–5"` 属性，`h2` 内增加 `<span class="step-badge">N</span>`，利用已有 CSS 变量实现彩色圆角数字徽章，消除原有 `::before` 与文字的视觉重叠。
8. **简并碱基使用说明**：在 IUPAC 简并碱基速查卡片内部追加学生用提示段落（`.iupac-ncbi-note`），说明 NCBI Primer-BLAST 中可将简并碱基临时替换为所代表碱基之一，并强调原始引物不被覆盖。
9. **`renderWeek2PairDetail` 条件渲染**：`focus` 字段为空时不渲染"观察重点"行。
10. **schema 版本升级至 `2.6.0`**。
11. **Week4 和其他功能未变动**。

### 涉及文件

- `data.js`（`locationOptions`、9 对引物数据、pairs schema）
- `app.js`（`WEEK2_SCHEMA_VERSION`、`evaluateWeek2PairInput`、`updateWeek2HitDependentControls`、`renderWeek2PairDetail`、`renderWeek2FullReport`）
- `index.html`（step card `data-step` 属性、`step-badge` span、IUPAC note）
- `style.css`（`.iupac-ncbi-note` 样式）
- `README_CHANGELOG.md`

### 回归建议

- **Pair C、Pair I**：落位下拉框只有"在目标区域 / 不在目标区域"两项；选"在目标区域"靶点逻辑合格，选"不在目标区域"不合格。
- **Pair A、B、D、E、F、G、H**：不显示落位框，显示"本案例不要求判断产物落位"；靶点逻辑显示"不考察"；不填落位也能保存。
- **Pair H**：PCR Template 显示"不填"，不考察落位，仅保留理化参数观察重点。
- **Pair G**：名称为"长片段产物示例"；观察重点为"重点观察匹配到的产物长度，判断是否超过 1500 bp。"
- **步骤标题**：每个步骤左侧显示彩色圆角数字徽章，与标题文字不重叠。
- **简并碱基说明**：展开 IUPAC 卡片后可见简短注意事项。
- **Week4 回归**：示例班A/示例班B/示例班C切换正常，无报错。

---

## 2026-05-16 · Week2 Primer-BLAST v2.4 对齐

### 本次变更

1. **靶点逻辑改为模板条件判定**：只有 Pair 具备 PCR Template（C、H、I）时才显示产物落位选择框并纳入判定；无模板的 Pair（A、B、D、E、F、G）隐藏落位框、显示"本案例不要求判断产物落位"，靶点逻辑一栏标记为"不考察"（灰色 N/A）。
2. **"页面未显示明确基因名"由合格改为不合格**：`locationOptions` 中 `unknownName` 的 `pass` 由 `true` 改为 `false`，与所有有模板 Pair 均要求明确靶区的 v2.4 规则一致；`requiresClearTargetLocation` 字段不再用于判定逻辑。
3. **`isWeek2PairInputComplete` 增加 `pair` 参数**：无模板 Pair 不要求填写落位即可视为完整；有模板 Pair 仍须选择落位后才能保存。
4. **综合判定修正为只统计 `pass === false` 项**：N/A（`pass === null`）不计入不合格，不影响综合结果。
5. **自动结论文本随模板有无调整**：有模板时写"产物长度、落位和理化参数"，无模板时写"产物长度和理化参数"。
6. **结果卡片、复制摘要、JSON 导出、打印汇总**全部同步：落位和靶点逻辑对无模板 Pair 显示"不考察"。
7. **schema 升级为 `2.4.0`**。
8. 移除旧的 `requiresClearTargetLocation` 条件分支（`unknownName` 按课堂 pass 值直接判定）。

### 涉及文件

- `data.js`（`unknownName` pass 值、保留 `requiresClearTargetLocation` 字段供数据记录但不再用于判定）
- `app.js`（`evaluateWeek2PairInput`、`isWeek2PairInputComplete`、`updateWeek2HitDependentControls`、`renderWeek2JudgePanel`、`renderWeek2ResultCard`、`buildWeek2PairExport`、`buildWeek2SummaryText`、所有 `isWeek2PairInputComplete` 调用点）
- `index.html`（产物落位 label 外包 `#week2LocationRow`，增加 `#week2LocationNA` span）
- `style.css`（新增 `.judge-item.na` 和 `.na-text` 样式）
- `README_CHANGELOG.md`

### 未改动范围

- Week4 数据结构、班级切换、胶图矩阵、海报导出逻辑本轮不调整。
- 9 对 Pair 的具体数据（template 字段、expectedProductLength 等）保持不变。
- "为什么文献引物也可能被判不合格？"折叠说明（已在 v2.3 中加入，本轮保留）。

### 回归建议

- **有模板 Pair（C、H、I）**：切换到 Pair C，确认落位选择框可见且必须选择才能保存；选"页面未显示明确基因名"应判不合格；选"位于目标基因/目标区域内"应判合格。
- **无模板 Pair（A、B、D、E、F、G）**：切换到 Pair A，确认落位框隐藏、出现"本案例不要求判断产物落位"文字；靶点逻辑显示为灰色"不考察"；不选落位也能保存。
- **综合判定**：无模板 Pair 只要靶向性、产物长度、理化参数全合格，综合应为"适合"。
- **9 对导出**：JSON 中无模板 Pair 的 `targetLogic` 字段应为 `"不考察"`。
- **Week4 回归**：进入 Week4 检查 示例班A / 示例班B / 示例班C 切换和缺胶图提示是否仍正常。

---

## 2026-05-16 · Week2 Primer-BLAST v2.3 对齐

### 本次变更

1. Week2 判定标准同步为中等严格版：产物长度差异阈值改为 10%；无预期长度时使用 1500 bp 上限；理化参数阈值改为长度 18–30 nt、GC% 35%–65%，并统一记录 Self complementarity 与 Self 3′ complementarity 阈值。
2. Week2 Pair 数据新增 `requiresClearTargetLocation`，用于区分“页面未显示明确基因名”在不同案例中的靶点逻辑判定。
3. 自动结论改为列出具体不合格原因，并同步影响结果卡片、复制摘要、完整 JSON 和打印汇总。
4. 学生界面新增“为什么文献引物也可能被判不合格？”折叠说明，保持教学口吻，不展示维护说明。
5. Week2 schema 升级为 `2.3.0`，导入旧 JSON 或草稿时会按当前规则重新判定。

### 涉及文件

- `data.js`
- `app.js`
- `index.html`
- `README_CHANGELOG.md`

### 未改动范围

- Week4 数据结构、班级切换、胶图矩阵、海报导出逻辑本轮不调整。
- Week2 匿名编码 / 组号 / 组内序号和 9 对统一导出逻辑保持不变。

### 回归建议

- 重新测试 Pair C：517 bp 预期下，560 bp 应合格，620 bp 应不合格。
- 重新测试 Pair G/H/I：无预期长度时 800 bp 应合格，1800 bp 应不合格。
- 重新测试理化参数边界：长度 18、GC 35、Tm 差 5.0、Self 8、Self 3′ 3 应合格；越界即不合格。
- 进入 Week4 检查 示例班A / 示例班B / 示例班C 切换和缺胶图提示是否仍正常。

---

## 2026-05-17 · Week2 理化参数阈值微调

### 本次变更

1. 仅更新 Week2 理化参数阈值：长度上限从 30 nt 调整为 25 nt，GC% 范围从 35%–65% 调整为 40%–60%。
2. Tm 差、Self complementarity、Self 3′ complementarity、产物长度、靶向性、靶点逻辑和 9 对统一导出逻辑均未改动。
3. 学生页面中的“怎么看理化参数？”和“课堂统一阈值”同步显示新标准。

### 回归建议

- 长度 17/26 nt 应不合格，18/25 nt 应合格。
- GC 39.9%/60.1% 应不合格，40%/60% 应合格。
- Tm 差 5.0°C 合格，5.1°C 不合格；Self 8 合格，8.1 不合格；Self 3′ 3 合格，4 不合格。

---

## 2026-05-17 · Week2 ΔTm 阈值微调

### 本次变更

1. 仅更新 Week2 正反引物 Tm 差阈值：从 `≤5°C` 调整为 `≤6°C`。
2. 引物长度、GC%、Self complementarity、Self 3′ complementarity、产物长度、靶向性、靶点逻辑、Pair A–I 数据和统一导出逻辑均未改动。

### 回归建议

- Tm 差 5.9°C 和 6.0°C 应合格，6.1°C 应不合格。
- 确认学生页面不再出现旧版 ΔTm 阈值文案。
