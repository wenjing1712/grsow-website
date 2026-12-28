import { defineConfig, devices } from '@playwright/test';

// 与 astro.config.mjs 的 site/base 保持一致；CI 或本地已有服务时可用环境变量覆盖
// （例如打到容器上：PLAYWRIGHT_BASE_URL=http://127.0.0.1:8080/ npx playwright test）。
const BASE_URL = process.env.PLAYWRIGHT_BASE_URL ?? 'http://127.0.0.1:4321/';

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  reporter: [['list']],
  use: {
    baseURL: BASE_URL,
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'npm run preview -- --host 127.0.0.1 --port 4321',
    // 目标地址已有服务在跑（比如本地容器）时直接复用，不再启动 preview
    url: BASE_URL,
    reuseExistingServer: true,
    timeout: 60_000,
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    {
      name: 'mobile',
      use: {
        ...devices['iPhone 13'],
        // iPhone 描述文件默认拉起 WebKit；这里沿用 Chromium 内核（只需安装一种浏览器），
        // 视口、触控、DPR、UA 仍按 iPhone 模拟。要测真 Safari：npx playwright install webkit
        browserName: 'chromium',
      },
    },
  ],
});
