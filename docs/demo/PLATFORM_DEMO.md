# 教学平台演示（Frappe LMS v16.7.0）

把本项目的两个静态工具（引物验证、海报生成）接进一个真实的开源 LMS，
让教师布置作业、收作业、批改，学生学文章与视频、做测验、交作业、看到自己的进度。

演示用的课程、人物、成绩、评语**全部是合成的**，不对应任何真实班级或真实样本。

- 截图：`docs/images/platform/`（13 张，导览见第 4 节）
- 走查脚本：`scripts/platform_walkthrough.mjs`（自动登录并截图）
- 种子脚本：`platform-demo/seed/seed_demo.py`（可重复运行；只清理课程讲师里非演示教师的行）
- 来源与许可证：`platform-demo/NOTICE.md`、`docs/THIRD_PARTY.md`

## 1. 演示里有什么

| 角色 | 能做什么 |
| --- | --- |
| 教师（演示教师） | 看课程目录与课程页、看作业提交列表、打开批改页给作业打分写评语、看测验提交 |
| 学员（演示学生 01–06） | 看课程与进度、读科普文章、看视频、做 5 题测验、打开海报工具、交海报 PDF、看批改结果 |
| 管理员 | 建站后的初始化（设置向导、演示数据） |

课程「ET 创新实验：引物验证与口腔菌群海报」：2 个章节、7 个课时、1 个测验、1 个作业。

课程简介列出三件可以量化的产出：完成 9 对引物特异性判定、生成一份含卡方检验的海报、提交一份 PDF 作业；简介里同时写明课程是演示用的示例课程，全部内容为原创短文与合成数据。讲师只有演示教师一人。

- 章节 1「引物验证」：科普文章 → 动手练习（外链到本项目的引物验证工具）→ 5 题小测验
- 章节 2「口腔菌群海报」：科普文章 → 视频 → 动手练习（外链到本项目的海报工具）→ 作业「上传你的海报 PDF」

## 2. 怎么起（从零复现）

前置条件：

- colima 的 `omicsflow` profile（aarch64 + Rosetta，8 GiB 内存，40 GiB 磁盘），Docker context 名为 `colima-omicsflow`
- Node 22，`npm install` 之后 `npm run browser:install`
- 能访问镜像站：`ghcr.nju.edu.cn`（基础镜像）、`registry.npmmirror.com`（构建时拉 npm 包）

```bash
# 1. 生成演示素材：3 份海报 PDF、课程封面 PNG、一段合成视频，写到 .cache/platform-demo/assets/
node scripts/make_demo_posters.mjs

# 2.（可选）准备环境变量；不建也能跑，compose 自带演示默认值
cp platform-demo/.env.example platform-demo/.env

# 3. 构建镜像：官方 ghcr.io/frappe/lms:v16.7.0 里只有框架，payments 与 lms 由 Dockerfile 补装
docker --context colima-omicsflow build --platform linux/amd64 \
  --build-arg NPM_REGISTRY=https://registry.npmmirror.com \
  -t et-lms-demo:v16.7.0 -f platform-demo/Dockerfile platform-demo

# 4. 起服务，等 create-site 跑完退出（看 docker compose ps -a 与 logs create-site）
docker --context colima-omicsflow compose -f platform-demo/docker-compose.yml up -d

# 5. 把素材与种子脚本拷进容器并跑种子（口令自选，记下来，第 3 节登录要用）
#    容器里 /tmp/demo-assets 要先建出来：docker cp 不会自动创建目标目录
DC="docker --context colima-omicsflow compose -f platform-demo/docker-compose.yml"
$DC exec -T -u root backend bash -lc "mkdir -p /tmp/demo-assets"
for f in .cache/platform-demo/assets/*; do $DC cp "$f" "backend:/tmp/demo-assets/$(basename "$f")"; done
$DC cp platform-demo/seed/seed_demo.py backend:/tmp/seed_demo.py
$DC exec -T -u root backend bash -lc "chmod a+r /tmp/seed_demo.py"
$DC exec -T -e DEMO_USER_PASSWORD=<演示口令> backend bash -lc \
  "cd /home/frappe/frappe-bench && ./env/bin/python /tmp/seed_demo.py"

# 6. 起本项目的静态工具（课时里的外链指向 5500 端口）
npm start

# 7. 自动走一遍并截图，写到 docs/images/platform/
DEMO_USER_PASSWORD=<演示口令> node scripts/platform_walkthrough.mjs
```

种子脚本跑完会打印一行 `SEED_SUMMARY {...}`，里面有课程、章节、课时、测验、作业、学员、提交的
内部名字；脚本可重复运行，已存在的对象按自然键跳过，不会删任何数据（唯一的例外是课程讲师子表里非演示教师的行会被移除：建站默认的 Administrator 账号会被 LMS 自动写进讲师列表）。

站点地址：<http://localhost:8080>（站点名固定为 `frontend`，不用改 hosts）。

## 3. 怎么登录

| 角色 | 账号 | 口令 |
| --- | --- | --- |
| 管理员 | `Administrator` | compose 里的 `ADMIN_PASSWORD`（演示默认 `admin`） |
| 演示教师 | `teacher.demo@example.com` | 跑种子时传的 `DEMO_USER_PASSWORD` |
| 演示学生 | `student01.demo@example.com` … `student06.demo@example.com` | 同上 |

口令只用于本机容器里的演示站点，站点不对外托管；`.env` 与 `.env.example` 不入库。
走查脚本会从环境变量或 `platform-demo/.env` 读 `DEMO_USER_PASSWORD`；没有的话只截教师视角
（并退回用管理员登录）。

## 4. 看什么（截图导览）

| 文件 | 视角与页面 | 看点 |
| --- | --- | --- |
| `01-course-list.png` | 教师 · 课程目录 | 中文界面、课程封面、7 课时 / 6 学员 |
| `02-course-detail.png` | 教师 · 课程页 | 概览 / 数据面板 / Course editor / 设置四个页签，2 章节 7 课时 |
| `03-assignment-submissions.png` | 教师 · 作业提交列表 | 3 份提交：通过 / 失败 / 未批改 |
| `04-grading.png` | 教师 · 批改页 | 学生交的 PDF 附件、等级下拉、评语 |
| `05-quiz-submissions.png` | 教师 · 测验提交 | 5/5 与 3/5 |
| `06-student-course-list.png` | 学员 · 课程目录 | 课程卡片上的进度条（72%） |
| `07-lesson-article.png` | 学员 · 文章课时 | 小标题、要点列表、提示框与直达工具的按钮，右侧章节目录与进度 |
| `08-lesson-quiz.png` | 学员 · 测验课时 | 5 题、60% 及格、不限时 |
| `09-lesson-poster-link.png` | 学员 · 动手课时 | 打开海报工具的外链 |
| `10-poster-tool.png` | 本项目静态工具 | 海报工具（Week4）页面，证明外链真的能用 |
| `11-lesson-video.png` | 学员 · 视频课时 | 视频播放器 + 合成素材说明 |
| `12-assignment-submission.png` | 学员 · 作业页 | 自己交的 PDF、批改结果与评语 |
| `13-student-progress.png` | 学员 · 课程页 | 5/7 课时完成 |

## 5. 诚实的限制

- **课时里嵌不了任意 iframe。** LMS 的 embed 工具只支持白名单服务（YouTube、Vimeo、
  Google Slides / Drive、CodePen 等），所以两个工具在课时里以外链打开，回到课程再提交结果。
  这是 E2 实查的结论，不是没做。
- **中文界面有少量英文。** Notes、Community、Quiz、Assignment、Completed 等词条是 LMS 前端
  自带但没翻译完的，不影响操作；课程、章节、课时、作业、批改这些内容全是中文。
- **官方示例数据会一起出现。** 首次建站完成设置向导时，LMS 会自动建英文示例课程
  "A guide to Frappe Learning" 和 4 个示例用户，和中文课程并存（截图里能看到）。
- **视频与海报是合成素材。** 视频是脚本录的一段文字卡（webm），海报是本项目海报工具从合成
  数据导出的 PDF，都不含第三方影像或真实数据。
- **只在作者本机容器里跑**，不对外提供服务；镜像只有 linux/amd64，Apple Silicon 上靠 Rosetta。

## 6. 收尾

```bash
docker --context colima-omicsflow compose -f platform-demo/docker-compose.yml down -v
docker --context colima-omicsflow rmi et-lms-demo:v16.7.0 ghcr.io/frappe/lms:v16.7.0
```

演示期间会占用一台共享虚拟机，用完记得放掉锁（见 `../DOUBAO_COMMON_RULES.md` §5）。
