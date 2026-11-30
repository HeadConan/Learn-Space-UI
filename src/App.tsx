import React, { useCallback, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  RotateCcw,
  Send,
  X,
  LayoutGrid,
  Waypoints,
  Search,
  Sparkles,
} from 'lucide-react';
import {
  INITIAL_ONBOARDING_ITEMS,
  type OnboardingItem,
  type VisualScheme,
  type FolderChildFile,
} from './data/onboardingItems';
import { useJellyPhysics, type BodyRect } from './components/onboarding/useJellyPhysics';
import { OnboardingCard } from './components/onboarding/OnboardingCard';
import { LeftRail, type RailFilterMode, type AgentTone } from './components/onboarding/LeftRail';
import { WorkspaceEntryPreview } from './components/onboarding/WorkspaceEntryPreview';
import { PerspectivePreviewModal } from './components/onboarding/PerspectivePreviewModal';

const SPARK_PALETTE = [
  { bg: '#F7D08A', text: '#3A2606', muted: 'rgba(58, 38, 6, 0.72)' },
  { bg: '#C6D4FF', text: '#162148', muted: 'rgba(22, 33, 72, 0.72)' },
  { bg: '#BFEAD2', text: '#113322', muted: 'rgba(17, 51, 34, 0.72)' },
  { bg: '#F6C1DA', text: '#3F1429', muted: 'rgba(63, 20, 41, 0.72)' },
];

export default function App() {
  const [items, setItems] = useState<OnboardingItem[]>(INITIAL_ONBOARDING_ITEMS);
  const [scheme, setScheme] = useState<VisualScheme>('gouache');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [expandedFolderId, setExpandedFolderId] = useState<string | null>(null);
  const [filterMode, setFilterMode] = useState<RailFilterMode>('all');
  const [agentTone, setAgentTone] = useState<AgentTone>('poetic');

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

  // Perspective Switcher Modal
  const [perspectiveTarget, setPerspectiveTarget] = useState<'grid' | 'canvas' | null>(null);

  const stageRef = useRef<HTMLDivElement | null>(null);

  const handleSingleClick = useCallback(
    (id: string) => {
      setSelectedId(id);
      const target = items.find((i) => i.id === id);
      if (target?.kind === 'glass-folder') {
        setExpandedFolderId((prev) => (prev === id ? null : id));
      } else {
        setExpandedFolderId(null);
      }
    },
    [items]
  );

  const handleDoubleClick = useCallback(
    (id: string, rect: BodyRect) => {
      const target = items.find((i) => i.id === id);
      if (!target) return;
      setExpandedFolderId(null);
      setWorkspaceEntry({ item: target, rect });
    },
    [items]
  );

  const {
    draggingId,
    registerCardRef,
    handlePointerDown,
    handlePointerMove,
    handlePointerUp,
    triggerTidyArrange,
    getBodyRect,
  } = useJellyPhysics({
    items,
    stageRef,
    onSingleClick: handleSingleClick,
    onDoubleClick: handleDoubleClick,
  });

  const handleOpenWorkspaceDirect = useCallback(
    (item: OnboardingItem, subfile?: FolderChildFile) => {
      const rect = getBodyRect(item.id);
      setExpandedFolderId(null);
      setWorkspaceEntry({ item, subfile, rect });
    },
    [getBodyRect]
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
      setThoughtText('');
      setThoughtOpen(false);
    },
    [thoughtText, items.length, agentTone]
  );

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

  return (
    <div className="h-screen w-screen flex studio-ambient-bg overflow-hidden text-stone-900">
      {/* Persistent Slim Left Rail */}
      <LeftRail
        filterMode={filterMode}
        onToggleFilter={setFilterMode}
        onFocusQuickThought={handleOpenThoughtCapture}
        onToggleSearch={() => setSearchOpen((v) => !v)}
        searchOpen={searchOpen}
        onOpenPerspective={(t) => setPerspectiveTarget(t)}
        agentTone={agentTone}
        onChangeAgentTone={setAgentTone}
      />

      {/* Main Onboarding Workspace Column */}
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
              Wandering Onboarding 空间桌面
            </span>
            <span
              aria-hidden="true"
              className="hidden lg:inline text-stone-300"
            >
              ·
            </span>
            <span className="hidden lg:inline text-xs text-stone-500 truncate">
              拖拽触发果冻碰撞 · 单击文件夹展开 · 双击任意块潜入
            </span>
          </div>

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

            {/* Dual Visual Scheme Segmented Switcher */}
            <div
              role="tablist"
              aria-label="桌面视觉方案切换"
              className="flex items-center gap-1 p-1 rounded-xl bg-stone-900/6"
            >
              <button
                type="button"
                role="tab"
                aria-selected={scheme === 'blocks'}
                onClick={() => setScheme('blocks')}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  scheme === 'blocks'
                    ? 'bg-white text-stone-900 shadow-sm'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                方案一 · 色块
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={scheme === 'gouache'}
                onClick={() => setScheme('gouache')}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  scheme === 'gouache'
                    ? 'bg-white text-stone-900 shadow-sm'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                方案二 · Wax Pastel & Gouache
              </button>
            </div>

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
        </header>

        {/* Interactive Jelly Physics Spatial Stage */}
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

          {/* Spatial Anchor 1: Top-Right "切换视角的地方" */}
          <div className="liquid-glass-surface absolute top-5 right-6 z-20 rounded-[22px] p-3.5 w-44 flex flex-col gap-2">
            <div className="text-[11px] font-medium text-stone-500">切换视角的地方</div>
            <div className="flex flex-col gap-1.5">
              <button
                type="button"
                onClick={() => setPerspectiveTarget('grid')}
                className="flex items-center justify-between px-2.5 py-1.5 rounded-xl bg-white/70 hover:bg-white text-xs font-medium text-stone-800 transition-colors"
              >
                <span className="flex items-center gap-1.5 whitespace-nowrap">
                  <LayoutGrid className="w-3.5 h-3.5 text-stone-600" />
                  Grid 总览
                </span>
                <span className="text-[10px] text-stone-400">切出</span>
              </button>
              <button
                type="button"
                onClick={() => setPerspectiveTarget('canvas')}
                className="flex items-center justify-between px-2.5 py-1.5 rounded-xl bg-white/70 hover:bg-white text-xs font-medium text-stone-800 transition-colors"
              >
                <span className="flex items-center gap-1.5 whitespace-nowrap">
                  <Waypoints className="w-3.5 h-3.5 text-stone-600" />
                  Canvas 轨迹
                </span>
                <span className="text-[10px] text-stone-400">切出</span>
              </button>
            </div>
          </div>

          {/* Spatial Anchor 2: Bottom-Right "在想些什么？" Quick Thought Launcher */}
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
        </main>
      </div>

      {/* Double-Click Zoom Dive Workspace Entry Preview */}
      <AnimatePresence>
        {workspaceEntry && (
          <WorkspaceEntryPreview
            item={workspaceEntry.item}
            subfile={workspaceEntry.subfile}
            originRect={workspaceEntry.rect}
            scheme={scheme}
            agentTone={agentTone}
            onClose={() => setWorkspaceEntry(null)}
          />
        )}
      </AnimatePresence>

      {/* Perspective Switcher Modal */}
      <AnimatePresence>
        {perspectiveTarget && (
          <PerspectivePreviewModal
            target={perspectiveTarget}
            onClose={() => setPerspectiveTarget(null)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
