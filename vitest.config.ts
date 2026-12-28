import { defineConfig } from 'vitest/config';

// 单测只跑纯逻辑与“构建产物”校验，不需要 Astro 插件；`npm test` 会先执行 astro build。
export default defineConfig({
  resolve: {
    alias: { '~': new URL('./src', import.meta.url).pathname },
  },
  test: {
    include: ['tests/unit/**/*.spec.ts'],
    environment: 'node',
  },
});
