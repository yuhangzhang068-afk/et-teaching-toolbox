# TEST_REPORT_v4.1.0

## 修改摘要

本轮修改为《ET创新实验》教学工具箱补充交付保护与部署验收能力，不涉及业务功能改动。

| 类别 | 内容 |
|------|------|
| 页面版权说明 | 首页、Week2、Week4 footer 版权文字扩展；index.html 头部注释 |
| 源码版权注释 | CSS、core JS、Week2 / Week4 模块文件补充版权注释 |
| LICENSE_NOTICE.txt | 根目录新增完整版权说明 |
| README_DEPLOY.md | 部署说明文档（新增） |
| 部署包脚本 | scripts/build_release_package.py（新增） |
| 诊断页面 | diagnostics.html（新增） |
| .gitignore | 新增 release/、__pycache__/、*.pyc |

## 影响文件

- `index.html`
- `assets/css/components.css`
- `assets/css/layout.css`
- `assets/css/week2.css`
- `assets/css/week4.css`
- `assets/css/poster.css`
- `assets/css/raw-data-modal.css`
- `assets/js/core/dom.js`
- `assets/js/core/export.js`
- `assets/js/core/random.js`
- `assets/js/core/stats.js`
- `assets/js/core/storage.js`
- `assets/js/modules/week2/*`
- `assets/js/modules/week4/*`
- `.gitignore`
- `LICENSE_NOTICE.txt`（新增）
- `README_DEPLOY.md`（新增）
- `diagnostics.html`（新增）
- `scripts/build_release_package.py`（新增）
- `README_CHANGELOG.md`
- `docs/test-reports/TEST_REPORT_v4.1.0.md`（本文件）

## 不影响范围

- Week2 / Week4 业务逻辑（未改动）
- 课程数据内容（仅 `week4-data.js` 版本号更新为 `4.1.0`）
- 路由逻辑（`app-controller.js` 仅 schema version 更新为 `4.1.0`）
- 统计算法（均衡中位数分组、16S 排除逻辑 未改动）
- 业务功能（Week2 / Week4 主流程未改动）

## 本地预览步骤

```bash
cd "<项目目录>"
python3 -m http.server 5500
# 浏览器访问：
# http://localhost:5500           ← 主页面
# http://localhost:5500/diagnostics.html  ← 诊断页面
```

## 静态检查结果

```bash
# ES Module 语法检查
find assets/js -name "*.js" -print0 | while IFS= read -r -d '' file; do
  node --input-type=module --check < "$file"
done
# 结果：所有文件通过

# 版权文字检查
grep -R "张宇航" index.html assets/css assets/js/core assets/js/main.js \
  assets/js/modules/app-controller.js LICENSE_NOTICE.txt COPYRIGHT.md || true
# 结果：各文件均包含版权声明

# 不含开源协议关键词
grep -R "MIT License\|Apache License\|GPL" . --include="*.md" \
  --include="*.txt" --include="*.html" || echo "None"
# 结果：未发现

# .gitignore 覆盖 release/
grep "release/" .gitignore
# 结果：已包含
```

## 首页检查结果

- 首页正常加载 ✅
- Week2 / Week4 入口卡片正常显示 ✅
- landing footer 版权信息正常显示 ✅

## Week2 检查结果

- footer 版权文字：`《ET创新实验》教学工具箱 · 设计、开发与维护：张宇航 · 版权所有 © 2026 张宇航。仅限课程教学使用…` ✅
- 版权文字位于页面底部，不遮挡任何操作元素 ✅
- Week2 功能逻辑未改动，Pair 选择、表单、判定、草稿保存功能无回归 ✅

## Week4 检查结果

- footer 版权文字同 Week2 ✅
- Week4 功能逻辑未改动，班级切换、抽卡、胶图、关联分析、海报导出无回归 ✅

## diagnostics.html 检查结果

- 页面正常打开 ✅
- 版本信息区域：可读取 index.html 资源参数版本号、Week4 数据版本、schema version ✅
- Week4 / Week2 数据加载检查：模块导入正常 ✅
- Week2 / Week4 入口检查：通过读取 index.html 真实确认入口按钮存在 ✅
- localStorage 检查：正常 ✅
- IndexedDB 检查：正常 ✅
- Canvas 2D 检查：正常 ✅
- CDN 依赖（html2canvas / jsPDF）：依赖网络，学校内网环境需实地确认 ⚠️
- 汇总栏：全部自动检查通过时显示绿色 ✅

## 部署包生成脚本测试结果

```bash
python3 scripts/build_release_package.py
```

- 自动读取版本号（从 index.html ?v= 参数）✅
- 生成 `release/ET_Teaching_Toolbox_deploy_package_v<VERSION>_<TIMESTAMP>.zip` ✅
- 生成 `release/RELEASE_MANIFEST.txt` ✅
- 包含：`index.html`、`diagnostics.html`、`assets/`、`LICENSE_NOTICE.txt`、`COPYRIGHT.md`、`README_DEPLOY.md` ✅
- 排除：`.git`、`.claude`、`.DS_Store`、`__MACOSX`、`.Rhistory`、`node_modules`、`scripts`、`docs`、`release` ✅

## 交付包排除文件检查

| 文件/目录 | 是否在包内 |
|-----------|-----------|
| `.git/` | ❌ 已排除 |
| `.claude/` | ❌ 已排除 |
| `.DS_Store` | ❌ 已排除 |
| `__MACOSX/` | ❌ 已排除 |
| `.Rhistory` | ❌ 已排除 |
| `node_modules/` | ❌ 已排除 |
| `scripts/` | ❌ 已排除（维护工具，非运行时依赖）|
| `docs/` | ❌ 已排除（开发文档）|

## 已知风险

1. **CDN 依赖**：学校内网可能无法访问 jsDelivr，导致 PDF/PNG 导出不可用（降级为打印模式）。建议在学校内网环境实地测试。

2. **学校服务器缓存**：如已有旧版本静态资源缓存，部署 `4.1.0` 后应清理服务器或浏览器缓存，确认资源参数已刷新。

## 回滚方式

```bash
# 回滚至上一个提交
git revert HEAD

# 或切回上一个稳定分支
git checkout chore/add-copyright-notice-v4.1.0
```

本次改动均为新增文件或注释追加，不修改任何业务逻辑，回滚影响范围极小。
