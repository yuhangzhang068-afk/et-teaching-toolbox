# 项目历史摘要（来自原始私有仓库的提交记录）

> 本文件由作者的原始本地仓库导出，仅含提交哈希、日期、标题与正文，不含任何数据文件。原始仓库历史不公开（早期历史含教学数据文件），公开仓库从脱敏基线重新开始。案例材料里的哈希均指本表中的提交。
> 提交说明里的 `Co-Authored-By: Claude` 行如实保留，表示该提交由 AI 编程智能体协助完成。

### f9f284f · 2026-05-28 · init: v3.23.0 baseline



### 1bb91df · 2026-05-28 · fix: restore Week4 gel matrix drafts and lottery reveal state v3.23.1

- saveDraft(): add inner try/catch for localStorage QuotaExceededError;
  on failure retry without gel DataURL so text fields are not lost.
- applyDraft(): pre-set finalStudentMatrix/finalStudentMatrixGroupId/
  matrixSubmitCount before first renderGroupMatrixPanel() call so the
  matrix panel correctly restores confirmed state in its own logic.
- revealLotteryForCurrentGroup(): new unified function called by
  lotteryCinematicOkBtn; calls renderLotteryPanel() to switch main
  panel from "未公开" to "已公开" immediately on first confirm.
  Remove duplicate lotteryCinematicOkBtn listener that only closed
  the overlay without updating the panel.
- Bump CURRENT_SCHEMA_VERSION / meta.version / ?v= to 3.23.1.

Co-Authored-By: Claude Sonnet 4.6 <noreply@anthropic.com>


### 56db38b · 2026-05-28 · chore: add node syntax-check commands to Claude allowlist

Co-Authored-By: Claude Sonnet 4.6 <noreply@anthropic.com>


### 06fcd7f · 2026-05-28 · fix: Week4 胶图 IndexedDB 恢复 + 抽卡揭晓 UI 修复 v3.23.2

- renderGelPreview: 上传时将 DataURL 写入 IndexedDB（ET_Week4_GelImages），
  设置 currentGelStorageKey，大图超出 localStorage 配额仍可恢复
- collectDraftSnapshot: 新增 uploadedGelImageStorageKey / hasStoredGelImage 字段
- applyDraft: 从 key 异步读取 IndexedDB 补全胶图预览；班级切换时清空 key
- renderLotteryPanel: lottery-draw-stage 根据 lotteryRevealedForCurrentGroup
  条件附加 is-revealed，草稿恢复后主面板立即显示揭晓结果
- CURRENT_SCHEMA_VERSION / data.js / index.html 升级至 3.23.2

Co-Authored-By: Claude Sonnet 4.6 <noreply@anthropic.com>


### 80e90d1 · 2026-05-28 · chore: add node binary discovery commands to Claude allowlist

Co-Authored-By: Claude Sonnet 4.6 <noreply@anthropic.com>


### 7430857 · 2026-05-31 · chore: ignore macOS system files



### 905e408 · 2026-05-31 · feat: Week4 均衡中位数分组 + 原始数据查看模态框 v3.24.0

- splitSamplesByVariable: 改用"均衡中位数 + 固定随机种子"分组算法，
  高低组人数严格均衡（floor/ceil），中位数并列样本按 seededShuffle 稳定分配，
  替换旧"中位数整体入组法"
- 新增 getSampleStableKey() 辅助函数，确保相同数据集跨调用排序一致
- 新增原始数据模态框（rawDataModal）：renderRawDataModal / renderRawDataVariableCard /
  renderRawDataDistribution / renderRawDataSplitPreview / renderRawDataSampleTable，
  展示变量分布、分组结果及样本明细
- index.html 新增 rawDataModal 及 viewRawDataBtn DOM 节点
- style.css 新增模态框、分组卡片、balanced-split-pill 等样式
- CURRENT_SCHEMA_VERSION / data.js / index.html ?v= 升级至 3.24.0

Co-Authored-By: Claude Sonnet 4.6 <noreply@anthropic.com>


### 1be66ed · 2026-05-31 · fix: Esc 键优先关闭原始数据弹窗

rawDataModal 打开时按 Esc，优先关闭弹窗并 return，
避免穿透到 closeLotteryCinematic 导致弹窗无法用 Esc 关闭。

Co-Authored-By: Claude Sonnet 4.6 <noreply@anthropic.com>


### 73a985f · 2026-05-31 · refactor: 前端模块化重构 v4.0.0-rc1

将单文件架构（app.js / data.js / style.css）拆分为 assets/ 目录下的多模块结构：
- assets/css/：base / layout / components / week2 / week4 / poster / raw-data-modal
- assets/js/core/：dom / export / random / stats / storage
- assets/js/data/：week2-data / week4-data
- assets/js/modules/：router、app-controller、week2/* 、week4/*
- index.html 更新资源引用路径，版本参数升至 4.0.0-rc1

Co-Authored-By: Claude Sonnet 4.6 <noreply@anthropic.com>


### 1e8f6bc · 2026-05-31 · chore: stop tracking .DS_Store

.DS_Store 已在 .gitignore 中，取消 git 追踪避免今后产生无意义的 diff。

Co-Authored-By: Claude Sonnet 4.6 <noreply@anthropic.com>


### 25d0351 · 2026-05-31 · docs: archive test reports



### de26a1e · 2026-05-31 · chore: update hardcoded paths in settings.local.json after project rename

Updated two stale allow-list entries that still referenced the old
directory name ET_Week4_Poster_Website_20260429_v3.20.0 → ET_Teaching_Toolbox.

Co-Authored-By: Claude Sonnet 4.6 <noreply@anthropic.com>


### 505cfc3 · 2026-05-31 · chore: expand Claude allowlist with git inspection commands

Co-Authored-By: Claude Sonnet 4.6 <noreply@anthropic.com>


### 65f4cfc · 2026-05-31 · fix: 修复模块化重构后路由回归 Bug，升级至 v4.0.0-rc2

- 返回按钮被 header 伪元素遮挡：为 ::before/::after 加 pointer-events: none，
  返回按钮设 position: relative; z-index: 2
- 路由绑定改为 document 事件委托（closest [data-route]），
  解决模块化后只有部分按钮生效的问题；首页进入按钮补充 data-route 属性
- 提取 handleRouteChange() 复用路由判断逻辑
- 全文版本号 rc1 → rc2（CSS 查询参数、schema version、data version、模块注释）
- .gitignore 补充 __MACOSX/、R 文件、.claude/settings.local.json、
  node_modules/、dist/、.cache/、*.tmp、.bak
- 新增 docs/test-reports/TEST_REPORT_v4.0.0-rc2.md 路由回归测试报告
- README_CHANGELOG.md 同步更新

Co-Authored-By: Claude Sonnet 4.6 <noreply@anthropic.com>


### 72d4e0d · 2026-05-31 · docs: 修正测试报告中 JS 语法检查命令

将错误的 `node --check {}` 改为正确的 ES Module 检查方式
`node --input-type=module --check < "$file"`，
同步修正结果描述，移除不存在的 app.js 检查行。

Co-Authored-By: Claude Sonnet 4.6 <noreply@anthropic.com>


### 09a885c · 2026-05-31 · docs: add copyright notice



### d472af5 · 2026-06-03 · chore: add delivery protection and deployment diagnostics (v4.1.0)

- index.html: 头部版权注释 + 首页/Week2/Week4 三处 footer 完整版权文字
- CSS 六个文件、core JS 五个文件、Week2/Week4 所有模块文件补充版权注释
- layout.css 头部注释块修复（补齐 /* 开头）；新增 .landing-footer 间距样式
- 版本号全文统一升级：rc3 → 4.1.0（CSS/JS 查询参数、schema version、
  data version、facade 模块注释）
- 新增 LICENSE_NOTICE.txt（完整版权声明）
- 新增 README_DEPLOY.md（部署说明文档，含于交付包）
- 新增 diagnostics.html（系统诊断/部署验收页，真实 fetch 检查入口和版本）
- 新增 scripts/build_release_package.py（部署包生成脚本）
- .gitignore 新增 release/、__pycache__/、*.pyc
- 更新 README_CHANGELOG.md 和 docs/test-reports/TEST_REPORT_v4.1.0.md
- 未修改任何业务功能和课程数据

Co-Authored-By: Claude Sonnet 4.6 <noreply@anthropic.com>


### 4e79188 · 2026-06-03 · feat: add local admin data import and validation tool (v4.2.0)

New admin.html: 7-step wizard for Excel → data file generation
- Upload Excel, select sheets, confirm header rows, map fields,
  validate, preview, export
- All processing is local browser-only; no server upload, no eval,
  no macros executed

New assets/js/modules/admin/ (7 ESM modules):
- admin-core.js    field aliases, gel value maps, utilities
- admin-template.js teacher-friendly Chinese-header Excel template
  + "使用说明" sheet + cross-year fields (datasetId, compatibleGroup…)
- admin-parser.js  Chinese header → canonical field mapping, sheet
  parsing, gel value per-species config support
- admin-validator.js full validation (student list / questionnaire /
  index config / gel matrix); cross-year metadata missing = warning
  only, not blocking error
- admin-calculator.js 7 formula types (sum/mean/sum_scaled/
  weighted_sum/weighted_sum_scaled/reverse_sum_scaled/threshold_binary)
- admin-exporter.js data.generated.js + .json + IMPORT_REPORT +
  COMPATIBILITY_REPORT (field-level direct_merge/manual_confirm/
  never_merge)
- admin-app.js     wizard controller

New assets/css/admin.css: standalone admin styles

Updated scripts/build_release_package.py: generates two packages —
  student-deploy-package (no admin/diagnostics) and
  maintainer-toolkit-package (full toolset)

New scripts/generate_admin_demo_data.py: generates demo Excel and JS
  from current week4-data.js (46 real samples, 3 classes)

New docs/demo-data/: admin_demo_from_current_week4_data.{xlsx,json}
  and data.generated.demo.js for local testing

Student-side pages (index.html, Week2, Week4, app-controller.js,
week4-data.js) not modified.

Co-Authored-By: Claude Sonnet 4.6 <noreply@anthropic.com>


### 36f287e · 2026-06-03 · feat: add student submission package and teacher review tool (v4.3.0)

- Week4: new "导出课程提交包" button exports workspace.json, metadata.json,
  matrix.csv, student_summary.txt and README_SUBMISSION.txt; packed as zip
  via JSZip CDN, with graceful per-file fallback when JSZip fails to load
- matrix.csv columns are derived dynamically from gelTargets, not hardcoded
- Missing-field warning uses the project's existing showConfirmModal instead
  of native window.confirm()
- New teacher-review.html (+ teacher-review-app.js / teacher-review.css):
  offline batch-review tool that accepts multiple workspace.json files or
  submission zips, renders a summary table, and exports CSV / REVIEW_REPORT
- Teacher tool validates: missing className/groupId/anonymousCode/matrix/
  conclusion, duplicate anonymousCode, same-group repeat submissions,
  stale schemaVersion, inconsistent dataVersion across submissions
- Student deploy package excludes teacher-review.html and its assets;
  maintainer toolkit package includes it
- Updated README_CHANGELOG.md, README_DEPLOY.md, TEST_REPORT_v4.3.0.md

Co-Authored-By: Claude Sonnet 4.6 <noreply@anthropic.com>


### c13897c · 2026-06-04 · feat: add maintainer.html entry portal and update packaging rules

- New maintainer.html: a dedicated landing page for teachers / TAs with
  cards for the three maintainer tools (admin, teacher-review, diagnostics)
  and a secondary link to preview the student-facing site; includes a
  prominent notice that no tool directly modifies the live student site
- build_release_package.py: maintainer-toolkit-package now includes
  maintainer.html; student-deploy-package explicitly excludes it
- README_DEPLOY.md: documents the recommended maintainer-site URL pattern
  (maintainer.html as the single link to share with teachers)
- TEST_REPORT_v4.3.0.md: adds maintainer.html to the browser regression
  checklist and rollback file list

Verified: fresh build confirms maintainer.html present in maintainer
package and absent from student package.

Co-Authored-By: Claude Sonnet 4.6 <noreply@anthropic.com>


### a7f3356 · 2026-06-07 · fix: add navigation back to maintainer portal (v4.3.1)

- New assets/css/maintainer-nav.css: shared dark nav-strip styles used
  by all three maintainer tool pages (current-page highlight, home link
  accent colour, separator token)
- admin.html: header links updated to "← 维护者入口 / 学生端预览";
  tool nav-strip inserted between header and step-nav
- teacher-review.html: header links updated to "← 维护者入口 /
  学生端预览"; tool nav-strip inserted below header
- diagnostics.html: full-width tool nav-strip inserted before .container
  (margin trick to escape body padding); footer updated to two links
- maintainer.html: added one-line hint explaining the "← 维护者入口"
  shortcut available in all tool pages
- build_release_package.py: maintainer-nav.css added to student-deploy
  exclude list; maintainer package picks it up automatically
- No business logic, course data, or student-facing code changed

Verified: fresh build confirms all four maintainer files (maintainer.html,
admin.html, teacher-review.html, maintainer-nav.css) present in
maintainer package and absent from student package.

Co-Authored-By: Claude Sonnet 4.6 <noreply@anthropic.com>


### 18df16c · 2026-06-07 · fix: add return path for maintainer student preview (v4.3.2)

- New student-preview.html: generated from index.html with exactly 4
  targeted injections (comment, <title> prefix, preview-bar <style>,
  preview-bar <div>); all business logic, data references and asset
  paths are byte-for-byte identical to index.html
- Preview bar: 36px fixed strip at top of viewport with "维护者预览"
  badge, description text, and "← 返回维护者入口" link back to
  maintainer.html; body padding-top added to prevent content overlap
- maintainer.html: student-preview link updated to student-preview.html;
  description text clarifies preview page won't affect student package
- admin.html / teacher-review.html / diagnostics.html: all "学生端预览"
  nav links updated to student-preview.html (diagnostics JS that reads
  index.html for diagnostics is intentionally left unchanged)
- build_release_package.py: student-preview.html added to student-deploy
  exclude list and maintainer-toolkit include list
- index.html: zero changes — student deployment experience unaffected

Verified: 12/12 package inclusion/exclusion checks passed.

Co-Authored-By: Claude Sonnet 4.6 <noreply@anthropic.com>


