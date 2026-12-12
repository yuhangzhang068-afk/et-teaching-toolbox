# TEST_REPORT_v4.0.0-rc3

## 修改目标

- 为《ET创新实验》教学工具箱补充正式版权声明。
- 在学生页面 footer 中加入轻量版权信息，不干扰 Week2 / Week4 主流程。
- 在主要源码入口和数据文件中加入简洁版权注释。
- 将版本号从 `4.0.0-rc2` 升级到 `4.0.0-rc3`。

## 修改文件

- `COPYRIGHT.md`
- `index.html`
- `assets/css/base.css`
- `assets/js/main.js`
- `assets/js/data/week2-data.js`
- `assets/js/data/week4-data.js`
- `assets/js/modules/app-controller.js`
- `assets/js/modules/week2/*`
- `assets/js/modules/week4/*`
- `README_CHANGELOG.md`
- `docs/test-reports/TEST_REPORT_v4.0.0-rc3.md`

## 版权信息出现位置

- 根目录 `COPYRIGHT.md`：完整版权声明、使用范围和授权说明。
- `index.html` Week2 footer：`版权所有 © 2026 张宇航。保留所有权利。`
- `index.html` Week4 footer：`版权所有 © 2026 张宇航。保留所有权利。`
- `assets/js/main.js`：主入口文件顶部版权注释。
- `assets/js/modules/app-controller.js`：主控制器文件顶部版权注释。
- `assets/js/data/week2-data.js`：Week2 数据文件顶部版权注释。
- `assets/js/data/week4-data.js`：Week4 数据文件顶部版权注释。
- `assets/css/base.css`：主要 CSS 入口文件顶部版权注释。

## 静态检查结果

执行项：

```bash
find assets/js -name "*.js" -print0 | while IFS= read -r -d '' file; do
  echo "Checking $file"
  node --input-type=module --check < "$file"
done

grep -R "张宇航" -n index.html assets README_CHANGELOG.md COPYRIGHT.md docs/test-reports || true
grep -R "4.0.0-rc3" -n index.html assets README_CHANGELOG.md docs/test-reports || true
```

实际结果：

- 所有 JS 文件通过 ES Module 语法检查。
- 版权文字可在学生 footer、主要源码注释、维护记录、版权文件和测试报告中检索到。
- `index.html` 静态资源参数、Week4 数据版本、schema version 和维护文档均出现 `4.0.0-rc3`。
- `index.html` 与 `assets` 中未发现 `4.0.0-rc2` 残留。

## 手动检查清单

- 打开首页，确认 Week2 / Week4 入口仍正常。
- 进入 Week2，确认 footer 版权信息位于页面底部，不影响填写、判定、草稿和导出。
- 进入 Week4，确认 footer 版权信息位于页面底部，不影响班级切换、抽卡、胶图、关联分析和海报导出。
- 检查 `COPYRIGHT.md` 文案是否符合正式对外交付口径。
