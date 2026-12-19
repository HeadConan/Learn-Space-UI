import type { SpaceFileItem } from './spaceFiles';
import { formatBytesLabel, parseCsvSimple } from './spaceFiles';

export type FolderNodeKind =
  | 'folder'
  | 'pdf'
  | 'slides'
  | 'canvas'
  | 'csv'
  | 'image'
  | 'audio'
  | 'markdown'
  | 'docx'
  | 'json';

export type FolderThumbnailVariant =
  | 'folder-warm'
  | 'pdf-report-sage'
  | 'pdf-table'
  | 'pdf-notes'
  | 'slides-lime'
  | 'slides-lavender'
  | 'slides-obsidian'
  | 'canvas-graph'
  | 'csv-light'
  | 'csv-dark'
  | 'media-sage'
  | 'media-warm'
  | 'doc-rose'
  | 'doc-sand'
  | 'doc-slate'
  | 'image';

export interface FolderBrowserNode {
  id: string;
  /** Root Wandering folder id that owns this item (e.g. 'item-folder-spanish') */
  rootFolderId: string;
  /** Parent id: equals rootFolderId at top level, or a subfolder node id */
  parentId: string;
  kind: FolderNodeKind;
  name: string;
  metaLabel: string;
  updatedAt: string;
  thumbnailVariant: FolderThumbnailVariant;
  /** Optional headline / snippet shown inside realistic miniature preview */
  previewHeadline?: string;
  previewStat?: string;
  previewLines?: string[];
  /** Optional real image URL for image / cover thumbnails */
  imageUrl?: string;
  /** Links into existing real app content */
  linkedNoteId?: string;
  linkedSpaceFileId?: string;
  linkedArtifactId?: string;
  linkedPdfDocId?: string;
  linkedCanvasNodeId?: string;
  /** User-created or uploaded payload stored for immediate live preview */
  textContent?: string;
  csvRows?: string[][];
  audioDuration?: string;
  audioTranscript?: { time: string; speaker: string; line: string; translation: string }[];
  pdfDataUrl?: string;
  isUserCreated?: boolean;
}

export const FOLDER_BROWSER_STORAGE_KEY = 'learnspace.folderBrowserNodes.v1';

export const INITIAL_FOLDER_BROWSER_NODES: FolderBrowserNode[] = [
  // =========================================================================
  // 1. 西语 B1 冲刺资料夹 (12 rich items matching the 4-col gallery rhythm)
  // =========================================================================
  {
    id: 'fb-sp-sub-sources',
    rootFolderId: 'item-folder-spanish',
    parentId: 'item-folder-spanish',
    kind: 'folder',
    name: '参考素材与拓展',
    metaLabel: '文件夹',
    updatedAt: '今天 10:20',
    thumbnailVariant: 'folder-warm',
  },
  {
    id: 'fb-sp-pdf-errors',
    rootFolderId: 'item-folder-spanish',
    parentId: 'item-folder-spanish',
    kind: 'pdf',
    name: 'B1 模拟卷错题精析.pdf',
    metaLabel: '640.0 KB',
    updatedAt: '昨天',
    thumbnailVariant: 'pdf-report-sage',
    previewHeadline: 'Subjunctive Accuracy',
    previewStat: '78.4%',
    previewLines: ['Creo que vs. No creo que', '确定性反转触发统计', 'p.8 / 14 已批注'],
    linkedSpaceFileId: 'sf-pdf-spanish',
    linkedPdfDocId: 'doc-spanish-b1',
  },
  {
    id: 'fb-sp-slides-cafe',
    rootFolderId: 'item-folder-spanish',
    parentId: 'item-folder-spanish',
    kind: 'slides',
    name: 'Café español 情境表达.pptx',
    metaLabel: '1.2 MB',
    updatedAt: '今天 09:50',
    thumbnailVariant: 'slides-lime',
    previewHeadline: '马德里街角点单礼貌语域',
    previewStat: 'B1+',
    previewLines: ['Quisiera', '¿Me podría?'],
    linkedSpaceFileId: 'sf-md-subjunctive',
  },
  {
    id: 'fb-sp-canvas-tense',
    rootFolderId: 'item-folder-spanish',
    parentId: 'item-folder-spanish',
    kind: 'canvas',
    name: '时态时间轴关系图.canvas',
    metaLabel: '14 节点',
    updatedAt: '今天 11:05',
    thumbnailVariant: 'canvas-graph',
    previewHeadline: '过去时 · 虚拟式边界',
    previewStat: '14',
    linkedSpaceFileId: 'sf-canvas-tense',
    linkedCanvasNodeId: 'cn-subjunctive',
  },
  {
    id: 'fb-sp-csv-verbs',
    rootFolderId: 'item-folder-spanish',
    parentId: 'item-folder-spanish',
    kind: 'csv',
    name: '不规则虚拟式变位表.csv',
    metaLabel: '18.0 KB',
    updatedAt: '本周二',
    thumbnailVariant: 'csv-light',
    previewHeadline: 'tener / hacer / venir / ser',
    linkedSpaceFileId: 'sf-csv-verbs',
  },
  {
    id: 'fb-sp-img-cafe',
    rootFolderId: 'item-folder-spanish',
    parentId: 'item-folder-spanish',
    kind: 'image',
    name: '马德里街角咖啡馆.jpg',
    metaLabel: '1.6 MB',
    updatedAt: '本周三',
    thumbnailVariant: 'image',
    imageUrl: '/src/assets/images/gouache_cafe_espanol_1796015850258.jpg',
    previewHeadline: 'Café español 场景视觉参考',
  },
  {
    id: 'fb-sp-slides-outline',
    rootFolderId: 'item-folder-spanish',
    parentId: 'item-folder-spanish',
    kind: 'slides',
    name: '冲刺周计划与复盘.pptx',
    metaLabel: '420.0 KB',
    updatedAt: '今天 08:30',
    thumbnailVariant: 'slides-lavender',
    previewHeadline: '未来 7 天 · 听说读写节奏',
    previewLines: ['听力连读', '口语跟读', '写作批改'],
  },
  {
    id: 'fb-sp-audio-cafe',
    rootFolderId: 'item-folder-spanish',
    parentId: 'item-folder-spanish',
    kind: 'audio',
    name: '马德里街角点单录音.m4a',
    metaLabel: '6.8 MB · 06:42',
    updatedAt: '昨天 17:45',
    thumbnailVariant: 'media-sage',
    previewHeadline: '06:42 实景对话',
    previewStat: 'B1',
    linkedSpaceFileId: 'sf-audio-cafe',
  },
  {
    id: 'fb-sp-csv-vocab',
    rootFolderId: 'item-folder-spanish',
    parentId: 'item-folder-spanish',
    kind: 'csv',
    name: '高频触发词掌握度.xlsx',
    metaLabel: '24.5 KB',
    updatedAt: '今天 13:10',
    thumbnailVariant: 'csv-dark',
    previewHeadline: 'Deseo / Duda / Emoción',
    previewStat: '84%',
    linkedSpaceFileId: 'sf-csv-verbs',
  },
  {
    id: 'fb-sp-md-triggers',
    rootFolderId: 'item-folder-spanish',
    parentId: 'item-folder-spanish',
    kind: 'markdown',
    name: '01. 虚拟式高频触发词手记.md',
    metaLabel: '4.2 KB',
    updatedAt: '今天 09:40',
    thumbnailVariant: 'doc-rose',
    previewHeadline: '虚拟式触发词手记',
    previewLines: ['Espero que venga pronto.', 'No creo que tengas razón.', 'Ojalá deje de llover.'],
    linkedSpaceFileId: 'sf-md-subjunctive',
    linkedNoteId: 'note-subjunctive',
  },
  {
    id: 'fb-sp-docx-macondo',
    rootFolderId: 'item-folder-spanish',
    parentId: 'item-folder-spanish',
    kind: 'docx',
    name: '《百年孤独》开篇语感札记.docx',
    metaLabel: '128.0 KB',
    updatedAt: '昨天 21:45',
    thumbnailVariant: 'doc-sand',
    previewHeadline: '循环时间与过去完成时',
    previewLines: ['Muchos años después...', '宿命轴线与叙事语气', '双语对照摘录'],
    linkedNoteId: 'note-macondo',
  },
  {
    id: 'fb-sp-pdf-table',
    rootFolderId: 'item-folder-spanish',
    parentId: 'item-folder-spanish',
    kind: 'pdf',
    name: 'DELE B1 口语评分量表.pdf',
    metaLabel: '340.0 KB',
    updatedAt: '本周一',
    thumbnailVariant: 'pdf-table',
    previewHeadline: 'Expresión e interacción oral',
    previewLines: ['连贯度', '语法准确', '词汇广度', '发音韵律'],
    linkedPdfDocId: 'doc-spanish-b1',
  },

  // Nested subfolder inside 西语 B1 冲刺资料夹
  {
    id: 'fb-sp-sub-img-macondo',
    rootFolderId: 'item-folder-spanish',
    parentId: 'fb-sp-sub-sources',
    kind: 'image',
    name: '马孔多雨后窗景意象.jpg',
    metaLabel: '1.5 MB',
    updatedAt: '本周三',
    thumbnailVariant: 'image',
    imageUrl: '/src/assets/images/gouache_macondo_window_1796015850608.jpg',
    linkedSpaceFileId: 'sf-img-macondo',
  },
  {
    id: 'fb-sp-sub-img-album',
    rootFolderId: 'item-folder-spanish',
    parentId: 'fb-sp-sub-sources',
    kind: 'image',
    name: '拉美民谣听力歌单封面.jpg',
    metaLabel: '980.0 KB',
    updatedAt: '本周二',
    thumbnailVariant: 'image',
    imageUrl: '/src/assets/images/grid_latin_album_cover_1796017421947.jpg',
  },
  {
    id: 'fb-sp-sub-img-book',
    rootFolderId: 'item-folder-spanish',
    parentId: 'fb-sp-sub-sources',
    kind: 'image',
    name: '百年孤独原版书封.jpg',
    metaLabel: '1.1 MB',
    updatedAt: '本周一',
    thumbnailVariant: 'image',
    imageUrl: '/src/assets/images/grid_macondo_book_cover_1796017421743.jpg',
  },
  {
    id: 'fb-sp-sub-md-cafe',
    rootFolderId: 'item-folder-spanish',
    parentId: 'fb-sp-sub-sources',
    kind: 'markdown',
    name: '点单礼貌句型替换卡.md',
    metaLabel: '3.6 KB',
    updatedAt: '昨天',
    thumbnailVariant: 'doc-slate',
    previewHeadline: '点单句型替换',
    previewLines: ['Quisiera un cortado', '¿Me pone un vaso de agua?', 'Sin azúcar, por favor'],
    textContent:
      '# 点单礼貌句型替换卡\n\n- **基础**：Quiero un café.\n- **自然礼貌**：Quisiera un café cortado, por favor.\n- **带期待从句**：Espero que tengan tostadas con tomate todavía.\n- **询问推荐**：¿Qué me recomienda para merendar?\n',
  },

  // =========================================================================
  // 2. 线性代数 Ch.4 · 特征值 (8 rich items)
  // =========================================================================
  {
    id: 'fb-la-sub-drafts',
    rootFolderId: 'item-folder-linalg',
    parentId: 'item-folder-linalg',
    kind: 'folder',
    name: '推导草稿与练习',
    metaLabel: '文件夹',
    updatedAt: '本周四',
    thumbnailVariant: 'folder-warm',
  },
  {
    id: 'fb-la-pdf-ch4',
    rootFolderId: 'item-folder-linalg',
    parentId: 'item-folder-linalg',
    kind: 'pdf',
    name: 'Ch4_Eigenvalues_Visual.pdf',
    metaLabel: '920.0 KB',
    updatedAt: '本周四',
    thumbnailVariant: 'pdf-report-sage',
    previewHeadline: 'Geometric Eigenvalues',
    previewStat: 'Av = λv',
    previewLines: ['剪切变换不变方向', '谱分解可视化讲义', 'p.19 / 32 阅读中'],
    linkedSpaceFileId: 'sf-pdf-linalg',
    linkedPdfDocId: 'doc-linalg-ch4',
  },
  {
    id: 'fb-la-md-3b1b',
    rootFolderId: 'item-folder-linalg',
    parentId: 'item-folder-linalg',
    kind: 'markdown',
    name: '3B1B 特征向量直觉摘录.md',
    metaLabel: '3.1 KB',
    updatedAt: '本周三',
    thumbnailVariant: 'doc-rose',
    previewHeadline: '特征向量几何直觉',
    previewLines: ['拒绝改变方向的向量', '纯标量缩放 λ 不旋转', '与抽象画张力轴同构'],
    linkedSpaceFileId: 'sf-md-3b1b',
    linkedNoteId: 'note-eigenvectors',
  },
  {
    id: 'fb-la-canvas-diag',
    rootFolderId: 'item-folder-linalg',
    parentId: 'item-folder-linalg',
    kind: 'canvas',
    name: '矩阵对角化推导草图.canvas',
    metaLabel: '9 节点',
    updatedAt: '本周四',
    thumbnailVariant: 'canvas-graph',
    previewHeadline: 'P⁻¹AP 几何换基推演',
    previewStat: '9',
    linkedSpaceFileId: 'sf-canvas-diag',
    linkedCanvasNodeId: 'cn-eigen-axis',
  },
  {
    id: 'fb-la-img-geo',
    rootFolderId: 'item-folder-linalg',
    parentId: 'item-folder-linalg',
    kind: 'image',
    name: '线性变换空间示意插画.jpg',
    metaLabel: '1.4 MB',
    updatedAt: '本周三',
    thumbnailVariant: 'image',
    imageUrl: '/src/assets/images/gouache_linear_algebra_1796015850313.jpg',
  },
  {
    id: 'fb-la-img-abstract',
    rootFolderId: 'item-folder-linalg',
    parentId: 'item-folder-linalg',
    kind: 'image',
    name: '抽象画色域张力样本.jpg',
    metaLabel: '1.9 MB',
    updatedAt: '本周更新',
    thumbnailVariant: 'image',
    imageUrl: '/src/assets/images/gouache_abstract_studio_1796015851785.jpg',
    linkedSpaceFileId: 'sf-img-abstract',
  },
  {
    id: 'fb-la-slides-spectral',
    rootFolderId: 'item-folder-linalg',
    parentId: 'item-folder-linalg',
    kind: 'slides',
    name: '谱分解与正交基速览.pptx',
    metaLabel: '780.0 KB',
    updatedAt: '本周二',
    thumbnailVariant: 'slides-lavender',
    previewHeadline: '对称矩阵的正交对角化',
    previewLines: ['特征值实数性', '正交特征基', '几何投影'],
  },
  {
    id: 'fb-la-csv-matrix',
    rootFolderId: 'item-folder-linalg',
    parentId: 'item-folder-linalg',
    kind: 'csv',
    name: '常见 2×2 变换矩阵对照.csv',
    metaLabel: '12.4 KB',
    updatedAt: '本周一',
    thumbnailVariant: 'csv-dark',
    previewHeadline: '旋转 / 剪切 / 投影 / 缩放',
    previewStat: 'det',
    csvRows: [
      ['变换类型', 'det(A)', '实特征值数量', '几何特征'],
      ['纯缩放 kI', 'k²', '无穷多', '所有方向均不变'],
      ['水平剪切', '1', '1 (重根)', '仅 x 轴方向不变'],
      ['正交旋转 90°', '1', '0 (复根)', '无实不变射线'],
      ['x 轴投影', '0', '2 (1 与 0)', '压扁至一维子空间'],
    ],
  },
  // Nested subfolder inside 线性代数 Ch.4
  {
    id: 'fb-la-sub-md-proof',
    rootFolderId: 'item-folder-linalg',
    parentId: 'fb-la-sub-drafts',
    kind: 'markdown',
    name: '闭卷重构：对角化证明.md',
    metaLabel: '2.8 KB',
    updatedAt: '昨晚',
    thumbnailVariant: 'doc-sand',
    previewHeadline: '从 Av = λv 出发',
    previewLines: ['A[v₁…vₙ] = [v₁…vₙ]Λ', '特征向量线性无关时 P 可逆', 'A = PΛP⁻¹'],
    textContent:
      '# 闭卷重构：对角化证明\n\n1. 将 n 个特征向量按列排成矩阵 $P = [v_1, v_2, \\dots, v_n]$。\n2. 则 $AP = [Av_1, \\dots, Av_n] = [\\lambda_1 v_1, \\dots, \\lambda_n v_n] = P\\Lambda$。\n3. 当这 n 个特征向量线性无关时，$P$ 可逆，因此 $A = P\\Lambda P^{-1}$。\n',
  },
  {
    id: 'fb-la-sub-img-matte',
    rootFolderId: 'item-folder-linalg',
    parentId: 'fb-la-sub-drafts',
    kind: 'image',
    name: '特征空间几何模型图.jpg',
    metaLabel: '1.2 MB',
    updatedAt: '本周二',
    thumbnailVariant: 'image',
    imageUrl: '/src/assets/images/bento_linear_algebra_matte_1797510071500.jpg',
  },

  // =========================================================================
  // 3. Research Space · Distributed Cognition (8 rich items)
  // =========================================================================
  {
    id: 'fb-rs-sub-archive',
    rootFolderId: 'item-space-distributed-cognition',
    parentId: 'item-space-distributed-cognition',
    kind: 'folder',
    name: '支撑实验与引用',
    metaLabel: '文件夹',
    updatedAt: '本周五',
    thumbnailVariant: 'folder-warm',
  },
  {
    id: 'fb-rs-pdf-paper',
    rootFolderId: 'item-space-distributed-cognition',
    parentId: 'item-space-distributed-cognition',
    kind: 'pdf',
    name: 'Paper.pdf',
    metaLabel: '1.4 MB · 14 页',
    updatedAt: '今天 14:20',
    thumbnailVariant: 'pdf-report-sage',
    previewHeadline: 'Distributed Cognition',
    previewStat: '93.4%',
    previewLines: ['Shared Workspace Evaluation', 'N=24 Cross-Paper Study', 'Citation accuracy gain'],
    linkedArtifactId: 'art-paper-pdf',
  },
  {
    id: 'fb-rs-md-notes',
    rootFolderId: 'item-space-distributed-cognition',
    parentId: 'item-space-distributed-cognition',
    kind: 'markdown',
    name: 'Notes.md',
    metaLabel: '16.4 KB · v1',
    updatedAt: '今天 12:10',
    thumbnailVariant: 'doc-rose',
    previewHeadline: 'Research Synthesis Notes',
    previewLines: ['Mutual awareness loop', 'Cognitive offloading vs agency', 'Traceable edit proposals'],
    linkedArtifactId: 'art-notes-md',
  },
  {
    id: 'fb-rs-diagram',
    rootFolderId: 'item-space-distributed-cognition',
    parentId: 'item-space-distributed-cognition',
    kind: 'canvas',
    name: 'Diagram.png',
    metaLabel: '4 Regions',
    updatedAt: '昨天',
    thumbnailVariant: 'canvas-graph',
    previewHeadline: 'Schematic Loop Architecture',
    previewStat: '4',
    linkedArtifactId: 'art-diagram-png',
  },
  {
    id: 'fb-rs-json-metrics',
    rootFolderId: 'item-space-distributed-cognition',
    parentId: 'item-space-distributed-cognition',
    kind: 'json',
    name: 'Ream_Eval_Metrics.json',
    metaLabel: '12.0 KB',
    updatedAt: '本周五',
    thumbnailVariant: 'csv-dark',
    previewHeadline: 'NASA-TLX & Recall Metrics',
    previewStat: '36.8',
    linkedSpaceFileId: 'sf-json-ream-metrics',
  },
  {
    id: 'fb-rs-pdf-ream',
    rootFolderId: 'item-space-distributed-cognition',
    parentId: 'item-space-distributed-cognition',
    kind: 'pdf',
    name: 'Ream: Mutual Awareness.pdf',
    metaLabel: '1.4 MB · 3 页',
    updatedAt: '今天 14:20',
    thumbnailVariant: 'pdf-table',
    previewHeadline: 'Human-Agent Shared Context',
    previewLines: ['ChatPDF', 'AutoLit', 'Ream Workspace'],
    linkedSpaceFileId: 'sf-pdf-ream',
    linkedPdfDocId: 'doc-ream',
  },
  {
    id: 'fb-rs-slides-deck',
    rootFolderId: 'item-space-distributed-cognition',
    parentId: 'item-space-distributed-cognition',
    kind: 'slides',
    name: 'Research_Overview_Deck.pptx',
    metaLabel: '2.1 MB',
    updatedAt: '本周四',
    thumbnailVariant: 'slides-lime',
    previewHeadline: 'Why Shared Context Wins',
    previewStat: '+15.7%',
    previewLines: ['Recall', 'Accuracy'],
    linkedArtifactId: 'art-paper-pdf',
  },
  {
    id: 'fb-rs-img-study',
    rootFolderId: 'item-space-distributed-cognition',
    parentId: 'item-space-distributed-cognition',
    kind: 'image',
    name: '晚间研究桌面氛围参考.jpg',
    metaLabel: '1.3 MB',
    updatedAt: '本周二',
    thumbnailVariant: 'image',
    imageUrl: '/src/assets/images/gouache_evening_study_1796015851438.jpg',
  },
  {
    id: 'fb-rs-sub-pdf-draft',
    rootFolderId: 'item-space-distributed-cognition',
    parentId: 'fb-rs-sub-archive',
    kind: 'pdf',
    name: 'Learn Space 新方案草稿.pdf',
    metaLabel: '2.8 MB · 12 页',
    updatedAt: '今天 10:16',
    thumbnailVariant: 'pdf-notes',
    previewHeadline: 'Lemma AI 空间架构原型',
    previewLines: ['Grid / Wandering / Canvas', '多模态协同工作流'],
    linkedSpaceFileId: 'sf-pdf-draft',
    linkedPdfDocId: 'doc-learnspace-draft',
  },
];

export function loadUserFolderNodes(): FolderBrowserNode[] {
  try {
    const raw = window.localStorage.getItem(FOLDER_BROWSER_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveUserFolderNodes(nodes: FolderBrowserNode[]): void {
  try {
    // Strip large binary/data URLs so localStorage never overflows quota
    const safe = nodes.map((n) => ({
      ...n,
      pdfDataUrl: undefined,
      imageUrl:
        n.imageUrl && n.imageUrl.startsWith('data:') && n.imageUrl.length > 250_000
          ? undefined
          : n.imageUrl,
    }));
    window.localStorage.setItem(FOLDER_BROWSER_STORAGE_KEY, JSON.stringify(safe));
  } catch {
    // Silently ignore storage quota limits
  }
}

export function inferNodeKindFromFile(file: File): FolderNodeKind {
  const ext = (file.name.split('.').pop() || '').toLowerCase();
  if (file.type === 'application/pdf' || ext === 'pdf') return 'pdf';
  if (file.type.startsWith('image/') || ['png', 'jpg', 'jpeg', 'webp', 'gif', 'svg'].includes(ext)) {
    return 'image';
  }
  if (file.type.startsWith('audio/') || ['mp3', 'm4a', 'wav', 'ogg'].includes(ext)) return 'audio';
  if (file.type.startsWith('video/') || ['mp4', 'mov', 'webm'].includes(ext)) return 'audio';
  if (ext === 'csv' || ext === 'tsv' || ext === 'xlsx') return 'csv';
  if (ext === 'json') return 'json';
  if (ext === 'pptx' || ext === 'ppt' || ext === 'key') return 'slides';
  if (ext === 'docx' || ext === 'doc') return 'docx';
  if (ext === 'canvas') return 'canvas';
  return 'markdown';
}

export function defaultVariantForKind(kind: FolderNodeKind): FolderThumbnailVariant {
  switch (kind) {
    case 'folder':
      return 'folder-warm';
    case 'pdf':
      return 'pdf-report-sage';
    case 'slides':
      return 'slides-lime';
    case 'canvas':
      return 'canvas-graph';
    case 'csv':
      return 'csv-light';
    case 'json':
      return 'csv-dark';
    case 'audio':
      return 'media-sage';
    case 'image':
      return 'image';
    case 'docx':
      return 'doc-sand';
    case 'markdown':
    default:
      return 'doc-rose';
  }
}

export async function buildNodeFromUploadedFile(
  file: File,
  rootFolderId: string,
  parentId: string,
  folderTitle: string
): Promise<{ node: FolderBrowserNode; spaceFile: SpaceFileItem }> {
  const kind = inferNodeKindFromFile(file);
  const ext = (file.name.split('.').pop() || 'txt').toLowerCase();
  const id = `fb-upload-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const sfId = `sf-upload-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const sizeLabel = formatBytesLabel(file.size);

  let textContent: string | undefined;
  let csvRows: string[][] | undefined;
  let imageUrl: string | undefined;
  let pdfData: Uint8Array | undefined;
  let previewLines: string[] | undefined;

  if (kind === 'image') {
    imageUrl = await new Promise<string>((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
      reader.onerror = () => resolve('');
      reader.readAsDataURL(file);
    });
  } else if (kind === 'pdf') {
    const buf = await file.arrayBuffer();
    pdfData = new Uint8Array(buf);
  } else if (kind === 'markdown' || kind === 'docx' || kind === 'json' || kind === 'csv') {
    try {
      const raw = await file.text();
      if (kind === 'csv') {
        csvRows = parseCsvSimple(raw);
      } else {
        textContent = raw.slice(0, 60_000);
        previewLines = raw
          .split(/\r?\n/)
          .map((l) => l.replace(/^[#>*\-\s]+/, '').trim())
          .filter(Boolean)
          .slice(0, 3);
      }
    } catch {
      // binary docx fallback
    }
  }

  const node: FolderBrowserNode = {
    id,
    rootFolderId,
    parentId,
    kind,
    name: file.name,
    metaLabel: sizeLabel,
    updatedAt: '刚刚',
    thumbnailVariant: defaultVariantForKind(kind),
    previewHeadline: file.name.replace(/\.[^.]+$/, ''),
    previewLines,
    imageUrl,
    linkedSpaceFileId: sfId,
    textContent,
    csvRows,
    isUserCreated: true,
  };

  const spaceFormat: SpaceFileItem['format'] =
    kind === 'pdf'
      ? 'pdf'
      : kind === 'image'
        ? 'image'
        : kind === 'audio'
          ? 'audio'
          : kind === 'csv'
            ? 'csv'
            : kind === 'json'
              ? 'json'
              : kind === 'canvas'
                ? 'canvas'
                : 'markdown';

  const spaceFile: SpaceFileItem = {
    id: sfId,
    name: file.name,
    format: spaceFormat,
    extension: ext,
    sizeLabel,
    updatedAt: '刚刚',
    folderLabel: folderTitle,
    summary: `从资料夹「${folderTitle}」上传的本地 ${ext.toUpperCase()} 文件。`,
    targetWanderingId: rootFolderId,
    pdfData,
    textContent,
    imageUrl,
    csvRows,
    isUserUploaded: true,
  };

  return { node, spaceFile };
}

/** Synthesize a previewable SpaceFileItem when a node has no pre-existing spaceFiles entry */
export function buildPreviewSpaceFile(
  node: FolderBrowserNode,
  folderTitle: string
): SpaceFileItem {
  const ext = (node.name.split('.').pop() || node.kind).toLowerCase();
  const format: SpaceFileItem['format'] =
    node.kind === 'pdf'
      ? 'pdf'
      : node.kind === 'image'
        ? 'image'
        : node.kind === 'audio'
          ? 'audio'
          : node.kind === 'csv'
            ? 'csv'
            : node.kind === 'json'
              ? 'json'
              : node.kind === 'canvas'
                ? 'canvas'
                : 'markdown';

  return {
    id: node.linkedSpaceFileId || node.id,
    name: node.name,
    format,
    extension: ext,
    sizeLabel: node.metaLabel,
    updatedAt: node.updatedAt,
    folderLabel: folderTitle,
    summary: node.previewHeadline || node.previewLines?.join(' · ') || folderTitle,
    targetWanderingId: node.rootFolderId,
    targetPdfDocId: node.linkedPdfDocId,
    imageUrl: node.imageUrl,
    csvRows: node.csvRows,
    textContent:
      node.textContent ||
      (node.previewLines?.length
        ? `# ${node.previewHeadline || node.name}\n\n${node.previewLines.map((l) => `- ${l}`).join('\n')}`
        : undefined),
    audioDuration: node.audioDuration,
    audioTranscript: node.audioTranscript,
  };
}
