import type { PdfAnnotationColor } from './onboardingItems';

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

export interface CanvasNode {
  id: string;
  title: string;
  summary: string;
  excerpt?: string;
  domain: CanvasDomain;
  origin: CanvasNodeOrigin;
  timelineStage: CanvasTimelineStage;
  timeLabel: string;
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

export const TIMELINE_STAGES: {
  stage: CanvasTimelineStage;
  label: string;
  caption: string;
}[] = [
  { stage: 0, label: '半年前', caption: '启蒙直觉' },
  { stage: 1, label: '本月初', caption: '概念分叉' },
  { stage: 2, label: '本周', caption: '高频共振' },
  { stage: 3, label: '刚刚', caption: 'Wandering 汇入' },
];

export const DOMAIN_META: Record<
  CanvasDomain,
  { accent: string; softBg: string; text: string }
> = {
  数学与视觉: {
    accent: '#0284C7',
    softBg: 'rgba(14, 165, 233, 0.1)',
    text: '#0C4A6E',
  },
  语言与文学: {
    accent: '#D97706',
    softBg: 'rgba(245, 158, 11, 0.12)',
    text: '#78350F',
  },
  'AI 与人机交互': {
    accent: '#4F46E5',
    softBg: 'rgba(99, 102, 241, 0.1)',
    text: '#312E81',
  },
  元认知反思: {
    accent: '#059669',
    softBg: 'rgba(16, 185, 129, 0.1)',
    text: '#064E3B',
  },
};

export const INITIAL_CANVAS_NODES: CanvasNode[] = [
  {
    id: 'cn-abstract-then',
    title: '抽象画的构图对称与轮廓',
    summary: '半年前看画展时的笔记：总习惯先寻找焦点物体和几何中心。',
    domain: '数学与视觉',
    origin: 'seed',
    timelineStage: 0,
    timeLabel: '6 个月前',
    x: 110,
    y: 120,
    targetWanderingId: 'item-note-abstract',
  },
  {
    id: 'cn-abstract-now',
    title: '留白节奏与色域张力',
    summary: '近期重构：画面不用物体承载重量，而是靠色块边缘之间的拉扯维持平衡。',
    domain: '数学与视觉',
    origin: 'seed',
    timelineStage: 2,
    timeLabel: '本周二',
    x: 430,
    y: 95,
    color: 'cobalt',
    targetWanderingId: 'item-note-abstract',
  },
  {
    id: 'cn-eigen-axis',
    title: '特征向量：线性变换中的不变方向',
    summary: '空间被矩阵剧烈拉伸旋转时，只有特征方向保持原本的射线轴线不动。',
    domain: '数学与视觉',
    origin: 'seed',
    timelineStage: 2,
    timeLabel: '本周四',
    x: 785,
    y: 110,
    color: 'mint',
    targetWanderingId: 'item-folder-linalg',
    sourceDocId: 'doc-linalg-ch4',
    sourcePage: 1,
  },
  {
    id: 'cn-spanish-tense',
    title: '西语时间轴：陈述式 vs 虚拟式',
    summary: '从背诵变位表格转向感知说话者心态——事实陈述与怀疑/愿望的边界。',
    domain: '语言与文学',
    origin: 'seed',
    timelineStage: 1,
    timeLabel: '本月初',
    x: 130,
    y: 410,
    targetWanderingId: 'item-folder-spanish',
  },
  {
    id: 'cn-cafe-subjunctive',
    title: 'Café español 情境语感直觉',
    summary: '在希望、礼貌请求与不确定语境下，虚拟式更像是话语里的“主观滤镜”。',
    domain: '语言与文学',
    origin: 'seed',
    timelineStage: 2,
    timeLabel: '昨天',
    x: 440,
    y: 440,
    color: 'rose',
    targetWanderingId: 'item-practice-subjunctive',
    sourceDocId: 'doc-spanish-b1',
    sourcePage: 1,
  },
  {
    id: 'cn-macondo-time',
    title: '《百年孤独》循环时间织体',
    summary: '过去完成时与简单过去时交织，让“多年以后”与当下在同一平面叠映。',
    domain: '语言与文学',
    origin: 'seed',
    timelineStage: 2,
    timeLabel: '本周三',
    x: 790,
    y: 430,
    color: 'amber',
    targetWanderingId: 'item-explore-macondo',
  },
  {
    id: 'cn-llm-leap',
    title: 'LLMs 真的能实现直觉 Leap 吗？',
    summary: '高维隐空间的跨模态类比检索，究竟等价于顿悟，还是缺了身体经验锚点？',
    domain: 'AI 与人机交互',
    origin: 'seed',
    timelineStage: 1,
    timeLabel: '本月初',
    x: 1120,
    y: 140,
    targetWanderingId: 'item-dialogue-leap',
  },
  {
    id: 'cn-ream-awareness',
    title: 'Mutual Awareness 不应打断心流',
    summary: '精读 Ream p.14：人机共享注意力要像余光感知同伴，而非弹窗式的打扰。',
    excerpt: '状态感知不应打断心流体验，应在空间边缘静默同步。',
    domain: 'AI 与人机交互',
    origin: 'pdf-annotation',
    timelineStage: 2,
    timeLabel: '本周五 · PDF p.14',
    x: 1110,
    y: 350,
    color: 'amber',
    targetWanderingId: 'item-file-ream',
    sourceDocId: 'doc-ream-2026',
    sourcePage: 1,
  },
  {
    id: 'cn-retrieval-gap',
    title: '为什么定理读懂了却写不出来？',
    summary: '被动识别（看得懂推导）与主动提取（白纸重构证明）之间存在显著认知鸿沟。',
    domain: '元认知反思',
    origin: 'seed',
    timelineStage: 2,
    timeLabel: '昨晚 23:10',
    x: 1120,
    y: 545,
    color: 'rose',
    targetWanderingId: 'item-spark-theorem',
  },
];

export const INITIAL_CANVAS_EDGES: CanvasEdge[] = [
  {
    id: 'ce-abstract-evo',
    sourceId: 'cn-abstract-then',
    targetId: 'cn-abstract-now',
    status: 'confirmed',
    bridgeKind: 'evolution',
    label: '6个月视角迁移',
    rationale: '从寻找固定几何中心，演进为感知色域与留白之间的动态张力。',
  },
  {
    id: 'ce-spanish-evo',
    sourceId: 'cn-spanish-tense',
    targetId: 'cn-cafe-subjunctive',
    status: 'confirmed',
    bridgeKind: 'evolution',
    label: '规则向语感转化',
    rationale: '从机械记忆动词变位表，转化为依据表达意图选择主观语态。',
  },
  {
    id: 'ce-leap-ream',
    sourceId: 'cn-llm-leap',
    targetId: 'cn-ream-awareness',
    status: 'confirmed',
    bridgeKind: 'evolution',
    label: '人机边界延展',
    rationale: '如果模型侧擅长隐空间重组，那么交互层就必须以不打断心流的方式共享上下文。',
  },
  // Two high-signal initial AI-suggested cross-domain dashed bridges
  {
    id: 'ce-ai-eigen-abstract',
    sourceId: 'cn-abstract-now',
    targetId: 'cn-eigen-axis',
    status: 'suggested',
    bridgeKind: 'cross-domain',
    label: '结构同构',
    rationale:
      '视觉张力中的“不随局部笔触改变的骨架”，在数学结构上正对应线性变换下“只缩放不偏转的特征方向”。',
    followUpQuestion:
      '如果把一幅抽象画看作二维空间变换矩阵，它的“视觉特征向量”落在哪条构图轴线上？',
  },
  {
    id: 'ce-ai-macondo-subjunctive',
    sourceId: 'cn-cafe-subjunctive',
    targetId: 'cn-macondo-time',
    status: 'suggested',
    bridgeKind: 'cross-domain',
    label: '时空镜像',
    rationale:
      '西语虚拟式用时态表达“尚未发生或主观悬置的现实”，这与马尔克斯交织过去完成时消解线性时间的文学技法异曲同工。',
    followUpQuestion:
      '能否从《百年孤独》西语原版前两章挑出 3 个“非线性的主观时态”，对照日常对话里的虚拟式？',
  },
];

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
