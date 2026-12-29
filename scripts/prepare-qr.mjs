// @ts-check
/**
 * 从微信「我的二维码」截图里裁出二维码本体，生成 public/wechat-qr.png。
 *
 * 截图里带有姓名、头像、地区等个人信息，所以原图不入库：路径通过参数传入。
 *   npm run qr -- "/path/to/截图.jpg"
 *
 * 处理：定位白色名片 → 在卡片内找彩色（紫 / 蓝）码点的包围盒 → 四周补静区（宽度的 12%，
 * 对任何版本的二维码都 ≥ 4 个模块）→ 缩放到 420px 宽 → PNG。不改颜色、不做二值化。
 * 只截二维码：姓名、头像、地区都在卡片上部且不是彩色码点，不会进入包围盒。
 * 生成后请务必用微信实际扫一遍线上页面。
 */
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TARGET = path.join(ROOT, 'public/wechat-qr.png');
/** 展示尺寸 144 CSS px，2 倍屏 288px；420 足够清晰，又不至于让 PNG 过大 */
const TARGET_WIDTH = 420;
const QUIET_RATIO = 0.12;

const source = process.argv[2];
if (!source) {
  console.error('用法：npm run qr -- <微信「我的二维码」截图路径>');
  process.exit(1);
}

const input = await readFile(source);
const { data, info } = await sharp(input).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const { width: W, height: H } = info;
const pixel = (x, y) => {
  const i = (y * W + x) * 3;
  return [data[i], data[i + 1], data[i + 2]];
};
const isWhite = ([r, g, b]) => r > 238 && g > 238 && b > 238 && Math.max(r, g, b) - Math.min(r, g, b) < 24;
const isColored = ([r, g, b]) => {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  return max > 70 && max < 245 && (max - min) / max > 40 / 255;
};

// 1) 白色名片：按列 / 行统计白像素占比，占比高的连续区段就是卡片
const columnWhite = new Array(W).fill(0);
const rowWhite = new Array(H).fill(0);
for (let y = 0; y < H; y++) {
  for (let x = 0; x < W; x++) {
    if (isWhite(pixel(x, y))) {
      columnWhite[x]++;
      rowWhite[y]++;
    }
  }
}
const span = (counts, threshold) => {
  const hits = counts.map((c, i) => (c > threshold ? i : -1)).filter((i) => i >= 0);
  return hits.length ? [hits[0], hits[hits.length - 1]] : null;
};
const cardX = span(columnWhite, H * 0.25);
const cardY = span(rowWhite, H * 0.17);
if (!cardX || !cardY) throw new Error('没有找到白色名片卡片：请确认是微信「我的二维码」页面的截图');
const [cx0, cx1] = cardX;
const [cy0, cy1] = cardY;
const cardWidth = cx1 - cx0 + 1;

// 2) 卡片内彩色码点的包围盒。阈值相对卡片宽度：头像等小面积彩色区域不会越过
const rowColored = new Array(H).fill(0);
for (let y = cy0; y <= cy1; y++) {
  for (let x = cx0; x <= cx1; x++) if (isColored(pixel(x, y))) rowColored[y]++;
}
const qrRows = rowColored.map((c, i) => (c > cardWidth * 0.15 ? i : -1)).filter((i) => i >= 0);
if (!qrRows.length) throw new Error('卡片内没有找到二维码码点');
const by0 = qrRows[0];
const by1 = qrRows[qrRows.length - 1];
const columnColored = new Array(W).fill(0);
for (let y = by0; y <= by1; y++) {
  for (let x = cx0; x <= cx1; x++) if (isColored(pixel(x, y))) columnColored[x]++;
}
const qrCols = columnColored.map((c, i) => (c > cardWidth * 0.07 ? i : -1)).filter((i) => i >= 0);
const bx0 = qrCols[0];
const bx1 = qrCols[qrCols.length - 1];
const bw = bx1 - bx0 + 1;
const bh = by1 - by0 + 1;
if (Math.abs(bw - bh) / Math.max(bw, bh) > 0.05) throw new Error(`二维码包围盒不是正方形（${bw}×${bh}），请检查截图`);

// 3) 补静区后裁切；越出图片的部分用白色补齐
const quiet = Math.round(bw * QUIET_RATIO);
const left = bx0 - quiet;
const top = by0 - quiet;
const size = bw + 2 * quiet;
const cropLeft = Math.max(0, left);
const cropTop = Math.max(0, top);
const cropWidth = Math.min(W, left + size) - cropLeft;
const cropHeight = Math.min(H, top + size) - cropTop;

await sharp(input)
  .extract({ left: cropLeft, top: cropTop, width: cropWidth, height: cropHeight })
  .extend({
    left: cropLeft - left,
    top: cropTop - top,
    right: size - cropWidth - (cropLeft - left),
    bottom: size - cropHeight - (cropTop - top),
    background: '#ffffff',
  })
  .resize({ width: TARGET_WIDTH, kernel: 'lanczos3' })
  // 截图带 JPEG 噪点，直接存 PNG 要 177KB；量化到 64 色后 69KB，渐变观感不变，解码不受影响（实测）。
  // 不要缩到 420 以下：336px 时 jsQR 已解不出完整图。
  .png({ compressionLevel: 9, palette: true, quality: 90, colours: 64 })
  .toFile(TARGET);

const out = await readFile(TARGET);
console.log(
  `[qr] 二维码区域 x ${bx0}–${bx1}、y ${by0}–${by1}（${bw}×${bh}，静区 ${quiet}px）→ ${path.relative(ROOT, TARGET)}（${TARGET_WIDTH}×${TARGET_WIDTH}，${Math.round(out.length / 1024)}KB）`,
);
