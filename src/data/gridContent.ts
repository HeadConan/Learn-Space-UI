import type { AgentTone } from '../components/onboarding/LeftRail';

export type GridOrientation = 'goal' | 'explore' | 'reflect' | 'files';

export interface AttentionArea {
  id: string;
  title: string;
  meta: string;
  diagnosis: string;
  targetWanderingId: string;
}

export interface MonthlyReport {
  month: string;
  label: string;
  headline: string;
  summary: string;
  highlights: string[];
}

export const GOAL_ATTENTION_AREAS: AttentionArea[] = [
  {
    id: 'att-clt',
    title: 'Cognitive Load Theory',
    meta: '工作记忆分配 · 建议拆小语境',
    diagnosis: '连续输入过多虚拟式变位规则会挤占表达带宽，建议先锁定 4 个高频情绪触发词。',
    targetWanderingId: 'item-practice-subjunctive',
  },
  {
    id: 'att-exec',
    title: 'Executive Functions',
    meta: '任务切换节奏 · 注意力保持',
    diagnosis: '昨天在《Ream》论文与西语练习间切换偏频，今天 17:30 咖啡馆时段建议单线沉浸 50 分钟。',
    targetWanderingId: 'item-file-ream',
  },
  {
    id: 'att-ltmr',
    title: 'Long-term Memory Retrieval',
    meta: '主动提取间隔 · 闭卷复述',
    diagnosis: '“读懂却写不出来”来自缺少无提示提取，可在练习中关闭词表先造句。',
    targetWanderingId: 'item-spark-theorem',
  },
];

export const GOAL_MILESTONES = [
  { label: '陈述式过去时态稳定度', value: 86 },
  { label: '虚拟式现在时与触发词', value: 52 },
  { label: '街头/咖啡馆高频听力反应', value: 61 },
];

export const REFLECTION_MONTHLY_REPORTS: MonthlyReport[] = [
  {
    month: 'NOVEMBER',
    label: '11 月',
    headline: '从「搜集资料」转向「跨语境提问」',
    summary: '本月你在语言习得与抽象哲学之间建立了 7 次意外联结，提问深度显著高于单纯打卡频次。',
    highlights: [
      '西语学习开始依托具体生活场景（Café español）而非孤立背诵',
      '对“直觉与算法边界”形成了自己的反驳框架',
      '阅读时主动外部化草图的比例较上月提升',
    ],
  },
  {
    month: 'OCTOBER',
    label: '10 月',
    headline: '建立多学科并行探索的节奏',
    summary: '在拉美文学与线性代数之间来回摆渡时，你逐渐摸索出用几何直觉辅助概念记忆的个人偏好。',
    highlights: [
      '完成线性代数前 3 章几何化笔记沉淀',
      '启动《百年孤独》原版双语对比阅读',
    ],
  },
  {
    month: 'SEPTEMBER',
    label: '9 月',
    headline: '重新校准长期认知兴趣版图',
    summary: '剥离了几项纯功利性清单，保留真正愿意在深夜继续追问的三个核心母题。',
    highlights: [
      '确立「人机共思」与「语言中的时间感」两条主线',
      '写下第一版个人思维方式观察注记',
    ],
  },
];

export function getExplorationCopy(tone: AgentTone) {
  if (tone === 'poetic') {
    return {
      whisper: '你说过 LLMs 不能 Leap',
      leapQuestion: '如果直觉只是隐空间里的温柔回响，那人类真正的「跃迁」发生在哪一秒？',
      bookCaption: '多年以后，你也看不懂',
      albumCaption: '听说这个专辑很不错',
      nostalgiaCaption: '思乡症发作了',
      crossNoteTitle: '从线性代数几何变换，看抽象画的留白张力',
      crossNoteDesc: '当特征向量拒绝随空间扭曲而偏转时，画面里留下的正是那种固执的方向感。',
    };
  }
  return {
    whisper: '当前有 4 条待深化的开放探索线索',
    leapQuestion: '命题追踪：大模型的组合泛化与人类直觉跃迁之间是否存在本质边界？',
    bookCaption: '拉美文学与语言时态韵律 · 待续读',
    albumCaption: '加勒比节奏听力素材 · 沉浸辅助',
    nostalgiaCaption: '记忆意象与叙事语境关联样本',
    crossNoteTitle: '跨学科关联：特征方向与视觉构图张力',
    crossNoteDesc: '记录了几何不变性与抽象构图秩序之间的 3 组对照笔记。',
  };
}

export function getReflectionCopy(tone: AgentTone) {
  if (tone === 'poetic') {
    return {
      motto: 'Cogito, ergo sum',
      compareQuestion: '相比于六个月前，你对抽象画有什么新看法？',
      thenView: '半年前：觉得抽象画只是对具象世界的刻意回避，总想在画布里找回可辨认的物体轮廓。',
      nowView: '现在：开始看见笔触速度、色块边界与留白本身的情绪重力——就像理解一门语言不再逐字翻译。',
      shiftSummary: '你越来越少问「这有什么用」，而开始追问「这如何改变了我看世界的方式」。',
    };
  }
  return {
    motto: 'Cogito, ergo sum',
    compareQuestion: '6 个月认知对照：关于抽象画的理解演进',
    thenView: '6 个月前基线：侧重识别画作中的写实符号与形式对称。',
    nowView: '当前框架：转向关注笔触动力学、色彩张力与观者感知留白。',
    shiftSummary: '本月认知重心由「被动接收答案」稳定迁移至「主动构建个人分析框架」。',
  };
}
