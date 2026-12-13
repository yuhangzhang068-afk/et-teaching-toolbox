# syntax=docker/dockerfile:1
#
# 教学平台演示用的镜像：在官方 frappe 基础镜像上补装 payments 与 lms 两个 app。
#
# 为什么需要它：ghcr.io/frappe/lms:v16.7.0（以及 :stable）里其实只有 frappe 一个 app。
# 上游构建用的是 frappe_docker 的 images/layered/Containerfile，它通过
# `--mount=type=secret,id=apps_json` 读取要安装的 app 列表；而 lms 仓库的 build.yml
# 只把 APPS_JSON_BASE64 写进了 build-args，secret 挂载是空的，于是镜像里没有 LMS。
# 官方 docker/init.sh 走的是另一条路（bench get-app，从 github.com 克隆），
# 而本机与虚拟机直连 github.com 不通，所以这里改成从 codeload 下载源码包再安装。
#
# 构建（必须在宿主机执行）：
#   docker --context colima-omicsflow build --platform linux/amd64 \
#     -t et-lms-demo:v16.7.0 -f platform-demo/Dockerfile platform-demo
#
# 网络慢时可以换一个 npm 镜像源（内容与 integrity 哈希一致）：
#   docker --context colima-omicsflow build --platform linux/amd64 \
#     --build-arg NPM_REGISTRY=https://registry.npmmirror.com \
#     -t et-lms-demo:v16.7.0 -f platform-demo/Dockerfile platform-demo
#
# 产物与官方镜像一样只带 linux/amd64，虚拟机里靠 Rosetta 运行。

FROM ghcr.io/frappe/lms:v16.7.0

ARG LMS_REF=v16.7.0
ARG PAYMENTS_REF=version-16
ARG NPM_REGISTRY=https://registry.npmjs.org

USER frappe
WORKDIR /home/frappe/frappe-bench

# 1) 下载两个 app 的源码，并把 yarn.lock 里写死的 registry.yarnpkg.com 换成本机能连上的源。
RUN set -eux; \
    mkdir -p /tmp/src; \
    curl -fsSL "https://codeload.github.com/frappe/payments/tar.gz/refs/heads/${PAYMENTS_REF}" -o /tmp/src/payments.tgz; \
    curl -fsSL "https://codeload.github.com/frappe/lms/tar.gz/refs/tags/${LMS_REF}" -o /tmp/src/lms.tgz; \
    mkdir -p apps/payments apps/lms; \
    tar -xzf /tmp/src/payments.tgz -C apps/payments --strip-components=1; \
    tar -xzf /tmp/src/lms.tgz -C apps/lms --strip-components=1; \
    rm -rf /tmp/src; \
    find apps/payments apps/lms -name yarn.lock -exec sed -i "s#https://registry.yarnpkg.com/#${NPM_REGISTRY}/#g" {} +; \
    yarn config set registry "${NPM_REGISTRY}"; \
    ls -1 apps

# 2) 装进 bench 的 Python 环境（依赖从 PyPI 取，镜像里已有 frappe 的全部依赖）。
RUN set -eux; \
    ./env/bin/pip install --no-cache-dir -e apps/payments -e apps/lms; \
    printf 'frappe\npayments\nlms\n' > sites/apps.txt

# 3) 构建前端资源，并把两个 app 的 public 目录烤进镜像的 assets（运行时 entrypoint
#    会把 sites/assets 链到 /home/frappe/frappe-bench/assets）。
#
#    构建前要先写 socketio_port：LMS 前端的 src/socket.js 直接从 sites/common_site_config.json
#    里 import 它，官方基础镜像里这个文件是 {}，不写就会报 MISSING_EXPORT。
#    这里写 8080（对外发布端口），浏览器连 http://localhost:8080/socket.io，由 nginx 转发到
#    容器内的 websocket:9000；运行时的 socketio_port 仍由 configurator 写成 9000（服务端监听用）。
RUN set -eux; \
    printf '{"socketio_port": 8080}' > sites/common_site_config.json; \
    bench build --apps payments,lms; \
    for app in payments lms; do \
      rm -rf "assets/$app"; \
      cp -rL "apps/$app/$app/public" "assets/$app"; \
    done; \
    rm -rf apps/payments/node_modules/.cache apps/lms/node_modules/.cache; \
    echo "--- assets ---"; ls -la assets; \
    echo "--- sites/assets ---"; ls -la sites/assets 2>&1 | head -12; \
    echo "--- lms frontend ---"; ls -1 apps/lms/lms/public/frontend 2>&1 | head -12
