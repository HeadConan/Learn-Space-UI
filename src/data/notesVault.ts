import type { CanvasDomain } from './canvasGraph';

export interface NoteDocument {
  id: string;
  title: string;
  folder: string;
  content: string;
  tags: string[];
  updatedAt: string;
  syncToCanvas?: boolean;
  linkedWanderingId?: string;
  linkedCanvasNodeId?: string;
  linkedCanvasDomain?: CanvasDomain;
  isPinned?: boolean;
}

export interface ParsedWikilink {
  raw: string;
  targetTitle: string;
  heading?: string;
  alias?: string;
  display: string;
  from: number;
  to: number;
  lineNumber: number;
  lineText: string;
}

export interface ParsedHeading {
  level: 1 | 2 | 3 | 4;
  text: string;
  pos: number;
  lineNumber: number;
}

export interface BacklinkMatch {
  sourceNoteId: string;
  sourceTitle: string;
  sourceFolder: string;
  lineNumber: number;
  snippet: string;
  from: number;
  to: number;
  matchedText: string;
}

export interface VaultIndex {
  byId: Map<string, NoteDocument>;
  byTitleLower: Map<string, NoteDocument>;
  outgoingByNoteId: Map<string, ParsedWikilink[]>;
  backlinksByNoteId: Map<string, BacklinkMatch[]>;
  unlinkedByNoteId: Map<string, BacklinkMatch[]>;
  headingsByNoteId: Map<string, ParsedHeading[]>;
  tagsByNoteId: Map<string, string[]>;
  allTags: { tag: string; count: number; noteIds: string[] }[];
  folders: string[];
}

export const INITIAL_NOTE_VAULT: NoteDocument[] = [
  {
    id: 'note-eigenvectors',
    title: '3B1B 特征向量直觉摘录',
    folder: '线性代数 Ch.4',
    updatedAt: '今天 14:15',
    syncToCanvas: true,
    linkedWanderingId: 'item-folder-linalg',
    linkedCanvasNodeId: 'cn-eigen-axis',
    linkedCanvasDomain: '数学与视觉',
    isPinned: true,
    tags: ['线性代数', '几何直觉', '跨界联想'],
    content: `# 3B1B 特征向量直觉摘录

当二维平面经历一个线性矩阵 \`A\` 的拉伸与剪切时，绝大多数向量都会被推离原来的射线方向。

## 为什么少数方向保持不变？
- **特征方程**：\`Av = λv\`
- **几何含义**：矩阵作用在这些特殊向量上，等价于只做纯标量缩放 \`λ\`，不发生旋转偏转。
- **跨界联想**：在[[抽象画演变对比草图]]里，去掉具象物体后支撑整幅画不散架的，正是几条「色彩张力不变轴」。

## 与叙事时间及主动提取的共振
- [x] 重温 Ch.4 剪切矩阵动画与特征空间正交基
- [ ] 把[[《百年孤独》与循环时间]]里的宿命轴线写成一段对比短评
- [ ] 用闭卷推导验证[[主动提取悖论]]，不看讲义手写一遍对角化 \`P⁻¹AP\`

> 真正理解一个数学概念的标志，不是能顺着公式验算，而是大脑里能看见空间如何沿着特征方向被轻轻拉长。

#线性代数 #几何直觉 #跨界联想`,
  },
  {
    id: 'note-abstract-art',
    title: '抽象画演变对比草图',
    folder: '美学与视觉笔记',
    updatedAt: '今天 11:30',
    syncToCanvas: true,
    linkedWanderingId: 'item-note-abstract',
    linkedCanvasNodeId: 'cn-abstract-now',
    linkedCanvasDomain: '数学与视觉',
    tags: ['视觉美学', '色域张力'],
    content: `# 抽象画演变对比草图

把半年前的观展手记和这周的视觉切片摊开对照，能明显看到注意力焦点的迁移。

## 半年前 vs. 本周的观察锚点
1. **半年前**：总想在画布上找一个具象轮廓或对称中心来「站稳脚跟」。
2. **现在**：开始体会留白节奏与色域边缘之间的拉扯——重量不是来自物体本身，而是来自==边界张力==。

## 数学同构猜想
这和我在[[3B1B 特征向量直觉摘录]]里记下的直觉惊人地相似：整幅画就像一次视觉上的线性变换，特征向量决定了画面无论怎么裁剪也不会垮掉的骨架。

- [ ] 把马孔多雨后窗景的色温切片贴进下周观察
- [ ] 在 Canvas 里检查与[[Learn Space 空间架构备忘]]的隐性结构关联

#视觉美学 #色域张力`,
  },
  {
    id: 'note-macondo',
    title: '《百年孤独》与循环时间',
    folder: '语言与文学',
    updatedAt: '昨天 21:45',
    syncToCanvas: true,
    linkedWanderingId: 'item-explore-macondo',
    linkedCanvasNodeId: 'cn-macondo-loop',
    linkedCanvasDomain: '语言与文学',
    tags: ['拉美文学', '叙事结构', '西语B1'],
    content: `# 《百年孤独》与循环时间

> “多年以后，面对行刑队，奥雷里亚诺·布恩迪亚上校将会回想起父亲带他去见识冰块的那个遥远的下午。”

## 时态交织出的宿命轴线
读西语原版第一句时，*había de recordar*（过去将来完成感）把**未来、现在与童年记忆**折叠进同一条时间线里。

- 当叙事推进像矩阵变换一样不断改写家族命运时，羊皮卷预言与重复的人名就像[[3B1B 特征向量直觉摘录]]里的不变子空间。
- 语法层面上，表示主观猜测与尚未兑现的回忆时，常常会滑向[[01. 虚拟式高频触发词手记#2. 确定性反转]]里的心理边界。

## 下一步探索
- [x] 对照第一段西语原版与中文译本的动词体貌
- [ ] 挑选 3 个马孔多场景练习用[[Café español 咖啡馆表达]]的口吻转述

#拉美文学 #叙事结构 #西语B1`,
  },
  {
    id: 'note-subjunctive',
    title: '01. 虚拟式高频触发词手记',
    folder: '西语 B1 冲刺资料夹',
    updatedAt: '今天 09:40',
    syncToCanvas: true,
    linkedWanderingId: 'item-practice-subjunctive',
    linkedCanvasNodeId: 'cn-spanish-subj',
    linkedCanvasDomain: '语言与文学',
    tags: ['西语B1', '语法直觉'],
    content: `# 01. 虚拟式高频触发词手记

> 核心心法：只要主句把从句推入「尚未成为既定事实」的主观空间，从句动词就切换至虚拟式（Subjuntivo）。

## 1. 愿望与期待（Deseo）
- **Espero que** venga pronto.（我希望他能早点来。）
- **Quiero que** me recomiendes un buen libro.（我想请你推荐一本好书。）
- **Ojalá (que)** deje de llover antes de las seis.（但愿六点前雨能停。）

## 2. 确定性反转
- 肯定事实：Creo que **tienes** razón.（陈述式）
- 怀疑或否定：No creo que **tengas** razón.（虚拟式 · 确定性被打破）

## 3. 文学与街角对话联动
在[[《百年孤独》与循环时间]]的预言句式之外，日常场景里最快建立语感的方式是在[[Café español 咖啡馆表达]]里直接开口用 *Quisiera que...* 造句。

- [ ] 整理 \`tener / hacer / venir / ser\` 的不规则词干卡
- [ ] 完成今天 17:30 咖啡馆情境跟读

#西语B1 #语法直觉`,
  },
  {
    id: 'note-cafe',
    title: 'Café español 咖啡馆表达',
    folder: '西语 B1 冲刺资料夹',
    updatedAt: '昨天 18:20',
    syncToCanvas: false,
    linkedWanderingId: 'item-course-cafe',
    linkedCanvasDomain: '语言与文学',
    tags: ['西语B1', '日常会话'],
    content: `# Café español 咖啡馆表达

傍晚马德里街角的露台微雨，非常适合把[[01. 虚拟式高频触发词手记]]里的礼貌与期待句式放进真实语流。

## 点单与天气寒暄
- **Quisiera un café cortado**, y espero que **tengan** tostadas con tomate todavía.
- *Aunque llueva un poco*, podemos sentarnos en la terraza cubierta.（即使下点小雨，我们也可以坐有遮棚的露台。）

## 语音纠偏笔记
- [x] 跟读 *¿Qué le pongo hoy?* 的连读节奏
- [ ] 录一段 30 秒无提示点单复述

#西语B1 #日常会话`,
  },
  {
    id: 'note-ream',
    title: 'Ream 论文与 Mutual Awareness',
    folder: 'AI 与人机交互',
    updatedAt: '今天 13:50',
    syncToCanvas: true,
    linkedWanderingId: 'item-file-ream',
    linkedCanvasNodeId: 'cn-ream-awareness',
    linkedCanvasDomain: 'AI 与人机交互',
    tags: ['人机交互', 'Agent协作'],
    content: `# Ream 论文与 Mutual Awareness

《Ream: Mutual Awareness in Human-Agent Workspaces》提出的核心问题很克制：**人类与 Agent 共处一个学习空间时，怎样共享注意力而不打断心流？**

## 第 14 页批注摘录
- **无感协同（Ambient Awareness）**：Agent 不应抢占主画布弹框，而是通过侧边玻璃抽屉与引用角标保持「随时可呼出、随时可溯源」。
- **实证对比**：Ream 在跨论文综合实验（N=24）中把概念召回率提升到 \`84.2%\`，同时将 NASA-TLX 认知负荷压低至 \`36.8\`。

## 映射到当前系统
这套原则直接支撑了[[Learn Space 空间架构备忘]]中的 Global Agent 抽屉与引文点击跳转机制，也解释了为什么[[主动提取悖论]]需要保留学习者亲手拖拽和写笔记的摩擦力。

#人机交互 #Agent协作`,
  },
  {
    id: 'note-learnspace',
    title: 'Learn Space 空间架构备忘',
    folder: 'AI 与人机交互',
    updatedAt: '今天 15:05',
    syncToCanvas: true,
    linkedCanvasDomain: 'AI 与人机交互',
    tags: ['产品架构', 'Obsidian工作流'],
    content: `# Learn Space 空间架构备忘

Learn Space 由四个相互连通的空间视图组成：

1. **Wandering**：物理果冻桌面，负责自由漂浮的碎片捕获与轻松漫游。
2. **Grid**：Goal / Explore / Reflect 宏观视图与多格式文件库。
3. **Canvas**：跨领域概念演化图谱，自动沉淀来自桌面、语音与笔记的关联线。
4. **Notes**：今天接入的 Obsidian 手感双向链接笔记工作室。

## 设计约束
- 编辑体验必须像 Obsidian 一样支持实时预览与源码瞬间切换，且不能用冗余卡片盒子把正文框死。
- [[Ream 论文与 Mutual Awareness]]提醒我们：引文溯源与本地关系图谱应该服务于思考本身，而不是制造视觉噪音。
- 当某条[[主动提取悖论]]的碎片在桌面成熟后，可以无缝潜入 Notes 扩写成长期常青笔记。

#产品架构 #Obsidian工作流`,
  },
  {
    id: 'note-retrieval',
    title: '主动提取悖论',
    folder: '元认知反思',
    updatedAt: '昨晚 23:10',
    syncToCanvas: true,
    linkedWanderingId: 'item-spark-theorem',
    linkedCanvasNodeId: 'cn-retrieval-paradox',
    linkedCanvasDomain: '元认知反思',
    tags: ['认知科学', '主动提取'],
    content: `# 主动提取悖论

> 为什么有些定理读懂了却写不出来？

被动识别（Recognition）和主动提取（Retrieval）走的是两条完全不同的记忆回路。

## 三条可立即验证的对照实验
- [ ] 合上[[3B1B 特征向量直觉摘录]]，用白纸重写 \`Av = λv\` 的几何推演
- [ ] 在不看提示词的情况下，默写 5 句虚拟式反转例句
- [ ] 结合 Ream 论文与 Mutual Awareness 的「适度认知阻力」结论，反思 AI 提示太快是否会削弱记忆编码

如果把学习工具做得完全零摩擦，大脑反而失去了重构知识的契机；适度的双链梳理与闭卷回想，正是对抗提取幻觉的解药。

#认知科学 #主动提取`,
  },
  {
    id: 'note-daily-today',
    title: '2026-11-30 今日学习手记',
    folder: '每日手记',
    updatedAt: '刚刚',
    syncToCanvas: false,
    linkedCanvasDomain: '元认知反思',
    tags: ['Daily', '跨界联想'],
    content: `# 2026-11-30 今日学习手记

今天把散落在桌面上的几条线索串起来了：

- 上午梳理[[01. 虚拟式高频触发词手记]]时，忽然意识到「主观未然空间」和[[《百年孤独》与循环时间]]的时间折叠非常像。
- 下午重读[[3B1B 特征向量直觉摘录]]，发现特征方向与抽象画演变对比草图中的色域骨线完全是同一种结构直觉。

## 今日待办
- [x] 把 Global Agent 引文悬浮溯源交互打通
- [ ] 在分栏模式下对照修改两篇数学与美学笔记
- [ ] 傍晚练习 [[Café español 咖啡馆表达]]

#Daily #跨界联想`,
  },
];

const VAULT_STORAGE_KEY = 'lemma_learnspace_obsidian_vault_v1';

export function loadVaultFromStorage(): NoteDocument[] {
  if (typeof window === 'undefined') return INITIAL_NOTE_VAULT;
  try {
    const raw = window.localStorage.getItem(VAULT_STORAGE_KEY);
    if (!raw) return INITIAL_NOTE_VAULT;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0 && parsed[0]?.id && parsed[0]?.title) {
      return parsed as NoteDocument[];
    }
  } catch {
    // ignore storage errors
  }
  return INITIAL_NOTE_VAULT;
}

export function saveVaultToStorage(notes: NoteDocument[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(VAULT_STORAGE_KEY, JSON.stringify(notes));
  } catch {
    // ignore quota errors
  }
}

/** Computes character ranges of fenced code blocks (``` ... ```) so parsers ignore code samples */
export function getCodeFenceRanges(content: string): { from: number; to: number }[] {
  const ranges: { from: number; to: number }[] = [];
  const regex = /^```[\s\S]*?^```/gm;
  let m: RegExpExecArray | null;
  while ((m = regex.exec(content)) !== null) {
    ranges.push({ from: m.index, to: m.index + m[0].length });
  }
  return ranges;
}

function isInsideRanges(pos: number, ranges: { from: number; to: number }[]): boolean {
  for (const r of ranges) {
    if (pos >= r.from && pos <= r.to) return true;
  }
  return false;
}

function getLineMetaAtOffset(content: string, offset: number): { lineNumber: number; lineText: string } {
  const before = content.slice(0, offset);
  const lineNumber = before.split('\n').length;
  const lineStart = content.lastIndexOf('\n', Math.max(0, offset - 1)) + 1;
  const nextNl = content.indexOf('\n', offset);
  const lineEnd = nextNl === -1 ? content.length : nextNl;
  return {
    lineNumber,
    lineText: content.slice(lineStart, lineEnd).trim(),
  };
}

export function extractWikilinks(content: string): ParsedWikilink[] {
  const codeRanges = getCodeFenceRanges(content);
  const results: ParsedWikilink[] = [];
  const regex = /\[\[([^\]\n]+)\]\]/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(content)) !== null) {
    if (isInsideRanges(match.index, codeRanges)) continue;
    const inner = match[1];
    const [targetPart, aliasPart] = inner.split('|');
    const [rawTarget, rawHeading] = targetPart.split('#');
    const targetTitle = (rawTarget || '').trim();
    const heading = rawHeading?.trim() || undefined;
    const alias = aliasPart?.trim() || undefined;
    const display = alias || (heading ? `${targetTitle} › ${heading}` : targetTitle);
    const { lineNumber, lineText } = getLineMetaAtOffset(content, match.index);
    results.push({
      raw: match[0],
      targetTitle,
      heading,
      alias,
      display,
      from: match.index,
      to: match.index + match[0].length,
      lineNumber,
      lineText,
    });
  }
  return results;
}

export function extractHeadings(content: string): ParsedHeading[] {
  const codeRanges = getCodeFenceRanges(content);
  const lines = content.split('\n');
  const headings: ParsedHeading[] = [];
  let offset = 0;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!isInsideRanges(offset, codeRanges)) {
      const m = /^(#{1,4})\s+(.+)$/.exec(line);
      if (m) {
        headings.push({
          level: m[1].length as 1 | 2 | 3 | 4,
          text: m[2].trim(),
          pos: offset,
          lineNumber: i + 1,
        });
      }
    }
    offset += line.length + 1;
  }
  return headings;
}

export function extractTags(content: string): string[] {
  const codeRanges = getCodeFenceRanges(content);
  const tags = new Set<string>();
  // Match #tag preceded by start-of-line or whitespace (avoids headings "# Title" and hex "#fff" if digits only)
  const regex = /(?:^|[\s(])#([\p{L}\p{N}_-]*[\p{L}_-][\p{L}\p{N}_-]*)/gu;
  let m: RegExpExecArray | null;
  while ((m = regex.exec(content)) !== null) {
    if (isInsideRanges(m.index, codeRanges)) continue;
    const tag = m[1].trim();
    if (tag) tags.add(tag);
  }
  return Array.from(tags);
}

export function countNoteWords(content: string): number {
  const stripped = content
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/[#>*`[\]|]/g, ' ')
    .trim();
  if (!stripped) return 0;
  const cjkCount = (stripped.match(/[\u4e00-\u9fff]/g) || []).length;
  const latinWords = stripped
    .replace(/[\u4e00-\u9fff]/g, ' ')
    .split(/\s+/)
    .filter(Boolean).length;
  return cjkCount + latinWords;
}

export function buildVaultIndex(notes: NoteDocument[]): VaultIndex {
  const byId = new Map<string, NoteDocument>();
  const byTitleLower = new Map<string, NoteDocument>();
  const outgoingByNoteId = new Map<string, ParsedWikilink[]>();
  const backlinksByNoteId = new Map<string, BacklinkMatch[]>();
  const unlinkedByNoteId = new Map<string, BacklinkMatch[]>();
  const headingsByNoteId = new Map<string, ParsedHeading[]>();
  const tagsByNoteId = new Map<string, string[]>();
  const tagMap = new Map<string, Set<string>>();
  const folderSet = new Set<string>();

  for (const n of notes) {
    byId.set(n.id, n);
    byTitleLower.set(n.title.trim().toLowerCase(), n);
    backlinksByNoteId.set(n.id, []);
    unlinkedByNoteId.set(n.id, []);
    folderSet.add(n.folder || '未归档笔记');
  }

  for (const source of notes) {
    const links = extractWikilinks(source.content);
    outgoingByNoteId.set(source.id, links);
    headingsByNoteId.set(source.id, extractHeadings(source.content));

    const mergedTags = Array.from(
      new Set([...(source.tags || []), ...extractTags(source.content)])
    );
    tagsByNoteId.set(source.id, mergedTags);
    for (const tag of mergedTags) {
      if (!tagMap.has(tag)) tagMap.set(tag, new Set());
      tagMap.get(tag)!.add(source.id);
    }

    // Index explicit backlinks
    for (const link of links) {
      const target = byTitleLower.get(link.targetTitle.toLowerCase());
      if (!target || target.id === source.id) continue;
      backlinksByNoteId.get(target.id)!.push({
        sourceNoteId: source.id,
        sourceTitle: source.title,
        sourceFolder: source.folder,
        lineNumber: link.lineNumber,
        snippet: link.lineText,
        from: link.from,
        to: link.to,
        matchedText: link.raw,
      });
    }

    // Index unlinked mentions (only for titles >= 3 chars so short words don't spam)
    const codeRanges = getCodeFenceRanges(source.content);
    const linkRanges = links.map((l) => ({ from: l.from, to: l.to }));
    for (const target of notes) {
      if (target.id === source.id) continue;
      const needle = target.title.trim();
      if (needle.length < 3) continue;
      const escaped = needle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'gi');
      let m: RegExpExecArray | null;
      let countForPair = 0;
      while ((m = regex.exec(source.content)) !== null && countForPair < 3) {
        if (
          isInsideRanges(m.index, codeRanges) ||
          isInsideRanges(m.index, linkRanges)
        ) {
          continue;
        }
        const { lineNumber, lineText } = getLineMetaAtOffset(
          source.content,
          m.index
        );
        // Skip H1 title header line if it happens to match
        if (lineNumber === 1 && lineText.startsWith('# ')) continue;
        unlinkedByNoteId.get(target.id)!.push({
          sourceNoteId: source.id,
          sourceTitle: source.title,
          sourceFolder: source.folder,
          lineNumber,
          snippet: lineText,
          from: m.index,
          to: m.index + m[0].length,
          matchedText: m[0],
        });
        countForPair++;
      }
    }
  }

  const allTags = Array.from(tagMap.entries())
    .map(([tag, set]) => ({
      tag,
      count: set.size,
      noteIds: Array.from(set),
    }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag, 'zh-CN'));

  return {
    byId,
    byTitleLower,
    outgoingByNoteId,
    backlinksByNoteId,
    unlinkedByNoteId,
    headingsByNoteId,
    tagsByNoteId,
    allTags,
    folders: Array.from(folderSet),
  };
}

export function renameNoteAndPropagateLinks(
  notes: NoteDocument[],
  noteId: string,
  rawNewTitle: string
): { updatedNotes: NoteDocument[]; renamedFrom?: string; renamedTo?: string } {
  const newTitle = rawNewTitle.trim();
  if (!newTitle) return { updatedNotes: notes };
  const target = notes.find((n) => n.id === noteId);
  if (!target || target.title === newTitle) return { updatedNotes: notes };

  const oldTitle = target.title;
  const escapedOld = oldTitle.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const linkRegex = new RegExp(
    `\\[\\[${escapedOld}((?:#[^\\]|\\n]+)?(?:\\|[^\\]\\n]+)?)\\]\\]`,
    'gi'
  );

  const updatedNotes = notes.map((n) => {
    if (n.id === noteId) {
      return {
        ...n,
        title: newTitle,
        updatedAt: '刚刚',
      };
    }
    const nextContent = n.content.replace(linkRegex, `[[${newTitle}$1]]`);
    if (nextContent !== n.content) {
      return {
        ...n,
        content: nextContent,
        updatedAt: '刚刚',
      };
    }
    return n;
  });

  return { updatedNotes, renamedFrom: oldTitle, renamedTo: newTitle };
}
