/**
 * 页头导航：移动端全屏菜单开合 + 当前区块高亮。
 * 渐进增强：没有 JS 时所有锚点链接照常可用，只是没有开合动画和高亮。
 */

const MOBILE_QUERY = '(max-width: 860px)';

/** 菜单淡出时长，与 CSS 里 .menu 的 transition 保持一致 */
const CLOSE_MS = 480;

function lockScroll(lock: boolean) {
  document.documentElement.style.overflow = lock ? 'hidden' : '';
}

function setActiveLink(links: HTMLElement[], id: string | null) {
  for (const link of links) {
    const isActive = id !== null && link.getAttribute('href') === `#${id}`;
    // aria-current 比 class 更有用：读屏器会播报“当前所在位置”
    if (isActive) link.setAttribute('aria-current', 'true');
    else link.removeAttribute('aria-current');
  }
}

export function initSiteNav(): void {
  const toggle = document.querySelector<HTMLButtonElement>('[data-menu-toggle]');
  const menu = document.querySelector<HTMLElement>('[data-site-menu]');
  if (!toggle || !menu) return;

  const links = Array.from(document.querySelectorAll<HTMLElement>('[data-nav-link]'));
  const menuLinks = Array.from(menu.querySelectorAll<HTMLElement>('a'));
  const closeLabel = '关闭菜单';
  const openLabel = toggle.getAttribute('aria-label') ?? '打开菜单';
  const mq = window.matchMedia(MOBILE_QUERY);
  let isOpen = false;
  let closeTimer: number | undefined;

  const open = () => {
    window.clearTimeout(closeTimer);
    isOpen = true;
    menu.hidden = false;
    // 先取消 hidden 再下一帧加类，保证 opacity 过渡能触发
    requestAnimationFrame(() => menu.classList.add('is-open'));
    toggle.classList.add('is-open');
    toggle.setAttribute('aria-expanded', 'true');
    toggle.setAttribute('aria-label', closeLabel);
    lockScroll(true);
    menuLinks[0]?.focus({ preventScroll: true });
  };

  const close = (restoreFocus = true) => {
    if (!isOpen) return;
    isOpen = false;
    menu.classList.remove('is-open');
    toggle.classList.remove('is-open');
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-label', openLabel);
    lockScroll(false);
    if (restoreFocus && menu.contains(document.activeElement)) {
      toggle.focus({ preventScroll: true });
    }
    // 等过渡结束再真正隐藏，否则淡出会被瞬间打断
    closeTimer = window.setTimeout(() => {
      if (!isOpen) menu.hidden = true;
    }, CLOSE_MS);
  };

  toggle.addEventListener('click', () => (isOpen ? close() : open()));

  menu.addEventListener('click', (event) => {
    // 点击遮罩空白处或任一链接都关闭；链接的默认跳转照常进行
    if (event.target instanceof Element && (event.target === menu || event.target.closest('a'))) {
      close();
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && isOpen) close();
  });

  // 横屏/放大到桌面断点时菜单不再需要，静默收起且不抢焦点
  mq.addEventListener('change', (event) => {
    if (!event.matches && isOpen) close(false);
  });

  if ('IntersectionObserver' in window) {
    const sections = Array.from(document.querySelectorAll<HTMLElement>('[data-nav-section]'));
    // 以视口中部一条窄带作为“当前区块”判定区，避免长区块内高亮来回跳
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting);
        if (visible.length === 0) return;
        setActiveLink(links, visible[visible.length - 1].target.id);
      },
      { rootMargin: '-45% 0px -50% 0px', threshold: 0 },
    );
    for (const section of sections) observer.observe(section);
  }
}

initSiteNav();
