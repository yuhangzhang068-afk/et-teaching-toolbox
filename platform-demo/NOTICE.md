# platform-demo 目录的来源与许可证

本目录只放"在本地把教学平台跑起来"所需的文件，**不包含 LMS 的任何源代码**。

| 文件 | 来源 | 许可证 |
| --- | --- | --- |
| `docker-compose.yml` | 改写自 [frappe/frappe_docker](https://github.com/frappe/frappe_docker) 的 `pwd.yml`（2026-12-13 的 `main` 分支），改动见文件头注释 | AGPL-3.0（上游仓库的 LICENSE） |
| `Dockerfile` | 本项目原创：在官方镜像上补装 payments 与 lms 两个应用 | MIT |
| `seed/seed_demo.py` | 本项目原创 | MIT |
| `.env.example` | 本项目原创（演示专用口令，不入库） | MIT |

## 镜像

| 镜像 | 用途 | 许可证 |
| --- | --- | --- |
| `ghcr.io/frappe/lms:v16.7.0` | **基础镜像**。实测里面只有 Frappe Framework（16.65.0），没有 LMS，也没有 payments | 框架 MIT |
| `et-lms-demo:v16.7.0` | 由本目录的 `Dockerfile` 在基础镜像上构建，额外装好 payments 16.0.2 与 lms 16.7.0 | LMS 应用 AGPL-3.0；payments MIT；框架 MIT |
| `docker.m.daocloud.io/library/mariadb:11.8` | 数据库 | GPL-2.0 |
| `docker.m.daocloud.io/library/redis:6.2-alpine` | 缓存与队列 | BSD-3-Clause（6.2 系列） |

## 为什么需要自己构建一层

`ghcr.io/frappe/lms:v16.7.0` 和 `:stable` 两个标签的 `apps/` 目录里只有 `frappe`。
原因是上游构建用的 `images/layered/Containerfile` 靠 `--mount=type=secret,id=apps_json`
读取要装的应用列表，而 lms 仓库的 `build.yml` 只把 `APPS_JSON_BASE64` 写进了 `build-args`，
secret 没有传进去。直接用官方镜像跑 `bench new-site --install-app lms` 会失败。

所以 `Dockerfile` 在官方镜像上补装两个应用（`--install-app payments --install-app lms`
所需的前端资源也一并 `bench build` 好）。构建命令见 `docker-compose.yml` 文件头。

说明：

- `docker-compose.yml` 是从 AGPL-3.0 的上游仓库改写来的，所以本目录的这一个文件按 AGPL-3.0 对待；
  本仓库其余部分仍是 MIT。
- 演示只在作者本机的容器里运行，不对外提供服务，不分发镜像，也不把 LMS 的代码并入本仓库。
- 上游来源的提交哈希与登记日期见 `docs/THIRD_PARTY.md`。
