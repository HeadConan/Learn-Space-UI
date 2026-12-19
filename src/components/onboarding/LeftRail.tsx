import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ChevronLeft,
  ChevronRight,
  Check,
  Search,
  LayoutGrid,
  Compass,
  Waypoints,
  Palette,
  Sparkles,
  Moon,
  Sun,
  Layers,
  RotateCcw,
  MessageSquareText,
  Command,
} from 'lucide-react';

import type { LearnSpaceView } from './ViewSwitchCapsule';
import type { VisualScheme } from '../../data/onboardingItems';

export type RailFilterMode = 'all' | 'glass-only' | 'priority';
export type AgentTone = 'poetic' | 'crisp';
export type ThemeMode = 'dark' | 'light';

type SubmenuKey = 'theme' | 'scheme' | 'tone' | null;

interface LeftRailProps {
  activeView: LearnSpaceView;
  onChangeView: (view: LearnSpaceView) => void;
  onToggleFilter: (mode: RailFilterMode) => void;
  onOpenCommandPalette: () => void;
  onToggleAgentDrawer: () => void;
  onOpenArtifactWorkspace: () => void;
  onTidyDesktop: () => void;
  onQuickSwitchNote: () => void;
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
  onToggleFilter,
  onOpenCommandPalette,
  onToggleAgentDrawer,
  onOpenArtifactWorkspace,
  onTidyDesktop,
  onQuickSwitchNote,
  agentTone,
  onChangeAgentTone,
  scheme,
  onChangeScheme,
  theme,
  onChangeTheme,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [openSubmenu, setOpenSubmenu] = useState<SubmenuKey>(null);
  const avatarContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!menuOpen) {
      setOpenSubmenu(null);
      return;
    }

    const handleClickOutside = (e: MouseEvent) => {
      if (
        avatarContainerRef.current &&
        !avatarContainerRef.current.contains(e.target as Node)
      ) {
        setMenuOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (openSubmenu) {
          setOpenSubmenu(null);
        } else {
          setMenuOpen(false);
        }
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [menuOpen, openSubmenu]);

  const closeMenu = () => {
    setOpenSubmenu(null);
    setMenuOpen(false);
  };

  return (
    <aside
      aria-label="Learn Space 导航导轨"
      className="relative z-[45] w-14 h-full bg-[#FAF8F4]/88 dark:bg-[#0B0B0E]/92 backdrop-blur-xl border-r border-stone-900/10 dark:border-white/[0.08] flex flex-col items-center justify-between py-4 shrink-0 select-none transition-colors"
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
          title="全局指令与检索 (⌘K)"
          onClick={onOpenCommandPalette}
          className="w-9 h-9 rounded-xl flex items-center justify-center text-stone-600 dark:text-zinc-400 hover:text-stone-900 dark:hover:text-zinc-100 hover:bg-stone-900/6 dark:hover:bg-white/[0.07] transition-colors"
        >
          <Search className="w-4 h-4" />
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

      {/* Bottom Avatar & Submenu */}
      <div ref={avatarContainerRef} className="relative flex flex-col items-center">
        <button
          type="button"
          title="Ceaser"
          aria-haspopup="menu"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((v) => !v)}
          className={`w-9 h-9 rounded-full bg-gradient-to-br from-[#E29578] via-[#D97757] to-[#A84D30] shadow-sm ring-1 flex items-center justify-center text-xs font-semibold text-white transition-transform hover:scale-105 active:scale-95 ${
            menuOpen
              ? 'ring-stone-900/45 dark:ring-white/45'
              : 'ring-white/80 dark:ring-white/15'
          }`}
        >
          C
        </button>

        <AnimatePresence>
          {menuOpen && (
            <motion.div
              role="menu"
              aria-label="用户菜单"
              initial={{ opacity: 0, x: -6, scale: 0.97 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: -6, scale: 0.97 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              className="absolute left-[calc(100%+12px)] bottom-0 w-60 rounded-[20px] p-1.5 bg-white/96 dark:bg-[#141416] border border-stone-900/10 dark:border-white/[0.08] shadow-[0_24px_60px_-14px_rgba(0,0,0,0.2)] dark:shadow-[0_28px_72px_-12px_rgba(0,0,0,0.72)] backdrop-blur-xl text-left z-50"
            >
              {/* Profile Header */}
              <div className="px-2.5 py-2.5 flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#E29578] via-[#D97757] to-[#A84D30] flex items-center justify-center text-xs font-semibold text-white shrink-0">
                  C
                </div>
                <div className="min-w-0">
                  <div className="text-[13px] font-medium text-stone-900 dark:text-[#F5F5F7] truncate leading-tight">
                    Ceaser
                  </div>
                  <div className="text-[11.5px] text-stone-500 dark:text-white/45 truncate mt-0.5 leading-tight">
                    Learn Space
                  </div>
                </div>
              </div>

              <div className="my-1 mx-2 h-px bg-stone-900/8 dark:bg-white/[0.07]" />

              {/* Workspace Quick Actions (moved from removed Topbar) */}
              <div className="flex flex-col gap-0.5">
                <button
                  type="button"
                  role="menuitem"
                  onMouseEnter={() => setOpenSubmenu(null)}
                  onClick={() => {
                    closeMenu();
                    onOpenCommandPalette();
                  }}
                  className="w-full px-2.5 py-2 rounded-[12px] flex items-center justify-between gap-2 text-[13px] text-stone-800 dark:text-white/86 hover:bg-stone-900/[0.05] dark:hover:bg-white/[0.07] transition-colors"
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Search className="w-4 h-4 stroke-[1.7] text-stone-500 dark:text-white/55 shrink-0" />
                    <span className="truncate">全局检索</span>
                  </span>
                  <kbd className="font-mono-tabular text-[10.5px] text-stone-400 dark:text-white/35 shrink-0">
                    ⌘K
                  </kbd>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onMouseEnter={() => setOpenSubmenu(null)}
                  onClick={() => {
                    closeMenu();
                    onToggleAgentDrawer();
                  }}
                  className="w-full px-2.5 py-2 rounded-[12px] flex items-center justify-between gap-2 text-[13px] text-stone-800 dark:text-white/86 hover:bg-stone-900/[0.05] dark:hover:bg-white/[0.07] transition-colors"
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <MessageSquareText className="w-4 h-4 stroke-[1.7] text-[#D97757] shrink-0" />
                    <span className="truncate">Global Agent</span>
                  </span>
                  <kbd className="font-mono-tabular text-[10.5px] text-stone-400 dark:text-white/35 shrink-0">
                    ⌘J
                  </kbd>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onMouseEnter={() => setOpenSubmenu(null)}
                  onClick={() => {
                    closeMenu();
                    onOpenArtifactWorkspace();
                  }}
                  className="w-full px-2.5 py-2 rounded-[12px] flex items-center justify-between gap-2 text-[13px] text-stone-800 dark:text-white/86 hover:bg-stone-900/[0.05] dark:hover:bg-white/[0.07] transition-colors"
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Layers className="w-4 h-4 stroke-[1.7] text-stone-500 dark:text-white/55 shrink-0" />
                    <span className="truncate">Artifact Workspace</span>
                  </span>
                </button>

                {activeView === 'wandering' && (
                  <button
                    type="button"
                    role="menuitem"
                    onMouseEnter={() => setOpenSubmenu(null)}
                    onClick={() => {
                      closeMenu();
                      onTidyDesktop();
                    }}
                    className="w-full px-2.5 py-2 rounded-[12px] flex items-center justify-between gap-2 text-[13px] text-stone-800 dark:text-white/86 hover:bg-stone-900/[0.05] dark:hover:bg-white/[0.07] transition-colors"
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <RotateCcw className="w-4 h-4 stroke-[1.7] text-stone-500 dark:text-white/55 shrink-0" />
                      <span className="truncate">整理桌面</span>
                    </span>
                  </button>
                )}

                {activeView === 'notes' && (
                  <button
                    type="button"
                    role="menuitem"
                    onMouseEnter={() => setOpenSubmenu(null)}
                    onClick={() => {
                      closeMenu();
                      onQuickSwitchNote();
                    }}
                    className="w-full px-2.5 py-2 rounded-[12px] flex items-center justify-between gap-2 text-[13px] text-stone-800 dark:text-white/86 hover:bg-stone-900/[0.05] dark:hover:bg-white/[0.07] transition-colors"
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Command className="w-4 h-4 stroke-[1.7] text-stone-500 dark:text-white/55 shrink-0" />
                      <span className="truncate">快速切换笔记</span>
                    </span>
                    <kbd className="font-mono-tabular text-[10.5px] text-stone-400 dark:text-white/35 shrink-0">
                      ⌘O
                    </kbd>
                  </button>
                )}
              </div>

              <div className="my-1 mx-2 h-px bg-stone-900/8 dark:bg-white/[0.07]" />

              {/* Cascading Submenus */}
              <div className="flex flex-col gap-0.5">
                {/* Theme Submenu */}
                <div
                  className="relative"
                  onMouseEnter={() => setOpenSubmenu('theme')}
                >
                  <button
                    type="button"
                    role="menuitem"
                    aria-haspopup="menu"
                    aria-expanded={openSubmenu === 'theme'}
                    onClick={() =>
                      setOpenSubmenu((cur) => (cur === 'theme' ? null : 'theme'))
                    }
                    className={`w-full px-2.5 py-2 rounded-[12px] flex items-center justify-between gap-2 text-[13px] transition-colors ${
                      openSubmenu === 'theme'
                        ? 'bg-stone-900/[0.06] dark:bg-white/[0.08] text-stone-950 dark:text-white'
                        : 'text-stone-800 dark:text-white/86 hover:bg-stone-900/[0.05] dark:hover:bg-white/[0.07]'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      {theme === 'dark' ? (
                        <Moon className="w-4 h-4 stroke-[1.7] text-stone-500 dark:text-white/55 shrink-0" />
                      ) : (
                        <Sun className="w-4 h-4 stroke-[1.7] text-stone-500 dark:text-white/55 shrink-0" />
                      )}
                      <span className="truncate">界面色调</span>
                    </span>
                    <span className="flex items-center gap-1 text-[12px] text-stone-400 dark:text-white/40 shrink-0">
                      <span>{theme === 'dark' ? '暗曜' : '纸页'}</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </span>
                  </button>

                  <AnimatePresence>
                    {openSubmenu === 'theme' && (
                      <motion.div
                        role="menu"
                        aria-label="界面色调子菜单"
                        initial={{ opacity: 0, x: -4, scale: 0.97 }}
                        animate={{ opacity: 1, x: 0, scale: 1 }}
                        exit={{ opacity: 0, x: -4, scale: 0.97 }}
                        transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
                        className="absolute left-[calc(100%+8px)] bottom-0 w-44 rounded-[16px] p-1.5 bg-white/96 dark:bg-[#141416] border border-stone-900/10 dark:border-white/[0.08] shadow-[0_20px_50px_-12px_rgba(0,0,0,0.2)] dark:shadow-[0_24px_60px_-12px_rgba(0,0,0,0.72)] backdrop-blur-xl z-50"
                      >
                        {(
                          [
                            { id: 'dark', label: 'Obsidian 暗曜', Icon: Moon },
                            { id: 'light', label: 'Vellum 纸页', Icon: Sun },
                          ] as const
                        ).map(({ id, label, Icon }) => {
                          const active = theme === id;
                          return (
                            <button
                              key={id}
                              type="button"
                              role="menuitemradio"
                              aria-checked={active}
                              onClick={() => onChangeTheme(id)}
                              className="w-full px-2.5 py-2 rounded-[10px] flex items-center justify-between gap-2 text-[13px] text-stone-800 dark:text-white/86 hover:bg-stone-900/[0.05] dark:hover:bg-white/[0.07] transition-colors"
                            >
                              <span className="flex items-center gap-2 whitespace-nowrap">
                                <Icon className="w-3.5 h-3.5 stroke-[1.7] text-stone-500 dark:text-white/55 shrink-0" />
                                <span>{label}</span>
                              </span>
                              {active && (
                                <Check className="w-3.5 h-3.5 text-stone-900 dark:text-white shrink-0" />
                              )}
                            </button>
                          );
                        })}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Desktop Visual Style Submenu */}
                <div
                  className="relative"
                  onMouseEnter={() => setOpenSubmenu('scheme')}
                >
                  <button
                    type="button"
                    role="menuitem"
                    aria-haspopup="menu"
                    aria-expanded={openSubmenu === 'scheme'}
                    onClick={() =>
                      setOpenSubmenu((cur) => (cur === 'scheme' ? null : 'scheme'))
                    }
                    className={`w-full px-2.5 py-2 rounded-[12px] flex items-center justify-between gap-2 text-[13px] transition-colors ${
                      openSubmenu === 'scheme'
                        ? 'bg-stone-900/[0.06] dark:bg-white/[0.08] text-stone-950 dark:text-white'
                        : 'text-stone-800 dark:text-white/86 hover:bg-stone-900/[0.05] dark:hover:bg-white/[0.07]'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Palette className="w-4 h-4 stroke-[1.7] text-stone-500 dark:text-white/55 shrink-0" />
                      <span className="truncate">桌面视觉风格</span>
                    </span>
                    <span className="flex items-center gap-1 text-[12px] text-stone-400 dark:text-white/40 shrink-0">
                      <span>{scheme === 'blocks' ? '色卡' : '插画'}</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </span>
                  </button>

                  <AnimatePresence>
                    {openSubmenu === 'scheme' && (
                      <motion.div
                        role="menu"
                        aria-label="桌面视觉风格子菜单"
                        initial={{ opacity: 0, x: -4, scale: 0.97 }}
                        animate={{ opacity: 1, x: 0, scale: 1 }}
                        exit={{ opacity: 0, x: -4, scale: 0.97 }}
                        transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
                        className="absolute left-[calc(100%+8px)] bottom-0 w-44 rounded-[16px] p-1.5 bg-white/96 dark:bg-[#141416] border border-stone-900/10 dark:border-white/[0.08] shadow-[0_20px_50px_-12px_rgba(0,0,0,0.2)] dark:shadow-[0_24px_60px_-12px_rgba(0,0,0,0.72)] backdrop-blur-xl z-50"
                      >
                        {(
                          [
                            { id: 'blocks', label: '矿物色卡' },
                            { id: 'gouache', label: 'WAX 插画' },
                          ] as const
                        ).map(({ id, label }) => {
                          const active = scheme === id;
                          return (
                            <button
                              key={id}
                              type="button"
                              role="menuitemradio"
                              aria-checked={active}
                              onClick={() => onChangeScheme(id)}
                              className="w-full px-2.5 py-2 rounded-[10px] flex items-center justify-between gap-2 text-[13px] text-stone-800 dark:text-white/86 hover:bg-stone-900/[0.05] dark:hover:bg-white/[0.07] transition-colors"
                            >
                              <span className="flex items-center gap-2 whitespace-nowrap">
                                <span
                                  className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                                    id === 'blocks'
                                      ? 'bg-[#D97757]'
                                      : 'bg-gradient-to-br from-[#D97757] to-[#60A5FA]'
                                  }`}
                                />
                                <span>{label}</span>
                              </span>
                              {active && (
                                <Check className="w-3.5 h-3.5 text-stone-900 dark:text-white shrink-0" />
                              )}
                            </button>
                          );
                        })}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Agent Tone Submenu */}
                <div
                  className="relative"
                  onMouseEnter={() => setOpenSubmenu('tone')}
                >
                  <button
                    type="button"
                    role="menuitem"
                    aria-haspopup="menu"
                    aria-expanded={openSubmenu === 'tone'}
                    onClick={() =>
                      setOpenSubmenu((cur) => (cur === 'tone' ? null : 'tone'))
                    }
                    className={`w-full px-2.5 py-2 rounded-[12px] flex items-center justify-between gap-2 text-[13px] transition-colors ${
                      openSubmenu === 'tone'
                        ? 'bg-stone-900/[0.06] dark:bg-white/[0.08] text-stone-950 dark:text-white'
                        : 'text-stone-800 dark:text-white/86 hover:bg-stone-900/[0.05] dark:hover:bg-white/[0.07]'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <Sparkles className="w-4 h-4 stroke-[1.7] text-stone-500 dark:text-white/55 shrink-0" />
                      <span className="truncate">同伴语气</span>
                    </span>
                    <span className="flex items-center gap-1 text-[12px] text-stone-400 dark:text-white/40 shrink-0">
                      <span>{agentTone === 'poetic' ? '诗意' : '克制'}</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </span>
                  </button>

                  <AnimatePresence>
                    {openSubmenu === 'tone' && (
                      <motion.div
                        role="menu"
                        aria-label="同伴语气子菜单"
                        initial={{ opacity: 0, x: -4, scale: 0.97 }}
                        animate={{ opacity: 1, x: 0, scale: 1 }}
                        exit={{ opacity: 0, x: -4, scale: 0.97 }}
                        transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
                        className="absolute left-[calc(100%+8px)] bottom-0 w-44 rounded-[16px] p-1.5 bg-white/96 dark:bg-[#141416] border border-stone-900/10 dark:border-white/[0.08] shadow-[0_20px_50px_-12px_rgba(0,0,0,0.2)] dark:shadow-[0_24px_60px_-12px_rgba(0,0,0,0.72)] backdrop-blur-xl z-50"
                      >
                        {(
                          [
                            { id: 'poetic', label: '诗意漫游' },
                            { id: 'crisp', label: '克制聚焦' },
                          ] as const
                        ).map(({ id, label }) => {
                          const active = agentTone === id;
                          return (
                            <button
                              key={id}
                              type="button"
                              role="menuitemradio"
                              aria-checked={active}
                              onClick={() => onChangeAgentTone(id)}
                              className="w-full px-2.5 py-2 rounded-[10px] flex items-center justify-between gap-2 text-[13px] text-stone-800 dark:text-white/86 hover:bg-stone-900/[0.05] dark:hover:bg-white/[0.07] transition-colors"
                            >
                              <span className="whitespace-nowrap">{label}</span>
                              {active && (
                                <Check className="w-3.5 h-3.5 text-stone-900 dark:text-white shrink-0" />
                              )}
                            </button>
                          );
                        })}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </aside>
  );
};
