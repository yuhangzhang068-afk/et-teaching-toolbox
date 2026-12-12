# TEST_REPORT_v3.23.1

> 本文件为维护测试记录，不会出现在学生页面正文。

---

## 审查信息

- **修复日期**：2026-05-28
- **版本**：v3.23.1（在 v3.23.0 基础上小版本修复）
- **修复方式**：仅修改 `app.js`、`data.js`、`index.html`，无架构变更
- **修复分支**：`fix/week4-draft-lottery-restore-v3.23.1`

---

## 修复内容与静态验证

### Bug A：胶图上传后刷新恢复失败（localStorage 配额溢出）

**根因**：`saveDraft()` 的 `localStorage.setItem()` 在胶图 DataURL 过大时抛出 `QuotaExceededError`，被外层 try/catch 吞掉，导致整个草稿（含之前的文字字段）未被更新。用户刷新后加载的是上次成功保存的旧快照（无胶图），因此文字信息可以恢复、胶图不能。

**修复**：`saveDraft()` 新增内层双重 try/catch：
1. 先尝试完整保存（含 DataURL）
2. 若抛出 QuotaExceededError，降级保存不含 DataURL 的快照，其他字段保留
3. 两次失败均只输出 `console.warn`，学生页面无可见错误信息

**静态检查**：`app.js` 中 `quotaErr` 分支已落地（第 4048 行），语法检查通过。

---

### Bug B：矩阵恢复后下拉框仍为空

**根因**：`applyDraft()` 在 `resetMatrixState()` 之后才将 `finalStudentMatrix = draft.finalStudentMatrix`，而此时 `renderGroupMatrixPanel()` 已被 `updateSampleSelect()` 触发（第二次再由外部显式调用）。两次调用均因 `finalStudentMatrix === null` 无法在内部恢复矩阵值，只能依赖后续的 `applyMatrixValuesToControls()` 补填。该后补调用虽存在，但在某些班级/组合下因 `currentDraft`（空选框集合）已被标记 truthy，内部会先覆盖一次全 null，时序上与后补有冲突。

**修复**：将 `finalStudentMatrix`、`finalStudentMatrixGroupId`、`matrixSubmitCount` 的赋值提前到 `resetMatrixState()` 之后、任何 `renderGroupMatrixPanel()` 调用之前。`renderGroupMatrixPanel` 内原有的 `restoredMatrix` 检查逻辑能正确拾取 `finalStudentMatrix` 并在渲染时直接填充 select 值，不再依赖事后补填。

**静态检查**：`applyDraft()` 中 `// Pre-populate final matrix state` 注释块已落地（第 4112 行），逻辑正确，语法检查通过。

---

### Bug C：首次抽卡确认后主页面仍显示"本组任务卡尚未公开"

**根因**：`lotteryCinematicOkBtn` 存在两个独立监听器：
- `initWeek4EventListeners`（注册顺序靠前）：只调用 `closeLotteryCinematic()`
- `v320HookLotteryConfirm`（注册顺序靠后）：只设置 `lotteryRevealedForCurrentGroup = true` 并刷新图表面板

两个监听器均未调用 `renderLotteryPanel()`。`renderLotteryPanel()` 使用 `lotteryRevealedForCurrentGroup` 在模板字符串中条件渲染"已公开/未公开"内容，若不重新渲染则主面板永远显示旧内容。

**修复**：
1. 新增 `revealLotteryForCurrentGroup({ closeOverlay, save })` 统一函数，按顺序执行：
   - 设置 `lotteryRevealedForCurrentGroup = true`
   - 同步 `currentLotteryCinematicState`（若为空）
   - 调用 `renderLotteryPanel(groupId)` → 主面板立即切换为"已公开"状态
   - 调用 `initAnalysisVariableSelect()`、`renderSamplePreview()`、`renderQuestionCharts()`、`renderAssociationPanel()`、`updatePosterVariableLockUI()`
   - 调用 `closeLotteryCinematic()`（若 closeOverlay=true）
   - 调用 `scheduleDraftSave()`（若 save=true）
2. 移除 `initWeek4EventListeners` 中重复的 `lotteryCinematicOkBtn.addEventListener`
3. `v320HookLotteryConfirm` 改为：`lotteryCinematicOkBtn.addEventListener("click", () => revealLotteryForCurrentGroup())`

**"再看一次"不重置主状态**：`lotteryCinematicAgainBtn` 调用 `runLotteryCinematicSequence()`，该函数只播放动画，不修改 `lotteryRevealedForCurrentGroup`，已验证不受影响。

**静态检查**：`revealLotteryForCurrentGroup` 函数已落地（第 4785 行），`v320HookLotteryConfirm` 已简化（第 4831 行），重复监听器已移除（第 4363 行注释），语法检查通过。

---

## 手动测试流程（待执行）

以下流程需在 Chrome/Edge/Safari 中人工确认。

### A. 胶图恢复测试

1. 进入 Week4，选择任意班级和组号。
2. 上传一张胶图（建议 < 2 MB，避免触发 QuotaExceeded）。
3. 填写胶图说明（"说明"文本框）。
4. 刷新页面。
5. 点击"恢复工作区"。
6. **预期结果**：胶图预览、文件名和胶图说明均恢复。

> 若测试大图（> 3 MB）导致 QuotaExceededError：
> - 刷新后恢复时胶图预览消失（预期行为），其他文字字段仍正常恢复。
> - 浏览器控制台应有 `[ET] 胶图图片数据过大…` 警告，学生页面无错误信息。

### B. 0/1 矩阵草稿恢复测试

1. 进入 Week4，选择班级和组号（需 hasGelMatrix=true 的班级，如 示例班A/示例班B/示例班C）。
2. 在矩阵中填写部分 0/1 下拉框，不点击"第一次提交并校验"。
3. 刷新页面并恢复。
4. **预期结果**：已填写的下拉框值保留，未填写的仍为"请选择"。

### C. 0/1 矩阵最终确认恢复测试

1. 进入 Week4，选择班级和组号。
2. 填完整矩阵（所有格均填 0 或 1）。
3. 点击"第一次提交并校验"，按提示完成第二次确认。
4. 刷新页面并恢复。
5. **预期结果**：
   - 所有下拉框值正确还原。
   - 提交按钮显示"矩阵已恢复"且为禁用状态。
   - 矩阵说明区显示"已从本地工作区恢复矩阵确认状态"。

### D. 抽卡首次揭晓测试

1. 清空当前工作区（或使用无痕窗口）。
2. 进入 Week4，选择班级和组号。
3. 第一次点击抽卡按钮，等待动画完成，点击"确认揭晓"。
4. **预期结果（立即）**：动画遮罩关闭，主页面第 3 步区域立即显示具体指标名称（如 SAP、BCI 等），不再显示"本组任务卡尚未公开"。
5. 刷新并恢复后，**预期结果**：仍显示已揭晓指标。
6. 点击"再看一次揭晓动画"，**预期结果**：动画再次播放，点击"确认揭晓"后主页面不回退为"未公开"状态。

### E. 回归测试

| 测试项 | 预期结果 |
|---|---|
| Week2 保存/恢复/导出 | 不受影响 |
| Week4 示例班A/示例班B/示例班C选择 | 组号、匿名编码正确切换 |
| 第 4 步三班合并单题分布 | 正常显示 |
| 第 5 步三班合并关联分析 | 正常显示，方法说明正确 |
| 海报生成和风格切换 | 无卡顿，不重复插入海报元素 |
| 页面无开发者说明文字 | 学生页面无 debug/TODO/版本修复说明 |

---

## 自动化静态校验结果

```
app.js 语法检查：通过（node --check）
CURRENT_SCHEMA_VERSION：3.23.1 ✓
data.js meta.version：3.23.1 ✓
index.html ?v= 参数：3.23.1 ✓
saveDraft() quotaErr 分支：已落地（第 4048 行）✓
applyDraft() pre-populate matrix：已落地（第 4112 行）✓
revealLotteryForCurrentGroup()：已落地（第 4785 行）✓
重复 lotteryCinematicOkBtn 监听器：已移除（第 4363 行注释）✓
```
