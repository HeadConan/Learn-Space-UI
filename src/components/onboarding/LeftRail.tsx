import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ChevronLeft,
  SquarePen,
  Search,
  Pin,
  LayoutGrid,
  Compass,
  Library,
  Waypoints,
  Settings2,
  Palette,
  Sparkles,
  MessageSquareText,
  BookText,
} from 'lucide-react';

import type { LearnSpaceView } from './ViewSwitchCapsule';
import type { VisualScheme } from '../../data/onboardingItems';

export type RailFilterMode = 'all' | 'glass-only' | 'priority';
export type AgentTone = 'poetic' | 'crisp';

interface LeftRailProps {
  activeView: LearnSpaceView;
  onChangeView: (view: LearnSpaceView) => void;
  filterMode: RailFilterMode;
  onToggleFilter: (mode: RailFilterMode) => void;
  onFocusQuickThought: () => void;
  onToggleSearch: () => void;
  searchOpen: boolean;
  agentTone: AgentTone;
  onChangeAgentTone: (tone: AgentTone) => void;
  scheme: VisualScheme;
  onChangeScheme: (scheme: VisualScheme) => void;
  agentDrawerOpen?: boolean;
  onToggleAgentDrawer?: () => void;
}

export const LeftRail: React.FC<LeftRailProps> = ({
  activeView,
  onChangeView,
  filterMode,
  onToggleFilter,
  onFocusQuickThought,
  onToggleSearch,
  searchOpen,
  agentTone,
  onChangeAgentTone,
  scheme,
  onChangeScheme,
  agentDrawerOpen = false,
  onToggleAgentDrawer,
}) => {
  const [settingsOpen, setSettingsOpen] = useState(false);
  const avatarContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!settingsOpen) return;

    const handleClickOutside = (e: MouseEvent) => {
      if (
        avatarContainerRef.current &&
        !avatarContainerRef.current.contains(e.target as Node)
      ) {
        setSettingsOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSettingsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [settingsOpen]);

  return (
    <aside
      aria-label="Learn Space 导航导轨"
      className="relative z-30 w-14 h-full bg-white/75 backdrop-blur-xl border-r border-stone-900/8 flex flex-col items-center justify-between py-4 shrink-0 select-none"
    >
      {/* Top cluster */}
      <div className="flex flex-col items-center gap-2">
        <button
          type="button"
          title="回到 Grid 概览"
          onClick={() => onChangeView('grid')}
          className="w-9 h-9 rounded-xl flex items-center justify-center text-stone-800 hover:bg-stone-900/6 transition-colors"
        >
          <ChevronLeft className="w-5 h-5 stroke-[2.2]" />
        </button>

        <div className="w-5 h-px bg-stone-900/10 my-1" />

        <button
          type="button"
          title="在想些什么？(快速记下想法)"
          onClick={() => {
            if (activeView !== 'wandering') onChangeView('wandering');
            onFocusQuickThought();
          }}
          className="w-9 h-9 rounded-xl flex items-center justify-center text-stone-600 hover:text-stone-900 hover:bg-stone-900/6 transition-colors"
        >
          <SquarePen className="w-4 h-4" />
        </button>

        <button
          type="button"
          title="检索桌面元素"
          onClick={() => {
            if (activeView !== 'wandering') onChangeView('wandering');
            onToggleSearch();
          }}
          className={`w-9 h-9 rounded-xl flex items-center justify-center transition-colors ${
            searchOpen && activeView === 'wandering'
              ? 'bg-stone-900 text-white'
              : 'text-stone-600 hover:text-stone-900 hover:bg-stone-900/6'
          }`}
        >
          <Search className="w-4 h-4" />
        </button>

        <button
          type="button"
          title="聚焦核心焦点块"
          onClick={() => {
            if (activeView !== 'wandering') onChangeView('wandering');
            onToggleFilter(filterMode === 'priority' ? 'all' : 'priority');
          }}
          className={`w-9 h-9 rounded-xl flex items-center justify-center transition-colors ${
            filterMode === 'priority' && activeView === 'wandering'
              ? 'bg-amber-500/20 text-amber-900'
              : 'text-stone-600 hover:text-stone-900 hover:bg-stone-900/6'
          }`}
        >
          <Pin className="w-4 h-4" />
        </button>

        <div className="w-5 h-px bg-stone-900/10 my-1" />

        {/* Three interconnected views */}
        <button
          type="button"
          title="Grid View（网格视角）"
          onClick={() => onChangeView('grid')}
          className={`w-9 h-9 rounded-xl flex items-center justify-center transition-colors ${
            activeView === 'grid'
              ? 'bg-stone-900 text-white shadow-sm'
              : 'text-stone-500 hover:text-stone-900 hover:bg-stone-900/6'
          }`}
        >
          <LayoutGrid className="w-4 h-4" />
        </button>

        <button
          type="button"
          title="Canvas View（认知轨迹画布）"
          onClick={() => onChangeView('canvas')}
          className={`w-9 h-9 rounded-xl flex items-center justify-center transition-colors ${
            activeView === 'canvas'
              ? 'bg-stone-900 text-white shadow-sm'
              : 'text-stone-500 hover:text-stone-900 hover:bg-stone-900/6'
          }`}
        >
          <Waypoints className="w-4 h-4" />
        </button>

        <button
          type="button"
          title="Wandering Mode（漫游桌面）"
          onClick={() => {
            onChangeView('wandering');
            onToggleFilter('all');
          }}
          className={`w-9 h-9 rounded-xl flex items-center justify-center transition-colors ${
            activeView === 'wandering'
              ? 'bg-stone-900 text-white shadow-sm'
              : 'text-stone-500 hover:text-stone-900 hover:bg-stone-900/6'
          }`}
        >
          <Compass className="w-4 h-4" />
        </button>

        <button
          type="button"
          title="Notes（Obsidian 双向笔记）"
          onClick={() => onChangeView('notes')}
          className={`w-9 h-9 rounded-xl flex items-center justify-center transition-colors ${
            activeView === 'notes'
              ? 'bg-stone-900 text-white shadow-sm'
              : 'text-stone-500 hover:text-stone-900 hover:bg-stone-900/6'
          }`}
        >
          <BookText className="w-4 h-4" />
        </button>

        <button
          type="button"
          title="仅高亮 Liquid Glass 资料与文件夹"
          onClick={() => {
            if (activeView !== 'wandering') onChangeView('wandering');
            onToggleFilter(filterMode === 'glass-only' ? 'all' : 'glass-only');
          }}
          className={`w-9 h-9 rounded-xl flex items-center justify-center transition-colors ${
            filterMode === 'glass-only' && activeView === 'wandering'
              ? 'bg-sky-500/15 text-sky-900 ring-1 ring-sky-500/30'
              : 'text-stone-600 hover:text-stone-900 hover:bg-stone-900/6'
          }`}
        >
          <Library className="w-4 h-4" />
        </button>

        {onToggleAgentDrawer && (
          <>
            <div className="w-5 h-px bg-stone-900/10 my-1" />
            <button
              type="button"
              title="Global Agent 对话抽屉 (⌘J)"
              aria-pressed={agentDrawerOpen}
              onClick={onToggleAgentDrawer}
              className={`w-9 h-9 rounded-xl flex items-center justify-center transition-colors ${
                agentDrawerOpen
                  ? 'bg-stone-900 text-amber-300 shadow-sm'
                  : 'text-stone-600 hover:text-stone-900 hover:bg-stone-900/6'
              }`}
            >
              <MessageSquareText className="w-4 h-4" />
            </button>
          </>
        )}
      </div>

      {/* Bottom Avatar & Settings Popover */}
      <div ref={avatarContainerRef} className="relative flex flex-col items-center">
        <button
          type="button"
          title="Ceaser · Settings"
          aria-expanded={settingsOpen}
          onClick={() => setSettingsOpen((v) => !v)}
          className={`w-9 h-9 rounded-full bg-gradient-to-br from-amber-300 via-amber-400 to-orange-400 shadow-sm ring-2 flex items-center justify-center text-xs font-semibold text-stone-900 transition-transform hover:scale-105 active:scale-95 ${
            settingsOpen ? 'ring-stone-900/40' : 'ring-white'
          }`}
        >
          C
        </button>

        <AnimatePresence>
          {settingsOpen && (
            <motion.div
              initial={{ opacity: 0, x: -8, scale: 0.96 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: -8, scale: 0.96 }}
              transition={{ type: 'spring', stiffness: 420, damping: 30 }}
              className="liquid-glass-surface absolute left-14 bottom-0 w-72 rounded-[24px] p-4 shadow-2xl text-left z-50 bg-white/85"
            >
              {/* User header + Settings title */}
              <div className="flex items-center justify-between pb-3 border-b border-stone-900/8">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-amber-300 via-amber-400 to-orange-400 flex items-center justify-center text-xs font-semibold text-stone-900 shrink-0">
                    C
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-stone-900 truncate">Ceaser</div>
                    <div className="text-[11px] text-stone-500 truncate">Learn Space · 个人设置</div>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-stone-500 shrink-0">
                  <Settings2 className="w-3.5 h-3.5" />
                  Settings
                </span>
              </div>

              {/* Setting 1: Wandering Onboarding Visual Style (Color Blocks vs WAX) */}
              <div className="mt-3.5">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-stone-800">
                  <Palette className="w-3.5 h-3.5 text-stone-600" />
                  <span>桌面视觉风格</span>
                </div>
                <p className="mt-0.5 text-[11px] text-stone-500">
                  自由选择果冻纯色块或 Wax Pastel &amp; Gouache 场景插画
                </p>
                <div className="mt-2 grid grid-cols-2 gap-1.5 bg-stone-900/6 p-1 rounded-xl">
                  <button
                    type="button"
                    onClick={() => onChangeScheme('blocks')}
                    className={`px-2.5 py-2 text-xs font-medium rounded-lg transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap ${
                      scheme === 'blocks'
                        ? 'bg-white text-stone-900 shadow-sm'
                        : 'text-stone-600 hover:text-stone-900'
                    }`}
                  >
                    <span className="w-2.5 h-2.5 rounded-full bg-[#F6A75A] shrink-0" />
                    <span>色块</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeScheme('gouache')}
                    className={`px-2.5 py-2 text-xs font-medium rounded-lg transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap ${
                      scheme === 'gouache'
                        ? 'bg-white text-stone-900 shadow-sm'
                        : 'text-stone-600 hover:text-stone-900'
                    }`}
                  >
                    <span className="w-2.5 h-2.5 rounded-full bg-gradient-to-br from-amber-600 to-sky-700 shrink-0" />
                    <span>WAX 插画</span>
                  </button>
                </div>
              </div>

              {/* Setting 2: Global Agent Tone */}
              <div className="mt-4 pt-3.5 border-t border-stone-900/8">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-stone-800">
                  <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                  <span>Global Agent 同伴语气</span>
                </div>
                <div className="mt-2 grid grid-cols-2 gap-1.5 bg-stone-900/6 p-1 rounded-xl">
                  <button
                    type="button"
                    onClick={() => onChangeAgentTone('poetic')}
                    className={`px-2.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                      agentTone === 'poetic'
                        ? 'bg-white text-stone-900 shadow-sm'
                        : 'text-stone-600 hover:text-stone-900'
                    }`}
                  >
                    诗意漫游
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeAgentTone('crisp')}
                    className={`px-2.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                      agentTone === 'crisp'
                        ? 'bg-white text-stone-900 shadow-sm'
                        : 'text-stone-600 hover:text-stone-900'
                    }`}
                  >
                    克制聚焦
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </aside>
  );
};
