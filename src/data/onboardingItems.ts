export type OnboardingItemKind =
  | 'course-session'
  | 'glass-folder'
  | 'glass-file'
  | 'dialogue-thread'
  | 'practice-drill'
  | 'externalization-note'
  | 'open-exploration'
  | 'thought-spark';

export type VisualScheme = 'blocks' | 'gouache';

export interface FolderChildFile {
  id: string;
  name: string;
  meta: string;
  kindLabel: 'PDF' | 'MD' | 'AUDIO' | 'CANVAS';
  progress?: number;
}

export type PdfAnnotationColor = 'amber' | 'rose' | 'mint' | 'cobalt';

export const ANNOTATION_PALETTE: Record<
  PdfAnnotationColor,
  { label: string; bg: string; highlight: string; text: string; muted: string; ring: string }
> = {
  amber: {
    label: '琥珀暖黄',
    bg: '#F7D08A',
    highlight: 'rgba(245, 185, 66, 0.36)',
    text: '#3A2606',
    muted: 'rgba(58, 38, 6, 0.72)',
    ring: '#D97706',
  },
  rose: {
    label: '玫瑰浅粉',
    bg: '#F6C1DA',
    highlight: 'rgba(244, 114, 182, 0.3)',
    text: '#3F1429',
    muted: 'rgba(63, 20, 41, 0.72)',
    ring: '#DB2777',
  },
  mint: {
    label: '薄荷鼠尾草',
    bg: '#BFEAD2',
    highlight: 'rgba(52, 211, 153, 0.3)',
    text: '#113322',
    muted: 'rgba(17, 51, 34, 0.72)',
    ring: '#059669',
  },
  cobalt: {
    label: '钴蓝墨水',
    bg: '#C6D4FF',
    highlight: 'rgba(96, 134, 255, 0.3)',
    text: '#162148',
    muted: 'rgba(22, 33, 72, 0.72)',
    ring: '#2563EB',
  },
};

export interface PdfAnnotationRect {
  xPct: number;
  yPct: number;
  wPct: number;
  hPct: number;
}

export interface PdfAnnotation {
  id: string;
  docId: string;
  docLabel: string;
  pageNumber: number;
  kind: 'highlight' | 'sticky-note';
  color: PdfAnnotationColor;
  excerpt: string;
  noteText?: string;
  rects: PdfAnnotationRect[];
  anchorXPct: number;
  anchorYPct: number;
  createdAt: string;
}

export interface OnboardingItem {
  id: string;
  kind: OnboardingItemKind;
  materialLayer: 'liquid-glass' | 'topic-surface';
  title: string;
  subtitle: string;
  metaLine: string;
  timeRange?: string;
  quote?: string;
  /** Home layout in a 1200x740 virtual canvas */
  homeX: number;
  homeY: number;
  w: number;
  h: number;
  mass: number;
  /** Color block styling (Scheme 1) */
  blockBg: string;
  blockText: string;
  blockMuted: string;
  /** Wax Pastel & Gouache cover (Scheme 2) */
  coverImage?: string;
  coverTextLight?: boolean;
  /** Liquid Glass Folder contents */
  childrenFiles?: FolderChildFile[];
  /** Liquid Glass File reading progress */
  progress?: number;
  /** Linked PDF document & annotation metadata for synced fragment cards */
  sourceDocId?: string;
  sourcePage?: number;
  sourceAnnotationId?: string;
  /** Workspace entry preview payload */
  companionPrompt: string;
  activities: string[];
}

export const KIND_LABELS: Record<OnboardingItemKind, string> = {
  'course-session': '课程焦点',
  'glass-folder': '资料文件夹',
  'glass-file': '核心文献',
  'dialogue-thread': '智识对话',
  'practice-drill': '巩固练习',
  'externalization-note': '思想画布',
  'open-exploration': '开放探索',
  'thought-spark': '即兴念头',
};

export const INITIAL_ONBOARDING_ITEMS: OnboardingItem[] = [
  {
    id: 'item-dialogue-leap',
    kind: 'dialogue-thread',
    materialLayer: 'topic-surface',
    title: 'LLMs 真的能 Leap 吗？',
    subtitle: '关于隐空间重组与人类直觉跃迁的辩论',
    metaLine: '智识对话 · 12 轮未完',
    quote: '“如果直觉只是跨模态的压缩检索，那意外的灵光算不算真正的跳跃？”',
    homeX: 36,
    homeY: 28,
    w: 356,
    h: 172,
    mass: 1.45,
    blockBg: '#99AEFF',
    blockText: '#141B38',
    blockMuted: 'rgba(20, 27, 56, 0.72)',
    coverImage: '/src/assets/images/gouache_evening_study_1796015851438.jpg',
    coverTextLight: true,
    companionPrompt: '我们上次停在“符号接地与顿悟”的分歧上——你觉得一个没有身体经验的系统，能产生真正的类比吗？',
    activities: ['续接苏格拉底对话', '对照认知心理学论文切片', '整理双栏观点草图'],
  },
  {
    id: 'item-practice-subjunctive',
    kind: 'practice-drill',
    materialLayer: 'topic-surface',
    title: '虚拟式现在时 · 4 组语境辨析',
    subtitle: '针对表达怀疑与愿望时的动词变位直觉训练',
    metaLine: '巩固练习 · 3 题待练',
    homeX: 412,
    homeY: 28,
    w: 296,
    h: 122,
    mass: 1.0,
    blockBg: '#F4A6AA',
    blockText: '#3A1518',
    blockMuted: 'rgba(58, 21, 24, 0.72)',
    companionPrompt: '先不做枯燥变位表：试着用西语对咖啡馆老板说一句“我希望雨能快点停”。',
    activities: ['4 组情境对比微练', '易错触发词速览', '即时语义反馈'],
  },
  {
    id: 'item-folder-spanish',
    kind: 'glass-folder',
    materialLayer: 'liquid-glass',
    title: '西语 B1 冲刺资料夹',
    subtitle: '语法手记、点单录音与高频错题切片',
    metaLine: '文件夹 · 4 份材料',
    homeX: 728,
    homeY: 28,
    w: 256,
    h: 162,
    mass: 1.25,
    blockBg: 'rgba(255,255,255,0.6)',
    blockText: '#1C1917',
    blockMuted: '#57534E',
    childrenFiles: [
      { id: 'f-sp-1', name: '01. 虚拟式高频触发词手记.md', meta: '笔记 · 今日更新', kindLabel: 'MD' },
      { id: 'f-sp-2', name: '02. 马德里街角点单录音.m4a', meta: '音频 · 06:42', kindLabel: 'AUDIO' },
      { id: 'f-sp-3', name: '03. B1 模拟卷错题精析.pdf', meta: 'PDF · p.8/14', kindLabel: 'PDF', progress: 57 },
      { id: 'f-sp-4', name: '04. 时态时间轴关系图.canvas', meta: '画布 · 14 节点', kindLabel: 'CANVAS' },
    ],
    companionPrompt: '资料夹里的第 2 份点单录音和今天的 Café español 情境可以直接联动。',
    activities: ['精读语法手记', '边听录音边跟读', '抽查错题本'],
  },
  {
    id: 'item-course-cafe',
    kind: 'course-session',
    materialLayer: 'topic-surface',
    title: 'Café español',
    subtitle: '马德里街角咖啡馆 · 情境对话与点单表达',
    metaLine: '结构化课程 · 进行中',
    timeRange: '17:30 -- 18:20',
    homeX: 36,
    homeY: 222,
    w: 356,
    h: 330,
    mass: 2.1,
    blockBg: '#F6A75A',
    blockText: '#FFFFFF',
    blockMuted: 'rgba(255, 255, 255, 0.88)',
    coverImage: '/src/assets/images/gouache_cafe_espanol_1796015850258.jpg',
    coverTextLight: true,
    companionPrompt: '下午 5 点半的咖啡馆最热闹。准备好用自然礼貌的虚拟式点一杯 Cortado 并聊聊天气了吗？',
    activities: ['沉浸式角色对话', '实时语音/表达润色', '当堂词卡沉淀'],
  },
  {
    id: 'item-explore-macondo',
    kind: 'open-exploration',
    materialLayer: 'topic-surface',
    title: '《百年孤独》与循环时间',
    subtitle: '拉美魔幻现实主义里的家族记忆与语言韵律',
    metaLine: '开放探索 · 跨界线索',
    quote: '“多年以后，面对行刑队，你也许仍会想起那个冰块出现的下午。”',
    homeX: 412,
    homeY: 170,
    w: 318,
    h: 234,
    mass: 1.55,
    blockBg: '#D4F5BD',
    blockText: '#1A3312',
    blockMuted: 'rgba(26, 51, 18, 0.72)',
    coverImage: '/src/assets/images/gouache_macondo_window_1796015850608.jpg',
    coverTextLight: true,
    companionPrompt: '读西班牙语原版开头时，有没有注意到过去完成时与简单过去时交织出的宿命感？',
    activities: ['原著双语对照阅读', '历史与隐喻脉络漫游', '灵感摘录进画布'],
  },
  {
    id: 'item-folder-linalg',
    kind: 'glass-folder',
    materialLayer: 'liquid-glass',
    title: '线性代数 Ch.4 · 特征值',
    subtitle: '几何变换视角下的不变方向与谱分解',
    metaLine: '文件夹 · 3 份材料',
    homeX: 750,
    homeY: 210,
    w: 248,
    h: 174,
    mass: 1.3,
    blockBg: 'rgba(255,255,255,0.6)',
    blockText: '#1C1917',
    blockMuted: '#57534E',
    coverImage: '/src/assets/images/gouache_linear_algebra_1796015850313.jpg',
    childrenFiles: [
      { id: 'f-la-1', name: 'Ch4_Eigenvalues_Visual.pdf', meta: 'PDF · p.19/32', kindLabel: 'PDF', progress: 60 },
      { id: 'f-la-2', name: '3B1B 特征向量直觉摘录.md', meta: '笔记 · 8 条标注', kindLabel: 'MD' },
      { id: 'f-la-3', name: '矩阵对角化推导草图.canvas', meta: '画布 · 9 节点', kindLabel: 'CANVAS' },
    ],
    companionPrompt: '别急着算特征多项式——先看看空间被矩阵拉伸时，哪几条线只缩放不旋转。',
    activities: ['阅读 Ch.4 几何讲义', '交互式特征向量推演', '推导卡点答疑'],
  },
  {
    id: 'item-note-abstract',
    kind: 'externalization-note',
    materialLayer: 'topic-surface',
    title: '抽象画演变对比草图',
    subtitle: '从具象透视到情绪色域的 6 个月观点整理',
    metaLine: '思想画布 · 7 个概念节点',
    homeX: 412,
    homeY: 424,
    w: 318,
    h: 162,
    mass: 1.2,
    blockBg: '#BCEAF9',
    blockText: '#0F2E3D',
    blockMuted: 'rgba(15, 46, 61, 0.72)',
    coverImage: '/src/assets/images/gouache_abstract_studio_1796015851785.jpg',
    coverTextLight: true,
    companionPrompt: '对比半年前的笔记，你现在更关注画布留白与笔触节奏，而不是构图对称。要继续整理这组对照吗？',
    activities: ['展开会话思想白板', '对比半年前观点档案', '沉淀洞察至 Canvas'],
  },
  {
    id: 'item-file-ream',
    kind: 'glass-file',
    materialLayer: 'liquid-glass',
    title: 'Ream: Mutual Awareness.pdf',
    subtitle: 'Human-Agent 协作空间中的注意力与共享上下文',
    metaLine: 'PDF · p.14/28 · 50%',
    progress: 50,
    homeX: 750,
    homeY: 404,
    w: 256,
    h: 148,
    mass: 1.05,
    blockBg: 'rgba(255,255,255,0.62)',
    blockText: '#1C1917',
    blockMuted: '#57534E',
    companionPrompt: '你在第 14 页批注了“状态感知不应打断流体验”。要针对这一段做论文方法论拆解吗？',
    activities: ['定位第 14 页继续精读', '划词唤起方法论对比', '关联到 Learn Space 设计笔记'],
  },
  {
    id: 'item-spark-theorem',
    kind: 'thought-spark',
    materialLayer: 'topic-surface',
    title: '为什么有些定理读懂了却写不出来？',
    subtitle: '主动提取与被动识别之间的认知鸿沟',
    metaLine: '即兴念头 · 昨晚 23:10',
    homeX: 1020,
    homeY: 218,
    w: 166,
    h: 196,
    mass: 0.75,
    blockBg: '#EFC0E2',
    blockText: '#391530',
    blockMuted: 'rgba(57, 21, 48, 0.74)',
    companionPrompt: '这正好对应 Grid 里提醒的“Long-term Memory Retrieval”——想拿线性代数的一条引理做一次闭卷重构吗？',
    activities: ['拆解认知卡点', '关联近期数学练习', '转化为长期探索问题'],
  },
  {
    id: 'item-space-distributed-cognition',
    kind: 'glass-folder',
    materialLayer: 'liquid-glass',
    title: 'Research Space · Distributed Cognition',
    subtitle: 'Paper.pdf · Notes.md · Diagram.png + 3 份跨模态研究材料',
    metaLine: 'Artifact Workspace · 6 份研究材料',
    homeX: 1016,
    homeY: 432,
    w: 232,
    h: 162,
    mass: 1.15,
    blockBg: 'rgba(255,255,255,0.72)',
    blockText: '#1C1917',
    blockMuted: '#57534E',
    childrenFiles: [
      { id: 'art-paper-pdf', name: 'Paper.pdf', meta: 'PDF · 14 pages', kindLabel: 'PDF', progress: 64 },
      { id: 'art-notes-md', name: 'Notes.md', meta: 'Markdown · v1', kindLabel: 'MD' },
      { id: 'art-diagram-png', name: 'Diagram.png', meta: 'Schematic Loop · 4 Regions', kindLabel: 'CANVAS' },
    ],
    companionPrompt: 'Compare Distributed Cognition in Paper.pdf with Notes.md, or propose traceable edits across artifacts.',
    activities: ['Open Artifact Workspace', 'Compare Paper.pdf vs Notes.md', 'Inspect Diagram.png Loop'],
  },
];
