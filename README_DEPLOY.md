# 《ET创新实验》教学工具箱 · 部署说明

版本：v4.4.0
开发者：张宇航  
用途：《ET创新实验》课程教学

---

## 项目简介

本项目是一个纯前端静态网页应用，无需服务器端运行时，无数据库，无后端接口。所有学生数据在浏览器本地处理，不上传至服务器。

功能模块：
- **Week2**：NCBI Primer-BLAST 引物验证练习
- **Week4**：人体口腔菌群特征探究海报生成器
- **学生提交包导出**：Week4 学生端本地生成标准提交包，不上传服务器

---

## 部署方式

部署产物有两条路，按场景选：

| 产物 | 怎么来 | 适合 |
| --- | --- | --- |
| `dist/` | `npm run build`（Vite 8.4.2，需要 Node.js 22 及以上） | GitHub Pages、任意子目录、想用内容哈希做缓存 |
| 发布包 zip | `python3 scripts/build_release_package.py`（不需要构建） | 学校 Web 服务器；直接打包源码树，页面以原生 ES 模块运行 |

两条路的内容一致：六个页面、`assets/`（含自托管的 `assets/vendor/` 导出库与许可证文本）、
`LICENSE`、`LICENSE_NOTICE.txt`。`dist/` 与 `release/` 都不入库。

### 方式一：学校 Web 服务器部署（推荐）

将 `dist/`（或发布包）解压至 Web 服务器的静态文件目录，通过 HTTP/HTTPS 访问 `index.html` 即可。

```
http://your-server/et-teaching-toolbox/index.html
```

无需 Node.js、PHP、Python 等服务端环境。仅需能够提供静态文件服务的 Web 服务器（Nginx / Apache / IIS 均可）。

### 方式二：本地预览

```bash
# 进入项目目录
cd ET_Teaching_Toolbox

# Python 3（推荐）
python3 -m http.server 5500

# 然后访问
open http://localhost:5500
```

> ⚠️ 请勿直接双击 index.html 用 file:// 协议打开，部分 ES Module 功能在 file:// 下无法正常运行。

---

## 发布包类型

运行 `python3 scripts/build_release_package.py` 会生成两类包。脚本直接打包源码树（**不经过
Vite 构建**），页面以原生 ES 模块运行，所以不需要 Node.js；需要构建产物时用 `npm run build`
出的 `dist/`。

| 包类型 | 用途 | 是否包含维护工具 |
|--------|------|----------------|
| `student-deploy-package` | 正式学生教学部署包 | 不含 `admin.html`、`teacher-review.html`、`diagnostics.html`、`maintainer.html`、`student-preview.html` 及其专用 JS/CSS |
| `maintainer-toolkit-package` | 维护者本地审核、诊断和数据生成 | 含 `maintainer.html`、`student-preview.html`、`admin.html`、`teacher-review.html`、`diagnostics.html` 和说明文档 |

正式学生服务器部署时请使用 `student-deploy-package`。维护者工具包仅供教师/助教或维护者本地使用，不应作为学生访问入口发布。

### 维护者站点推荐入口

将维护者工具包部署到独立站点后，给教师/助教的链接建议为：

```
https://your-maintainer-site.netlify.app/maintainer.html
```

`maintainer.html` 是维护者专属控制台，内含三个工具按钮（数据管理、提交汇总、系统诊断）和学生端预览入口，教师无需记忆具体页面路径。

## 学生部署包所需文件

```
ET_Teaching_Toolbox/
├── index.html                    ← 主入口
├── assets/
│   ├── css/                      ← 全部 CSS 文件
│   ├── vendor/                   ← 自托管的导出库与许可证（html2canvas / jsPDF / JSZip / SheetJS）
│   └── js/
│       ├── main.js
│       ├── core/                 ← 核心工具模块
│       ├── data/                 ← 课程数据
│       └── modules/              ← Week2 / Week4 模块
├── LICENSE
├── LICENSE_NOTICE.txt
├── COPYRIGHT.md
└── README_DEPLOY.md
```

---

## 不应包含在交付包中的文件

| 文件/目录 | 原因 |
|-----------|------|
| `.git/` | 版本控制历史，不应对外交付 |
| `.claude/` | 开发工具配置，不应对外交付 |
| `.DS_Store` / `__MACOSX/` | macOS 系统文件 |
| `.Rhistory` / `.RData` | 本地 R 会话文件 |
| `node_modules/` | 只放本地开发和测试用的依赖（本地服务器、浏览器自动化测试）。网站运行不依赖它，不应部署 |
| `scripts/` | 开发工具脚本，非运行时所需 |
| `docs/` | 开发文档，非运行时所需 |
| `release/` | 生成的打包临时目录 |
| `*.tmp` / `*.bak` | 临时文件 |

---

## 本地预览方法

网站是纯静态文件，任何静态服务器都可以。首次使用 npm 方式前先运行一次 `npm install`
（需要 Node.js 22 及更高版本；`npm run build` 用的 Vite 8 在 Node 20 上会失败）。

```bash
# 方式 1：npm（仓库已带本地服务器依赖，会自动打开浏览器）
npm start

# 方式 2：Python 3
python3 -m http.server 5500

# 方式 3：Node http-server（如已全局安装）
npx http-server . -p 5500

# 方式 4：预览构建产物 dist/
npm run build && npx http-server dist -p 5500

# 访问地址
http://localhost:5500
```

按 GitHub Pages 的子路径（`/et-teaching-toolbox/`）跑一遍冒烟：`npm run test:e2e:pages`
（会先构建，再起 `scripts/serve_subpath.mjs` 并跑 `tests/e2e-pages/`）。

公开仓库使用合成示例数据。运行测试和重新生成数据的命令见 `package.json` 的 `scripts`（`npm test`、`npm run test:python`、`npm run privacy`）。

---

## 学校服务器部署注意事项

1. **Web 服务器配置**：确保服务器正确处理 `.js` 文件的 MIME 类型为 `application/javascript`，否则 ES Module 无法加载。

2. **路径配置**：所有资源使用相对路径，部署在任意子目录均可。不需要修改任何代码。

3. **HTTPS**：推荐使用 HTTPS 访问。HTTP 下所有功能均可正常使用，但无法使用部分现代 Web API（如 Clipboard API）。

4. **导出依赖**：Week4 导出与提交包用到的 `html2canvas@1.4.1`、`jspdf@2.5.1`、`JSZip@3.10.1`，
   以及教师端的 `SheetJS@0.18.5`，都已随仓库自托管在 `assets/vendor/`（带 `integrity` 校验），
   页面不请求任何站外地址，学校内网也能用。文件缺失时 PDF 导出自动降级为浏览器打印模式，
   PNG 导出不可用，提交包改为逐文件下载。

5. **跨域配置**：本项目无跨域请求，无需特殊 CORS 配置。

6. **缓存配置**：部署 `dist/` 时资源文件名带内容哈希，可设置较长缓存时间；直接部署源码树时，
   资源通过查询参数（`?v=4.4.0`）做版本控制。

---

## 浏览器兼容建议

| 浏览器 | 最低版本 | 说明 |
|--------|----------|------|
| Chrome | 90+ | 推荐，完整支持 |
| Edge | 90+ | 完整支持 |
| Firefox | 90+ | 完整支持 |
| Safari | 14+ | 完整支持 |
| 微信内置浏览器 | — | 不推荐，部分功能受限 |
| IE | — | 不支持 |

课堂使用推荐 Chrome 或 Edge 最新版本。

---

## 部署后验收清单

完成部署后，请按以下步骤在浏览器中验证：

### 基本功能
- [ ] 访问 `index.html`，首页正常显示，两个课程入口卡片可见
- [ ] 点击"进入 Week2"，Week2 页面正常加载
- [ ] 点击"返回周次选择"，返回首页
- [ ] 点击"进入 Week4"，Week4 页面正常加载
- [ ] 点击"返回周次选择"，返回首页
- [ ] URL hash 切换（直接访问 `#week2` / `#week4`）正常

### Week2 功能
- [ ] Pair 选择按钮正常
- [ ] 表单输入、判定和提示正常
- [ ] 草稿保存与恢复正常
- [ ] 导出功能正常

### Week4 功能
- [ ] 班级切换正常
- [ ] 组号与匿名编码选择正常
- [ ] 抽卡揭晓正常
- [ ] 第 4 步单题图正常
- [ ] 第 5 步关联分析正常
- [ ] 海报预览正常
- [ ] PDF/PNG 导出正常（或打印降级正常）

### 版权
- [ ] 页面 footer 版权信息正常显示

### 浏览器控制台
- [ ] 控制台无红色 Error 报错

---

## 常见问题

**Q：访问页面空白或报 CORS 错误？**  
A：请使用 HTTP 服务器访问，不要用 `file://` 协议直接打开 HTML 文件。

**Q：PDF 导出按钮点击无反应？**  
A：可能是 `assets/vendor/` 下的导出库没加载成功（文件缺失或被服务器拦截）。确认
`assets/vendor/html2canvas-1.4.1.min.js` 与 `assets/vendor/jspdf-2.5.1.umd.min.js` 能直接访问；
加载不了时页面会退回浏览器打印兜底。

**Q：数据是否会上传至服务器？**  
A：不会。所有数据仅存储在学生自己的浏览器 localStorage 和 IndexedDB 中，不经过任何网络传输。

**Q：更换服务器后数据会丢失吗？**  
A：学生的草稿数据保存在浏览器本地，与服务器地址绑定。更换域名/IP 后，旧数据需要重新录入或通过导出功能迁移。

---

## 许可证

本项目版权所有 © 2026 Zhang Yuhang (张宇航)，基于 MIT 许可证开源。

你可以自由使用、修改、分发和用于其他课程，条件是在副本中保留版权声明和许可证全文。许可证全文见项目根目录的 `LICENSE`，简要说明见 `LICENSE_NOTICE.txt`。

---

## 教师端数据管理工具（admin.html）

### 访问方式

```
http://your-server/et-teaching-toolbox/admin.html
```

本地预览：`http://localhost:5500/admin.html`

`admin.html` 是教师/助教本地数据生成工具，不是线上后台管理系统。它不会直接修改线上网站数据，不提供“保存到服务器”“一键发布”“自动部署”功能。生成的 `data.generated.js`、`data.generated.json`、`IMPORT_REPORT_*` 和 `COMPATIBILITY_REPORT_*` 需要维护者审核后再手动部署。

正式学生部署包默认不包含 `admin.html`；如需使用，请从 `maintainer-toolkit-package` 中本地打开。

### Demo 数据

`docs/demo-data/` 提供由当前 `week4-data.js` 回填生成的演示文件。公开仓库中的 `week4-data.js` 是合成示例数据（见 `scripts/generate_synthetic_week4.py`），所以这三个文件也只含合成样本：

| 文件 | 用途 |
|------|------|
| `admin_demo_from_current_week4_data.xlsx` | 可上传至 `admin.html` 的 Excel demo，覆盖 `week4-data.js` 里的全部班级（当前为示例班A–D） |
| `admin_demo_from_current_week4_data.json` | 同一 demo 数据的 JSON 版本 |
| `data.generated.demo.js` | demo 生成数据，可用于临时替换 `assets/js/data/week4-data.js` 做兼容性回归 |

如数据结构更新，可运行（需要 `openpyxl`）：

```bash
python3 scripts/generate_admin_demo_data.py
```

CI 用下面的命令确认入库的演示文件与生成器输出一致：

```bash
python3 scripts/generate_admin_demo_data.py --check
```

### 跨年度兼容说明

admin 工具会保留 `datasetId`、`datasetVersion`、`courseYear`、`compatibleGroup`，并在题目、指标、菌种配置中保留 conceptId、数据类型、检测方法、阴阳性规则和合并策略。`COMPATIBILITY_REPORT_*` 会按变量标记 `direct_merge`、`manual_confirm` 或 `never_merge`。

第一版不会自动合并跨年度数据，也不会改造 Week4 学生端分析界面。默认建议只分析当前导入数据集；只有报告中标记为 `direct_merge` 的变量适合进入后续兼容数据集合并。

---

## 教师离线汇总工具（teacher-review.html）

### 访问方式

```
http://your-server/et-teaching-toolbox/teacher-review.html
```

`teacher-review.html` 仅包含在维护者工具包中。它支持教师/助教在浏览器本地上传多个学生提交包 zip 或 `workspace.json`，生成提交汇总表、错误/警告列表、CSV 汇总表和 `REVIEW_REPORT_*`。本工具不上传服务器，不保存数据库，也不在线收作业。

### 第三方依赖

admin.html 依赖 **SheetJS v0.18.5**（用于 Excel 解析与模板生成），已随仓库自托管：

```
assets/vendor/xlsx-0.18.5.full.min.js
```

**Apache License 2.0**，不需要服务端支持，纯前端运行，断网也能用。页面引用带 `integrity` 校验；
版本按已定决定不升级。许可证全文在 `assets/vendor/xlsx-0.18.5.LICENSE.txt`，登记与校验记录见
`docs/THIRD_PARTY.md`。

### 安全说明

- 所有上传文件仅在本地浏览器处理，不上传服务器
- 不执行 Excel 中任何宏
- 不使用 eval 执行自定义公式
- 所有用户数据在渲染前经过 HTML 转义
