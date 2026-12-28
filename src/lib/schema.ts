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
    /** 品牌字标里用于徽标的单字，同时是官网 favicon 的主体。 */
    markChar: z.string().trim().length(1),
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
  about: z.object({
    ...TitleLead,
    /** 恰好两个字：观（实心）在前、壤（点阵）在后；Zod 4 的 tuple 默认严格，不允许多余项 */
    glyphs: z.tuple([
      z.object({ char: z.string().length(1), name: Text, text: Text, soil: z.literal(false) }),
      z.object({ char: z.string().length(1), name: Text, text: Text, soil: z.literal(true) }),
    ]),
    manifesto: z.array(Text).min(1),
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
    chapters: z.array(z.object({ label: Text, href: Anchor })).min(1),
    pain: z.object({
      ...TitleLead,
      items: z
        .array(z.object({ consequence: Text, title: Text, detail: Text }))
        .min(1),
    }),
    value: z.object({
      ...TitleLead,
      outcomes: z.array(z.object({ name: Text, text: Text })).min(1),
      compare: z.object({
        title: Text,
        dimensionLabel: Text,
        beforeLabel: Text,
        afterLabel: Text,
        rows: z
          .array(
            z.object({
              dimension: Text,
              before: Text,
              after: Text,
              /** PPT 原文对个别对比项标注了「以实测为准」，必须随文案一起带上线；没有标注的行不写此字段 */
              caveat: OptionalText.optional(),
            }),
          )
          .min(1),
        note: Text,
      }),
    }),
    pipeline: z.object({
      ...TitleLead,
      steps: z.array(z.object({ title: Text, text: Text })).min(1),
      keyDifference: z.object({ ...TitleLead, viewsLabel: Text, views: z.array(Text).min(1) }),
      preview: z.object({
        windowTitle: Text,
        caption: Text,
      }),
    }),
    workflow: z.object({
      ...TitleLead,
      youDoLabel: Text,
      systemDoesLabel: Text,
      steps: z.array(z.object({ title: Text, youDo: Text, systemDoes: Text })).min(1),
      notes: z.array(z.object({ title: Text, text: Text })).min(1),
    }),
    modes: z.object({
      ...TitleLead,
      fitLabel: Text,
      items: z
        .array(z.object({ name: Text, summary: Text, fit: Text, tags: z.array(Text).min(1) }))
        .min(1),
    }),
    library: z.object({
      ...TitleLead,
      features: z.array(z.object({ title: Text, text: Text })).min(1),
      preview: z.object({ windowTitle: Text, caption: Text }),
    }),
    billing: z.object({
      ...TitleLead,
      points: z.array(z.object({ ...TitleLead })).min(1),
      mock: z.object({
        badge: Text,
        panelTitle: Text,
        balanceLabel: Text,
        balance: Text,
        balanceUnit: Text,
        balanceNote: Text,
        consumeLabel: Text,
        consume: Text,
        consumeMeta: Text,
        grantLabel: Text,
        grant: Text,
        grantMeta: Text,
        avgLabel: Text,
        avg: Text,
        avgMeta: Text,
        seatsLabel: Text,
        seats: Text,
        seatsMeta: Text,
        footnote: Text,
      }),
    }),
    roadmap: z.object({
      ...TitleLead,
      now: z.object({ label: Text, status: Text, modules: z.array(z.object({ name: Text, text: Text })).min(1) }),
      next: z.object({ label: Text, status: Text, modules: z.array(z.object({ name: Text, text: Text })).min(1) }),
      note: Text,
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
