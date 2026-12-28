import { siteSchema } from '~/lib/schema';

/**
 * 官网全部文案的唯一来源。改文案只改这个文件。
 *
 * 来源约定：
 * - 「商序」产品部分逐条来自《商序产品介绍_商务版》，不改写事实、不新增数字；
 *   PPT 标注「以实测为准」「界面示意」的内容，对应的 caveat / footnote 必须保留。
 * - 公司介绍只有口号与定位，不写团队、客户、融资等未经提供的事实。
 * - 联系方式允许留空：value 为空的渠道不会渲染。
 */
export const site = siteSchema.parse({
  company: {
    legalName: '观壤数智科技（北京）有限公司',
    shortName: '观壤数智',
    markChar: '观',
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
    { label: '业务版图', href: '#business' },
    { label: '商序产品', href: '#shangxu' },
    { label: '联系我们', href: '#contact' },
  ],
  hero: {
    sub: [
      '以 AI 赋能各行各业。',
      '从跨境电商开始，把 AI 做成业务里真正用得上的能力。',
    ],
    primaryCta: { label: '了解商序', href: '#shangxu' },
    secondaryCta: { label: '预约演示', href: '#contact' },
  },
  about: {
    title: '名字里的两个字，\n就是我们的方法',
    lead: '观壤，取自一句话：观世界之变，壤万物之生。',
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
      '我们不做“万能”的工具，而是深入一个行业，把从素材、上新到运营的真实链路走一遍，找到 AI 真正能接手的那几段，然后做深、做透。',
      '当前，我们聚焦跨境电商，推出了 AI 跨境电商运营平台「商序」。',
    ],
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
    chapters: [
      { label: '痛点', href: '#pain' },
      { label: '四道关', href: '#pipeline' },
      { label: '三步流程', href: '#workflow' },
      { label: '创作模式', href: '#modes' },
      { label: '作品库', href: '#library' },
      { label: '计费', href: '#billing' },
      { label: '路线图', href: '#roadmap' },
    ],
    pain: {
      title: '上新慢、返工多、账不清：\n出图链路卡在四个断点',
      lead: '多平台、多语言、多规格，任何一步靠人工衔接，都会拖慢整批上新。',
      items: [
        {
          consequence: '返工重做',
          title: '平台规则逐条核对，临上架才发现不合规',
          detail: 'Amazon、TikTok Shop、Shopee 等平台对尺寸、文字、语言要求各不相同，靠人逐张对照，改完再送审又是一轮。',
        },
        {
          consequence: '上新延期',
          title: '多语言副图跨角色排期，一套图从提需到交付以周计',
          detail: '运营提需、翻译、设计排版、校对分属不同角色，文件来回传，错一个词整张重出。',
        },
        {
          consequence: '成本失控',
          title: '外包按张计费，改一版再等一轮',
          detail: '批量上新成本高，临时改图排不上队；同一商品的多张副图，风格与主体一致性还要靠运气。',
        },
        {
          consequence: '账目不清',
          title: '谁用了多少、花在哪一步，月底才算得清',
          detail: '账号共用、点数不透明，单张图真实成本说不清，预算追加时没有依据。',
        },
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
      compare: {
        title: '传统做法，与用商序之后',
        dimensionLabel: '对比维度',
        beforeLabel: '传统做法',
        afterLabel: '用商序之后',
        rows: [
          {
            dimension: '出图周期',
            before: '拍摄 + 外包设计，按天 / 周排期',
            after: '分钟级生成整套',
            caveat: '以实测为准',
          },
          {
            dimension: '多语言副图',
            before: '逐语种翻译，外包排版',
            after: '配置一次，多语言同步生成',
          },
          {
            dimension: '合规检查',
            before: '人工对照平台规则逐张核对',
            after: '生成时给出站点规则检查结论',
          },
          {
            dimension: '交付整理',
            before: '人工重命名，按平台建文件夹',
            after: '按平台 + 语言自动打包下载',
          },
          {
            dimension: '费用',
            before: '按张报价，改图另计',
            after: '点数先占用后结算，逐笔可查',
          },
        ],
        note: '对比为能力机制说明；标注「以实测为准」的项，以真实测试数据为准。',
      },
    },
    pipeline: {
      title: '从生成到上架，\n四道关都在平台里',
      lead: '平台规则、真实预览和打包交付被做进同一条链路，这是商序最难被替代的一段。',
      steps: [
        { title: '生成前配置', text: '平台可多选，语言、风格、图型、输出规格一次定好。' },
        { title: '规则检查', text: '后台生成主图与多语言副图，并给出站点规则检查结论。' },
        { title: '平台预览', text: '搜索结果、桌面详情、手机轮播，按平台与语言切换。' },
        { title: '打包交付', text: '图片库按平台和语言分组，分别压缩下载，版本可恢复。' },
      ],
      keyDifference: {
        title: '上架前，\n先看到它在货架上的样子',
        lead: '在结果页或作品详情中直接打开，按电商平台与图片语言切换；还没生成完的副图会列在下方，不靠脑补白底图。',
        viewsLabel: '三种视图',
        views: ['搜索结果', '桌面详情', '手机轮播'],
      },
      preview: {
        windowTitle: '电商平台预览',
        caption: '电商平台预览：Amazon 英文站，桌面详情视图',
      },
    },
    workflow: {
      title: '从上传原图到整套成图，\n只要三步',
      lead: '系统在每一步接手重活：生成任务在后台跑完，关掉页面也不中断。',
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
          systemDoes: '后台生成主图与多语言副图，并给出站点规则检查结论。',
        },
      ],
      notes: [
        {
          title: '生成前先看方案，不满意对话改',
          text: '预览每个图位的画面与文案，可逐图编辑；改图时 AI 先列修改方案，确认后才生成，候选图并排对比后采用。',
        },
        { title: '后台运行', text: '关闭或离开页面不中断。' },
        { title: '批量模式', text: '文件夹 / ZIP + Excel 对照表。' },
      ],
    },
    modes: {
      title: '三种创作模式，\n覆盖从「没想法」到「上千 SKU」',
      lead: '同一个工作台、同一套配置与结果流程，按团队当下的情况选入口。',
      fitLabel: '适合',
      items: [
        {
          name: 'AI 创意生图',
          summary: '由 AI 设计整套商品图的画面与文案；生成前先看每个图位的方案，可逐图修改后再生成。',
          fit: '只有原图，还没想好画面效果',
          tags: ['方案预览', '对话改图', '多语言副图'],
        },
        {
          name: 'AI 模板生图',
          summary: '上传模板图，借鉴其构图、场景与排版为你的商品生成副图，并保持商品主体一致；宽高比可选「自动」。',
          fit: '有喜欢的样图，想做出同款效果',
          tags: ['样图参考', '主体一致', '自动比例'],
        },
        {
          name: '批量创意生图',
          summary: '用文件夹或 ZIP 批量导入原图，可附 Excel 对照表；按文件夹或图名自动归类，查看整批方案后一键生成全部。',
          fit: '商品多，要一次处理多个 SKU',
          tags: ['Excel 对照表', '整批生成', '单商品切换'],
        },
      ],
    },
    library: {
      title: '作品集中管：\n找得到、改得回、交得出',
      lead: '套图按平台与语言分组，排序改名即时保存，版本可恢复，权限到人。',
      features: [
        { title: '快速查找', text: '按电商平台、商品品类筛选，按商品名称或编码搜索。' },
        { title: '作品详情', text: '主图与各语言副图分组展示，可拖动排序、重命名，顺序即时保存。' },
        { title: '版本管理', text: '首次保存为 V1，可查看单图版本历史并恢复到任一版本。' },
        {
          title: '下载与权限',
          text: '按平台和语言分别打包压缩；他人作品仅可查看，管理员可操作全部成员内容。',
        },
      ],
      preview: {
        windowTitle: '图片库',
        caption: '图片库作品列表，按平台与品类筛选',
      },
    },
    billing: {
      title: '每一分点数，\n都能对到每一次调用',
      lead: '点数按报价先占用、按实际成功调用结算，多退少补。',
      points: [
        {
          title: '先占用，后结算',
          lead: '提交任务时按报价先占用点数，完成后按实际成功调用结算，多退少补。',
        },
        {
          title: '每笔扣点都有「任务小票」',
          lead: '按任务查看扣点、调用次数与出图张数，逐次调用明细可展开。',
        },
        {
          title: '五类明细，按需导出',
          lead: '每天、按任务、按账号、点数流水、账号席位，支持按日期范围导出流水。',
        },
      ],
      mock: {
        badge: '界面示意',
        panelTitle: '费用账单明细',
        balanceLabel: '可用点数（当前余额）',
        balance: '12,480',
        balanceUnit: '点',
        balanceNote: '可显示折合金额',
        consumeLabel: '区间消耗',
        consume: '8,360 点',
        consumeMeta: '1,204 次调用、2,976 张图',
        grantLabel: '区间发放',
        grant: '10,000 点',
        grantMeta: '含过期作废 0 点',
        avgLabel: '单张均价',
        avg: '2.81 点 / 张',
        avgMeta: '区间扣点 ÷ 出图张数',
        seatsLabel: '账号席位',
        seats: '4 / 5',
        seatsMeta: '已用账号数 / 席位上限',
        footnote: '面板为界面示意数据，实际以账单为准。',
      },
    },
    roadmap: {
      title: '已在路上：\n从出图工具，走向运营中枢',
      lead: '下一期在现有三大模块之上，补齐经营洞察与知识沉淀。',
      now: {
        label: '现在',
        status: '试用版 V1.0 已开放',
        modules: [
          {
            name: 'AI 图片创作',
            text: '创作工作台、AI 创意 / 模板 / 批量生图、对话改图与高级工具',
          },
          {
            name: '图片库',
            text: '作品管理、版本恢复、电商平台预览与按平台和语言打包下载',
          },
          {
            name: '账号与费用管理',
            text: '成员账号、角色与可见范围、点数余额与消耗明细',
          },
        ],
      },
      next: {
        label: '下一期',
        status: '即将推出',
        modules: [
          {
            name: '经营洞察',
            text: '运营看板、告警中心、监控任务、通知中心、数据库管理、AI 运营助手',
          },
          { name: '素材库', text: '集中存放参考素材，按站点、品类和标签管理' },
          { name: '模板知识库', text: '展示已保存的套图配方，使用配方直接开始创作' },
        ],
      },
      note: '路线图以实际发布节奏为准。',
    },
  },
  contact: {
    title: '把下一套上新，交给商序',
    lead: '期待与您携手同行。开通试用、预约演示或获取报价，请联系我们。',
    paths: [
      { name: '开通试用', text: '商序试用版 V1.0 已开放。' },
      { name: '预约演示', text: '看一遍从上传原图到打包交付的完整链路。' },
      { name: '获取报价', text: '点数与账号席位方案。' },
    ],
    channels: [
      { label: '商务对接', value: '', href: '' },
      { label: '电话 / 微信', value: '', href: '' },
      { label: '邮箱', value: '', href: '' },
    ],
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
