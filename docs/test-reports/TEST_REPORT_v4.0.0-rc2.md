# TEST_REPORT_v4.0.0-rc2

## 修改目标

- 修复 v4.0.0-rc1 模块化重构后 Week2 页面右上角“返回周次选择”按钮点击无效的问题。
- 同步检查 Week4 返回按钮、首页入口按钮、hashchange 和页面状态同步。
- 完善对外交付包的忽略规则，避免本地配置和系统文件进入版本控制或交付包。
- 将页面资源参数、Week4 数据版本和 schema version 升级到 `4.0.0-rc2`。

## Bug 根因

- Week2 / Week4 header 使用了装饰性 `::before` / `::after` 伪元素。伪元素位于 header 右侧区域，但没有设置 `pointer-events: none`，在部分视口下可能覆盖右上角返回按钮并拦截点击。
- v4.0.0-rc1 的课程壳层采用逐个元素绑定方式，只显式绑定首页入口按钮和 `[data-route='landing']`。这在静态 DOM 下可运行，但对后续模块拆分或局部 DOM 替换不够稳健。

## 修复方案

- 为 `.site-header::before` 和 `.site-header::after` 添加 `pointer-events: none`，确保装饰层不拦截点击。
- 为 `.page-back-btn` 添加 `position: relative` 和更高 `z-index`，保证按钮处于可点击层。
- 在 `initCourseShell()` 中为首页 Week2 / Week4 入口补充 `data-route`，并使用 document 级事件委托统一处理所有 `[data-route]` 元素。
- 新增 `handleRouteChange(route, options)`，统一入口按钮、返回按钮和 `hashchange` 的页面切换逻辑。

## 静态检查结果

执行项：

```bash
find assets/js -name "*.js" -print0 | while IFS= read -r -d '' file; do node --input-type=module --check < "$file"; done
grep -R "v4.0.0-rc2|4.0.0-rc2" -n index.html assets README_CHANGELOG.md docs/test-reports || true
grep -R "4.0.0-rc1" -n index.html assets || true
find . -name ".DS_Store" -o -name "__MACOSX" -o -name ".Rhistory" -o -name "settings.local.json"
```

实际结果：

- `assets/js` 下所有 JS 文件通过 ES Module 语法检查（`node --input-type=module --check`）。
- 当前项目根目录没有 `app.js` 时跳过根目录 `app.js` 检查。
- `index.html` 与 `assets` 中不再残留 `4.0.0-rc1`。
- 本地仍可能存在 `.DS_Store`、`.Rhistory`、`.claude/settings.local.json`，但 `.Rhistory` 与 `.claude/settings.local.json` 已从 Git 索引移除，并通过 `.gitignore` 忽略。
- Week4 数据版本为 `4.0.0-rc2`；三班合并样本数为 46，完整胶图样本数为 46，均衡分组目标仍为高评分组 23 人、低评分组 23 人。

## 浏览器回归检查

实际结果：

- 首页初始显示 `landingPage`，`body[data-active-page]` 为 `landing`。
- 点击“进入 Week2”后显示 `week2Page`，URL hash 为 `#week2`，标题为 Week2 标题。
- 点击 Week2 “返回周次选择”后回到首页，URL hash 清空，标题恢复为首页标题。
- 点击“进入 Week4”后显示 `week4Page`，URL hash 为 `#week4`，标题为 Week4 标题。
- 点击 Week4 “返回周次选择”后回到首页，URL hash 清空，标题恢复为首页标题。
- 直接访问 `#week2` / `#week4` 可进入对应页面；浏览器后退/前进可在 `#week2` 和 `#week4` 间切换。
- Week2 Pair 选择可切换到 Pair B，9 个 Pair 按钮、详情卡和结果卡正常渲染。
- Week4 可切换到 示例班A、第 1 组，匿名编码选项、抽卡区域、单题图表区域和关联分析区域正常渲染。
- 浏览器控制台未捕获 error 级别报错。

## 手动测试清单

- 首页：能显示 Week2 / Week4 两张入口卡片。
- 首页：点击“进入 Week2”后显示 `week2Page`，隐藏 `landingPage` 和 `week4Page`。
- Week2：点击“返回周次选择”后显示 `landingPage`，隐藏 `week2Page` 和 `week4Page`。
- Week2：返回后 URL hash 清空，`body[data-active-page]` 为 `landing`，页面标题恢复为首页标题。
- 首页：点击“进入 Week4”后显示 `week4Page`，隐藏其他页面。
- Week4：点击“返回周次选择”后显示首页，hash、body class 和标题同步恢复。
- 浏览器：直接访问 `#week2` / `#week4` 可以进入对应页面。
- 浏览器：前进/后退触发 `hashchange` 时页面切换正常。
- Week2：Pair 选择、输入框、判定/提示、草稿恢复和导出入口正常。
- Week4：班级切换、组号选择、匿名编码选择、抽卡揭晓、第 4 步单题图、第 5 步关联分析、均衡中位数分组、原始数据概览、胶图上传/恢复、0/1 矩阵、海报预览和导出入口正常。

## 预期结果

- Week2 和 Week4 的“返回周次选择”按钮均可点击。
- 所有 `[data-route]` 元素通过同一事件委托入口切换页面。
- 页面切换后 `hidden`、`body[data-active-page]`、页面 class、URL hash 和 `document.title` 保持一致。
- 完整胶图样本为 46 个时，高低组仍保持 23/23。
- 交付包规则避免包含 `.git/`、`.DS_Store`、`__MACOSX/`、`.Rhistory`、`.claude/settings.local.json` 等本地文件。

## 未覆盖风险

- 本次未引入自动化浏览器测试；Week4 的胶图上传、PDF/PNG 导出和 IndexedDB 恢复仍建议在真实浏览器中手动确认。
- 当前 Week2 / Week4 子模块仍是过渡边界，主要运行逻辑保留在 `app-controller.js`；后续继续拆分时需要保留本次路由委托测试。
