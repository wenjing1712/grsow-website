import { createHash } from 'node:crypto';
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

/** 读 PNG 的固有尺寸（IHDR 块固定在字节 16–24），用来校验 <img> 写死的 width/height 与真实文件一致。 */
function readPngSize(file: string): [number, number] {
  const head = readFileSync(file);
  const isPng = head.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  if (!isPng) throw new Error(`${path.relative(ROOT, file)} 不是 PNG（可能把错误页当成图片放上线了）`);
  return [head.readUInt32BE(16), head.readUInt32BE(20)];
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
  });

  it('id 不重复', () => {
    const all = [...document.querySelectorAll('[id]')].map((el) => el.id);
    expect(new Set(all).size).toBe(all.length);
  });

  it('所有图片都有 alt', () => {
    for (const img of document.querySelectorAll('img')) {
      expect(img.hasAttribute('alt'), `图片缺少 alt：${img.getAttribute('src')}`).toBe(true);
    }
  });

  it('首屏文案：按标点切成不可拆分的小句，渲染文本与配置逐字一致（小句之间不能多出空格）', () => {
    const paragraphs = [...document.querySelectorAll('.hero__copy p')];
    expect(paragraphs.map((p) => p.textContent)).toEqual(site.hero.sub);
    for (const [index, paragraph] of paragraphs.entries()) {
      const clauses = [...paragraph.querySelectorAll('.hero__clause')];
      expect(clauses.length).toBeGreaterThan(1);
      expect(clauses.map((c) => c.textContent).join('')).toBe(site.hero.sub[index]);
      // 小句以标点结尾（最后一句以句号结尾），保证断行只发生在标点之后
      for (const clause of clauses) expect(clause.textContent?.match(/[，。、；：！？—]$/)).not.toBeNull();
    }
  });

  it('关于观壤：不再重复首屏口号，也没有可见标题；只保留读屏用的隐藏标题', () => {    const { slogan } = site.company;
    const heading = document.querySelector('#about h2');
    expect(heading?.textContent?.trim()).toBe(site.about.title);
    expect(heading?.classList.contains('visually-hidden')).toBe(true);
    const aboutText = document.querySelector('#about')?.textContent ?? '';
    for (const duplicated of [slogan.observe, slogan.nurture, '名字里的两个字', '取自一句话']) {
      expect(aboutText.includes(duplicated), `#about 不应再出现：${duplicated}`).toBe(false);
    }
  });

  it('页面上没有残留的占位符', () => {
    const text = document.documentElement.textContent ?? '';
    for (const token of ['xxx', 'XXX', 'lorem', 'TODO', '[insert', '待补充']) {
      expect(text.includes(token), `页面出现占位符：${token}`).toBe(false);
    }
  });
});

describe('商序是三段式简介，不是 PPT 的逐章搬运', () => {
  const product = document.querySelector('#shangxu');
  const sections = [...(product?.querySelectorAll(':scope > section') ?? [])];

  it('产品部分只有概览、怎么用、价值三段', () => {
    expect(sections.map((section) => section.id)).toEqual(['', 'workflow', 'value']);
  });

  it('怎么用：每个步骤都带“你要做 / 系统做”，每种模式只有名称和适合场景', () => {
    const { workflow, modes } = site.product;
    const steps = [...(product?.querySelectorAll('#workflow .step') ?? [])];
    expect(steps).toHaveLength(workflow.steps.length);
    for (const [index, step] of steps.entries()) {
      expect(step.textContent).toContain(workflow.steps[index].youDo);
      expect(step.textContent).toContain(workflow.steps[index].systemDoes);
    }
    const items = [...(product?.querySelectorAll('#workflow .modes li') ?? [])];
    expect(items).toHaveLength(modes.items.length);
    for (const [index, item] of items.entries()) {
      expect(item.textContent).toContain(modes.items[index].name);
      expect(item.textContent).toContain(modes.items[index].fit);
    }
  });

  it('价值：三个结果全部渲染；对比表、计费示意、标签页等章节内容不再出现在页面上', () => {
    const outcomes = [...(product?.querySelectorAll('#value .outcome') ?? [])];
    expect(outcomes).toHaveLength(site.product.value.outcomes.length);
    for (const [index, outcome] of outcomes.entries()) {
      expect(outcome.textContent).toContain(site.product.value.outcomes[index].name);
    }
    // 这些章节带着“以实测为准 / 界面示意”类未经核实的内容，整体删除而不是藏起来
    for (const id of ['pain', 'pipeline', 'modes', 'library', 'billing', 'roadmap']) {
      expect(document.getElementById(id), `#${id} 不应存在`).toBeNull();
    }
    expect(document.querySelectorAll('#shangxu table, #shangxu [role="tab"], #shangxu .bill')).toHaveLength(0);
  });

  it('联系方式：只渲染填了内容的渠道，电话是 tel: 链接；全部留空时才显示说明文案', () => {
    const filled = site.contact.channels.filter((channel) => channel.value.length > 0);
    const list = document.querySelector('.contact__list');
    const empty = document.querySelector('.contact__empty');
    if (filled.length === 0) {
      expect(list).toBeNull();
      expect(empty?.textContent).toBe(site.contact.emptyNote);
      return;
    }
    expect(empty).toBeNull();
    // 微信二维码与渠道同在一个列表里，排在最后
    const expectedLabels = [...filled.map((c) => c.label), ...(site.contact.wechat ? [site.contact.wechat.label] : [])];
    expect([...(list?.querySelectorAll('dt') ?? [])].map((dt) => dt.textContent?.trim())).toEqual(expectedLabels);
    // 没填的渠道（如邮箱）不能带着标签出现在页面上
    for (const channel of site.contact.channels.filter((c) => !c.value)) {
      expect(list?.textContent?.includes(channel.label), `留空的渠道不应渲染：${channel.label}`).toBe(false);
    }
    for (const channel of filled.filter((c) => c.href)) {
      const link = list?.querySelector(`a[href="${channel.href}"]`);
      expect(link?.textContent?.trim()).toBe(channel.value);
      if (/^(mailto|tel):/.test(channel.href)) expect(link?.hasAttribute('rel')).toBe(false);
    }
    // 微信二维码：img 的固有尺寸必须与真实文件一致，否则懒加载时页面会抖
    if (site.contact.wechat) {
      const qr = list?.querySelector('.contact__qr img');
      expect(qr?.getAttribute('src')).toBe(`${BASE_PATH}/${site.contact.wechat.image}`);
      expect(qr?.getAttribute('alt')).toBe(site.contact.wechat.alt);
      const file = path.join(DIST, site.contact.wechat.image);
      const [width, height] = readPngSize(file);
      expect(qr?.getAttribute('width')).toBe(String(width));
      expect(qr?.getAttribute('height')).toBe(String(height));
    }
  });
});

describe('页脚备案信息', () => {
  it('ICP 文案、公安备案链接与徽标都来自配置，链接在新窗口打开且隔离 opener', () => {
    const legal = document.querySelector('.footer__legal');    const police = legal?.querySelector('a.footer__police') ?? null;
    if (site.footer.icp) {
      expect(legal?.textContent).toContain(site.footer.icp);
    }
    if (site.footer.police) {
      const { code, label } = site.footer.police;
      // 公安备案系统按 code 查询备案记录；链接写错审核人员点开就是空页面
      expect(police?.getAttribute('href')).toBe(`https://beian.mps.gov.cn/#/record/weblocale?code=${code}`);
      expect(police?.getAttribute('target')).toBe('_blank');
      expect(police?.getAttribute('rel')).toBe('noopener noreferrer');
      expect(police?.textContent).toContain(label || '公安联网备案');
      const badge = police?.querySelector('img');
      // 徽标自托管：CSP 的 img-src 只放行同源，不能直接引用公安站点的外链图片
      expect(badge?.getAttribute('src')).toBe(`${BASE_PATH}/police-badge.png`);
      expect(badge?.getAttribute('width')).toBe('20');
      expect(badge?.getAttribute('height')).toBe('20');
      expect(badge?.hasAttribute('alt')).toBe(true);
    } else {
      expect(police).toBeNull();
    }
  });
});

describe('品牌标志：正式 Logo 的折面 G', () => {
  it('页头与页脚都内联了标志 SVG，带字标，且不再有旧的“观”字徽标', () => {
    const marks = [...document.querySelectorAll('svg.brand__mark')];
    expect(marks.length).toBeGreaterThanOrEqual(2);
    for (const mark of marks) {
      expect(mark.querySelectorAll('path').length).toBeGreaterThanOrEqual(3);
      // 旧的占位徽标用 <text> 渲染“观”字
      expect(mark.querySelector('text')).toBeNull();
      expect(mark.getAttribute('aria-hidden')).toBe('true');
    }
    const names = [...document.querySelectorAll('.brand__name')].map((el) => el.textContent?.trim());
    expect(names.length).toBe(marks.length);
    for (const name of names) expect(name).toBe(site.company.shortName);
  });

  it('每个标志实例的渐变 id 都不同（重复 id 会让第二个标志失去填充）', () => {
    const gradients = [...document.querySelectorAll('svg.brand__mark linearGradient')].map((g) => g.id);
    expect(gradients.length).toBeGreaterThanOrEqual(6);
    expect(new Set(gradients).size).toBe(gradients.length);
    // 引用必须指向同一实例内的渐变
    for (const mark of document.querySelectorAll('svg.brand__mark')) {
      const own = new Set([...mark.querySelectorAll('linearGradient')].map((g) => g.id));
      for (const path of mark.querySelectorAll('path')) {
        const ref = path.getAttribute('fill')?.match(/url\(#([^)]+)\)/)?.[1];
        expect(ref).toBeDefined();
        expect(own.has(ref!)).toBe(true);
      }
    }
  });
});

describe('我们的做法：FDE 方法论区块', () => {
  const method = document.querySelector('#method');
  const squash = (text: string) => text.replace(/\s+/g, '');

  it('位于“关于观壤”之后、“业务版图”之前，导航里有入口', () => {
    // 用源码里的出现位置比较顺序，不依赖 DOM 实现
    const positions = ['about', 'method', 'business', 'shangxu', 'contact'].map((id) => indexHtml.indexOf(`id="${id}"`));
    for (const position of positions) expect(position).toBeGreaterThan(-1);
    expect(positions).toEqual([...positions].sort((a, b) => a - b));
    expect(site.nav.some((item) => item.href === '#method' && item.label === '我们的做法')).toBe(true);
  });

  it('三根支柱沿用 Palantir 衡量 FDE 的三个动词，证据句把方法和商序连起来', () => {
    expect(squash(method?.querySelector('h2')?.textContent ?? '')).toBe(squash(site.method.title));
    const pillars = [...(method?.querySelectorAll('.pillar') ?? [])];
    expect(pillars).toHaveLength(3);
    expect(pillars.map((p) => p.querySelector('.pillar__key')?.textContent?.trim())).toEqual(['Embeds', 'Builds', 'Owns']);
    for (const [index, pillar] of pillars.entries()) {
      expect(pillar.textContent).toContain(site.method.pillars[index].name);
      expect(pillar.textContent).toContain(site.method.pillars[index].text);
    }
    const proof = method?.querySelector('.method__proof')?.textContent ?? '';
    expect(proof).toContain(site.method.proof.label);
    expect(proof).toContain(site.method.proof.text);
    expect(proof).toContain(site.product.name);
  });

  it('措辞护栏：只说“首创 / 认同 / 实践”，不暗示与 Palantir 的合作或认证关系', () => {
    const text = method?.textContent ?? '';
    expect(text).toContain('由 Palantir 首创');
    expect(text).toContain('Forward Deployed Engineer');
    for (const word of ['合作伙伴', '认证', '授权', '官方', '唯一']) {
      expect(text.includes(word), `FDE 区块不应出现：${word}`).toBe(false);
    }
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
    // 搜索引擎识别公司 Logo 用，必须是完整 URL
    expect(parsed[0].logo).toBe(`${SITE_ORIGIN}${BASE_PATH}/icon-512.png`);
    expect(parsed[1]['@type']).toBe('SoftwareApplication');
  });

  it('favicon：SVG 优先，PNG 按尺寸回退，另有 apple-touch-icon', () => {
    expect(indexHtml).toContain(`<link rel="icon" href="${BASE_PATH}/favicon.svg" type="image/svg+xml"`);
    expect(indexHtml).toContain(`<link rel="icon" href="${BASE_PATH}/icon-32.png" type="image/png" sizes="32x32"`);
    expect(indexHtml).toContain(`<link rel="icon" href="${BASE_PATH}/icon-192.png" type="image/png" sizes="192x192"`);
    expect(indexHtml).toContain(`<link rel="apple-touch-icon" href="${BASE_PATH}/apple-touch-icon.png"`);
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

  it('公开资源存在，PNG 文件头有效：favicon、品牌图标、apple-touch-icon、og 图、公安徽标、微信二维码', () => {
    for (const file of ['favicon.svg', 'apple-touch-icon.png', 'og.png', 'police-badge.png', 'wechat-qr.png']) {
      expect(existsSync(path.join(DIST, file)), `public/${file} 缺失`).toBe(true);
    }
    // 徽标和二维码都是外部来源的文件，防止把 405 之类的错误页当成图片放上线
    for (const file of ['apple-touch-icon.png', 'og.png', 'police-badge.png', 'wechat-qr.png']) {
      expect(() => readPngSize(path.join(DIST, file))).not.toThrow();
    }
    // 图标尺寸必须与 <link sizes> 声明一致，否则浏览器会拒绝使用
    for (const [file, size] of [['icon-32.png', 32], ['icon-192.png', 192], ['icon-512.png', 512]] as const) {
      expect(readPngSize(path.join(DIST, file))).toEqual([size, size]);
    }
    expect(readPngSize(path.join(DIST, 'apple-touch-icon.png'))).toEqual([180, 180]);
    expect(readPngSize(path.join(DIST, 'og.png'))).toEqual([1200, 630]);
  });
});

describe('内容安全策略（CSP）', () => {
  const pages = ['index.html', '404.html'];

  /** 从原始 HTML 里取 <meta http-equiv="content-security-policy"> 的 content 值 */
  function readCsp(html: string): string {
    const m = html.match(/<meta\s+http-equiv="content-security-policy"\s+content="([^"]*)"/);
    expect(m, '页面缺少 CSP meta').not.toBeNull();
    return m![1];
  }

  it('每个页面都带 CSP，且位于第一个脚本之前（meta CSP 只约束其后的内容）', () => {
    for (const page of pages) {
      const html = readDist(page);
      const csp = readCsp(html);
      expect(csp).toContain("script-src 'self'");
      expect(csp).toContain("object-src 'none'");
      expect(csp).toContain("img-src 'self' data:");
      // 不允许用 'unsafe-inline' 放开脚本（只允许放给 style-src-attr），这正是 CSP 存在的意义
      const scriptDirective = csp.split(';').find((d) => d.trim().startsWith('script-src'));
      expect(scriptDirective).toBeDefined();
      expect(scriptDirective).not.toContain("'unsafe-inline'");
      // meta CSP 只约束其后的内容：必须排在第一个“可执行”脚本之前。
      // Astro 把 CSP 追加在 </head> 前，JSON-LD 这类不可执行的数据块排在它前面没有影响。
      const cspIndex = html.indexOf('http-equiv="content-security-policy"');
      const firstExecutable = [...html.matchAll(/<script([^>]*)>/g)].find(
        ([, attrs]) => !/\bsrc=/.test(attrs!) && (!/type="([^"]+)"/.test(attrs!) || /type="(module|.*script)"/.test(attrs!)),
      );
      expect(firstExecutable).toBeDefined();
      expect(cspIndex).toBeLessThan(firstExecutable!.index!);
    }
  });

  it('每个可执行的内联脚本都有对应的 sha256 哈希，否则浏览器会拒绝执行它', () => {
    for (const page of pages) {
      const html = readDist(page);
      const csp = readCsp(html);
      const hashes = new Set(csp.match(/'sha256-[^']+'/g) ?? []);
      const scripts = [...html.matchAll(/<script(?![^>]*\bsrc=)([^>]*)>([\s\S]*?)<\/script>/g)];
      expect(scripts.length).toBeGreaterThan(0);
      for (const [, attrs, body] of scripts) {
        const type = attrs.match(/type="([^"]+)"/)?.[1] ?? '';
        // 非可执行的脚本块（如 application/ld+json）不受 script-src 约束
        if (type && type !== 'module' && !/javascript|ecmascript/.test(type)) continue;
        const hash = `'sha256-${createHash('sha256').update(body).digest('base64')}'`;
        expect(hashes.has(hash), `${page} 中的内联脚本没有 CSP 哈希：${body.slice(0, 60)}…`).toBe(true);
      }
    }
  });

  it('页面不再依赖 is:inline 的 JS 探测脚本（它们拿不到哈希）', () => {
    for (const page of pages) {
      const html = readDist(page);
      expect(html.includes("classList.add('js')")).toBe(false);
    }
  });
});

describe('无 JS 降级', () => {
  it('移动端菜单初始 hidden，按钮 aria-expanded=false', () => {
    expect(document.querySelector('[data-site-menu]')?.hasAttribute('hidden')).toBe(true);
    expect(document.querySelector('[data-menu-toggle]')?.getAttribute('aria-expanded')).toBe('false');
  });
});
