# TEST_REPORT_v4.2.0

## 修改摘要

新增教师端本地数据管理工具 `admin.html`，支持 Excel 数据导入、字段映射、数据校验、指标计算和数据文件导出。所有操作在浏览器本地完成，不上传服务器。未修改任何学生端功能。

---

## 新增文件

| 文件 | 说明 |
|------|------|
| `admin.html` | 教师端数据管理工具主页面（7 步向导） |
| `assets/css/admin.css` | 管理工具独立样式 |
| `assets/js/modules/admin/admin-core.js` | 常量、别名映射、通用工具函数 |
| `assets/js/modules/admin/admin-template.js` | 标准 Excel 模板生成与下载 |
| `assets/js/modules/admin/admin-parser.js` | Excel 解析、Sheet 读取、字段猜测 |
| `assets/js/modules/admin/admin-validator.js` | 全面数据校验 |
| `assets/js/modules/admin/admin-calculator.js` | 指标计算（7 种公式类型） |
| `assets/js/modules/admin/admin-exporter.js` | 数据文件和报告导出 |
| `assets/js/modules/admin/admin-app.js` | 主向导控制器 |
| `scripts/build_release_package.py` | 生成学生部署包和维护者工具包两类 release 包 |
| `scripts/generate_admin_demo_data.py` | 从当前真实 Week4 数据生成 admin demo Excel/JSON/JS |
| `docs/demo-data/admin_demo_from_current_week4_data.xlsx` | 当前真实数据回填的 Excel demo |
| `docs/demo-data/admin_demo_from_current_week4_data.json` | 当前真实数据回填的 JSON demo |
| `docs/demo-data/data.generated.demo.js` | 当前真实数据回填的 demo 生成 JS |

---

## 数据导入流程

```
Step 1：下载标准 Excel 模板（可选）/ 上传 Excel 文件
    ↓ SheetJS 解析 workbook
Step 2：选择各数据类别对应的 Sheet（自动猜测 + 人工确认）
    ↓ 7 类 Sheet 映射
Step 3：确认各 Sheet 表头行位置（带行内容预览）
Step 4：确认字段映射（高/低置信度标注，人工覆盖）
    ↓ 解析全部 Sheet 数据
Step 5：数据校验（学生/问卷/指标/胶图，错误/警告/提示分级）
    ↓ 无阻断性错误才能继续
Step 6：数据预览（统计摘要 + 样本表格前 20 行）
Step 7：导出（JSON / JS / Markdown 报告 / JSON 报告）
```

---

## 支持的配置变化

| 变化类型 | 支持情况 |
|---------|---------|
| 菌种名称和数量变化 | ✅ 动态识别胶图矩阵列 |
| 问卷题目数量变化 | ✅ 自动检测 Qn 格式列 |
| 指标名称和题目组合变化 | ✅ 从 index_config Sheet 读取 |
| 公式类型变化 | ✅ 7 种支持类型 |
| 高低分组规则 | 部分支持：highLowMethod 可读取并写入报告；学生端实际高低分组仍以现有 Week4 模块逻辑为准 |
| 胶图值格式变化 | ✅ 识别 0/1、+/-、阳性/阴性、有/无等，并支持 target_config 中每个菌种配置阳性/阴性别名 |
| 班级名称和数量变化 | ✅ 从学生名单动态提取 |
| 跨年度数据元数据 | ✅ 保留 datasetId、datasetVersion、courseYear、compatibleGroup |
| 变量级兼容标记 | ✅ 报告中标记 direct_merge / manual_confirm / never_merge |
| 跨年度自动合并 | ❌ 第一版不执行自动合并 |

---

## 支持的公式类型

| 公式类型 | 计算方式 |
|---------|---------|
| `sum` | 各题原始求和 |
| `mean` | 各题平均值 |
| `sum_scaled` | 求和 × (outputScale / 最大可能值) |
| `weighted_sum` | Σ(权重ᵢ × 得分ᵢ) |
| `weighted_sum_scaled` | 加权求和后线性缩放 |
| `reverse_sum_scaled` | 反向计分后 sum_scaled |
| `threshold_binary` | 按阈值生成 0/1 |

不支持的 formulaType 会报错阻断，不会静默计算。

---

## 校验项目

### 学生名单
- id 为空 → 错误
- id 重复 → 错误
- className 为空 → 错误
- group 为空 → 错误
- memberRank 格式不符合 S\d+ → 警告
- 每组人数异常（<2 或 >6） → 警告

### 问卷数据
- id 重复 → 错误
- id 不在学生名单 → 错误
- 分值超出 minScore/maxScore → 错误
- 缺失值 → 警告

### 指标配置
- formulaType 不支持 → 错误
- sourceQuestions 题目不存在 → 错误
- weights 数量不匹配 → 错误
- reverseQuestions 不在 sourceQuestions → 错误
- outputScale 不是数字 → 错误

### 胶图数据
- 无法识别的胶图值 → 错误
- id 不在学生名单 → 错误
- target_config resultColumn 在胶图矩阵中找不到 → 警告
- 胶图阳性统计 → 提示

---

## 输出文件

| 文件 | 说明 |
|------|------|
| `data.generated.json` | 兼容 WEEK4_DATA 结构的 JSON |
| `data.generated.js` | 可直接替换 week4-data.js 的 JS 文件 |
| `IMPORT_REPORT_YYYYMMDD_HHMM.md` | 人类可读的导入报告 |
| `IMPORT_REPORT_YYYYMMDD_HHMM.json` | 机器可读的导入报告 |
| `COMPATIBILITY_REPORT_YYYYMMDD_HHMM.md` | 与当前 Week4 数据结构的字段对照和风险提示 |
| `COMPATIBILITY_REPORT_YYYYMMDD_HHMM.json` | 机器可读的兼容性报告 |

---

## 模板友好性

- 标准模板包含 `使用说明` Sheet。
- 面向教师/助教的主要 Sheet 表头使用中文，例如“班级”“组号”“组内序号”“匿名编码”“题目编号”“题目内容”“指标编号”“指标名称”“组成题目”“计算方法”“菌种编号”“中文名称”“胶图列名”等。
- 工具内部会将中文表头映射为 `className`、`group`、`memberRank`、`id`、`questionKey`、`indexKey`、`targetKey` 等程序字段。
- 老师不需要直接编辑最终 `week4-data.js`；只维护 Excel 模板。
- 模板包含跨年度兼容字段：`datasetId`、`datasetVersion`、`courseYear`、`compatibleGroup`、`conceptId`、`indexConceptId`、`targetConceptId`、`mergeStrategy` 等。这些字段用于报告和后续扩展，不会触发自动合并。

---

## 发布包边界

- `student-deploy-package`：正式学生教学部署包，不包含 `admin.html`、`teacher-review.html`、`diagnostics.html` 和 admin 专用 JS/CSS。
- `maintainer-toolkit-package`：维护者工具包，包含 `admin.html`、`diagnostics.html`、模板生成工具和说明文档。
- `admin.html` 不提供保存到服务器、一键发布或自动部署功能。

---

## Demo 数据验证

已生成：

| 文件 | 验证结果 |
|------|----------|
| `docs/demo-data/admin_demo_from_current_week4_data.xlsx` | 8 个 Sheet：使用说明、course_config、students、question_config、questionnaire_data、index_config、target_config、gel_matrix |
| `docs/demo-data/admin_demo_from_current_week4_data.json` | 包含 3 个班、46 个样本、22 道题、5 个指标、6 个菌种 |
| `docs/demo-data/data.generated.demo.js` | JS 语法检查通过 |

模块级兼容检查：

- 班级：示例班A、示例班B、示例班C
- 默认班级：示例班C
- 默认班级样本数：15
- 默认班级组号：1、2、3、4
- 完整胶图关联样本数：46
- 样本级 `datasetId` 已保留
- Week4 数据访问模块 `getCombinedAssociationSamples()` 可读取 demo 数据

---

## 本地测试方法

```bash
# 启动本地服务器
python3 -m http.server 5500

# 访问管理工具
open http://localhost:5500/admin.html

# 访问学生端（确认无回归）
open http://localhost:5500/index.html

# 访问诊断页面
open http://localhost:5500/diagnostics.html
```

### 测试用标准模板

1. 打开 `admin.html`
2. 点击"下载标准 Excel 模板"
3. 用下载的模板原样上传
4. 所有字段应自动映射（高置信度）
5. 数据校验应通过
6. 导出文件检查结构是否符合预期

### 错误场景测试

- **重复 id**：在 students Sheet 添加一行相同 id → Step 5 应显示 `STU_ID_DUP` 错误
- **非法胶图值**：在 gel_matrix 填写"2"或"未检出"→ 应显示 `GEL_BAD_VALUE` 错误
- **不支持 formulaType**：将 index_config 某行 formulaType 改为 `custom_formula` → 应显示 `IDX_FORMULA` 错误

---

## 已知限制

1. **仅支持 .xlsx / .xls 格式**：不支持 .csv 直接上传（可先在 Excel 中另存为 .xlsx）。
2. **问卷题目列名格式**：自动识别 `Qn`（如 Q2、Q10）；如使用其他格式（如 q_01），请手动确认字段映射。
3. **SheetJS CDN 依赖**：模板下载和 Excel 解析依赖 CDN，学校内网需提前确认可访问。
4. **大文件性能**：500+ 学生、50+ 题目的 Excel 在低端设备上可能有 2–3 秒解析延迟。
5. **不支持 Excel 宏**：宏数据会被忽略（符合安全要求）。
6. **不支持公式单元格引用**：Excel 中如有 `=SUM(...)` 类公式，读取到的是计算结果值，不是公式本身。
7. **生成文件不自动部署**：需手动将 `data.generated.js` 替换 `week4-data.js`，并做本地验收后再部署。
8. **完整替换回归需人工执行**：本报告记录代码与语法验证；“用生成数据替换当前数据文件后，首页、Week4 班级选择、组号选择、抽卡、单题图、关联分析、胶图矩阵、海报预览和导出功能”仍需维护者在实际生成数据后完成浏览器回归。
9. **本轮浏览器替换测试限制**：已尝试临时替换 `assets/js/data/week4-data.js` 并启动本地 HTTP 服务器，但本地端口进程未能稳定响应；已恢复原始 `week4-data.js`，并完成模块级数据兼容检查。后续可在稳定本地服务器环境中继续做完整浏览器回归。

---

## 回滚方式

```bash
# 回滚到上一个版本
git checkout chore/delivery-protection-deploy-check-v4.1.0

# 或删除新增文件
git checkout feature/admin-data-import-tool-v4.2.0
git rm admin.html assets/css/admin.css assets/js/modules/admin/ -r
```

本次改动均为新增文件，不修改现有任何文件（除 README_DEPLOY.md 追加内容外），学生端回滚零风险。

---

## 不影响范围

- Week2 / Week4 功能逻辑 ✅ 未改动
- 课程数据（week4-data.js、week2-data.js）✅ 未改动
- 路由逻辑（app-controller.js）✅ 未改动
- 统计算法（均衡中位数分组、16S 排除逻辑）✅ 未改动
- index.html 学生端页面 ✅ 未改动
