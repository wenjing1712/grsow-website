/**
 * 通用标签页（WAI-ARIA tabs 模式）。
 * 渐进增强：服务端输出全部面板（无 JS 时全部可见），初始化后才隐藏非激活面板。
 * 键盘：↑/← 上一个，↓/→ 下一个，Home / End 首尾；选中即跟随焦点。
 */

export function initTabs(): void {
  document.querySelectorAll<HTMLElement>('[data-tabs]').forEach((root) => {
    const tabs = Array.from(root.querySelectorAll<HTMLElement>('[role="tab"]'));
    if (tabs.length === 0) return;

    const panels = tabs.map((tab) => document.getElementById(tab.getAttribute('aria-controls') ?? ''));

    const select = (index: number, moveFocus: boolean) => {
      tabs.forEach((tab, i) => {
        const active = i === index;
        tab.setAttribute('aria-selected', String(active));
        tab.tabIndex = active ? 0 : -1;
        panels[i]?.toggleAttribute('hidden', !active);
      });
      if (moveFocus) tabs[index]?.focus();
    };

    tabs.forEach((tab, index) => {
      tab.addEventListener('click', () => select(index, false));
      tab.addEventListener('keydown', (event) => {
        let next: number | null = null;
        const last = tabs.length - 1;
        if (event.key === 'ArrowDown' || event.key === 'ArrowRight') next = (index + 1) % tabs.length;
        else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') next = (index - 1 + tabs.length) % tabs.length;
        else if (event.key === 'Home') next = 0;
        else if (event.key === 'End') next = last;
        if (next === null) return;
        event.preventDefault();
        select(next, true);
      });
    });

    // 以标记里 aria-selected="true" 的那一项为初始状态
    const initial = Math.max(0, tabs.findIndex((tab) => tab.getAttribute('aria-selected') === 'true'));
    select(initial, false);
  });
}

initTabs();
