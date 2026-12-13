import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ChevronDown,
  Compass,
  Grid,
  Moon,
  Sun,
  Wrench,
} from 'lucide-react';
import { PROTOTYPE_CATALOG, type WanderingSceneId } from './suiteData';
import { useLiquidJelly } from '../../components/onboarding/useLiquidJelly';
import type { ThemeMode } from '../../components/onboarding/LeftRail';

interface WanderingSceneChromeProps {
  currentScene?: WanderingSceneId;
  onNavigate: (path: string) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  /** Strict simulation mode keeps navigation tucked behind a minimal exit/switch menu */
  minimalSimulationMode?: boolean;
}

const SCENE_SHORT_LABELS: Record<WanderingSceneId, string> = {
  recall: '1. Recall',
  assessment: '2. Assessment',
  production: '3. Production',
  simulation: '4. Simulation',
  review: '5. Review',
  exploration: '6. Exploration',
};

export const WanderingSceneChrome: React.FC<WanderingSceneChromeProps> = ({
  currentScene,
  onNavigate,
  theme,
  onToggleTheme,
  minimalSimulationMode = false,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const jelly = useLiquidJelly<HTMLDivElement>({
    maxTiltDeg: 2.6,
    pressSquish: 0.032,
    tremorStrength: 0.02,
    applyTransform: true,
  });

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen]);

  const orderedScenes: WanderingSceneId[] = [
    'recall',
    'assessment',
    'production',
    'simulation',
    'review',
    'exploration',
  ];

  if (minimalSimulationMode) {
    return (
      <div className="relative flex items-center gap-2">
        <button
          type="button"
          onClick={() => setMenuOpen((v) => !v)}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-stone-900/15 dark:border-white/15 text-xs font-medium text-stone-700 dark:text-zinc-300 hover:bg-stone-900/5 dark:hover:bg-white/[0.06] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Compass className="w-3.5 h-3.5" />
          <span>Switch Scene</span>
          <ChevronDown className="w-3.5 h-3.5 opacity-70" />
        </button>

        {menuOpen && (
          <div className="absolute right-0 top-full mt-2 w-60 rounded-xl bg-[#FAF8F4] dark:bg-[#121217] border border-stone-900/12 dark:border-white/12 shadow-xl p-1.5 z-50">
            <div className="px-2.5 py-1.5 text-[11px] text-stone-500 dark:text-zinc-400 border-b border-stone-900/8 dark:border-white/[0.08] mb-1">
              TOEFL Preparation Thread
            </div>
            {orderedScenes.map((sceneId) => {
              const meta = PROTOTYPE_CATALOG.find((p) => p.id === sceneId)!;
              const active = currentScene === sceneId;
              return (
                <button
                  key={sceneId}
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onNavigate(meta.route);
                  }}
                  className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs flex items-center justify-between transition-colors cursor-pointer ${
                    active
                      ? 'bg-stone-900 dark:bg-[#F3F2EE] text-white dark:text-[#0B0B0E] font-medium'
                      : 'text-stone-700 dark:text-zinc-300 hover:bg-stone-900/6 dark:hover:bg-white/[0.06]'
                  }`}
                >
                  <span>{SCENE_SHORT_LABELS[sceneId]}</span>
                  <span className="text-[10px] opacity-65">{meta.code}</span>
                </button>
              );
            })}
            <div className="mt-1 pt-1 border-t border-stone-900/8 dark:border-white/[0.08] flex items-center justify-between px-1">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onNavigate('/index');
                  }}
                  className="px-2 py-1 text-[11px] text-stone-600 dark:text-zinc-400 hover:text-stone-900 dark:hover:text-white cursor-pointer"
                >
                  Hub
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onNavigate('/preview');
                  }}
                  className="px-2 py-1 text-[11px] text-stone-600 dark:text-zinc-400 hover:text-stone-900 dark:hover:text-white cursor-pointer"
                >
                  Atoms
                </button>
              </div>
              <button
                type="button"
                onClick={onToggleTheme}
                className="p-1.5 rounded-md text-stone-600 dark:text-zinc-400 hover:text-stone-900 dark:hover:text-white cursor-pointer"
                aria-label="Toggle theme"
              >
                {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <nav
      aria-label="Wandering Thread Scene Switcher"
      className="w-full px-4 sm:px-6 py-2.5 flex items-center justify-between gap-4 border-b border-stone-900/8 dark:border-white/[0.08] bg-[#FAF8F4]/78 dark:bg-[#0B0B0E]/82 backdrop-blur-xl z-30 shrink-0"
    >
      <div className="flex items-center gap-3 min-w-0">
        <a
          href="/index"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('/index');
          }}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-stone-600 dark:text-zinc-400 hover:text-stone-950 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Index</span>
        </a>
        <span className="text-stone-400 dark:text-zinc-600 text-xs" aria-hidden="true">
          /
        </span>
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-display text-sm font-semibold text-stone-900 dark:text-[#F3F2EE] whitespace-nowrap truncate">
            TOEFL Preparation Thread
          </span>
          <span className="hidden lg:inline text-xs text-stone-500 dark:text-zinc-500 whitespace-nowrap">
            · Wandering Mode
          </span>
        </div>
      </div>

      {/* Unobtrusive Liquid-Glass Scene Switcher */}
      <div
        ref={jelly.ref}
        {...jelly.handlers}
        className="liquid-glass-surface jelly-optical-shell relative overflow-hidden hidden md:flex items-center gap-0.5 rounded-full px-1.5 py-1 will-change-transform"
      >
        <span aria-hidden="true" className="jelly-fresnel-rim" />
        <span aria-hidden="true" className="jelly-chromatic-rim" />
        <span aria-hidden="true" className="jelly-caustic-sheen" />
        {orderedScenes.map((sceneId) => {
          const meta = PROTOTYPE_CATALOG.find((p) => p.id === sceneId)!;
          const active = currentScene === sceneId;
          return (
            <a
              key={sceneId}
              href={meta.route}
              onClick={(e) => {
                e.preventDefault();
                jelly.triggerPulse(0.8);
                onNavigate(meta.route);
              }}
              className={`relative z-[1] px-2.5 py-1 rounded-full text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-stone-900 dark:bg-[#F3F2EE] text-white dark:text-[#0B0B0E]'
                  : 'text-stone-600 dark:text-zinc-400 hover:text-stone-950 dark:hover:text-white'
              }`}
            >
              {SCENE_SHORT_LABELS[sceneId]}
            </a>
          );
        })}
      </div>

      {/* Compact mobile dropdown + Theme + Back to Learn Space */}
      <div className="flex items-center gap-2 shrink-0">
        <div className="relative md:hidden">
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-stone-900/12 dark:border-white/12 text-xs font-medium text-stone-800 dark:text-zinc-200 cursor-pointer"
          >
            <span>{currentScene ? SCENE_SHORT_LABELS[currentScene] : 'Scenes'}</span>
            <ChevronDown className="w-3.5 h-3.5" />
          </button>
          {menuOpen && (
            <div className="absolute right-0 top-full mt-1.5 w-48 rounded-xl bg-[#FAF8F4] dark:bg-[#121217] border border-stone-900/12 dark:border-white/12 shadow-xl p-1 z-50">
              {orderedScenes.map((sceneId) => {
                const meta = PROTOTYPE_CATALOG.find((p) => p.id === sceneId)!;
                return (
                  <button
                    key={sceneId}
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onNavigate(meta.route);
                    }}
                    className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs cursor-pointer ${
                      currentScene === sceneId
                        ? 'bg-stone-900 dark:bg-[#F3F2EE] text-white dark:text-[#0B0B0E] font-medium'
                        : 'text-stone-700 dark:text-zinc-300'
                    }`}
                  >
                    {SCENE_SHORT_LABELS[sceneId]}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onToggleTheme}
          title={theme === 'dark' ? 'Switch to Vellum Light' : 'Switch to Obsidian Dark'}
          aria-label="Toggle color theme"
          className="w-8 h-8 rounded-lg flex items-center justify-center text-stone-600 dark:text-zinc-400 hover:text-stone-950 dark:hover:text-white hover:bg-stone-900/5 dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
        >
          {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>

        <a
          href="/preview"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('/preview');
          }}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-stone-600 dark:text-zinc-400 hover:text-stone-950 dark:hover:text-white hover:bg-stone-900/5 dark:hover:bg-white/[0.06] transition-colors whitespace-nowrap shrink-0"
          title="Atomic UI/UX Workbench (/preview)"
        >
          <Wrench className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Atoms</span>
        </a>

        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('/');
          }}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-stone-600 dark:text-zinc-400 hover:text-stone-950 dark:hover:text-white hover:bg-stone-900/5 dark:hover:bg-white/[0.06] transition-colors whitespace-nowrap shrink-0"
        >
          <Grid className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Learn Space</span>
        </a>
      </div>
    </nav>
  );
};
