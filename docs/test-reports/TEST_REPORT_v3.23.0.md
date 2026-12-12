# TEST_REPORT_v3.23.0

> 本文件为维护测试记录，不会出现在学生页面正文。

---

## 审查信息

- **审查日期**：2026-05-28
- **审查员**：Claude（代码审查 + 数据逐行核对）
- **项目类型**：纯前端静态网页（index.html + style.css + data.js + app.js）
- **数据来源**：`[内部数据文件，已脱敏]`
- **审查范围**：v3.23.0 全量审查（数据完整性 / 统计逻辑 / 数据源边界 / 恢复机制 / 性能 / 兼容性 / 页面文字）

---

## 整体结论：**通过**

v3.23.0 核心功能与数据均正确。发现 1 项预存（非本次引入）数据差异，已在下方详细记录，**不阻止本版本上线**，但建议后续确认是否需要修正。

---

## 逐项审查结果

### 1. 数据完整性

| 检查项 | 结论 | 备注 |
|---|---|---|
| `DATA.classes` 包含 示例班A、示例班B、示例班C | ✅ 通过 | 三班均在 `window.ET_WEEK4_DATA.classes` 下 |
| 示例班A meta：`hasGelMatrix: true`，`gelMatrixStatus: "available"` | ✅ 通过 | — |
| 示例班B meta：`hasGelMatrix: true`，`gelMatrixStatus: "available"` | ✅ 通过 | — |
| 示例班A 16 个样本 gel 字段完整性 | ✅ 通过 | 与 Excel 逐行比对，全部吻合（逐样本核对表已删除） |
| 示例班B 15 个样本 gel 字段完整性 | ✅ 通过 | 与 Excel 逐行比对，全部吻合（逐样本核对表已删除） |
| 示例班B 3组 [已脱敏] / [已脱敏] 不错位 | ✅ 通过 | [已脱敏] → G3 S1；[已脱敏] → G3 S3，与 Excel 一致 |
| 示例班C胶图矩阵保留 | ⚠️ 注意 | 15 个样本保留，但 [已脱敏] 存在预存差异（见说明） |

> 注：原报告在此处列出示例班A（16 行）和示例班B（15 行）的逐样本胶图核对表，含匿名编码与六项胶图结果。公开版已删除这两张表；核对结论见上表（与 Excel 逐行比对，全部吻合）。

> 注：示例班B G4 仅 3 人（缺 S4），与 Excel 源数据一致，非录入错误。

**⚠️ 预存差异（非本次 v3.23.0 引入）：**

- **样本**：示例班C 的 1 份样本（编码、组号与组内序号已删除）
- **Excel 记录**：`gel_Sm = 0`，批注"S.M 有条带，但位置不对"（视为阴性）
- **data.js 记录**：`gel_Sm = 1`
- **来源**：示例班C `gelMatrixSource` 标注"保留原 示例班C 胶图 0/1 矩阵数据"，该值在 v3.23.0 之前版本已存在，本次未改动
- **建议**：若位置不对视为阴性，应将 [已脱敏] `gel_Sm` 改为 `0`；请老师根据实验判断规则确认后决定

---

### 2. 数据源边界

| 检查项 | 结论 | 说明 |
|---|---|---|
| 班级流程（组号、匿名编码、胶图矩阵填写）使用当前班级数据 | ✅ 通过 | `DATA.samples` 在 `syncCurrentClassData()` 时切换为当前班级样本 |
| 第 4 步单题分布图使用三班合并样本 | ✅ 通过 | `renderQuestionCharts()` → `getCombinedQuestionnaireSamples()`（三个班合并，共 46 人） |
| 第 5 步指数高低分 × 胶图分析使用三班合并完整胶图样本 | ✅ 通过 | `analyzeVariableGelAssociation()` → `getCombinedAssociationSamples()` |
| 三班合并函数不混用单班数据 | ✅ 通过 | `getAllClassSamples()` 遍历 `DATA.classes` 所有班级，独立于 `DATA.samples` |
| 关联分析结果有缓存 | ✅ 通过 | `week4StatsCache.association` 用样本签名 + 变量 key 作缓存键，切换风格不重复统计 |

---

### 3. 统计逻辑

| 检查项 | 结论 | 说明 |
|---|---|---|
| 方法选择：总样本量 ≥ 40 **且**所有理论频数 ≥ 5 → Pearson；否则 Fisher | ✅ 通过 | `getAssociationMethod()`（app.js 第 203–205 行）实现正确 |
| 方法说明文字与计算逻辑一致 | ✅ 通过 | `getAssociationMethodNote()` 第 208–209 行文字与规则吻合 |
| index.html 页面说明文字与规则一致 | ✅ 通过 | 第 520 行文字正确 |
| 旧文字"若任意期望频数 < 5，使用 Fisher"已消除 | ✅ 通过 | 全文检索未发现旧描述 |
| 理论频数计算公式：row_total × col_total / grand_total | ✅ 通过 | `expectedCounts2x2()` 第 1428–1439 行实现正确，四个格均按公式计算 |

---

### 4. Week4 / Week2 恢复机制

| 检查项 | 结论 | 说明 |
|---|---|---|
| 恢复顺序：先设班级 → `syncCurrentClassData()` → `initGroupSelect()` → 设组号 | ✅ 通过 | `applyDraft()` 第 4083–4107 行顺序正确，不会出现组号选项未渲染就赋值的问题 |
| Week4 恢复字段覆盖率 | ✅ 通过 | 班级、组号、匿名编码、组内序号、成员姓名、隐藏姓名状态、海报标题、锁定分析变量、上传胶图 DataURL、胶图文件名、胶图说明、矩阵草稿、最终矩阵、学生结论、海报风格、抽签揭晓状态 |
| localStorage / JSON 操作有 try/catch 容错 | ✅ 通过 | 所有 `localStorage.setItem/getItem/removeItem` 及 `JSON.parse` 均在 try/catch 内 |
| Week2 保存/恢复/导出未改动 | ✅ 通过 | 本次未触及 Week2，原有机制完整保留 |

---

### 5. 海报风格切换性能

| 检查项 | 结论 | 说明 |
|---|---|---|
| 有 debounce 防抖 | ✅ 通过 | `renderPosterPreviewDebounced(180)` — 180 ms 防抖，快速多次切换只触发一次渲染 |
| 切换风格不重复统计 | ✅ 通过 | 统计缓存命中时直接返回，跳过计算 |
| 事件监听无重复绑定 | ✅ 通过 | `posterLayoutSelect.addEventListener` 在初始化时绑定一次 |

---

### 6. 页面文字

| 检查项 | 结论 | 说明 |
|---|---|---|
| 学生页面无 debug / TODO / FIXME | ✅ 通过 | 全文检索未发现 |
| 学生页面无开发者说明 / 版本修复说明 / 后台逻辑说明 | ✅ 通过 | — |
| 无 `console.log` 在非注释位置 | ✅ 通过 | — |

---

### 7. 兼容性

| 检查项 | 结论 | 说明 |
|---|---|---|
| 无 npm / webpack / vite / 后端依赖 | ✅ 通过 | 纯 HTML+CSS+JS，可直接 `python3 -m http.server` 运行 |
| 无 `require()` / ES module `import from` | ✅ 通过 | — |
| Chrome / Edge / Safari 基本兼容 | ✅ 通过 | 使用标准 DOM API，无非标准扩展 |

---

## 必须修复项

**无。** 本版本可上线。

---

## 可选修复项（建议后续确认）

**[已脱敏]（示例班C G3 S1）`gel_Sm` 值**：Excel 批注明确说"S.M 有条带但位置不对"，Excel 记录值为 0；data.js 中为 1。若位置不对代表阴性，应将 `gel_Sm` 从 `1` 改为 `0`（位于 data.js 第 2027 行及 legacy samples 对应行）。**请老师根据实验判断规则确认。**

---

## 人工复核建议

以下内容需在 Chrome/Edge/Safari 中手动确认：

1. 打开 `index.html`（或 `python3 -m http.server`），进入 Week4。
2. 依次切换 示例班A、示例班B、示例班C，确认组号和匿名编码不跨班混用。
3. 进入 示例班A/示例班B 第 6 步，确认不显示"胶图矩阵待导入"。
4. 完成抽签后查看第 4 步单题分布，确认说明中有"三班合并"字样。
5. 查看第 5 步关联分析，确认方法说明为"总样本量 ≥ 40 且所有理论频数 ≥ 5"。
6. 快速多次切换海报风格，确认不卡顿、海报不重复叠加。
7. 刷新页面后确认草稿恢复正常（班级→组号→匿名编码顺序正确）。
8. 导出 PDF/PNG 确认内容正常。
