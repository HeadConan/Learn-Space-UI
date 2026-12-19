import React, { useState } from 'react';
import { ArrowLeft, ChevronDown, Grid, Moon, Sun } from 'lucide-react';
import { CALCULUS_CATALOG, type CalculusSceneId } from '../calculusData';
import type { ThemeMode } from '../../../components/onboarding/LeftRail';

interface CalculusSceneChromeProps {
  currentScene?: CalculusSceneId;
  onNavigate: (path: string) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
}

export const CalculusSceneChrome: React.FC<CalculusSceneChromeProps> = ({
  currentScene,
  onNavigate,
  theme,
  onToggleTheme,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  const activeMeta = currentScene
    ? CALCULUS_CATALOG.find((item) => item.id === currentScene)
    : undefined;

  return (
    <header className="w-full px-5 sm:px-8 py-2.5 border-b border-stone-900/8 dark:border-white/[0.08] bg-[#FAF8F4]/86 dark:bg-[#09090C]/88 backdrop-blur-xl flex items-center justify-between gap-8 z-30 shrink-0">
      {/* Zone 1: Single-line Thread Wordmark */}
      <div className="flex items-center gap-2.5 min-w-0">
        <a
          href="/calculus/index"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('/calculus/index');
          }}
          className="inline-flex items-center gap-1.5 font-display text-base font-semibold tracking-tight text-stone-900 dark:text-[#F3F2EE] hover:text-[#B85435] dark:hover:text-[#E28564] transition-colors whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="w-3.5 h-3.5 opacity-65" />
          <span>Calculus Studio</span>
        </a>
        {activeMeta && (
          <>
            <span className="text-stone-300 dark:text-zinc-700 text-xs" aria-hidden="true">
              /
            </span>
            <span className="text-xs font-medium text-stone-600 dark:text-zinc-400 whitespace-nowrap truncate">
              {activeMeta.name}
            </span>
          </>
        )}
      </div>

      {/* Zone 2: Clean Typographic Environment Links (Desktop) */}
      <nav
        aria-label="Calculus learning environments"
        className="hidden md:flex items-center gap-5 text-xs font-medium"
      >
        {CALCULUS_CATALOG.map((scene) => {
          const active = currentScene === scene.id;
          return (
            <a
              key={scene.id}
              href={scene.route}
              onClick={(e) => {
                e.preventDefault();
                onNavigate(scene.route);
              }}
              className={`relative py-1 transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'text-stone-950 dark:text-white'
                  : 'text-stone-500 dark:text-zinc-400 hover:text-stone-900 dark:hover:text-zinc-100'
              }`}
            >
              <span>{scene.shortLabel}</span>
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 -bottom-[11px] h-[1.5px] bg-[#B85435] dark:bg-[#E28564]"
                />
              )}
            </a>
          );
        })}
      </nav>

      {/* Zone 3: Theme Toggle + Learn Space Exit + Mobile Switcher */}
      <div className="flex items-center gap-2.5 shrink-0">
        <div className="relative md:hidden">
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-stone-900/12 dark:border-white/[0.12] text-xs font-medium text-stone-800 dark:text-zinc-200 cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>{activeMeta ? activeMeta.shortLabel : 'Scenes'}</span>
            <ChevronDown className="w-3.5 h-3.5" />
          </button>
          {mobileOpen && (
            <div className="absolute right-0 top-full mt-1.5 w-48 rounded-xl bg-[#FAF8F4] dark:bg-[#121217] border border-stone-900/12 dark:border-white/[0.12] shadow-xl p-1 z-50">
              {CALCULUS_CATALOG.map((scene) => (
                <button
                  key={scene.id}
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    onNavigate(scene.route);
                  }}
                  className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs cursor-pointer ${
                    currentScene === scene.id
                      ? 'bg-stone-900 dark:bg-[#F3F2EE] text-white dark:text-[#0B0B0E] font-medium'
                      : 'text-stone-700 dark:text-zinc-300'
                  }`}
                >
                  {scene.code} · {scene.name}
                </button>
              ))}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onToggleTheme}
          title={theme === 'dark' ? 'Switch to Archival Vellum' : 'Switch to Precision Obsidian'}
          aria-label="Toggle color theme"
          className="w-8 h-8 rounded-lg flex items-center justify-center text-stone-600 dark:text-zinc-400 hover:text-stone-950 dark:hover:text-white hover:bg-stone-900/5 dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
        >
          {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>

        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('/');
          }}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-stone-900/12 dark:border-white/[0.12] text-xs font-medium text-stone-700 dark:text-zinc-200 hover:border-stone-900/25 dark:hover:border-white/25 transition-colors whitespace-nowrap shrink-0"
        >
          <Grid className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Learn Space</span>
        </a>
      </div>
    </header>
  );
};
