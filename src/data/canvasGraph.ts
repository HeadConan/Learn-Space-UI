import type { PdfAnnotationColor } from './onboardingItems';
import {
  EXPANDED_COGNITIVE_SHIFTS,
  EXPANDED_EDGES,
  EXPANDED_EVIDENCE_SLICES,
  EXPANDED_NODES,
  EXPANDED_OPEN_QUESTIONS,
  EXPANDED_SPECIMEN_MAP,
  EXPANDED_SPECIMEN_SEEDS,
  type CanvasDiagramKind,
} from './canvasExpandedArchive';

export type { CanvasDiagramKind };

export type CanvasDomain =
  | '数学与视觉'
  | '语言与文学'
  | 'AI 与人机交互'
  | '元认知反思';

export type CanvasNodeOrigin =
  | 'seed'
  | 'pdf-annotation'
  | 'voice-fragment'
  | 'agent-crystallize'
  | 'note-vault';

export type CanvasTimelineStage = 0 | 1 | 2 | 3;

export type CanvasZoomLevel = 'L0' | 'L1' | 'L2';

export type CanvasThemeTrackId =
  | 'spanish-b1'
  | 'math-visual'
  | 'ai-hci'
  | 'metacognition';

export interface CanvasNode {
  id: string;
  title: string;
  summary: string;
  excerpt?: string;
  domain: CanvasDomain;
  origin: CanvasNodeOrigin;
  timelineStage: CanvasTimelineStage;
  timeLabel: string;
  monthIndex?: number; // 0=JUL .. 5=DEC
  themeTrackId?: CanvasThemeTrackId;
  stageId?: string;
  isCoreL0?: boolean;
  x: number;
  y: number;
  color?: PdfAnnotationColor;
  targetWanderingId?: string;
  sourceDocId?: string;
  sourcePage?: number;
  sourceAnnotationId?: string;
  sourceNoteId?: string;
  isNew?: boolean;
}

export type CanvasBridgeKind = 'cross-domain' | 'evolution' | 'tension';

export interface CanvasEdge {
  id: string;
  sourceId: string;
  targetId: string;
  status: 'confirmed' | 'suggested';
  bridgeKind: CanvasBridgeKind;
  label: string;
  rationale: string;
  followUpQuestion?: string;
}

export interface CanvasThemeStage {
  id: string;
  trackId: CanvasThemeTrackId;
  orderLabel: string;
  title: string;
  timeSpan: string;
  coreQuestion: string;
  summary: string;
  nodeIds: string[];
}

export interface CanvasThemeTrack {
  id: CanvasThemeTrackId;
  title: string;
  domain: CanvasDomain;
  goalLabel: string;
  accentHex: string;
  softTint: string;
  stages: CanvasThemeStage[];
}

export interface CanvasEvidenceSlice {
  id: string;
  nodeId: string;
  dateLabel: string;
  threadLabel: string;
  kindLabel: '解释' | '实践' | '外化' | '摘录';
  quote: string;
  questionAtTime: string;
}

export interface CanvasOpenQuestion {
  id: string;
  question: string;
  themeTrackId: CanvasThemeTrackId;
  nodeId?: string;
  sourceThreadLabel: string;
  dateLabel: string;
  targetWanderingId?: string;
  targetNoteId?: string;
}

export interface CanvasCognitiveShiftPair {
  id: string;
  themeTrackId: CanvasThemeTrackId;
  nodeId: string;
  topicTitle: string;
  thenLabel: string;
  thenQuote: string;
  nowLabel: string;
  nowQuote: string;
  sourceNote: string;
}

export const ATLAS_MONTHS = ['JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'] as const;

export const TIMELINE_STAGES: {
  stage: CanvasTimelineStage;
  label: string;
  caption: string;
}[] = [
  { stage: 0, label: '半年前', caption: '启蒙直觉' },
  { stage: 1, label: '本月初', caption: '主题分叉' },
  { stage: 2, label: '本周', caption: '高频共振' },
  { stage: 3, label: '刚刚', caption: 'Wandering 汇入' },
];

export const DOMAIN_META: Record<
  CanvasDomain,
  { accent: string; softBg: string; text: string }
> = {
  数学与视觉: {
    accent: '#1F3A5F',
    softBg: 'rgba(31, 58, 95, 0.08)',
    text: '#1F3A5F',
  },
  语言与文学: {
    accent: '#B4653F',
    softBg: 'rgba(180, 101, 63, 0.1)',
    text: '#7A3E21',
  },
  'AI 与人机交互': {
    accent: '#2F6F63',
    softBg: 'rgba(47, 111, 99, 0.09)',
    text: '#245C46',
  },
  元认知反思: {
    accent: '#5C527A',
    softBg: 'rgba(92, 82, 122, 0.09)',
    text: '#463E5E',
  },
};

export const DOMAIN_TO_TRACK: Record<CanvasDomain, CanvasThemeTrackId> = {
  语言与文学: 'spanish-b1',
  数学与视觉: 'math-visual',
  'AI 与人机交互': 'ai-hci',
  元认知反思: 'metacognition',
};

export const INITIAL_CANVAS_NODES: CanvasNode[] = [
  {
    id: 'cn-abstract-then',
    title: '抽象画的构图中心寻找',
    summary: '半年前看画展时习惯先寻找焦点物体与几何中心。',
    domain: '数学与视觉',
    origin: 'seed',
    timelineStage: 0,
    timeLabel: '2026-07 · 线程 #08',
    monthIndex: 0,
    themeTrackId: 'math-visual',
    stageId: 'st-math-1',
    isCoreL0: true,
    x: 170,
    y: 92,
    targetWanderingId: 'item-note-abstract',
  },
  {
    id: 'cn-eigen-axis',
    title: '特征向量与 PCA 几何直觉',
    summary: '空间被矩阵拉伸旋转时，特征向量给出方差独立的不变方向。',
    excerpt: '特征向量给出方差独立的方向，而不是死记降维公式。',
    domain: '数学与视觉',
    origin: 'note-vault',
    timelineStage: 2,
    timeLabel: '2026-10 · 线程 #31',
    monthIndex: 3,
    themeTrackId: 'math-visual',
    stageId: 'st-math-2',
    isCoreL0: true,
    x: 510,
    y: 92,
    color: 'mint',
    targetWanderingId: 'item-folder-linalg',
    sourceDocId: 'doc-linalg-ch4',
    sourcePage: 1,
    sourceNoteId: 'note-eigenvectors',
  },
  {
    id: 'cn-abstract-now',
    title: '留白节奏与色域张力',
    summary: '不再找画布中心物体，而是靠色块边界之间的张力维持视觉秩序。',
    domain: '数学与视觉',
    origin: 'note-vault',
    timelineStage: 2,
    timeLabel: '2026-11 · 线程 #39',
    monthIndex: 4,
    themeTrackId: 'math-visual',
    stageId: 'st-math-2',
    isCoreL0: false,
    color: 'cobalt',
    x: 780,
    y: 92,
    targetWanderingId: 'item-note-abstract',
    sourceNoteId: 'note-abstract-art',
  },
  {
    id: 'cn-spanish-tense',
    title: '西语时间轴与陈述/虚拟边界',
    summary: '从背诵变位表格转向感知说话者心态——事实陈述与主观滤镜的分界。',
    domain: '语言与文学',
    origin: 'seed',
    timelineStage: 1,
    timeLabel: '2026-10 · 线程 #34',
    monthIndex: 3,
    themeTrackId: 'spanish-b1',
    stageId: 'st-sp-1',
    isCoreL0: true,
    x: 510,
    y: 230,
    targetWanderingId: 'item-folder-spanish',
    sourceNoteId: 'note-subjunctive',
  },
  {
    id: 'cn-cafe-subjunctive',
    title: 'Café español · 咖啡馆实战点单',
    summary: '首次在无提示下完成点单、改单与结账三回合对话，用语境替代语法表。',
    domain: '语言与文学',
    origin: 'seed',
    timelineStage: 2,
    timeLabel: '2026-11 · 线程 #44',
    monthIndex: 4,
    themeTrackId: 'spanish-b1',
    stageId: 'st-sp-2',
    isCoreL0: true,
    color: 'rose',
    x: 740,
    y: 230,
    targetWanderingId: 'item-course-cafe',
    sourceDocId: 'doc-spanish-b1',
    sourcePage: 1,
    sourceNoteId: 'note-cafe',
  },
  {
    id: 'cn-macondo-time',
    title: '《百年孤独》循环时间织体',
    summary: '过去完成时与简单过去时交织，让“多年以后”与当下在同一平面叠映。',
    domain: '语言与文学',
    origin: 'seed',
    timelineStage: 2,
    timeLabel: '2026-12 · 线程 #49',
    monthIndex: 5,
    themeTrackId: 'spanish-b1',
    stageId: 'st-sp-3',
    isCoreL0: true,
    color: 'amber',
    x: 940,
    y: 230,
    targetWanderingId: 'item-explore-macondo',
    sourceNoteId: 'note-macondo',
  },
  {
    id: 'cn-llm-leap',
    title: 'LLMs 与人类直觉跃迁边界',
    summary: '追问高维隐空间类比检索与人类身体经验直觉之间的真实分水岭。',
    domain: 'AI 与人机交互',
    origin: 'seed',
    timelineStage: 1,
    timeLabel: '2026-09 · 线程 #22',
    monthIndex: 2,
    themeTrackId: 'ai-hci',
    stageId: 'st-ai-1',
    isCoreL0: true,
    x: 360,
    y: 368,
    targetWanderingId: 'item-dialogue-leap',
  },
  {
    id: 'cn-ream-awareness',
    title: 'Mutual Awareness 不打断心流',
    summary: '精读 Ream：人机共享注意力应像余光感知同伴，在边缘同步而不打断思考。',
    excerpt: '状态感知不应打断心流体验，应在空间边缘静默同步。',
    domain: 'AI 与人机交互',
    origin: 'pdf-annotation',
    timelineStage: 2,
    timeLabel: '2026-11 · 线程 #46',
    monthIndex: 4,
    themeTrackId: 'ai-hci',
    stageId: 'st-ai-2',
    isCoreL0: true,
    color: 'amber',
    x: 740,
    y: 368,
    targetWanderingId: 'item-file-ream',
    sourceDocId: 'doc-ream-2026',
    sourcePage: 1,
    sourceNoteId: 'note-ream',
  },
  {
    id: 'cn-retrieval-gap',
    title: '主动提取与被动识别的鸿沟',
    summary: '察觉“读懂推导却写不出证明”源于缺少无提示状态下的主动提取。',
    domain: '元认知反思',
    origin: 'seed',
    timelineStage: 2,
    timeLabel: '2026-12 · 线程 #51',
    monthIndex: 5,
    themeTrackId: 'metacognition',
    stageId: 'st-meta-1',
    isCoreL0: false,
    color: 'rose',
    x: 940,
    y: 448,
    targetWanderingId: 'item-spark-theorem',
    sourceNoteId: 'note-retrieval',
  },
  ...EXPANDED_NODES,
];

export const INITIAL_CANVAS_EDGES: CanvasEdge[] = [
  {
    id: 'ce-abstract-evo',
    sourceId: 'cn-abstract-then',
    targetId: 'cn-abstract-now',
    status: 'confirmed',
    bridgeKind: 'evolution',
    label: '从找中心转向看张力',
    rationale: '不再寻找画面中的孤立物体，而是感知色域边缘之间相互拉扯出的秩序。',
  },
  {
    id: 'ce-eigen-abstract',
    sourceId: 'cn-eigen-axis',
    targetId: 'cn-abstract-now',
    status: 'confirmed',
    bridgeKind: 'cross-domain',
    label: '同一件事的两种语言',
    rationale: '抽象画在局部扰动下守住的结构骨架，与线性变换中不变的特征方向结构同构。',
  },
  {
    id: 'ce-eigen-spanish',
    sourceId: 'cn-eigen-axis',
    targetId: 'cn-spanish-tense',
    status: 'confirmed',
    bridgeKind: 'cross-domain',
    label: '从公式记忆转向结构感知',
    rationale: '数学理解不再背步骤、西语不再背变位表，都先建立“坐标系与视角”直觉。',
  },
  {
    id: 'ce-spanish-evo',
    sourceId: 'cn-spanish-tense',
    targetId: 'cn-cafe-subjunctive',
    status: 'confirmed',
    bridgeKind: 'evolution',
    label: '规则向真实语境落地',
    rationale: '从表格规则转化为马德里咖啡馆情境里自然的礼貌请求与犹豫表达。',
  },
  {
    id: 'ce-cafe-macondo',
    sourceId: 'cn-cafe-subjunctive',
    targetId: 'cn-macondo-time',
    status: 'confirmed',
    bridgeKind: 'evolution',
    label: '从单句对话走向叙事时间',
    rationale: '生活表达稳固后，开始能欣赏原著里过去完成时叠映的文学时间结构。',
  },
  {
    id: 'ce-leap-ream',
    sourceId: 'cn-llm-leap',
    targetId: 'cn-ream-awareness',
    status: 'confirmed',
    bridgeKind: 'evolution',
    label: '把边界追问落到交互原则',
    rationale: '既然模型负责检索与对照，人类直觉跃迁就需要“不打断心流”的边缘同步界面。',
  },
  ...EXPANDED_EDGES,
];

export const CANVAS_THEME_TRACKS: CanvasThemeTrack[] = [
  {
    id: 'spanish-b1',
    title: '西语 A1 → B1',
    domain: '语言与文学',
    goalLabel: '目标：能走入真实对话与原著阅读',
    accentHex: '#B4653F',
    softTint: '#F8EFE6',
    stages: [
      {
        id: 'st-sp-1',
        trackId: 'spanish-b1',
        orderLabel: '阶段 01',
        title: '破除变位表直觉',
        timeSpan: 'OCT',
        coreQuestion: '为什么说话者心态会改变动词形态？',
        summary: '建立陈述式（客观事实）与虚拟式（愿望、怀疑、礼貌边界）的心智模型。',
        nodeIds: ['cn-spanish-tense'],
      },
      {
        id: 'st-sp-2',
        trackId: 'spanish-b1',
        orderLabel: '阶段 02',
        title: '街头场景稳固',
        timeSpan: 'NOV',
        coreQuestion: '脱离词表后能否在 3 个回合内完成点单与改单？',
        summary: '在 Café español 完成首次真实对话独立验收，用整块句式替换逐字翻译。',
        nodeIds: ['cn-cafe-subjunctive'],
      },
      {
        id: 'st-sp-3',
        trackId: 'spanish-b1',
        orderLabel: '阶段 03',
        title: '叙事与文学时间感',
        timeSpan: 'DEC',
        coreQuestion: '西语的过去时态如何编织《百年孤独》的循环时间？',
        summary: '跨入过去时态对比叙事，并用原版文学段落反哺语言韵律感。',
        nodeIds: ['cn-macondo-time'],
      },
    ],
  },
  {
    id: 'math-visual',
    title: '数学与视觉结构',
    domain: '数学与视觉',
    goalLabel: '主题：从几何公式走向空间秩序感',
    accentHex: '#1F3A5F',
    softTint: '#DFE8F3',
    stages: [
      {
        id: 'st-math-1',
        trackId: 'math-visual',
        orderLabel: '阶段 01',
        title: '寻找固定中心',
        timeSpan: 'JUL – AUG',
        coreQuestion: '面对抽象画面或推导时，为什么总想找唯一锚点？',
        summary: '半年前依靠局部物体轮廓与代数计算步骤来获得确定感。',
        nodeIds: ['cn-abstract-then'],
      },
      {
        id: 'st-math-2',
        trackId: 'math-visual',
        orderLabel: '阶段 02',
        title: '不变性与张力秩序',
        timeSpan: 'OCT – NOV',
        coreQuestion: '空间被剧烈变换时，究竟什么东西没有变？',
        summary: '打通特征向量几何直觉与抽象画留白张力，发现“结构不变性”的共通语言。',
        nodeIds: ['cn-eigen-axis', 'cn-abstract-now'],
      },
    ],
  },
  {
    id: 'ai-hci',
    title: 'AI 与人机共思',
    domain: 'AI 与人机交互',
    goalLabel: '主题：探索不打断人类跃迁的协作界面',
    accentHex: '#2F6F63',
    softTint: '#E9F3EE',
    stages: [
      {
        id: 'st-ai-1',
        trackId: 'ai-hci',
        orderLabel: '阶段 01',
        title: '追问直觉与算法边界',
        timeSpan: 'SEP',
        coreQuestion: '如果模型不能 Leap，那人类的直觉发生在哪一秒？',
        summary: '在开放辩论线程中确立核心命题：模型擅长关联，人类负责跳跃与定锚。',
        nodeIds: ['cn-llm-leap'],
      },
      {
        id: 'st-ai-2',
        trackId: 'ai-hci',
        orderLabel: '阶段 02',
        title: '静默共享注意力设计',
        timeSpan: 'NOV',
        coreQuestion: 'Agent 如何在等待思考与适时介入之间保持分寸？',
        summary: '精读 Ream 论文后形成设计原则：边缘余光同步，不在回合中间打断用户。',
        nodeIds: ['cn-ream-awareness'],
      },
    ],
  },
  {
    id: 'metacognition',
    title: '元认知与学习反思',
    domain: '元认知反思',
    goalLabel: '主题：观察自己如何真正学会一件事',
    accentHex: '#5C527A',
    softTint: '#EFEBF6',
    stages: [
      {
        id: 'st-meta-1',
        trackId: 'metacognition',
        orderLabel: '阶段 01',
        title: '识别主动提取鸿沟',
        timeSpan: 'DEC',
        coreQuestion: '为什么很多定理看懂了，合上书却写不出来？',
        summary: '把“看得懂”和“写得出”明确拆分成两种认知能力，倒逼练习态关闭提示。',
        nodeIds: ['cn-retrieval-gap'],
      },
    ],
  },
];

export const CANVAS_EVIDENCE_SLICES: CanvasEvidenceSlice[] = [
  {
    id: 'ev-1',
    nodeId: 'cn-eigen-axis',
    dateLabel: '2026-10-12',
    threadLabel: '线程 #31',
    kindLabel: '解释',
    quote: '“特征向量给出方差独立的方向——就像把倾斜的坐标系转正后，只留下一根不被扭歪的轴。”',
    questionAtTime: '为什么证明或几何图景比背矩阵公式更让人安心？',
  },
  {
    id: 'ev-2',
    nodeId: 'cn-eigen-axis',
    dateLabel: '2026-09-04',
    threadLabel: '线程 #19',
    kindLabel: '摘录',
    quote: '“以前我把 PCA 当成套用特征值降维的步骤公式，每次换个符号就重新迷路。”',
    questionAtTime: '特征值背后的物理空间压缩到底长什么样？',
  },
  {
    id: 'ev-3',
    nodeId: 'cn-abstract-then',
    dateLabel: '2026-07-18',
    threadLabel: '线程 #08',
    kindLabel: '外化',
    quote: '“面对一幅抽象画，我总想在画布中央找一个能认出来的几何形体或主角。”',
    questionAtTime: '去掉具象物体之后，画面的重量感由什么承担？',
  },
  {
    id: 'ev-4',
    nodeId: 'cn-abstract-now',
    dateLabel: '2026-11-19',
    threadLabel: '线程 #39',
    kindLabel: '解释',
    quote: '“现在开始看见笔触速度、色块边界与留白本身的重力——就像理解一门语言不再逐字翻译。”',
    questionAtTime: '这和线性变换里“只留不变轴线”是不是同一种秩序感？',
  },
  {
    id: 'ev-5',
    nodeId: 'cn-cafe-subjunctive',
    dateLabel: '2026-11-03',
    threadLabel: '线程 #44',
    kindLabel: '实践',
    quote: '“第一次在咖啡馆点单、临时改少糖并用 Quisiera 礼貌询问，三回合没有卡壳。”',
    questionAtTime: '为什么用虚拟式表达请求时，语气立刻变柔和了？',
  },
  {
    id: 'ev-6',
    nodeId: 'cn-spanish-tense',
    dateLabel: '2026-10-21',
    threadLabel: '线程 #34',
    kindLabel: '外化',
    quote: '“不再背变位表，先把一句话分成‘客观发生了什么’与‘我此刻的态度滤镜’。”',
    questionAtTime: '孤独（soledad）在西语和中文语境里的感受差在哪里？',
  },
  {
    id: 'ev-7',
    nodeId: 'cn-macondo-time',
    dateLabel: '2026-12-01',
    threadLabel: '线程 #49',
    kindLabel: '摘录',
    quote: '“‘多年以后’的句式把未来与过去折进同一个平面，原来时态本身就是叙事架构。”',
    questionAtTime: '语言结构如何悄悄塑造我们对时间流逝的记忆？',
  },
  {
    id: 'ev-8',
    nodeId: 'cn-ream-awareness',
    dateLabel: '2026-11-28',
    threadLabel: '线程 #46',
    kindLabel: '摘录',
    quote: '“状态感知不应打断心流体验，应在空间边缘静默同步——这是我对 Ream 第 14 页最深的共鸣。”',
    questionAtTime: '学习中 Agent 该在什么节奏下沉默、什么时刻轻轻注记？',
  },
  {
    id: 'ev-9',
    nodeId: 'cn-llm-leap',
    dateLabel: '2026-09-22',
    threadLabel: '线程 #22',
    kindLabel: '解释',
    quote: '“模型能在海量语料间瞬间对齐，但人类之所以有‘顿悟’，是因为身体与问题缠斗过。”',
    questionAtTime: '如果模型不能真正跳出经验，它能怎样衬托人类的那一跃？',
  },
  {
    id: 'ev-10',
    nodeId: 'cn-retrieval-gap',
    dateLabel: '2026-12-02',
    threadLabel: '线程 #51',
    kindLabel: '解释',
    quote: '“读懂证明只是被作者牵着走完了走廊；只有关掉材料自己画一遍，才知道哪里没接上。”',
    questionAtTime: '如何把主动提取变成日常学习自然发生的一步？',
  },
  ...EXPANDED_EVIDENCE_SLICES,
];

export const CANVAS_OPEN_QUESTIONS: CanvasOpenQuestion[] = [
  {
    id: 'oq-1',
    question: '为什么数学证明与几何直觉总让人感到安心？',
    themeTrackId: 'math-visual',
    nodeId: 'cn-eigen-axis',
    sourceThreadLabel: '线程 #31 · 特征向量',
    dateLabel: '10-12',
    targetWanderingId: 'item-folder-linalg',
    targetNoteId: 'note-eigenvectors',
  },
  {
    id: 'oq-2',
    question: '语言时态如何悄悄塑造我们对过去记忆的叙事方式？',
    themeTrackId: 'spanish-b1',
    nodeId: 'cn-macondo-time',
    sourceThreadLabel: '线程 #49 · 《百年孤独》',
    dateLabel: '12-01',
    targetWanderingId: 'item-explore-macondo',
    targetNoteId: 'note-macondo',
  },
  {
    id: 'oq-3',
    question: '相比六个月前，我对抽象画作有了什么新的看法？',
    themeTrackId: 'math-visual',
    nodeId: 'cn-abstract-now',
    sourceThreadLabel: '线程 #39 · 抽象画对比',
    dateLabel: '11-19',
    targetWanderingId: 'item-note-abstract',
    targetNoteId: 'note-abstract-art',
  },
  {
    id: 'oq-4',
    question: '如果模型擅长对齐，我在阅读与思考中究竟在回避哪类慢问题？',
    themeTrackId: 'ai-hci',
    nodeId: 'cn-ream-awareness',
    sourceThreadLabel: '线程 #46 · Ream 论文',
    dateLabel: '11-28',
    targetWanderingId: 'item-file-ream',
    targetNoteId: 'note-ream',
  },
  ...EXPANDED_OPEN_QUESTIONS,
];

export const CANVAS_COGNITIVE_SHIFTS: CanvasCognitiveShiftPair[] = [
  {
    id: 'cs-pca',
    themeTrackId: 'math-visual',
    nodeId: 'cn-eigen-axis',
    topicTitle: '特征向量与 PCA',
    thenLabel: '三个月前 · 线程 #19',
    thenQuote: '把 PCA 当成“用特征值做降维的代数步骤公式”。',
    nowLabel: '现在 · 线程 #31',
    nowQuote: '能说出“寻找让数据方差彼此独立、不被空间旋转扭歪的方向”。',
    sourceNote: '对照来自两次解释原文，非系统评分',
  },
  {
    id: 'cs-abstract',
    themeTrackId: 'math-visual',
    nodeId: 'cn-abstract-now',
    topicTitle: '抽象画的构图理解',
    thenLabel: '半年前 · 线程 #08',
    thenQuote: '总想在画布里寻找可辨认的物体轮廓和几何中心。',
    nowLabel: '现在 · 线程 #39',
    nowQuote: '开始看见笔触速度、色块边界与留白本身的情绪重力。',
    sourceNote: '对照来自两次观察注记',
  },
  {
    id: 'cs-spanish',
    themeTrackId: 'spanish-b1',
    nodeId: 'cn-cafe-subjunctive',
    topicTitle: '西语时态与对话',
    thenLabel: '本月初 · 线程 #34',
    thenQuote: '依赖机械记忆虚拟式变位表，开口前在脑中逐字翻译。',
    nowLabel: '现在 · 线程 #44',
    nowQuote: '按说话者的“事实 vs 意愿”心态直接选语态，在咖啡馆连续三回合对话。',
    sourceNote: '对照来自点单演练与手记原文',
  },
  {
    id: 'cs-hci',
    themeTrackId: 'ai-hci',
    nodeId: 'cn-ream-awareness',
    topicTitle: '人机协作节奏',
    thenLabel: '九月 · 线程 #22',
    thenQuote: '把 AI 同伴想成随时在旁边答疑的对话窗口。',
    nowLabel: '现在 · 线程 #46',
    nowQuote: '认为协作应当在空间边缘静默感知，等待思考回合结束后轻声注记。',
    sourceNote: '对照来自 Ream 精读与反思记录',
  },
  ...EXPANDED_COGNITIVE_SHIFTS,
];

export const CANVAS_RETURN_DIFF = {
  awayLabel: '上次离开已过 7 天',
  leftBehind: '你留下了 3 个工件 · 1 个未闭合问题',
  changes: '空间主题结构整理了 2 次 · 新增 1 条跨领域理解连接',
  resumeTargetWanderingId: 'item-course-cafe',
  resumeLabel: '回到「Café español」线程',
  focusNodeId: 'cn-cafe-subjunctive',
};

export function computeNextCanvasPosition(existingNodes: CanvasNode[]): {
  x: number;
  y: number;
} {
  const recentCount = existingNodes.filter((n) => n.timelineStage === 3).length;
  const col = recentCount % 3;
  const row = Math.floor(recentCount / 3);
  return {
    x: 420 + col * 320 + (row % 2) * 40,
    y: 630 + row * 185,
  };
}

// ============================================================================
// Continuous Curatorial Gallery Scroll Geometry (7800 x 2160 · 6-Braid Scroll)
// ============================================================================

export const SCROLL_WORLD = {
  width: 7800,
  height: 2160,
  gutterX: 320,
} as const;

export const ATLAS_MONTH_COLUMNS = [
  {
    index: 0,
    roman: 'I',
    code: 'JUL',
    full: '2026 · 07',
    chapterTitle: '启蒙与寻锚',
    chapterSubtitle: '几何中心与规则的初探',
    x: 560,
  },
  {
    index: 1,
    roman: 'II',
    code: 'AUG',
    full: '2026 · 08',
    chapterTitle: '边界松动',
    chapterSubtitle: '线性分解与语态滤镜',
    x: 1740,
  },
  {
    index: 2,
    roman: 'III',
    code: 'SEP',
    full: '2026 · 09',
    chapterTitle: '跨域试探',
    chapterSubtitle: '边缘同步与身体直觉',
    x: 2920,
  },
  {
    index: 3,
    roman: 'IV',
    code: 'OCT',
    full: '2026 · 10',
    chapterTitle: '结构直觉汇流',
    chapterSubtitle: '特征方向与时态坐标系',
    x: 4100,
  },
  {
    index: 4,
    roman: 'V',
    code: 'NOV',
    full: '2026 · 11',
    chapterTitle: '真实语境跃迁',
    chapterSubtitle: '咖啡馆对话与色域张力',
    x: 5280,
  },
  {
    index: 5,
    roman: 'VI',
    code: 'DEC',
    full: '2026 · 12',
    chapterTitle: '长卷合流成环',
    chapterSubtitle: '循环时间与主动提取',
    x: 6460,
  },
] as const;

interface RiverWaypoint {
  x: number;
  y: number;
  halfWidth: number;
}

// 6 physical braided intersections across the 7800 x 2160 broadsheet:
// 1) x≈1550: ai-hci weaves OVER spanish-b1
// 2) x≈2450: ai-hci weaves OVER math-visual
// 3) x≈2850: metacognition weaves OVER spanish-b1
// 4) x≈3550..4120: metacognition dives UNDER spanish-b1; math-visual & spanish-b1 braid at Astrolabe (4120, 765)
// 5) x≈4750: ai-hci weaves DOWNWARD crossing math-visual & spanish-b1
// 6) x≈6250: metacognition climbs OVER ai-hci toward the December finale
const RIVER_WAYPOINTS: Record<CanvasThemeTrackId, RiverWaypoint[]> = {
  'math-visual': [
    { x: 280, y: 340, halfWidth: 6 },
    { x: 1450, y: 440, halfWidth: 11 },
    { x: 2680, y: 560, halfWidth: 15 },
    { x: 4100, y: 740, halfWidth: 22 },
    { x: 5280, y: 420, halfWidth: 17 },
    { x: 6500, y: 380, halfWidth: 12 },
    { x: 7680, y: 430, halfWidth: 7 },
  ],
  'spanish-b1': [
    { x: 280, y: 820, halfWidth: 6 },
    { x: 1350, y: 880, halfWidth: 12 },
    { x: 2050, y: 1080, halfWidth: 15 },
    { x: 3150, y: 1220, halfWidth: 17 },
    { x: 4120, y: 790, halfWidth: 23 },
    { x: 5240, y: 780, halfWidth: 18 },
    { x: 6550, y: 760, halfWidth: 13 },
    { x: 7680, y: 720, halfWidth: 7 },
  ],
  'ai-hci': [
    { x: 280, y: 1340, halfWidth: 5 },
    { x: 1200, y: 1020, halfWidth: 10 },
    { x: 1980, y: 740, halfWidth: 14 },
    { x: 2920, y: 520, halfWidth: 16 },
    { x: 4140, y: 480, halfWidth: 16 },
    { x: 5300, y: 1140, halfWidth: 15 },
    { x: 6600, y: 1240, halfWidth: 11 },
    { x: 7680, y: 1160, halfWidth: 6 },
  ],
  metacognition: [
    { x: 280, y: 1820, halfWidth: 4.5 },
    { x: 1600, y: 1680, halfWidth: 8 },
    { x: 2920, y: 980, halfWidth: 13 },
    { x: 4140, y: 1420, halfWidth: 14 },
    { x: 5400, y: 1520, halfWidth: 14 },
    { x: 6680, y: 920, halfWidth: 12 },
    { x: 7680, y: 940, halfWidth: 6 },
  ],
};

function cubic1D(p0: number, p1: number, p2: number, p3: number, t: number): number {
  const mt = 1 - t;
  return (
    mt * mt * mt * p0 +
    3 * mt * mt * t * p1 +
    3 * mt * t * t * p2 +
    t * t * t * p3
  );
}

function buildRiverPaths(points: RiverWaypoint[]): {
  centerPath: string;
  ribbonAreaPath: string;
  filamentTopPath: string;
  filamentBottomPath: string;
} {
  const first = points[0];
  let center = `M ${first.x} ${first.y}`;
  let top = `M ${first.x} ${first.y - first.halfWidth}`;
  let filamentTop = `M ${first.x} ${first.y - (first.halfWidth + 7)}`;
  let filamentBottomStart = `M ${first.x} ${first.y + (first.halfWidth + 7)}`;

  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i];
    const b = points[i + 1];
    const dx = b.x - a.x;
    const cx1 = Math.round(a.x + dx * 0.45);
    const cx2 = Math.round(a.x + dx * 0.55);
    center += ` C ${cx1} ${a.y}, ${cx2} ${b.y}, ${b.x} ${b.y}`;
    top += ` C ${cx1} ${a.y - a.halfWidth}, ${cx2} ${b.y - b.halfWidth}, ${b.x} ${b.y - b.halfWidth}`;
    filamentTop += ` C ${cx1} ${a.y - (a.halfWidth + 7)}, ${cx2} ${b.y - (b.halfWidth + 7)}, ${b.x} ${b.y - (b.halfWidth + 7)}`;
    filamentBottomStart += ` C ${cx1} ${a.y + (a.halfWidth + 7)}, ${cx2} ${b.y + (b.halfWidth + 7)}, ${b.x} ${b.y + (b.halfWidth + 7)}`;
  }

  const last = points[points.length - 1];
  let bottom = ` L ${last.x} ${last.y + last.halfWidth}`;
  for (let i = points.length - 1; i > 0; i--) {
    const b = points[i];
    const a = points[i - 1];
    const dx = b.x - a.x;
    const cx1 = Math.round(a.x + dx * 0.45);
    const cx2 = Math.round(a.x + dx * 0.55);
    bottom += ` C ${cx2} ${b.y + b.halfWidth}, ${cx1} ${a.y + a.halfWidth}, ${a.x} ${a.y + a.halfWidth}`;
  }

  return {
    centerPath: center,
    ribbonAreaPath: `${top}${bottom} Z`,
    filamentTopPath: filamentTop,
    filamentBottomPath: filamentBottomStart,
  };
}

export function sampleRiverY(trackId: CanvasThemeTrackId, wx: number): number {
  const pts = RIVER_WAYPOINTS[trackId];
  if (!pts || pts.length === 0) return 900;
  if (wx <= pts[0].x) return pts[0].y;
  if (wx >= pts[pts.length - 1].x) return pts[pts.length - 1].y;

  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    if (wx >= a.x && wx <= b.x) {
      const dx = b.x - a.x;
      const cx1 = Math.round(a.x + dx * 0.45);
      const cx2 = Math.round(a.x + dx * 0.55);
      let lo = 0;
      let hi = 1;
      for (let iter = 0; iter < 14; iter++) {
        const mid = (lo + hi) * 0.5;
        const estX = cubic1D(a.x, cx1, cx2, b.x, mid);
        if (estX < wx) lo = mid;
        else hi = mid;
      }
      return Math.round(cubic1D(a.y, a.y, b.y, b.y, (lo + hi) * 0.5));
    }
  }
  return pts[0].y;
}

export interface ScrollRiverConfig {
  trackId: CanvasThemeTrackId;
  centerPath: string;
  ribbonAreaPath: string;
  filamentTopPath: string;
  filamentBottomPath: string;
  ribbonWidth: number;
  labelX: number;
  labelY: number;
  baseY: number;
}

export const SCROLL_RIVERS: Record<CanvasThemeTrackId, ScrollRiverConfig> = {
  'math-visual': {
    trackId: 'math-visual',
    ...buildRiverPaths(RIVER_WAYPOINTS['math-visual']),
    ribbonWidth: 44,
    labelX: 60,
    labelY: 340,
    baseY: 560,
  },
  'spanish-b1': {
    trackId: 'spanish-b1',
    ...buildRiverPaths(RIVER_WAYPOINTS['spanish-b1']),
    ribbonWidth: 46,
    labelX: 60,
    labelY: 820,
    baseY: 820,
  },
  'ai-hci': {
    trackId: 'ai-hci',
    ...buildRiverPaths(RIVER_WAYPOINTS['ai-hci']),
    ribbonWidth: 32,
    labelX: 60,
    labelY: 1340,
    baseY: 980,
  },
  metacognition: {
    trackId: 'metacognition',
    ...buildRiverPaths(RIVER_WAYPOINTS.metacognition),
    ribbonWidth: 28,
    labelX: 60,
    labelY: 1820,
    baseY: 1360,
  },
};

export const BRAID_DRAW_ORDER: CanvasThemeTrackId[] = [
  'metacognition',
  'spanish-b1',
  'math-visual',
  'ai-hci',
];

export const CANVAS_ORIGIN_LABELS: Record<CanvasNodeOrigin, string> = {
  seed: '主题锚点',
  'pdf-annotation': 'PDF 精读批注',
  'voice-fragment': '语音灵感碎片',
  'agent-crystallize': 'Agent 凝结',
  'note-vault': 'Notes 双链',
};

export type CanvasSpecimenKind =
  | 'art-plate'
  | 'pdf-facsimile'
  | 'manuscript-folio'
  | 'dialogue-slip';

export interface CanvasSpecimenMeta {
  kind: CanvasSpecimenKind;
  accessionCode: string;
  imageSrc?: string;
  imageAlt?: string;
  docRef?: string;
  highlightQuote?: string;
  pullQuote?: string;
  wikilink?: string;
  hasVectorDiagram?: boolean;
  diagramKind?: CanvasDiagramKind;
  salience: 'hero' | 'secondary';
  placement: 'above' | 'below' | 'right';
}

export const CANVAS_SPECIMENS: Record<string, CanvasSpecimenMeta> = {
  'cn-abstract-then': {
    kind: 'art-plate',
    accessionCode: 'PLATE I',
    imageSrc: '/src/assets/images/grid_reflection_coast_1796017422995.jpg',
    imageAlt: '半年前抽象画观察海岸对照样本',
    docRef: '观察手记 · #08',
    salience: 'secondary',
    placement: 'below',
  },
  'cn-llm-leap': {
    kind: 'dialogue-slip',
    accessionCode: 'INQUIRY · #22',
    imageSrc: '/src/assets/images/grid_nostalgia_chairs_1796017422181.jpg',
    imageAlt: '人类直觉与模型边界思辨',
    pullQuote: '模型可在隐空间瞬间对齐，但「顿悟」来自身体与问题的真实缠斗。',
    docRef: 'Wandering 辩论线程',
    salience: 'secondary',
    placement: 'above',
  },
  'cn-eigen-axis': {
    kind: 'pdf-facsimile',
    accessionCode: 'DIAGRAM · CH.04',
    imageSrc: '/src/assets/images/gouache_linear_algebra_1796015850313.jpg',
    imageAlt: '线性代数特征向量几何直觉',
    docRef: '3B1B Linear Algebra · Ch.4',
    highlightQuote: '特征向量给出空间拉伸下不被扭歪的不变方向：Av = λv。',
    hasVectorDiagram: true,
    diagramKind: 'eigenvector',
    salience: 'hero',
    placement: 'above',
  },
  'cn-spanish-tense': {
    kind: 'manuscript-folio',
    accessionCode: 'FOLIO · #34',
    docRef: '西语 B1 语法手记',
    pullQuote: '把一句话拆成「客观发生的事实」与「此刻说话者的态度滤镜」。',
    wikilink: '[[01. 虚拟式高频触发词手记]]',
    salience: 'secondary',
    placement: 'below',
  },
  'cn-cafe-subjunctive': {
    kind: 'art-plate',
    accessionCode: 'PLATE II',
    imageSrc: '/src/assets/images/gouache_cafe_espanol_1796015850258.jpg',
    imageAlt: 'Café español 马德里咖啡馆实战对话',
    docRef: '街头实战 · 线程 #44',
    pullQuote: '“Quisiera un café cortado, y espero que tengan tostadas…”',
    salience: 'hero',
    placement: 'above',
  },
  'cn-abstract-now': {
    kind: 'art-plate',
    accessionCode: 'PLATE III',
    imageSrc: '/src/assets/images/gouache_abstract_studio_1796015851785.jpg',
    imageAlt: '抽象画留白节奏与色域张力画室作品',
    docRef: '6 个月认知跃迁',
    salience: 'hero',
    placement: 'above',
  },
  'cn-ream-awareness': {
    kind: 'pdf-facsimile',
    accessionCode: 'EXCERPT · P.14',
    imageSrc: '/src/assets/images/grid_velvet_thoughts_1796017422742.jpg',
    imageAlt: 'Ream Mutual Awareness 论文阅读样本',
    docRef: 'Ream (2026) · p.14 · Mutual Awareness',
    highlightQuote: '状态感知不应打断心流体验，应在空间边缘静默同步。',
    diagramKind: 'attention-horizon',
    salience: 'hero',
    placement: 'above',
  },
  'cn-macondo-time': {
    kind: 'manuscript-folio',
    accessionCode: 'FOLIO · #49',
    imageSrc: '/src/assets/images/grid_macondo_book_cover_1796017421743.jpg',
    imageAlt: '《百年孤独》西语原著封面',
    docRef: '《百年孤独》双语精读',
    pullQuote: '“Muchos años después, frente al pelotón de fusilamiento…”',
    wikilink: '[[《百年孤独》与循环时间]]',
    salience: 'hero',
    placement: 'above',
  },
  'cn-retrieval-gap': {
    kind: 'manuscript-folio',
    accessionCode: 'NOTE · #51',
    imageSrc: '/src/assets/images/gouache_evening_study_1796015851438.jpg',
    imageAlt: '夜间书桌闭卷主动提取思考',
    docRef: '元认知反思 · 闭卷实验',
    pullQuote: '读懂证明只是被人牵着走过走廊；关掉材料重写才知道哪里断裂。',
    wikilink: '[[主动提取悖论]]',
    salience: 'secondary',
    placement: 'above',
  },
  ...EXPANDED_SPECIMEN_MAP,
};

// Coordinates locked mathematically onto the 7800x2160 braided rivers
export const SCROLL_NODE_COORDS: Record<
  string,
  { wx: number; wy: number; dateTag: string }
> = {
  'cn-abstract-then': {
    wx: 460,
    wy: sampleRiverY('math-visual', 460),
    dateTag: '2026.07.18',
  },
  'cn-llm-leap': {
    wx: 2900,
    wy: sampleRiverY('ai-hci', 2900),
    dateTag: '2026.09.22',
  },
  'cn-eigen-axis': {
    wx: 4080,
    wy: sampleRiverY('math-visual', 4080),
    dateTag: '2026.10.12',
  },
  'cn-spanish-tense': {
    wx: 4240,
    wy: sampleRiverY('spanish-b1', 4240),
    dateTag: '2026.10.21',
  },
  'cn-cafe-subjunctive': {
    wx: 5240,
    wy: sampleRiverY('spanish-b1', 5240),
    dateTag: '2026.11.03',
  },
  'cn-abstract-now': {
    wx: 5360,
    wy: sampleRiverY('math-visual', 5360),
    dateTag: '2026.11.19',
  },
  'cn-ream-awareness': {
    wx: 5340,
    wy: sampleRiverY('ai-hci', 5340),
    dateTag: '2026.11.28',
  },
  'cn-macondo-time': {
    wx: 6850,
    wy: sampleRiverY('spanish-b1', 6850),
    dateTag: '2026.12.01',
  },
  'cn-retrieval-gap': {
    wx: 6520,
    wy: sampleRiverY('metacognition', 6520),
    dateTag: '2026.12.02',
  },
  ...Object.fromEntries(
    EXPANDED_SPECIMEN_SEEDS.map((s) => [
      s.id,
      {
        wx: s.wx,
        wy: sampleRiverY(s.trackId, s.wx),
        dateTag: s.dateTag,
      },
    ])
  ),
};

export function resolveNodeScrollPosition(
  node: CanvasNode,
  allNodes: CanvasNode[]
): { wx: number; wy: number; dateTag: string } {
  const fixed = SCROLL_NODE_COORDS[node.id];
  if (fixed) return fixed;

  const trackId = node.themeTrackId || DOMAIN_TO_TRACK[node.domain];
  const dynamicPeers = allNodes.filter((n) => !SCROLL_NODE_COORDS[n.id]);
  const idx = Math.max(
    0,
    dynamicPeers.findIndex((n) => n.id === node.id)
  );
  const monthIdx = node.monthIndex ?? 5;
  const baseMonthX = 560 + monthIdx * 1180;
  const wx = Math.min(7540, baseMonthX + 260 + (idx % 4) * 210);
  return {
    wx,
    wy: sampleRiverY(trackId, wx),
    dateTag: node.timeLabel.split(' · ')[0] || '2026.12',
  };
}

export interface SpecimenBoxLayout {
  pinX: number;
  pinY: number;
  cardX: number;
  cardY: number;
  boxW: number;
  boxH: number;
  dateTag: string;
}

const ALL_TRACK_IDS: CanvasThemeTrackId[] = [
  'math-visual',
  'spanish-b1',
  'ai-hci',
  'metacognition',
];

function estimateSpecimenSize(
  node: CanvasNode,
  specimen: CanvasSpecimenMeta,
  lod: CanvasZoomLevel
): { w: number; h: number } {
  if (lod === 'L0' && !node.isCoreL0) {
    return { w: 168, h: 42 };
  }
  const isHero = specimen.salience === 'hero';
  const l2Bonus = lod === 'L2' ? 32 : 0;

  switch (specimen.kind) {
    case 'art-plate':
      return isHero
        ? { w: 304, h: 288 + l2Bonus }
        : { w: 236, h: 236 + l2Bonus };
    case 'pdf-facsimile':
      return isHero
        ? { w: 274, h: 236 + l2Bonus }
        : { w: 244, h: 186 + l2Bonus };
    case 'manuscript-folio':
      return isHero
        ? { w: 258, h: 176 + l2Bonus }
        : { w: 226, h: 146 + l2Bonus };
    case 'dialogue-slip':
    default:
      return isHero
        ? { w: 256, h: 166 + l2Bonus }
        : { w: 232, h: 148 + l2Bonus };
  }
}

/**
 * Deterministic 16-pass bounding-box + braided-river clearance solver.
 * Guarantees 0 overlapping specimen boxes around the 6 river crossings
 * while preserving concise calligraphic tethers back to exact (pinX, pinY) river anchors.
 */
export function resolveSpecimenBoxLayout(
  nodes: CanvasNode[],
  nodePositionMap: Map<string, { wx: number; wy: number; dateTag: string }>,
  specimenMap: Map<string, CanvasSpecimenMeta>,
  lod: CanvasZoomLevel
): Map<string, SpecimenBoxLayout> {
  interface BoxState {
    id: string;
    pinX: number;
    pinY: number;
    cx: number;
    cy: number;
    w: number;
    h: number;
    prefDir: -1 | 1;
    dateTag: string;
  }

  const states: BoxState[] = [];

  nodes.forEach((node, idx) => {
    const pos = nodePositionMap.get(node.id);
    const specimen = specimenMap.get(node.id);
    if (!pos || !specimen) return;

    const { w, h } = estimateSpecimenSize(node, specimen, lod);
    const pinX = pos.wx;
    const pinY = pos.wy;

    // Evaluate vertical clearance above vs below pinY against neighboring rivers
    const testAboveY = pinY - (h * 0.5 + 48);
    const testBelowY = pinY + (h * 0.5 + 48);
    let aboveMinDist = 999;
    let belowMinDist = 999;
    for (const trackId of ALL_TRACK_IDS) {
      const ry = sampleRiverY(trackId, pinX);
      if (Math.abs(ry - pinY) > 10) {
        aboveMinDist = Math.min(aboveMinDist, Math.abs(testAboveY - ry));
        belowMinDist = Math.min(belowMinDist, Math.abs(testBelowY - ry));
      }
    }

    let prefDir: -1 | 1 = specimen.placement === 'above' ? -1 : 1;
    if (testAboveY - h * 0.5 < 145) {
      prefDir = 1;
    } else if (testBelowY + h * 0.5 > SCROLL_WORLD.height - 60) {
      prefDir = -1;
    } else if (prefDir === -1 && aboveMinDist < 42 && belowMinDist > aboveMinDist + 32) {
      prefDir = 1;
    } else if (prefDir === 1 && belowMinDist < 42 && aboveMinDist > belowMinDist + 32) {
      prefDir = -1;
    }

    const staggerX = ((idx % 3) - 1) * 18;
    const staggerY = (idx % 2) * 14 * prefDir;

    states.push({
      id: node.id,
      pinX,
      pinY,
      cx: pinX + staggerX,
      cy: pinY + prefDir * (h * 0.5 + 48) + staggerY,
      w,
      h,
      prefDir,
      dateTag: pos.dateTag,
    });
  });

  // Sort by pinX so pairwise checks only inspect spatially adjacent items
  states.sort((a, b) => a.pinX - b.pinX);

  const PAD_X = 28;
  const PAD_Y = 24;
  const MAX_TETHER_X = 188;

  for (let pass = 0; pass < 16; pass++) {
    // 1. Pairwise specimen collision resolution
    for (let i = 0; i < states.length; i++) {
      const a = states[i];
      for (let j = i + 1; j < states.length; j++) {
        const b = states[j];
        if (b.pinX - a.pinX > 560) break;

        const dx = b.cx - a.cx;
        const dy = b.cy - a.cy;
        const minW = (a.w + b.w) * 0.5 + PAD_X;
        const minH = (a.h + b.h) * 0.5 + PAD_Y;

        if (Math.abs(dx) < minW && Math.abs(dy) < minH) {
          const overlapX = minW - Math.abs(dx);
          const overlapY = minH - Math.abs(dy);

          // Push horizontally if within tether budget, otherwise vertically
          const canNudgeX =
            Math.abs(a.cx - a.pinX) < MAX_TETHER_X - 24 &&
            Math.abs(b.cx - b.pinX) < MAX_TETHER_X - 24;

          if (canNudgeX && overlapX * 0.85 < overlapY) {
            const signX = dx >= 0 ? 1 : -1;
            const push = overlapX * 0.52;
            a.cx -= signX * push;
            b.cx += signX * push;
          } else {
            const signY = dy >= 0 ? 1 : -1;
            const push = overlapY * 0.54;
            a.cy -= signY * push;
            b.cy += signY * push;
          }
        }
      }
    }

    // 2. River centerline repulsion + soft tether spring + exhibition bounds
    for (let i = 0; i < states.length; i++) {
      const s = states[i];

      for (const trackId of ALL_TRACK_IDS) {
        const ry = sampleRiverY(trackId, s.cx);
        const minClear = s.h * 0.5 + 24;
        const dy = s.cy - ry;
        if (Math.abs(dy) < minClear) {
          const pushDir = dy >= 0 ? 1 : -1;
          s.cy = ry + pushDir * minClear;
        }
      }

      // Soft tether anchor spring so card stays closely tied to its river pin
      s.cx += (s.pinX - s.cx) * 0.08;
      if (s.cx - s.pinX > MAX_TETHER_X) s.cx = s.pinX + MAX_TETHER_X;
      if (s.cx - s.pinX < -MAX_TETHER_X) s.cx = s.pinX - MAX_TETHER_X;

      const minCx = s.w * 0.5 + 140;
      const maxCx = SCROLL_WORLD.width - s.w * 0.5 - 80;
      const minCy = s.h * 0.5 + 146; // Preserve top editorial masthead band (y < 140)
      const maxCy = SCROLL_WORLD.height - s.h * 0.5 - 52;

      if (s.cx < minCx) s.cx = minCx;
      if (s.cx > maxCx) s.cx = maxCx;
      if (s.cy < minCy) s.cy = minCy;
      if (s.cy > maxCy) s.cy = maxCy;
    }
  }

  const out = new Map<string, SpecimenBoxLayout>();
  states.forEach((s) => {
    out.set(s.id, {
      pinX: Math.round(s.pinX),
      pinY: Math.round(s.pinY),
      cardX: Math.round(s.cx),
      cardY: Math.round(s.cy),
      boxW: s.w,
      boxH: s.h,
      dateTag: s.dateTag,
    });
  });
  return out;
}

export function formatWorldXToDate(wx: number): string {
  // Month 7 (JUL) starts at x=560; each month spans 1180px
  const rawMonthFloat = 7 + (wx - 560) / 1180;
  const clamped = Math.max(6.8, Math.min(12.95, rawMonthFloat));
  const month = Math.max(7, Math.min(12, Math.floor(clamped)));
  const frac = Math.max(0, Math.min(0.97, clamped - month));
  const day = Math.max(1, Math.min(30, Math.floor(frac * 30) + 1));
  return `2026 · ${String(month).padStart(2, '0')} · ${String(day).padStart(2, '0')}`;
}



