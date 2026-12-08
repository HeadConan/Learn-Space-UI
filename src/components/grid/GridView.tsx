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

  return (
    <div className="w-full h-full overflow-y-auto px-6 md:px-10 py-6">
      <div className="max-w-6xl mx-auto pb-12">
        {/* Top Orientation Control Row */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div
            role="tablist"
            aria-label="Grid 空间导向切换"
            className="inline-flex items-center gap-1 p-1 rounded-2xl bg-stone-900/6"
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
                    isActive ? 'text-stone-900' : 'text-stone-600 hover:text-stone-900'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="grid-orientation-pill"
                      transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                      className="absolute inset-0 rounded-xl bg-white shadow-sm"
                    />
                  )}
                  <Icon className="relative z-10 w-3.5 h-3.5 shrink-0" />
                  <span className="relative z-10">{item.label}</span>
                  {item.id === 'files' && (
                    <span className="relative z-10 font-mono-tabular text-[11px] text-stone-400">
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
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-stone-600 hover:text-stone-950 hover:bg-stone-900/6 transition-colors whitespace-nowrap shrink-0"
              >
                <BookText className="w-3.5 h-3.5 text-stone-500" />
                <span>Notes 笔记</span>
              </button>
            )}
            {onOpenArtifactWorkspace && (
              <button
                type="button"
                onClick={onOpenArtifactWorkspace}
                title="Artifact Workspace (Research Space)"
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-stone-600 hover:text-stone-950 hover:bg-stone-900/6 transition-colors whitespace-nowrap shrink-0"
              >
                <Layers className="w-3.5 h-3.5 text-stone-500" />
                <span>Artifact 空间</span>
              </button>
            )}
            {onOpenLiquidGlassMaterials && (
              <button
                type="button"
                onClick={onOpenLiquidGlassMaterials}
                title="在 Wandering 桌面仅高亮 Liquid Glass 资料与文件夹"
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-stone-600 hover:text-stone-950 hover:bg-stone-900/6 transition-colors whitespace-nowrap shrink-0"
              >
                <Library className="w-3.5 h-3.5 text-stone-500" />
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
                  <h1 className="font-display text-3xl md:text-4xl font-semibold tracking-tight text-stone-900">
                    Good Morning, <span className="italic font-normal">Ceaser</span>
                  </h1>
                  <p className="mt-1.5 text-xs text-stone-500">
                    Future · 目标推进模式 · 围绕当前达成节奏自动编排空间优先级
                  </p>
                </div>
              </div>

              {/* Asymmetric 12-Col Goal Bento */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                {/* Dominant Goal Hero Card (Red + Gold Progress from Draft Page 5) */}
                <div className="lg:col-span-7 rounded-[28px] overflow-hidden shadow-[0_14px_34px_-14px_rgba(28,25,23,0.16)] border border-stone-900/6 flex flex-col">
                  <div
                    onClick={() => setGoalExpanded((v) => !v)}
                    className="cursor-pointer bg-[#B9221F] text-white px-7 py-6 transition-colors hover:bg-[#AE1E1B]"
                  >
                    <div className="flex items-center justify-between gap-4 text-xs text-white/80">
                      <span>核心目标 · Future Horizon</span>
                      <span className="font-mono-tabular">Day 8 / 14</span>
                    </div>
                    <h2 className="mt-2 font-display text-2xl md:text-[28px] font-semibold tracking-tight text-balance">
                      两周之内让西语达到 B1 水平？
                    </h2>
                  </div>

                  <div className="bg-[#E8C536] text-stone-950 px-7 py-5 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between text-xs font-semibold">
                        <span>整体达成进度示意</span>
                        <span className="font-mono-tabular text-sm">64%</span>
                      </div>
                      <div className="mt-2.5 h-2.5 w-full rounded-full bg-stone-950/15 overflow-hidden">
                        <motion.div
                          initial={{ width: 0 }}
                          animate={{ width: '64%' }}
                          transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
                          className="h-full rounded-full bg-stone-950"
                        />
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
                          <div className="mt-4 pt-4 border-t border-stone-950/12 space-y-2.5">
                            {GOAL_MILESTONES.map((m) => (
                              <div key={m.label} className="flex items-center justify-between gap-4 text-xs">
                                <span className="font-medium text-stone-900">{m.label}</span>
                                <span className="font-mono-tabular font-semibold">{m.value}%</span>
                              </div>
                            ))}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    <div className="mt-4 flex items-center justify-between gap-3 pt-2">
                      <button
                        type="button"
                        onClick={() => setGoalExpanded((v) => !v)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-stone-900 hover:underline"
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
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-stone-950 text-white text-xs font-medium hover:bg-stone-800 transition-colors whitespace-nowrap shrink-0"
                      >
                        打开西语冲刺资料夹
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Upper Right Mint Companion Block */}
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.985 }}
                  onClick={() => onNavigateToWandering('item-course-cafe')}
                  className="lg:col-span-5 text-left rounded-[28px] bg-[#BDF8D0] hover:bg-[#B2F5C7] text-stone-900 p-7 border border-stone-900/6 shadow-[0_10px_28px_-14px_rgba(28,25,23,0.12)] transition-colors flex flex-col justify-between group"
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs font-medium text-emerald-950/75">
                      今日情境推进 · 即将在 Wandering 进行
                    </span>
                    <span className="w-8 h-8 rounded-full bg-stone-900/8 flex items-center justify-center group-hover:bg-stone-900 group-hover:text-white transition-colors">
                      <ArrowUpRight className="w-4 h-4" />
                    </span>
                  </div>

                  <div className="my-5">
                    <h3 className="font-display text-3xl font-semibold tracking-tight">
                      Café español
                    </h3>
                    <p className="mt-1.5 font-mono-tabular text-sm font-medium text-emerald-950/80">
                      17:30 -- 18:20
                    </p>
                  </div>

                  <p className="text-xs text-emerald-950/80 leading-relaxed">
                    进入马德里街角咖啡馆情境，结合虚拟式礼貌请求与点单听力反应训练。
                  </p>
                </motion.button>

                {/* Lower Left: Areas That Need Attention */}
                <div className="lg:col-span-6 rounded-[28px] bg-[#E3E2E0] text-stone-900 p-6 border border-stone-900/6 flex flex-col justify-between">
                  <div className="flex items-center justify-between gap-3 mb-3">
                    <h3 className="text-sm font-semibold tracking-tight text-stone-900">
                      Areas That Need Attention
                    </h3>
                    <span className="text-xs text-stone-500">点击展开诊断</span>
                  </div>

                  <div className="divide-y divide-stone-900/8">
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
                              <div className="text-sm font-semibold text-stone-900 group-hover:text-stone-700">
                                {area.title}
                              </div>
                              <div className="text-[11px] text-stone-500 mt-0.5">{area.meta}</div>
                            </div>
                            <ChevronRight
                              className={`w-4 h-4 text-stone-500 transition-transform shrink-0 ${
                                isOpen ? 'rotate-90 text-stone-900' : ''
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
                                  <p className="text-xs text-stone-700 leading-relaxed">
                                    {area.diagnosis}
                                  </p>
                                  <button
                                    type="button"
                                    onClick={() => onNavigateToWandering(area.targetWanderingId)}
                                    className="text-xs font-semibold text-stone-900 hover:underline whitespace-nowrap shrink-0"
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

                {/* Lower Right: Concrete Next Learning Slice (Periwinkle Blue from Page 5) */}
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.985 }}
                  onClick={() => onNavigateToWandering('item-practice-subjunctive')}
                  className="lg:col-span-6 text-left rounded-[28px] bg-[#A8C8FA] hover:bg-[#9BBFF8] text-[#112443] p-7 border border-stone-900/6 shadow-[0_10px_28px_-14px_rgba(28,25,23,0.12)] transition-colors flex flex-col justify-between group"
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs font-medium opacity-75">
                      下一步推荐切片 · 15 min 聚焦
                    </span>
                    <span className="w-8 h-8 rounded-full bg-stone-950/10 flex items-center justify-center group-hover:bg-stone-950 group-hover:text-white transition-colors">
                      <ArrowUpRight className="w-4 h-4" />
                    </span>
                  </div>

                  <h3 className="my-5 text-xl md:text-2xl font-semibold leading-snug tracking-tight text-balance">
                    学习虚拟式现在时、现在完成时和过去未完成时
                  </h3>

                  <div className="flex items-center justify-between text-xs font-medium opacity-85">
                    <span>已准备好 4 组咖啡馆语境辨析</span>
                    <span className="font-semibold group-hover:translate-x-0.5 transition-transform">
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
                  <h1 className="font-display text-3xl md:text-4xl font-semibold tracking-tight text-stone-900">
                    Ceaser,
                  </h1>
                  <p className="mt-1.5 text-lg md:text-xl font-medium text-stone-700">
                    {exploreCopy.whisper}
                  </p>
                </div>
                <span className="text-xs text-stone-500">
                  Open-ended · 语言风格跟随左下角 Global Agent 设定（
                  {agentTone === 'poetic' ? '诗意漫游' : '克制聚焦'}）
                </span>
              </div>

              {/* Magazine Collage Bento (Faithful to Page 5 Bottom) */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-stretch">
                {/* Left Column: Open Question Lavender + Music Album */}
                <div className="md:col-span-4 flex flex-col gap-5">
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.985 }}
                    onClick={() => onNavigateToWandering('item-dialogue-leap')}
                    className="text-left rounded-[26px] bg-[#C9C1EA] hover:bg-[#BFB5E6] text-[#1E1938] p-6 border border-stone-900/6 flex flex-col justify-between min-h-[180px] transition-colors group"
                  >
                    <div className="flex items-center justify-between text-xs opacity-75">
                      <span>智识挑衅 · 未完线程</span>
                      <ArrowUpRight className="w-4 h-4 opacity-70 group-hover:opacity-100" />
                    </div>
                    <p className="mt-4 text-[15px] font-semibold leading-relaxed">
                      {exploreCopy.leapQuestion}
                    </p>
                  </motion.button>

                  {/* Album Card */}
                  <div className="rounded-[26px] bg-white/85 border border-stone-900/8 p-4 shadow-sm flex flex-col justify-between flex-1">
                    <div className="relative aspect-square rounded-[18px] overflow-hidden bg-amber-100">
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
                        className="absolute bottom-3 right-3 w-10 h-10 rounded-full bg-stone-950/80 text-white backdrop-blur-md flex items-center justify-center hover:bg-stone-950 transition-colors shadow-lg"
                      >
                        {albumPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
                      </button>
                    </div>
                    <div className="mt-3.5 px-1 flex items-center justify-between gap-3">
                      <div>
                        <div className="text-sm font-semibold text-stone-900">
                          {exploreCopy.albumCaption}
                        </div>
                        <div className="text-xs text-stone-500 mt-0.5">
                          {albumPlaying ? '正在播放 · 加勒比夏夜律动' : '文化语境 · 听觉漫游'}
                        </div>
                      </div>
                      <Disc3
                        className={`w-4 h-4 text-stone-500 shrink-0 ${
                          albumPlaying ? 'animate-spin' : ''
                        }`}
                      />
                    </div>
                  </div>
                </div>

                {/* Middle Column: Tall Literary Card (Cien Años de Soledad) + Cross-Domain Mint */}
                <div className="md:col-span-5 flex flex-col gap-5">
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.985 }}
                    onClick={() => onNavigateToWandering('item-explore-macondo')}
                    className="text-left rounded-[26px] bg-[#24281E] text-stone-100 overflow-hidden border border-stone-900/10 shadow-md flex flex-col sm:flex-row items-stretch min-h-[270px] group"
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
                        <div className="flex items-center gap-1.5 text-[11px] text-amber-200/80">
                          <BookOpen className="w-3.5 h-3.5" />
                          <span>Cien Años de Soledad</span>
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
                    className="text-left rounded-[26px] bg-[#BDF8D0] hover:bg-[#B3F3C8] text-stone-900 p-6 border border-stone-900/6 flex-1 flex flex-col justify-between transition-colors group"
                  >
                    <div className="flex items-center justify-between text-xs text-emerald-950/75">
                      <span>跨界联想 · 数学与视觉</span>
                      <ArrowUpRight className="w-4 h-4 opacity-70 group-hover:opacity-100" />
                    </div>
                    <div className="mt-3">
                      <h3 className="text-lg font-semibold leading-snug">{exploreCopy.crossNoteTitle}</h3>
                      <p className="mt-1.5 text-xs text-emerald-950/80 leading-relaxed">
                        {exploreCopy.crossNoteDesc}
                      </p>
                    </div>
                  </motion.button>
                </div>

                {/* Right Column: Sand Spark + Nostalgia Photo Card */}
                <div className="md:col-span-3 flex flex-col gap-5">
                  <div className="rounded-[26px] bg-[#ECE0BC] text-stone-900 p-5 border border-stone-900/6 flex flex-col justify-between min-h-[156px]">
                    <div className="flex items-center gap-1.5 text-xs text-stone-600">
                      <Sparkles className="w-3.5 h-3.5 text-amber-700" />
                      <span>最近浮现的好奇</span>
                    </div>
                    <p className="mt-3 text-sm font-medium leading-relaxed">
                      为什么有些定理读懂了却写不出来？主动提取与被动识别之间的落差。
                    </p>
                    <button
                      type="button"
                      onClick={() => onNavigateToWandering('item-spark-theorem')}
                      className="mt-3 text-left text-xs font-semibold text-stone-900 hover:underline"
                    >
                      去桌面推演 →
                    </button>
                  </div>

                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.985 }}
                    onClick={() => onNavigateToWandering('item-explore-macondo')}
                    className="text-left rounded-[26px] bg-white/85 border border-stone-900/8 p-3.5 shadow-sm flex-1 flex flex-col justify-between group"
                  >
                    <div className="aspect-square rounded-[18px] overflow-hidden bg-stone-200">
                      <img
                        src="/src/assets/images/grid_nostalgia_chairs_1796017422181.jpg"
                        alt="Two white garden chairs before banana leaves"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    </div>
                    <div className="mt-3 px-1">
                      <div className="text-sm font-semibold text-stone-900">
                        {exploreCopy.nostalgiaCaption}
                      </div>
                      <div className="text-xs text-stone-500 mt-0.5">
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
                  <h1 className="font-display text-3xl md:text-4xl font-semibold tracking-tight text-stone-900">
                    Ceaser
                  </h1>
                  <p className="mt-1 font-display italic text-xl text-stone-700">
                    {reflectCopy.motto}
                  </p>
                </div>
                <span className="text-xs text-stone-500">
                  Past → Present · 认知变化与自我理解
                </span>
              </div>

              {/* Reflection Bento (Faithful to Page 6 Top) */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
                {/* Monthly Thinking Report (Mint Green) */}
                <div className="lg:col-span-6 rounded-[28px] bg-[#BDF8D0] text-stone-900 p-7 border border-stone-900/6 flex flex-col justify-between min-h-[220px]">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="text-xs font-medium text-emerald-950/70">
                        月度思维方式报告
                      </div>
                      <h2 className="mt-1.5 font-display text-2xl font-semibold leading-snug">
                        这个月的思维方式报告
                      </h2>
                    </div>

                    <button
                      type="button"
                      onClick={() => setHistoryOpen((v) => !v)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-stone-900/8 hover:bg-stone-900/14 text-xs font-medium text-stone-900 transition-colors whitespace-nowrap shrink-0"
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
                              ? 'bg-stone-900 text-white'
                              : 'bg-white/60 text-stone-700 hover:bg-white'
                          }`}
                        >
                          {r.label}
                        </button>
                      ))}
                    </div>
                  )}

                  <div className="mt-4">
                    <div className="text-sm font-semibold text-stone-900">
                      {activeReport.headline}
                    </div>
                    <p className="mt-1 text-xs text-emerald-950/80 leading-relaxed">
                      {activeReport.summary}
                    </p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-stone-950/10 flex flex-wrap items-end justify-between gap-4">
                    <ul className="space-y-1 text-xs text-emerald-950/85">
                      {activeReport.highlights.slice(0, 2).map((h) => (
                        <li key={h}>· {h}</li>
                      ))}
                    </ul>
                    <div className="flex items-center gap-3 shrink-0">
                      <button
                        type="button"
                        onClick={() => onNavigateToCanvas('cn-abstract-now')}
                        className="inline-flex items-center gap-1 text-xs font-medium text-emerald-950 hover:underline whitespace-nowrap"
                      >
                        <span>在 Canvas 查看 6 个月轨迹</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                      <span className="font-mono-tabular text-sm font-bold tracking-wider text-[#B4261E] shrink-0">
                        {activeReport.month}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Top Right Cognitive Shift Card (Muted Taupe-Plum) */}
                <div className="lg:col-span-6 rounded-[28px] bg-[#BE9C9E] text-[#2A1718] p-7 border border-stone-900/6 flex flex-col justify-between">
                  <div className="text-xs font-medium opacity-75">
                    认知微变迁 · 近期观察
                  </div>
                  <blockquote className="my-4 font-display text-xl md:text-2xl leading-relaxed font-medium">
                    “{reflectCopy.shiftSummary}”
                  </blockquote>
                  <div className="flex items-center justify-between text-xs opacity-80">
                    <span>沉淀自过去 30 天 Wandering 对话</span>
                    <button
                      type="button"
                      onClick={() => onNavigateToWandering('item-dialogue-leap')}
                      className="font-semibold hover:underline"
                    >
                      回看核心对话 →
                    </button>
                  </div>
                </div>

                {/* Bottom Left: 6 Months Ago vs Now (Coastal Image Card) */}
                <div className="lg:col-span-5 rounded-[28px] overflow-hidden relative min-h-[240px] border border-stone-900/8 shadow-md flex flex-col justify-between p-6 text-white">
                  <img
                    src="/src/assets/images/grid_reflection_coast_1796017422995.jpg"
                    alt="Coastal cliffs reflection horizon"
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 w-full h-full object-cover"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-stone-950/85 via-stone-950/45 to-stone-950/30"
                  />

                  <div className="relative z-10 flex items-center justify-between text-xs text-white/80">
                    <span>时间对照 · 6 个月跨度</span>
                    <button
                      type="button"
                      onClick={() => setCompareOpen((v) => !v)}
                      className="px-3 py-1 rounded-full bg-white/18 hover:bg-white/28 backdrop-blur-md text-white font-medium transition-colors"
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
                            <p className="font-medium text-amber-200">{reflectCopy.nowView}</p>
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
                        className="inline-flex items-center gap-1 text-xs font-medium text-amber-200 hover:text-amber-100 hover:underline whitespace-nowrap"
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
                  className="lg:col-span-7 text-left rounded-[28px] overflow-hidden relative min-h-[240px] border border-stone-900/10 shadow-md flex flex-col justify-end p-7 text-white group"
                >
                  <img
                    src="/src/assets/images/grid_velvet_thoughts_1796017422742.jpg"
                    alt="Velvet Thoughts editorial still"
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-stone-950/92 via-stone-950/50 to-stone-950/20"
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
                    <div className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-amber-200">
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
