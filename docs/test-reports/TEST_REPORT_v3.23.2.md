# TEST_REPORT_v3.23.2

> 本文件为维护测试记录，不会出现在学生页面正文。

---

## 审查信息

- **修复日期**：2026-05-28
- **版本**：v3.23.2（在 v3.23.1 基础上小版本修复）
- **修复方式**：仅修改 `app.js`、`data.js`、`index.html`，无架构变更
- **修复分支**：`fix/week4-gel-indexeddb-lottery-ui-v3.23.2`

---

## 修复内容与静态验证

### Bug A：胶图上传后刷新仍无法恢复（IndexedDB 方案）

**根因**：v3.23.1 的 `saveDraft()` 双重 try/catch 修复了大图触发 QuotaExceededError 后文字字段的保全，但降级快照中 `uploadedGelImageDataUrl` 被置为 `null`——恢复时无法还原胶图预览。即便图片不超配额而成功保存到 localStorage，每次刷新后重新载入的 JSON 快照体积也会随胶图 DataURL 而膨胀，极易再次触发 QuotaExceededError。

**修复**：
1. 新增 IndexedDB 辅助层（`openWeek4ImageDB`、`saveWeek4GelImageToDB`、`loadWeek4GelImageFromDB`、`makeWeek4GelImageStorageKey`），数据库名 `ET_Week4_GelImages`，对象仓库 `gelImages`，版本 1。
2. `renderGelPreview(file)` 在 FileReader `onload` 中同步将 DataURL 写入 IndexedDB，同时设置 `currentGelStorageKey`。
3. `collectDraftSnapshot()` 新增 `uploadedGelImageStorageKey`（存储 key）和 `hasStoredGelImage` 字段；localStorage 快照仍优先携带 DataURL（用于小图即时恢复），大图被 QuotaExceededError 截断时至少保留 key。
4. `applyDraft()` 恢复流程：
   - 从快照还原 `currentGelStorageKey`
   - 若快照中有 DataURL，直接 `renderStoredGelPreview()`（原有逻辑，小图快速恢复）
   - 若无 DataURL 但 `currentGelStorageKey` 存在，异步调用 `loadWeek4GelImageFromDB()` 并在回调中渲染（大图 IndexedDB 恢复）
5. 班级切换时清空 `currentGelStorageKey = null`，避免跨班级 key 残留。

**技术词可见性**：学生页面无任何"IndexedDB""DataURL""localStorage""存储 key"等开发者说明。恢复成功时仅显示"已恢复上次未完成的工作区数据（含已保存胶图）。"；异步加载中间态显示"正在加载胶图…"。

**静态检查**：
- `_GEL_DB_NAME` 常量已落地（第 245 行）✓
- `openWeek4ImageDB()` 已落地（第 249 行）✓
- `makeWeek4GelImageStorageKey()` 已落地（第 283 行）✓
- `renderGelPreview()` IndexedDB 写入调用已落地（第 2593 行）✓
- `collectDraftSnapshot()` 新增字段已落地（第 3970 行）✓
- `applyDraft()` `currentGelStorageKey` 赋值已落地（第 4167 行）✓
- `applyDraft()` 异步 IndexedDB 恢复已落地（第 4179 行）✓
- 班级切换 `currentGelStorageKey = null` 已落地（第 4465 行）✓
- 语法检查通过（node --check）

---

### Bug B：抽卡确认揭晓后主面板仍停留在"摸牌揭晓"卡面

**根因**：`renderLotteryPanel()` 用模板字符串重建 `.lottery-draw-stage` 的 `innerHTML`，但 HTML 字符串中 `<div class="lottery-draw-stage">` 始终不含 `is-revealed` 类。CSS 规则 `.lottery-draw-stage.is-revealed .lottery-reveal-screen` 控制揭晓结果可见性，渲染后类名丢失使揭晓结果面板始终隐藏。v3.23.1 中 `revealLotteryForCurrentGroup()` 调用了 `renderLotteryPanel()`，但此次 `renderLotteryPanel` 本身不持久化已揭晓状态到 DOM 类名，因此刷新后即使 `lotteryRevealedForCurrentGroup === true`，重新渲染的面板也无 `is-revealed` 类。

**修复**：在 `renderLotteryPanel(groupId)` 的主模板字符串第一行，根据 `lotteryRevealedForCurrentGroup` 条件附加 `is-revealed` 类：

```js
// 修改前（第 1924 行）：
`<div class="lottery-draw-stage" data-group-id="${groupId}" aria-live="polite">`

// 修改后：
`<div class="lottery-draw-stage${lotteryRevealedForCurrentGroup ? ' is-revealed' : ''}" data-group-id="${groupId}" aria-live="polite">`
```

这样，任何时候 `renderLotteryPanel()` 被调用（初次渲染、组号切换、草稿恢复、confirm 后），DOM 状态都与 `lotteryRevealedForCurrentGroup` 变量保持同步，CSS 过渡动画正常触发。

**"再看一次"不受影响**：`lotteryCinematicAgainBtn` 调用 `runLotteryCinematicSequence()`，仅触发覆盖层动画，不修改 `lotteryRevealedForCurrentGroup`，主面板类名不变。

**静态检查**：
- `renderLotteryPanel()` 条件类名已落地（第 1924 行）✓
- 语法检查通过

---

## 手动测试流程（待执行）

### A. 小图胶图恢复测试（localStorage 路径）

1. 进入 Week4，选择任意班级和组号。
2. 上传一张胶图（< 1 MB）。
3. 刷新页面。
4. 点击"恢复工作区"。
5. **预期结果**：胶图预览和文件名均立即恢复（无需等待，通过 localStorage DataURL 或 IndexedDB 均可）。

### B. 大图胶图恢复测试（IndexedDB 路径）

1. 进入 Week4，选择任意班级和组号。
2. 上传一张 > 3 MB 的胶图（触发 QuotaExceededError）。
3. 刷新页面。
4. 点击"恢复工作区"。
5. **预期结果**：
   - 状态栏短暂显示"正在加载胶图…"
   - 约 0.5 秒内胶图预览恢复（从 IndexedDB 加载）
   - 状态栏切换为"已恢复上次未完成的工作区数据（含已保存胶图）。"
   - 浏览器控制台无报错（可有 `[ET] 胶图本地存储失败：` 但不应显示在学生页面）

### C. 班级切换后胶图 key 清空

1. 上传胶图后切换班级。
2. 再次上传新胶图。
3. **预期结果**：新胶图正确显示，无旧 key 残留（控制台无 IndexedDB key 冲突警告）。

### D. 抽卡揭晓后主面板立即切换

1. 清空工作区（无痕窗口 or 清除 localStorage）。
2. 进入 Week4，选择班级和组号。
3. 点击摸牌按钮，等待动画完成，点击"确认揭晓"。
4. **预期结果（立即）**：覆盖层关闭，主页面第 3 步区域立即显示指标名称，不再显示"本组任务卡尚未公开"。

### E. 刷新后揭晓状态保持

1. 完成步骤 D 的揭晓操作。
2. 刷新页面，点击"恢复工作区"。
3. **预期结果**：第 3 步区域仍显示已揭晓的指标名称（`is-revealed` 类在 `renderLotteryPanel()` 中正确恢复）。

### F. "再看一次"不重置主面板

1. 完成揭晓后，点击"再看一次揭晓动画"。
2. 动画覆盖层再次播放，点击"确认揭晓"。
3. **预期结果**：主页面第 3 步区域仍显示揭晓内容，不回退为"本组任务卡尚未公开"。

### G. 回归测试

| 测试项 | 预期结果 |
|---|---|
| Week2 保存/恢复/导出 | 不受影响 |
| Week4 示例班A/示例班B/示例班C选择 | 组号、匿名编码正确切换 |
| 0/1 矩阵草稿恢复（v3.23.1 回归） | 下拉框值正确还原 |
| 0/1 矩阵最终确认恢复（v3.23.1 回归） | 所有格值及按钮状态正确 |
| 第 4 步三班合并单题分布 | 正常显示 |
| 第 5 步三班合并关联分析 | 正常显示，方法说明正确 |
| 海报生成和风格切换 | 无卡顿，无重复元素 |
| 学生页面无开发者文字 | 无 debug/TODO/版本修复/IndexedDB 等说明 |

---

## 自动化静态校验结果

```
app.js 语法检查：通过（node --check）
CURRENT_SCHEMA_VERSION：3.23.2 ✓
data.js meta.version：3.23.2 ✓
index.html ?v= 参数：3.23.2 ✓
openWeek4ImageDB() 函数：已落地（第 249 行）✓
makeWeek4GelImageStorageKey() 函数：已落地（第 283 行）✓
renderGelPreview() IndexedDB 写入：已落地（第 2593 行）✓
collectDraftSnapshot() uploadedGelImageStorageKey：已落地（第 3970 行）✓
applyDraft() 异步 IndexedDB 恢复：已落地（第 4179 行）✓
班级切换 currentGelStorageKey 清空：已落地（第 4465 行）✓
renderLotteryPanel() is-revealed 条件类名：已落地（第 1924 行）✓
```
