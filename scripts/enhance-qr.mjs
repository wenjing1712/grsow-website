// @ts-check
/**
 * 把微信二维码原图增强成可直接扫描的清晰码：public/wechat-qr.png。
 *
 * 原图是聊天里的缩略图（71×72px，每个模块只有约 2px、浅紫圆点）：直接放到网页上放大后发糊、对比度低。
 * 处理只做三件事，不改模块数据：
 *   三次立方插值放大 6× → 按亮度二值化成纯黑/纯白 → 四周补 4 个模块的白边（QR 规范要求的静区）。
 * 参数不是随手定的：对 sharp 的插值核 × 阈值做过解码对比（jsQR，模拟成像尺寸 90～400px、含模糊），
 * cubic + 215 最稳（110px 起全部可解）；“原分辨率二值化再最近邻放大”完全不可解，不要改回去。
 * 输出内容已用两种解码器（jsQR、OpenCV QRCodeDetector）验证与原图一致。
 *
 * 用法：npm run qr（依赖 sharp，随 astro 一起安装）。换了原图（src/assets/images/wechat-qr.source.png）后重跑，并把新图实际扫一遍。
 */
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SOURCE = path.join(ROOT, 'src/assets/images/wechat-qr.source.png');
const TARGET = path.join(ROOT, 'public/wechat-qr.png');

const SCALE = 6;
/** 亮度低于此值视为码点。原图码点亮度约 120–190，白底 255；215 让放大后偏淡的圆点边缘也被保留为黑 */
const THRESHOLD = 215;
/** 原图每个模块约 2px，静区 = 4 个模块 */
const QUIET_PX = 8 * SCALE;

const input = await readFile(SOURCE);
const { width: srcWidth, height: srcHeight } = await sharp(input).metadata();
if (!srcWidth || !srcHeight) throw new Error(`原图尺寸读取失败：${SOURCE}`);
const width = srcWidth * SCALE;
const height = srcHeight * SCALE;

// 先平滑放大再二值化：原图每个模块只有 2px，边缘采样不规整，直接在原分辨率二值化会破坏模块
const { data: luma } = await sharp(input)
  .resize({ width, height, kernel: 'cubic' })
  .greyscale()
  .raw()
  .toBuffer({ resolveWithObject: true });

const binary = Buffer.alloc(luma.length);
for (let i = 0; i < luma.length; i++) binary[i] = luma[i] < THRESHOLD ? 0 : 255;

await sharp(binary, { raw: { width, height, channels: 1 } })
  .extend({ top: QUIET_PX, bottom: QUIET_PX, left: QUIET_PX, right: QUIET_PX, background: '#ffffff' })
  .png({ compressionLevel: 9 })
  .toFile(TARGET);

console.log(
  `[qr] ${path.relative(ROOT, SOURCE)} → ${path.relative(ROOT, TARGET)}（${width + 2 * QUIET_PX}×${height + 2 * QUIET_PX}）`,
);
