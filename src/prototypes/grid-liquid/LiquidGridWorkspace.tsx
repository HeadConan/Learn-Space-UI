import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowUpRight,
  BookOpen,
  ChevronDown,
  ChevronRight,
  Compass,
  Disc3,
  Eye,
  FolderOpen,
  History,
  Moon,
  Pause,
  Play,
  RefreshCw,
  Sparkles,
  Sun,
  Target,
  X,
} from 'lucide-react';
import {
  GOAL_ATTENTION_AREAS,
  GOAL_MILESTONES,
  REFLECTION_MONTHLY_REPORTS,
  getExplorationCopy,
  getReflectionCopy,
  type GridOrientation,
} from '../../data/gridContent';
import {
  INITIAL_WEEKLY_TRAJECTORY,
  type TrajectoryConceptRecord,
} from '../../data/trajectoryLog';
import { INITIAL_SPACE_FILES, type SpaceFileItem } from '../../data/spaceFiles';
import { INITIAL_ONBOARDING_ITEMS } from '../../data/onboardingItems';
import { INITIAL_CANVAS_EDGES, INITIAL_CANVAS_NODES } from '../../data/canvasGraph';
import type { AgentTone, ThemeMode } from '../../components/onboarding/LeftRail';
import type { KnowledgeDeltaPayload } from '../../components/grid/WeeklyKnowledgeDeltaCard';
import { LiquidGlassSurface, LiquidRefractionBackdrop } from './LiquidGlassSurface';
import { LiquidFilesSection } from './LiquidFilesSection';

import madridCafeImg from '../../assets/images/grid_goal_madrid_cafe_1797512828660.jpg';
import subjunctivePrismImg from '../../assets/images/grid_goal_subjunctive_prism_1797512829032.jpg';
import crossDomainImg from '../../assets/images/grid_explore_cross_domain_1797512829409.jpg';
import inquiryOrbImg from '../../assets/images/grid_explore_inquiry_orb_1797512826719.jpg';
import latinAlbumImg from '../../assets/images/grid_latin_album_cover_1796017421947.jpg';
import macondoBookImg from '../../assets/images/grid_macondo_book_cover_1796017421743.jpg';
import nostalgiaChairsImg from '../../assets/images/grid_nostalgia_chairs_1796017422181.jpg';
import reflectionCoastImg from '../../assets/images/grid_reflection_coast_1796017422995.jpg';
import velvetThoughtsImg from '../../assets/images/grid_velvet_thoughts_1796017422742.jpg';

interface LiquidGridWorkspaceProps {
  onNavigate: (path: string) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
}

const ORIENTATIONS: {
  id: GridOrientation;
  label: string;
  logic: string;
  icon: React.FC<{ className?: string }>;
}[] = [
  { id: 'goal', label: 'Goal 目标驱动', logic: 'Goal → Action → Progress', icon: Target },
  { id: 'explore', label: 'Explore 探索驱动', logic: 'Interest → Questions → Discovery', icon: Compass },
  { id: 'reflect', label: 'Reflect 反思驱动', logic: 'Experience → Understanding → Insight', icon: Eye },
  { id: 'files', label: 'Files 全部文件', logic: 'Multi-Format Library → Preview', icon: FolderOpen },
];

interface InspectedContext {
  id: string;
  title: string;
  subtitle: string;
  meta: string;
  prompt: string;
  activities: string[];
}

function buildFallbackDelta(
  trajectory: TrajectoryConceptRecord[],
  tone: AgentTone,
  orientation: GridOrientation
): KnowledgeDeltaPayload {
  const sorted = [...trajectory]
    .sort((a, b) => b.wanderingCount + b.canvasCount - (a.wanderingCount + a.canvasCount))
    .slice(0, 3);

  const headline =
    orientation === 'explore'
      ? tone === 'poetic'
        ? '隐空间、特征向量与街角咖啡馆正在连成同一条思考脉络'
        : '本周跨界探索汇聚于 3 条核心认知主线'
      : orientation === 'reflect'
        ? '从「被动收集笔记」稳步转向「场景驱动的主动提取」'
        : '本周认知推进集中于语境表达与跨学科直觉联结';

  const synthesis =
    tone === 'poetic'
      ? '过去 7 天你在西语虚拟式场景训练与线性代数几何直觉之间往返了 53 次交互，碎片灵光正在凝结为可复用的思考结构。'
      : '过去 7 天累计完成 34 次 Wandering 对话与 19 次 Canvas 概念联结，主要推进围绕语言情境输出与几何抽象类比。';

  return {
    headline,
    synthesis,
    topConcepts: sorted.map((item) => ({
      name: item.concept,
      sourceTag:
        item.source === 'both'
          ? `Wandering ${item.wanderingCount} · Canvas ${item.canvasCount}`
          : `Wandering ${item.wanderingCount} 次`,
      deltaInsight: item.recentAction,
      targetWanderingId: item.targetWanderingId,
    })),
    nextSpark: '在今天的 17:30 咖啡馆语境前，先用 3 分钟闭卷造出 2 句表达怀疑的虚拟式从句。',
  };
}

export const LiquidGridWorkspace: React.FC<LiquidGridWorkspaceProps> = ({
  onNavigate,
  theme,
  onToggleTheme,
}) => {
  const [orientation, setOrientation] = useState<GridOrientation>('goal');
  const [agentTone, setAgentTone] = useState<AgentTone>('poetic');
  const [goalExpanded, setGoalExpanded] = useState(false);
  const [openAttentionId, setOpenAttentionId] = useState<string | null>('att-clt');
  const [albumPlaying, setAlbumPlaying] = useState(false);
  const [monthIndex, setMonthIndex] = useState(0);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [compareOpen, setCompareOpen] = useState(false);
  const [spaceFiles, setSpaceFiles] = useState<SpaceFileItem[]>(INITIAL_SPACE_FILES);
  const [inspectedContext, setInspectedContext] = useState<InspectedContext | null>(null);
  const [trajectoryOpen, setTrajectoryOpen] = useState(false);

  // Knowledge delta state (live API when available, trajectory synthesis fallback when offline)
  const [delta, setDelta] = useState<KnowledgeDeltaPayload>(() =>
    buildFallbackDelta(INITIAL_WEEKLY_TRAJECTORY, 'poetic', 'goal')
  );
  const [deltaLoading, setDeltaLoading] = useState(false);
  const [deltaLive, setDeltaLive] = useState(false);

  // Subtle ambient Web Audio synthesizer for the Latin album glass player
  const audioCtxRef = useRef<AudioContext | null>(null);
  const audioNodesRef = useRef<{ stop: () => void } | null>(null);

  const stopAmbientAudio = useCallback(() => {
    audioNodesRef.current?.stop();
    audioNodesRef.current = null;
  }, []);

  const toggleAlbumPlayback = useCallback(() => {
    setAlbumPlaying((prev) => {
      const next = !prev;
      if (next) {
        try {
          const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
          if (Ctx) {
            const ctx = audioCtxRef.current ?? new Ctx();
            audioCtxRef.current = ctx;
            if (ctx.state === 'suspended') {
              ctx.resume().catch(() => {});
            }
            const master = ctx.createGain();
            master.gain.setValueAtTime(0.001, ctx.currentTime);
            master.gain.exponentialRampToValueAtTime(0.035, ctx.currentTime + 0.6);
            master.connect(ctx.destination);

            // Warm Latin-jazz maj7 ambient pad (Fmaj7: 174.6, 220, 261.6, 329.6 Hz)
            const freqs = [174.61, 220.0, 261.63, 329.63];
            const oscs = freqs.map((hz, i) => {
              const osc = ctx.createOscillator();
              osc.type = i % 2 === 0 ? 'sine' : 'triangle';
              osc.frequency.value = hz;
              const gain = ctx.createGain();
              gain.gain.value = 0.25 / freqs.length;
              osc.connect(gain);
              gain.connect(master);
              osc.start();
              return osc;
            });

            audioNodesRef.current = {
              stop: () => {
                try {
                  master.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.12);
                  window.setTimeout(() => {
                    oscs.forEach((o) => {
                      try {
                        o.stop();
                      } catch {
                        // ignore
                      }
                    });
                    master.disconnect();
                  }, 260);
                } catch {
                  // ignore cleanup errors
                }
              },
            };
          }
        } catch {
          // AudioContext blocked or unsupported; keep visual playback state functional
        }
      } else {
        stopAmbientAudio();
      }
      return next;
    });
  }, [stopAmbientAudio]);

  useEffect(() => {
    return () => {
      stopAmbientAudio();
      if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
        audioCtxRef.current.close().catch(() => {});
      }
    };
  }, [stopAmbientAudio]);

  const refreshKnowledgeDelta = useCallback(async () => {
    setDeltaLoading(true);
    try {
      const res = await fetch('/api/knowledge-delta', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          trajectory: INITIAL_WEEKLY_TRAJECTORY,
          agentTone,
          orientation,
        }),
      });
      if (!res.ok) throw new Error('offline');
      const json = await res.json();
      if (json?.delta) {
        setDelta(json.delta as KnowledgeDeltaPayload);
        setDeltaLive(true);
        return;
      }
      throw new Error('empty');
    } catch {
      setDelta(buildFallbackDelta(INITIAL_WEEKLY_TRAJECTORY, agentTone, orientation));
      setDeltaLive(false);
    } finally {
      setDeltaLoading(false);
    }
  }, [agentTone, orientation]);

  useEffect(() => {
    if (!deltaLive) {
      setDelta(buildFallbackDelta(INITIAL_WEEKLY_TRAJECTORY, agentTone, orientation));
    }
  }, [agentTone, orientation, deltaLive]);

  const openContextInspector = useCallback((targetId?: string, fallbackTitle?: string) => {
    const matched = INITIAL_ONBOARDING_ITEMS.find((item) => item.id === targetId);
    if (matched) {
      setInspectedContext({
        id: matched.id,
        title: matched.title,
        subtitle: matched.subtitle,
        meta: matched.metaLine,
        prompt: matched.companionPrompt,
        activities: matched.activities,
      });
      return;
    }

    setInspectedContext({
      id: targetId || 'deliverable-preview',
      title: fallbackTitle || '夜间连续性交付切片',
      subtitle: '源自 Learn Space 夜间异步整理流水线，随时可带入 Wandering 继续演练。',
      meta: 'Continuity Deliverable · Ready',
      prompt: '已为你提炼好核心句式与情境触发词，可以直接进入对话或跟读演练。',
      activities: ['打开关联笔记正文', '带入 Wandering 情境对话', '返回原版 Learn Space 桌面'],
    });
  }, []);

  const totals = useMemo(() => {
    return INITIAL_WEEKLY_TRAJECTORY.reduce(
      (acc, cur) => ({
        wandering: acc.wandering + cur.wanderingCount,
        canvas: acc.canvas + cur.canvasCount,
      }),
      { wandering: 0, canvas: 0 }
    );
  }, []);

  const exploreCopy = getExplorationCopy(agentTone);
  const reflectCopy = getReflectionCopy(agentTone);
  const activeReport = REFLECTION_MONTHLY_REPORTS[monthIndex];

  return (
    <div className="grid-liquid-ambient relative h-screen w-screen overflow-y-auto text-stone-900 dark:text-[#F3F2EE]">
      <LiquidRefractionBackdrop />

      {/* 3-Zone Sticky Floating Glass Top Bar */}
      <header className="sticky top-0 z-30 px-4 md:px-8 pt-3">
        <div className="lg-floating-dock max-w-6xl mx-auto rounded-2xl px-5 py-3 flex items-center justify-between gap-8">
          {/* Zone 1: Single Text Wordmark */}
          <button
            type="button"
            onClick={() => setOrientation('goal')}
            className="font-display text-lg font-semibold tracking-tight text-stone-950 dark:text-[#F3F2EE] whitespace-nowrap shrink-0 text-left"
          >
            Lemma AI
          </button>

          {/* Zone 2: 4 Concise Single-Line Navigation Links */}
          <nav
            aria-label="Workspace suites"
            className="hidden md:flex items-center gap-6 text-xs font-medium text-stone-700 dark:text-zinc-300"
          >
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="hover:text-stone-950 dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Learn Space
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/calculus/index')}
              className="hover:text-stone-950 dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Calculus
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/whiteboard/index')}
              className="hover:text-stone-950 dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Whiteboard
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/toefl')}
              className="hover:text-stone-950 dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              TOEFL
            </button>
          </nav>

          {/* Zone 3: 1 Primary Action */}
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-stone-950 dark:bg-[#F3F2EE] hover:bg-stone-800 dark:hover:bg-white text-white dark:text-[#0B0B0E] text-xs font-medium transition-colors whitespace-nowrap shrink-0 shadow-xs"
          >
            <span>打开原版 Grid</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      {/* Main Content Scroll Viewport */}
      <main className="relative z-10 max-w-6xl mx-auto px-4 md:px-8 pt-6 pb-16">
        {/* Sticky Floating Liquid Glass Orientation Dock + Optical Environment Controls */}
        <div className="sticky top-[74px] z-20 mb-7 flex flex-wrap items-center justify-between gap-3">
          <div
            role="tablist"
            aria-label="Liquid Glass Grid 空间导向切换"
            className="lg-floating-dock inline-flex flex-wrap items-center gap-1 p-1.5 rounded-2xl"
          >
            {ORIENTATIONS.map((item) => {
              const Icon = item.icon;
              const isActive = orientation === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setOrientation(item.id)}
                  className={`relative px-3.5 py-2 rounded-xl text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'text-stone-950 dark:text-[#F3F2EE]'
                      : 'text-stone-600 dark:text-zinc-400 hover:text-stone-950 dark:hover:text-zinc-100'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="lg-grid-orientation-capsule"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-xl bg-white/88 dark:bg-white/[0.14] border border-white/95 dark:border-white/[0.22] shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_4px_12px_rgba(24,23,21,0.08)]"
                    />
                  )}
                  <Icon className="relative z-10 w-3.5 h-3.5 shrink-0" />
                  <span className="relative z-10">{item.label}</span>
                  {item.id === 'files' && (
                    <span className="relative z-10 font-mono-tabular text-[11px] text-stone-500 dark:text-zinc-400">
                      {spaceFiles.length}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Workspace Tone & Optical Theme Controls */}
          <div className="lg-floating-dock inline-flex items-center gap-1.5 p-1.5 rounded-2xl">
            <button
              type="button"
              onClick={() => setAgentTone((t) => (t === 'poetic' ? 'crisp' : 'poetic'))}
              className="px-3 py-1.5 rounded-xl text-xs font-medium text-stone-700 dark:text-zinc-200 hover:bg-white/60 dark:hover:bg-white/[0.1] transition-colors whitespace-nowrap shrink-0"
            >
              语气：{agentTone === 'poetic' ? '诗意漫游' : '克制聚焦'}
            </button>
            <span aria-hidden="true" className="h-4 w-px bg-stone-900/12 dark:bg-white/[0.14]" />
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? '切换浅色光学玻璃' : '切换深色光学玻璃'}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium text-stone-800 dark:text-zinc-100 hover:bg-white/60 dark:hover:bg-white/[0.1] transition-colors whitespace-nowrap shrink-0"
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="w-3.5 h-3.5 text-[#E89373]" />
                  <span>浅色光学</span>
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5 text-stone-700" />
                  <span>深色光学</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Orientation Stages */}
        <AnimatePresence mode="wait">
          {orientation === 'goal' && (
            <motion.div
              key="lg-goal"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-6"
            >
                  <div className="flex flex-wrap items-baseline justify-between gap-4">
                <div>
                  <h1 className="font-display text-3xl md:text-[38px] font-semibold tracking-tight text-stone-950 dark:text-[#F3F2EE] text-balance">
                    Good Morning,{' '}
                    <span className="italic font-normal text-[#B85435] dark:text-[#E89373]">
                      Ceaser
                    </span>
                  </h1>
                  <p className="mt-1.5 text-[13px] text-stone-600 dark:text-zinc-400">
                    未来视界 · Liquid Glass 空间分层 · 目标推进与夜间研究连续性
                  </p>
                </div>
                <span className="tabular-nums text-xs text-stone-600 dark:text-zinc-400">
                  光学玻璃自适应视图
                </span>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                {/* Dominant Liquid Glass Goal Hero */}
                <LiquidGlassSurface tint="amber" className="lg:col-span-7">
                  <div
                    onClick={() => setGoalExpanded((v) => !v)}
                    className="cursor-pointer px-7 py-6 border-b border-stone-900/8 dark:border-white/[0.08] hover:bg-white/25 dark:hover:bg-white/[0.03] transition-colors"
                  >
                    <div className="flex items-center justify-between gap-4 text-xs text-stone-600 dark:text-zinc-400">
                      <span className="text-[#B85435] dark:text-[#E89373] font-medium">
                        核心目标
                      </span>
                      <span className="tabular-nums">第 08 / 14 天</span>
                    </div>
                    <h2 className="mt-2 font-display text-2xl md:text-[28px] font-semibold tracking-tight text-stone-950 dark:text-[#F3F2EE] text-balance">
                      两周之内让西语达到 B1 水平？
                    </h2>
                  </div>

                  <div className="px-7 py-5 flex-1 flex flex-col justify-between gap-4">
                    <div>
                      <div className="flex items-center justify-between text-xs font-medium text-stone-700 dark:text-zinc-300">
                        <span>整体达成节奏</span>
                        <span className="tabular-nums text-sm font-semibold text-stone-950 dark:text-[#F3F2EE]">
                          64%
                        </span>
                      </div>
                      <div className="mt-2.5 h-[5px] w-full rounded-full bg-stone-900/10 dark:bg-white/[0.09] overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: '64%' }}
                          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
                          className="h-full rounded-full bg-gradient-to-r from-[#B85435] to-[#D97757] shadow-[0_0_12px_rgba(217,119,87,0.45)]"
                        />
                      </div>

                      {/* Hairline-Separated Continuity Deliverables */}
                      <div className="mt-5 pt-4 border-t border-stone-900/10 dark:border-white/[0.08]">
                        <div className="flex items-center justify-between gap-2 text-xs text-stone-600 dark:text-zinc-400">
                          <span className="tabular-nums">夜间整理产出 · 23:47 → 07:12</span>
                          <span className="text-emerald-800 dark:text-emerald-400 font-medium">
                            2 份已就绪
                          </span>
                        </div>
                        <div className="mt-2.5 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          <button
                            type="button"
                            onClick={() =>
                              openContextInspector('item-note-abstract', '点单三句.md · 夜间整理手记')
                            }
                            className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-white/50 dark:bg-white/[0.05] hover:bg-white/80 dark:hover:bg-white/[0.11] text-left transition-colors group"
                          >
                            <span className="text-xs font-medium text-stone-900 dark:text-zinc-100 truncate">
                              点单三句.md
                            </span>
                            <ArrowUpRight className="w-3.5 h-3.5 text-stone-500 group-hover:text-[#D97757] shrink-0" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openContextInspector('item-course-cafe')}
                            className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-white/50 dark:bg-white/[0.05] hover:bg-white/80 dark:hover:bg-white/[0.11] text-left transition-colors group"
                          >
                            <span className="text-xs font-medium text-stone-900 dark:text-zinc-100 truncate">
                              Café_drill.audio
                            </span>
                            <ArrowUpRight className="w-3.5 h-3.5 text-stone-500 group-hover:text-[#D97757] shrink-0" />
                          </button>
                        </div>
                      </div>
                    </div>

                    <AnimatePresence initial={false}>
                      {goalExpanded && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          className="overflow-hidden"
                        >
                          <div className="pt-3 border-t border-stone-900/10 dark:border-white/[0.09] space-y-2.5">
                            {GOAL_MILESTONES.map((m) => (
                              <div key={m.label} className="flex items-center justify-between gap-4 text-xs">
                                <span className="font-medium text-stone-800 dark:text-zinc-200">
                                  {m.label}
                                </span>
                                <span className="font-mono-tabular font-semibold text-stone-950 dark:text-[#F3F2EE]">
                                  {m.value}%
                                </span>
                              </div>
                            ))}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    <div className="flex items-center justify-between gap-3 pt-1">
                      <button
                        type="button"
                        onClick={() => setGoalExpanded((v) => !v)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-stone-700 dark:text-zinc-300 hover:text-stone-950 dark:hover:text-white whitespace-nowrap"
                      >
                        <span>{goalExpanded ? '收起能力拆解' : '查看能力拆解'}</span>
                        <ChevronDown
                          className={`w-3.5 h-3.5 transition-transform ${
                            goalExpanded ? 'rotate-180' : ''
                          }`}
                        />
                      </button>

                      <button
                        type="button"
                        onClick={() => openContextInspector('item-folder-spanish')}
                        className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-stone-950 dark:bg-[#F3F2EE] text-white dark:text-[#0B0B0E] text-xs font-medium hover:bg-stone-800 dark:hover:bg-white transition-colors whitespace-nowrap shrink-0"
                      >
                        <span>打开西语冲刺资料夹</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </LiquidGlassSurface>

                {/* Upper Right Café Live Scenario Tinted Glass Plate with Masked Photo */}
                <LiquidGlassSurface
                  tint="emerald"
                  interactive
                  onClick={() => openContextInspector('item-course-cafe')}
                  className="lg:col-span-5 p-7 justify-between group relative"
                >
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 overflow-hidden"
                    style={{
                      maskImage:
                        'linear-gradient(to right, transparent 0%, transparent 28%, rgba(0,0,0,0.72) 56%, black 88%)',
                      WebkitMaskImage:
                        'linear-gradient(to right, transparent 0%, transparent 28%, rgba(0,0,0,0.72) 56%, black 88%)',
                    }}
                  >
                    <img
                      src={madridCafeImg}
                      alt=""
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover opacity-55 dark:opacity-50 group-hover:scale-[1.03] transition-transform duration-300"
                    />
                  </div>
                  <div className="relative z-10 flex flex-col justify-between h-full max-w-[66%]">
                    <div className="text-xs font-medium text-emerald-950/80 dark:text-emerald-400">
                      实境会话 · Wandering
                    </div>

                    <div className="my-5">
                      <h3 className="font-display text-3xl font-semibold tracking-tight text-stone-950 dark:text-[#F3F2EE]">
                        Café español
                      </h3>
                      <p className="mt-1.5 tabular-nums text-sm font-medium text-emerald-900 dark:text-[#E89373]">
                        17:30 — 18:20
                      </p>
                      <p className="mt-2.5 text-xs text-stone-700 dark:text-zinc-300 leading-relaxed">
                        进入马德里街角咖啡馆情境，结合虚拟式礼貌请求与点单听力反应训练。
                      </p>
                    </div>

                    <div className="inline-flex items-center gap-1 text-xs font-medium text-stone-950 dark:text-[#F3F2EE]">
                      <span>进入情境</span>
                      <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                    </div>
                  </div>
                </LiquidGlassSurface>

                {/* Lower Left: Areas That Need Attention */}
                <LiquidGlassSurface className="lg:col-span-6 p-6 justify-between">
                  <div className="flex items-center justify-between gap-3 mb-3">
                    <h3 className="text-sm font-semibold tracking-tight text-stone-950 dark:text-[#F3F2EE]">
                      Areas That Need Attention
                    </h3>
                    <span className="text-xs text-stone-500 dark:text-zinc-400">
                      点击展开诊断
                    </span>
                  </div>

                  <div className="divide-y divide-stone-900/10 dark:divide-white/[0.08]">
                    {GOAL_ATTENTION_AREAS.map((area) => {
                      const isOpen = openAttentionId === area.id;
                      return (
                        <div key={area.id} className="py-2.5 first:pt-1 last:pb-0">
                          <button
                            type="button"
                            onClick={() => setOpenAttentionId(isOpen ? null : area.id)}
                            className="w-full flex items-center justify-between gap-3 text-left group"
                          >
                            <div>
                              <div className="text-sm font-semibold text-stone-900 dark:text-zinc-100 group-hover:text-stone-950 dark:group-hover:text-white">
                                {area.title}
                              </div>
                              <div className="text-xs text-stone-600 dark:text-zinc-400 mt-0.5">
                                {area.meta}
                              </div>
                            </div>
                            <ChevronRight
                              className={`w-4 h-4 text-stone-500 dark:text-zinc-400 transition-transform shrink-0 ${
                                isOpen ? 'rotate-90 text-stone-950 dark:text-[#E89373]' : ''
                              }`}
                            />
                          </button>

                          <AnimatePresence initial={false}>
                            {isOpen && (
                              <motion.div
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: 'auto' }}
                                exit={{ opacity: 0, height: 0 }}
                                className="overflow-hidden"
                              >
                                <div className="mt-2 pl-0.5 pr-2 pb-1 flex items-end justify-between gap-4">
                                  <p className="text-xs text-stone-700 dark:text-zinc-300 leading-relaxed">
                                    {area.diagnosis}
                                  </p>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      openContextInspector(area.targetWanderingId, area.title)
                                    }
                                    className="text-xs font-semibold text-[#B85435] dark:text-[#E89373] hover:underline whitespace-nowrap shrink-0"
                                  >
                                    去处理 →
                                  </button>
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      );
                    })}
                  </div>
                </LiquidGlassSurface>

                {/* Lower Right: Concrete Next Learning Slice with Masked Prism Sculpture */}
                <LiquidGlassSurface
                  tint="sky"
                  interactive
                  onClick={() => openContextInspector('item-practice-subjunctive')}
                  className="lg:col-span-6 p-7 justify-between group relative"
                >
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 overflow-hidden"
                    style={{
                      maskImage:
                        'linear-gradient(to right, transparent 0%, transparent 40%, rgba(0,0,0,0.78) 62%, black 85%)',
                      WebkitMaskImage:
                        'linear-gradient(to right, transparent 0%, transparent 40%, rgba(0,0,0,0.78) 62%, black 85%)',
                    }}
                  >
                    <img
                      src={subjunctivePrismImg}
                      alt=""
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover opacity-55 dark:opacity-65 group-hover:scale-[1.03] transition-transform duration-300"
                    />
                  </div>
                  <div className="relative z-10 flex flex-col justify-between h-full max-w-[62%]">
                    <div className="text-xs font-medium text-sky-950/80 dark:text-[#7DD3FC]">
                      下一切片 · 15 分钟专注
                    </div>

                    <div className="my-5">
                      <h3 className="text-xl md:text-2xl font-semibold leading-snug tracking-tight text-[#112443] dark:text-[#F3F2EE] text-balance">
                        学习虚拟式现在时、现在完成时和过去未完成时
                      </h3>
                      <p className="mt-2 text-xs text-stone-700 dark:text-zinc-300">
                        已准备好 4 组咖啡馆语境辨析
                      </p>
                    </div>

                    <div className="inline-flex items-center gap-1 text-xs font-semibold text-stone-950 dark:text-[#F3F2EE]">
                      <span>进入情境预览</span>
                      <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                    </div>
                  </div>
                </LiquidGlassSurface>
              </div>
            </motion.div>
          )}

          {orientation === 'explore' && (
            <motion.div
              key="lg-explore"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-6"
            >
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h1 className="font-display text-3xl md:text-4xl font-semibold tracking-tight text-stone-950 dark:text-[#F3F2EE]">
                    Ceaser,
                  </h1>
                  <p className="mt-1.5 text-lg md:text-xl font-medium text-stone-700 dark:text-zinc-300">
                    {exploreCopy.whisper}
                  </p>
                </div>
                <span className="text-xs text-stone-600 dark:text-zinc-400">
                  Open-ended · 语气跟随 Global Agent（
                  {agentTone === 'poetic' ? '诗意漫游' : '克制聚焦'}）
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-stretch">
                {/* Left Column */}
                <div className="md:col-span-4 flex flex-col gap-5">
                  <LiquidGlassSurface
                    tint="violet"
                    interactive
                    onClick={() => openContextInspector('item-dialogue-leap')}
                    className="p-6 justify-between min-h-[196px] group relative"
                  >
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 overflow-hidden"
                      style={{
                        maskImage:
                          'linear-gradient(to right, transparent 0%, transparent 45%, rgba(0,0,0,0.8) 66%, black 86%)',
                        WebkitMaskImage:
                          'linear-gradient(to right, transparent 0%, transparent 45%, rgba(0,0,0,0.8) 66%, black 86%)',
                      }}
                    >
                      <img
                        src={inquiryOrbImg}
                        alt=""
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover opacity-50 dark:opacity-65 group-hover:scale-[1.03] transition-transform duration-300"
                      />
                    </div>
                    <div className="relative z-10 flex flex-col justify-between h-full max-w-[66%]">
                      <div className="text-xs font-medium text-violet-950/75 dark:text-[#C4B5FD]">
                        开放追问
                      </div>
                      <p className="my-4 text-[14.5px] font-semibold leading-relaxed text-[#1E1938] dark:text-[#F3F2EE]">
                        {exploreCopy.leapQuestion}
                      </p>
                      <div className="inline-flex items-center gap-1 text-xs font-medium text-stone-800 dark:text-zinc-200">
                        <span>延续追问</span>
                        <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                      </div>
                    </div>
                  </LiquidGlassSurface>

                  <LiquidGlassSurface className="p-5 justify-between flex-1">
                    <div className="relative aspect-square rounded-[14px] overflow-hidden ring-1 ring-stone-900/8 dark:ring-white/[0.1]">
                      <img
                        src={latinAlbumImg}
                        alt="Latin indie album cover"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={toggleAlbumPlayback}
                        aria-label={albumPlaying ? '暂停专辑试听' : '试听专辑片段'}
                        className="absolute bottom-3 right-3 w-10 h-10 rounded-full bg-stone-950/80 text-white backdrop-blur-md border border-white/25 flex items-center justify-center hover:bg-stone-950 transition-colors shadow-lg"
                      >
                        {albumPlaying ? (
                          <Pause className="w-4 h-4" />
                        ) : (
                          <Play className="w-4 h-4 ml-0.5" />
                        )}
                      </button>
                    </div>
                    <div className="mt-4 flex items-center justify-between gap-3">
                      <div>
                        <div className="text-sm font-semibold text-stone-950 dark:text-[#F3F2EE]">
                          {exploreCopy.albumCaption}
                        </div>
                        <div className="text-xs text-stone-600 dark:text-zinc-400 mt-0.5">
                          {albumPlaying ? '正在播放 · 加勒比夏夜和弦' : '文化语境 · 听觉漫游'}
                        </div>
                      </div>
                      <Disc3
                        className={`w-4 h-4 text-stone-500 dark:text-zinc-400 shrink-0 ${
                          albumPlaying ? 'animate-spin text-[#D97757]' : ''
                        }`}
                      />
                    </div>
                  </LiquidGlassSurface>
                </div>

                {/* Middle Column */}
                <div className="md:col-span-5 flex flex-col gap-5">
                  <LiquidGlassSurface
                    interactive
                    onClick={() => openContextInspector('item-explore-macondo')}
                    className="min-h-[270px] overflow-hidden group !bg-[#1A1E16]/88 dark:!bg-[#111316]/85 text-stone-100"
                  >
                    <div className="flex flex-col sm:flex-row items-stretch h-full">
                      <div className="sm:w-1/2 relative min-h-[200px] overflow-hidden">
                        <img
                          src={macondoBookImg}
                          alt="Cien Años de Soledad"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      </div>
                      <div className="sm:w-1/2 p-5 flex flex-col justify-between bg-gradient-to-br from-[#1C2018]/92 to-[#141712]/88">
                        <div>
                          <div className="flex items-center gap-1.5 text-xs font-medium text-[#F2A98E]">
                            <BookOpen className="w-3.5 h-3.5" />
                            <span>百年孤独 · 双语文献</span>
                          </div>
                          <h3 className="mt-3 font-display text-2xl leading-snug font-semibold text-white">
                            {exploreCopy.bookCaption}
                          </h3>
                        </div>

                        <div className="mt-4 pt-3 border-t border-white/15 flex items-center justify-between text-xs text-stone-200">
                          <span>进入双语对照漫游</span>
                          <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                        </div>
                      </div>
                    </div>
                  </LiquidGlassSurface>

                  <LiquidGlassSurface
                    tint="emerald"
                    interactive
                    onClick={() => openContextInspector('item-folder-linalg')}
                    className="flex-1 p-6 justify-between group relative"
                  >
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 overflow-hidden"
                      style={{
                        maskImage:
                          'linear-gradient(to right, transparent 0%, transparent 45%, rgba(0,0,0,0.82) 66%, black 86%)',
                        WebkitMaskImage:
                          'linear-gradient(to right, transparent 0%, transparent 45%, rgba(0,0,0,0.82) 66%, black 86%)',
                      }}
                    >
                      <img
                        src={crossDomainImg}
                        alt=""
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover opacity-55 dark:opacity-68 group-hover:scale-[1.03] transition-transform duration-300"
                      />
                    </div>
                    <div className="relative z-10 flex flex-col justify-between h-full max-w-[62%]">
                      <div className="text-xs font-medium text-emerald-950/75 dark:text-emerald-400">
                        跨学科联结 · 数学与视觉
                      </div>
                      <div className="my-3">
                        <h3 className="text-lg font-semibold leading-snug text-stone-950 dark:text-[#F3F2EE]">
                          {exploreCopy.crossNoteTitle}
                        </h3>
                        <p className="mt-1.5 text-xs text-stone-700 dark:text-zinc-300 leading-relaxed">
                          {exploreCopy.crossNoteDesc}
                        </p>
                      </div>
                      <div className="inline-flex items-center gap-1 text-xs font-medium text-stone-950 dark:text-[#F3F2EE]">
                        <span>展开几何笔记</span>
                        <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                      </div>
                    </div>
                  </LiquidGlassSurface>
                </div>

                {/* Right Column */}
                <div className="md:col-span-3 flex flex-col gap-5">
                  <LiquidGlassSurface tint="amber" className="p-5 justify-between min-h-[164px]">
                    <div className="text-xs font-medium text-[#B85435] dark:text-[#E89373]">
                      浮现中的好奇
                    </div>
                    <p className="mt-3 text-sm font-medium leading-relaxed text-stone-950 dark:text-[#F3F2EE]">
                      为什么有些定理读懂了却写不出来？主动提取与被动识别之间的落差。
                    </p>
                    <button
                      type="button"
                      onClick={() => openContextInspector('item-spark-theorem')}
                      className="mt-3 text-left text-xs font-semibold text-stone-950 dark:text-[#F3F2EE] hover:underline"
                    >
                      去桌面推演 →
                    </button>
                  </LiquidGlassSurface>

                  <LiquidGlassSurface
                    interactive
                    onClick={() => openContextInspector('item-explore-macondo')}
                    className="p-5 flex-1 justify-between group"
                  >
                    <div className="aspect-square rounded-[14px] overflow-hidden ring-1 ring-stone-900/8 dark:ring-white/[0.1]">
                      <img
                        src={nostalgiaChairsImg}
                        alt="Two white garden chairs before banana leaves"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    </div>
                    <div className="mt-4">
                      <div className="text-sm font-semibold text-stone-950 dark:text-[#F3F2EE]">
                        {exploreCopy.nostalgiaCaption}
                      </div>
                      <div className="text-xs text-stone-600 dark:text-zinc-400 mt-0.5">
                        记忆场景 · 热带雨后双椅
                      </div>
                    </div>
                  </LiquidGlassSurface>
                </div>
              </div>
            </motion.div>
          )}

          {orientation === 'reflect' && (
            <motion.div
              key="lg-reflect"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-6"
            >
                <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h1 className="font-display text-3xl md:text-4xl font-semibold tracking-tight text-stone-950 dark:text-[#F3F2EE]">
                    Ceaser
                  </h1>
                  <p className="mt-1 font-display italic text-xl text-stone-700 dark:text-zinc-300">
                    {reflectCopy.motto}
                  </p>
                </div>
                <span className="text-xs text-stone-600 dark:text-zinc-400">
                  过去与当下 · 认知变化与自我理解
                </span>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                {/* Monthly Cognitive Report */}
                <LiquidGlassSurface tint="emerald" className="lg:col-span-6 p-7 justify-between min-h-[220px]">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="text-xs font-medium text-emerald-950/75 dark:text-emerald-400">
                        月度思维报告 · {activeReport.label}
                      </div>
                      <h2 className="mt-1.5 font-display text-2xl font-semibold leading-snug text-stone-950 dark:text-[#F3F2EE]">
                        这个月的思维方式报告
                      </h2>
                    </div>

                    <button
                      type="button"
                      onClick={() => setHistoryOpen((v) => !v)}
                      className="lg-glass-well inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg hover:bg-white/75 dark:hover:bg-white/[0.12] text-xs font-medium text-stone-900 dark:text-zinc-100 transition-colors whitespace-nowrap shrink-0"
                    >
                      <History className="w-3.5 h-3.5" />
                      <span>翻看过往</span>
                    </button>
                  </div>

                  {historyOpen && (
                    <div className="mt-3 flex flex-wrap items-center gap-1.5">
                      {REFLECTION_MONTHLY_REPORTS.map((r, idx) => (
                        <button
                          key={r.month}
                          type="button"
                          onClick={() => setMonthIndex(idx)}
                          className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                            monthIndex === idx
                              ? 'bg-stone-950 text-white dark:bg-[#F3F2EE] dark:text-[#0B0B0E]'
                              : 'lg-glass-well text-stone-700 dark:text-zinc-200 hover:bg-white/80 dark:hover:bg-white/[0.12]'
                          }`}
                        >
                          {r.label}
                        </button>
                      ))}
                    </div>
                  )}

                  <div className="mt-4">
                    <div className="text-sm font-semibold text-stone-950 dark:text-[#F3F2EE]">
                      {activeReport.headline}
                    </div>
                    <p className="mt-1 text-xs text-stone-700 dark:text-zinc-300 leading-relaxed">
                      {activeReport.summary}
                    </p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-stone-900/10 dark:border-white/[0.09] flex flex-wrap items-end justify-between gap-4">
                    <ul className="space-y-1 text-xs text-stone-700 dark:text-zinc-300">
                      {activeReport.highlights.slice(0, 2).map((h) => (
                        <li key={h}>· {h}</li>
                      ))}
                    </ul>
                    <div className="flex items-center gap-3 shrink-0">
                      <button
                        type="button"
                        onClick={() => setTrajectoryOpen(true)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-stone-900 dark:text-zinc-200 hover:underline whitespace-nowrap"
                      >
                        <span>查看 6 个月轨迹</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                      <span className="tabular-nums text-xs font-semibold tracking-wider text-[#B4261E] dark:text-[#E89373] shrink-0">
                        {activeReport.month}
                      </span>
                    </div>
                  </div>
                </LiquidGlassSurface>

                {/* Cognitive Shift */}
                <LiquidGlassSurface tint="rose" className="lg:col-span-6 p-7 justify-between">
                  <div className="text-xs font-medium text-stone-600 dark:text-[#E89373]">
                    近期认知观察
                  </div>
                  <blockquote className="my-4 font-display text-xl md:text-2xl leading-relaxed font-medium text-[#2A1718] dark:text-[#F3F2EE]">
                    “{reflectCopy.shiftSummary}”
                  </blockquote>
                  <div className="flex items-center justify-between text-xs text-stone-600 dark:text-zinc-400">
                    <span>沉淀自过去 30 天 Wandering 对话</span>
                    <button
                      type="button"
                      onClick={() => openContextInspector('item-dialogue-leap')}
                      className="font-semibold text-stone-950 dark:text-[#F3F2EE] hover:underline whitespace-nowrap"
                    >
                      回看核心对话 →
                    </button>
                  </div>
                </LiquidGlassSurface>

                {/* Coastal Horizon Comparison */}
                <LiquidGlassSurface className="lg:col-span-5 relative min-h-[250px] p-6 text-white justify-between">
                  <img
                    src={reflectionCoastImg}
                    alt="Coastal cliffs reflection horizon"
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-black/88 via-black/48 to-black/28"
                  />

                  <div className="relative z-10 flex items-center justify-between text-xs text-white/85">
                    <span>半年视角对照</span>
                    <button
                      type="button"
                      onClick={() => setCompareOpen((v) => !v)}
                      className="px-3 py-1 rounded-lg bg-white/18 hover:bg-white/28 backdrop-blur-md border border-white/25 text-white font-medium transition-colors whitespace-nowrap"
                    >
                      {compareOpen ? '收起对照' : '展开前后对比'}
                    </button>
                  </div>

                  <div className="relative z-10 mt-auto">
                    <h3 className="font-display text-2xl font-semibold leading-snug text-balance">
                      {reflectCopy.compareQuestion}
                    </h3>

                    <AnimatePresence initial={false}>
                      {compareOpen && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          className="overflow-hidden"
                        >
                          <div className="mt-3 pt-3 border-t border-white/25 space-y-2 text-xs text-white/95 leading-relaxed">
                            <p>{reflectCopy.thenView}</p>
                            <p className="font-medium text-[#F2A98E]">{reflectCopy.nowView}</p>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    <div className="mt-3 flex flex-wrap items-center gap-4">
                      <button
                        type="button"
                        onClick={() => openContextInspector('item-note-abstract')}
                        className="inline-flex items-center gap-1 text-xs font-medium text-white/90 hover:text-white hover:underline whitespace-nowrap"
                      >
                        <span>整理对比草图</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setTrajectoryOpen(true)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#F2A98E] hover:text-white hover:underline whitespace-nowrap"
                      >
                        <span>查看 6 个月轨迹</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </LiquidGlassSurface>

                {/* Velvet Thoughts Editorial Glass Card */}
                <LiquidGlassSurface
                  interactive
                  onClick={() => openContextInspector('item-file-ream')}
                  className="lg:col-span-7 relative min-h-[250px] p-7 text-white justify-end group"
                >
                  <img
                    src={velvetThoughtsImg}
                    alt="Velvet Thoughts editorial still"
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-black/92 via-black/52 to-black/22"
                  />

                  <div className="relative z-10 max-w-xl mt-auto">
                    <div className="text-xs font-medium text-stone-300">
                      深度阅读样本 · Velvet Thoughts
                    </div>
                    <h3 className="mt-1.5 font-display text-2xl font-semibold">
                      伊芙·古的思维模式
                    </h3>
                    <p className="mt-2 text-xs text-stone-200/90 leading-relaxed line-clamp-2">
                      你可以翻看这一段——关于思维模式与认知重塑的随笔：在沉浸式学习与反复质疑之间，思考者如何保留直觉的温度。
                    </p>
                    <div className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-[#F2A98E]">
                      <span>打开相关阅读上下文</span>
                      <ArrowUpRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                    </div>
                  </div>
                </LiquidGlassSurface>
              </div>
            </motion.div>
          )}

          {orientation === 'files' && (
            <motion.div
              key="lg-files"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            >
              <LiquidFilesSection
                files={spaceFiles}
                pdfAnnotations={[]}
                canvasNodes={INITIAL_CANVAS_NODES}
                canvasEdges={INITIAL_CANVAS_EDGES}
                onAddUploadedFiles={(items) => setSpaceFiles((prev) => [...items, ...prev])}
                onInspectTarget={openContextInspector}
                onNavigateLearnSpace={() => onNavigate('/')}
              />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Weekly Knowledge Delta Liquid Glass Plate */}
        {orientation !== 'files' && (
          <div className="mt-6">
            <LiquidGlassSurface className="p-6 md:p-7">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-stone-600 dark:text-zinc-400 font-medium">
                    <Sparkles className="w-3.5 h-3.5 text-[#D97757] shrink-0" />
                    <span>认知轨迹 · 本周知识增量</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular">
                      Wandering {totals.wandering} 次交互 / Canvas {totals.canvas} 次联结
                    </span>
                  </div>
                  <h3 className="mt-1.5 font-display text-xl md:text-2xl font-semibold tracking-tight text-stone-950 dark:text-[#F3F2EE] text-balance">
                    {delta.headline}
                  </h3>
                </div>

                <button
                  type="button"
                  onClick={refreshKnowledgeDelta}
                  disabled={deltaLoading}
                  className="lg-glass-well inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full hover:bg-white/80 dark:hover:bg-white/[0.12] text-xs font-medium text-stone-900 dark:text-zinc-100 transition-colors disabled:opacity-50 whitespace-nowrap shrink-0"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${deltaLoading ? 'animate-spin' : ''}`} />
                  <span>{deltaLoading ? '提炼中...' : 'AI 同步提炼'}</span>
                </button>
              </div>

              <p className="mt-3 text-sm text-stone-700 dark:text-zinc-300 leading-relaxed max-w-4xl">
                {delta.synthesis}
              </p>

              <div className="mt-5 pt-5 border-t border-stone-900/10 dark:border-white/[0.09] grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-0 md:divide-x md:divide-stone-900/10 dark:md:divide-white/[0.09]">
                {delta.topConcepts.slice(0, 3).map((concept, idx) => (
                  <div
                    key={`${concept.name}-${idx}`}
                    className="md:px-6 first:md:pl-0 last:md:pr-0 flex flex-col justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 text-[11px] font-mono-tabular text-stone-600 dark:text-zinc-400">
                        <span className="text-[#B85435] dark:text-[#E89373]">
                          0{idx + 1}. 核心增量概念
                        </span>
                        <span className="truncate">{concept.sourceTag}</span>
                      </div>
                      <h4 className="mt-1.5 text-[15px] font-semibold text-stone-950 dark:text-[#F3F2EE] leading-snug">
                        {concept.name}
                      </h4>
                      <p className="mt-1.5 text-xs text-stone-600 dark:text-zinc-400 leading-relaxed">
                        {concept.deltaInsight}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => openContextInspector(concept.targetWanderingId, concept.name)}
                      className="self-start inline-flex items-center gap-1 text-xs font-semibold text-stone-950 dark:text-[#F3F2EE] hover:underline"
                    >
                      <span>查看情境详情</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="mt-5 pt-4 border-t border-stone-900/10 dark:border-white/[0.09] flex flex-wrap items-center justify-between gap-4 text-xs">
                <div className="text-stone-600 dark:text-zinc-300">
                  <span className="font-semibold text-stone-900 dark:text-zinc-100">
                    下一步思考火花：
                  </span>
                  <span>{delta.nextSpark}</span>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('/')}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-stone-950 dark:bg-[#F3F2EE] text-white dark:text-[#0B0B0E] font-medium hover:bg-stone-800 dark:hover:bg-white transition-colors whitespace-nowrap shrink-0"
                >
                  <span>前往 Learn Space 推进</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </LiquidGlassSurface>
          </div>
        )}
      </main>

      {/* Liquid Glass Context Inspector Sheet */}
      <AnimatePresence>
        {inspectedContext && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setInspectedContext(null)}
            className="fixed inset-0 z-50 bg-black/35 backdrop-blur-sm flex items-end sm:items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, y: 16, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.98 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg"
            >
              <LiquidGlassSurface className="p-6 md:p-7">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="font-mono-tabular text-[11px] text-[#B85435] dark:text-[#E89373]">
                      {inspectedContext.meta}
                    </div>
                    <h3 className="mt-1 font-display text-2xl font-semibold text-stone-950 dark:text-[#F3F2EE]">
                      {inspectedContext.title}
                    </h3>
                    <p className="mt-1 text-xs text-stone-600 dark:text-zinc-400">
                      {inspectedContext.subtitle}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setInspectedContext(null)}
                    aria-label="关闭上下文面板"
                    className="lg-glass-well w-8 h-8 rounded-full flex items-center justify-center text-stone-600 dark:text-zinc-300 hover:text-stone-950 dark:hover:text-white shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="mt-4 lg-glass-well rounded-2xl p-4 text-xs leading-relaxed text-stone-800 dark:text-zinc-200">
                  {inspectedContext.prompt}
                </div>

                <div className="mt-4 space-y-2">
                  <div className="text-[11px] font-mono-tabular text-stone-500 dark:text-zinc-400">
                    可执行动作
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {inspectedContext.activities.map((act) => (
                      <button
                        key={act}
                        type="button"
                        onClick={() => {
                          setInspectedContext(null);
                          onNavigate('/');
                        }}
                        className="lg-glass-well px-3 py-1.5 rounded-xl text-xs font-medium text-stone-900 dark:text-zinc-100 hover:bg-white/80 dark:hover:bg-white/[0.12] transition-colors whitespace-nowrap"
                      >
                        {act}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="mt-6 pt-4 border-t border-stone-900/10 dark:border-white/[0.09] flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setInspectedContext(null)}
                    className="px-4 py-2 rounded-full text-xs font-medium text-stone-600 dark:text-zinc-400 hover:text-stone-950 dark:hover:text-white whitespace-nowrap"
                  >
                    留在 Liquid Grid
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setInspectedContext(null);
                      onNavigate('/');
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-stone-950 dark:bg-[#F3F2EE] text-white dark:text-[#0B0B0E] text-xs font-medium whitespace-nowrap"
                  >
                    <span>打开原版 Learn Space</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </LiquidGlassSurface>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 6-Month Cognitive Trajectory Glass Sheet */}
      <AnimatePresence>
        {trajectoryOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setTrajectoryOpen(false)}
            className="fixed inset-0 z-50 bg-black/35 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-2xl"
            >
              <LiquidGlassSurface className="p-6 md:p-7">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="font-mono-tabular text-[11px] text-[#B85435] dark:text-[#E89373]">
                      COGNITIVE TRAJECTORY · 6 MONTHS
                    </div>
                    <h3 className="mt-1 font-display text-2xl font-semibold text-stone-950 dark:text-[#F3F2EE]">
                      6 个月认知轨迹样本
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setTrajectoryOpen(false)}
                    aria-label="关闭轨迹面板"
                    className="lg-glass-well w-8 h-8 rounded-full flex items-center justify-center text-stone-600 dark:text-zinc-300"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="mt-4 divide-y divide-stone-900/10 dark:divide-white/[0.08]">
                  {INITIAL_WEEKLY_TRAJECTORY.map((entry) => (
                    <div key={entry.id} className="py-3 flex items-start justify-between gap-4">
                      <div>
                        <div className="text-sm font-semibold text-stone-950 dark:text-[#F3F2EE]">
                          {entry.concept}
                        </div>
                        <p className="mt-1 text-xs text-stone-600 dark:text-zinc-400 leading-relaxed">
                          {entry.recentAction}
                        </p>
                      </div>
                      <span className="font-mono-tabular text-xs text-stone-600 dark:text-zinc-400 shrink-0">
                        {entry.wanderingCount + entry.canvasCount} 次触达
                      </span>
                    </div>
                  ))}
                </div>
              </LiquidGlassSurface>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
