import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  ArrowUp,
  AtSign,
  BookOpen,
  Check,
  ChevronDown,
  ChevronRight,
  Compass,
  FileText,
  FolderOpen,
  GitBranch,
  Layers,
  Languages,
  MessageSquarePlus,
  Mic,
  Plus,
  Quote,
  RotateCcw,
  Scale,
  Search,
  Sparkles,
  Waypoints,
  X,
} from 'lucide-react';
import {
  RYM_PERSONAS,
  VIEW_SOURCE_LABELS,
  type AgentContextRef,
  type AgentCrystallizeSuggestion,
  type AgentMessage,
  type AgentPersonaMode,
  type ContextSourceView,
} from '../../data/globalAgent';
import type { SpaceFileItem } from '../../data/spaceFiles';
import type { CanvasNode } from '../../data/canvasGraph';
import type { NoteDocument } from '../../data/notesVault';
import { EditorialAgentStream } from './EditorialAgentStream';
import { GlobalAgentComposer } from './GlobalAgentComposer';
import { LemmaPlushCharmBurst } from './LemmaPlushCharmBurst';

type ShelfTab = 'recent' | 'files' | 'crystallized';

interface GlobalAgentPageProps {
  messages: AgentMessage[];
  inputText: string;
  onChangeInput: (next: string) => void;
  onSend: (overridePrompt?: string) => void;
  onRetryLast?: () => void;
  loading: boolean;
  error: string | null;
  personaMode: AgentPersonaMode;
  onChangePersonaMode: (mode: AgentPersonaMode) => void;
  autoContext: AgentContextRef | null;
  autoContextIncluded: boolean;
  onToggleAutoContext: () => void;
  pinnedContexts: AgentContextRef[];
  onTogglePinContext: (ctx: AgentContextRef) => void;
  availableContexts: AgentContextRef[];
  quotedExcerpt: string | null;
  onClearQuotedExcerpt: () => void;
  onLoadRecent: () => void;
  onResetThread: () => void;
  onCrystallizeToWandering: (
    messageId: string,
    suggestion: AgentCrystallizeSuggestion
  ) => void;
  onCrystallizeToCanvas: (
    messageId: string,
    suggestion: AgentCrystallizeSuggestion
  ) => void;
  onJumpToSource: (
    sourceView: ContextSourceView,
    refId: string,
    snippet?: string
  ) => void;
  spaceFiles: SpaceFileItem[];
  canvasNodes: CanvasNode[];
  notes: NoteDocument[];
  onBrowseGrid: () => void;
  onBrowseCanvas: () => void;
  onOpenNote: (noteId: string) => void;
  onOpenCanvasNode: (nodeId: string) => void;
}

const STARTER_PILLS: {
  id: string;
  label: string;
  prompt: string;
  icon: React.FC<{ className?: string }>;
  iconClass: string;
}[] = [
  {
    id: 'spanish',
    label: '西语 B1 虚拟式精练',
    prompt: '模拟一段马德里咖啡馆点单与讨论周末计划的西语 B1 对话，自然融入虚拟式现在时并给出温和纠错。',
    icon: Languages,
    iconClass: 'text-[#62D2A2]',
  },
  {
    id: 'eigen',
    label: '特征向量几何直觉',
    prompt: '用不用公式的几何直觉解释特征向量与不变子空间，并和我正在读的《百年孤独》时间回环建立类比。',
    icon: Compass,
    iconClass: 'text-[#6EA8FE]',
  },
  {
    id: 'cross-paper',
    label: '跨论文概念图谱',
    prompt: '对比空间里的 Ream 论文与 Learn Space 方案草稿，帮我提炼三条值得写进 Canvas 的核心张力。',
    icon: GitBranch,
    iconClass: 'text-[#A78BFA]',
  },
  {
    id: 'notes-tidy',
    label: '整理近期碎片笔记',
    prompt: '从我最近的桌面卡片和笔记库中挑选 3 条碎片，串联成一个值得本周继续深挖的问题。',
    icon: Layers,
    iconClass: 'text-[#E89373]',
  },
  {
    id: 'debate',
    label: '模拟深度辩论',
    prompt: '围绕「AI 陪伴学习会不会削弱主动提取与深度记忆」充当我的辩论对手，先抛出一个尖锐反例。',
    icon: Scale,
    iconClass: 'text-[#F5C76B]',
  },
  {
    id: 'review',
    label: '回顾半年认知迁移',
    prompt: '结合我的 Canvas 轨迹与近期对话，帮我复盘过去 30 天里思考重心最显著的一次跃迁。',
    icon: BookOpen,
    iconClass: 'text-[#7DD3FC]',
  },
];

const RANDOM_PROMPTS = [
  '把《百年孤独》里的宿命时间环和线性代数里的不变子空间做一次跨界对照。',
  '给我出一道西语 B1 虚拟式的生活微情境题，先别给答案，等我写完再点评。',
  '结合 Ream 论文的 Mutual Awareness，给当前 Learn Space 的协同体验挑一个最致命的盲区。',
  '用苏格拉底式反问，帮我检验自己是否真的理解「主动提取悖论」。',
  '帮我把最近分散在 Wandering 和 Notes 里的想法压缩成一个一句话研究命题。',
];

const SOURCE_TABS: { id: 'all' | ContextSourceView; label: string }[] = [
  { id: 'all', label: '全部空间' },
  { id: 'wandering', label: 'Wandering' },
  { id: 'grid', label: 'Grid 文件' },
  { id: 'canvas', label: 'Canvas' },
];

const HeroLemmaLogo: React.FC<{ className?: string }> = ({
  className = 'w-11 h-11',
}) => (
  <span
    className={`relative inline-flex items-center justify-center shrink-0 ${className}`}
  >
    {/* Light mode: terracotta mark with real alpha knockout */}
    <svg
      viewBox="0 0 200 200"
      className="w-full h-full dark:hidden"
      role="img"
      aria-label="Lemma AI"
    >
      <defs>
        <filter id="lemma-logo-knockout-light" colorInterpolationFilters="sRGB">
          <feColorMatrix
            type="matrix"
            values="
              0 0 0 0 0.85
              0 0 0 0 0.45
              0 0 0 0 0.33
              -0.36 -0.36 -0.36 0 1.08"
          />
        </filter>
      </defs>
      <image
        href="/assets/aistudio/lemma_logo_848be642.png"
        width="200"
        height="200"
        filter="url(#lemma-logo-knockout-light)"
      />
    </svg>
    {/* Dark mode: luminous warm coral-pearl mark with real alpha knockout */}
    <svg
      viewBox="0 0 200 200"
      className="hidden w-full h-full dark:block"
      role="img"
      aria-label="Lemma AI"
    >
      <defs>
        <filter id="lemma-logo-knockout-dark" colorInterpolationFilters="sRGB">
          <feColorMatrix
            type="matrix"
            values="
              0 0 0 0 0.94
              0 0 0 0 0.62
              0 0 0 0 0.50
              -0.36 -0.36 -0.36 0 1.08"
          />
        </filter>
      </defs>
      <image
        href="/assets/aistudio/lemma_logo_848be642.png"
        width="200"
        height="200"
        filter="url(#lemma-logo-knockout-dark)"
      />
    </svg>
  </span>
);

function getSourceIcon(view: ContextSourceView) {
  if (view === 'canvas') return Waypoints;
  if (view === 'grid') return FolderOpen;
  if (view === 'notes') return FileText;
  return Compass;
}

const SHELF_CARD_STYLES = [
  'from-[#1F3A32] via-[#182924] to-[#121917]',
  'from-[#26233A] via-[#1D1B2B] to-[#14131D]',
  'from-[#352620] via-[#261D19] to-[#171312]',
  'from-[#1E2E3A] via-[#17222B] to-[#12171B]',
];

export const GlobalAgentPage: React.FC<GlobalAgentPageProps> = ({
  messages,
  inputText,
  onChangeInput,
  onSend,
  onRetryLast,
  loading,
  error,
  personaMode,
  onChangePersonaMode,
  autoContext,
  autoContextIncluded,
  onToggleAutoContext,
  pinnedContexts,
  onTogglePinContext,
  availableContexts,
  quotedExcerpt,
  onClearQuotedExcerpt,
  onLoadRecent,
  onResetThread,
  onCrystallizeToWandering,
  onCrystallizeToCanvas,
  onJumpToSource,
  spaceFiles,
  canvasNodes,
  notes,
  onBrowseGrid,
  onBrowseCanvas,
  onOpenNote,
  onOpenCanvasNode,
}) => {
  const [shelfTab, setShelfTab] = useState<ShelfTab>('recent');
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerTab, setPickerTab] = useState<'all' | ContextSourceView>('all');
  const [pickerSearch, setPickerSearch] = useState('');
  const [personaMenuOpen, setPersonaMenuOpen] = useState(false);
  const [voiceActive, setVoiceActive] = useState(false);

  // Interactive plush charm burst Easter egg triggered by clicking Lemma logo
  const [burstVisible, setBurstVisible] = useState(false);
  const [burstTick, setBurstTick] = useState(0);
  const [logoSpinKey, setLogoSpinKey] = useState(0);

  const pillsScrollRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const randomCursorRef = useRef(0);
  const isHeroMode = messages.length === 0;

  useEffect(() => {
    const onVoiceState = (e: Event) => {
      const detail = (e as CustomEvent<{ active?: boolean }>).detail;
      setVoiceActive(Boolean(detail?.active));
    };
    window.addEventListener('learnspace:voice-state', onVoiceState);
    return () => window.removeEventListener('learnspace:voice-state', onVoiceState);
  }, []);

  // Dismiss plush charms gently on Escape
  useEffect(() => {
    if (!burstVisible) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setBurstVisible(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [burstVisible]);

  const handleLogoClick = () => {
    setLogoSpinKey((k) => k + 1);
    setBurstTick((t) => t + 1);
    setBurstVisible(true);
  };

  const handleRandomPrompt = () => {
    const idx = randomCursorRef.current % RANDOM_PROMPTS.length;
    randomCursorRef.current += 1;
    onChangeInput(RANDOM_PROMPTS[idx]);
    textareaRef.current?.focus();
  };

  const handleScrollPillsRight = () => {
    pillsScrollRef.current?.scrollBy({ left: 260, behavior: 'smooth' });
  };

  const pinnedIdSet = useMemo(
    () => new Set(pinnedContexts.map((c) => c.id)),
    [pinnedContexts]
  );

  const filteredContexts = useMemo(() => {
    const q = pickerSearch.trim().toLowerCase();
    return availableContexts.filter((item) => {
      if (pickerTab !== 'all') {
        if (pickerTab === 'wandering') {
          if (item.sourceView !== 'wandering' && item.sourceView !== 'pdf') {
            return false;
          }
        } else if (item.sourceView !== pickerTab) {
          return false;
        }
      }
      if (!q) return true;
      return `${item.title} ${item.subtitle}`.toLowerCase().includes(q);
    });
  }, [availableContexts, pickerTab, pickerSearch]);

  const currentPersonaLabel =
    RYM_PERSONAS.find((p) => p.id === personaMode)?.label || 'Rym';

  const recentCards = useMemo(() => {
    return [
      {
        id: 'recent-macondo',
        title: '百年孤独 × 不变子空间',
        subtitle: '昨天 21:40 · 跨领域对话',
        tag: '最近对话',
        action: () => onLoadRecent(),
        accent: 'from-[#1F3A32] via-[#172823] to-[#111715]',
        previewLine: '时间回环与特征方向的共鸣…',
      },
      {
        id: 'starter-ream',
        title: 'Ream 论文批判性审视',
        subtitle: 'Mutual Awareness · 4 个视角',
        tag: '推荐续谈',
        action: () => onSend('围绕 Ream 论文里的 Mutual Awareness 给出批判视角与替代设计。'),
        accent: 'from-[#28243E] via-[#1D1B2D] to-[#13121C]',
        previewLine: '共同在场感如何避免干扰独处？',
      },
      {
        id: 'starter-spanish',
        title: '西语 B1 虚拟式对话坊',
        subtitle: '马德里咖啡馆 · 情景练习',
        tag: '口语练习',
        action: () => onSend('模拟一段马德里咖啡馆的虚拟式点单情景，由你先开口。'),
        accent: 'from-[#3A2820] via-[#271C17] to-[#171210]',
        previewLine: 'No creo que hoy llueva en Madrid…',
      },
      {
        id: 'starter-canvas',
        title: '孤立节点跨界连线',
        subtitle: `${canvasNodes.length} 个 Canvas 节点`,
        tag: '图谱洞察',
        action: () => onSend('帮我检查当前画布上还有哪些孤立节点可以建立跨界连线。'),
        accent: 'from-[#1E2E3B] via-[#16212A] to-[#11161B]',
        previewLine: '发现尚未连接的结构桥…',
      },
    ];
  }, [onLoadRecent, onSend, canvasNodes.length]);

  return (
    <div className="relative h-full w-full flex flex-col overflow-hidden bg-[#F5F2EC] dark:bg-[#141416] text-stone-900 dark:text-[#F3F2EE]">
      {/* Subtle Ambient Halo Behind Centered Logo */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute left-1/2 -translate-x-1/2 transition-all duration-700 ${
          isHeroMode ? 'top-[8%] w-[640px] h-[340px]' : '-top-24 w-[520px] h-[220px]'
        } rounded-full bg-[radial-gradient(ellipse_at_center,rgba(226,133,100,0.16),transparent_68%)] dark:bg-[radial-gradient(ellipse_at_center,rgba(232,147,115,0.13),transparent_66%)] blur-2xl`}
      />

      {/* Active Conversation Top Bar */}
      <AnimatePresence>
        {!isHeroMode && (
          <motion.header
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="relative z-20 shrink-0 h-14 px-5 sm:px-8 flex items-center justify-between border-b border-stone-900/8 dark:border-white/[0.06] bg-[#F5F2EC]/80 dark:bg-[#141416]/80 backdrop-blur-xl"
          >
            <button
              type="button"
              onClick={onResetThread}
              className="inline-flex items-center gap-2.5 text-[14px] font-medium text-stone-900 dark:text-[#F3F2EE] hover:opacity-85 transition-opacity cursor-pointer"
              title="返回 Global Agent 主页"
            >
              <HeroLemmaLogo className="w-5 h-5" />
              <span>Lemma</span>
              <span className="text-stone-400 dark:text-white/30 text-[12px]">/</span>
              <span className="text-[13px] text-stone-500 dark:text-white/60">
                Global Agent
              </span>
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onResetThread}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[12px] font-medium border border-stone-900/10 dark:border-white/[0.1] bg-white/70 dark:bg-white/[0.05] hover:bg-white dark:hover:bg-white/[0.09] text-stone-700 dark:text-white/80 transition-colors cursor-pointer"
              >
                <MessageSquarePlus className="w-3.5 h-3.5" />
                <span>新对话</span>
              </button>
            </div>
          </motion.header>
        )}
      </AnimatePresence>

      {/* Main Content Switch: Standalone Hero Hub vs Live Conversation */}
      <AnimatePresence mode="wait">
        {isHeroMode ? (
          <motion.div
            key="agent-hero-hub"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 flex-1 flex flex-col items-center overflow-y-auto no-scrollbar pt-[8vh] sm:pt-[9vh] px-4 sm:px-6"
          >
            {/* Centered Interactive Lemma Logo + Headline */}
            <div className="relative z-20 flex flex-col items-center text-center mb-7">
              <div className="relative flex items-center justify-center mb-4">
                <LemmaPlushCharmBurst
                  burstTick={burstTick}
                  visible={burstVisible}
                />

                <motion.button
                  key={logoSpinKey}
                  type="button"
                  onClick={handleLogoClick}
                  aria-label="点击 Lemma 标志触发彩蛋"
                  initial={
                    logoSpinKey > 0
                      ? { scale: 0.78, rotate: -14 }
                      : false
                  }
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ type: 'spring', stiffness: 360, damping: 14 }}
                  whileHover={{ scale: 1.09, rotate: -4 }}
                  whileTap={{ scale: 0.88, rotate: 8 }}
                  className="relative z-30 w-14 h-14 rounded-2xl flex items-center justify-center cursor-pointer focus:outline-none group"
                >
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none absolute -inset-2 rounded-3xl transition-opacity duration-300 bg-[radial-gradient(circle,rgba(232,147,115,0.28)_0%,transparent_70%)] ${
                      burstVisible ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                    }`}
                  />
                  <HeroLemmaLogo className="w-11 h-11" />
                </motion.button>
              </div>

              <h1 className="text-[28px] sm:text-[36px] font-medium tracking-[-0.025em] leading-[1.18] text-stone-900 dark:text-[#F6F5F1]">
                与 Lemma 一起探索你的想法
              </h1>
            </div>

            {/* Large Centered Optical Composer Box */}
            <div className="relative z-30 w-full max-w-[740px]">
              {/* Cross-View @ Reference Popover */}
              <AnimatePresence>
                {pickerOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 8, scale: 0.98 }}
                    transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                    className="absolute top-[calc(100%+10px)] left-0 w-full sm:w-[440px] rounded-2xl bg-white dark:bg-[#1E1F23] backdrop-blur-xl border border-stone-900/12 dark:border-white/[0.12] shadow-2xl dark:shadow-[0_24px_60px_-14px_rgba(0,0,0,0.85)] p-3 z-50"
                  >
                    <div className="flex items-center justify-between pb-2 border-b border-stone-900/8 dark:border-white/[0.08]">
                      <div className="flex items-center gap-1.5 text-[11.5px] font-semibold text-stone-800 dark:text-[#F3F2EE]">
                        <AtSign className="w-3.5 h-3.5 text-[#D97757] dark:text-[#E89373]" />
                        <span>引用 Learn Space 上下文</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setPickerOpen(false)}
                        className="p-1 rounded-lg text-stone-400 hover:text-stone-900 dark:hover:text-white cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <div className="flex items-center gap-1 bg-stone-900/5 dark:bg-white/[0.06] p-0.5 rounded-lg">
                        {SOURCE_TABS.map((t) => (
                          <button
                            key={t.id}
                            type="button"
                            onClick={() => setPickerTab(t.id)}
                            className={`px-2 py-1 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                              pickerTab === t.id
                                ? 'bg-white dark:bg-[#2B2D33] text-stone-900 dark:text-[#F3F2EE] shadow-sm'
                                : 'text-stone-500 dark:text-zinc-400 hover:text-stone-900 dark:hover:text-white'
                            }`}
                          >
                            {t.label}
                          </button>
                        ))}
                      </div>
                      <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-stone-900/5 dark:bg-white/[0.06] flex-1 min-w-[120px]">
                        <Search className="w-3 h-3 text-stone-400 shrink-0" />
                        <input
                          type="text"
                          value={pickerSearch}
                          onChange={(e) => setPickerSearch(e.target.value)}
                          placeholder="搜索标题…"
                          className="w-full bg-transparent text-[11px] text-stone-800 dark:text-[#F3F2EE] placeholder:text-stone-400 focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="mt-2 max-h-52 overflow-y-auto no-scrollbar divide-y divide-stone-900/6 dark:divide-white/[0.06]">
                      {filteredContexts.length === 0 ? (
                        <div className="py-5 text-center text-xs text-stone-400">
                          没有找到匹配的卡片、文件或节点
                        </div>
                      ) : (
                        filteredContexts.slice(0, 18).map((ctx) => {
                          const isPinned = pinnedIdSet.has(ctx.id);
                          const SourceIcon = getSourceIcon(ctx.sourceView);
                          return (
                            <button
                              key={ctx.id}
                              type="button"
                              onClick={() => onTogglePinContext(ctx)}
                              className={`w-full text-left px-2.5 py-2 flex items-center justify-between gap-2.5 hover:bg-stone-900/4 dark:hover:bg-white/[0.06] transition-colors rounded-lg cursor-pointer ${
                                isPinned ? 'bg-[#D97757]/10' : ''
                              }`}
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <SourceIcon className="w-3.5 h-3.5 text-stone-500 dark:text-zinc-400 shrink-0" />
                                <div className="min-w-0">
                                  <div className="text-xs font-medium text-stone-900 dark:text-[#F3F2EE] truncate">
                                    {ctx.title}
                                  </div>
                                  <div className="text-[10.5px] text-stone-500 dark:text-zinc-400 truncate">
                                    {VIEW_SOURCE_LABELS[ctx.sourceView]} · {ctx.subtitle}
                                  </div>
                                </div>
                              </div>
                              <span
                                className={`w-4 h-4 rounded-md border flex items-center justify-center shrink-0 ${
                                  isPinned
                                    ? 'bg-stone-900 dark:bg-[#F3F2EE] border-stone-900 dark:border-[#F3F2EE] text-white dark:text-[#141416]'
                                    : 'border-stone-900/20 dark:border-white/20 text-transparent'
                                }`}
                              >
                                <Check className="w-3 h-3" />
                              </span>
                            </button>
                          );
                        })
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="rounded-[28px] border border-stone-900/10 dark:border-white/[0.09] bg-white/92 dark:bg-[#232427]/95 backdrop-blur-2xl shadow-[0_18px_48px_-22px_rgba(28,25,23,0.18)] dark:shadow-[0_24px_60px_-20px_rgba(0,0,0,0.68),inset_0_1px_0_rgba(255,255,255,0.06)] px-5 pt-4 pb-3.5 transition-colors focus-within:border-stone-900/20 dark:focus-within:border-white/[0.18]">
                {/* Attached Context Chips */}
                {(pinnedContexts.length > 0 || quotedExcerpt) && (
                  <div className="flex flex-wrap items-center gap-1.5 mb-2.5">
                    {pinnedContexts.map((ctx) => (
                      <span
                        key={ctx.id}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-stone-900/[0.06] dark:bg-white/[0.08] text-[11px] text-stone-800 dark:text-zinc-200"
                      >
                        <span className="truncate max-w-[170px]">@{ctx.title}</span>
                        <button
                          type="button"
                          onClick={() => onTogglePinContext(ctx)}
                          className="text-stone-400 hover:text-stone-900 dark:hover:text-white cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                    {quotedExcerpt && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#D97757]/12 text-[11px] text-[#8E3B20] dark:text-[#F5C5B4]">
                        <Quote className="w-3 h-3 shrink-0" />
                        <span className="truncate max-w-[200px]">{quotedExcerpt}</span>
                        <button
                          type="button"
                          onClick={onClearQuotedExcerpt}
                          className="cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    )}
                  </div>
                )}

                <textarea
                  ref={textareaRef}
                  rows={2}
                  value={inputText}
                  onChange={(e) => {
                    const val = e.target.value;
                    onChangeInput(val);
                    if (val.endsWith('@')) setPickerOpen(true);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      onSend();
                    }
                  }}
                  placeholder="今天想探索什么？"
                  className="w-full min-h-[60px] resize-none bg-transparent text-[15px] leading-relaxed text-stone-900 dark:text-[#F5F4F0] placeholder:text-stone-400 dark:placeholder:text-white/40 focus:outline-none"
                />

                {/* Composer Bottom Controls */}
                <div className="mt-2 flex items-center justify-between gap-3">
                  {/* Left + Attach Reference */}
                  <button
                    type="button"
                    onClick={() => {
                      setPersonaMenuOpen(false);
                      setPickerOpen((v) => !v);
                    }}
                    aria-label="引用空间上下文"
                    title="引用 Wandering、Grid 或 Canvas 上下文"
                    className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                      pickerOpen || pinnedContexts.length > 0
                        ? 'bg-stone-900 dark:bg-white text-white dark:text-[#141416]'
                        : 'bg-stone-900/[0.06] dark:bg-white/[0.08] hover:bg-stone-900/[0.11] dark:hover:bg-white/[0.14] text-stone-700 dark:text-white/80'
                    }`}
                  >
                    <Plus className="w-4 h-4 stroke-[2]" />
                  </button>

                  {/* Right Mode + Random + Mic + Send */}
                  <div className="flex items-center gap-2">
                    <div className="relative">
                      <button
                        type="button"
                        onClick={() => {
                          setPickerOpen(false);
                          setPersonaMenuOpen((v) => !v);
                        }}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-[12.5px] font-medium text-stone-600 dark:text-white/70 hover:text-stone-900 dark:hover:text-white hover:bg-stone-900/[0.05] dark:hover:bg-white/[0.06] transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <span>{currentPersonaLabel}</span>
                        <ChevronDown className="w-3.5 h-3.5 opacity-70" />
                      </button>

                      <AnimatePresence>
                        {personaMenuOpen && (
                          <motion.div
                            initial={{ opacity: 0, y: 6, scale: 0.97 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: 6, scale: 0.97 }}
                            transition={{ duration: 0.14 }}
                            className="absolute right-0 top-[calc(100%+8px)] z-50 w-52 rounded-2xl bg-white dark:bg-[#1E1F23] border border-stone-900/10 dark:border-white/[0.14] shadow-2xl dark:shadow-[0_24px_56px_-12px_rgba(0,0,0,0.88)] py-1.5 text-left"
                          >
                            {RYM_PERSONAS.map((m) => (
                              <button
                                key={m.id}
                                type="button"
                                onClick={() => {
                                  onChangePersonaMode(m.id);
                                  setPersonaMenuOpen(false);
                                }}
                                className={`w-full text-left px-3.5 py-2 hover:bg-stone-900/[0.05] dark:hover:bg-white/[0.06] cursor-pointer ${
                                  personaMode === m.id
                                    ? 'text-stone-950 dark:text-white font-medium'
                                    : 'text-stone-600 dark:text-white/65'
                                }`}
                              >
                                <div className="text-[12.5px]">{m.label}</div>
                                <div className="text-[10.5px] text-stone-400 dark:text-white/40 mt-0.5">
                                  {m.hint}
                                </div>
                              </button>
                            ))}
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>

                    <button
                      type="button"
                      onClick={handleRandomPrompt}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-[12.5px] font-medium text-stone-600 dark:text-white/70 hover:text-stone-900 dark:hover:text-white hover:bg-stone-900/[0.05] dark:hover:bg-white/[0.06] transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5 opacity-80" />
                      <span>随机</span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        window.dispatchEvent(new CustomEvent('learnspace:voice-toggle'))
                      }
                      aria-label={voiceActive ? '结束语音对话' : '开启语音对话'}
                      title={voiceActive ? '正在聆听 · 点击结束' : '开启语音对话'}
                      className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors shrink-0 cursor-pointer ${
                        voiceActive
                          ? 'bg-[#D97757] text-white shadow-sm'
                          : 'bg-stone-900/[0.06] dark:bg-white/[0.08] hover:bg-stone-900/[0.12] dark:hover:bg-white/[0.15] text-stone-700 dark:text-white/80'
                      }`}
                    >
                      <Mic className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      disabled={(!inputText.trim() && !quotedExcerpt) || loading}
                      onClick={() => onSend()}
                      aria-label="发送给 Lemma Global Agent"
                      className="w-9 h-9 rounded-full bg-stone-900 dark:bg-white hover:bg-stone-800 dark:hover:bg-stone-100 disabled:bg-stone-300 dark:disabled:bg-white/[0.1] dark:disabled:text-white/30 text-white dark:text-[#141416] flex items-center justify-center transition-colors shrink-0 cursor-pointer"
                    >
                      <ArrowUp className="w-4 h-4 stroke-[2]" />
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Horizontal Quick Starter Pills Strip */}
            <div className="relative z-10 w-full max-w-[740px] mt-5 flex items-center">
              <div
                ref={pillsScrollRef}
                className="flex items-center gap-2.5 overflow-x-auto no-scrollbar pr-10 py-1 w-full"
              >
                {STARTER_PILLS.map((pill) => {
                  const Icon = pill.icon;
                  return (
                    <button
                      key={pill.id}
                      type="button"
                      onClick={() => onSend(pill.prompt)}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-stone-900/10 dark:border-white/[0.08] bg-white/80 dark:bg-[#232427]/88 hover:bg-white dark:hover:bg-[#2B2D31] text-[12.5px] font-medium text-stone-800 dark:text-[#ECEBE6] whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                    >
                      <Icon className={`w-3.5 h-3.5 shrink-0 ${pill.iconClass}`} />
                      <span>{pill.label}</span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={handleScrollPillsRight}
                aria-label="查看更多快捷提示"
                className="absolute right-0 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full flex items-center justify-center bg-gradient-to-l from-[#F5F2EC] via-[#F5F2EC]/95 to-transparent dark:from-[#141416] dark:via-[#141416]/95 text-stone-500 dark:text-white/65 hover:text-stone-900 dark:hover:text-white cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            {/* Bottom Rounded Glass Shelf */}
            <section className="relative z-10 w-full max-w-[1060px] mt-auto pt-10 sm:pt-14">
              <div className="rounded-t-[28px] border border-b-0 border-stone-900/10 dark:border-white/[0.08] bg-white/70 dark:bg-[#1B1C1F]/88 backdrop-blur-xl px-5 sm:px-6 pt-5 pb-6 shadow-[0_-12px_40px_-24px_rgba(0,0,0,0.3)]">
                {/* Shelf Header: Tabs + Browse All */}
                <div className="flex items-center justify-between gap-3 mb-5">
                  <div className="inline-flex items-center gap-1 p-1 rounded-full bg-stone-900/[0.05] dark:bg-white/[0.05] border border-stone-900/[0.06] dark:border-white/[0.06]">
                    {(
                      [
                        { id: 'recent', label: '最近对话' },
                        { id: 'files', label: '空间资料' },
                        { id: 'crystallized', label: '已沉淀成果' },
                      ] as const
                    ).map((tab) => {
                      const active = shelfTab === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setShelfTab(tab.id)}
                          className={`relative px-3.5 py-1.5 rounded-full text-[12.5px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                            active
                              ? 'text-stone-950 dark:text-[#F6F5F1]'
                              : 'text-stone-500 dark:text-white/50 hover:text-stone-900 dark:hover:text-white/80'
                          }`}
                        >
                          {active && (
                            <motion.span
                              layoutId="agent-shelf-tab"
                              transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                              className="absolute inset-0 rounded-full bg-white dark:bg-[#2B2D31] shadow-sm border border-stone-900/[0.05] dark:border-white/[0.08]"
                            />
                          )}
                          <span className="relative z-10">{tab.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    onClick={shelfTab === 'crystallized' ? onBrowseCanvas : onBrowseGrid}
                    className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-stone-600 dark:text-white/75 hover:text-stone-950 dark:hover:text-white transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <span>查看全部</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* 4-Column Card Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                  {shelfTab === 'recent' &&
                    recentCards.map((card) => (
                      <button
                        key={card.id}
                        type="button"
                        onClick={card.action}
                        className="group text-left rounded-2xl overflow-hidden border border-stone-900/10 dark:border-white/[0.08] bg-stone-50 dark:bg-[#222327] hover:border-stone-900/20 dark:hover:border-white/[0.18] transition-all hover:-translate-y-0.5 cursor-pointer"
                      >
                        <div
                          className={`relative h-[116px] p-3.5 flex flex-col justify-between bg-gradient-to-br ${card.accent} text-white`}
                        >
                          <span className="inline-flex self-start px-2 py-0.5 rounded-md text-[10px] font-medium bg-white/12 text-white/85 backdrop-blur-sm">
                            {card.tag}
                          </span>
                          <p className="text-[11.5px] leading-snug text-white/72 line-clamp-2">
                            {card.previewLine}
                          </p>
                        </div>
                        <div className="px-3.5 py-2.5">
                          <div className="text-[12.5px] font-medium text-stone-900 dark:text-[#F3F2EE] truncate group-hover:text-[#D97757] dark:group-hover:text-[#F0A487] transition-colors">
                            {card.title}
                          </div>
                          <div className="text-[11px] text-stone-500 dark:text-white/45 truncate mt-0.5">
                            {card.subtitle}
                          </div>
                        </div>
                      </button>
                    ))}

                  {shelfTab === 'files' &&
                    spaceFiles.slice(0, 4).map((file, idx) => (
                      <button
                        key={file.id}
                        type="button"
                        onClick={() => {
                          onSend(`请围绕文件《${file.name}》帮我提炼核心结构与三个值得追问的细节。`);
                        }}
                        className="group text-left rounded-2xl overflow-hidden border border-stone-900/10 dark:border-white/[0.08] bg-stone-50 dark:bg-[#222327] hover:border-stone-900/20 dark:hover:border-white/[0.18] transition-all hover:-translate-y-0.5 cursor-pointer"
                      >
                        <div
                          className={`relative h-[116px] p-3.5 flex flex-col justify-between bg-gradient-to-br ${SHELF_CARD_STYLES[idx % SHELF_CARD_STYLES.length]} text-white`}
                        >
                          <span className="inline-flex self-start px-2 py-0.5 rounded-md text-[10px] font-medium uppercase bg-white/12 text-white/85">
                            {file.extension}
                          </span>
                          <p className="text-[11px] leading-snug text-white/72 line-clamp-2">
                            {file.summary}
                          </p>
                        </div>
                        <div className="px-3.5 py-2.5">
                          <div className="text-[12.5px] font-medium text-stone-900 dark:text-[#F3F2EE] truncate group-hover:text-[#D97757] dark:group-hover:text-[#F0A487] transition-colors">
                            {file.name}
                          </div>
                          <div className="text-[11px] text-stone-500 dark:text-white/45 truncate mt-0.5">
                            {file.folderLabel}
                          </div>
                        </div>
                      </button>
                    ))}

                  {shelfTab === 'crystallized' && (
                    <>
                      {canvasNodes.slice(0, 2).map((node, idx) => (
                        <button
                          key={node.id}
                          type="button"
                          onClick={() => onOpenCanvasNode(node.id)}
                          className="group text-left rounded-2xl overflow-hidden border border-stone-900/10 dark:border-white/[0.08] bg-stone-50 dark:bg-[#222327] hover:border-stone-900/20 dark:hover:border-white/[0.18] transition-all hover:-translate-y-0.5 cursor-pointer"
                        >
                          <div
                            className={`relative h-[116px] p-3.5 flex flex-col justify-between bg-gradient-to-br ${SHELF_CARD_STYLES[idx % SHELF_CARD_STYLES.length]} text-white`}
                          >
                            <span className="inline-flex self-start px-2 py-0.5 rounded-md text-[10px] font-medium bg-white/12 text-white/85">
                              Canvas 节点
                            </span>
                            <p className="text-[11px] leading-snug text-white/72 line-clamp-2">
                              {node.excerpt || node.summary}
                            </p>
                          </div>
                          <div className="px-3.5 py-2.5">
                            <div className="text-[12.5px] font-medium text-stone-900 dark:text-[#F3F2EE] truncate group-hover:text-[#D97757] dark:group-hover:text-[#F0A487] transition-colors">
                              {node.title}
                            </div>
                            <div className="text-[11px] text-stone-500 dark:text-white/45 truncate mt-0.5">
                              {node.domain} · {node.timeLabel}
                            </div>
                          </div>
                        </button>
                      ))}
                      {notes.slice(0, 2).map((note, idx) => (
                        <button
                          key={note.id}
                          type="button"
                          onClick={() => onOpenNote(note.id)}
                          className="group text-left rounded-2xl overflow-hidden border border-stone-900/10 dark:border-white/[0.08] bg-stone-50 dark:bg-[#222327] hover:border-stone-900/20 dark:hover:border-white/[0.18] transition-all hover:-translate-y-0.5 cursor-pointer"
                        >
                          <div
                            className={`relative h-[116px] p-3.5 flex flex-col justify-between bg-gradient-to-br ${SHELF_CARD_STYLES[(idx + 2) % SHELF_CARD_STYLES.length]} text-white`}
                          >
                            <span className="inline-flex self-start px-2 py-0.5 rounded-md text-[10px] font-medium bg-white/12 text-white/85">
                              Notes 笔记
                            </span>
                            <p className="text-[11px] leading-snug text-white/72 line-clamp-2">
                              {note.content.replace(/[#>*_`[\]]/g, '').trim().slice(0, 90)}
                            </p>
                          </div>
                          <div className="px-3.5 py-2.5">
                            <div className="text-[12.5px] font-medium text-stone-900 dark:text-[#F3F2EE] truncate group-hover:text-[#D97757] dark:group-hover:text-[#F0A487] transition-colors">
                              {note.title}
                            </div>
                            <div className="text-[11px] text-stone-500 dark:text-white/45 truncate mt-0.5">
                              {note.folder}
                            </div>
                          </div>
                        </button>
                      ))}
                    </>
                  )}
                </div>
              </div>
            </section>
          </motion.div>
        ) : (
          <motion.div
            key="agent-live-stream"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 flex-1 flex flex-col min-h-0"
          >
            <div className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-6 pt-4">
              <div className="max-w-[780px] mx-auto pb-4">
                <EditorialAgentStream
                  messages={messages}
                  starterPrompts={STARTER_PILLS.map((s) => s.prompt)}
                  recentTitle="百年孤独 × 不变子空间"
                  recentTimeAgo="昨天 21:40"
                  loading={loading}
                  error={error}
                  activeContextLabel={autoContext?.title}
                  onSendPrompt={(p) => onSend(p)}
                  onRetryLast={onRetryLast}
                  onLoadRecent={onLoadRecent}
                  onResetThread={onResetThread}
                  onCrystallizeToWandering={onCrystallizeToWandering}
                  onCrystallizeToCanvas={onCrystallizeToCanvas}
                  onJumpToSource={onJumpToSource}
                />
              </div>
            </div>

            <div className="shrink-0 bg-gradient-to-t from-[#F5F2EC] via-[#F5F2EC]/95 to-transparent dark:from-[#141416] dark:via-[#141416]/95 pt-3 pb-2">
              <div className="max-w-[780px] mx-auto">
                <GlobalAgentComposer
                  inputText={inputText}
                  onChangeInput={onChangeInput}
                  onSend={() => onSend()}
                  loading={loading}
                  personaMode={personaMode}
                  onChangePersonaMode={onChangePersonaMode}
                  autoContext={autoContext}
                  autoContextIncluded={autoContextIncluded}
                  onToggleAutoContext={onToggleAutoContext}
                  pinnedContexts={pinnedContexts}
                  onTogglePinContext={onTogglePinContext}
                  availableContexts={availableContexts}
                  quotedExcerpt={quotedExcerpt}
                  onClearQuotedExcerpt={onClearQuotedExcerpt}
                  placeholder="继续追问，或键入 @ 引用卡片、文件与节点…"
                  rightSlot={
                    <button
                      type="button"
                      onClick={onResetThread}
                      title="开启新对话"
                      className="w-10 self-stretch rounded-2xl border border-stone-900/10 dark:border-white/[0.1] bg-white/80 dark:bg-[#1B1C20] hover:bg-white dark:hover:bg-[#24262B] text-stone-500 dark:text-zinc-400 hover:text-stone-900 dark:hover:text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
                    >
                      <RotateCcw className="w-4 h-4" />
                    </button>
                  }
                />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
