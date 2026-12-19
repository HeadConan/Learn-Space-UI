import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowUpRight,
  ChevronRight,
  ChevronDown,
  Disc3,
  Pause,
  Play,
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
import { EditorialPlate } from './EditorialPlate';
import { WeeklyKnowledgeDeltaCard } from './WeeklyKnowledgeDeltaCard';
import { SpaceFilesLibrary } from './SpaceFilesLibrary';

import madridCafeImg from '../../assets/images/grid_goal_madrid_cafe_1797512828660.jpg';
import subjunctivePrismImg from '../../assets/images/grid_goal_subjunctive_prism_1797512829032.jpg';
import crossDomainImg from '../../assets/images/grid_explore_cross_domain_1797512829409.jpg';
import inquiryOrbImg from '../../assets/images/grid_explore_inquiry_orb_1797512826719.jpg';
import latinAlbumImg from '../../assets/images/grid_latin_album_cover_1796017421947.jpg';
import macondoBookImg from '../../assets/images/grid_macondo_book_cover_1796017421743.jpg';
import nostalgiaChairsImg from '../../assets/images/grid_nostalgia_chairs_1796017422181.jpg';
import reflectionCoastImg from '../../assets/images/grid_reflection_coast_1796017422995.jpg';
import velvetThoughtsImg from '../../assets/images/grid_velvet_thoughts_1796017422742.jpg';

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
  icon: React.FC<{ className?: string }>;
}[] = [
  { id: 'goal', label: 'Goal 目标驱动', icon: Target },
  { id: 'explore', label: 'Explore 探索驱动', icon: Compass },
  { id: 'reflect', label: 'Reflect 反思驱动', icon: Eye },
  { id: 'files', label: 'Files 全部文件', icon: FolderOpen },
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

  const isHighlighted = (targetId: string) => voiceCueTargetId === targetId;

  return (
    <div className="w-full h-full overflow-y-auto px-6 md:px-10 py-6">
      <div className="max-w-6xl mx-auto pb-14">
        {/* Top Orientation Control Strip + Quiet Contextual Links */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <div
            role="tablist"
            aria-label="Grid 空间导向切换"
            className="inline-flex items-center gap-1 p-1 rounded-[14px] bg-stone-900/[0.05] dark:bg-[#111218] border border-stone-900/10 dark:border-white/[0.09]"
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
                  className={`relative px-3.5 py-2 rounded-[10px] text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'text-stone-950 dark:text-[#F4F3EE]'
                      : 'text-stone-600 dark:text-zinc-400 hover:text-stone-900 dark:hover:text-zinc-200'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="grid-orientation-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-[10px] bg-white dark:bg-[#1D1E26] border border-stone-900/8 dark:border-white/[0.12] shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_2px_8px_rgba(0,0,0,0.06)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.12),0_4px_12px_rgba(0,0,0,0.45)]"
                    />
                  )}
                  <Icon className="relative z-10 w-3.5 h-3.5 shrink-0" />
                  <span className="relative z-10">{item.label}</span>
                  {item.id === 'files' && (
                    <span className="relative z-10 tabular-nums text-[11px] text-stone-400 dark:text-zinc-500">
                      {spaceFiles.length}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <nav aria-label="Grid 关联空间入口" className="flex flex-wrap items-center gap-5">
            {onOpenNotes && (
              <button
                type="button"
                onClick={onOpenNotes}
                title="Notes（Obsidian 双向笔记）"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-600 dark:text-zinc-400 hover:text-stone-950 dark:hover:text-[#F4F3EE] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
              >
                <BookText className="w-3.5 h-3.5" />
                <span>Notes 笔记</span>
              </button>
            )}
            {onOpenArtifactWorkspace && (
              <button
                type="button"
                onClick={onOpenArtifactWorkspace}
                title="Artifact Workspace (Research Space)"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-600 dark:text-zinc-400 hover:text-stone-950 dark:hover:text-[#F4F3EE] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Artifact 空间</span>
              </button>
            )}
            {onOpenLiquidGlassMaterials && (
              <button
                type="button"
                onClick={onOpenLiquidGlassMaterials}
                title="在 Wandering 桌面仅高亮 Liquid Glass 资料与文件夹"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-600 dark:text-zinc-400 hover:text-stone-950 dark:hover:text-[#F4F3EE] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
              >
                <Library className="w-3.5 h-3.5" />
                <span>Liquid Glass 资料</span>
              </button>
            )}
          </nav>
        </div>

        {/* Orientation Stages */}
        <AnimatePresence mode="wait">
          {orientation === 'goal' && (
            <motion.div
              key="grid-goal"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-6"
            >
              {/* Calm Editorial Greeting */}
              <div className="flex flex-wrap items-baseline justify-between gap-4">
                <div>
                  <h1 className="font-display text-3xl md:text-[38px] font-semibold tracking-tight text-stone-900 dark:text-[#F4F3EE] text-balance">
                    Good Morning,{' '}
                    <span className="italic font-normal text-[#B85435] dark:text-[#E28E6B]">
                      Ceaser
                    </span>
                  </h1>
                  <p className="mt-1.5 text-[13px] text-stone-500 dark:text-zinc-400">
                    未来视界 · 围绕当前达成节奏与夜间研究连续性自动编排
                  </p>
                </div>
                <span className="text-xs text-stone-500 dark:text-zinc-400 tabular-nums">
                  第 08 / 14 天
                </span>
              </div>

              {/* Sculptural Mineral Editorial Bento */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                {/* Dominant Goal Plate */}
                <EditorialPlate
                  tone="espresso"
                  highlighted={isHighlighted('grid-goal-hero')}
                  className="lg:col-span-7 p-7 flex flex-col justify-between gap-6"
                >
                  <div>
                    <div
                      onClick={() => setGoalExpanded((v) => !v)}
                      className="cursor-pointer group/title"
                    >
                      <div className="flex items-center justify-between gap-4 text-xs text-stone-500 dark:text-zinc-400">
                        <span className="font-medium text-[#B85435] dark:text-[#E28E6B]">
                          核心目标
                        </span>
                        <span className="tabular-nums">第 08 / 14 天</span>
                      </div>
                      <h2 className="mt-2 font-display text-2xl md:text-[29px] font-semibold leading-[1.24] tracking-tight text-stone-950 dark:text-[#F4F3EE] text-balance group-hover/title:text-stone-700 dark:group-hover/title:text-white transition-colors">
                        {voiceGoalNote || '两周之内让西语达到 B1 水平？'}
                      </h2>
                    </div>

                    {/* Refined Progress Meter */}
                    <div className="mt-6">
                      <div className="flex items-baseline justify-between text-xs">
                        <span className="text-stone-600 dark:text-zinc-400 font-medium">
                          整体达成节奏
                        </span>
                        <span className="tabular-nums text-base font-semibold text-stone-950 dark:text-[#F4F3EE]">
                          64%
                        </span>
                      </div>
                      <div className="mt-2.5 h-[5px] w-full rounded-full bg-stone-900/10 dark:bg-white/[0.08] overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: '64%' }}
                          transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
                          className="h-full rounded-full bg-[#B85435] dark:bg-[#E28E6B]"
                        />
                      </div>
                    </div>

                    {/* Hairline-Separated Continuity Deliverables (No nested card boxes) */}
                    <div className="mt-6 pt-5 border-t border-stone-900/10 dark:border-white/[0.08]">
                      <div className="flex items-center justify-between gap-2 text-xs text-stone-500 dark:text-zinc-400">
                        <span className="tabular-nums">夜间整理产出 · 23:47 → 07:12</span>
                        <span className="text-emerald-800 dark:text-emerald-400 font-medium">
                          2 份已就绪
                        </span>
                      </div>

                      <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <button
                          type="button"
                          onClick={() => onOpenNotes?.()}
                          className="flex items-center justify-between gap-2 py-2 px-3 rounded-lg bg-stone-900/[0.04] dark:bg-white/[0.04] hover:bg-stone-900/[0.08] dark:hover:bg-white/[0.08] text-left transition-colors group/file"
                        >
                          <span className="text-xs font-medium text-stone-800 dark:text-zinc-200 truncate">
                            点单三句.md
                          </span>
                          <ArrowUpRight className="w-3.5 h-3.5 text-stone-400 group-hover/file:text-[#B85435] dark:group-hover/file:text-[#E28E6B] transition-colors shrink-0" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onNavigateToWandering('item-course-cafe')}
                          className="flex items-center justify-between gap-2 py-2 px-3 rounded-lg bg-stone-900/[0.04] dark:bg-white/[0.04] hover:bg-stone-900/[0.08] dark:hover:bg-white/[0.08] text-left transition-colors group/file"
                        >
                          <span className="text-xs font-medium text-stone-800 dark:text-zinc-200 truncate">
                            Café_drill.audio
                          </span>
                          <ArrowUpRight className="w-3.5 h-3.5 text-stone-400 group-hover/file:text-[#B85435] dark:group-hover/file:text-[#E28E6B] transition-colors shrink-0" />
                        </button>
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
                          <div className="mt-5 pt-4 border-t border-stone-900/8 dark:border-white/[0.07] space-y-2.5">
                            {GOAL_MILESTONES.map((m) => (
                              <div
                                key={m.label}
                                className="flex items-center justify-between gap-4 text-xs"
                              >
                                <span className="font-medium text-stone-700 dark:text-zinc-300">
                                  {m.label}
                                </span>
                                <span className="tabular-nums font-semibold text-stone-950 dark:text-[#F4F3EE]">
                                  {m.value}%
                                </span>
                              </div>
                            ))}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  <div className="pt-2 flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => setGoalExpanded((v) => !v)}
                      className="inline-flex items-center gap-1 text-xs font-medium text-stone-600 dark:text-zinc-300 hover:text-stone-950 dark:hover:text-white transition-colors"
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
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-stone-950 dark:bg-[#F3F2EE] text-white dark:text-[#0B0B0E] text-xs font-medium hover:bg-stone-800 dark:hover:bg-white transition-colors whitespace-nowrap shrink-0"
                    >
                      <span>打开西语冲刺资料夹</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </EditorialPlate>

                {/* Upper Right: Café español with Editorial Still-Life Photography */}
                <EditorialPlate
                  tone="celadon"
                  interactive
                  highlighted={isHighlighted('grid-cafe-card')}
                  onClick={() => onNavigateToWandering('item-course-cafe')}
                  artworkUrl={madridCafeImg}
                  artworkAlt="Madrid café espresso cup and Spanish travel notebook"
                  artworkMask="linear-gradient(to right, transparent 0%, transparent 24%, rgba(0,0,0,0.85) 54%, black 85%)"
                  artworkTransform="scale(1.04)"
                  artworkOrigin="75% 60%"
                  className="lg:col-span-5 p-7 min-h-[270px]"
                >
                  <div className="flex flex-col justify-between h-full max-w-[64%]">
                    <div className="flex items-center gap-2 text-xs text-emerald-950/75 dark:text-emerald-300/90 font-medium">
                      <span>实境对话</span>
                      <span aria-hidden="true">·</span>
                      <span>Wandering</span>
                    </div>

                    <div className="my-6">
                      <h3 className="font-display text-3xl font-semibold tracking-tight text-stone-950 dark:text-[#F4F3EE]">
                        Café español
                      </h3>
                      <p className="mt-1.5 tabular-nums text-sm font-medium text-emerald-900 dark:text-[#E28E6B]">
                        17:30 — 18:20
                      </p>
                      <p className="mt-3 text-xs text-stone-700 dark:text-zinc-300/90 leading-[1.65]">
                        进入马德里街角咖啡馆情境，结合虚拟式礼貌请求与点单听力反应训练。
                      </p>
                    </div>

                    <div className="inline-flex items-center gap-1 text-xs font-medium text-stone-900 dark:text-[#F4F3EE]">
                      <span className="border-b border-transparent group-hover:border-current pb-[1px] transition-colors">
                        进入情境
                      </span>
                      <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                    </div>
                  </div>
                </EditorialPlate>

                {/* Lower Left: Areas That Need Attention */}
                <EditorialPlate
                  tone="slate"
                  highlighted={isHighlighted('grid-attention-clt')}
                  className="lg:col-span-6 p-7 flex flex-col justify-between"
                >
                  <div className="flex items-center justify-between gap-3 mb-4">
                    <h3 className="text-[15px] font-semibold tracking-tight text-stone-900 dark:text-[#F4F3EE]">
                      Areas That Need Attention
                    </h3>
                    <span className="text-xs text-stone-500 dark:text-zinc-400">
                      点击展开诊断
                    </span>
                  </div>

                  <div className="divide-y divide-stone-900/8 dark:divide-white/[0.07]">
                    {GOAL_ATTENTION_AREAS.map((area) => {
                      const isOpen = openAttentionId === area.id;
                      return (
                        <div key={area.id} className="py-3 first:pt-1 last:pb-0">
                          <button
                            type="button"
                            onClick={() => setOpenAttentionId(isOpen ? null : area.id)}
                            className="w-full flex items-center justify-between gap-3 text-left group/row"
                          >
                            <div>
                              <div className="text-sm font-semibold text-stone-900 dark:text-zinc-100 group-hover/row:text-stone-700 dark:group-hover/row:text-white transition-colors">
                                {area.title}
                              </div>
                              <div className="text-xs text-stone-500 dark:text-zinc-400 mt-0.5">
                                {area.meta}
                              </div>
                            </div>
                            <ChevronRight
                              className={`w-4 h-4 text-stone-400 dark:text-zinc-500 transition-transform shrink-0 ${
                                isOpen ? 'rotate-90 text-stone-900 dark:text-[#E28E6B]' : ''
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
                                <div className="mt-2.5 pr-2 pb-1 flex items-end justify-between gap-4">
                                  <p className="text-xs text-stone-600 dark:text-zinc-300 leading-[1.65]">
                                    {area.diagnosis}
                                  </p>
                                  <button
                                    type="button"
                                    onClick={() => onNavigateToWandering(area.targetWanderingId)}
                                    className="text-xs font-semibold text-[#B85435] dark:text-[#E28E6B] hover:underline whitespace-nowrap shrink-0"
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
                </EditorialPlate>

                {/* Lower Right: Concrete Next Learning Slice with Sculptural Amber Prism */}
                <EditorialPlate
                  tone="prussian"
                  interactive
                  highlighted={isHighlighted('grid-next-slice')}
                  onClick={() => onNavigateToWandering('item-practice-subjunctive')}
                  artworkUrl={subjunctivePrismImg}
                  artworkAlt="Sculptural frosted amber prism nestled between dark slate planes"
                  artworkMask="linear-gradient(to right, transparent 0%, transparent 38%, rgba(0,0,0,0.88) 58%, black 76%)"
                  artworkTransform="scale(1.06)"
                  artworkOrigin="70% 50%"
                  className="lg:col-span-6 p-7 min-h-[240px]"
                >
                  <div className="flex flex-col justify-between h-full max-w-[60%]">
                    <div className="text-xs font-medium text-sky-900/80 dark:text-[#86B9F2]">
                      {voiceCapacityCue || '下一切片 · 15 分钟专注'}
                    </div>

                    <div className="my-5">
                      <h3 className="text-xl md:text-[22px] font-semibold leading-[1.35] tracking-tight text-[#11223E] dark:text-[#F4F3EE] text-balance">
                        学习虚拟式现在时、现在完成时和过去未完成时
                      </h3>
                      <p className="mt-2.5 text-xs text-stone-600 dark:text-zinc-400">
                        已准备好 4 组咖啡馆语境辨析
                      </p>
                    </div>

                    <div className="inline-flex items-center gap-1 text-xs font-medium text-stone-900 dark:text-[#F4F3EE]">
                      <span className="border-b border-transparent group-hover:border-current pb-[1px] transition-colors">
                        进入 Wandering 练习
                      </span>
                      <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                    </div>
                  </div>
                </EditorialPlate>
              </div>
            </motion.div>
          )}

          {orientation === 'explore' && (
            <motion.div
              key="grid-explore"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-6"
            >
              {/* Greeting & Global Agent Whisper */}
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h1 className="font-display text-3xl md:text-[38px] font-semibold tracking-tight text-stone-900 dark:text-[#F4F3EE]">
                    Ceaser,
                  </h1>
                  <p className="mt-1.5 text-lg md:text-xl font-medium text-stone-700 dark:text-zinc-300">
                    {exploreCopy.whisper}
                  </p>
                </div>
                <span className="text-xs text-stone-500 dark:text-zinc-400">
                  自由探索 · 语气跟随 Global Agent（{agentTone === 'poetic' ? '诗意漫游' : '克制聚焦'}）
                </span>
              </div>

              {/* Editorial Gallery Bento */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-stretch">
                {/* Left Column: Open Question (with sculptural orb) + Album Sleeve */}
                <div className="md:col-span-4 flex flex-col gap-5">
                  <EditorialPlate
                    tone="plum"
                    interactive
                    highlighted={isHighlighted('grid-explore-leap')}
                    onClick={() => onNavigateToWandering('item-dialogue-leap')}
                    artworkUrl={inquiryOrbImg}
                    artworkAlt="Suspended terracotta clay sphere above twilight-plum arches"
                    artworkMask="linear-gradient(to right, transparent 0%, transparent 44%, rgba(0,0,0,0.88) 62%, black 78%)"
                    artworkTransform="scale(1.1)"
                    artworkOrigin="58% 48%"
                    className="p-6 min-h-[196px]"
                  >
                    <div className="flex flex-col justify-between h-full max-w-[64%]">
                      <div className="text-xs font-medium text-violet-950/70 dark:text-[#C4B5FD]">
                        开放追问
                      </div>
                      <p className="my-4 text-[14.5px] font-semibold leading-[1.6] text-[#211A36] dark:text-[#F4F3EE]">
                        {exploreCopy.leapQuestion}
                      </p>
                      <div className="inline-flex items-center gap-1 text-xs font-medium text-stone-800 dark:text-zinc-200">
                        <span className="border-b border-transparent group-hover:border-current pb-[1px] transition-colors">
                          延续追问
                        </span>
                        <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                      </div>
                    </div>
                  </EditorialPlate>

                  {/* Album Card — Flush Gallery Artwork (Zero nested inner box) */}
                  <EditorialPlate tone="slate" className="p-5 flex-1 flex flex-col justify-between">
                    <div className="relative aspect-square rounded-[14px] overflow-hidden ring-1 ring-stone-900/8 dark:ring-white/[0.08]">
                      <img
                        src={latinAlbumImg}
                        alt="Latin indie album cover"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => setAlbumPlaying((v) => !v)}
                        aria-label={albumPlaying ? '暂停专辑试听' : '试听专辑片段'}
                        className="absolute bottom-3 right-3 w-10 h-10 rounded-full bg-stone-950/80 text-white backdrop-blur-md border border-white/20 flex items-center justify-center hover:bg-stone-950 transition-colors shadow-lg"
                      >
                        {albumPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
                      </button>
                    </div>
                    <div className="mt-4 flex items-center justify-between gap-3">
                      <div>
                        <div className="text-sm font-semibold text-stone-900 dark:text-[#F4F3EE]">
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
                  </EditorialPlate>
                </div>

                {/* Middle Column: Cien Años de Soledad Folio + Cross-Domain Sculptural Card */}
                <div className="md:col-span-5 flex flex-col gap-5">
                  <EditorialPlate
                    tone="obsidian"
                    interactive
                    highlighted={isHighlighted('grid-explore-book')}
                    onClick={() => onNavigateToWandering('item-explore-macondo')}
                    className="min-h-[276px]"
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
                      <div className="sm:w-1/2 p-6 flex flex-col justify-between">
                        <div>
                          <div className="text-xs font-medium text-[#E29578]">
                            百年孤独 · 双语文献
                          </div>
                          <h3 className="mt-3 font-display text-2xl leading-snug font-semibold text-white">
                            {exploreCopy.bookCaption}
                          </h3>
                        </div>

                        <div className="mt-5 pt-3 border-t border-white/12 flex items-center justify-between text-xs text-stone-300">
                          <span>进入双语对照漫游</span>
                          <ChevronRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
                        </div>
                      </div>
                    </div>
                  </EditorialPlate>

                  <EditorialPlate
                    tone="sage"
                    interactive
                    highlighted={isHighlighted('grid-explore-cross')}
                    onClick={() => onNavigateToWandering('item-folder-linalg')}
                    artworkUrl={crossDomainImg}
                    artworkAlt="Intersecting sage clay planes with invariant brass eigenvector rod"
                    artworkMask="linear-gradient(to right, transparent 0%, transparent 45%, rgba(0,0,0,0.88) 62%, black 78%)"
                    artworkTransform="scale(1.1)"
                    artworkOrigin="58% 50%"
                    className="flex-1 p-7 min-h-[210px]"
                  >
                    <div className="flex flex-col justify-between h-full max-w-[60%]">
                      <div className="text-xs font-medium text-emerald-950/75 dark:text-emerald-300/90">
                        跨学科联结 · 数学与视觉
                      </div>
                      <div className="my-4">
                        <h3 className="text-lg font-semibold leading-snug text-stone-900 dark:text-[#F4F3EE]">
                          {exploreCopy.crossNoteTitle}
                        </h3>
                        <p className="mt-2 text-xs text-stone-600 dark:text-zinc-300/90 leading-[1.65]">
                          {exploreCopy.crossNoteDesc}
                        </p>
                      </div>
                      <div className="inline-flex items-center gap-1 text-xs font-medium text-stone-900 dark:text-[#F4F3EE]">
                        <span className="border-b border-transparent group-hover:border-current pb-[1px] transition-colors">
                          展开几何笔记
                        </span>
                        <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                      </div>
                    </div>
                  </EditorialPlate>
                </div>

                {/* Right Column: Emerging Curiosity + Nostalgia Photograph */}
                <div className="md:col-span-3 flex flex-col gap-5">
                  <EditorialPlate tone="ochre" className="p-6 flex flex-col justify-between min-h-[180px]">
                    <div className="text-xs font-medium text-[#B85435] dark:text-[#E28E6B]">
                      浮现中的好奇
                    </div>
                    <p className="my-4 text-sm font-medium leading-[1.65] text-stone-900 dark:text-[#F4F3EE]">
                      为什么有些定理读懂了却写不出来？主动提取与被动识别之间的落差。
                    </p>
                    <button
                      type="button"
                      onClick={() => onNavigateToWandering('item-spark-theorem')}
                      className="self-start text-xs font-semibold text-stone-900 dark:text-[#F4F3EE] hover:underline"
                    >
                      去桌面推演 →
                    </button>
                  </EditorialPlate>

                  <EditorialPlate
                    tone="slate"
                    interactive
                    onClick={() => onNavigateToWandering('item-explore-macondo')}
                    className="p-5 flex-1 flex flex-col justify-between"
                  >
                    <div className="aspect-square rounded-[14px] overflow-hidden ring-1 ring-stone-900/8 dark:ring-white/[0.08]">
                      <img
                        src={nostalgiaChairsImg}
                        alt="Two white garden chairs before banana leaves"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    </div>
                    <div className="mt-4">
                      <div className="text-sm font-semibold text-stone-900 dark:text-[#F4F3EE]">
                        {exploreCopy.nostalgiaCaption}
                      </div>
                      <div className="text-xs text-stone-500 dark:text-zinc-400 mt-0.5">
                        记忆场景 · 热带雨后双椅
                      </div>
                    </div>
                  </EditorialPlate>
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
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-6"
            >
              {/* Greeting & Cogito, ergo sum */}
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h1 className="font-display text-3xl md:text-[38px] font-semibold tracking-tight text-stone-900 dark:text-[#F4F3EE]">
                    Ceaser
                  </h1>
                  <p className="mt-1 font-display italic text-xl text-stone-700 dark:text-zinc-300">
                    {reflectCopy.motto}
                  </p>
                </div>
                <span className="text-xs text-stone-500 dark:text-zinc-400">
                  过去与当下 · 认知变化与自我理解
                </span>
              </div>

              {/* Reflection Instrument Bento */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                {/* Monthly Thinking Report */}
                <EditorialPlate
                  tone="celadon"
                  highlighted={isHighlighted('grid-reflect-report')}
                  className="lg:col-span-6 p-7 flex flex-col justify-between min-h-[236px]"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="text-xs font-medium text-emerald-950/75 dark:text-emerald-300/90">
                        月度思维报告 · {activeReport.label}
                      </div>
                      <h2 className="mt-1.5 font-display text-2xl font-semibold leading-snug text-stone-950 dark:text-[#F4F3EE]">
                        这个月的思维方式报告
                      </h2>
                    </div>

                    <button
                      type="button"
                      onClick={() => setHistoryOpen((v) => !v)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-stone-900/[0.06] dark:bg-white/[0.07] hover:bg-stone-900/[0.11] dark:hover:bg-white/[0.12] text-xs font-medium text-stone-900 dark:text-zinc-200 transition-colors whitespace-nowrap shrink-0"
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
                          className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors ${
                            monthIndex === idx
                              ? 'bg-stone-900 text-white dark:bg-[#F3F2EE] dark:text-[#0B0B0E]'
                              : 'bg-stone-900/[0.05] dark:bg-white/[0.06] text-stone-700 dark:text-zinc-300 hover:bg-stone-900/[0.1] dark:hover:bg-white/[0.12]'
                          }`}
                        >
                          {r.label}
                        </button>
                      ))}
                    </div>
                  )}

                  <div className="mt-4">
                    <div className="text-sm font-semibold text-stone-900 dark:text-[#F4F3EE]">
                      {activeReport.headline}
                    </div>
                    <p className="mt-1.5 text-xs text-stone-700 dark:text-zinc-300/90 leading-[1.65]">
                      {activeReport.summary}
                    </p>
                  </div>

                  <div className="mt-5 pt-4 border-t border-stone-900/10 dark:border-white/[0.08] flex flex-wrap items-end justify-between gap-4">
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
                        <span>在 Canvas 查看轨迹</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                      <span className="tabular-nums text-xs font-semibold tracking-wider text-[#B4261E] dark:text-[#E28E6B] shrink-0">
                        {activeReport.month}
                      </span>
                    </div>
                  </div>
                </EditorialPlate>

                {/* Top Right Cognitive Shift Pull Quote */}
                <EditorialPlate
                  tone="rosewood"
                  className="lg:col-span-6 p-7 flex flex-col justify-between"
                >
                  <div className="text-xs font-medium text-stone-600 dark:text-[#E28E6B]">
                    近期认知观察
                  </div>
                  <blockquote className="my-5 font-display text-xl md:text-[23px] leading-[1.6] font-medium text-[#2C1819] dark:text-[#F4F3EE]">
                    “{reflectCopy.shiftSummary}”
                  </blockquote>
                  <div className="pt-4 border-t border-stone-900/8 dark:border-white/[0.08] flex items-center justify-between text-xs text-stone-600 dark:text-zinc-400">
                    <span>沉淀自过去 30 天 Wandering 对话</span>
                    <button
                      type="button"
                      onClick={() => onNavigateToWandering('item-dialogue-leap')}
                      className="font-semibold text-stone-900 dark:text-[#F4F3EE] hover:underline whitespace-nowrap"
                    >
                      回看核心对话 →
                    </button>
                  </div>
                </EditorialPlate>

                {/* Bottom Left: 6 Months Ago vs Now (Coastal Image Card) */}
                <div
                  className={`lg:col-span-5 rounded-[22px] overflow-hidden relative min-h-[256px] border border-stone-900/10 dark:border-white/[0.1] shadow-[0_18px_40px_-18px_rgba(0,0,0,0.45)] flex flex-col justify-between p-6 text-white ${
                    isHighlighted('grid-reflect-compare')
                      ? 'ring-2 ring-[#D97757] ring-offset-4 ring-offset-[#F4F2EC] dark:ring-offset-[#070709]'
                      : ''
                  }`}
                >
                  <img
                    src={reflectionCoastImg}
                    alt="Coastal cliffs reflection horizon"
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/48 to-black/22"
                  />

                  <div className="relative z-10 flex items-center justify-between text-xs text-white/85">
                    <span>半年视角对照</span>
                    <button
                      type="button"
                      onClick={() => setCompareOpen((v) => !v)}
                      className="px-3 py-1 rounded-lg bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/15 text-white font-medium transition-colors"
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

                    <div className="mt-4 flex flex-wrap items-center gap-4">
                      <button
                        type="button"
                        onClick={() => onNavigateToWandering('item-note-abstract')}
                        className="inline-flex items-center gap-1 text-xs font-medium text-white/90 hover:text-white hover:underline whitespace-nowrap"
                      >
                        <span>整理对比草图</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onNavigateToCanvas('cn-abstract-now')}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#F2A98E] hover:text-white hover:underline whitespace-nowrap"
                      >
                        <span>查看 6 个月轨迹</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Bottom Right: Velvet Thoughts Editorial Card */}
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.992 }}
                  onClick={() => onNavigateToWandering('item-file-ream')}
                  className="lg:col-span-7 text-left rounded-[22px] overflow-hidden relative min-h-[256px] border border-stone-900/10 dark:border-white/[0.1] shadow-[0_18px_40px_-18px_rgba(0,0,0,0.45)] flex flex-col justify-end p-7 text-white group"
                >
                  <img
                    src={velvetThoughtsImg}
                    alt="Velvet Thoughts editorial still"
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-black/92 via-black/52 to-black/18"
                  />

                  <div className="relative z-10 max-w-xl">
                    <div className="text-xs font-medium text-stone-300">
                      深度阅读样本 · Velvet Thoughts
                    </div>
                    <h3 className="mt-1.5 font-display text-2xl font-semibold">
                      伊芙·古的思维模式
                    </h3>
                    <p className="mt-2 text-xs text-stone-200/90 leading-[1.65] line-clamp-2">
                      你可以翻看这一段——关于思维模式与认知重塑的随笔：在沉浸式学习与反复质疑之间，思考者如何保留直觉的温度。
                    </p>
                    <div className="mt-3.5 inline-flex items-center gap-1 text-xs font-medium text-[#F2A98E]">
                      <span className="border-b border-transparent group-hover:border-current pb-[1px] transition-colors">
                        打开相关阅读上下文
                      </span>
                      <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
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
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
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

        {/* Weekly Knowledge Delta Editorial Plate */}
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
