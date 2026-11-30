import React, { useState } from 'react';
import {
  ChevronLeft,
  SquarePen,
  Search,
  Pin,
  LayoutGrid,
  Compass,
  Library,
  Waypoints,
} from 'lucide-react';

import type { LearnSpaceView } from './ViewSwitchCapsule';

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
}) => {
  const [agentMenuOpen, setAgentMenuOpen] = useState(false);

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
      </div>

      {/* Bottom Global Agent Orb */}
      <div className="relative flex flex-col items-center">
        <button
          type="button"
          title="Global Agent 语气与设定"
          onClick={() => setAgentMenuOpen((v) => !v)}
          className="w-8 h-8 rounded-full bg-gradient-to-br from-amber-300 via-amber-400 to-orange-400 shadow-sm ring-2 ring-white hover:scale-105 active:scale-95 transition-transform"
        />

        {agentMenuOpen && (
          <div className="liquid-glass-surface absolute left-14 bottom-0 w-60 rounded-2xl p-3.5 shadow-xl text-left z-50">
            <p className="text-xs font-semibold text-stone-900">Global Agent 同伴语气</p>
            <p className="mt-0.5 text-[11px] text-stone-500 leading-relaxed">
              调整桌面提示与同伴对话的叙事性格
            </p>
            <div className="mt-2.5 grid grid-cols-2 gap-1.5 bg-stone-900/5 p-1 rounded-xl">
              <button
                type="button"
                onClick={() => {
                  onChangeAgentTone('poetic');
                  setAgentMenuOpen(false);
                }}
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
                onClick={() => {
                  onChangeAgentTone('crisp');
                  setAgentMenuOpen(false);
                }}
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
        )}
      </div>
    </aside>
  );
};
