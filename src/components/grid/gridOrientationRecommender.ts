import type { LearnSpaceView } from '../onboarding/ViewSwitchCapsule';
import type { GridOrientation } from '../../data/gridContent';
import type { AgentMessage } from '../../data/globalAgent';
import type { CanvasNode } from '../../data/canvasGraph';
import type { SpaceFileItem } from '../../data/spaceFiles';

export interface GridOrientationMeta {
  id: GridOrientation;
  shortLabel: string;
  label: string;
  headline: string;
  summary: string;
  /** Subtle radial ambient glow classes (light & dark) */
  haloClass: string;
  /** Subtle accent text / indicator color */
  accentTextClass: string;
  /** Progress hairline fill color */
  progressClass: string;
  /** Subtle focus/active dot color */
  dotClass: string;
}

export const GRID_ORIENTATION_META: Record<GridOrientation, GridOrientationMeta> = {
  goal: {
    id: 'goal',
    shortLabel: 'Goal',
    label: 'Goal 目标驱动',
    headline: '这次进入 Goal 目标驱动',
    summary: '聚焦当下待推进的学习里程碑、认知负荷提示与主动提取练习。',
    haloClass:
      'bg-[radial-gradient(ellipse_at_center,rgba(217,119,87,0.22),transparent_68%)] dark:bg-[radial-gradient(ellipse_at_center,rgba(232,147,115,0.20),transparent_68%)]',
    accentTextClass: 'text-[#C26040] dark:text-[#F0A487]',
    progressClass: 'bg-gradient-to-r from-[#D97757] to-[#E89373]',
    dotClass: 'bg-[#D97757]',
  },
  explore: {
    id: 'explore',
    shortLabel: 'Explore',
    label: 'Explore 探索驱动',
    headline: '这次进入 Explore 探索驱动',
    summary: '沿着跨学科线索、未解提问与偶然灵感展开自由漫游。',
    haloClass:
      'bg-[radial-gradient(ellipse_at_center,rgba(56,130,214,0.20),transparent_68%)] dark:bg-[radial-gradient(ellipse_at_center,rgba(110,168,254,0.18),transparent_68%)]',
    accentTextClass: 'text-[#2B6CB0] dark:text-[#86B7FE]',
    progressClass: 'bg-gradient-to-r from-[#3B82F6] to-[#60A5FA]',
    dotClass: 'bg-[#3B82F6]',
  },
  reflect: {
    id: 'reflect',
    shortLabel: 'Reflect',
    label: 'Reflect 反思驱动',
    headline: '这次进入 Reflect 反思驱动',
    summary: '回望近半年的认知迁移、月度观察与过去 ⇄ 现在的理解对照。',
    haloClass:
      'bg-[radial-gradient(ellipse_at_center,rgba(47,133,90,0.20),transparent_68%)] dark:bg-[radial-gradient(ellipse_at_center,rgba(98,210,162,0.18),transparent_68%)]',
    accentTextClass: 'text-[#276749] dark:text-[#7ADBA9]',
    progressClass: 'bg-gradient-to-r from-[#10B981] to-[#6EE7B7]',
    dotClass: 'bg-[#10B981]',
  },
  files: {
    id: 'files',
    shortLabel: 'Files',
    label: 'Files 全部文件',
    headline: '这次进入 Files 全部文件',
    summary: '集中浏览、检索并整理空间内的 PDF 文献、笔记、音频与草稿资料。',
    haloClass:
      'bg-[radial-gradient(ellipse_at_center,rgba(100,116,139,0.20),transparent_68%)] dark:bg-[radial-gradient(ellipse_at_center,rgba(148,163,184,0.16),transparent_68%)]',
    accentTextClass: 'text-stone-700 dark:text-zinc-300',
    progressClass: 'bg-gradient-to-r from-stone-500 to-stone-700 dark:from-zinc-400 dark:to-zinc-200',
    dotClass: 'bg-stone-500 dark:bg-zinc-400',
  },
};

export interface GridOnboardingRecommendation {
  recommended: GridOrientation;
  sourceLabel: string;
  reason: string;
  contextHint?: string;
}

interface InferGridOrientationInput {
  sourceView: LearnSpaceView;
  agentMessages: AgentMessage[];
  selectedCanvasNodeId: string | null;
  canvasNodes: CanvasNode[];
  spaceFiles: SpaceFileItem[];
  activeNoteTitle?: string | null;
  wanderingCardTitle?: string | null;
  lastOrientation?: GridOrientation;
}

const SOURCE_LABELS: Record<LearnSpaceView, string> = {
  agent: '来自 Global Agent',
  wandering: '来自 Wandering 桌面',
  canvas: '来自 Canvas 画布',
  notes: '来自 Notes 笔记',
  grid: 'Grid 空间',
};

const GOAL_RE = /虚拟式|练习|目标|复习|计划|推进|记忆|主动提取|变位|打卡|西语|b1|里程碑/i;
const EXPLORE_RE = /百年孤独|不变子空间|特征向量|跨界|类比|灵感|概念|论文|ream|探索|张力|好奇/i;
const REFLECT_RE = /复盘|反思|半年|演化|变化|回顾|对照|过去|现在|迁移|月度|思考方式/i;
const FILES_RE = /文件|pdf|上传|归档|整理|草稿|资料|表格|音频|检索|目录/i;

function shortenAnchor(text: string, maxLen = 28): string {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (cleaned.length <= maxLen) return cleaned;
  return `${cleaned.slice(0, maxLen)}…`;
}

export function inferGridOrientation(
  input: InferGridOrientationInput
): GridOnboardingRecommendation {
  const {
    sourceView,
    agentMessages,
    selectedCanvasNodeId,
    canvasNodes,
    spaceFiles,
    activeNoteTitle,
    wanderingCardTitle,
    lastOrientation,
  } = input;

  const sourceLabel = SOURCE_LABELS[sourceView] || '为你准备本次视角';

  // 1. Check most recent user messages from Global Agent (highest semantic signal)
  const recentUserMsgs = agentMessages
    .filter((m) => m.role === 'user' && m.text.trim().length > 0)
    .slice(-3)
    .reverse();

  for (const msg of recentUserMsgs) {
    const t = msg.text;
    const anchor = shortenAnchor(t, 24);
    if (REFLECT_RE.test(t)) {
      return {
        recommended: 'reflect',
        sourceLabel,
        reason: '你刚才聊到近期变化与认知复盘，先从「反思驱动」看清这条演化脉络。',
        contextHint: anchor,
      };
    }
    if (FILES_RE.test(t)) {
      return {
        recommended: 'files',
        sourceLabel,
        reason: '你刚才在查阅或整理空间资料，直接展开「全部文件」方便集中定位。',
        contextHint: anchor,
      };
    }
    if (GOAL_RE.test(t)) {
      return {
        recommended: 'goal',
        sourceLabel,
        reason: '你刚才聚焦在具体练习与学习推进上，先进入「目标驱动」锁定下一步。',
        contextHint: anchor,
      };
    }
    if (EXPLORE_RE.test(t)) {
      return {
        recommended: 'explore',
        sourceLabel,
        reason: '你刚才沿着跨领域概念展开追问，从「探索驱动」继续串联这些灵感。',
        contextHint: anchor,
      };
    }
  }

  // 2. Check user-uploaded files presence when coming from agent/files context
  const userUploaded = spaceFiles.find((f) => f.isUserUploaded);
  if (userUploaded && sourceView === 'agent') {
    return {
      recommended: 'files',
      sourceLabel,
      reason: '检测到你最近向空间加入了新文件，先展开「全部文件」方便随时调用。',
      contextHint: shortenAnchor(userUploaded.name, 26),
    };
  }

  // 3. Check originating spatial view context
  if (sourceView === 'canvas') {
    const node = selectedCanvasNodeId
      ? canvasNodes.find((n) => n.id === selectedCanvasNodeId)
      : null;
    return {
      recommended: 'reflect',
      sourceLabel,
      reason: node
        ? `你刚在 Canvas 停留于「${shortenAnchor(node.title, 18)}」，顺着「反思驱动」继续对照长期变化。`
        : '你刚离开 Canvas 认知轨迹，切换至「反思驱动」便于回顾近半年的思考迁移。',
      contextHint: node ? shortenAnchor(node.title, 26) : undefined,
    };
  }

  if (sourceView === 'wandering') {
    return {
      recommended: 'explore',
      sourceLabel,
      reason: wanderingCardTitle
        ? `你刚才正在漫游「${shortenAnchor(wanderingCardTitle, 18)}」，用「探索驱动」把散落的线索收拢成视野。`
        : '你刚从自由漫游桌面切过来，先进入「探索驱动」承接那些未收束的问题。',
      contextHint: wanderingCardTitle ? shortenAnchor(wanderingCardTitle, 26) : undefined,
    };
  }

  if (sourceView === 'notes') {
    return {
      recommended: 'goal',
      sourceLabel,
      reason: activeNoteTitle
        ? `你刚才在编辑「${shortenAnchor(activeNoteTitle, 18)}」，进入「目标驱动」把笔记推进为可执行行动。`
        : '你刚从笔记写作切回概览，先进入「目标驱动」确认当前最值得推进的重点。',
      contextHint: activeNoteTitle ? shortenAnchor(activeNoteTitle, 26) : undefined,
    };
  }

  // 4. Calm, honest default when no recent thread or view signal exists yet
  const fallback: GridOrientation = lastOrientation === 'goal' ? 'explore' : 'goal';
  if (fallback === 'explore') {
    return {
      recommended: 'explore',
      sourceLabel: '默认起点',
      reason: '暂时还没有近期对话线索，先从「探索驱动」浏览当前的跨界主题与开放问题。',
    };
  }

  return {
    recommended: 'goal',
    sourceLabel: '默认起点',
    reason: '暂时还没有近期对话线索，先从「目标驱动」查看本周的学习重点与节奏建议。',
  };
}
