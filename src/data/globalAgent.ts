import type { CanvasDomain } from './canvasGraph';
import type { PdfAnnotationColor } from './onboardingItems';
import type { LearnSpaceView } from '../components/onboarding/ViewSwitchCapsule';

export type ContextSourceView = 'wandering' | 'grid' | 'canvas' | 'pdf' | 'notes';
export type AgentPersonaMode = 'rym-default' | 'rym-critique' | 'rym-socratic';

export interface AgentContextRef {
  id: string;
  targetId: string;
  sourceView: ContextSourceView;
  title: string;
  subtitle: string;
  snippet?: string;
}

export interface AgentCitation {
  index: number;
  refId: string;
  label: string;
  sourceView: ContextSourceView;
  snippet: string;
}

export interface AgentCrystallizeSuggestion {
  title: string;
  summary: string;
  domain: CanvasDomain;
  color: PdfAnnotationColor;
  actionHint?: string;
}

export interface AgentMessage {
  id: string;
  role: 'user' | 'companion';
  text: string;
  timestamp: string;
  personaLabel?: string;
  excerpt?: string;
  attachedContexts?: AgentContextRef[];
  citations?: AgentCitation[];
  crystallizeSuggestion?: AgentCrystallizeSuggestion;
  followUpPrompts?: string[];
  savedToWanderingId?: string;
  savedToCanvasNodeId?: string;
  isVoiceTurn?: boolean;
}

export const RYM_PERSONAS: {
  id: AgentPersonaMode;
  label: string;
  hint: string;
}[] = [
  { id: 'rym-default', label: 'Rym', hint: '默认智识同伴' },
  { id: 'rym-critique', label: 'Rym · 批判审视', hint: '追问假设与边界' },
  { id: 'rym-socratic', label: 'Rym · 苏格拉底', hint: '引导式反问探索' },
];

export const VIEW_SOURCE_LABELS: Record<ContextSourceView, string> = {
  wandering: 'Wandering 桌面',
  grid: 'Grid 文件库',
  canvas: 'Canvas 节点',
  pdf: 'PDF 文献',
  notes: 'Notes 笔记库',
};

export const GLOBAL_STARTERS_BY_VIEW: Record<LearnSpaceView, string[]> = {
  wandering: [
    '帮我串联桌面上西语虚拟式与线性代数的思维共通点',
    '围绕 Ream 论文里的 Mutual Awareness 给出批判视角',
    '从我最近的桌面碎片里提炼一个值得写进 Canvas 的问题',
    '模拟一段马德里咖啡馆的虚拟式点单情景',
  ],
  grid: [
    '结合本周知识增量，我下一步最该优先推进哪一块？',
    '对比文件库里的 Ream 论文与 Learn Space 方案草稿',
    '把西语不规则动词表里最易混淆的三组总结成记忆锚点',
    '帮我复盘过去 30 天我在思考方式上的变化',
  ],
  canvas: [
    '为什么特征值「无感锚点」能和《百年孤独》叙事结构共振？',
    '帮我检查当前画布上还有哪些孤立节点可以建立跨界连线',
    '从提取悖论出发，为我设计一条可回到 Wandering 验证的思路',
    '沿着时间轴回顾这半年我的认知重心如何迁移',
  ],
  notes: [
    '帮我检查当前笔记还能和库里的哪几篇笔记建立 [[双链]]',
    '把这篇笔记里的核心论点提炼成 3 条可供主动提取的自测问题',
    '结合当前笔记与 Ream 论文，补全一段批判性对比段落',
    '梳理我所有笔记标签之间尚未被意识到的跨界结构桥',
  ],
  agent: [
    '模拟一段马德里咖啡馆的西语 B1 虚拟式对话',
    '用几何直觉解释特征向量，并与《百年孤独》建立类比',
    '对比 Ream 论文与 Learn Space 方案草稿里的核心张力',
    '从我最近的桌面碎片里提炼一个值得深入研究的问题',
  ],
};

export const RECENT_GLOBAL_THREAD: AgentMessage[] = [
  {
    id: 'recent-g-1',
    role: 'user',
    text: '我总觉得《百年孤独》的时间回环和线性代数里的不变子空间有某种共通感，但说不清楚。',
    timestamp: '昨天 21:40',
    attachedContexts: [
      {
        id: 'ctx-recent-1',
        targetId: 'item-explore-macondo',
        sourceView: 'wandering',
        title: 'Cien Años de Soledad',
        subtitle: '马孔多循环时间观与叙事',
      },
      {
        id: 'ctx-recent-2',
        targetId: 'cn-eigen',
        sourceView: 'canvas',
        title: '特征向量与变换不变方向',
        subtitle: '数学与视觉 · Canvas 节点',
      },
    ],
  },
  {
    id: 'recent-g-2',
    role: 'companion',
    text: '这是一个非常敏锐的跨界直觉。如果把叙事推进看作一次次线性变换，大多数人物命运会被时间推离原来的方向；但马孔多的预言羊皮卷与重复的名字 [1]，就像矩阵变换下的「特征子空间」 [2]——无论外部剧情如何拉伸旋转，家族的宿命只沿着那条固有的轴线缩放与重演。\n\n区别在于：线性代数把「不变」看作求解系统稳态的钥匙，而马尔克斯用「不变」制造出悲剧性的宿命感。',
    timestamp: '昨天 21:41',
    personaLabel: 'Rym',
    citations: [
      {
        index: 1,
        refId: 'item-explore-macondo',
        label: 'Cien Años de Soledad',
        sourceView: 'wandering',
        snippet: '梅尔基亚德斯的羊皮卷把百年事件压缩在同一个静止的瞬间里重演。',
      },
      {
        index: 2,
        refId: 'cn-eigen',
        label: '特征向量与变换不变方向',
        sourceView: 'canvas',
        snippet: 'Av = λv：向量经过变换后仍留在自身张成的直线上。',
      },
    ],
    crystallizeSuggestion: {
      title: '宿命回环与不变子空间同构',
      summary: '叙事中的循环宿命可视作时间算子下的特征方向重演。',
      domain: '数学与视觉',
      color: 'cobalt',
      actionHint: '可沉淀为跨界节点',
    },
    followUpPrompts: [
      '这种「不动点」结构在 Ream 协作空间里存在吗？',
      '帮我用同样视角对比西语虚拟式的心理锚点',
    ],
  },
];
