// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

/**
 * 站点部署在境内服务器的容器里（nginx），正式域名 grsow.com，部署在域名根路径——不要设置 base。
 * 换域名只改 site；canonical / OG / sitemap / robots 都会跟随。
 */
export default defineConfig({
  site: 'https://grsow.com',
  // v7 默认值 'jsx' 会吃掉行内元素之间的空格（`<a>..</a> <span>` 渲染成 "ab"），显式保留经典空白语义。
  compressHTML: true,
  // 站内没有 Markdown；显式关闭语法高亮，否则开启 CSP 后构建日志会持续提示 Shiki 与 CSP 不兼容
  markdown: { syntaxHighlight: false },
  integrations: [
    sitemap({
      // 只保留目录型的正式页面（404 兜底页不进 sitemap）
      filter: (page) => new URL(page).pathname.endsWith('/'),
    }),
  ],
  security: {
    // 构建期生成 <meta http-equiv="content-security-policy">：Astro 自动为每个内联脚本/样式打哈希。
    // 境内托管环境下运营商/CDN 注入第三方脚本并不罕见，script-src 只放行同源 + 哈希，被注入的脚本会被浏览器直接拒绝执行。
    // frame-ancestors 无法通过 <meta> 下发，由 nginx 以响应头补上（见 nginx.conf）。
    csp: {
      algorithm: 'SHA-256',
      directives: [
        "default-src 'self'",
        "img-src 'self' data:",
        "font-src 'self'",
        "connect-src 'self'",
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self'",
      ],
      styleDirective: {
        // 组件上的 style="--i: 0" 这类行内属性需要放行；只放开 style-src-attr，不放开 style-src-elem
        resources: [{ resource: "'unsafe-inline'", kind: 'attribute' }],
      },
    },
  },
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
