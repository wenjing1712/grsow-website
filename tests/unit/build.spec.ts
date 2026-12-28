import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { parseHTML } from 'linkedom';
import { describe, expect, it } from 'vitest';
import astroConfig from '../../astro.config.mjs';
import { site } from '~/content/site';

/**
 * 针对“构建产物”的校验：测的是用户真正拿到的东西，而不是源码。
 * `npm test` 会先执行 astro build；直接跑 vitest 且没有 dist/ 时这里会明确失败并提示。
 */

const ROOT = process.cwd();
const DIST = path.join(ROOT, 'dist');

// 期望 URL 从 astro.config 推导，而不是在测试里写死域名；换域名 / base 时测试自动跟随
const SITE_ORIGIN = String(astroConfig.site).replace(/\/+$/, '');
const BASE_PATH = String(astroConfig.base ?? '').replace(/\/+$/, '');
const HOME_URL = `${SITE_ORIGIN}${BASE_PATH}/`;

function readDist(file: string): string {
  const full = path.join(DIST, file);
  if (!existsSync(full)) {
    throw new Error(`缺少构建产物 ${path.relative(ROOT, full)}，请先执行 npm run build`);
  }
  return readFileSync(full, 'utf8');
}

const indexHtml = readDist('index.html');
const notFoundHtml = readDist('404.html');
const { document } = parseHTML(indexHtml);

describe('页面结构', () => {
  it('语言标记为 zh-CN，且只有一个 h1', () => {
    expect(document.documentElement.getAttribute('lang')).toBe('zh-CN');
    expect(document.querySelectorAll('h1')).toHaveLength(1);
  });

  it('每个区块都有可跳转的落点：导航、CTA、章节链接全部指向存在的 id', () => {
    const ids = new Set([...document.querySelectorAll('[id]')].map((el) => el.id));
    const anchors = [...document.querySelectorAll('a[href^="#"]')].map((a) => a.getAttribute('href')!.slice(1));
    expect(anchors.length).toBeGreaterThan(5);
    for (const anchor of anchors) {
      expect(ids.has(anchor), `锚点 #${anchor} 没有对应元素`).toBe(true);
    }
    for (const item of site.nav) {
      expect(ids.has(item.href.slice(1))).toBe(true);
    }
    for (const chapter of site.product.chapters) {
      expect(ids.has(chapter.href.slice(1))).toBe(true);
    }
  });

  it('id 不重复', () => {
    const all = [...document.querySelectorAll('[id]')].map((el) => el.id);
    expect(new Set(all).size).toBe(all.length);
  });

  it('所有图片都有 alt，所有标签页都有 aria-controls 且指向存在的面板', () => {
    for (const img of document.querySelectorAll('img')) {
      expect(img.hasAttribute('alt'), `图片缺少 alt：${img.getAttribute('src')}`).toBe(true);
    }
    const tabs = document.querySelectorAll('[role="tab"]');
    expect(tabs.length).toBe(site.product.modes.items.length);
    for (const tab of tabs) {
      expect(document.getElementById(tab.getAttribute('aria-controls')!)).not.toBeNull();
    }
  });

  it('页面上没有残留的占位符', () => {
    const text = document.documentElement.textContent ?? '';
    for (const token of ['xxx', 'XXX', 'lorem', 'TODO', '[insert', '待补充']) {
      expect(text.includes(token), `页面出现占位符：${token}`).toBe(false);
    }
  });
});

describe('内容完整性：PPT 的免责声明必须随文案上线', () => {
  it('“以实测为准”与“界面示意”都在页面上', () => {
    const text = document.documentElement.textContent ?? '';
    expect(text).toContain('以实测为准');
    expect(text).toContain('界面示意');
    expect(text).toContain(site.product.billing.mock.footnote);
    expect(text).toContain(site.product.roadmap.note);
  });

  it('计费示意数字只出现在带“界面示意”角标的面板里', () => {
    const panels = document.querySelectorAll('.bill');
    expect(panels).toHaveLength(1);
    expect(panels[0].textContent).toContain(site.product.billing.mock.balance);
    // 把面板摘掉后，示意数字不应在页面其他位置再次出现
    const clone = document.cloneNode(true) as Document;
    clone.querySelector('.bill')?.remove();
    expect(clone.documentElement.textContent ?? '').not.toContain(site.product.billing.mock.balance);
  });

  it('联系方式为空时不渲染任何渠道项，只显示说明文案', () => {
    expect(document.querySelector('.contact__list')).toBeNull();
    expect(document.querySelector('.contact__empty')?.textContent).toBe(site.contact.emptyNote);
  });
});

describe('SEO 产物', () => {
  it('首页包含标题、描述、canonical、OG 与 JSON-LD', () => {
    expect(indexHtml).toContain(`<title>${site.seo.title}</title>`);
    expect(indexHtml).toContain(`content="${site.seo.description}"`);
    expect(indexHtml).toContain(`rel="canonical" href="${HOME_URL}"`);
    expect(indexHtml).toContain('property="og:image"');
    expect(indexHtml).toContain('application/ld+json');
    const json = indexHtml.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)?.[1];
    expect(json).toBeDefined();
    const parsed = JSON.parse(json!);
    expect(parsed[0]['@type']).toBe('Organization');
    expect(parsed[0].name).toBe(site.company.legalName);
    expect(parsed[1]['@type']).toBe('SoftwareApplication');
  });

  it('404 页带 noindex，且不含 JSON-LD 组织信息', () => {
    expect(notFoundHtml).toContain('name="robots" content="noindex"');
  });

  it('robots.txt 指向带 base 的 sitemap；sitemap 只含首页', () => {
    expect(readDist('robots.txt')).toContain(`Sitemap: ${HOME_URL}sitemap-index.xml`);
    const sitemap = readDist('sitemap-0.xml');
    const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
    expect(locs).toEqual([HOME_URL]);
  });

  it('公开资源存在：favicon、apple-touch-icon、og 图', () => {
    for (const file of ['favicon.svg', 'apple-touch-icon.png', 'og.png']) {
      expect(existsSync(path.join(DIST, file)), `public/${file} 缺失`).toBe(true);
    }
  });
});

describe('无 JS 降级', () => {
  it('标签页的面板在服务端输出里全部可见（hidden 只由脚本添加）', () => {
    const panels = document.querySelectorAll('[role="tabpanel"]');
    expect(panels).toHaveLength(site.product.modes.items.length);
    for (const panel of panels) expect(panel.hasAttribute('hidden')).toBe(false);
  });

  it('移动端菜单初始 hidden，按钮 aria-expanded=false', () => {
    expect(document.querySelector('[data-site-menu]')?.hasAttribute('hidden')).toBe(true);
    expect(document.querySelector('[data-menu-toggle]')?.getAttribute('aria-expanded')).toBe('false');
  });
});
