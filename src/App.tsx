import React, { useCallback, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  RotateCcw,
  Send,
  X,
  Search,
  Sparkles,
} from 'lucide-react';
import {
  INITIAL_ONBOARDING_ITEMS,
  ANNOTATION_PALETTE,
  type OnboardingItem,
  type VisualScheme,
  type FolderChildFile,
  type PdfAnnotation,
} from './data/onboardingItems';
import { type GridOrientation } from './data/gridContent';
import {
  INITIAL_WEEKLY_TRAJECTORY,
  WANDERING_ID_TO_TRAJECTORY,
  type TrajectoryConceptRecord,
} from './data/trajectoryLog';
import { useJellyPhysics, type BodyRect } from './components/onboarding/useJellyPhysics';
import { OnboardingCard } from './components/onboarding/OnboardingCard';
import { LeftRail, type RailFilterMode, type AgentTone } from './components/onboarding/LeftRail';
import { WanderingWorkspace } from './components/wandering/WanderingWorkspace';
import { ViewSwitchCapsule, type LearnSpaceView } from './components/onboarding/ViewSwitchCapsule';
import { CanvasStageStub } from './components/onboarding/ViewStageStubs';
import { GridView } from './components/grid/GridView';

const SPARK_PALETTE = [
  { bg: '#F7D08A', text: '#3A2606', muted: 'rgba(58, 38, 6, 0.72)' },
  { bg: '#C6D4FF', text: '#162148', muted: 'rgba(22, 33, 72, 0.72)' },
  { bg: '#BFEAD2', text: '#113322', muted: 'rgba(17, 51, 34, 0.72)' },
  { bg: '#F6C1DA', text: '#3F1429', muted: 'rgba(63, 20, 41, 0.72)' },
];

export default function App() {
  const [activeView, setActiveView] = useState<LearnSpaceView>('wandering');
  const [gridOrientation, setGridOrientation] = useState<GridOrientation>('goal');
  const [items, setItems] = useState<OnboardingItem[]>(INITIAL_ONBOARDING_ITEMS);
  const [scheme, setScheme] = useState<VisualScheme>('gouache');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [expandedFolderId, setExpandedFolderId] = useState<string | null>(null);
  const [filterMode, setFilterMode] = useState<RailFilterMode>('all');
  const [agentTone, setAgentTone] = useState<AgentTone>('poetic');
  const [trajectory, setTrajectory] = useState<TrajectoryConceptRecord[]>(
    INITIAL_WEEKLY_TRAJECTORY
  );

  // Search bar state
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  // Quick thought capture ("在想些什么？")
  const [thoughtOpen, setThoughtOpen] = useState(false);
  const [thoughtText, setThoughtText] = useState('');
  const thoughtInputRef = useRef<HTMLInputElement | null>(null);

  // Double-click Workspace Entry Preview
  const [workspaceEntry, setWorkspaceEntry] = useState<{
    item: OnboardingItem;
    subfile?: FolderChildFile;
    rect: BodyRect | null;
  } | null>(null);

  // Real PDF annotations synced bi-directionally with Wandering desktop fragment cards
  const [pdfAnnotations, setPdfAnnotations] = useState<PdfAnnotation[]>([]);
  const pendingPulseIdsRef = useRef<string[]>([]);

  const stageRef = useRef<HTMLDivElement | null>(null);

  const recordWanderingInteraction = useCallback((itemId: string) => {
    const trajId = WANDERING_ID_TO_TRAJECTORY[itemId];
    setTrajectory((prev) =>
      prev.map((rec) =>
        rec.id === trajId || rec.targetWanderingId === itemId
          ? { ...rec, wanderingCount: rec.wanderingCount + 1 }
          : rec
      )
    );
  }, []);

  const handleViewChange = useCallback((nextView: LearnSpaceView) => {
    setActiveView(nextView);
    if (nextView === 'canvas') {
      setTrajectory((prev) =>
        prev.map((rec, idx) =>
          idx === 1 ? { ...rec, canvasCount: rec.canvasCount + 1 } : rec
        )
      );
    }
  }, []);

  const handleSingleClick = useCallback(
    (id: string) => {
      setSelectedId(id);
      recordWanderingInteraction(id);
      const target = items.find((i) => i.id === id);
      if (target?.kind === 'glass-folder') {
        setExpandedFolderId((prev) => (prev === id ? null : id));
      } else {
        setExpandedFolderId(null);
      }
    },
    [items, recordWanderingInteraction]
  );

  const handleDoubleClick = useCallback(
    (id: string, rect: BodyRect) => {
      const target = items.find((i) => i.id === id);
      if (!target) return;
      recordWanderingInteraction(id);
      setExpandedFolderId(null);
      setWorkspaceEntry({ item: target, rect });
    },
    [items, recordWanderingInteraction]
  );

  const {
    draggingId,
    registerCardRef,
    handlePointerDown,
    handlePointerMove,
    handlePointerUp,
    triggerTidyArrange,
    getBodyRect,
    pulseItem,
  } = useJellyPhysics({
    items,
    stageRef,
    onSingleClick: handleSingleClick,
    onDoubleClick: handleDoubleClick,
  });

  const handleNavigateToWandering = useCallback(
    (targetItemId?: string) => {
      setFilterMode('all');
      setExpandedFolderId(null);
      setActiveView('wandering');
      if (targetItemId) {
        setSelectedId(targetItemId);
        window.setTimeout(() => {
          pulseItem(targetItemId);
        }, 260);
      }
    },
    [pulseItem]
  );

  const handleOpenWorkspaceDirect = useCallback(
    (item: OnboardingItem, subfile?: FolderChildFile) => {
      const rect = getBodyRect(item.id);
      recordWanderingInteraction(item.id);
      setExpandedFolderId(null);
      setWorkspaceEntry({ item, subfile, rect });
    },
    [getBodyRect, recordWanderingInteraction]
  );

  const handleCrystallizeToCanvas = useCallback(
    (itemId: string, summaryTitle: string, nodeCount: number) => {
      const trajId = WANDERING_ID_TO_TRAJECTORY[itemId];
      setTrajectory((prev) => {
        const matched = prev.some(
          (r) => r.id === trajId || r.targetWanderingId === itemId
        );
        if (matched) {
          return prev.map((rec) =>
            rec.id === trajId || rec.targetWanderingId === itemId
              ? {
                  ...rec,
                  source: 'both',
                  canvasCount: rec.canvasCount + 1,
                  recentAction: `将「${summaryTitle}」等 ${nodeCount} 个外部化节点沉淀至 Canvas`,
                }
              : rec
          );
        }
        return [
          {
            id: `traj-cryst-${Date.now()}`,
            concept: summaryTitle,
            source: 'both',
            wanderingCount: 1,
            canvasCount: 2,
            recentAction: `从 Wandering 外部化画布沉淀 ${nodeCount} 个关联节点至 Canvas`,
            targetWanderingId: itemId,
          },
          ...prev,
        ];
      });
    },
    []
  );

  const handleOpenThoughtCapture = useCallback(() => {
    setThoughtOpen(true);
    setTimeout(() => {
      thoughtInputRef.current?.focus();
    }, 60);
  }, []);

  const handleLaunchThoughtSpark = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      const trimmed = thoughtText.trim();
      if (!trimmed) return;

      const palette = SPARK_PALETTE[items.length % SPARK_PALETTE.length];
      const newSpark: OnboardingItem = {
        id: `spark-live-${Date.now()}`,
        kind: 'thought-spark',
        materialLayer: 'topic-surface',
        title: trimmed,
        subtitle:
          agentTone === 'poetic'
            ? '刚飘进桌面的念头 · 可拖靠任意资料建立联系'
            : '即时捕获的思考碎片 · 双击展开探讨',
        metaLine: '即兴念头 · 刚刚',
        homeX: 540 + (Math.random() - 0.5) * 240,
        homeY: 260 + (Math.random() - 0.5) * 140,
        w: 224,
        h: 132,
        mass: 0.85,
        blockBg: palette.bg,
        blockText: palette.text,
        blockMuted: palette.muted,
        companionPrompt: `围绕你刚刚记下的「${trimmed}」，想从具体例子出发，还是先关联桌面上的某份材料？`,
        activities: ['延展智识对话', '关联已有文件夹资料', '沉淀为 Canvas 问题'],
      };

      setItems((prev) => [...prev, newSpark]);
      setTrajectory((prev) => [
        {
          id: `traj-${newSpark.id}`,
          concept: trimmed,
          source: 'wandering',
          wanderingCount: 2,
          canvasCount: 0,
          recentAction: `刚刚在 Wandering 桌面抛出新念头「${trimmed}」`,
          targetWanderingId: newSpark.id,
        },
        ...prev,
      ]);
      setThoughtText('');
      setThoughtOpen(false);
    },
    [thoughtText, items.length, agentTone]
  );

  const handleAddPdfAnnotation = useCallback(
    (input: Omit<PdfAnnotation, 'id' | 'createdAt'>) => {
      const id = `ann-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const created: PdfAnnotation = {
        ...input,
        id,
        createdAt: '刚刚',
      };
      setPdfAnnotations((prev) => [...prev, created]);

      const palette = ANNOTATION_PALETTE[created.color];
      const fragId = `pdf-frag-${id}`;
      const isNote = created.kind === 'sticky-note';
      const titleSource = isNote
        ? created.noteText?.trim() || created.excerpt
        : created.excerpt;
      const fragTitle =
        titleSource.length > 34 ? `${titleSource.slice(0, 34)}…` : titleSource;

      const slotIndex = pdfAnnotations.length;
      const col = slotIndex % 3;
      const row = Math.floor(slotIndex / 3) % 3;

      const fragCard: OnboardingItem = {
        id: fragId,
        kind: 'thought-spark',
        materialLayer: 'topic-surface',
        title: fragTitle,
        subtitle: isNote
          ? `PDF 便签 · ${created.docLabel} p.${created.pageNumber}`
          : `PDF 高亮摘录 · ${created.docLabel} p.${created.pageNumber}`,
        metaLine: `${isNote ? 'PDF 便签' : 'PDF 高亮'} · p.${created.pageNumber}`,
        quote: isNote && created.excerpt ? `“${created.excerpt}”` : undefined,
        homeX: 760 + col * 145,
        homeY: 46 + row * 155,
        w: 220,
        h: isNote && created.excerpt ? 156 : 134,
        mass: 0.85,
        blockBg: palette.bg,
        blockText: palette.text,
        blockMuted: palette.muted,
        sourceDocId: created.docId.startsWith('upload:') ? undefined : created.docId,
        sourcePage: created.pageNumber,
        sourceAnnotationId: id,
        companionPrompt: `围绕你在《${created.docLabel}》第 ${created.pageNumber} 页标注的片段：「${titleSource}」，想顺着哪条思路继续深挖？`,
        activities: ['回到原文献页码', '展开 Global Agent 追问', '沉淀至 Canvas'],
      };

      setItems((prev) => [...prev, fragCard]);
      pendingPulseIdsRef.current = [...pendingPulseIdsRef.current, fragId];

      setTrajectory((prev) => [
        {
          id: `traj-${fragId}`,
          concept: fragTitle,
          source: 'wandering',
          wanderingCount: 1,
          canvasCount: 0,
          recentAction: `在《${created.docLabel}》p.${created.pageNumber} 添加${
            isNote ? '便签' : '高亮'
          }并同步碎片卡片`,
          targetWanderingId: fragId,
        },
        ...prev,
      ]);
    },
    [pdfAnnotations.length]
  );

  const handleUpdatePdfAnnotation = useCallback(
    (annotationId: string, noteText: string) => {
      setPdfAnnotations((prev) =>
        prev.map((a) => (a.id === annotationId ? { ...a, noteText } : a))
      );
      const fragTitle =
        noteText.length > 34 ? `${noteText.slice(0, 34)}…` : noteText;
      setItems((prev) =>
        prev.map((card) =>
          card.sourceAnnotationId === annotationId
            ? { ...card, title: fragTitle }
            : card
        )
      );
    },
    []
  );

  const handleDeletePdfAnnotation = useCallback((annotationId: string) => {
    setPdfAnnotations((prev) => prev.filter((a) => a.id !== annotationId));
    setItems((prev) =>
      prev.filter((card) => card.sourceAnnotationId !== annotationId)
    );
  }, []);

  const dimmedIds = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const set = new Set<string>();
    items.forEach((item) => {
      let match = true;
      if (filterMode === 'glass-only' && item.materialLayer !== 'liquid-glass') {
        match = false;
      }
      if (
        filterMode === 'priority' &&
        item.kind !== 'course-session' &&
        item.kind !== 'glass-folder' &&
        item.kind !== 'glass-file'
      ) {
        match = false;
      }
      if (q) {
        const hay = `${item.title} ${item.subtitle} ${item.metaLine}`.toLowerCase();
        if (!hay.includes(q)) match = false;
      }
      if (!match) set.add(item.id);
    });
    return set;
  }, [items, filterMode, searchQuery]);

  const viewTitle =
    activeView === 'wandering'
      ? 'Wandering Onboarding 空间桌面'
      : activeView === 'grid'
        ? 'Grid View 空间概览'
        : 'Canvas View 认知轨迹';

  return (
    <div className="h-screen w-screen flex studio-ambient-bg overflow-hidden text-stone-900">
      {/* Persistent Slim Left Rail */}
      <LeftRail
        activeView={activeView}
        onChangeView={handleViewChange}
        filterMode={filterMode}
        onToggleFilter={setFilterMode}
        onFocusQuickThought={handleOpenThoughtCapture}
        onToggleSearch={() => setSearchOpen((v) => !v)}
        searchOpen={searchOpen}
        agentTone={agentTone}
        onChangeAgentTone={setAgentTone}
        scheme={scheme}
        onChangeScheme={setScheme}
      />

      {/* Main Learn Space Column */}
      <div className="flex-1 h-full flex flex-col min-w-0 relative">
        {/* Clean Single-Row Prototype Top Bar */}
        <header className="relative z-20 h-14 px-6 flex items-center justify-between gap-6 border-b border-stone-900/6 bg-white/35 backdrop-blur-md shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <span className="font-display text-[17px] font-semibold tracking-tight text-stone-900 whitespace-nowrap shrink-0">
              Learn Space
            </span>
            <span aria-hidden="true" className="text-stone-400">
              /
            </span>
            <span className="text-xs font-medium text-stone-600 whitespace-nowrap shrink-0">
              {viewTitle}
            </span>
            {activeView === 'wandering' && (
              <>
                <span aria-hidden="true" className="hidden lg:inline text-stone-300">
                  ·
                </span>
                <span className="hidden lg:inline text-xs text-stone-500 truncate">
                  拖拽触发果冻碰撞 · 单击文件夹展开 · 双击任意块潜入
                </span>
              </>
            )}
          </div>

          {activeView === 'wandering' && (
            <div className="flex items-center gap-3 shrink-0">
              {/* Inline Search Input when Rail Search is toggled */}
              <AnimatePresence>
                {searchOpen && (
                  <motion.div
                    initial={{ width: 0, opacity: 0 }}
                    animate={{ width: 200, opacity: 1 }}
                    exit={{ width: 0, opacity: 0 }}
                    className="overflow-hidden"
                  >
                    <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white/80 border border-stone-900/10">
                      <Search className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="筛选桌面组块..."
                        className="w-full bg-transparent text-xs text-stone-800 placeholder:text-stone-400 focus:outline-none"
                      />
                      {searchQuery && (
                        <button
                          type="button"
                          onClick={() => setSearchQuery('')}
                          className="text-stone-400 hover:text-stone-700"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <button
                type="button"
                onClick={() => {
                  const reamItem =
                    items.find((i) => i.id === 'item-file-ream') || items[0];
                  if (reamItem) handleOpenWorkspaceDirect(reamItem);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium text-stone-800 bg-white/85 hover:bg-white border border-stone-900/12 transition-colors whitespace-nowrap shrink-0"
              >
                PDF 阅读原型
              </button>

              <button
                type="button"
                onClick={() => {
                  setExpandedFolderId(null);
                  triggerTidyArrange();
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium text-stone-700 bg-white/75 hover:bg-white border border-stone-900/10 transition-colors whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                整理桌面
              </button>
            </div>
          )}
        </header>

        {/* Spatial View Stage */}
        <main
          ref={stageRef}
          onClick={(e) => {
            if (e.target === stageRef.current) {
              setSelectedId(null);
              setExpandedFolderId(null);
            }
          }}
          className="relative flex-1 w-full h-full overflow-hidden"
        >
          {/* Persistent Floating Switching Capsule (Dot -> Capsule on Hover) */}
          <div className="absolute top-5 right-6 z-40">
            <ViewSwitchCapsule activeView={activeView} onChangeView={handleViewChange} />
          </div>

          <AnimatePresence mode="wait">
            {activeView === 'wandering' ? (
              <motion.div
                key="view-wandering"
                initial={{ opacity: 0, scale: 0.985 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.985 }}
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                className="absolute inset-0"
                onClick={(e) => {
                  if (e.target === e.currentTarget) {
                    setSelectedId(null);
                    setExpandedFolderId(null);
                  }
                }}
              >
                {/* Active filter notice if user enabled Rail filter */}
                {filterMode !== 'all' && (
                  <div className="absolute top-4 left-6 z-30 flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/85 backdrop-blur-md border border-stone-900/10 text-xs text-stone-700 shadow-sm">
                    <span>
                      {filterMode === 'glass-only'
                        ? '已聚焦：Liquid Glass 文件与文件夹'
                        : '已聚焦：课程焦点与资料层'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setFilterMode('all')}
                      className="text-stone-900 font-semibold hover:underline"
                    >
                      显示全部
                    </button>
                  </div>
                )}

                {/* Physics-Driven Learning Objects (8 Types across Liquid Glass + Topic Surface) */}
                {items.map((item) => (
                  <OnboardingCard
                    key={item.id}
                    item={item}
                    scheme={scheme}
                    isSelected={selectedId === item.id}
                    isDragging={draggingId === item.id}
                    isDimmed={dimmedIds.has(item.id)}
                    isFolderExpanded={expandedFolderId === item.id}
                    registerRef={registerCardRef}
                    onPointerDown={handlePointerDown}
                    onPointerMove={handlePointerMove}
                    onPointerUp={handlePointerUp}
                    onToggleFolder={(folderId) => {
                      setSelectedId(folderId);
                      setExpandedFolderId((prev) => (prev === folderId ? null : folderId));
                    }}
                    onOpenWorkspace={handleOpenWorkspaceDirect}
                  />
                ))}

                {/* Spatial Anchor: Bottom-Right "在想些什么？" Quick Thought Launcher */}
                <div className="absolute bottom-6 right-6 z-30 flex items-end justify-end">
                  <AnimatePresence mode="wait">
                    {!thoughtOpen ? (
                      <motion.button
                        key="thought-capsule"
                        type="button"
                        initial={{ opacity: 0, scale: 0.92 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.92 }}
                        whileHover={{ scale: 1.03 }}
                        whileTap={{ scale: 0.96 }}
                        onClick={handleOpenThoughtCapture}
                        className="bg-stone-900 text-stone-50 rounded-[20px] px-3.5 py-4 shadow-xl hover:bg-stone-800 transition-colors flex flex-col items-center gap-2"
                        title="点击记下此刻的灵感，并投入物理桌面"
                      >
                        <Sparkles className="w-4 h-4 text-amber-300" />
                        <span
                          className="text-xs font-medium tracking-widest"
                          style={{ writingMode: 'vertical-rl' }}
                        >
                          在想些什么？
                        </span>
                      </motion.button>
                    ) : (
                      <motion.form
                        key="thought-form"
                        onSubmit={handleLaunchThoughtSpark}
                        initial={{ opacity: 0, width: 160, scale: 0.94 }}
                        animate={{ opacity: 1, width: 340, scale: 1 }}
                        exit={{ opacity: 0, width: 160, scale: 0.94 }}
                        transition={{ type: 'spring', stiffness: 380, damping: 28 }}
                        className="bg-stone-900 text-white rounded-[22px] p-2.5 pl-4 shadow-2xl flex items-center gap-2 border border-white/15"
                      >
                        <input
                          ref={thoughtInputRef}
                          type="text"
                          value={thoughtText}
                          onChange={(e) => setThoughtText(e.target.value)}
                          placeholder="抛入一个念头，试试碰撞..."
                          className="flex-1 bg-transparent text-xs text-white placeholder:text-stone-400 focus:outline-none min-w-0"
                        />
                        <button
                          type="submit"
                          disabled={!thoughtText.trim()}
                          className="w-8 h-8 rounded-xl bg-amber-300 text-stone-950 flex items-center justify-center hover:bg-amber-200 disabled:opacity-40 transition-colors shrink-0"
                          title="投放到桌面"
                        >
                          <Send className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setThoughtOpen(false)}
                          className="w-8 h-8 rounded-xl text-stone-400 hover:text-white hover:bg-white/10 flex items-center justify-center transition-colors shrink-0"
                          title="收起"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </motion.form>
                    )}
                  </AnimatePresence>
                </div>
              </motion.div>
            ) : activeView === 'grid' ? (
              <motion.div
                key="view-grid"
                initial={{ opacity: 0, scale: 1.015 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 1.015 }}
                transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                className="absolute inset-0"
              >
                <GridView
                  agentTone={agentTone}
                  orientation={gridOrientation}
                  trajectory={trajectory}
                  onChangeOrientation={setGridOrientation}
                  onNavigateToWandering={handleNavigateToWandering}
                />
              </motion.div>
            ) : (
              <motion.div
                key="view-canvas"
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                className="absolute inset-0"
              >
                <CanvasStageStub
                  onReturnToWandering={() => setActiveView('wandering')}
                />
              </motion.div>
            )}
          </AnimatePresence>
          {/* Double-Click Zoom Dive: Full Wandering Active Workspace inside Stage */}
          <AnimatePresence>
            {activeView === 'wandering' && workspaceEntry && (
              <WanderingWorkspace
                key={`${workspaceEntry.item.id}-${workspaceEntry.subfile?.id || 'main'}`}
                item={workspaceEntry.item}
                subfile={workspaceEntry.subfile}
                originRect={workspaceEntry.rect}
                scheme={scheme}
                agentTone={agentTone}
                annotations={pdfAnnotations}
                onAddAnnotation={handleAddPdfAnnotation}
                onUpdateAnnotation={handleUpdatePdfAnnotation}
                onDeleteAnnotation={handleDeletePdfAnnotation}
                onClose={() => {
                  setWorkspaceEntry(null);
                  const toPulse = [...pendingPulseIdsRef.current];
                  pendingPulseIdsRef.current = [];
                  if (toPulse.length > 0) {
                    window.setTimeout(() => {
                      toPulse.forEach((fid) => pulseItem(fid));
                    }, 240);
                  }
                }}
                onCrystallizeToCanvas={handleCrystallizeToCanvas}
              />
            )}
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
