import type { APIRoute } from 'astro';
import { absoluteUrl } from '~/lib/url';

/**
 * robots.txt 用端点生成而不是放 public/ 静态文件：Sitemap 地址跟着 site + base 走，换域名不会忘改。
 */
export const GET: APIRoute = ({ site }) => {
  const sitemapUrl = absoluteUrl('sitemap-index.xml', site ?? new URL('https://wenjing1712.github.io'));
  const body = ['User-agent: *', 'Allow: /', '', `Sitemap: ${sitemapUrl}`, ''].join('\n');
  return new Response(body, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
