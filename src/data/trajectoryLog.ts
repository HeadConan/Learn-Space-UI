export interface TrajectoryConceptRecord {
  id: string;
  concept: string;
  source: 'wandering' | 'canvas' | 'both';
  wanderingCount: number;
  canvasCount: number;
  recentAction: string;
  targetWanderingId: string;
}

export const INITIAL_WEEKLY_TRAJECTORY: TrajectoryConceptRecord[] = [
  {
    id: 'traj-subjunctive',
    concept: '西语虚拟式与情绪语境（Subjunctive Mood）',
    source: 'both',
    wanderingCount: 11,
    canvasCount: 4,
    recentAction: '在 Café español 情境中练习了 4 组愿望与怀疑触发词，并把时间轴整理至资料夹',
    targetWanderingId: 'item-practice-subjunctive',
  },
  {
    id: 'traj-leap',
    concept: 'LLM 隐空间重组 vs 人类直觉跃迁',
    source: 'both',
    wanderingCount: 8,
    canvasCount: 6,
    recentAction: '在 Wandering 中进行了 12 轮苏格拉底追问，并在 Canvas 关联了“符号接地问题”',
    targetWanderingId: 'item-dialogue-leap',
  },
  {
    id: 'traj-eigen',
    concept: '特征向量不变方向与抽象构图张力',
    source: 'both',
    wanderingCount: 6,
    canvasCount: 5,
    recentAction: '将线性代数 Ch.4 几何直觉与半年前后的抽象画留白观察连接成同一条跨界脉络',
    targetWanderingId: 'item-folder-linalg',
  },
  {
    id: 'traj-macondo',
    concept: '《百年孤独》时态织体与循环时间感',
    source: 'wandering',
    wanderingCount: 5,
    canvasCount: 2,
    recentAction: '对比了西语原版过去完成时与简单过去时交织产生的宿命叙事节奏',
    targetWanderingId: 'item-explore-macondo',
  },
  {
    id: 'traj-awareness',
    concept: 'Human-Agent 共享注意力与无感上下文切换',
    source: 'wandering',
    wanderingCount: 4,
    canvasCount: 2,
    recentAction: '精读 Ream 论文第 14 页，批注“状态感知不应打断心流”',
    targetWanderingId: 'item-file-ream',
  },
];

export const WANDERING_ID_TO_TRAJECTORY: Record<string, string> = {
  'item-practice-subjunctive': 'traj-subjunctive',
  'item-course-cafe': 'traj-subjunctive',
  'item-folder-spanish': 'traj-subjunctive',
  'item-dialogue-leap': 'traj-leap',
  'item-folder-linalg': 'traj-eigen',
  'item-note-abstract': 'traj-eigen',
  'item-spark-theorem': 'traj-eigen',
  'item-explore-macondo': 'traj-macondo',
  'item-file-ream': 'traj-awareness',
};
