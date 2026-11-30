import type { OnboardingItem, FolderChildFile } from './onboardingItems';

export type WorkspaceRhythm = 'reading' | 'dialogue' | 'practice' | 'externalize';

export interface ReadingParagraph {
  id: string;
  text: string;
}

export interface MarginNote {
  id: string;
  paragraphId: string;
  excerpt: string;
  prompt: string;
  reply: string;
  externalizeTitle: string;
}

export interface CourseStep {
  id: string;
  title: string;
  duration: string;
  done: boolean;
}

export interface DialogueMessage {
  id: string;
  role: 'user' | 'companion';
  text: string;
  challengePrompt?: string;
  branchSuggestion?: {
    title: string;
    question: string;
  };
  externalizeTitle?: string;
}

export interface PracticeExercise {
  id: string;
  prompt: string;
  contextHint: string;
  choices?: { id: string; label: string; rationale: string; isRecommended?: boolean }[];
  openPromptPlaceholder: string;
}

export interface ExternalNode {
  id: string;
  title: string;
  detail: string;
  x: number;
  y: number;
  tone: 'amber' | 'cobalt' | 'sage' | 'plum' | 'paper';
}

export interface ExternalEdge {
  id: string;
  from: string;
  to: string;
}

export interface ExplorationBranch {
  id: string;
  title: string;
  originQuestion: string;
  summary: string;
}

export interface WanderingWorkspaceBundle {
  defaultRhythm: WorkspaceRhythm;
  readingTitle: string;
  readingMeta: string;
  paragraphs: ReadingParagraph[];
  initialMarginNotes: MarginNote[];
  courseSteps: CourseStep[];
  initialDialogue: DialogueMessage[];
  practiceExercises: PracticeExercise[];
  initialNodes: ExternalNode[];
  initialEdges: ExternalEdge[];
  starterBranches: ExplorationBranch[];
}

const PRESET_BUNDLES: Record<string, WanderingWorkspaceBundle> = {
  'item-course-cafe': {
    defaultRhythm: 'dialogue',
    readingTitle: '马德里街角对话实录 · El Café de la Esquina',
    readingMeta: '西语 B1 情境剧本 · 虚拟式与礼貌语气',
    paragraphs: [
      {
        id: 'p-cafe-1',
        text: '下午五点半，阳光斜穿过马德里老城区的百叶窗。在西班牙语的日常点单与闲聊中，使用虚拟式（Subjuntivo）并不是为了炫耀语法，而是为了给句子留出一份柔和的余地——表达“我希望”、“但愿”或“我不确定是否还剩最后一块杏仁蛋糕”。',
      },
      {
        id: 'p-cafe-2',
        text: '当你对咖啡师说 “Espero que todavía quede algo de tarta de almendra” 时，quede 的元音反转传递出一种礼貌的试探；而若改用陈述式 queda，语气就会瞬间变得像在陈述一个既定事实，少了对话里的温度与呼吸感。',
      },
      {
        id: 'p-cafe-3',
        text: '试着观察真实语境中的时间感：过去未完成时（Imperfecto）铺开咖啡馆的背景光线，简单过去时（Indefinido）推开木门走进来，而虚拟式则负责承接你心里的期待与未定之数。',
      },
    ],
    initialMarginNotes: [
      {
        id: 'mn-cafe-1',
        paragraphId: 'p-cafe-2',
        excerpt: 'quede 的元音反转传递出一种礼貌的试探',
        prompt: '为什么情绪表达需要语法形式的变化？',
        reply: '在罗曼语族里，说话者把“客观事实”和“主观心理投射”在动词词尾就分流了——一旦进入愿望或不确定性，动词形态就替你完成了礼貌缓冲。',
        externalizeTitle: '虚拟式即心理缓冲',
      },
    ],
    courseSteps: [
      { id: 'cs-1', title: '1. 暖场点单与礼貌试探句式', duration: '10 min', done: true },
      { id: 'cs-2', title: '2. Espero que + 虚拟式现在时实战', duration: '20 min', done: false },
      { id: 'cs-3', title: '3. 结合过往经历闲聊天气与近况', duration: '15 min', done: false },
    ],
    initialDialogue: [
      {
        id: 'dlg-cafe-1',
        role: 'companion',
        text: '¡Buenas tardes, Ceaser! 窗外有点飘雨，刚磨好的咖啡豆香气正浓。今天我们不背变位表——假设你刚推门进来，想点一杯 Cortado，并顺口问我「但愿雨能快点停」，你会怎么组织这句西语？',
        challengePrompt: '提示：试试用 Ojalá 或 Espero que 来触发虚拟式，感受主句与从句的语气转折。',
        branchSuggestion: {
          title: '为什么西语把“希望”归入虚拟式？',
          question: '从认知语言学看，英语几乎退化了虚拟式，为什么西语却至今保留得如此鲜活？',
        },
        externalizeTitle: 'Café 点单心理语态',
      },
    ],
    practiceExercises: [
      {
        id: 'ex-cafe-1',
        prompt: '你想对同行朋友说：「我希望咖啡馆里还有靠窗的位置（quedar）」，哪一种表达更地道自然？',
        contextHint: 'Espero que 引导主观愿望，从句动词需要进入虚拟式。',
        choices: [
          {
            id: 'c1',
            label: 'Espero que todavía queda una mesa junto a la ventana.',
            rationale: 'queda 是陈述式，在 Espero que 后会使句意显得生硬且不符合 B1 语法规范。',
          },
          {
            id: 'c2',
            label: 'Espero que todavía quede una mesa junto a la ventana.',
            rationale: '精准！quedar（-ar 动词）在虚拟式现在时第三人称单数变为 quede，恰当地传递出期待与未知。',
            isRecommended: true,
          },
          {
            id: 'c3',
            label: 'Espero que todavía quedó una mesa junto a la ventana.',
            rationale: 'quedó 是简单过去时，与「此刻的愿望」时间方向冲突。',
          },
        ],
        openPromptPlaceholder: '试着用自己的话造一个你在咖啡馆会说的虚拟式句子，AI 同伴会帮你润色语气...',
      },
    ],
    initialNodes: [
      { id: 'en-1', title: 'Espero que + 虚拟式', detail: '传递期待与柔和试探', x: 56, y: 52, tone: 'amber' },
      { id: 'en-2', title: '陈述式 vs 虚拟式分水岭', detail: '既定事实 vs 心理投射', x: 300, y: 64, tone: 'cobalt' },
      { id: 'en-3', title: 'Café español 场景词库', detail: 'Cortado · Tarta · Junto a la ventana', x: 170, y: 204, tone: 'sage' },
    ],
    initialEdges: [
      { id: 'ee-1', from: 'en-1', to: 'en-2' },
      { id: 'ee-2', from: 'en-1', to: 'en-3' },
    ],
    starterBranches: [
      {
        id: 'br-cafe-mood',
        title: '西语虚拟式里的情绪温度',
        originQuestion: '为什么有些语言用语法变化表达不确定，而中文依赖语气词「吧/呢」？',
        summary: '对比罗曼语族动词屈折变化与汉语语助词的认知分工。',
      },
    ],
  },

  'item-file-ream': {
    defaultRhythm: 'reading',
    readingTitle: 'Ream: Unfolding Mutual Awareness in Human-Agent Workspaces',
    readingMeta: 'arXiv:2610.09497v1 · 第 14 页批注切片',
    paragraphs: [
      {
        id: 'p-ream-1',
        text: '当人类学习者与 AI Agent 共处同一个开放工作空间时，“互相感知（Mutual Awareness）”并不意味着把所有后台推理日志、进度条和统计数字铺满屏幕。过度的状态展示本身就是一种注意力税收，会悄悄打断深度阅读时的心流连续性。',
      },
      {
        id: 'p-ream-2',
        text: '真正优雅的协作环境应当像共用一张宽阔的木质长桌：你能余光感知同伴正在翻阅同一叠文献的哪一页，需要对话时他就在页边留白处回应；当你独自沉思或拖拽整理草图时，空间保持安静与退让。',
      },
      {
        id: 'p-ream-3',
        text: '更重要的是「上下文的不丢失」——当学习者从精读论文突然跳去验证一个数学直觉，再回到原有的论点时，工作区应当保留这一段思维折返的足迹，而不是迫使人在十几个孤立的浏览器标签页之间迷失。',
      },
    ],
    initialMarginNotes: [
      {
        id: 'mn-ream-1',
        paragraphId: 'p-ream-1',
        excerpt: '过度的状态展示本身就是一种注意力税收',
        prompt: '这不正是 Learn Space 想解决的“去仪表盘化”吗？',
        reply: '是的。传统 AI 界面把“工具可见性”误当成“协作透明度”，结果反而在学习者最需要专注时制造了认知负载（Cognitive Load）。',
        externalizeTitle: '注意力税收 vs 共桌感',
      },
    ],
    courseSteps: [
      { id: 'rs-1', title: '1. 引言：多 Agent 协作中的注意力破碎', duration: '已读', done: true },
      { id: 'rs-2', title: '2. p.14 核心论点：非侵入式相互感知', duration: '精读中', done: false },
      { id: 'rs-3', title: '3. 与 Learn Space Wandering 原型的对照', duration: '待整理', done: false },
    ],
    initialDialogue: [
      {
        id: 'dlg-ream-1',
        role: 'companion',
        text: '你在第 14 页批注了「状态感知不应打断心流」。如果我们把这篇论文的结论直接投射到你正在设计的 Wandering Mode 上——你觉得 AI 什么时候「开口」才不算打扰，什么时候「保持沉默」反而更有价值？',
        branchSuggestion: {
          title: '留白与安静设计：Silent Companion 原则',
          question: '如何设计一个不需要靠主动弹窗刷存在感的 AI 同伴？',
        },
        externalizeTitle: '非侵入式陪伴节奏',
      },
    ],
    practiceExercises: [
      {
        id: 'ex-ream-1',
        prompt: '在设计人机共享工作台时，以下哪种反馈机制最符合论文中的“低注意力税收（Low Attention Tax）”？',
        contextHint: '回想论文第 14 页对“共用长桌”的隐喻。',
        choices: [
          {
            id: 'r1',
            label: '在屏幕底部常驻一条实时滚屏的系统思考状态栏，展示 Agent 正在运行的线程数',
            rationale: '高频跳动的后台状态信息会持续吸引外周视觉注意，恰恰构成了论文批评的注意力税收。',
          },
          {
            id: 'r2',
            label: '平时将同伴收拢至页边留白或温和的视觉线索，仅在学习者划词或停顿时轻声呈现延伸视角',
            rationale: '准确！它既保留了“有人共读”的陪伴感，又将主舞台完整交还给学习者的主动思考。',
            isRecommended: true,
          },
          {
            id: 'r3',
            label: '每当用户翻页时自动弹出总结框，强制确认后再继续阅读',
            rationale: '强制模态中断会彻底破坏阅读与推理的连续节奏。',
          },
        ],
        openPromptPlaceholder: '写下你对「好的人机协作节奏」的一句判断，看看 AI 同伴是否能挑出其中的潜在反例...',
      },
    ],
    initialNodes: [
      { id: 'rn-1', title: 'Mutual Awareness 共桌感', detail: '余光可见而不喧宾夺主', x: 60, y: 58, tone: 'cobalt' },
      { id: 'rn-2', title: '注意力税收 Attention Tax', detail: '过度监控面板打断心流', x: 310, y: 72, tone: 'plum' },
      { id: 'rn-3', title: '足迹丝带替代多 Tab', detail: '保留思维折返的连续上下文', x: 185, y: 210, tone: 'paper' },
    ],
    initialEdges: [
      { id: 're-1', from: 'rn-1', to: 'rn-2' },
      { id: 're-2', from: 'rn-1', to: 'rn-3' },
    ],
    starterBranches: [
      {
        id: 'br-ream-clt',
        title: '从认知负荷理论看界面留白',
        originQuestion: '为什么降低外在认知负荷后，学习者反而更容易提出深层问题？',
        summary: '结合 Grid 中的 Cognitive Load Theory 与论文实验结果做交叉验证。',
      },
    ],
  },

  'item-dialogue-leap': {
    defaultRhythm: 'dialogue',
    readingTitle: '思辨摘记 · 隐空间重组与人类直觉跃迁',
    readingMeta: '智识对话背景材料 · 12 轮讨论沉淀',
    paragraphs: [
      {
        id: 'p-leap-1',
        text: '我们在讨论中反复碰到一个尖锐的分歧：当大语言模型在高维语义空间中完成远距离概念桥接时，它究竟是在“创造性地跳跃（Leap）”，还是仅仅在海量人类历史文本铺好的隐形铁路上高速换乘？',
      },
      {
        id: 'p-leap-2',
        text: '反过来追问人类自身：当数学家看着咖啡杯里的光影突然理解了某个拓扑不变性，这种「顿悟」是否同样依赖于身体经验、情绪重力与漫无目的的漫游——恰恰是统计共现难以模拟的那部分？',
      },
    ],
    initialMarginNotes: [],
    courseSteps: [
      { id: 'ls-1', title: '1. 界定“组合泛化”与“范式跃迁”的差异', duration: '已讨论', done: true },
      { id: 'ls-2', title: '2. 引入具身认知与跨模态隐喻反例', duration: '进行中', done: false },
      { id: 'ls-3', title: '3. 形成个人立场并沉淀至 Canvas', duration: '待收束', done: false },
    ],
    initialDialogue: [
      {
        id: 'dlg-leap-1',
        role: 'companion',
        text: '上次你掷出那句「LLMs 不能真正地 Leap」，我们停在了符号接地（Symbol Grounding）的边缘。今天我想试着反驳你一次：如果人类大脑的直觉本质上也是某种跨感官皮层的压缩与类比，那“身体经验”究竟提供了什么算法无法逼近的增量？',
        challengePrompt: '你可以直接回应我的反驳，或者从右侧摘录一句来拆解这个命题。',
        branchSuggestion: {
          title: '波兰尼「默会知识」与直觉边界',
          question: '那些“我们知道但说不出口”的直觉，如何在学习空间里被唤醒而不是被替代？',
        },
        externalizeTitle: 'Leap 与默会知识边界',
      },
    ],
    practiceExercises: [
      {
        id: 'ex-leap-1',
        prompt: '试着为「人类直觉跃迁」写下一条你目前最坚信的判据（哪怕还不成熟），看看 AI 会如何寻找它的反例：',
        contextHint: '例如从“对错误方向的敏锐厌恶”“身体痛感/情绪权重”或“提出原初问题”切入。',
        openPromptPlaceholder: '写下你的判断，例如：真正的 Leap 必须伴随对自己原有问题框架的推翻...',
      },
    ],
    initialNodes: [
      { id: 'ln-1', title: '隐空间重组', detail: '高维语义平滑插值', x: 65, y: 65, tone: 'cobalt' },
      { id: 'ln-2', title: '直觉跃迁 Leap', detail: '推翻原框架与具身惊讶', x: 315, y: 72, tone: 'amber' },
      { id: 'ln-3', title: '符号接地与默会知识', detail: '身体经验提供的非文本权重', x: 185, y: 205, tone: 'plum' },
    ],
    initialEdges: [
      { id: 'le-1', from: 'ln-1', to: 'ln-2' },
      { id: 'le-2', from: 'ln-2', to: 'ln-3' },
    ],
    starterBranches: [
      {
        id: 'br-leap-tacit',
        title: '默会知识（Tacit Knowledge）',
        originQuestion: '为什么骑自行车或画抽象画的“手感”无法靠阅读说明书学会？',
        summary: '连接《Velvet Thoughts》阅读笔记与直觉跃迁讨论。',
      },
    ],
  },

  'item-practice-subjunctive': {
    defaultRhythm: 'practice',
    readingTitle: '虚拟式现在时 · 高频情绪触发词速览',
    readingMeta: '语法直觉手记 · 4 组核心语境',
    paragraphs: [
      {
        id: 'p-sub-1',
        text: '记住一句口诀胜过死背二十条规则：陈述式描绘“眼睛看到的事实”，虚拟式描绘“心里掀起的波澜”。当你表达希望（esperar que）、怀疑（dudar que）、害怕（temer que）或建议（recomendar que）时，从句自动滑入虚拟式轨道。',
      },
      {
        id: 'p-sub-2',
        text: '需要留意的陷阱是「相信与觉得」的肯定与否定反转：Creo que viene（我觉得他会来 → 用陈述式），但一旦加上否定 No creo que venga（我不觉得他会来 → 立刻切入虚拟式），因为确定性被打破了。',
      },
    ],
    initialMarginNotes: [],
    courseSteps: [
      { id: 'ps-1', title: '1. 愿望与情感触发词（Espero / Me alegra）', duration: '5 min', done: true },
      { id: 'ps-2', title: '2. 怀疑与否定反转（No creo que...）', duration: '10 min', done: false },
      { id: 'ps-3', title: '3. 现在完成虚拟式（haya + 分词）衔接', duration: '10 min', done: false },
    ],
    initialDialogue: [
      {
        id: 'dlg-sub-1',
        role: 'companion',
        text: '很多同学在学虚拟式时会卡在「为什么 Creo que 用陈述式，No creo que 却用虚拟式」。其实很简单——当你说“我觉得”时，你在心里把它当成真事；当你说“我不觉得”时，那个事就飘进了假设的云里。要直接先做一组实战辨析吗？',
        externalizeTitle: 'Creo vs No creo 确定性反转',
      },
    ],
    practiceExercises: [
      {
        id: 'ex-sub-1',
        prompt: '否定句陷阱：「我不认为他今天能完成论文（poder）」——请选择最自然准确的虚拟式搭配：',
        contextHint: '注意 No creo que 打破了确定性，poder 词干发生元音变化 o → ue。',
        choices: [
          {
            id: 's1',
            label: 'No creo que puede terminar el artículo hoy.',
            rationale: 'puede 仍是陈述式；在 No creo que 引导下需要改为虚拟式。',
          },
          {
            id: 's2',
            label: 'No creo que pueda terminar el artículo hoy.',
            rationale: '完全准确！poder 的第一/三人称虚拟式现在时为 pueda。',
            isRecommended: true,
          },
          {
            id: 's3',
            label: 'No creo que podrá terminar el artículo hoy.',
            rationale: 'podrá 是简单将来时，虽然表达推测，但在 No creo que 句型中习惯使用虚拟式 pueda。',
          },
        ],
        openPromptPlaceholder: '用 "No creo que..." 或 "Me alegra que..." 自己造一句贴近你今天生活的西语...',
      },
    ],
    initialNodes: [
      { id: 'sn-1', title: '确定性反转定律', detail: 'Creo que(陈述) ↔ No creo que(虚拟)', x: 64, y: 58, tone: 'amber' },
      { id: 'sn-2', title: '元音反串记忆法', detail: '-ar 变 -e / -er,-ir 变 -a', x: 300, y: 74, tone: 'sage' },
    ],
    initialEdges: [{ id: 'se-1', from: 'sn-1', to: 'sn-2' }],
    starterBranches: [
      {
        id: 'br-sub-past',
        title: '顺势延展：过去未完成时与虚拟式联用',
        originQuestion: '当讲述“半年前我希望……”时，时态如何向过去迁移？',
        summary: '衔接 Grid 目标卡片中的下一步语法任务。',
      },
    ],
  },
};

export function buildWorkspaceForItem(
  item: OnboardingItem,
  subfile?: FolderChildFile
): WanderingWorkspaceBundle {
  const preset = PRESET_BUNDLES[item.id];
  if (preset) {
    if (subfile) {
      return {
        ...preset,
        readingTitle: `${subfile.name}（${item.title}）`,
        readingMeta: `${subfile.meta} · 文件夹上下文连续载入`,
      };
    }
    return preset;
  }

  const defaultRhythm: WorkspaceRhythm =
    item.kind === 'externalization-note'
      ? 'externalize'
      : item.kind === 'practice-drill'
        ? 'practice'
        : item.kind === 'glass-file' || item.kind === 'glass-folder' || item.kind === 'open-exploration'
          ? 'reading'
          : 'dialogue';

  return {
    defaultRhythm,
    readingTitle: subfile ? subfile.name : item.title,
    readingMeta: subfile ? `${item.title} · ${subfile.meta}` : item.metaLine,
    paragraphs: [
      {
        id: `p-gen-1-${item.id}`,
        text: `${item.title}——${item.subtitle}。${
          item.quote ? item.quote + ' ' : ''
        }在漫游模式中，你不需要把所有困惑都写成标准提问；直接划选这一段里的某个词，或者把突然冒出来的直觉丢进思想画布，系统会帮你守住这条线索的上下文。`,
      },
      {
        id: `p-gen-2-${item.id}`,
        text: `值得留意的是它与其他学习空间的隐性联结：无论你此刻是在推进明确目标，还是纯粹因为好奇而停留于此，尝试追问“这个概念改变了我看待哪件事的视角？”往往能激发出比标准答案更有生命力的理解。`,
      },
    ],
    initialMarginNotes: [],
    courseSteps: [
      { id: 'gs-1', title: '1. 锚定当前核心问题与直觉', duration: '进行中', done: false },
      { id: 'gs-2', title: '2. 划词拆解或开展同伴思辨', duration: '探索中', done: false },
      { id: 'gs-3', title: '3. 外部化连线并沉淀至 Canvas', duration: '待完成', done: false },
    ],
    initialDialogue: [
      {
        id: `dlg-gen-${item.id}`,
        role: 'companion',
        text: item.companionPrompt,
        externalizeTitle: item.title.slice(0, 12),
      },
    ],
    practiceExercises: [
      {
        id: `ex-gen-${item.id}`,
        prompt: `围绕「${item.title}」，试着用不依赖资料的自己的话，向一位好奇的朋友解释它的核心张力或直觉：`,
        contextHint: '主动提取（Retrieval）往往比重复阅读更能暴露理解的盲区。',
        openPromptPlaceholder: '写下你的直觉解释，AI 同伴会帮你检验逻辑漏洞与延伸可能...',
      },
    ],
    initialNodes: [
      {
        id: `gn-1-${item.id}`,
        title: item.title.slice(0, 14),
        detail: item.subtitle,
        x: 68,
        y: 66,
        tone: 'amber',
      },
      {
        id: `gn-2-${item.id}`,
        title: '待澄清的直觉边界',
        detail: '划词或对话后可把新节点拖到这里连线',
        x: 310,
        y: 120,
        tone: 'paper',
      },
    ],
    initialEdges: [{ id: `ge-1-${item.id}`, from: `gn-1-${item.id}`, to: `gn-2-${item.id}` }],
    starterBranches: [
      {
        id: `br-gen-${item.id}`,
        title: '跨领域类比联想',
        originQuestion: `如果把「${item.title}」放到另一门你熟悉的学科里，它对应什么现象？`,
        summary: '随时偏离主线，捕捉意料之外的认知桥梁。',
      },
    ],
  };
}
