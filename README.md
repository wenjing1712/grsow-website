# grsow-website

观壤数智科技（北京）有限公司官网。观世界之变，壤万物之生。

Astro 7 静态站，默认零 JS，首屏是一块会随指针起伏的「数据土壤」Canvas 地形场；其余版面全部靠排版与留白。
产品「商序」的文案逐条来自《商序产品介绍_商务版》，PPT 标注的「以实测为准」「界面示意」等免责声明随文案一并上线。

## 本地开发

要求 Node ≥ 22.23.4（`.nvmrc` 为 22，`nvm use` 即可）。

```bash
npm install
npm run dev        # http://localhost:4321/grsow-website/
npm run build      # 产物在 dist/
npm run preview    # 本地预览 dist/
```

`base` 固定为 `/grsow-website`（GitHub Pages 项目页），所以本地路径也带这一段。

## 改内容

**所有文案只在一个文件里：`src/content/site.ts`。** 结构由 `src/lib/schema.ts`（zod）约束，字段缺失或格式不对会在构建时直接报错，不会把残缺内容渲染出去。

| 想改什么 | 在哪里 |
| --- | --- |
| 口号、定位、SEO 标题与描述 | `company` / `seo` |
| 首屏副标题与按钮 | `hero` |
| 关于、业务版图 | `about` / `business` |
| 商序各章节（痛点、四道关、三步、模式、作品库、计费、路线图） | `product.*` |
| 联系方式 | `contact.channels`：`value` 留空的渠道不会渲染，填上即显示 |
| ICP 备案号 | `footer.icp`，留空不显示 |
| 产品截图 | 替换 `src/assets/images/shangxu-*.png`，构建时自动压缩成 WebP 多尺寸 |
| 品牌字标 | `src/components/BrandMark.astro`（当前是“观”字徽标 + 字标，有正式 Logo 时替换此处） |

标题里的 `\n` 是显式断行位置（渲染成 `<br>`），请按标点放置；不要依赖浏览器的自动平衡断行，它会把中文词劈开。

### 展示字体子集

标题用自托管的思源宋体（Noto Serif SC，SIL OFL 1.1）可变字体子集 `src/assets/fonts/gr-display.woff2`，只包含页面上实际用到的字。
**改了标题文案后务必重跑**，否则新字会回落到系统宋体：

```bash
npm run build && npm run fonts && npm run build
```

单测会校验子集覆盖了所有 `.t-display` 元素的字符，漏了会失败并提示这一步。源字体不进仓库，脚本按固定 commit + sha256 下载到 `.cache/`。

改了口号或品牌色后，重跑 `npm run assets` 重新生成分享图 `public/og.png` 与 `public/apple-touch-icon.png`（用同一份字体渲染，和官网字标一致）。

## 测试

```bash
npm run check          # astro check：.astro / .ts 类型检查
npm test               # 构建 + Vitest：纯函数单测 + 构建产物校验（锚点、占位符、免责声明、SEO、字体覆盖）
npx playwright test    # 浏览器冒烟：桌面 + 移动（需先 npm i -D @playwright/test 并 npx playwright install chromium）
npm run verify         # 以上全部
```

Playwright 的移动端项目用 Chromium 模拟 iPhone 视口；要测真 Safari：`npx playwright install webkit` 后把 `playwright.config.ts` 里 mobile 项目的 `browserName` 去掉。

## 发布

当前仓库**未启用** Pages，`CI` 工作流只做校验。要上线时：

1. GitHub → Settings → Pages → Source 选 **GitHub Actions**（或直接跑下一步，工作流会自动开启）。
2. Actions → **Deploy to GitHub Pages** → Run workflow。发布到 `https://wenjing1712.github.io/grsow-website/`。
3. 想改成推 main 自动发布：编辑 `.github/workflows/deploy-pages.yml` 的 `on`。

### 自定义域名

1. `astro.config.mjs`：`site` 改成 `https://你的域名`，删掉 `base`。
2. 仓库 Settings → Pages → Custom domain 填域名，按提示加 DNS 记录。
3. `playwright.config.ts` 与 `tests/e2e/smoke.spec.ts` 里的本地地址改回 `/`（或设置 `PLAYWRIGHT_BASE_URL`）。

`robots.txt` 由 `src/pages/robots.txt.ts` 生成、canonical / OG 由 `src/lib/url.ts` 拼 base，都会自动跟随配置。

## 目录

```
src/
  content/site.ts        全部文案（唯一来源）
  lib/schema.ts          文案结构契约（zod）
  lib/terrain.ts         首屏地形场的几何与采样（纯函数，有单测）
  lib/simplex-noise.ts   可种子化的 3D Simplex 噪声
  scripts/               浏览器端：地形画布、导航、标签页
  components/            页面区块；components/product/ 为商序各章节
  styles/tokens.css      设计令牌（色彩、字号、间距、圆角、缓动、层级）
  assets/images/         产品截图原文件
scripts/                 字体子集、品牌位图生成
tests/unit               Vitest；tests/e2e  Playwright
```

## 素材说明

- 思源宋体：SIL Open Font License 1.1，许可证见 `src/assets/fonts/OFL.txt`。
- 产品截图与「商序」品牌归观壤数智所有，未经许可请勿转载。
