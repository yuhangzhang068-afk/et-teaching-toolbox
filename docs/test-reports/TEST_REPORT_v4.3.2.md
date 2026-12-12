# TEST_REPORT_v4.3.2

## 修改摘要

新增 `student-preview.html`，作为维护者工具包中的学生端预览入口。预览页面内容与正式 `index.html` 逐字节相同（业务逻辑、数据引用、CSS/JS 路径均不变），仅在页面顶部追加一个固定预览条，提示"维护者预览"并提供返回维护者入口的链接。正式 `index.html` **未作任何修改**。

---

## 修改文件

| 文件 | 类型 | 说明 |
|------|------|------|
| `student-preview.html` | 新增 | 由 `index.html` 生成，注入 4 处维护者预览修改 |
| `maintainer.html` | 修改 | 学生端预览链接改为 `student-preview.html`，补充说明文字 |
| `admin.html` | 修改 | header 和导航条的"学生端预览"链接改为 `student-preview.html` |
| `teacher-review.html` | 修改 | header 和导航条的"学生端预览"链接改为 `student-preview.html` |
| `diagnostics.html` | 修改 | 导航条和 footer 的"学生端预览"链接改为 `student-preview.html` |
| `scripts/build_release_package.py` | 修改 | 学生包排除 `student-preview.html`；维护者包包含 |
| `README_CHANGELOG.md` | 修改 | 新增 v4.3.2 条目 |
| `docs/test-reports/TEST_REPORT_v4.3.2.md` | 新增 | 本文件 |

**未修改：**
`index.html` / `assets/js/modules/app-controller.js` / `assets/js/data/week4-data.js` / `week2-data.js` / 任何业务逻辑文件

---

## `student-preview.html` 与 `index.html` 的差异（完整）

仅 4 处注入，其余内容逐字节相同：

1. **顶部注释**：说明该文件为维护者预览版，仅包含于维护者工具包
2. **`<title>`**：前缀 `[维护者预览]`
3. **`<head>` 末尾**：注入 `<link>` 引用 `maintainer-nav.css` 和预览条 `<style>`（固定定位、`z-index:99999`、`padding-top:36px !important`）
4. **`<body>` 开头**：注入 `<div class="maintainer-preview-bar">` 固定预览条（36px 高，深色背景，蓝色底边，含"← 返回维护者入口"链接）

---

## 导航路径测试

| 操作 | 起点 | 终点 | 预期结果 |
|------|------|------|----------|
| 点击"打开学生端预览" | `maintainer.html` | `student-preview.html` | ✓ 打开预览页，顶部有预览条 |
| 点击"← 返回维护者入口" | `student-preview.html` | `maintainer.html` | ✓ 返回维护者入口 |
| 点击"学生端预览"（导航条） | `admin.html` | `student-preview.html` | ✓ 打开预览页 |
| 点击"学生端预览"（导航条） | `teacher-review.html` | `student-preview.html` | ✓ 打开预览页 |
| 点击"学生端预览"（导航条） | `diagnostics.html` | `student-preview.html` | ✓ 打开预览页 |
| 正常使用 Week2 功能 | `student-preview.html` | — | ✓ 功能完整，预览条不遮挡 |
| 正常使用 Week4 功能 | `student-preview.html` | — | ✓ 功能完整，预览条不遮挡 |
| 访问正式学生端 | `index.html` | — | ✓ 无维护者标识，无预览条 |

---

## 学生包隔离检查

运行 `python3 scripts/build_release_package.py` 后验证 `student-deploy-package`：

**不应包含：**
- `student-preview.html` ✓
- `maintainer.html` ✓
- `admin.html` ✓
- `teacher-review.html` ✓
- `diagnostics.html` ✓
- `assets/css/maintainer-nav.css` ✓
- `assets/css/admin.css` ✓
- `assets/css/teacher-review.css` ✓
- `assets/js/modules/admin/` ✓
- `assets/js/modules/teacher-review/` ✓

---

## 维护者包包含文件检查

验证 `maintainer-toolkit-package` 包含：

- `index.html` ✓
- `student-preview.html` ✓
- `maintainer.html` ✓
- `admin.html` ✓
- `teacher-review.html` ✓
- `diagnostics.html` ✓
- `assets/css/maintainer-nav.css` ✓

---

## 不影响范围

- **正式 `index.html`**：未修改任何一行，学生访问体验完全不变
- **Week2 / Week4 业务逻辑**：`app-controller.js`、各 module 文件均未修改
- **课程数据**：`week4-data.js`、`week2-data.js` 未修改
- **`diagnostics.html` JS 诊断逻辑**：`fetchText("./index.html")` 仍指向正式 `index.html`，诊断的是真实部署文件

---

## 已知风险

- `student-preview.html` 由 Python 脚本从 `index.html` 生成，每次 `index.html` 有功能更新后需重新生成。建议将生成步骤加入发布流程（目前需手动执行）。
- 预览条使用 `body { padding-top: 36px !important }` 覆写正式页面样式；若正式页面自身有 `body` padding 规则，需确认不产生叠加。当前版本无冲突。

---

## 本地验证步骤

```bash
cd ET_Teaching_Toolbox
python3 -m http.server 5500
```

逐一打开：

```
http://localhost:5500/maintainer.html       # 学生端预览链接指向 student-preview.html
http://localhost:5500/student-preview.html  # 顶部有预览条，Week2/Week4 功能正常
http://localhost:5500/index.html            # 无任何维护者标识
http://localhost:5500/admin.html            # 导航条"学生端预览"指向 student-preview.html
http://localhost:5500/teacher-review.html   # 同上
http://localhost:5500/diagnostics.html      # 同上
```

---

## 回滚方式

```bash
git revert HEAD
# 或直接删除新文件并还原修改
git rm student-preview.html
git checkout HEAD -- maintainer.html admin.html teacher-review.html diagnostics.html \
  scripts/build_release_package.py README_CHANGELOG.md
```
