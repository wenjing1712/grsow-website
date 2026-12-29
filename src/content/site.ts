import { siteSchema } from '~/lib/schema';

/**
 * 官网全部文案的唯一来源。改文案只改这个文件。
 *
 * 来源约定：
 * - 「商序」产品部分是基于《商序产品介绍_商务版》的简介：只写定位、怎么用、能得到什么，
 *   不逐章搬运 PPT；不改写事实、不新增数字，标注「以实测为准」「界面示意」的内容不进页面。
 * - 公司介绍只有口号与定位，不写团队、客户、融资等未经提供的事实。
 * - 联系方式允许留空：value 为空的渠道不会渲染。
 */
export const site = siteSchema.parse({
  company: {
    legalName: '观壤数智科技（北京）有限公司',
    shortName: '观壤数智',
    slogan: {
      observe: '观世界之变，',
      nurture: '壤万物之生',
    },
    positioning: '以 AI 赋能各行各业',
  },
  seo: {
    title: '观壤数智科技（北京）有限公司｜以 AI 赋能各行各业',
    description:
      '观壤数智以 AI 赋能各行各业，当前聚焦跨境电商，推出 AI 跨境电商运营平台「商序」：一套商品原图，生成适配多平台、多语言的整套商品图，上架前完成合规检查与真实货架预览。观世界之变，壤万物之生。',
  },
  nav: [
    { label: '关于观壤', href: '#about' },
    { label: '我们的做法', href: '#method' },
    { label: '业务版图', href: '#business' },
    { label: '商序产品', href: '#shangxu' },
    { label: '联系我们', href: '#contact' },
  ],
  hero: {
    sub: [
      // 第一行是主句（亮色），其余是副句（灰色）
      '变化不发生在发布会上，发生在企业的车间里、表格里、订单里。',
      '前沿部署工程师，把 AI 种进你的流程——人驻场，代码落地，系统自己长出来。',
    ],
    primaryCta: { label: '了解商序', href: '#shangxu' },
    secondaryCta: { label: '预约演示', href: '#contact' },
  },
  about: {
    title: '关于观壤',
    glyphs: [
      {
        char: '观',
        name: '观，是洞察',
        text: '技术、市场与工具都在快速变化。先看见变化、看懂变化，才谈得上应对变化。我们关注 AI 每一次能力的跃迁，更追问它能在哪些真实业务里落地。',
        soil: false,
      },
      {
        char: '壤',
        name: '壤，是滋养',
        text: '土壤不站在台前，却决定什么能生长。我们希望 AI 不是悬在头顶的概念，而是托举业务的底层：接得上现有流程，用得上每天的工作，长得出持续的成果。',
        soil: true,
      },
    ],
    manifesto: [
      '观壤数智科技（北京）有限公司是一家以 AI 赋能各行各业的科技公司。',
      '当前，我们聚焦跨境电商，推出了 AI 跨境电商运营平台「商序」。',
    ],
  },
  method: {
    eyebrow: '我们的方法 · FDE',
    title: '先走进业务现场，\n再动手解决问题',
    // 括号里几乎全是英文，用半角括号：全角括号在拉丁文字旁边会露出过宽的留白
    lead: 'FDE (Forward Deployed Engineer，前沿部署工程师) 由 Palantir 首创：工程师驻到客户现场，一边吃透业务，一边动手写出能上生产的方案。我们认同这套方法，也这样工作——',
    pillars: [
      {
        key: 'Embeds',
        name: '深入现场',
        text: '进入企业内部，和一线一起把真实流程走一遍：谁在做什么、卡在哪、为什么返工。',
      },
      {
        key: 'Builds',
        name: '动手解决',
        text: '不交一份报告，而是把方案做出来：用 AI 接手链路里最该被接手的那几段，嵌进现有流程。',
      },
      {
        key: 'Owns',
        name: '对结果负责',
        text: '以业务结果验收，而不是以功能清单验收；业务变了，方案跟着变。',
      },
    ],
    proof: {
      label: '商序就是这样长出来的',
      text: '在跨境电商的上新链路里，我们找到了出图、过审、交付这几段最耗人、最容易返工的工作，交给 AI。',
    },
  },
  business: {
    title: '一个方向，逐个行业做深',
    lead: 'AI 赋能各行各业，不是同时铺开，而是一个行业一个行业地做透。',
    rows: [
      {
        industry: '跨境电商',
        status: 'live',
        statusLabel: '已落地',
        summary: '一套商品原图，生成适配多平台、多语言的整套商品图，上架前完成合规检查与真实货架预览。',
        product: '商序 · AI 跨境电商运营平台',
        linkLabel: '了解商序',
        href: '#shangxu',
      },
      {
        industry: '更多行业',
        status: 'exploring',
        statusLabel: '持续拓展',
        summary: '把在跨境电商中沉淀下来的 AI 工程方法，带到新的行业与场景。',
      },
    ],
  },
  product: {
    name: '商序',
    tagline: 'AI 跨境电商运营平台',
    status: '试用版 V1.0 已开放',
    headline: 'AI 出图，\n直接过审上架',
    summary: '一套商品原图，生成适配多平台、多语言的整套商品图，上架前完成合规检查与真实货架预览。',
    highlights: ['多平台、多语言', '站点规则检查', '按平台 / 语言打包交付'],
    platforms: ['Amazon', 'TikTok Shop', 'Shopee'],
    badge: { title: '站点规则检查', result: '已通过', meta: '3 个平台' },
    workflow: {
      title: '从上传原图到整套成图，\n只要三步',
      lead: '多平台、多语言、多规格，任何一步靠人工衔接，都会拖慢整批上新。商序把这条链路收进一个工作台，每一步的重活由系统接手。',
      youDoLabel: '你要做',
      systemDoesLabel: '系统做',
      steps: [
        {
          title: '上传原图',
          youDo: '点击选择、拖拽或粘贴商品原图（PNG / JPEG）。',
          systemDoes: '识别图片并预填商品信息，直接进入配置页。',
        },
        {
          title: '确认生图配置',
          youDo: '填写商品信息，选择平台、语言、风格、图型与输出规格。',
          systemDoes: '配置自动保存为草稿，并为每个图位生成 AI 方案。',
        },
        {
          title: '生成与确认',
          youDo: '查看成图，不满意的图片用对话继续调整。',
          systemDoes: '在后台生成主图与多语言副图，关掉页面也不中断，并给出站点规则检查结论。',
        },
      ],
    },
    modes: {
      label: '按团队当下的情况，选一种创作模式',
      fitLabel: '适合',
      items: [
        { name: 'AI 创意生图', fit: '只有原图，还没想好画面效果' },
        { name: 'AI 模板生图', fit: '有喜欢的样图，想做出同款效果' },
        { name: '批量创意生图', fit: '商品多，要一次处理多个 SKU' },
      ],
    },
    value: {
      title: '把出图、过审、交付，\n装进一个工作台',
      lead: '三个结果衡量价值：出得快、过得审、管得住。',
      outcomes: [
        {
          name: '出得快',
          text: '同一工作台跑 AI 创意、模板与批量三种模式，一套配置生成主图与多语言副图。',
        },
        {
          name: '过得审',
          text: '生成时同步完成站点规则检查，结果页直接切换平台真实货架预览。',
        },
        {
          name: '管得住',
          text: '按平台与语言分组管理，单图版本可恢复，成员权限清晰，打包即可交付。',
        },
      ],
    },
  },
  contact: {
    title: '把下一套上新，交给商序',
    lead: '期待与您携手同行。开通试用、预约演示或获取报价，请联系我们。',
    paths: [
      { name: '开通试用', text: '商序试用版 V1.0 已开放。' },
      { name: '预约演示', text: '看一遍从上传原图到打包交付的完整链路。' },
      { name: '获取报价', text: '点数与账号席位方案。' },
      { name: '聊聊你的业务', text: '不限行业。把你的流程讲给我们，一起找 AI 能接手的那几段。' },
    ],
    channels: [
      { label: '商务对接', value: '市场部', href: '' },
      { label: '电话', value: '18124034824', href: 'tel:18124034824' },
      // 邮箱还没给，留空不渲染
      { label: '邮箱', value: '', href: '' },
    ],
    wechat: {
      label: '微信',
      image: 'wechat-qr.png',
      alt: '微信二维码，扫码添加商务微信',
      note: '扫码添加商务微信',
    },
    emptyNote: '商务对接方式整理中，敬请期待。',
  },
  footer: {
    icp: '京ICP备2026092999号-1',
    police: {
      code: '63073978ddeaeaed2135e9228c946cc5',
      // 审核通过后拿到“京公网安备 xxx号”就填到这里；留空时页脚显示“公安联网备案”
      label: '',
    },
  },
});

export type { Site } from '~/lib/schema';
