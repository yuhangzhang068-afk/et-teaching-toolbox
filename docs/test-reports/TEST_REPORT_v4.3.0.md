# TEST_REPORT_v4.3.0

## 修改摘要

新增 Week4 学生标准提交包导出功能，以及教师/助教离线汇总工具 `teacher-review.html`。所有文件在浏览器本地生成或读取，不引入后端、数据库或登录系统。

---

## 学生提交包导出流程

1. 学生在 Week4 完成班级、组号、匿名编码、矩阵、胶图判读和结论等内容。
2. 点击“导出课程提交包”。
3. 若缺少关键字段，页面提示确认。
4. JSZip 可用时下载 `ET_Week4_submission_班级_组号_匿名编码_YYYYMMDD_HHMM.zip`。
5. JSZip 不可用时，逐文件下载提交内容。

---

## 输出文件清单

| 文件 | 说明 |
|------|------|
| `workspace.json` | 标准工作区数据，供教师汇总工具读取 |
| `metadata.json` | 机器可读提交元数据 |
| `matrix.csv` | 当前组最终 0/1 胶图矩阵 |
| `student_summary.txt` | 教师快速查看摘要 |
| `README_SUBMISSION.txt` | 学生提交和教师使用说明 |

第一版不自动打包 poster.png / poster.pdf；学生仍可使用现有 PDF/PNG 导出按钮单独生成海报文件。

---

## 教师汇总工具流程

**推荐入口**：打开维护者工具包中的 `maintainer.html`，点击"教师汇总工具"进入。

1. 打开 `teacher-review.html`（或经 `maintainer.html` 跳转）。
2. 上传多个 `workspace.json` 或学生提交包 zip。
3. 工具在浏览器本地解析提交并生成汇总表。
4. 查看错误/警告。
5. 导出 CSV 汇总表或 `REVIEW_REPORT_YYYYMMDD_HHMM.md`。

---

## 汇总表字段

`className` / `groupId` / `anonymousCode` / `memberRank` / `selectedIndex` / `posterTitle` / `exportTime` / `hasMatrix` / `hasConclusion` / `hasGelInterpretation` / `warningCount` / `errorCount` / `sourceFileName`

---

## 校验规则

- 缺少 className → 错误
- 缺少 groupId → 错误
- 缺少 anonymousCode → 警告
- 重复 anonymousCode → 错误
- 同一班级/组号重复提交 → 警告
- 缺少 finalStudentMatrix → 错误
- finalStudentMatrix 不完整 → 错误
- 缺少 studentConclusion → 警告
- schemaVersion 早于 4.3.0 → 警告
- dataVersion 不一致 → 警告

---

## 测试方法

```bash
# JS 语法检查
for f in assets/js/modules/teacher-review/*.js; do
  cp "$f" "/tmp/$(basename "$f" .js).mjs"
  node --check "/tmp/$(basename "$f" .js).mjs"
done

# 发布包生成
python3 scripts/build_release_package.py
```

人工浏览器回归建议：

1. 打开首页，确认 Week2 / Week4 入口正常。
2. 进入 Week4，确认原 PDF/PNG/工作区导出按钮仍可见。
3. 点击”导出课程提交包”，确认可生成 zip 或逐文件下载。
4. 打开 `maintainer.html`，确认三个工具卡片和学生端预览按钮均正常显示，跳转链接可用。
5. 经 `maintainer.html` 跳转进入 `teacher-review.html`，上传一个 `workspace.json`，确认可解析。
6. 上传多个 `workspace.json`，确认汇总表可生成。
7. 构造重复 anonymousCode，确认提示错误。
8. 构造缺失字段，确认提示错误或警告。
9. 导出 CSV 和 REVIEW_REPORT。

本轮已完成 JS 语法检查、发布包生成与发布包排除规则验证；本地 HTTP 服务在浏览器回归中途未能稳定响应，因此完整浏览器流程仍需在稳定静态服务器环境中复测。

---

## 已知限制

1. `poster.png` / `poster.pdf` 不自动进入提交包，避免重复触发现有海报渲染和导出流程。
2. zip 打包和 zip 读取依赖 JSZip CDN；加载失败时学生端降级为逐文件下载，教师端可上传单独 `workspace.json`。
3. 教师工具只做离线汇总，不在线收作业，不保存数据库。

---

## 回滚方式

删除新增文件：

```bash
git rm teacher-review.html maintainer.html assets/css/teacher-review.css assets/js/modules/teacher-review/ -r
```

并回退 `index.html`、`assets/js/modules/app-controller.js`、`scripts/build_release_package.py`、`README_DEPLOY.md`、`README_CHANGELOG.md` 中的 v4.3.0 相关改动。
