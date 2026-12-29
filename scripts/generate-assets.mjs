// @ts-check
/**
 * 渲染品牌位图：public/og.png（1200×630 分享图）与 public/apple-touch-icon.png（180×180）。
 * 字标用站内同一份字体子集渲染，字形与官网完全一致；标志直接取正式 Logo 的 SVG / PNG 源文件。
 *
 * 用法：npm run assets（需要先 npm run fonts 生成字体子集）。改了口号、品牌色或 Logo 源文件后重跑。
 */
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const fontB64 = (await readFile(path.join(ROOT, 'src/assets/fonts/gr-display.woff2'))).toString('base64');
const markSvgB64 = (await readFile(path.join(ROOT, 'src/assets/brand/mark-dark.svg'))).toString('base64');
const icon512B64 = (await readFile(path.join(ROOT, 'src/assets/brand/icon-512.png'))).toString('base64');

// 与 src/content/site.ts 保持一致；这里不能直接 import 该文件（它用了 Astro 的 ~/ 别名）。
const BRAND = { name: '观壤数智', slogan: ['观世界之变，', '壤万物之生'], positioning: '以 AI 赋能各行各业' };

const fontFace = `@font-face{font-family:"GR Display";src:url(data:font/woff2;base64,${fontB64}) format("woff2");font-weight:200 900;font-display:block}`;

const ogHtml = `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><style>
${fontFace}
*{margin:0;box-sizing:border-box}
body{width:1200px;height:630px;overflow:hidden;background:#06070c;color:#eef0f6;font-family:system-ui,-apple-system,"PingFang SC","Microsoft YaHei",sans-serif;position:relative}
.field{position:absolute;inset:0;background:
  radial-gradient(60% 50% at 72% 50%, rgba(61,90,241,.22), transparent 70%),
  radial-gradient(circle at 1px 1px, rgba(157,174,255,.55) 1px, transparent 1.6px);
  background-size:auto, 11px 11px;
  -webkit-mask-image:linear-gradient(100deg, transparent 38%, rgba(0,0,0,.35) 60%, #000 100%);
  mask-image:linear-gradient(100deg, transparent 38%, rgba(0,0,0,.35) 60%, #000 100%)}
.wrap{position:relative;padding:64px 72px;height:100%;display:flex;flex-direction:column}
.brand{display:flex;align-items:center;gap:14px}
.mark{width:48px;height:48px}
.brandname{font-family:"GR Display";font-weight:600;font-size:24px;letter-spacing:.14em}
.slogan{font-family:"GR Display";font-weight:500;font-size:96px;line-height:1.18;letter-spacing:.04em;margin-top:auto}
.pos{margin-top:26px;font-size:26px;color:#9aa0b4}
</style></head><body>
<div class="field"></div>
<div class="wrap">
  <div class="brand"><img class="mark" src="data:image/svg+xml;base64,${markSvgB64}" alt=""><div class="brandname">${BRAND.name}</div></div>
  <div class="slogan">${BRAND.slogan[0]}<br>${BRAND.slogan[1]}</div>
  <div class="pos">${BRAND.positioning}</div>
</div>
</body></html>`;

// iOS 会把透明区域铺成黑色，这里显式铺黑底，保证各平台显示一致
const iconHtml = `<!doctype html><html><head><meta charset="utf-8"><style>
*{margin:0;box-sizing:border-box}
body{width:180px;height:180px;background:#000}
img{width:180px;height:180px;display:block}
</style></head><body><img src="data:image/png;base64,${icon512B64}" alt=""></body></html>`;

const browser = await chromium.launch();
try {
  const og = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  await og.setContent(ogHtml, { waitUntil: 'load' });
  await og.evaluate(() => document.fonts.ready);
  await og.screenshot({ path: path.join(ROOT, 'public/og.png') });

  const icon = await browser.newPage({ viewport: { width: 180, height: 180 }, deviceScaleFactor: 1 });
  await icon.setContent(iconHtml, { waitUntil: 'load' });
  await icon.evaluate(() => document.fonts.ready);
  await icon.screenshot({ path: path.join(ROOT, 'public/apple-touch-icon.png') });
  console.log('[assets] 已生成 public/og.png（1200×630）与 public/apple-touch-icon.png（180×180）');
} finally {
  await browser.close();
}
