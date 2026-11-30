export type SpaceFileFormat =
  | 'pdf'
  | 'markdown'
  | 'audio'
  | 'image'
  | 'csv'
  | 'json'
  | 'canvas';

export interface SpaceFileItem {
  id: string;
  name: string;
  format: SpaceFileFormat;
  extension: string;
  sizeLabel: string;
  updatedAt: string;
  folderLabel: string;
  summary: string;
  targetWanderingId?: string;
  targetPdfDocId?: string;
  jumpToCanvas?: boolean;
  /** Format-specific payloads */
  pdfUrl?: string;
  pdfData?: Uint8Array;
  textContent?: string;
  imageUrl?: string;
  audioUrl?: string;
  audioDuration?: string;
  audioTranscript?: { time: string; speaker: string; line: string; translation: string }[];
  csvRows?: string[][];
  canvasPreviewCount?: { nodes: number; edges: number; domain: string };
  isUserUploaded?: boolean;
}

export const FORMAT_META: Record<
  SpaceFileFormat,
  { label: string; short: string; accent: string }
> = {
  pdf: { label: 'PDF 文献', short: 'PDF', accent: '#B9221F' },
  markdown: { label: 'Markdown / 文本', short: 'MD', accent: '#0284C7' },
  audio: { label: '音频素材', short: 'AUDIO', accent: '#D97706' },
  image: { label: '图像视觉', short: 'IMG', accent: '#059669' },
  csv: { label: 'CSV 数据表', short: 'CSV', accent: '#4F46E5' },
  json: { label: 'JSON 结构化', short: 'JSON', accent: '#7C3AED' },
  canvas: { label: 'Canvas 图谱', short: 'CANVAS', accent: '#1C1917' },
};

export const INITIAL_SPACE_FILES: SpaceFileItem[] = [
  {
    id: 'sf-pdf-ream',
    name: 'Ream: Mutual Awareness in Human-Agent Workspaces.pdf',
    format: 'pdf',
    extension: 'pdf',
    sizeLabel: '1.4 MB · 3 页',
    updatedAt: '今天 14:20',
    folderLabel: 'AI 与人机交互',
    summary: '探讨学习者与 Agent 共享阅读空间时的注意力分配与无感协同框架。',
    targetWanderingId: 'item-file-ream',
    targetPdfDocId: 'doc-ream',
    pdfUrl: '/assets/papers/ream_mutual_awareness.pdf',
  },
  {
    id: 'sf-pdf-draft',
    name: 'Learn Space 新方案草稿.pdf',
    format: 'pdf',
    extension: 'pdf',
    sizeLabel: '2.8 MB · 12 页',
    updatedAt: '今天 10:16',
    folderLabel: 'Learn Space 设计',
    summary: 'Lemma AI 空间架构原型草稿，对比 Grid、Wandering 与 Canvas 三种观察视角。',
    targetWanderingId: 'item-note-abstract',
    targetPdfDocId: 'doc-learnspace-draft',
    pdfUrl: '/assets/aistudio/learn_space_______1016_11_28_9dd026b3.pdf',
  },
  {
    id: 'sf-pdf-linalg',
    name: 'Ch4_Eigenvalues_Visual.pdf',
    format: 'pdf',
    extension: 'pdf',
    sizeLabel: '920 KB · 2 页',
    updatedAt: '本周四',
    folderLabel: '线性代数 Ch.4',
    summary: '几何变换视角下的特征向量不变方向、剪切矩阵与谱分解可视化讲义。',
    targetWanderingId: 'item-folder-linalg',
    targetPdfDocId: 'doc-linalg-ch4',
    pdfUrl: '/assets/papers/ch4_eigenvalues_visual.pdf',
  },
  {
    id: 'sf-pdf-spanish',
    name: 'B1_Subjunctive_Errors.pdf',
    format: 'pdf',
    extension: 'pdf',
    sizeLabel: '640 KB · 1 页',
    updatedAt: '昨天',
    folderLabel: '西语 B1 冲刺资料夹',
    summary: 'Creo que 与 No creo que 确定性反转导致的虚拟式高频错误切片分析。',
    targetWanderingId: 'item-folder-spanish',
    targetPdfDocId: 'doc-spanish-b1',
    pdfUrl: '/assets/papers/b1_subjunctive_errors.pdf',
  },
  {
    id: 'sf-md-subjunctive',
    name: '01. 虚拟式高频触发词手记.md',
    format: 'markdown',
    extension: 'md',
    sizeLabel: '4.2 KB',
    updatedAt: '今天 09:40',
    folderLabel: '西语 B1 冲刺资料夹',
    summary: '按愿望、怀疑、情绪与主观评价四大心理空间整理的虚拟式触发短语。',
    targetWanderingId: 'item-practice-subjunctive',
    textContent: `# 虚拟式触发词手记（Subjuntivo Presente）

> 核心心法：只要主句把从句推入“尚未成为既定事实”的主观空间，从句动词就切换至虚拟式。

## 1. 愿望与期待（Deseo）
- **Espero que** venga pronto.（我希望他能早点来。）
- **Quiero que** me recomiendes un buen libro.（我想请你推荐一本好书。）
- **Ojalá (que)** deje de llover antes de las seis.（但愿六点前雨能停。）

## 2. 确定性反转（Certeza vs. Duda）
- 肯定：Creo que **tienes** razón.（陈述式）
- 否定：No creo que **tengas** razón.（虚拟式 · 确定性被打破）

## 3. 咖啡馆礼貌微调
- 在马德里街角点单时，用 *Quisiera* 或 *¿Me podría traer...?* 配合主观期待从句会让语气更柔和自然。`,
  },
  {
    id: 'sf-md-3b1b',
    name: '3B1B 特征向量直觉摘录.md',
    format: 'markdown',
    extension: 'md',
    sizeLabel: '3.1 KB',
    updatedAt: '本周三',
    folderLabel: '线性代数 Ch.4',
    summary: '关于“线性变换中拒绝改变方向的向量”与抽象画构图骨线的个人类比。',
    targetWanderingId: 'item-folder-linalg',
    textContent: `# 特征向量的几何直觉摘录

当二维平面经历一个线性矩阵 $A$ 的拉伸与剪切时，绝大多数向量都会被推离原来的射线方向。

## 为什么少数方向保持不变？
- **特征方程**：$A\\vec{v} = \\lambda\\vec{v}$
- **几何含义**：矩阵作用在这些特殊向量上，等价于只做纯标量缩放 $\\lambda$，不发生旋转偏转。
- **跨界联想**：看抽象画时，一旦去掉具象物体，支撑整幅画不散架的正是几条“色彩张力不变轴”。`,
  },
  {
    id: 'sf-audio-cafe',
    name: '02. 马德里街角点单录音.m4a',
    format: 'audio',
    extension: 'm4a',
    sizeLabel: '6.8 MB · 06:42',
    updatedAt: '昨天 17:45',
    folderLabel: '西语 B1 冲刺资料夹',
    summary: '马德里傍晚咖啡馆实景对话录音，含店员快速连读与虚拟式礼貌请求示范。',
    targetWanderingId: 'item-course-cafe',
    audioDuration: '06:42',
    audioTranscript: [
      {
        time: '00:08',
        speaker: 'Camarero（店员）',
        line: '¡Buenas tardes! ¿Qué le pongo hoy?',
        translation: '下午好！今天为您准备点什么？',
      },
      {
        time: '00:16',
        speaker: 'Ceaser',
        line: 'Hola, quisiera un café cortado y espero que tengan tostadas con tomate todavía.',
        translation: '你好，我想要一杯 Cortado，希望你们现在还有番茄烤面包。',
      },
      {
        time: '00:27',
        speaker: 'Camarero（店员）',
        line: '¡Sí, claro! Aunque llueva un poco, tenemos la terraza cubierta por si prefiere sentarse fuera.',
        translation: '当然还有！虽然下了点小雨，但如果您想坐外面，我们的露台是有遮棚的。',
      },
    ],
  },
  {
    id: 'sf-csv-verbs',
    name: '西语 B1 高频不规则虚拟式变位表.csv',
    format: 'csv',
    extension: 'csv',
    sizeLabel: '18 KB · 6 列',
    updatedAt: '本周二',
    folderLabel: '西语 B1 冲刺资料夹',
    summary: '整理 tener / hacer / venir / ser / ir / saber 在虚拟式现在时中的词干变化。',
    targetWanderingId: 'item-practice-subjunctive',
    csvRows: [
      ['不定式', '陈述式 yo', '虚拟式词干', 'yo / él', 'nosotros', '高频触发例句'],
      ['tener', 'tengo', 'teng-', 'tenga', 'tengamos', 'Espero que tengas tiempo'],
      ['hacer', 'hago', 'hag-', 'haga', 'hagamos', 'Quiero que hagas una pausa'],
      ['venir', 'vengo', 'veng-', 'venga', 'vengamos', 'Ojalá venga pronto'],
      ['ser', 'soy', 'se-', 'sea', 'seamos', 'No creo que sea tarde'],
      ['ir', 'voy', 'vay-', 'vaya', 'vayamos', 'Prefiero que vayamos juntos'],
      ['saber', 'sé', 'sep-', 'sepa', 'sepamos', 'Dudo que sepa la respuesta'],
    ],
  },
  {
    id: 'sf-json-ream-metrics',
    name: 'Ream_Human_Agent_Eval_Metrics.json',
    format: 'json',
    extension: 'json',
    sizeLabel: '12 KB',
    updatedAt: '本周五',
    folderLabel: 'AI 与人机交互',
    summary: '《Ream》论文 Table 1 中 N=24 跨论文综合实验的用户认知负荷与引用准确率数据。',
    targetWanderingId: 'item-file-ream',
    textContent: JSON.stringify(
      {
        study: 'Ream Mutual Awareness Evaluation (N=24)',
        conditions: [
          {
            system: 'ChatPDF (Linear Chat)',
            conceptRecallPct: 68.5,
            citationAccuracyPct: 79.1,
            nasaTlxLoad: 64.2,
          },
          {
            system: 'AutoLit (Autonomous Batch)',
            conceptRecallPct: 61.0,
            citationAccuracyPct: 81.4,
            nasaTlxLoad: 58.7,
          },
          {
            system: 'Ream (Shared Workspace)',
            conceptRecallPct: 84.2,
            citationAccuracyPct: 93.4,
            nasaTlxLoad: 36.8,
          },
        ],
      },
      null,
      2
    ),
  },
  {
    id: 'sf-img-abstract',
    name: '抽象画色域张力与笔触观察样本.jpg',
    format: 'image',
    extension: 'jpg',
    sizeLabel: '1.9 MB · 1600×1200',
    updatedAt: '半年前 → 本周更新',
    folderLabel: '美学与视觉笔记',
    summary: '用于对比“6 个月前寻找对称中心”与“当下关注色块边缘张力”的视觉样本。',
    targetWanderingId: 'item-note-abstract',
    imageUrl: '/src/assets/images/gouache_abstract_studio_1796015851785.jpg',
  },
  {
    id: 'sf-img-macondo',
    name: '马孔多雨后窗景视觉意象.jpg',
    format: 'image',
    extension: 'jpg',
    sizeLabel: '1.5 MB · 1440×1440',
    updatedAt: '本周三',
    folderLabel: '《百年孤独》探索',
    summary: '与西语原版过去完成时阅读氛围匹配的魔幻现实主义环境参考画幅。',
    targetWanderingId: 'item-explore-macondo',
    imageUrl: '/src/assets/images/gouache_macondo_window_1796015850608.jpg',
  },
  {
    id: 'sf-canvas-tense',
    name: '04. 时态时间轴关系图.canvas',
    format: 'canvas',
    extension: 'canvas',
    sizeLabel: '14 节点 · 9 连线',
    updatedAt: '今天 11:05',
    folderLabel: '西语 B1 冲刺资料夹',
    summary: '把西语陈述式过去时与虚拟式主观边界映射到同一条时间演化图谱。',
    targetWanderingId: 'item-folder-spanish',
    jumpToCanvas: true,
    canvasPreviewCount: { nodes: 14, edges: 9, domain: '语言与文学' },
  },
  {
    id: 'sf-canvas-diag',
    name: '矩阵对角化推导草图.canvas',
    format: 'canvas',
    extension: 'canvas',
    sizeLabel: '9 节点 · 6 连线',
    updatedAt: '本周四',
    folderLabel: '线性代数 Ch.4',
    summary: '从 P⁻¹AP 几何换基视角推演特征向量不变轴与抽象画结构同构关系。',
    targetWanderingId: 'item-folder-linalg',
    jumpToCanvas: true,
    canvasPreviewCount: { nodes: 9, edges: 6, domain: '数学与视觉' },
  },
];

export function parseCsvSimple(text: string): string[][] {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  return lines.slice(0, 80).map((line) => {
    const cells: string[] = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        inQuotes = !inQuotes;
      } else if (ch === ',' && !inQuotes) {
        cells.push(current.trim());
        current = '';
      } else {
        current += ch;
      }
    }
    cells.push(current.trim());
    return cells;
  });
}

export function formatBytesLabel(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
