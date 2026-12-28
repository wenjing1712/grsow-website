# syntax=docker/dockerfile:1.7

# ---------- 构建阶段 ----------
# 在宿主架构上执行（$BUILDPLATFORM）：交叉构建 amd64 镜像时不需要用 QEMU 模拟跑 Node，快一个量级。
# Node 大版本与 .nvmrc / CI 保持一致。
FROM --platform=$BUILDPLATFORM node:22-alpine AS build
WORKDIR /app

# 先装依赖再拷源码：只改文案时命中依赖层缓存
COPY package.json package-lock.json ./
RUN npm ci

COPY . .
# 镜像只有在构建 + 单测 + 产物校验全部通过时才做得出来
RUN npm test

# ---------- 运行阶段 ----------
# 只有 nginx 与静态文件。非 root 运行、默认监听 8080 的官方发行版。
FROM nginxinc/nginx-unprivileged:stable-alpine AS runtime
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget -q -O /dev/null http://127.0.0.1:8080/ || exit 1
