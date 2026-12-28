import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { parseHTML } from 'linkedom';
import * as fontkit from 'fontkit';
import { describe, expect, it } from 'vitest';
import { collectDisplayText, uniqueChars } from '~/lib/display-text';

/**
 * 字体子集覆盖校验：页面上任何使用衬线展示字体的文字，其每个字符都必须在自托管子集里。
 * 否则那个字会静默回落到系统宋体，在一行标题里显得粗细不一。
 *
 * 失败处理：npm run build && npm run fonts && npm run build
 */
const ROOT = process.cwd();
const FONT = path.join(ROOT, 'src/assets/fonts/gr-display.woff2');
const PAGES = ['index.html', '404.html'];

/** fontkit.create 可能返回 FontCollection（多字体文件），这里只接受单字体。 */
function openFont(): fontkit.Font {
  const font = fontkit.create(readFileSync(FONT));
  // FontCollection 才有 fonts 数组；用结构判断收窄联合类型
  if ('fonts' in font) throw new Error('gr-display.woff2 不是单字体文件');
  return font;
}

function collectFromDist(): string[] {
  const texts: string[] = [];
  for (const page of PAGES) {
    const file = path.join(ROOT, 'dist', page);
    if (!existsSync(file)) throw new Error(`缺少构建产物 dist/${page}，请先执行 npm run build`);
    const { document } = parseHTML(readFileSync(file, 'utf8'));
    texts.push(...collectDisplayText(document));
  }
  return texts;
}

describe('展示字体子集', () => {
  it('子集文件存在', () => {
    expect(existsSync(FONT), '缺少 src/assets/fonts/gr-display.woff2，请执行 npm run fonts').toBe(true);
  });

  it('覆盖页面上所有展示字体字符', () => {
    const font = openFont();
    const charset = new Set(font.characterSet);
    const chars = [...uniqueChars(collectFromDist())];
    expect(chars.length).toBeGreaterThan(50);
    const missing = chars.filter((ch) => !charset.has(ch.codePointAt(0)!));
    expect(missing, `字体子集缺少字符：${missing.join('')}`).toEqual([]);
  });

  it('保留可变字重轴（200–900），标题与口号可以共用一个文件', () => {
    const font = openFont();
    expect(font.variationAxes?.wght?.min).toBe(200);
    expect(font.variationAxes?.wght?.max).toBe(900);
  });

  it('子集体积控制在 300KB 以内（首屏只加载这一份字体）', () => {
    const bytes = readFileSync(FONT).byteLength;
    expect(bytes).toBeLessThan(300 * 1024);
  });
});
