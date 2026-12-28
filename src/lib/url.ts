/**
 * base 路径工具。
 * `import.meta.env.BASE_URL` 在不同上下文里尾斜杠不一致（页面里是 "/base/"，端点里是 "/base"），
 * 所有 public/ 资源与站点 URL 的拼接都必须经过这里，不要手拼。
 * 当前站点部署在域名根路径（没有 base），withBase('og.png') → "/og.png"；将来若加 base 也无需改调用方。
 */
const BASE_PATH = import.meta.env.BASE_URL.replace(/\/+$/, '');

/** 把相对于站点根的路径转成带 base 的路径 */
export function withBase(path: string): string {
  return `${BASE_PATH}/${path.replace(/^\/+/, '')}`;
}

/** 带域名的绝对 URL，用于 canonical、OG、robots 等。 */
export function absoluteUrl(path: string, origin: URL): string {
  return new URL(withBase(path), origin).href;
}
