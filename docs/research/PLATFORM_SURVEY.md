# 平台选型调研（PLATFORM_SURVEY）

查询日期：2026-12-13。**只读调研**：没有安装任何东西，没有拉取任何镜像，没有启动任何容器。
唯一的 Docker 调用是 `docker manifest inspect`（只读的注册表查询）。
版本、许可证、提交哈希、翻译统计、字段名都是当天实际查到的结果，方法见文末。

## 0. 结论（按判定规则机械得出）

判定规则（`HANDOFF_DOUBAO.md` §4）：F2、F3、F4 全部通过 → 选 **Frappe LMS**，路线 ③（松耦合）；
任一不通过 → 选 Moodle。F1 / F5 / F6 只记录，不影响选择。

| 项 | 结果 | 是否影响判定 |
| --- | --- | --- |
| F1 arm64 | 三个镜像都有 `linux/arm64`，不需要 Rosetta | 只记录 |
| F2 课时放外链 | **通过**：课时正文能放链接；任意 iframe 不被允许（会被降级成链接） | 判定项 |
| F3 作业批改 | **通过**：教师能看到学员上传的文件、给通过/不通过、写评语 | 判定项 |
| F4 角色与批次 | **通过**：有 LMS Student / Course Creator / Batch Evaluator / Moderator 角色，有批次，学员可自助报名 | 判定项 |
| F5 中文 | `zh.po` 1387 条已译、2261 条未译（38.0%） | 只记录 |
| F6 界面 | 官方截图是单页应用式的现代界面（见 F6） | 只记录 |

**结论：选 Frappe LMS，路线 ③。** 由此带来一条对后续步骤的硬约束：
**我们的静态工具只能以"链接"嵌进课时，不能用 iframe**（见 F2 的证据）。

## 1. 合格教学平台的最少模块 → Frappe LMS 的对应物

| 模块 | Frappe LMS 里的对应物 | 证据（仓库内相对路径，v16.7.0） |
| --- | --- | --- |
| 账号与角色 | `LMS Student`（新用户自动获得）、`Course Creator`、`Batch Evaluator`、`Moderator` | `lms/lms/user.py`、`lms/hooks.py` |
| 课程内容 | `LMS Course` > `Course Chapter` > `Course Lesson`（三级） | `lms/lms/doctype/lms_course`、`course_chapter`、`course_lesson` |
| 作业提交与批改 | `LMS Assignment` + `LMS Assignment Submission` | `lms/lms/doctype/lms_assignment*`、`frontend/src/components/Assignment.vue` |
| 测验 | `LMS Quiz` + `LMS Question`（Choices / User Input / Open Ended，可多选） | `lms/lms/doctype/lms_quiz`、`lms_question` |
| 成绩册 | 作业只有"通过 / 不通过 / 未批改"，测验有分数与通过百分比；**没有统一的成绩册页面（未验证是否有报表）** | `lms_assignment_submission.json` 的 `status` 选项、`lms_quiz.json` 的 `passing_percentage` |
| 公告与讨论 | 未验证（本次没有查） | — |
| 学习分析 | 侧栏有 Statistics 入口（截图可见）；细节未验证 | `.github/hero.png` |
| 管理后台 | Frappe 自带 Desk（`/app`） | Frappe 框架 |
| 隐私与审计 | 未验证 | — |
| 集成（LTI / 单点登录） | 未验证（本次没有查 Frappe 的 LTI 支持） | — |

## 2. Frappe LMS 实查（F1–F6）

对象：`frappe/lms` tag **v16.7.0**（2026-12-09 发布），提交 `52b8c8c6e5e3193d9339d6cb43700131ddf14b83`，
许可证 AGPL-3.0（仓库 `license.txt`）。用 codeload 的 tag 压缩包解到 `.cache/vendor/` 只读查看
（压缩包 46 MB，解包 77 MB；未执行其中任何脚本）。

### F1 arm64 —— 三个镜像都有 arm64

`docker/docker-compose.yml` 用到的镜像：`mariadb:10.8`、`redis:alpine`、`frappe/bench:latest`。

**本机直连 `registry-1.docker.io` 被重置（连接被拒）**，所以改用两个互相独立的 Docker Hub 镜像站做
`docker manifest inspect`（只读），并比对两边的平台清单摘要：

| 镜像 | 平台清单里的架构 | 两个镜像站给出的 amd64 / arm64 摘要是否一致 |
| --- | --- | --- |
| `mariadb:10.8` | amd64、arm64、ppc64le、s390x | 一致 |
| `redis:alpine` | amd64、arm64、arm、386、ppc64le、riscv64、s390x | 一致 |
| `frappe/bench:latest` | amd64、arm64 | 一致 |

结论：**不需要 `platform: linux/amd64`，不需要 Rosetta。** 镜像站只用于查询与后续拉取，
两边摘要一致说明拿到的是同一份清单；**没有**从 Docker Hub 官方源核对过摘要（网络不通）。

### F2 课时能否放 iframe 或外链 —— 通过（只能放链接）

- 课时正文是 EditorJS 的 JSON（`Course Lesson.body` 是 Markdown Editor 字段）。
- 块类型（`frontend/src/utils/index.js` 的 `getEditorTools`）：`header`、`list`、`upload`、`table`、
  `quiz`、`assignment`、`program`、`markdown`、`image`、`paragraph`、`codeBox`、`embed`、`stub`。
- 行内工具栏（`INLINE_TOOLBAR_ORDER`）含 EditorJS 内置的 **`link`**；`frontend/src/directives/safeHtmlLevels.ts`
  的注释明确写着"EditorJS 的 link 工具产出裸 `<a href>`"，渲染时统一加 `target="_blank"` 与
  `rel="noopener noreferrer"`。**所以课时里放外链可用。**
- **iframe 不行**：同一文件的注释写"没有任何一档允许 `<iframe>`"，渲染时会把 `<iframe>` 换成指向
  `src` 的链接；`embed` 块只支持白名单里的服务（YouTube、Vimeo、Cloudflare Stream、Bunny Stream、
  CodePen、Aparat、GitHub、Google Slides/Drive/Docs/Sheets、CodeSandbox）。
- 结论：F2 **通过**（判定标准是"能放链接即通过"），但**我们的 Week2 / 海报页面只能用链接嵌入**。
- 附带发现：`Course Lesson` 另有 `youtube` 字段，SCORM 章节用 iframe 承载课件包（需要 SCORM 包，不是普通网页）。

### F3 作业：教师能否看到文件、打分、写评语 —— 通过

`LMS Assignment`（`lms/lms/doctype/lms_assignment/lms_assignment.json`）：
`title`、`question`（Text Editor，必填）、`type`（Document / PDF / URL / Image / Text / Audio / Video，必填）、
`course`、`grade_assignment`、`enable_scheduling` + 起止时间。

`LMS Assignment Submission`（`lms_assignment_submission.json`，命名 `ASG-SUB-#####`）：
`assignment`、`member`、`assignment_attachment`（Attach，非 URL/Text 类型时必填）、`answer`、
`status`（**Pass / Fail / Not Graded / Not Applicable**，默认 Not Graded）、`comments`（Text Editor）、
`evaluator`、`lesson`、`course`。写权限角色：System Manager、Moderator、Batch Evaluator、Course Creator；
`LMS Student` 只能创建并改自己的（`if_owner`）。

前端：`frontend/src/pages/AssignmentSubmissions.vue` 是教师/版主的提交列表（成员、作业、提交时间、状态徽章，
可按作业/成员/状态筛选）；`frontend/src/components/Assignment.vue` 里有附件链接（`data-testid="assignment-attachment"`）、
"Comments by Evaluator" 以及 **Grading 面板**（状态下拉 + Comments 编辑框）。

结论：F3 **通过**。注意批改是"通过/不通过 + 评语"，**没有百分制分数**。

### F4 角色与批次、学员能否自助报名 —— 通过

- 角色：仓库里没有叫 `Instructor` 的角色，等价角色是 `Course Creator`（建课）、`Batch Evaluator`（批改）、
  `Moderator`（管理）；学员角色是 `LMS Student`，`lms/lms/user.py` 在新用户上自动 `append_roles("LMS Student")`。
  `lms/hooks.py` 的 `_invitable_roles` 列出这四个角色。
- 批次：`LMS Batch`（`courses`、`instructors`、`published`、`seat_count`、`start_date`/`end_date`、
  `allow_self_enrollment`、`certification`、`timetable` 等字段）；报名记录在 `LMS Batch Enrollment`。
- 自助报名：`frontend/src/pages/Batches/components/BatchOverlay.vue` 在
  `allow_self_enrollment && hasSeatsLeft && accept_enrollments` 时显示"Enroll Now"按钮；
  `lms_batch_enrollment.py` 的 `validate_self_enrollment` 对"自己报自己"放行的正是这两种情况。
  批次页面是公开路由，**可以发链接让学员自己报名**。

结论：F4 **通过**。

### F5 中文翻译完成率 —— 只记录

`msgfmt --statistics -o /dev/null`（本机有 GNU gettext）：

| 文件 | 已译 | 未译 | 完成率 |
| --- | --- | --- | --- |
| `lms/locale/zh.po` | 1387 | 2261 | 38.0% |
| `lms/locale/zh_TW.po` | 1816 | 1832 | 49.8% |

没有 fuzzy 条目。**这意味着中文界面会有大量英文残留**，演示时要在截图里如实呈现（E5 的 P6）。

### F6 界面 —— 只记录

官方 README 的截图在 `.github/`：`hero.png`、`batch.png`、`quiz.png`、`certificate.png`。
我实际打开看了两张：

- `hero.png`（课时页）：单页应用布局——左侧导航（Courses、Programs、Batches、Certified Participants、
  Jobs、Statistics、Notifications、Quizzes），中间是课时正文（视频 + 文字），右侧是章节目录，
  已完成课时带勾，顶部有"22% completed"进度条。
- `quiz.png`（测验页）：题干卡片 + 单选选项 + "Check"按钮 + 右侧"1 Mark"，顶部提示
  "This quiz consists of 10 questions. You will have to get 100% correct answers in order to pass the quiz."

记录为**现代**（不是 Moodle 那种传统表格界面）。`batch.png` 与 `certificate.png` **未打开查看**。

### 附带查到的部署事实（给 E5 用）

- `docker/init.sh`：容器里 `bench init` → `bench get-app payments` → `bench get-app lms` →
  `bench new-site lms.localhost --admin-password admin` → 安装两个 app → `bench start`。端口 8000（Web）、9000。
- `docker-installation.md`：首次访问 `http://localhost:8000/` 走安装向导，用 `Administrator` / `admin` 登录；
  演示数据由安装向导创建，也可以随时用
  `bench --site lms.localhost execute lms.demo.demo_data.create_demo_data` 重建。
- 演示数据脚本在 `lms/demo/demo_data.py`，创建示例课程、讲师、学员、课时、测验与进度记录。

## 3. 其他候选（各一行；只核实"未验证"项）

| 候选 | 版本 / 最近发布 | 许可证 | 本次核实结果 |
| --- | --- | --- | --- |
| Moodle | tag `v5.3.2`（仓库没有 GitHub Release，版本取 tag；发布日期未验证） | GPL-3.0 | **LTI 1.3 属实**：官方文档 `docs.moodle.org` 的 "Publish as LTI tool" 写明 Moodle 4.0 起支持 LTI 1.3 / LTI Advantage（Core + Assignment and Grade Services + Names and Role Provisioning + Deep Linking）。界面传统（README 截图未逐张看，仅按交接文件的既有结论记录）。仓库体积 1,014,424 KB |
| Open edX | 仓库 Release 停在 2015 年的 `named-release/birch`，日常按分支发布（当前版本号未验证） | AGPL-3.0 | **LTI Advantage Complete 属实**：1EdTech 产品目录列出 vTeak（2025-12-01）与 vUlmo（2025-12-03）"LTI Advantage Complete"有效；Open edX 文档另有 Verawood 通过（2026-07-03）。体量 2,348,815 KB，不适合笔记本演示 |
| Canvas | `master` 最后提交 2026-04-30；最新带日期 tag `release/2026-05-20.143` | AGPL-3.0 | **与交接文件一致**（公开仓库与官方 2026-11-21 发布说明不一致的原因仍未核实）。不适合做底座 |
| Chamilo | v3.0.2（2026-11-03） | GPL-3.0 | 许可证与版本已核实；体量 1,739,012 KB。没有理由替换默认项 |
| ClassroomIO | v1.0.3（2026-12-07） | AGPL-3.0 | 仓库自述为"AI-native Customer Education Platform that helps companies teach, train and certify customers"，**面向企业客户教育**，默认排除成立 |

## 4. 三条路线

### ① 从零自建全栈（不推荐）

- 工作量（粗估）：账号与权限、课程与章节、作业上传与批改、测验、成绩、文件存储、通知、
  管理后台——按"能演示"的标准也要数周；按"能真用"的标准是月级。
- 风险：把时间花在与教学无关的基础设施上，HR 看到的是一个半成品。
- 与现有代码的关系：现有静态站要重写成前后端应用，`app-controller.js` 的 7000 行基本作废。
- 托管与隐私：全部自控，但要自己承担鉴权、文件权限、数据备份；真实学生数据一旦进来，责任全在作者。

### ② 在 LMS 里做原生模块（不推荐）

- 工作量（粗估）：把 Week2 与海报工具改成 Frappe 的 DocType + 前端页面（Vue + frappe-ui），并对接作业与测验。
  估计是"重写"而不是"移植"。
- 风险：**AGPL-3.0 会传染**——我们的模块只要和 Frappe LMS 的代码一起分发/对外提供服务，
  就要以 AGPL 发布；作者要保留 MIT 就不成立。（实查：AGPL 的是 LMS 应用本身；它依赖的
  Frappe Framework 在 2026-12-13 的 `develop` 分支上是 MIT，`pyproject.toml` 写 `license = "MIT"`。）
- 与现有代码的关系：现有纯静态站与 12 种海报排版、导出回归测试全部要重做。
- 托管与隐私：演示必须连同 LMS 一起跑；对外托管会触发 AGPL 的网络条款。

### ③ 松耦合（推荐，已由判定规则选定）

- 做法：LMS 当底座，海报与引物保持**独立静态工具**，在课时里放**链接**；学生把海报导出的 PDF
  作为作业附件上传。
- 工作量（粗估）：课程内容与种子脚本（原创科普短文 + 演示数据）+ 一份 compose 文件 + 截图脚本，
  一天量级；我们的静态站只改引用地址，不改功能。
- 风险：iframe 不可用（已实测），所以"在课程页里直接操作工具"做不到，只能跳转到工具页再回来；
  中文界面只有 38% 已译，截图里会有英文残留。
- 与现有代码的关系：**不动**现有静态站的架构，E8 的模块拆分照常进行；两边只靠 URL 相连。
- 托管与隐私：演示只在本地跑，不对外托管，不触发 AGPL 的网络条款；仓库里只放 compose 文件、
  种子脚本和 `.env.example`，**不复制 LMS 代码**。

## 5. 未验证

- Frappe LMS 是否支持 LTI 1.3、是否有统一成绩册、公告与讨论怎么实现（本次没查）。
- Moodle v5.3.2 的发布日期；Open edX 当前版本号。
- 从 Docker Hub 官方源核对镜像摘要（`registry-1.docker.io` 在本机不可达）。
- `batch.png`、`certificate.png` 两张官方截图没有打开看。
- 三个镜像的 arm64 变体能否真的跑起来（只查了清单，E5 实跑）。
- Frappe LMS 在 8 GiB 虚拟机里的实际内存占用。
- 中文界面在课程页与作业页的实际观感（E5 的 P6）。

## 6. 查询方法

- 仓库内容：codeload 的 tag 压缩包（`https://codeload.github.com/frappe/lms/tar.gz/refs/tags/v16.7.0`），
  解到 `.cache/vendor/`，只读。tag 指向的提交用 `gh api repos/frappe/lms/git/ref/tags/v16.7.0` 查。
  （`git clone` 与 `raw.githubusercontent.com` 在本机超时，codeload 可用。）
- 字段与权限：直接读 `lms/lms/doctype/<名>/<名>.json`。
- 块类型与 iframe 策略：读 `frontend/src/utils/index.js`、`frontend/src/directives/safeHtmlLevels.ts`。
- 翻译统计：`msgfmt --statistics -o /dev/null lms/locale/zh*.po`。
- 镜像架构：`docker --context colima-omicsflow manifest inspect <镜像>`（只读），
  因官方源不可达改用两个镜像站，并比对平台清单摘要。
- 其他候选：`gh api repos/<owner>/<repo>`、`<...>/releases/latest`、`<...>/tags`、`<...>/commits`；
  LTI 说法查官方文档与 1EdTech 产品目录。
