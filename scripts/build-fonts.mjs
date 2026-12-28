// @ts-check
/**
 * 按站点实际用到的展示字体文字，裁剪思源宋体（Noto Serif SC，SIL OFL 1.1）可变字体子集。
 *
 * 用法：先 `npm run build` 生成 dist/，再 `npm run fonts`，最后重新 build 让新的字体文件进入产物。
 * 没有 dist/ 时退化为扫描 src/ 下的全部中文（仅用于首次引导，体积会偏大，之后请按正常流程重跑）。
 *
 * 源字体不进仓库：按固定 commit 下载到 .cache/，并用 sha256 校验，保证任何人构建出的子集一致。
 */
import { createHash } from 'node:crypto';
import { mkdir, readFile, readdir, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseHTML } from 'linkedom';
import subsetFont from 'subset-font';
import * as fontkit from 'fontkit';
import { BASE_CHARSET, DISPLAY_CLASS, collectDisplayText, uniqueChars } from '../src/lib/display-text.ts';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SOURCE_URL =
  'https://raw.githubusercontent.com/google/fonts/2e61f4355afd22b801791b0df176065082423b87/ofl/notoserifsc/NotoSerifSC%5Bwght%5D.ttf';
const SOURCE_SHA256 = '050080d9255a86808f2945bffac582b31ef32bc36411ce29563b4961670c66f9';
const SOURCE_FONT = path.join(ROOT, '.cache/fonts/NotoSerifSC-VF.ttf');
const LICENSE_URL =
  'https://raw.githubusercontent.com/google/fonts/2e61f4355afd22b801791b0df176065082423b87/ofl/notoserifsc/OFL.txt';
const OUTPUT_DIR = path.join(ROOT, 'src/assets/fonts');
const OUTPUT_FONT = path.join(OUTPUT_DIR, 'gr-display.woff2');
const OUTPUT_LICENSE = path.join(OUTPUT_DIR, 'OFL.txt');

async function exists(p) {
  return stat(p).then(() => true, () => false);
}

async function ensureSourceFont() {
  if (await exists(SOURCE_FONT)) {
    const current = createHash('sha256').update(await readFile(SOURCE_FONT)).digest('hex');
    // 缓存被改过或下载不完整时宁可重新下载，也不要切出一个来源不明的字体。
    if (current !== SOURCE_SHA256) {
      console.warn('[fonts] 缓存的源字体校验失败，重新下载…');
    } else {
      return;
    }
  }
  console.log(`[fonts] 下载源字体 → ${SOURCE_FONT}`);
  const res = await fetch(SOURCE_URL);
  if (!res.ok) throw new Error(`下载源字体失败：HTTP ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  const sha = createHash('sha256').update(buf).digest('hex');
  if (sha !== SOURCE_SHA256) {
    throw new Error(`源字体 sha256 不匹配：期望 ${SOURCE_SHA256}，实际 ${sha}`);
  }
  await mkdir(path.dirname(SOURCE_FONT), { recursive: true });
  await writeFile(SOURCE_FONT, buf);
}

async function collectFromDist() {
  const dist = path.join(ROOT, 'dist');
  if (!(await exists(dist))) return null;
  const files = await readdir(dist, { recursive: true });
  const texts = [];
  for (const f of files) {
    if (!f.endsWith('.html')) continue;
    const { document } = parseHTML(await readFile(path.join(dist, f), 'utf8'));
    texts.push(...collectDisplayText(document));
  }
  return texts.length ? texts : null;
}

/** 首次引导用：没有构建产物时，把 src 下所有中文都算进去（是超集，体积偏大）。 */
async function collectFromSrc() {
  const src = path.join(ROOT, 'src');
  const files = await readdir(src, { recursive: true });
  let text = '';
  for (const f of files) {
    if (!/\.(astro|ts|tsx|md|html)$/.test(f)) continue;
    text += await readFile(path.join(src, f), 'utf8');
  }
  return text;
}

async function main() {
  await ensureSourceFont();
  let source = 'dist/*.html';
  let texts = await collectFromDist();
  if (!texts) {
    source = 'src/**（未找到 dist/，使用超集引导）';
    texts = [await collectFromSrc()];
  }
  const text = uniqueChars(BASE_CHARSET, texts);
  const chars = [...text];
  const cjk = chars.filter((c) => /\p{Script=Han}/u.test(c)).length;

  const out = await subsetFont(await readFile(SOURCE_FONT), text, { targetFormat: 'woff2' });
  const font = fontkit.create(out);
  // 切完立刻自检：任何字符没进 cmap 都直接失败，而不是等浏览器回落到系统字体。
  const missing = chars.filter((c) => !font.characterSet.includes(c.codePointAt(0)));
  if (missing.length) {
    throw new Error(`子集缺少字符：${missing.join('')}`);
  }

  await mkdir(OUTPUT_DIR, { recursive: true });
  await writeFile(OUTPUT_FONT, out);
  if (!(await exists(OUTPUT_LICENSE))) {
    const lic = await fetch(LICENSE_URL);
    if (lic.ok) await writeFile(OUTPUT_LICENSE, await lic.text());
  }
  console.log(
    `[fonts] 来源 ${source}；${chars.length} 个字符（汉字 ${cjk}）→ ${(out.length / 1024).toFixed(1)} KB → ${path.relative(ROOT, OUTPUT_FONT)}`,
  );
  console.log(`[fonts] 请重新执行 npm run build 以使用新字体。`);
}

main().catch((err) => {
  console.error(`[fonts] ${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
});
