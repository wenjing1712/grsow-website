import { parseHTML } from 'linkedom';
import { describe, expect, it } from 'vitest';
import { BASE_CHARSET, DISPLAY_CLASS, collectDisplayText, uniqueChars } from '~/lib/display-text';

describe('uniqueChars', () => {
  it('去重并按码点排序，同样输入得到同样输出', () => {
    expect(uniqueChars('cba', 'acb')).toBe(uniqueChars('abc'));
    expect(uniqueChars('观壤观')).toBe('壤观');
  });

  it('跳过 null / undefined / 空白字符', () => {
    expect(uniqueChars(null, undefined, 'a b', ['', ' '])).toBe('ab');
  });

  it('接受数组输入', () => {
    expect(uniqueChars(['商', '序'], '商序')).toBe('商序');
  });

  it('基础字符集包含 ASCII 与常用中英文标点', () => {
    for (const ch of 'A z 0 , 。、「」') {
      if (ch.trim()) expect(BASE_CHARSET).toContain(ch);
    }
  });
});

describe('collectDisplayText', () => {
  it('只收集带展示类的元素文本，并折叠空白', () => {
    const { document } = parseHTML(`<div><h1 class="t-display">观世界之变，</h1><p>正文</p><span class="lead t-display">  壤
      万物之生 </span></div>`);
    expect(collectDisplayText(document)).toEqual(['观世界之变，', '壤 万物之生']);
  });

  it('SVG 内的 <text> 也能被收集（品牌字标）', () => {
    const { document } = parseHTML(`<svg><text class="brand__glyph ${DISPLAY_CLASS}">观</text></svg>`);
    expect(collectDisplayText(document)).toEqual(['观']);
  });

  it('没有展示元素时返回空数组', () => {
    const { document } = parseHTML('<p>只有正文</p>');
    expect(collectDisplayText(document)).toEqual([]);
  });
});
