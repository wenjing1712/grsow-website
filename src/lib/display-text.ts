/**
 * 展示字体（衬线）子集的字符来源定义。
 * 字体构建脚本（scripts/build-fonts.mjs）和单测（tests/unit/display-font.spec.ts）共用这里的收集逻辑，
 * 保证“切子集时看到的字符”与“测试校验的字符”完全一致。
 */

/** 页面上所有使用衬线展示字体的元素都带这个全局类。 */
export const DISPLAY_CLASS = 't-display';

const ASCII = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)).join('');
/** 常用中英文标点：无论文案怎么改都预留在子集里，避免标题里的标点回落到别的字体。 */
const PUNCTUATION = '，。、；：？！“”‘’（）《》「」【】〈〉…—－·／÷×→';

export const BASE_CHARSET = ASCII + PUNCTUATION;

/** 去重并按码点排序，保证同样输入得到同样的字符集（子集文件可复现）。 */
export function uniqueChars(...texts: Array<string | string[] | null | undefined>): string {
  const set = new Set<string>();
  for (const t of texts) {
    if (!t) continue;
    for (const item of Array.isArray(t) ? t : [t]) {
      for (const ch of item) set.add(ch);
    }
  }
  return [...set].filter((ch) => ch.trim().length > 0).sort().join('');
}

/**
 * 从文档中提取所有展示字体元素的文字。
 * 只依赖 querySelectorAll/textContent，因此既能跑在浏览器，也能跑在 linkedom 这类轻量实现上。
 */
export function collectDisplayText(doc: Document): string[] {
  const nodes = doc.querySelectorAll<HTMLElement>(`.${DISPLAY_CLASS}`);
  const out: string[] = [];
  for (const node of nodes) {
    const text = (node.textContent ?? '').replace(/\s+/g, ' ').trim();
    if (text) out.push(text);
  }
  return out;
}
