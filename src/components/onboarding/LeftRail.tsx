import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ChevronLeft,
  SquarePen,
  Search,
  Pin,
  LayoutGrid,
  Compass,
  Waypoints,
  Settings2,
  Palette,
  Sparkles,
  Moon,
  Sun,
} from 'lucide-react';

import type { LearnSpaceView } from './ViewSwitchCapsule';
import type { VisualScheme } from '../../data/onboardingItems';

export type RailFilterMode = 'all' | 'glass-only' | 'priority';
export type AgentTone = 'poetic' | 'crisp';
export type ThemeMode = 'dark' | 'light';

interface LeftRailProps {
  activeView: LearnSpaceView;
  onChangeView: (view: LearnSpaceView) => void;
  filterMode: RailFilterMode;
  onToggleFilter: (mode: RailFilterMode) => void;
  onFocusQuickThought: () => void;
  onOpenCommandPalette: () => void;
  agentTone: AgentTone;
  onChangeAgentTone: (tone: AgentTone) => void;
  scheme: VisualScheme;
  onChangeScheme: (scheme: VisualScheme) => void;
  theme: ThemeMode;
  onChangeTheme: (theme: ThemeMode) => void;
}

export const LeftRail: React.FC<LeftRailProps> = ({
  activeView,
  onChangeView,
  filterMode,
  onToggleFilter,
  onFocusQuickThought,
  onOpenCommandPalette,
  agentTone,
  onChangeAgentTone,
  scheme,
  onChangeScheme,
  theme,
  onChangeTheme,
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
      className="relative z-30 w-14 h-full bg-[#FAF8F4]/88 dark:bg-[#0B0B0E]/92 backdrop-blur-xl border-r border-stone-900/10 dark:border-white/[0.08] flex flex-col items-center justify-between py-4 shrink-0 select-none transition-colors"
    >
      {/* Top cluster */}
      <div className="flex flex-col items-center gap-2">
        <button
          type="button"
          title="回到 Grid 概览"
          onClick={() => onChangeView('grid')}
          className="w-9 h-9 rounded-xl flex items-center justify-center text-stone-800 dark:text-zinc-200 hover:bg-stone-900/6 dark:hover:bg-white/[0.07] transition-colors"
        >
          <ChevronLeft className="w-5 h-5 stroke-[2.2]" />
        </button>

        <div className="w-5 h-px bg-stone-900/10 dark:bg-white/[0.08] my-1" />

        <button
          type="button"
          title="在想些什么？(快速记下想法)"
          onClick={() => {
            if (activeView !== 'wandering') onChangeView('wandering');
            onFocusQuickThought();
          }}
          className="w-9 h-9 rounded-xl flex items-center justify-center text-stone-600 dark:text-zinc-400 hover:text-stone-900 dark:hover:text-zinc-100 hover:bg-stone-900/6 dark:hover:bg-white/[0.07] transition-colors"
        >
          <SquarePen className="w-4 h-4" />
        </button>

        <button
          type="button"
          title="全局指令与检索 (⌘K)"
          onClick={onOpenCommandPalette}
          className="w-9 h-9 rounded-xl flex items-center justify-center text-stone-600 dark:text-zinc-400 hover:text-stone-900 dark:hover:text-zinc-100 hover:bg-stone-900/6 dark:hover:bg-white/[0.07] transition-colors"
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
              ? 'bg-[#D97757]/18 text-[#B45309] dark:bg-[#D97757]/20 dark:text-[#F2A98E] border border-[#D97757]/30'
              : 'text-stone-600 dark:text-zinc-400 hover:text-stone-900 dark:hover:text-zinc-100 hover:bg-stone-900/6 dark:hover:bg-white/[0.07]'
          }`}
        >
          <Pin className="w-4 h-4" />
        </button>

        <div className="w-5 h-px bg-stone-900/10 dark:bg-white/[0.08] my-1" />

        {/* Three interconnected views */}
        <button
          type="button"
          title="Grid View（网格视角）"
          onClick={() => onChangeView('grid')}
          className={`w-9 h-9 rounded-xl flex items-center justify-center transition-colors ${
            activeView === 'grid'
              ? 'bg-stone-900 text-white dark:bg-[#F3F2EE] dark:text-[#0B0B0E] shadow-sm'
              : 'text-stone-500 dark:text-zinc-500 hover:text-stone-900 dark:hover:text-zinc-100 hover:bg-stone-900/6 dark:hover:bg-white/[0.07]'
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
              ? 'bg-stone-900 text-white dark:bg-[#F3F2EE] dark:text-[#0B0B0E] shadow-sm'
              : 'text-stone-500 dark:text-zinc-500 hover:text-stone-900 dark:hover:text-zinc-100 hover:bg-stone-900/6 dark:hover:bg-white/[0.07]'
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
              ? 'bg-stone-900 text-white dark:bg-[#F3F2EE] dark:text-[#0B0B0E] shadow-sm'
              : 'text-stone-500 dark:text-zinc-500 hover:text-stone-900 dark:hover:text-zinc-100 hover:bg-stone-900/6 dark:hover:bg-white/[0.07]'
          }`}
        >
          <Compass className="w-4 h-4" />
        </button>
      </div>

      {/* Bottom Avatar & Settings Popover */}
      <div ref={avatarContainerRef} className="relative flex flex-col items-center">
        <button
          type="button"
          title="Ceaser · Settings"
          aria-expanded={settingsOpen}
          onClick={() => setSettingsOpen((v) => !v)}
          className={`w-9 h-9 rounded-full bg-gradient-to-br from-[#E29578] via-[#D97757] to-[#A84D30] shadow-sm ring-1 flex items-center justify-center text-xs font-semibold text-white transition-transform hover:scale-105 active:scale-95 ${
            settingsOpen
              ? 'ring-stone-900/50 dark:ring-white/40'
              : 'ring-white/80 dark:ring-white/15'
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
              className="liquid-glass-surface absolute left-14 bottom-0 w-72 rounded-[22px] p-4 shadow-2xl text-left z-50"
            >
              {/* User header + Settings title */}
              <div className="flex items-center justify-between pb-3 border-b border-stone-900/8 dark:border-white/[0.08]">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#E29578] via-[#D97757] to-[#A84D30] flex items-center justify-center text-xs font-semibold text-white shrink-0">
                    C
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-stone-900 dark:text-zinc-100 truncate">
                      Ceaser
                    </div>
                    <div className="text-[11px] text-stone-500 dark:text-zinc-400 truncate">
                      Learn Space · 个人设置
                    </div>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 text-[11px] font-medium text-stone-500 dark:text-zinc-400 shrink-0">
                  <Settings2 className="w-3.5 h-3.5" />
                  Settings
                </span>
              </div>

              {/* Setting 0: Theme Mode (Obsidian Dark vs Archival Vellum) */}
              <div className="mt-3.5">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-stone-800 dark:text-zinc-200">
                  {theme === 'dark' ? (
                    <Moon className="w-3.5 h-3.5 text-[#D97757]" />
                  ) : (
                    <Sun className="w-3.5 h-3.5 text-amber-600" />
                  )}
                  <span>界面色调</span>
                </div>
                <div className="mt-2 grid grid-cols-2 gap-1.5 bg-stone-900/6 dark:bg-white/[0.05] p-1 rounded-xl border border-transparent dark:border-white/[0.06]">
                  <button
                    type="button"
                    onClick={() => onChangeTheme('dark')}
                    className={`px-2.5 py-1.5 text-xs font-medium rounded-lg transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap ${
                      theme === 'dark'
                        ? 'bg-white dark:bg-[#1E1E24] text-stone-900 dark:text-zinc-100 shadow-sm border border-transparent dark:border-white/10'
                        : 'text-stone-600 dark:text-zinc-400 hover:text-stone-900 dark:hover:text-zinc-200'
                    }`}
                  >
                    <Moon className="w-3 h-3 shrink-0" />
                    <span>Obsidian 暗曜</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeTheme('light')}
                    className={`px-2.5 py-1.5 text-xs font-medium rounded-lg transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap ${
                      theme === 'light'
                        ? 'bg-white dark:bg-[#1E1E24] text-stone-900 dark:text-zinc-100 shadow-sm'
                        : 'text-stone-600 dark:text-zinc-400 hover:text-stone-900 dark:hover:text-zinc-200'
                    }`}
                  >
                    <Sun className="w-3 h-3 shrink-0" />
                    <span>Vellum 纸页</span>
                  </button>
                </div>
              </div>

              {/* Setting 1: Wandering Onboarding Visual Style (Color Blocks vs WAX) */}
              <div className="mt-3.5 pt-3.5 border-t border-stone-900/8 dark:border-white/[0.08]">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-stone-800 dark:text-zinc-200">
                  <Palette className="w-3.5 h-3.5 text-stone-600 dark:text-zinc-400" />
                  <span>桌面视觉风格</span>
                </div>
                <p className="mt-0.5 text-[11px] text-stone-500 dark:text-zinc-400">
                  选择矿物色卡或 Wax Pastel &amp; Gouache 场景插画
                </p>
                <div className="mt-2 grid grid-cols-2 gap-1.5 bg-stone-900/6 dark:bg-white/[0.05] p-1 rounded-xl border border-transparent dark:border-white/[0.06]">
                  <button
                    type="button"
                    onClick={() => onChangeScheme('blocks')}
                    className={`px-2.5 py-2 text-xs font-medium rounded-lg transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap ${
                      scheme === 'blocks'
                        ? 'bg-white dark:bg-[#1E1E24] text-stone-900 dark:text-zinc-100 shadow-sm border border-transparent dark:border-white/10'
                        : 'text-stone-600 dark:text-zinc-400 hover:text-stone-900 dark:hover:text-zinc-200'
                    }`}
                  >
                    <span className="w-2.5 h-2.5 rounded-full bg-[#D97757] shrink-0" />
                    <span>矿物色卡</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeScheme('gouache')}
                    className={`px-2.5 py-2 text-xs font-medium rounded-lg transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap ${
                      scheme === 'gouache'
                        ? 'bg-white dark:bg-[#1E1E24] text-stone-900 dark:text-zinc-100 shadow-sm border border-transparent dark:border-white/10'
                        : 'text-stone-600 dark:text-zinc-400 hover:text-stone-900 dark:hover:text-zinc-200'
                    }`}
                  >
                    <span className="w-2.5 h-2.5 rounded-full bg-gradient-to-br from-[#D97757] to-[#60A5FA] shrink-0" />
                    <span>WAX 插画</span>
                  </button>
                </div>
              </div>

              {/* Setting 2: Global Agent Tone */}
              <div className="mt-3.5 pt-3.5 border-t border-stone-900/8 dark:border-white/[0.08]">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-stone-800 dark:text-zinc-200">
                  <Sparkles className="w-3.5 h-3.5 text-[#D97757]" />
                  <span>Global Agent 同伴语气</span>
                </div>
                <div className="mt-2 grid grid-cols-2 gap-1.5 bg-stone-900/6 dark:bg-white/[0.05] p-1 rounded-xl border border-transparent dark:border-white/[0.06]">
                  <button
                    type="button"
                    onClick={() => onChangeAgentTone('poetic')}
                    className={`px-2.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                      agentTone === 'poetic'
                        ? 'bg-white dark:bg-[#1E1E24] text-stone-900 dark:text-zinc-100 shadow-sm border border-transparent dark:border-white/10'
                        : 'text-stone-600 dark:text-zinc-400 hover:text-stone-900 dark:hover:text-zinc-200'
                    }`}
                  >
                    诗意漫游
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeAgentTone('crisp')}
                    className={`px-2.5 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
                      agentTone === 'crisp'
                        ? 'bg-white dark:bg-[#1E1E24] text-stone-900 dark:text-zinc-100 shadow-sm border border-transparent dark:border-white/10'
                        : 'text-stone-600 dark:text-zinc-400 hover:text-stone-900 dark:hover:text-zinc-200'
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
