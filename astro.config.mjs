// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

/**
 * site + base 对应 GitHub Pages 项目页：https://wenjing1712.github.io/grsow-website/
 * 换成自定义域名时：site 改为 'https://你的域名'，并删除 base。
 */
export default defineConfig({
  site: 'https://wenjing1712.github.io',
  base: '/grsow-website',
  // v7 默认值 'jsx' 会吃掉行内元素之间的空格（`<a>..</a> <span>` 渲染成 "a b" 无空格），显式保留经典空白语义。
  compressHTML: true,
  integrations: [
    sitemap({
      // 托管平台的 404 兜底页会被集成映射成不带尾斜杠的 base 根地址，只保留目录型的正式页面
      filter: (page) => new URL(page).pathname.endsWith('/'),
    }),
  ],
  vite: {
    resolve: {
      alias: {
        '~': new URL('./src', import.meta.url).pathname,
      },
    },
    build: {
      // v7 的 Lightning CSS 在默认 targets 下会丢弃 -webkit-backdrop-filter、-webkit-background-clip 等前缀，
      // 这里显式声明需要兼容的浏览器，让压缩器按目标保留/生成前缀。
      cssTarget: ['chrome111', 'edge111', 'firefox114', 'safari16.4', 'ios16.4'],
    },
  },
});
