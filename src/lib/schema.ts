import { z } from 'zod';

/**
 * 站点内容契约。`src/content/site.ts` 在模块加载时 `parse`，结构不对直接让构建失败，
 * 而不是把残缺内容渲染到页面上。
 */

/** 必填文本：去空白后不能为空。 */
const Text = z.string().trim().min(1);
/** 可空文本：联系方式、备案号等上线前可能还没定的字段，允许为空，渲染层按“为空即不显示”处理。 */
const OptionalText = z.string().trim();

/** 页内锚点：只允许 `#小写-连字符`，避免出现指向不存在区块的死链。 */
const Anchor = z.string().regex(/^#[a-z0-9-]+$/, '页内锚点必须形如 #section-id');

const Cta = z.object({
  label: Text,
  href: Anchor,
});

const TitleLead = {
  title: Text,
  lead: Text,
};

export const siteSchema = z.object({
  company: z.object({
    legalName: Text,
    shortName: Text,
    slogan: z.object({
      observe: Text,
      nurture: Text,
    }),
    positioning: Text,
  }),
  seo: z.object({
    title: Text,
    description: z.string().trim().min(10).max(160),
  }),
  nav: z.array(z.object({ label: Text, href: Anchor })).min(1),
  hero: z.object({
    sub: z.array(Text).min(1),
    primaryCta: Cta,
    secondaryCta: Cta,
  }),
  /**
   * 口号已在首屏出现，这里不再重复，也没有可见标题。
   * title 只作为读屏 / 文档大纲用的隐藏标题，保证 h1 → h2 → h3 的层级不断层。
   */
  about: z.object({
    title: Text,
    /** 恰好两个字：观（实心）在前、壤（点阵）在后；Zod 4 的 tuple 默认严格，不允许多余项 */
    glyphs: z.tuple([
      z.object({ char: z.string().length(1), name: Text, text: Text, soil: z.literal(false) }),
      z.object({ char: z.string().length(1), name: Text, text: Text, soil: z.literal(true) }),
    ]),
    manifesto: z.array(Text).min(1),
  }),
  /**
   * 「我们的做法」：把 FDE 方法论讲清楚。三根支柱沿用 Palantir 衡量 FDE 的三个动词
   * （Embeds / Builds / Owns），说明我们理解的是方法本身而不是口号；proof 用商序把方法和产品连起来。
   * 措辞只写“由 Palantir 首创、我们认同并实践”，不暗示合作关系，不写未经提供的数字。
   */
  method: z.object({
    eyebrow: Text,
    title: Text,
    lead: Text,
    pillars: z.array(z.object({ key: Text, name: Text, text: Text })).length(3),
    proof: z.object({ label: Text, text: Text }),
  }),
  business: z.object({
    ...TitleLead,
    rows: z
      .array(
        z.object({
          industry: Text,
          status: z.enum(['live', 'exploring']),
          statusLabel: Text,
          summary: Text,
          product: Text.optional(),
          linkLabel: Text.optional(),
          href: Anchor.optional(),
          /** 有链接就必须有链接文案，避免渲染出空链接 */
        }).refine((row) => !row.href || !!row.linkLabel, { path: ['linkLabel'], error: '配置了 href 时必须提供 linkLabel' }),
      )
      .min(1),
  }),
  product: z.object({
    name: Text,
    tagline: Text,
    status: Text,
    headline: Text,
    summary: Text,
    highlights: z.array(Text).min(1),
    platforms: z.array(Text).min(1),
    /** 首屏截图右上角的浮动角标（来自 PPT 封面） */
    badge: z.object({ title: Text, result: Text, meta: Text }),
    /**
     * 产品部分是简介，不是 PPT 的逐章搬运：只有概览、怎么用、价值三段。
     * 痛点收进 workflow.lead 的一句话；对比表、计费、路线图等不进页面（含“以实测为准”类未经核实的数字）。
     */
    workflow: z.object({
      ...TitleLead,
      youDoLabel: Text,
      systemDoesLabel: Text,
      steps: z.array(z.object({ title: Text, youDo: Text, systemDoes: Text })).min(1),
    }),
    modes: z.object({
      label: Text,
      fitLabel: Text,
      /** 每种模式只留“名称 + 适合场景”一行，不展开长说明 */
      items: z.array(z.object({ name: Text, fit: Text })).min(1),
    }),
    value: z.object({
      ...TitleLead,
      outcomes: z.array(z.object({ name: Text, text: Text })).min(1),
    }),
  }),
  contact: z.object({
    ...TitleLead,
    paths: z.array(z.object({ name: Text, text: Text })).min(1),
    /** value 为空的渠道不渲染，页面上永远不出现占位联系方式。 */
    channels: z.array(
      z.object({
        label: Text,
        value: OptionalText,
        href: OptionalText,
      }),
    ),
    /**
     * 微信：用二维码图片展示，不写微信号。
     * image 是 public/ 下的文件名，由 `npm run qr` 从原图（src/assets/images/wechat-qr.source.png）生成清晰版。
     */
    wechat: z
      .object({
        label: Text,
        image: z.string().regex(/^[\w-]+\.png$/, '二维码图片放在 public/ 下，只填文件名'),
        alt: Text,
        note: OptionalText,
      })
      .optional(),
    emptyNote: Text,
  }),
  footer: z.object({
    icp: OptionalText,
    /** 公安联网备案：code 是备案系统给的 32 位编号（用于跳转链接），label 是页脚展示文案 */
    police: z
      .object({
        code: z.string().trim().regex(/^[0-9a-fA-F]{32}$/, '公安备案编号应为 32 位十六进制'),
        label: OptionalText,
      })
      .optional(),
  }),
});

export type Site = z.infer<typeof siteSchema>;
