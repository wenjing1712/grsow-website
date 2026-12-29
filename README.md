# grsow-website

观壤数智科技（北京）有限公司官网，正式域名 **grsow.com**。观世界之变，壤万物之生。

Astro 7 静态站，默认零 JS，首屏是一块会随指针起伏的「数据土壤」Canvas 地形场；其余版面全部靠排版与留白。
以容器（nginx，非 root）部署在境内服务器上，HTTPS 由宿主机反向代理终结。
产品「商序」的文案逐条来自《商序产品介绍_商务版》，PPT 标注的「以实测为准」「界面示意」等免责声明随文案一并上线。

## 本地开发

要求 Node ≥ 22.23.4（`.nvmrc` 为 22，`nvm use` 即可）。

```bash
npm install
npm run dev        # http://localhost:4321/
npm run build      # 产物在 dist/
npm run preview    # 本地预览 dist/
```

## 改内容

**所有文案只在一个文件里：`src/content/site.ts`。** 结构由 `src/lib/schema.ts`（zod）约束，字段缺失或格式不对会在构建时直接报错，不会把残缺内容渲染出去。

| 想改什么 | 在哪里 |
| --- | --- |
| 口号、定位、SEO 标题与描述 | `company` / `seo` |
| 首屏副标题与按钮 | `hero` |
| 关于观壤 | `about`：口号不在这里重复（首屏已有），`title` 只是读屏用的隐藏标题 |
| 我们的做法（FDE） | `method`：三根支柱沿用 Palantir 衡量 FDE 的三个动词；措辞只写“由 Palantir 首创、我们认同并实践”，不暗示合作关系 |
| 业务版图 | `business` |
| 商序产品简介（概览、三步流程 + 创作模式、价值） | `product.*`；是简介不是 PPT 逐章搬运，不要再往里加章节，e2e 有整页篇幅上限（桌面 ≤ 11 屏、移动 ≤ 14 屏） |
| 联系方式 | `contact.channels`：`value` 留空的渠道不会渲染，填上即显示；电话用 `href: 'tel:…'` |
| 微信二维码 | `contact.wechat`。换图：`npm run qr -- "/path/to/微信我的二维码截图.jpg"`，脚本自动裁出二维码本体并补白边生成 `public/wechat-qr.png`；截图含姓名/头像等个人信息，**不要放进仓库**；换图后务必用微信实际扫一遍线上页面 |
| ICP 备案号 | `footer.icp`，留空不显示 |
| 公安联网备案 | `footer.police`：`code` 填备案系统给的 32 位编号（页脚链接指向公安备案查询页），`label` 是展示文案，留空显示“公安联网备案”；整个 `police` 删掉即不显示。徽标 `public/police-badge.png` 自托管（CSP 不放行外链图片） |
| 产品截图 | 替换 `src/assets/images/shangxu-*.png`，构建时自动压缩成 WebP 多尺寸 |
| 品牌 Logo | 正式 Logo「折面 G」源文件在 `src/assets/brand/`：`mark-dark.svg`（深色背景配色，页内内联）、`mark.svg`（标准配色）、`icon-512.png`；`public/` 下的 `favicon.svg`（随系统深浅色切换）与 `icon-*.png` 来自同一套导出。换 Logo 时这几处一起换，再跑 `npm run assets` |
| 域名 | `astro.config.mjs` 的 `site`；canonical / OG / sitemap / robots 自动跟随 |

标题里的 `\n` 是显式断行位置（渲染成 `<br>`），请按标点放置；不要依赖浏览器的自动平衡断行，它会把中文词劈开。

### 展示字体子集

标题用自托管的思源宋体（Noto Serif SC，SIL OFL 1.1）可变字体子集 `src/assets/fonts/gr-display.woff2`，只包含页面上实际用到的字。
**改了标题文案后务必重跑**，否则新字会回落到系统宋体：

```bash
npm run build && npm run fonts && npm run build
```

单测会校验子集覆盖了所有 `.t-display` 元素的字符，漏了会失败并提示这一步。源字体不进仓库，脚本按固定 commit + sha256 下载到 `.cache/`。

改了口号、品牌色或 `src/assets/brand/` 下的 Logo 源文件后，重跑 `npm run assets` 重新生成分享图 `public/og.png` 与 `public/apple-touch-icon.png`（字标用同一份字体渲染，标志直接取 Logo 源文件）。

### 内容安全策略（CSP）

`astro.config.mjs` 的 `security.csp` 在构建期为每个内联脚本/样式生成 sha256 哈希写进 `<meta>`，`script-src` 只放行同源 + 哈希。
境内托管环境下运营商/CDN 注入第三方脚本并不罕见，被注入的脚本会被浏览器直接拒绝执行。两条约束：

- 不要写 `is:inline` 的 JS（拿不到哈希，会被拦）。无 JS 的降级用 CSS `@media (scripting: none)`，不要用 `<noscript><style>`。
- `frame-ancestors` 无法通过 `<meta>` 下发，由 `nginx.conf` 以响应头补上。

单测会校验“每个可执行内联脚本都有对应哈希”，Astro 升级若改变内联脚本的形态会直接失败。

## 测试

```bash
npm run check                                   # astro check：.astro / .ts 类型检查
npm test                                        # 构建 + Vitest：纯函数单测 + 构建产物校验（锚点、占位符、免责声明、SEO、字体覆盖、CSP）
npx playwright test                             # 浏览器冒烟：桌面 + 移动（需 npx playwright install chromium）
npm run verify                                  # 以上全部
PLAYWRIGHT_BASE_URL=http://127.0.0.1:8080/ npx playwright test   # 把冒烟打到正在运行的容器上
```

Playwright 的移动端项目用 Chromium 模拟 iPhone 视口；要测真 Safari：`npx playwright install webkit` 后把 `playwright.config.ts` 里 mobile 项目的 `browserName` 去掉。

## 发布（容器）

镜像：多阶段构建，运行阶段只有 `nginxinc/nginx-unprivileged`（非 root，uid 101）与静态文件，约 61MB，监听 **8080**，自带健康检查。
`Dockerfile` 用 `--platform=$BUILDPLATFORM` 跑 Node 构建，交叉构建 amd64 不需要模拟执行 Node。

### 1. 出镜像（三选一）

| 路径 | 适合 | 做法 |
| --- | --- | --- |
| **GHCR** | 服务器能拉 ghcr.io | Actions → *Build image* → Run workflow（默认推送）。镜像 `ghcr.io/wenjing1712/grsow-website:latest` |
| **tar 产物** | 境内服务器拉 GHCR 慢 | 同一工作流会同时上传 `grsow-website-image-amd64` 产物；下载后 `scp` 到服务器，`docker load < grsow-website-amd64.tar.gz` |
| **服务器上构建** | 不想经过任何仓库 | 服务器上 `git clone` 后 `docker compose up -d --build` |

### 2. 服务器上运行

仓库里的 `compose.yaml`：

```bash
docker compose pull && docker compose up -d     # 拉镜像
# 或
docker compose up -d --build                    # 服务器上构建
docker compose ps                               # STATUS 应为 healthy
curl -I http://127.0.0.1:8080/                  # 本机自检
```

容器只绑到宿主机 **127.0.0.1:8080**，不对公网直接开放，由宿主机反向代理终结 HTTPS 后转发。

### 3. 域名与 HTTPS

1. DNS：`grsow.com` A 记录指向服务器公网 IP；`www.grsow.com` 建议也指过来，由反向代理 301 到裸域（站点 canonical 是 `https://grsow.com`）。
2. 证书：`certbot certonly --webroot -w /var/www/certbot -d grsow.com -d www.grsow.com`（或用云厂商免费证书）。
3. 宿主机 Nginx 反向代理（容器保持 HTTP，TLS 在这一层）：

```nginx
server {
    listen 80;
    server_name grsow.com www.grsow.com;
    location /.well-known/acme-challenge/ { root /var/www/certbot; }
    location / { return 301 https://grsow.com$request_uri; }
}

server {
    listen 443 ssl;
    http2 on;
    server_name www.grsow.com;
    ssl_certificate     /etc/letsencrypt/live/grsow.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/grsow.com/privkey.pem;
    return 301 https://grsow.com$request_uri;
}

server {
    listen 443 ssl;
    http2 on;
    server_name grsow.com;
    ssl_certificate     /etc/letsencrypt/live/grsow.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/grsow.com/privkey.pem;
    ssl_protocols TLSv1.2 TLSv1.3;

    location / {
        proxy_pass http://127.0.0.1:8080;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

若用宝塔 / 1Panel / Caddy，等价配置：反代目标 `http://127.0.0.1:8080`，开启强制 HTTPS。安全响应头与 CSP 已由容器输出，宿主机无需重复添加。

### 4. 更新与回滚

- 更新：重新出镜像 → 服务器 `docker compose pull && docker compose up -d`。HTML 为协商缓存（`no-cache` + ETag），哈希资源一年 `immutable`，发版即生效。
- 回滚：`docker compose` 里的 `image` 改回上一个标签（工作流会给每个 commit 打 `sha-<短哈希>` 标签），`up -d` 即可。

### CI

推 main 自动跑 `CI`：类型检查、构建、单测、浏览器冒烟，以及**构建镜像 → 启动容器 → 校验响应头/缓存/404 → 浏览器冒烟打到容器**。`Build image` 工作流仅手动触发，不会自动发布。

## 目录

```
src/
  content/site.ts        全部文案（唯一来源）
  lib/schema.ts          文案结构契约（zod）
  lib/terrain.ts         首屏地形场的几何与采样（纯函数，有单测）
  lib/simplex-noise.ts   可种子化的 3D Simplex 噪声
  scripts/               浏览器端：地形画布、导航
  components/            页面区块；components/product/ 为商序简介（概览 / 怎么用 / 价值）
  styles/tokens.css      设计令牌（色彩、字号、间距、圆角、缓动、层级）
  assets/images/         产品截图原文件
scripts/                 字体子集、品牌位图生成
tests/unit               Vitest；tests/e2e  Playwright
Dockerfile / nginx.conf / compose.yaml   容器化
```

## 素材说明

- 思源宋体：SIL Open Font License 1.1，许可证见 `src/assets/fonts/OFL.txt`。
- 产品截图与「商序」品牌归观壤数智所有，未经许可请勿转载。
