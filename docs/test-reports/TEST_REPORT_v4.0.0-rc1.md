# TEST_REPORT_v4.0.0-rc1

## 重构目标

- 将纯前端教学网站整理为可维护的 `assets/css` 与 `assets/js` 目录结构。
- 保持静态部署方式，不引入后端、React/Vue 或复杂构建工具。
- 保留 v3.24.0 的 Week4 均衡中位数分组与原始数据概览功能。
- 降低后续迭代维护成本，同时不改变学生端主要流程。

## 新目录结构

```text
project-root/
  index.html
  README_CHANGELOG.md
  TEST_REPORT_v3.24.0.md
  TEST_REPORT_v4.0.0-rc1.md
  assets/
    css/
      base.css
      layout.css
      components.css
      week2.css
      week4.css
      poster.css
      raw-data-modal.css
    js/
      main.js
      core/
        dom.js
        storage.js
        stats.js
        random.js
        export.js
      data/
        week2-data.js
        week4-data.js
      modules/
        app-controller.js
        router.js
        week2/
          week2-controller.js
          week2-render.js
          week2-evaluate.js
          week2-export.js
        week4/
          week4-controller.js
          week4-data-access.js
          week4-lottery.js
          week4-charts.js
          week4-association.js
          week4-gel.js
          week4-poster.js
          week4-raw-data.js
          week4-draft.js
```

## 文件迁移映射

| 旧文件 | 新文件 |
| --- | --- |
| `data.js` | `assets/js/data/week4-data.js`、`assets/js/data/week2-data.js` |
| `app.js` | `assets/js/modules/app-controller.js`、`assets/js/main.js`、`assets/js/core/*`、`assets/js/modules/week2/*`、`assets/js/modules/week4/*` |
| `style.css` | `assets/css/base.css`、`assets/css/week4.css`、`assets/css/poster.css`、`assets/css/raw-data-modal.css`、`assets/css/components.css`、`assets/css/layout.css`、`assets/css/week2.css` |
| `index.html` 旧资源引用 | `assets/css/*.css?v=4.0.0-rc1`、`assets/js/main.js?v=4.0.0-rc1` |

## 静态检查

执行：

```bash
node --check assets/js/main.js
find assets/js -name "*.js" -print -exec node --check {} \;
```

预期：

- 所有新增 JS 文件通过语法检查。
- `assets/js/modules/app-controller.js` 通过语法检查。

## 手动测试流程

1. 在项目根目录运行 `python3 -m http.server 5502`。
2. 访问 `http://localhost:5502`。
3. 确认首页显示 Week2 / Week4 入口。
4. 进入 Week2，检查引物案例切换、输入、判定、复制和导出入口。
5. 返回首页，进入 Week4。
6. 切换 示例班A、示例班B、示例班C，检查组号、匿名编码、组内序号联动。
7. 完成抽卡揭晓，检查第 4 步图表、第 5 步关联分析。
8. 打开“查看该变量原始数据”，检查变量说明、分布图、分组预览、样本表和当前匿名编码高亮。
9. 上传胶图，刷新并恢复草稿，检查 IndexedDB 胶图恢复。
10. 填写并提交 0/1 矩阵，检查保存恢复。
11. 生成海报预览，检查 PDF/PNG 导出入口。
12. 打开浏览器控制台，确认无明显资源加载错误或运行错误。

## 回归测试清单

- 首页能打开。
- 能进入 Week2。
- Week2 引物验证功能正常。
- 能进入 Week4。
- 示例班A、示例班B、示例班C切换正常。
- 组号、匿名编码、组内序号联动正常。
- 抽卡揭晓正常。
- 第 4 步单题分布正常。
- 第 5 步关联分析正常。
- v3.24.0 均衡中位数分组保留。
- 三班合并 46 样本时高低组 23/23。
- 原始数据概览弹窗正常。
- 胶图上传和 IndexedDB 恢复正常。
- 0/1 矩阵保存恢复正常。
- 海报预览和导出正常。
- 控制台无明显报错。
