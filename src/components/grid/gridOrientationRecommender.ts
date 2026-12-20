import type { LearnSpaceView } from '../onboarding/ViewSwitchCapsule';
import type { GridOrientation } from '../../data/gridContent';
import type { AgentMessage } from '../../data/globalAgent';
import type { CanvasNode } from '../../data/canvasGraph';
import type { SpaceFileItem } from '../../data/spaceFiles';

import metacognitionImg from '../../assets/images/bento_metacognition_matte_1797510070471.jpg';
import linearAlgebraImg from '../../assets/images/bento_linear_algebra_matte_1797510071500.jpg';
import apSeminarImg from '../../assets/images/bento_ap_seminar_matte_1797510070451.jpg';
import systemsThinkingImg from '../../assets/images/bento_systems_thinking_matte_1797510073784.jpg';

export interface GridOrientationMeta {
  id: GridOrientation;
  shortLabel: string;
  zhKeyword: string;
  label: string;
  summary: string;
  /** Mineral Bento surface tokens harmonized with Lemma AI onboarding */
  mineralBgDark: string;
  mineralGradientDark: string;
  mineralBgLight: string;
  mineralGradientLight: string;
  accentColor: string;
  brushStrokeDark: string;
  brushLineDark: string;
  brushStrokeLight: string;
  brushLineLight: string;
  /** Bundled matte 3D sculptural illustration */
  imageUrl: string;
  imageTransform: string;
  imageOrigin: string;
  maskGradient: string;
  progressClass: string;
}

export const GRID_ORIENTATION_META: Record<GridOrientation, GridOrientationMeta> = {
  goal: {
    id: 'goal',
    shortLabel: 'Goal',
    zhKeyword: '目标驱动',
    label: 'Goal 目标驱动',
    summary: '聚焦当下待推进的学习里程碑、认知负荷提示与主动提取练习。',
    mineralBgDark: '#221916',
    mineralGradientDark:
      'linear-gradient(135deg, #2A1F1A 0%, #201714 58%, #16100E 100%)',
    mineralBgLight: '#F4EDE3',
    mineralGradientLight:
      'linear-gradient(135deg, #FAF5EE 0%, #F2E8DC 58%, #E9DCCD 100%)',
    accentColor: '#E28E6B',
    brushStrokeDark: 'rgba(226, 142, 107, 0.34)',
    brushLineDark: 'rgba(242, 179, 142, 0.78)',
    brushStrokeLight: 'rgba(217, 119, 87, 0.24)',
    brushLineLight: 'rgba(184, 84, 53, 0.72)',
    imageUrl: metacognitionImg,
    imageTransform: 'scale(1.18)',
    imageOrigin: '48% 54%',
    maskGradient:
      'linear-gradient(to right, transparent 0%, transparent 44%, rgba(0,0,0,0.6) 52%, rgba(0,0,0,0.96) 60%, black 70%)',
    progressClass: 'bg-gradient-to-r from-[#D97757] via-[#E89373] to-[#F2B38E]',
  },
  explore: {
    id: 'explore',
    shortLabel: 'Explore',
    zhKeyword: '探索驱动',
    label: 'Explore 探索驱动',
    summary: '沿着跨学科线索、未解提问与偶然灵感展开自由漫游。',
    mineralBgDark: '#141A21',
    mineralGradientDark:
      'linear-gradient(135deg, #19222C 0%, #131921 58%, #0E1319 100%)',
    mineralBgLight: '#EAF0F6',
    mineralGradientLight:
      'linear-gradient(135deg, #F3F7FB 0%, #E7EEF5 58%, #DCE5EF 100%)',
    accentColor: '#E4A86E',
    brushStrokeDark: 'rgba(228, 168, 110, 0.32)',
    brushLineDark: 'rgba(245, 198, 134, 0.76)',
    brushStrokeLight: 'rgba(217, 139, 64, 0.22)',
    brushLineLight: 'rgba(176, 102, 34, 0.7)',
    imageUrl: linearAlgebraImg,
    imageTransform: 'scale(1.06)',
    imageOrigin: '60% 50%',
    maskGradient:
      'linear-gradient(to right, transparent 0%, transparent 38%, rgba(0,0,0,0.86) 52%, black 66%)',
    progressClass: 'bg-gradient-to-r from-[#D4914E] via-[#E4A86E] to-[#F5C686]',
  },
  reflect: {
    id: 'reflect',
    shortLabel: 'Reflect',
    zhKeyword: '反思驱动',
    label: 'Reflect 反思驱动',
    summary: '回望近半年的认知迁移、月度观察与过去 ⇄ 现在的理解对照。',
    mineralBgDark: '#121E18',
    mineralGradientDark:
      'linear-gradient(135deg, #16261E 0%, #111D17 58%, #0C1511 100%)',
    mineralBgLight: '#E8F0EB',
    mineralGradientLight:
      'linear-gradient(135deg, #F2F7F4 0%, #E5EFE8 58%, #D9E5DD 100%)',
    accentColor: '#8FB99C',
    brushStrokeDark: 'rgba(143, 185, 156, 0.32)',
    brushLineDark: 'rgba(179, 217, 190, 0.76)',
    brushStrokeLight: 'rgba(84, 145, 106, 0.22)',
    brushLineLight: 'rgba(46, 107, 69, 0.68)',
    imageUrl: apSeminarImg,
    imageTransform: 'scale(1.16)',
    imageOrigin: '46% 50%',
    maskGradient:
      'linear-gradient(to right, transparent 0%, transparent 38%, rgba(0,0,0,0.88) 52%, black 65%)',
    progressClass: 'bg-gradient-to-r from-[#5E9370] via-[#8FB99C] to-[#B8D8C2]',
  },
  files: {
    id: 'files',
    shortLabel: 'Files',
    zhKeyword: '全部文件',
    label: 'Files 全部文件',
    summary: '集中浏览、检索并整理空间内的 PDF 文献、笔记、音频与草稿资料。',
    mineralBgDark: '#1C1916',
    mineralGradientDark:
      'linear-gradient(135deg, #231F1B 0%, #1A1714 58%, #13110F 100%)',
    mineralBgLight: '#EEEBE6',
    mineralGradientLight:
      'linear-gradient(135deg, #F6F4F0 0%, #ECE8E2 58%, #E1DCD4 100%)',
    accentColor: '#B7B4AA',
    brushStrokeDark: 'rgba(183, 180, 170, 0.28)',
    brushLineDark: 'rgba(232, 229, 220, 0.68)',
    brushStrokeLight: 'rgba(120, 113, 108, 0.2)',
    brushLineLight: 'rgba(87, 83, 78, 0.64)',
    imageUrl: systemsThinkingImg,
    imageTransform: 'scale(1.2)',
    imageOrigin: '44% 52%',
    maskGradient:
      'linear-gradient(to right, transparent 0%, transparent 41%, rgba(0,0,0,0.88) 54%, black 66%)',
    progressClass: 'bg-gradient-to-r from-stone-500 via-stone-400 to-stone-300',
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

  // 2. Check user-uploaded files presence when coming from agent context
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
