import React from 'react';
import { ArrowRight, ArrowUpRight, Moon, Sun } from 'lucide-react';
import {
  PROTOTYPE_CATALOG,
  PROTOTYPE_GROUPS,
  type PrototypeEntryMeta,
  type WanderingSceneId,
} from './suiteData';
import type { ThemeMode } from '../../components/onboarding/LeftRail';

interface PrototypeHubPageProps {
  onNavigate: (path: string) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
}

const ScenePreviewSchematic: React.FC<{ id: WanderingSceneId }> = ({ id }) => {
  switch (id) {
    case 'vocabulary':
      return (
        <div className="h-36 rounded-lg border border-stone-900/10 dark:border-white/[0.08] studio-ambient-bg p-3.5 relative overflow-hidden flex flex-col justify-between">
          <div className="grid grid-cols-3 gap-2.5">
            <div className="border-t border-stone-900/12 dark:border-white/[0.12] pt-1.5">
              <div className="text-[8px] font-mono-tabular text-stone-400 dark:text-zinc-500">
                01 · Systems
              </div>
              <div className="mt-1.5 liquid-glass-surface rounded-lg px-2 py-1.5">
                <div className="font-display text-[10.5px] font-semibold text-stone-900 dark:text-zinc-100 leading-none">
                  mitigate
                </div>
                <div className="mt-1 text-[8px] font-mono-tabular text-stone-500 dark:text-zinc-400">
                  /ˈmɪt.ɪ.ɡeɪt/
                </div>
              </div>
            </div>
            <div className="border-t border-stone-900/12 dark:border-white/[0.12] pt-1.5">
              <div className="text-[8px] font-mono-tabular text-stone-400 dark:text-zinc-500">
                02 · Reasoning
              </div>
              <div className="mt-3 liquid-glass-surface rounded-lg px-2 py-1.5">
                <div className="font-display text-[10.5px] font-semibold text-stone-900 dark:text-zinc-100 leading-none">
                  anomalous
                </div>
                <div className="mt-1 text-[8px] font-mono-tabular text-[#B85435] dark:text-[#E28564]">
                  Practice
                </div>
              </div>
            </div>
            <div className="border-t border-stone-900/12 dark:border-white/[0.12] pt-1.5">
              <div className="text-[8px] font-mono-tabular text-stone-400 dark:text-zinc-500">
                03 · Nuance
              </div>
              <div className="mt-1.5 liquid-glass-surface rounded-lg px-2 py-1.5">
                <div className="font-display text-[10.5px] font-semibold text-stone-900 dark:text-zinc-100 leading-none">
                  ephemeral
                </div>
                <div className="mt-1 text-[8px] font-mono-tabular text-stone-500 dark:text-zinc-400">
                  /ɪˈfem.ər.əl/
                </div>
              </div>
            </div>
          </div>
          <div className="mx-auto liquid-glass-surface rounded-full px-3 py-1 text-[8.5px] text-stone-700 dark:text-zinc-200 flex items-center gap-2">
            <span className="font-medium text-stone-950 dark:text-white">Semantic</span>
            <span className="opacity-50">·</span>
            <span>Mastery</span>
            <span className="opacity-50">·</span>
            <span className="font-mono-tabular">3</span>
          </div>
        </div>
      );

    case 'concept-map':
      return (
        <div className="h-36 rounded-lg border border-stone-900/10 dark:border-white/[0.08] bg-[#F1EDE4] dark:bg-[#101015] p-3 relative overflow-hidden">
          <svg
            viewBox="0 0 280 110"
            className="w-full h-full"
            aria-hidden="true"
          >
            <path
              d="M 74 34 C 115 34, 115 68, 152 68"
              fill="none"
              stroke="currentColor"
              className="text-sky-600/45 dark:text-sky-400/45"
              strokeWidth="1.5"
            />
            <path
              d="M 152 68 C 195 68, 195 44, 224 44"
              fill="none"
              stroke="currentColor"
              className="text-[#B85435]/60 dark:text-[#E28564]/60"
              strokeWidth="1.5"
              strokeDasharray="3 3"
            />
            <rect
              x="12"
              y="16"
              width="74"
              height="36"
              rx="6"
              className="fill-white dark:fill-[#181820] stroke-stone-900/15 dark:stroke-white/15"
            />
            <rect
              x="110"
              y="50"
              width="80"
              height="36"
              rx="6"
              className="fill-white dark:fill-[#181820] stroke-sky-600/40 dark:stroke-sky-400/40"
            />
            <rect
              x="206"
              y="24"
              width="64"
              height="40"
              rx="6"
              className="fill-[#B85435]/10 dark:fill-[#E28564]/15 stroke-[#B85435]/45 dark:stroke-[#E28564]/45"
            />
            <text x="20" y="37" className="fill-stone-800 dark:fill-zinc-200 text-[8px] font-medium">
              Longwave Trap
            </text>
            <text x="118" y="71" className="fill-stone-800 dark:fill-zinc-200 text-[8px] font-medium">
              Scale Inversion
            </text>
            <text x="214" y="47" className="fill-[#8A452A] dark:fill-[#E89373] text-[8px] font-medium">
              Thesis Frame
            </text>
          </svg>
        </div>
      );

    case 'reading':
      return (
        <div className="h-36 rounded-lg border border-stone-900/10 dark:border-white/[0.08] bg-[#F1EDE4] dark:bg-[#101015] p-3 grid grid-cols-12 gap-2.5">
          <div className="col-span-7 rounded bg-white/90 dark:bg-[#17171D] border border-stone-900/8 dark:border-white/[0.06] p-2.5 space-y-1.5">
            <div className="h-1.5 w-16 rounded-full bg-stone-900/20 dark:bg-white/20" />
            <div className="h-1.5 w-full rounded-full bg-stone-900/10 dark:bg-white/10" />
            <div className="h-1.5 w-11/12 rounded-full bg-amber-500/45 dark:bg-amber-400/40" />
            <div className="h-1.5 w-4/5 rounded-full bg-stone-900/10 dark:bg-white/10" />
            <div className="h-1.5 w-5/6 rounded-full bg-stone-900/10 dark:bg-white/10" />
          </div>
          <div className="col-span-5 rounded bg-white/90 dark:bg-[#17171D] border border-stone-900/8 dark:border-white/[0.06] p-2.5 flex flex-col justify-between">
            <div className="text-[9px] font-medium text-stone-700 dark:text-zinc-300">
              Q2 · Evidence
            </div>
            <div className="space-y-1">
              <div className="h-3.5 rounded bg-emerald-600/15 dark:bg-emerald-500/20 border border-emerald-600/30 dark:border-emerald-400/30" />
              <div className="h-3.5 rounded bg-stone-900/5 dark:bg-white/[0.04]" />
            </div>
          </div>
        </div>
      );

    case 'writing':
      return (
        <div className="h-36 rounded-lg border border-zinc-950/15 dark:border-white/[0.14] sim-monochrome-ambient p-2.5 grid grid-cols-12 gap-2">
          <div className="col-span-5 sim-liquid-glass-card rounded-lg p-2 flex flex-col justify-between">
            <div className="text-[8.5px] font-mono-tabular text-zinc-700 dark:text-zinc-200">
              Lecture Audio
            </div>
            <div className="flex items-center gap-0.5 h-6">
              {[40, 75, 55, 90, 62, 48, 82, 50, 70, 44].map((h, i) => (
                <span
                  key={i}
                  style={{ height: `${Math.round(h * 0.22)}px` }}
                  className={`flex-1 rounded-full ${
                    i < 6 ? 'bg-zinc-950 dark:bg-white' : 'bg-zinc-950/20 dark:bg-white/20'
                  }`}
                />
              ))}
            </div>
            <div className="h-1.5 w-4/5 rounded-full bg-zinc-950/15 dark:bg-white/15" />
          </div>
          <div className="col-span-7 sim-liquid-glass-card rounded-lg p-2 flex flex-col justify-between">
            <div className="flex justify-between text-[8px] font-mono-tabular text-zinc-500 dark:text-zinc-400">
              <span>Cut · Copy · Paste</span>
              <span>186 w</span>
            </div>
            <div className="space-y-1.5">
              <div className="h-1.5 w-full rounded-full bg-zinc-950/25 dark:bg-white/25" />
              <div className="h-1.5 w-11/12 rounded-full bg-zinc-950/15 dark:bg-white/15" />
              <div className="h-1.5 w-4/5 rounded-full bg-zinc-950/15 dark:bg-white/15" />
            </div>
          </div>
        </div>
      );

    case 'speaking':
      return (
        <div className="h-36 rounded-lg border border-stone-900/10 dark:border-white/[0.08] bg-[#F1EDE4] dark:bg-[#101015] p-3 flex flex-col justify-between">
          <div className="flex items-center justify-between text-[10px] text-stone-600 dark:text-zinc-400">
            <span>Task 1 · Oral Studio</span>
            <span className="font-mono-tabular text-[#B85435] dark:text-[#E28564]">00:34 / 00:45</span>
          </div>
          <div className="flex items-center justify-center gap-1 h-12 px-2">
            {[28, 46, 70, 52, 84, 65, 92, 48, 76, 88, 56, 40, 68, 82, 54, 38, 60, 44].map(
              (h, i) => (
                <span
                  key={i}
                  style={{ height: `${Math.round(h * 0.44)}px` }}
                  className={`w-1.5 rounded-full ${
                    i < 11
                      ? 'bg-[#B85435] dark:bg-[#E28564]'
                      : 'bg-stone-900/15 dark:bg-white/15'
                  }`}
                />
              )
            )}
          </div>
          <div className="h-5 rounded bg-white/80 dark:bg-white/[0.04] px-2 flex items-center text-[9px] text-stone-500 dark:text-zinc-400 truncate">
            “upper-story reflective roofs immediately redirect solar energy…”
          </div>
        </div>
      );

    case 'mock-exam':
      return (
        <div className="h-36 rounded-lg border border-zinc-950/15 dark:border-white/[0.14] sim-monochrome-ambient p-2.5 overflow-hidden flex flex-col gap-2">
          <div className="sim-liquid-glass rounded-lg px-2.5 py-1 flex items-center justify-between text-[9px] font-mono-tabular text-zinc-950 dark:text-white">
            <span>SECTION 1 OF 2</span>
            <span>TIME 17:42</span>
          </div>
          <div className="flex-1 grid grid-cols-12 gap-2">
            <div className="col-span-6 sim-liquid-glass-card rounded-lg p-2 space-y-1.5">
              <div className="h-1.5 w-3/4 rounded-full bg-zinc-950/25 dark:bg-white/30" />
              <div className="h-1.5 w-full rounded-full bg-zinc-950/12 dark:bg-white/15" />
              <div className="h-1.5 w-5/6 rounded-full bg-zinc-950/12 dark:bg-white/15" />
            </div>
            <div className="col-span-6 sim-liquid-glass-card rounded-lg p-2 space-y-1.5">
              <div className="h-2.5 rounded bg-zinc-950 dark:bg-white" />
              <div className="h-2.5 rounded border border-zinc-950/15 dark:border-white/20" />
              <div className="h-2.5 rounded border border-zinc-950/15 dark:border-white/20" />
            </div>
          </div>
        </div>
      );

    case 'report':
      return (
        <div className="h-36 rounded-lg border border-stone-900/10 dark:border-white/[0.08] bg-[#F1EDE4] dark:bg-[#101015] p-3 flex flex-col justify-between">
          <div className="flex items-baseline justify-between">
            <span className="font-display text-lg font-semibold text-stone-900 dark:text-zinc-100 tabular-nums">
              25 / 30
            </span>
            <span className="text-[9px] text-stone-500 dark:text-zinc-400">
              Diagnostic Report
            </span>
          </div>
          <div className="space-y-1.5">
            {[
              { label: 'Inference', pct: 86 },
              { label: 'Evidence', pct: 72 },
              { label: 'Lexical Recall', pct: 68 },
            ].map((row) => (
              <div key={row.label} className="space-y-0.5">
                <div className="flex justify-between text-[9px] text-stone-600 dark:text-zinc-400">
                  <span>{row.label}</span>
                  <span className="font-mono-tabular">{row.pct}%</span>
                </div>
                <div className="h-1 rounded-full bg-stone-900/10 dark:bg-white/10 overflow-hidden">
                  <div
                    className="h-full bg-stone-800 dark:bg-zinc-200 rounded-full"
                    style={{ width: `${row.pct}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      );
  }
};

export const PrototypeHubPage: React.FC<PrototypeHubPageProps> = ({
  onNavigate,
  theme,
  onToggleTheme,
}) => {
  const renderCard = (item: PrototypeEntryMeta) => (
    <a
      key={item.id}
      href={item.route}
      onClick={(e) => {
        e.preventDefault();
        onNavigate(item.route);
      }}
      className="group rounded-xl border border-stone-900/10 dark:border-white/[0.09] bg-[#FAF8F4]/90 dark:bg-[#111116]/90 p-5 flex flex-col justify-between gap-4 hover:border-stone-900/25 dark:hover:border-white/25 transition-colors"
    >
      <div className="space-y-3">
        <div className="flex items-center justify-between text-xs text-stone-500 dark:text-zinc-400">
          <span className="font-mono-tabular">
            {item.code} · {item.sceneType}
          </span>
          <ArrowUpRight className="w-4 h-4 text-stone-400 dark:text-zinc-500 group-hover:text-stone-900 dark:group-hover:text-white transition-colors" />
        </div>

        <ScenePreviewSchematic id={item.id} />

        <div>
          <h3 className="font-display text-lg font-semibold text-stone-900 dark:text-[#F3F2EE] group-hover:text-[#B85435] dark:group-hover:text-[#E28564] transition-colors">
            {item.name}
          </h3>
          <p className="mt-1.5 text-xs leading-relaxed text-stone-600 dark:text-zinc-400">
            {item.shortDescription}
          </p>
        </div>
      </div>

      <div className="pt-3 border-t border-stone-900/8 dark:border-white/[0.07] flex items-center justify-between text-xs">
        <span className="font-mono-tabular text-stone-500 dark:text-zinc-500">
          {item.route}
        </span>
        <span className="inline-flex items-center gap-1 font-medium text-stone-900 dark:text-zinc-200 group-hover:translate-x-0.5 transition-transform">
          Open Scene
          <ArrowRight className="w-3.5 h-3.5" />
        </span>
      </div>
    </a>
  );

  return (
    <div className="h-screen w-screen overflow-y-auto studio-ambient-bg text-stone-900 dark:text-[#F3F2EE]">
      {/* Strict 3-zone top navigation bar */}
      <header className="max-w-6xl mx-auto px-6 sm:px-10 py-5 flex items-center justify-between gap-8 border-b border-stone-900/8 dark:border-white/[0.08]">
        <a
          href="/toefl"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('/toefl');
          }}
          className="font-display text-lg font-semibold tracking-tight text-stone-900 dark:text-[#F3F2EE] whitespace-nowrap shrink-0"
        >
          Lemma AI
        </a>

        <nav className="hidden md:flex items-center gap-6 text-sm text-stone-600 dark:text-zinc-400">
          <a
            href="#knowledge"
            className="hover:text-stone-950 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            Knowledge
          </a>
          <a
            href="#practice"
            className="hover:text-stone-950 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            Practice
          </a>
          <a
            href="#evaluation"
            className="hover:text-stone-950 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            Evaluation
          </a>
          <a
            href="/toefl/components"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/toefl/components');
            }}
            className="hover:text-stone-950 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            Component Library
          </a>
          <button
            type="button"
            onClick={onToggleTheme}
            className="inline-flex items-center gap-1.5 hover:text-stone-950 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {theme === 'dark' ? (
              <>
                <Sun className="w-3.5 h-3.5" />
                <span>Light</span>
              </>
            ) : (
              <>
                <Moon className="w-3.5 h-3.5" />
                <span>Dark</span>
              </>
            )}
          </button>
        </nav>

        <div className="shrink-0">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/');
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-stone-900 dark:bg-[#F3F2EE] text-white dark:text-[#0B0B0E] text-xs font-medium hover:bg-stone-800 dark:hover:bg-white transition-colors whitespace-nowrap shrink-0"
          >
            <span>Open Learn Space</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </a>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 sm:px-10 py-12 space-y-14">
        {/* Editorial Intro */}
        <section className="max-w-3xl space-y-4">
          <div className="flex items-center gap-2 text-xs font-mono-tabular text-stone-500 dark:text-zinc-400">
            <span>Lemma AI</span>
            <span aria-hidden="true">·</span>
            <span>Wandering Mode</span>
            <span aria-hidden="true">·</span>
            <span>Prototype Suite</span>
            <span aria-hidden="true">·</span>
            <span>Version V0.1</span>
          </div>

          <h1
            className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-stone-900 dark:text-[#F3F2EE]"
            style={{ textWrap: 'balance' }}
          >
            Activity-shaped learning environments within a single TOEFL preparation thread.
          </h1>

          <p className="text-sm sm:text-base leading-relaxed text-stone-600 dark:text-zinc-400 max-w-2xl">
            Rather than compressing every study action into one universal whiteboard, this suite explores six purpose-built surfaces an agent can compose and transition between—from spatial recall canvases to strict proctored exams.
          </p>

          <div className="pt-2 flex flex-wrap items-center gap-4 text-xs text-stone-500 dark:text-zinc-400">
            <span>Active Thread: TOEFL iBT · 92 → 108 Sprint</span>
            <span aria-hidden="true">·</span>
            <a
              href="/toefl/reading"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/toefl/reading');
              }}
              className="text-[#B85435] dark:text-[#E28564] font-medium hover:underline"
            >
              Open TOEFL Reading (/toefl/reading) →
            </a>
            <span aria-hidden="true">·</span>
            <a
              href="/toefl/components"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/toefl/components');
              }}
              className="text-stone-700 dark:text-zinc-200 font-medium hover:underline"
            >
              UI Component Library (/toefl/components) →
            </a>
          </div>
        </section>

        {/* Grouped Prototype Directory */}
        {PROTOTYPE_GROUPS.map((group) => {
          const items = PROTOTYPE_CATALOG.filter((p) => p.group === group.id);
          return (
            <section key={group.id} id={group.id} className="space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 pb-3 border-b border-stone-900/10 dark:border-white/[0.08]">
                <h2 className="font-display text-xl font-semibold text-stone-900 dark:text-[#F3F2EE]">
                  {group.label}
                </h2>
                <p className="text-xs text-stone-500 dark:text-zinc-400">
                  {group.subtitle}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {items.map(renderCard)}
              </div>
            </section>
          );
        })}
      </main>
    </div>
  );
};
