import { expect, test } from '@playwright/test';

/**
 * 浏览器冒烟：真实渲染后的结构与交互。在 desktop 与 mobile 两个 project 上各跑一遍。
 */

test.use({ baseURL: process.env.PLAYWRIGHT_BASE_URL ?? 'http://127.0.0.1:4321/grsow-website/' });

test('首屏加载：无控制台报错、无横向溢出、衬线字体生效', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(String(e)));

  await page.goto('./', { waitUntil: 'networkidle' });
  await page.waitForTimeout(1500);

  expect(errors).toEqual([]);
  await expect(page).toHaveTitle(/观壤数智/);
  const metrics = await page.evaluate(() => ({
    scrollW: document.documentElement.scrollWidth,
    clientW: document.documentElement.clientWidth,
    fontLoaded: document.fonts.check('600 20px "GR Display"'),
    lang: document.documentElement.lang,
  }));
  expect(metrics.scrollW).toBeLessThanOrEqual(metrics.clientW);
  expect(metrics.fontLoaded).toBe(true);
  expect(metrics.lang).toBe('zh-CN');
});

test('页内锚点全部有落点；点导航后目标区块停在悬浮导航下方（scroll-padding-top 生效）', async ({ page, isMobile }) => {
  await page.goto('./', { waitUntil: 'networkidle' });
  const broken = await page.evaluate(() =>
    [...document.querySelectorAll('a[href^="#"]')]
      .map((a) => a.getAttribute('href')!.slice(1))
      .filter((id) => !document.getElementById(id)),
  );
  expect(broken).toEqual([]);

  if (isMobile) await page.locator('[data-menu-toggle]').click();
  await page.locator('a[href="#business"]:visible').first().click();
  // 平滑滚动需要时间：等目标区块顶部真正进入“导航下方”的区间（导航高 56px + 顶部间距 20px + scroll-padding）
  const landedBelowNav = () =>
    page.evaluate(() => {
      const top = document.getElementById('business')!.getBoundingClientRect().top;
      return top >= 60 && top <= 240;
    });
  await expect.poll(landedBelowNav, { timeout: 6000 }).toBe(true);
  if (isMobile) await expect(page.locator('[data-site-menu]')).toBeHidden();
});

test('首屏画布：常规模式持续绘制，减少动态时仍有一帧静态图', async ({ page, browser }) => {
  await page.goto('./', { waitUntil: 'networkidle' });
  await page.waitForTimeout(2200);
  const painted = () =>
    page.evaluate(() => {
      const c = document.querySelector('[data-terrain-field]') as HTMLCanvasElement;
      const data = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
      let n = 0;
      for (let i = 3; i < data.length; i += 4) if (data[i] > 0) n++;
      return n;
    });
  expect(await painted()).toBeGreaterThan(1000);

  const reduced = await browser.newContext({ reducedMotion: 'reduce' });
  const still = await reduced.newPage();
  await still.goto(page.url(), { waitUntil: 'networkidle' });
  await still.waitForTimeout(600);
  const stillPainted = await still.evaluate(() => {
    const c = document.querySelector('[data-terrain-field]') as HTMLCanvasElement;
    const data = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
    let n = 0;
    for (let i = 3; i < data.length; i += 4) if (data[i] > 0) n++;
    return n;
  });
  expect(stillPainted).toBeGreaterThan(1000);
  await reduced.close();
});

test('创作模式标签页：点击与方向键都能切换，非激活面板被隐藏', async ({ page }) => {
  await page.goto('./', { waitUntil: 'networkidle' });
  const tabs = page.locator('[role="tab"]');
  await expect(tabs).toHaveCount(3);
  await tabs.nth(1).scrollIntoViewIfNeeded();
  await tabs.nth(1).click();
  await expect(tabs.nth(1)).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('#mode-0-panel')).toBeHidden();
  await expect(page.locator('#mode-1-panel')).toBeVisible();

  await page.keyboard.press('ArrowDown');
  await expect(tabs.nth(2)).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('#mode-2-panel')).toBeVisible();
  await expect(tabs.nth(2)).toBeFocused();
});

test('移动端菜单：打开、滚动锁定、Esc 关闭并归还焦点（仅移动端断点）', async ({ page, isMobile }) => {
  test.skip(!isMobile, '仅移动端断点有菜单按钮');
  await page.goto('./', { waitUntil: 'networkidle' });
  const toggle = page.locator('[data-menu-toggle]');
  const menu = page.locator('[data-site-menu]');
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
  await expect(menu).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.style.overflow)).toBe('hidden');
  await expect(page.locator('[data-site-menu] a').first()).toBeFocused();

  await page.keyboard.press('Escape');
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await expect(menu).toBeHidden();
  expect(await page.evaluate(() => document.documentElement.style.overflow)).toBe('');
  await expect(toggle).toBeFocused();
});

test('键盘可达：Tab 第一下落到“跳到主要内容”，回车后焦点进入 main', async ({ page }) => {
  await page.goto('./', { waitUntil: 'networkidle' });
  await page.keyboard.press('Tab');
  await expect(page.locator('.skip-link')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#main$/);
});
