import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowUpRight,
  ChevronRight,
  ChevronDown,
  BookOpen,
  Disc3,
  Pause,
  Play,
  Sparkles,
  History,
  Compass,
  Target,
  Eye,
  FolderOpen,
  BookText,
  Layers,
  Library,
} from 'lucide-react';
import {
  GOAL_ATTENTION_AREAS,
  GOAL_MILESTONES,
  REFLECTION_MONTHLY_REPORTS,
  getExplorationCopy,
  getReflectionCopy,
  type GridOrientation,
} from '../../data/gridContent';
import type { TrajectoryConceptRecord } from '../../data/trajectoryLog';
import type { AgentTone } from '../onboarding/LeftRail';
import type { SpaceFileItem } from '../../data/spaceFiles';
import type { PdfAnnotation } from '../../data/onboardingItems';
import type { CanvasEdge, CanvasNode } from '../../data/canvasGraph';
import { WeeklyKnowledgeDeltaCard } from './WeeklyKnowledgeDeltaCard';
import { SpaceFilesLibrary } from './SpaceFilesLibrary';

interface GridViewProps {
  agentTone: AgentTone;
  orientation: GridOrientation;
  trajectory: TrajectoryConceptRecord[];
  spaceFiles: SpaceFileItem[];
  pdfAnnotations: PdfAnnotation[];
  canvasNodes: CanvasNode[];
  canvasEdges: CanvasEdge[];
  onChangeOrientation: (next: GridOrientation) => void;
  onNavigateToWandering: (targetItemId?: string) => void;
  onAddUploadedFiles: (items: SpaceFileItem[]) => void;
  onOpenFileInWandering: (file: SpaceFileItem) => void;
  onNavigateToCanvas: (focusNodeId?: string) => void;
  onOpenFileInNotes?: (file: SpaceFileItem) => void;
  onOpenNotes?: () => void;
  onOpenArtifactWorkspace?: () => void;
  onOpenLiquidGlassMaterials?: () => void;
  focusFileId?: string | null;
  onActiveFileChange?: (file: SpaceFileItem | null) => void;
  voiceCueTargetId?: string | null;
  voiceCapacityCue?: string | null;
  voiceGoalNote?: string | null;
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

export const GridView: React.FC<GridViewProps> = ({
  agentTone,
  orientation,
  trajectory,
  spaceFiles,
  pdfAnnotations,
  canvasNodes,
  canvasEdges,
  onChangeOrientation,
  onNavigateToWandering,
  onAddUploadedFiles,
  onOpenFileInWandering,
  onNavigateToCanvas,
  onOpenFileInNotes,
  onOpenNotes,
  onOpenArtifactWorkspace,
  onOpenLiquidGlassMaterials,
  focusFileId,
  onActiveFileChange,
  voiceCueTargetId = null,
  voiceCapacityCue = null,
  voiceGoalNote = null,
}) => {
  const [goalExpanded, setGoalExpanded] = useState(false);
  const [openAttentionId, setOpenAttentionId] = useState<string | null>('att-clt');
  const [albumPlaying, setAlbumPlaying] = useState(false);
  const [monthIndex, setMonthIndex] = useState(0);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [compareOpen, setCompareOpen] = useState(false);

  const exploreCopy = getExplorationCopy(agentTone);
  const reflectCopy = getReflectionCopy(agentTone);
  const activeReport = REFLECTION_MONTHLY_REPORTS[monthIndex];

  const cueHighlightClass = (targetId: string) =>
    voiceCueTargetId === targetId
      ? 'ring-2 ring-[#D97757] ring-offset-4 ring-offset-[#F4F2EC] dark:ring-offset-[#070709] shadow-[0_20px_42px_-14px_rgba(217,119,87,0.36)] transition-all duration-200'
      : 'transition-all duration-200';

  return (
    <div className="w-full h-full overflow-y-auto px-6 md:px-10 py-6">
      <div className="max-w-6xl mx-auto pb-12">
        {/* Top Orientation Control Row */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div
            role="tablist"
            aria-label="Grid 空间导向切换"
            className="inline-flex items-center gap-1 p-1 rounded-2xl bg-stone-900/6 dark:bg-[#111115] border border-transparent dark:border-white/[0.08]"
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
                  onClick={() => onChangeOrientation(item.id)}
                  className={`relative px-3.5 py-2 rounded-xl text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'text-stone-950 dark:text-[#F3F2EE]'
                      : 'text-stone-600 dark:text-zinc-400 hover:text-stone-900 dark:hover:text-zinc-200'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="grid-orientation-pill"
                      transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                      className="absolute inset-0 rounded-xl bg-white dark:bg-[#1B1B22] shadow-sm border border-stone-900/6 dark:border-white/[0.1]"
                    />
                  )}
                  <Icon className="relative z-10 w-3.5 h-3.5 shrink-0" />
                  <span className="relative z-10">{item.label}</span>
                  {item.id === 'files' && (
                    <span className="relative z-10 font-mono-tabular text-[11px] text-stone-400 dark:text-zinc-500">
                      {spaceFiles.length}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Secondary Tools Downgraded into Compact Grid Options */}
          <div className="flex flex-wrap items-center gap-1.5">
            {onOpenNotes && (
              <button
                type="button"
                onClick={onOpenNotes}
                title="Notes（Obsidian 双向笔记）"
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-stone-600 dark:text-zinc-400 hover:text-stone-950 dark:hover:text-zinc-100 hover:bg-stone-900/6 dark:hover:bg-white/[0.06] transition-colors whitespace-nowrap shrink-0"
              >
                <BookText className="w-3.5 h-3.5 text-stone-500 dark:text-zinc-400" />
                <span>Notes 笔记</span>
              </button>
            )}
            {onOpenArtifactWorkspace && (
              <button
                type="button"
                onClick={onOpenArtifactWorkspace}
                title="Artifact Workspace (Research Space)"
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-stone-600 dark:text-zinc-400 hover:text-stone-950 dark:hover:text-zinc-100 hover:bg-stone-900/6 dark:hover:bg-white/[0.06] transition-colors whitespace-nowrap shrink-0"
              >
                <Layers className="w-3.5 h-3.5 text-stone-500 dark:text-zinc-400" />
                <span>Artifact 空间</span>
              </button>
            )}
            {onOpenLiquidGlassMaterials && (
              <button
                type="button"
                onClick={onOpenLiquidGlassMaterials}
                title="在 Wandering 桌面仅高亮 Liquid Glass 资料与文件夹"
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-stone-600 dark:text-zinc-400 hover:text-stone-950 dark:hover:text-zinc-100 hover:bg-stone-900/6 dark:hover:bg-white/[0.06] transition-colors whitespace-nowrap shrink-0"
              >
                <Library className="w-3.5 h-3.5 text-stone-500 dark:text-zinc-400" />
                <span>Liquid Glass 资料</span>
              </button>
            )}
          </div>
        </div>

        {/* Orientation Stages */}
        <AnimatePresence mode="wait">
          {orientation === 'goal' && (
            <motion.div
              key="grid-goal"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-6"
            >
              {/* Greeting */}
              <div className="flex flex-wrap items-baseline justify-between gap-4">
                <div>
                  <h1 className="font-display text-3xl md:text-4xl font-semibold tracking-tight text-stone-900 dark:text-[#F3F2EE]">
                    Good Morning, <span className="italic font-normal text-[#B85435] dark:text-[#D97757]">Ceaser</span>
                  </h1>
                  <p className="mt-1.5 text-xs text-stone-500 dark:text-zinc-400">
                    Future Horizon · 目标推进与夜间研究连续性 · 围绕当前达成节奏自动编排
                  </p>
                </div>
              </div>

              {/* Asymmetric 12-Col Goal Instrument Bento */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                {/* Dominant Goal Hero Plate + Continuity Execution Trace */}
                <div
                  className={`lg:col-span-7 rounded-[24px] overflow-hidden bg-[#FAF7F1] dark:bg-[#111115] border border-stone-900/10 dark:border-white/[0.09] shadow-[0_14px_34px_-16px_rgba(28,25,23,0.12)] dark:shadow-[0_24px_56px_-18px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.06)] flex flex-col ${cueHighlightClass('grid-goal-hero')}`}
                >
                  <div
                    onClick={() => setGoalExpanded((v) => !v)}
                    className="cursor-pointer bg-gradient-to-br from-[#F4EDE3] to-[#FAF7F1] dark:from-[#17171D] dark:to-[#111115] px-7 py-6 border-b border-stone-900/8 dark:border-white/[0.07] transition-colors hover:bg-[#EFE7DA]/70 dark:hover:bg-[#191920]"
                  >
                    <div className="flex items-center justify-between gap-4 text-[11px] font-mono-tabular text-stone-500 dark:text-zinc-400">
                      <span className="text-[#B85435] dark:text-[#D97757] font-semibold">
                        CORE GOAL · FUTURE HORIZON
                      </span>
                      <span>DAY 08 / 14</span>
                    </div>
                    <h2 className="mt-2 font-display text-2xl md:text-[28px] font-semibold tracking-tight text-stone-950 dark:text-[#F3F2EE] text-balance">
                      {voiceGoalNote || '两周之内让西语达到 B1 水平？'}
                    </h2>
                  </div>

                  <div className="px-7 py-5 flex-1 flex flex-col justify-between gap-4">
                    <div>
                      <div className="flex items-center justify-between text-xs font-medium text-stone-700 dark:text-zinc-300">
                        <span>整体达成节奏</span>
                        <span className="font-mono-tabular text-sm font-semibold text-stone-950 dark:text-[#F3F2EE]">
                          64%
                        </span>
                      </div>
                      <div className="mt-2.5 h-2 w-full rounded-full bg-stone-900/10 dark:bg-white/[0.07] overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: '64%' }}
                          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
                          className="h-full rounded-full bg-[#B85435] dark:bg-[#D97757]"
                        />
                      </div>

                      {/* Overnight Continuity Execution Trace (23:47 -> 07:12) */}
                      <div className="mt-4 rounded-xl bg-white/80 dark:bg-[#16161B] border border-stone-900/8 dark:border-white/[0.08] p-3">
                        <div className="flex items-center justify-between gap-2 text-[11px] font-mono-tabular text-stone-500 dark:text-zinc-400">
                          <span>CONTINUITY TRACE · 23:47 → 07:12</span>
                          <span className="text-emerald-700 dark:text-emerald-400">
                            2 deliverables ready
                          </span>
                        </div>
                        <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => onOpenNotes?.()}
                            className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-[#FAF7F1] dark:bg-[#111115] hover:bg-stone-100 dark:hover:bg-[#1E1E26] border border-stone-900/8 dark:border-white/[0.07] text-left transition-colors group"
                          >
                            <span className="font-mono-tabular text-[11px] font-medium text-stone-800 dark:text-zinc-200 truncate">
                              点单三句.md
                            </span>
                            <ArrowUpRight className="w-3 h-3 text-stone-400 group-hover:text-[#D97757] shrink-0" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onNavigateToWandering('item-course-cafe')}
                            className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-[#FAF7F1] dark:bg-[#111115] hover:bg-stone-100 dark:hover:bg-[#1E1E26] border border-stone-900/8 dark:border-white/[0.07] text-left transition-colors group"
                          >
                            <span className="font-mono-tabular text-[11px] font-medium text-stone-800 dark:text-zinc-200 truncate">
                              Café_drill.audio
                            </span>
                            <ArrowUpRight className="w-3 h-3 text-stone-400 group-hover:text-[#D97757] shrink-0" />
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
                          <div className="pt-3 border-t border-stone-900/8 dark:border-white/[0.08] space-y-2.5">
                            {GOAL_MILESTONES.map((m) => (
                              <div key={m.label} className="flex items-center justify-between gap-4 text-xs">
                                <span className="font-medium text-stone-700 dark:text-zinc-300">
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
                        className="inline-flex items-center gap-1 text-xs font-medium text-stone-600 dark:text-zinc-300 hover:text-stone-950 dark:hover:text-white"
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
                        onClick={() => onNavigateToWandering('item-folder-spanish')}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-stone-950 dark:bg-[#F3F2EE] text-white dark:text-[#0B0B0E] text-xs font-medium hover:bg-stone-800 dark:hover:bg-white transition-colors whitespace-nowrap shrink-0"
                      >
                        打开西语冲刺资料夹
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Upper Right Café Session Plate */}
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.985 }}
                  onClick={() => onNavigateToWandering('item-course-cafe')}
                  className={`lg:col-span-5 text-left rounded-[24px] bg-[#E8EFE8] dark:bg-[#111115] hover:bg-[#E1EAE1] dark:hover:bg-[#16161B] text-stone-900 dark:text-[#F3F2EE] p-7 border border-stone-900/10 dark:border-white/[0.09] shadow-[0_10px_28px_-14px_rgba(28,25,23,0.1)] dark:shadow-[0_24px_56px_-18px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.06)] transition-colors flex flex-col justify-between group ${cueHighlightClass('grid-cafe-card')}`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-[11px] font-mono-tabular tracking-wide text-emerald-900/75 dark:text-emerald-400/90">
                      LIVE SCENARIO · WANDERING
                    </span>
                    <span className="w-8 h-8 rounded-full bg-stone-900/8 dark:bg-white/[0.07] flex items-center justify-center group-hover:bg-stone-900 dark:group-hover:bg-[#F3F2EE] group-hover:text-white dark:group-hover:text-[#0B0B0E] transition-colors">
                      <ArrowUpRight className="w-4 h-4" />
                    </span>
                  </div>

                  <div className="my-5">
                    <h3 className="font-display text-3xl font-semibold tracking-tight">
                      Café español
                    </h3>
                    <p className="mt-1.5 font-mono-tabular text-sm font-medium text-emerald-900 dark:text-[#D97757]">
                      17:30 — 18:20
                    </p>
                  </div>

                  <p className="text-xs text-stone-600 dark:text-zinc-400 leading-relaxed">
                    进入马德里街角咖啡馆情境，结合虚拟式礼貌请求与点单听力反应训练。
                  </p>
                </motion.button>

                {/* Lower Left: Areas That Need Attention */}
                <div
                  className={`lg:col-span-6 rounded-[24px] bg-white/85 dark:bg-[#111115] text-stone-900 dark:text-[#F3F2EE] p-6 border border-stone-900/10 dark:border-white/[0.09] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] flex flex-col justify-between ${cueHighlightClass('grid-attention-clt')}`}
                >
                  <div className="flex items-center justify-between gap-3 mb-3">
                    <h3 className="text-sm font-semibold tracking-tight text-stone-900 dark:text-[#F3F2EE]">
                      Areas That Need Attention
                    </h3>
                    <span className="text-[11px] font-mono-tabular text-stone-500 dark:text-zinc-500">
                      点击展开诊断
                    </span>
                  </div>

                  <div className="divide-y divide-stone-900/8 dark:divide-white/[0.07]">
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
                              <div className="text-sm font-semibold text-stone-900 dark:text-zinc-100 group-hover:text-stone-700 dark:group-hover:text-white">
                                {area.title}
                              </div>
                              <div className="text-[11px] text-stone-500 dark:text-zinc-400 mt-0.5">
                                {area.meta}
                              </div>
                            </div>
                            <ChevronRight
                              className={`w-4 h-4 text-stone-500 dark:text-zinc-500 transition-transform shrink-0 ${
                                isOpen ? 'rotate-90 text-stone-900 dark:text-[#D97757]' : ''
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
                                  <p className="text-xs text-stone-600 dark:text-zinc-300 leading-relaxed">
                                    {area.diagnosis}
                                  </p>
                                  <button
                                    type="button"
                                    onClick={() => onNavigateToWandering(area.targetWanderingId)}
                                    className="text-xs font-semibold text-[#B85435] dark:text-[#D97757] hover:underline whitespace-nowrap shrink-0"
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
                </div>

                {/* Lower Right: Concrete Next Learning Slice */}
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.985 }}
                  onClick={() => onNavigateToWandering('item-practice-subjunctive')}
                  className={`lg:col-span-6 text-left rounded-[24px] bg-[#E8EEF6] dark:bg-[#111115] hover:bg-[#DFE7F2] dark:hover:bg-[#16161B] text-[#112443] dark:text-[#F3F2EE] p-7 border border-stone-900/10 dark:border-white/[0.09] shadow-[0_10px_28px_-14px_rgba(28,25,23,0.1)] dark:shadow-[0_24px_56px_-18px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.06)] transition-colors flex flex-col justify-between group ${cueHighlightClass('grid-next-slice')}`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-[11px] font-mono-tabular text-sky-900/80 dark:text-[#60A5FA]">
                      {voiceCapacityCue || 'NEXT SLICE · 15 MIN FOCUS'}
                    </span>
                    <span className="w-8 h-8 rounded-full bg-stone-950/10 dark:bg-white/[0.07] flex items-center justify-center group-hover:bg-stone-950 dark:group-hover:bg-[#F3F2EE] group-hover:text-white dark:group-hover:text-[#0B0B0E] transition-colors">
                      <ArrowUpRight className="w-4 h-4" />
                    </span>
                  </div>

                  <h3 className="my-5 text-xl md:text-2xl font-semibold leading-snug tracking-tight text-balance">
                    学习虚拟式现在时、现在完成时和过去未完成时
                  </h3>

                  <div className="flex items-center justify-between text-xs font-medium text-stone-600 dark:text-zinc-400">
                    <span>已准备好 4 组咖啡馆语境辨析</span>
                    <span className="font-semibold text-stone-900 dark:text-[#F3F2EE] group-hover:translate-x-0.5 transition-transform">
                      进入 Wandering 练习 →
                    </span>
                  </div>
                </motion.button>
              </div>
            </motion.div>
          )}

          {orientation === 'explore' && (
            <motion.div
              key="grid-explore"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-6"
            >
              {/* Greeting & Global Agent Whisper */}
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h1 className="font-display text-3xl md:text-4xl font-semibold tracking-tight text-stone-900 dark:text-[#F3F2EE]">
                    Ceaser,
                  </h1>
                  <p className="mt-1.5 text-lg md:text-xl font-medium text-stone-700 dark:text-zinc-300">
                    {exploreCopy.whisper}
                  </p>
                </div>
                <span className="text-xs text-stone-500 dark:text-zinc-400">
                  Open-ended · 语气跟随 Global Agent（
                  {agentTone === 'poetic' ? '诗意漫游' : '克制聚焦'}）
                </span>
              </div>

              {/* Editorial Gallery Bento */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-stretch">
                {/* Left Column: Open Question + Museum-Matted Music Album */}
                <div className="md:col-span-4 flex flex-col gap-5">
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.985 }}
                    onClick={() => onNavigateToWandering('item-dialogue-leap')}
                    className={`text-left rounded-[24px] bg-[#ECEAF4] dark:bg-[#111115] hover:bg-[#E4E1F0] dark:hover:bg-[#16161B] text-[#1E1938] dark:text-[#F3F2EE] p-6 border border-stone-900/8 dark:border-white/[0.09] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] flex flex-col justify-between min-h-[180px] transition-colors group ${cueHighlightClass('grid-explore-leap')}`}
                  >
                    <div className="flex items-center justify-between text-[11px] font-mono-tabular text-violet-900/70 dark:text-[#A78BFA]">
                      <span>OPEN THREAD · INQUIRY</span>
                      <ArrowUpRight className="w-4 h-4 opacity-70 group-hover:opacity-100" />
                    </div>
                    <p className="mt-4 text-[15px] font-semibold leading-relaxed">
                      {exploreCopy.leapQuestion}
                    </p>
                  </motion.button>

                  {/* Album Card with Museum Mat */}
                  <div className="rounded-[24px] bg-white/88 dark:bg-[#111115] border border-stone-900/8 dark:border-white/[0.09] p-4 shadow-sm dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] flex flex-col justify-between flex-1">
                    <div className="relative aspect-square rounded-[16px] p-1.5 bg-[#EFECE6] dark:bg-[#18181E] border border-stone-900/6 dark:border-white/[0.08] overflow-hidden">
                      <div className="relative w-full h-full rounded-[11px] overflow-hidden">
                        <img
                          src="/src/assets/images/grid_latin_album_cover_1796017421947.jpg"
                          alt="Latin indie album cover"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => setAlbumPlaying((v) => !v)}
                          aria-label={albumPlaying ? '暂停专辑试听' : '试听专辑片段'}
                          className="absolute bottom-3 right-3 w-10 h-10 rounded-full bg-stone-950/80 text-white backdrop-blur-md border border-white/15 flex items-center justify-center hover:bg-stone-950 transition-colors shadow-lg"
                        >
                          {albumPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
                        </button>
                      </div>
                    </div>
                    <div className="mt-3.5 px-1 flex items-center justify-between gap-3">
                      <div>
                        <div className="text-sm font-semibold text-stone-900 dark:text-[#F3F2EE]">
                          {exploreCopy.albumCaption}
                        </div>
                        <div className="text-xs text-stone-500 dark:text-zinc-400 mt-0.5">
                          {albumPlaying ? '正在播放 · 加勒比夏夜律动' : '文化语境 · 听觉漫游'}
                        </div>
                      </div>
                      <Disc3
                        className={`w-4 h-4 text-stone-500 dark:text-zinc-400 shrink-0 ${
                          albumPlaying ? 'animate-spin text-[#D97757]' : ''
                        }`}
                      />
                    </div>
                  </div>
                </div>

                {/* Middle Column: Tall Literary Card (Cien Años de Soledad) + Cross-Domain Card */}
                <div className="md:col-span-5 flex flex-col gap-5">
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.985 }}
                    onClick={() => onNavigateToWandering('item-explore-macondo')}
                    className={`text-left rounded-[24px] bg-[#1C2018] dark:bg-[#111115] text-stone-100 overflow-hidden border border-stone-900/12 dark:border-white/[0.09] shadow-md dark:shadow-[0_24px_56px_-18px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.06)] flex flex-col sm:flex-row items-stretch min-h-[270px] group ${cueHighlightClass('grid-explore-book')}`}
                  >
                    <div className="sm:w-1/2 relative min-h-[200px] overflow-hidden">
                      <img
                        src="/src/assets/images/grid_macondo_book_cover_1796017421743.jpg"
                        alt="Cien Años de Soledad"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    </div>
                    <div className="sm:w-1/2 p-5 flex flex-col justify-between">
                      <div>
                        <div className="flex items-center gap-1.5 text-[11px] font-mono-tabular text-[#E29578]">
                          <BookOpen className="w-3.5 h-3.5" />
                          <span>CIEN AÑOS DE SOLEDAD</span>
                        </div>
                        <h3 className="mt-3 font-display text-2xl leading-snug font-semibold text-white">
                          {exploreCopy.bookCaption}
                        </h3>
                      </div>

                      <div className="mt-4 pt-3 border-t border-white/12 flex items-center justify-between text-xs text-stone-300">
                        <span>进入双语对照漫游</span>
                        <ArrowUpRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                      </div>
                    </div>
                  </motion.button>

                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.985 }}
                    onClick={() => onNavigateToWandering('item-folder-linalg')}
                    className={`text-left rounded-[24px] bg-[#E8EFE8] dark:bg-[#111115] hover:bg-[#DFE9DF] dark:hover:bg-[#16161B] text-stone-900 dark:text-[#F3F2EE] p-6 border border-stone-900/8 dark:border-white/[0.09] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] flex-1 flex flex-col justify-between transition-colors group ${cueHighlightClass('grid-explore-cross')}`}
                  >
                    <div className="flex items-center justify-between text-[11px] font-mono-tabular text-emerald-900/75 dark:text-emerald-400">
                      <span>CROSS-DOMAIN · MATH &amp; VISION</span>
                      <ArrowUpRight className="w-4 h-4 opacity-70 group-hover:opacity-100" />
                    </div>
                    <div className="mt-3">
                      <h3 className="text-lg font-semibold leading-snug">{exploreCopy.crossNoteTitle}</h3>
                      <p className="mt-1.5 text-xs text-stone-600 dark:text-zinc-400 leading-relaxed">
                        {exploreCopy.crossNoteDesc}
                      </p>
                    </div>
                  </motion.button>
                </div>

                {/* Right Column: Spark + Museum-Matted Nostalgia Photo Card */}
                <div className="md:col-span-3 flex flex-col gap-5">
                  <div className="rounded-[24px] bg-[#EFE9DA] dark:bg-[#111115] text-stone-900 dark:text-[#F3F2EE] p-5 border border-stone-900/8 dark:border-white/[0.09] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] flex flex-col justify-between min-h-[156px]">
                    <div className="flex items-center gap-1.5 text-[11px] font-mono-tabular text-stone-600 dark:text-[#D97757]">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>EMERGING CURIOSITY</span>
                    </div>
                    <p className="mt-3 text-sm font-medium leading-relaxed">
                      为什么有些定理读懂了却写不出来？主动提取与被动识别之间的落差。
                    </p>
                    <button
                      type="button"
                      onClick={() => onNavigateToWandering('item-spark-theorem')}
                      className="mt-3 text-left text-xs font-semibold text-stone-900 dark:text-[#F3F2EE] hover:underline"
                    >
                      去桌面推演 →
                    </button>
                  </div>

                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.985 }}
                    onClick={() => onNavigateToWandering('item-explore-macondo')}
                    className="text-left rounded-[24px] bg-white/88 dark:bg-[#111115] border border-stone-900/8 dark:border-white/[0.09] p-3.5 shadow-sm dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] flex-1 flex flex-col justify-between group"
                  >
                    <div className="aspect-square rounded-[16px] p-1.5 bg-[#EFECE6] dark:bg-[#18181E] border border-stone-900/6 dark:border-white/[0.08] overflow-hidden">
                      <div className="w-full h-full rounded-[11px] overflow-hidden">
                        <img
                          src="/src/assets/images/grid_nostalgia_chairs_1796017422181.jpg"
                          alt="Two white garden chairs before banana leaves"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      </div>
                    </div>
                    <div className="mt-3 px-1">
                      <div className="text-sm font-semibold text-stone-900 dark:text-[#F3F2EE]">
                        {exploreCopy.nostalgiaCaption}
                      </div>
                      <div className="text-xs text-stone-500 dark:text-zinc-400 mt-0.5">
                        记忆场景 · 热带雨后双椅
                      </div>
                    </div>
                  </motion.button>
                </div>
              </div>
            </motion.div>
          )}

          {orientation === 'reflect' && (
            <motion.div
              key="grid-reflect"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-6"
            >
              {/* Greeting & Cogito, ergo sum */}
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h1 className="font-display text-3xl md:text-4xl font-semibold tracking-tight text-stone-900 dark:text-[#F3F2EE]">
                    Ceaser
                  </h1>
                  <p className="mt-1 font-display italic text-xl text-stone-700 dark:text-zinc-300">
                    {reflectCopy.motto}
                  </p>
                </div>
                <span className="text-xs font-mono-tabular text-stone-500 dark:text-zinc-400">
                  PAST → PRESENT · 认知变化与自我理解
                </span>
              </div>

              {/* Reflection Instrument Bento */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                {/* Monthly Thinking Report */}
                <div
                  className={`lg:col-span-6 rounded-[24px] bg-[#E8EFE8] dark:bg-[#111115] text-stone-900 dark:text-[#F3F2EE] p-7 border border-stone-900/8 dark:border-white/[0.09] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] flex flex-col justify-between min-h-[220px] ${cueHighlightClass('grid-reflect-report')}`}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="text-[11px] font-mono-tabular text-emerald-900/75 dark:text-emerald-400">
                        MONTHLY COGNITIVE REPORT
                      </div>
                      <h2 className="mt-1.5 font-display text-2xl font-semibold leading-snug">
                        这个月的思维方式报告
                      </h2>
                    </div>

                    <button
                      type="button"
                      onClick={() => setHistoryOpen((v) => !v)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-stone-900/8 dark:bg-white/[0.07] hover:bg-stone-900/14 dark:hover:bg-white/[0.12] text-xs font-medium text-stone-900 dark:text-zinc-200 transition-colors whitespace-nowrap shrink-0"
                    >
                      <History className="w-3.5 h-3.5" />
                      翻看过往
                    </button>
                  </div>

                  {historyOpen && (
                    <div className="mt-3 flex items-center gap-1.5">
                      {REFLECTION_MONTHLY_REPORTS.map((r, idx) => (
                        <button
                          key={r.month}
                          type="button"
                          onClick={() => setMonthIndex(idx)}
                          className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                            monthIndex === idx
                              ? 'bg-stone-900 text-white dark:bg-[#F3F2EE] dark:text-[#0B0B0E]'
                              : 'bg-white/60 dark:bg-white/[0.06] text-stone-700 dark:text-zinc-300 hover:bg-white dark:hover:bg-white/[0.12]'
                          }`}
                        >
                          {r.label}
                        </button>
                      ))}
                    </div>
                  )}

                  <div className="mt-4">
                    <div className="text-sm font-semibold text-stone-900 dark:text-[#F3F2EE]">
                      {activeReport.headline}
                    </div>
                    <p className="mt-1 text-xs text-stone-700 dark:text-zinc-400 leading-relaxed">
                      {activeReport.summary}
                    </p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-stone-900/10 dark:border-white/[0.08] flex flex-wrap items-end justify-between gap-4">
                    <ul className="space-y-1 text-xs text-stone-700 dark:text-zinc-300">
                      {activeReport.highlights.slice(0, 2).map((h) => (
                        <li key={h}>· {h}</li>
                      ))}
                    </ul>
                    <div className="flex items-center gap-3 shrink-0">
                      <button
                        type="button"
                        onClick={() => onNavigateToCanvas('cn-abstract-now')}
                        className="inline-flex items-center gap-1 text-xs font-medium text-stone-900 dark:text-zinc-200 hover:underline whitespace-nowrap"
                      >
                        <span>在 Canvas 查看 6 个月轨迹</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                      <span className="font-mono-tabular text-sm font-bold tracking-wider text-[#B4261E] dark:text-[#D97757] shrink-0">
                        {activeReport.month}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Top Right Cognitive Shift Card */}
                <div className="lg:col-span-6 rounded-[24px] bg-[#EFE8E6] dark:bg-[#111115] text-[#2A1718] dark:text-[#F3F2EE] p-7 border border-stone-900/8 dark:border-white/[0.09] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] flex flex-col justify-between">
                  <div className="text-[11px] font-mono-tabular text-stone-600 dark:text-[#D97757]">
                    COGNITIVE SHIFT · RECENT OBSERVATION
                  </div>
                  <blockquote className="my-4 font-display text-xl md:text-2xl leading-relaxed font-medium">
                    “{reflectCopy.shiftSummary}”
                  </blockquote>
                  <div className="flex items-center justify-between text-xs text-stone-600 dark:text-zinc-400">
                    <span>沉淀自过去 30 天 Wandering 对话</span>
                    <button
                      type="button"
                      onClick={() => onNavigateToWandering('item-dialogue-leap')}
                      className="font-semibold text-stone-900 dark:text-[#F3F2EE] hover:underline"
                    >
                      回看核心对话 →
                    </button>
                  </div>
                </div>

                {/* Bottom Left: 6 Months Ago vs Now (Coastal Image Card) */}
                <div className={`lg:col-span-5 rounded-[24px] overflow-hidden relative min-h-[240px] border border-stone-900/10 dark:border-white/[0.1] shadow-md flex flex-col justify-between p-6 text-white ${cueHighlightClass('grid-reflect-compare')}`}>
                  <img
                    src="/src/assets/images/grid_reflection_coast_1796017422995.jpg"
                    alt="Coastal cliffs reflection horizon"
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-black/88 via-black/48 to-black/28"
                  />

                  <div className="relative z-10 flex items-center justify-between text-xs text-white/80">
                    <span className="font-mono-tabular text-[11px]">TIME COMPARISON · 6M</span>
                    <button
                      type="button"
                      onClick={() => setCompareOpen((v) => !v)}
                      className="px-3 py-1 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/15 text-white font-medium transition-colors"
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
                          <div className="mt-3 pt-3 border-t border-white/20 space-y-2 text-xs text-white/90 leading-relaxed">
                            <p>{reflectCopy.thenView}</p>
                            <p className="font-medium text-[#F2A98E]">{reflectCopy.nowView}</p>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    <div className="mt-3 flex flex-wrap items-center gap-4">
                      <button
                        type="button"
                        onClick={() => onNavigateToWandering('item-note-abstract')}
                        className="inline-flex items-center gap-1 text-xs font-medium text-white/90 hover:text-white hover:underline whitespace-nowrap"
                      >
                        去 Wandering 整理对比草图
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onNavigateToCanvas('cn-abstract-now')}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#F2A98E] hover:text-white hover:underline whitespace-nowrap"
                      >
                        在 Canvas 查看 6 个月轨迹
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Bottom Right: VELVET THOUGHTS Editorial Dark Card */}
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.99 }}
                  onClick={() => onNavigateToWandering('item-file-ream')}
                  className="lg:col-span-7 text-left rounded-[24px] overflow-hidden relative min-h-[240px] border border-stone-900/10 dark:border-white/[0.1] shadow-md flex flex-col justify-end p-7 text-white group"
                >
                  <img
                    src="/src/assets/images/grid_velvet_thoughts_1796017422742.jpg"
                    alt="Velvet Thoughts editorial still"
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-black/92 via-black/52 to-black/20"
                  />

                  <div className="relative z-10 max-w-xl">
                    <div className="text-[11px] font-mono-tabular tracking-widest text-stone-300">
                      VELVET THOUGHTS · 深度阅读与思维样本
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
                </motion.button>
              </div>
            </motion.div>
          )}

          {orientation === 'files' && (
            <motion.div
              key="grid-files"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            >
              <SpaceFilesLibrary
                files={spaceFiles}
                pdfAnnotations={pdfAnnotations}
                canvasNodes={canvasNodes}
                canvasEdges={canvasEdges}
                onAddUploadedFiles={onAddUploadedFiles}
                onOpenInWandering={onOpenFileInWandering}
                onOpenInCanvas={() => onNavigateToCanvas()}
                onOpenInNotes={onOpenFileInNotes}
                focusFileId={focusFileId}
                onActiveFileChange={onActiveFileChange}
              />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Weekly Knowledge Delta Smart Card (AI-Synthesized from Cognitive Trajectory) */}
        {orientation !== 'files' && (
          <div className="mt-6">
            <WeeklyKnowledgeDeltaCard
              trajectory={trajectory}
              agentTone={agentTone}
              orientation={orientation}
              onNavigateToWandering={onNavigateToWandering}
            />
          </div>
        )}
      </div>
    </div>
  );
};
