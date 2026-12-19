import React from 'react';
import { ArrowRight, ArrowUpRight, Moon, Sun } from 'lucide-react';
import {
  WHITEBOARD_SCENARIOS,
  type WhiteboardScenarioId,
  type WhiteboardScenarioMeta,
} from './whiteboardData';
import type { ThemeMode } from '../../components/onboarding/LeftRail';

interface WhiteboardGalleryPageProps {
  onNavigate: (path: string) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
}

const WhiteboardCompositionSchematic: React.FC<{ id: WhiteboardScenarioId }> = ({
  id,
}) => {
  switch (id) {
    case 'explore':
      return (
        <div className="h-36 rounded-lg border border-stone-900/10 dark:border-white/[0.08] bg-[#F1EDE4] dark:bg-[#101015] p-3 relative overflow-hidden">
          <svg viewBox="0 0 280 110" className="w-full h-full" aria-hidden="true">
            {/* Radial dashed connectors */}
            <path d="M 74 36 C 92 36, 94 52, 108 54" fill="none" stroke="currentColor" className="text-stone-900/25 dark:text-white/25" strokeWidth="1.2" strokeDasharray="3 3" />
            <path d="M 178 54 C 194 54, 198 34, 212 34" fill="none" stroke="currentColor" className="text-[#0284C7]/55 dark:text-[#60A5FA]/55" strokeWidth="1.2" />
            <path d="M 143 86 C 143 96, 175 94, 206 88" fill="none" stroke="currentColor" className="text-[#B85435]/55 dark:text-[#E28564]/55" strokeWidth="1.2" strokeDasharray="3 3" />

            {/* Peripheral intuition card */}
            <rect x="12" y="18" width="62" height="36" rx="6" className="fill-white/95 dark:fill-[#17171D] stroke-stone-900/15 dark:stroke-white/15" />
            <text x="19" y="34" className="fill-stone-600 dark:fill-zinc-400 text-[7px]">Intuition</text>
            <text x="19" y="45" className="fill-stone-900 dark:fill-zinc-100 text-[7.5px] font-mono-tabular">Δy / h</text>

            {/* Center interactive graph */}
            <rect x="106" y="22" width="74" height="64" rx="8" className="fill-white dark:fill-[#1A1A22] stroke-[#B85435]/50 dark:stroke-[#E28564]/50" />
            <path d="M 114 74 Q 140 82 172 30" fill="none" stroke="currentColor" className="text-stone-900 dark:text-zinc-100" strokeWidth="1.4" />
            <line x1="118" y1="76" x2="174" y2="34" stroke="currentColor" className="text-[#0284C7] dark:text-[#60A5FA]" strokeWidth="1.2" />
            <circle cx="135" cy="63" r="2.5" className="fill-[#B85435] dark:fill-[#E28564]" />
            <circle cx="161" cy="44" r="2.5" className="fill-[#0284C7] dark:fill-[#60A5FA]" />

            {/* Right convergence card */}
            <rect x="210" y="16" width="58" height="36" rx="6" className="fill-white/95 dark:fill-[#17171D] stroke-[#0284C7]/35 dark:stroke-[#60A5FA]/35" />
            <text x="217" y="32" className="fill-[#0284C7] dark:fill-[#60A5FA] text-[7px]">Layer 1–3</text>
            <text x="217" y="44" className="fill-stone-900 dark:fill-zinc-100 text-[7.5px] font-mono-tabular">h → 0</text>

            {/* Sticky */}
            <rect x="206" y="70" width="62" height="28" rx="6" className="fill-[#FAF3DF] dark:fill-[#1E1A14] stroke-[#B85435]/35 dark:stroke-[#E28564]/35" />
            <text x="214" y="87" className="fill-[#8A452A] dark:fill-[#E89373] text-[7px]">Agent Note</text>
          </svg>
        </div>
      );

    case 'derive':
      return (
        <div className="h-36 rounded-lg border border-stone-900/10 dark:border-white/[0.08] bg-[#F1EDE4] dark:bg-[#101015] p-3 relative overflow-hidden">
          <svg viewBox="0 0 280 110" className="w-full h-full" aria-hidden="true">
            {/* Step-to-step chain */}
            <line x1="72" y1="36" x2="96" y2="36" stroke="currentColor" className="text-emerald-600/60 dark:text-emerald-400/60" strokeWidth="1.4" />
            <line x1="166" y1="36" x2="190" y2="36" stroke="currentColor" className="text-emerald-600/60 dark:text-emerald-400/60" strokeWidth="1.4" />
            <path d="M 225 56 C 225 76, 175 76, 175 76" fill="none" stroke="currentColor" className="text-[#B85435]/55 dark:text-[#E28564]/55" strokeWidth="1.4" />

            <rect x="12" y="16" width="60" height="40" rx="6" className="fill-white dark:fill-[#17171D] stroke-stone-900/15 dark:stroke-white/15" />
            <text x="19" y="33" className="fill-stone-500 dark:fill-zinc-400 text-[7px]">Given</text>
            <text x="19" y="45" className="fill-stone-900 dark:fill-zinc-100 text-[8px] font-mono-tabular">x²+3x</text>

            <rect x="96" y="16" width="70" height="40" rx="6" className="fill-white dark:fill-[#17171D] stroke-emerald-600/45 dark:stroke-emerald-400/45" />
            <text x="103" y="33" className="fill-emerald-700 dark:fill-emerald-300 text-[7px]">Step 01 ✓</text>
            <text x="103" y="45" className="fill-stone-900 dark:fill-zinc-100 text-[7.5px] font-mono-tabular">Quotient</text>

            <rect x="190" y="16" width="74" height="40" rx="6" className="fill-white dark:fill-[#17171D] stroke-emerald-600/45 dark:stroke-emerald-400/45" />
            <text x="197" y="33" className="fill-emerald-700 dark:fill-emerald-300 text-[7px]">Step 02 ✓</text>
            <text x="197" y="45" className="fill-stone-900 dark:fill-zinc-100 text-[7.5px] font-mono-tabular">(2xh+h²)/h</text>

            <rect x="96" y="64" width="80" height="34" rx="6" className="fill-white dark:fill-[#17171D] stroke-[#B85435]/50 dark:stroke-[#E28564]/50" />
            <text x="103" y="79" className="fill-[#B85435] dark:fill-[#E28564] text-[7px]">Step 04 · Limit</text>
            <text x="103" y="90" className="fill-stone-900 dark:fill-zinc-100 text-[7.5px] font-mono-tabular">2x + 3</text>

            <rect x="194" y="68" width="70" height="28" rx="6" className="fill-[#FAF3DF] dark:fill-[#1E1A14] stroke-[#B85435]/35 dark:stroke-[#E28564]/35" />
            <text x="202" y="85" className="fill-[#8A452A] dark:fill-[#E89373] text-[7px]">Agent Hint</text>
          </svg>
        </div>
      );

    case 'practice':
      return (
        <div className="h-36 rounded-lg border border-stone-900/10 dark:border-white/[0.08] bg-[#F1EDE4] dark:bg-[#101015] p-3 relative overflow-hidden">
          <svg viewBox="0 0 280 110" className="w-full h-full" aria-hidden="true">
            {/* Dimmed periphery */}
            <rect x="14" y="20" width="52" height="58" rx="6" className="fill-white/40 dark:fill-[#17171D]/40 stroke-stone-900/10 dark:stroke-white/10" opacity="0.45" />
            <text x="20" y="38" className="fill-stone-500 text-[6.5px]" opacity="0.6">Dimmed</text>

            {/* Tight aligned focus corridor */}
            <rect x="82" y="14" width="116" height="32" rx="6" className="fill-white dark:fill-[#17171D] stroke-[#B85435]/45 dark:stroke-[#E28564]/45" />
            <text x="90" y="29" className="fill-stone-500 dark:fill-zinc-400 text-[7px]">Task 01 · Power Rule</text>
            <text x="90" y="40" className="fill-stone-900 dark:fill-zinc-100 text-[8px] font-mono-tabular">d/dx(3x² − 4x + 7)</text>

            <rect x="82" y="54" width="116" height="40" rx="6" className="fill-white dark:fill-[#1A1A22] stroke-emerald-600/45 dark:stroke-emerald-400/45" />
            <text x="90" y="70" className="fill-emerald-700 dark:fill-emerald-300 text-[7px]">Response Corridor</text>
            <text x="90" y="84" className="fill-stone-900 dark:fill-zinc-100 text-[8.5px] font-mono-tabular">6x − 4   ✓</text>

            {/* Aux check */}
            <rect x="212" y="20" width="54" height="58" rx="6" className="fill-white/85 dark:fill-[#17171D] stroke-[#0284C7]/30 dark:stroke-[#60A5FA]/30" />
            <text x="219" y="38" className="fill-[#0284C7] dark:fill-[#60A5FA] text-[7px]">Probe</text>
          </svg>
        </div>
      );

    case 'experiment':
      return (
        <div className="h-36 rounded-lg border border-stone-900/10 dark:border-white/[0.08] bg-[#F1EDE4] dark:bg-[#101015] p-3 relative overflow-hidden">
          <svg viewBox="0 0 280 110" className="w-full h-full" aria-hidden="true">
            {/* Console */}
            <rect x="12" y="14" width="60" height="54" rx="6" className="fill-white dark:fill-[#1A1A22] stroke-[#B85435]/45 dark:stroke-[#E28564]/45" />
            <text x="19" y="30" className="fill-[#B85435] dark:fill-[#E28564] text-[7px]">a, b, c</text>
            <line x1="19" y1="42" x2="64" y2="42" stroke="currentColor" className="text-stone-900/20 dark:text-white/20" strokeWidth="2" />
            <circle cx="46" cy="42" r="3" className="fill-[#B85435] dark:fill-[#E28564]" />
            <line x1="19" y1="54" x2="64" y2="54" stroke="currentColor" className="text-stone-900/20 dark:text-white/20" strokeWidth="2" />
            <circle cx="32" cy="54" r="3" className="fill-[#0284C7] dark:fill-[#60A5FA]" />

            {/* f(x) */}
            <rect x="84" y="14" width="84" height="54" rx="6" className="fill-white dark:fill-[#17171D] stroke-stone-900/15 dark:stroke-white/15" />
            <path d="M 94 24 Q 126 64 158 24" fill="none" stroke="currentColor" className="text-stone-900 dark:text-zinc-100" strokeWidth="1.4" />
            <text x="91" y="25" className="fill-stone-500 text-[6.5px]">f(x)</text>

            {/* f'(x) */}
            <rect x="180" y="14" width="84" height="54" rx="6" className="fill-white dark:fill-[#17171D] stroke-[#0284C7]/40 dark:stroke-[#60A5FA]/40" />
            <line x1="190" y1="58" x2="254" y2="24" stroke="currentColor" className="text-[#0284C7] dark:text-[#60A5FA]" strokeWidth="1.4" />
            <text x="187" y="25" className="fill-[#0284C7] dark:fill-[#60A5FA] text-[6.5px]">f′(x)</text>

            {/* Pinned Snapshots */}
            <rect x="84" y="76" width="84" height="22" rx="5" className="fill-white/90 dark:fill-[#17171D] stroke-emerald-600/35 dark:stroke-emerald-400/35" />
            <text x="92" y="90" className="fill-emerald-700 dark:fill-emerald-300 text-[7px]">Snapshot 01</text>
            <rect x="180" y="76" width="84" height="22" rx="5" className="fill-white/90 dark:fill-[#17171D] stroke-emerald-600/35 dark:stroke-emerald-400/35" />
            <text x="188" y="90" className="fill-emerald-700 dark:fill-emerald-300 text-[7px]">Snapshot 02</text>
          </svg>
        </div>
      );

    case 'review':
      return (
        <div className="h-36 rounded-lg border border-stone-900/10 dark:border-white/[0.08] bg-[#F1EDE4] dark:bg-[#101015] p-3 relative overflow-hidden">
          <svg viewBox="0 0 280 110" className="w-full h-full" aria-hidden="true">
            <line x1="82" y1="44" x2="106" y2="44" stroke="currentColor" className="text-[#B91C1C]/65 dark:text-[#F87171]/65" strokeWidth="1.4" />
            <path d="M 182 44 C 198 44, 198 30, 212 30" fill="none" stroke="currentColor" className="text-[#0284C7]/60 dark:text-[#60A5FA]/60" strokeWidth="1.3" strokeDasharray="3 3" />

            <rect x="12" y="16" width="70" height="58" rx="6" className="fill-white dark:fill-[#17171D] stroke-stone-900/15 dark:stroke-white/15" />
            <text x="19" y="33" className="fill-stone-500 text-[6.5px]">Attempt Trace</text>
            <text x="19" y="48" className="fill-[#B91C1C] dark:fill-[#F87171] text-[7.5px] font-mono-tabular">3x² + 2x</text>

            <rect x="106" y="16" width="76" height="58" rx="6" className="fill-white dark:fill-[#17171D] stroke-[#B91C1C]/45 dark:stroke-[#F87171]/45" />
            <text x="113" y="33" className="fill-[#B91C1C] dark:fill-[#F87171] text-[6.5px]">Error Origin</text>
            <text x="113" y="48" className="fill-emerald-700 dark:fill-emerald-300 text-[7.5px] font-mono-tabular">→ 3x² + 2</text>

            <rect x="212" y="14" width="56" height="32" rx="6" className="fill-[#FAF3DF] dark:fill-[#1E1A14] stroke-[#0284C7]/45 dark:stroke-[#60A5FA]/45" />
            <text x="218" y="32" className="fill-stone-800 dark:fill-zinc-200 text-[6.5px]">n = 1 Rule</text>

            <rect x="212" y="54" width="56" height="32" rx="6" className="fill-white/80 dark:fill-[#17171D] stroke-stone-900/12 dark:stroke-white/12" />
            <text x="218" y="72" className="fill-stone-500 text-[6.5px]">x = 0 Slope</text>
          </svg>
        </div>
      );
  }
};

export const WhiteboardGalleryPage: React.FC<WhiteboardGalleryPageProps> = ({
  onNavigate,
  theme,
  onToggleTheme,
}) => {
  const renderCard = (item: WhiteboardScenarioMeta) => (
    <a
      key={item.id}
      href={item.route}
      onClick={(e) => {
        e.preventDefault();
        onNavigate(item.route);
      }}
      className="group rounded-xl border border-stone-900/10 dark:border-white/[0.09] bg-[#FAF8F4]/92 dark:bg-[#111116]/92 p-5 flex flex-col justify-between gap-4 hover:border-stone-900/25 dark:hover:border-white/25 transition-colors"
    >
      <div className="space-y-3">
        <div className="flex items-center justify-between text-xs text-stone-500 dark:text-zinc-400">
          <span className="font-mono-tabular">
            {item.code} · {item.rhythmLabel}
          </span>
          <ArrowUpRight className="w-4 h-4 text-stone-400 dark:text-zinc-500 group-hover:text-stone-900 dark:group-hover:text-white transition-colors" />
        </div>

        <WhiteboardCompositionSchematic id={item.id} />

        <div>
          <h3 className="font-display text-lg font-semibold text-stone-900 dark:text-[#F3F2EE] group-hover:text-[#B85435] dark:group-hover:text-[#E28564] transition-colors">
            {item.title}
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-stone-600 dark:text-zinc-400">
            {item.description}
          </p>
        </div>

        <div className="pt-2 border-t border-stone-900/7 dark:border-white/[0.06] space-y-1 text-[11px]">
          <div className="text-stone-500 dark:text-zinc-400">
            <span className="font-medium text-stone-700 dark:text-zinc-200">Composition:</span>{' '}
            {item.compositionModel}
          </div>
          <div className="text-stone-500 dark:text-zinc-400">
            <span className="font-medium text-stone-700 dark:text-zinc-200">Agent Role:</span>{' '}
            {item.agentRole}
          </div>
        </div>
      </div>

      <div className="pt-3 border-t border-stone-900/8 dark:border-white/[0.07] flex items-center justify-between text-xs">
        <span className="font-mono-tabular text-stone-500 dark:text-zinc-500">
          {item.route}
        </span>
        <span className="inline-flex items-center gap-1 font-medium text-stone-900 dark:text-zinc-200 group-hover:translate-x-0.5 transition-transform">
          Open on Whiteboard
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
          href="/whiteboard/index"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('/whiteboard/index');
          }}
          className="font-display text-lg font-semibold tracking-tight text-stone-900 dark:text-[#F3F2EE] whitespace-nowrap shrink-0"
        >
          Lemma AI
        </a>

        <nav className="hidden md:flex items-center gap-6 text-sm text-stone-600 dark:text-zinc-400">
          <a
            href="/whiteboard/explore"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/whiteboard/explore');
            }}
            className="hover:text-stone-950 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            Explore
          </a>
          <a
            href="/whiteboard/derive"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/whiteboard/derive');
            }}
            className="hover:text-stone-950 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            Derive
          </a>
          <a
            href="/whiteboard/practice"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/whiteboard/practice');
            }}
            className="hover:text-stone-950 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            Practice
          </a>
          <a
            href="/calculus/index"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/calculus/index');
            }}
            className="hover:text-stone-950 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            Calculus Suite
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

      <main className="max-w-6xl mx-auto px-6 sm:px-10 py-12 space-y-12">
        <section className="max-w-3xl space-y-4">
          <div className="flex items-center gap-2 text-xs font-mono-tabular text-stone-500 dark:text-zinc-400">
            <span>Lemma AI</span>
            <span aria-hidden="true">·</span>
            <span>Wandering Mode</span>
            <span aria-hidden="true">·</span>
            <span>Whiteboard Scenarios Demo</span>
          </div>

          <h1
            className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-stone-900 dark:text-[#F3F2EE]"
            style={{ textWrap: 'balance' }}
          >
            One spatial whiteboard adapting its composition and rhythm across five calculus tasks.
          </h1>

          <p className="text-sm sm:text-base leading-relaxed text-stone-600 dark:text-zinc-400 max-w-2xl">
            Every scenario runs inside the exact same Wandering Mode whiteboard surface—reusing draggable spatial objects, Liquid Glass tools, live SVG connectors, and Agent canvas interventions—while reshaping density, spatial flow, and pacing to fit the cognitive moment.
          </p>

          <div className="pt-2 flex flex-wrap items-center gap-4 text-xs text-stone-500 dark:text-zinc-400">
            <a
              href="/whiteboard/explore"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/whiteboard/explore');
              }}
              className="text-[#B85435] dark:text-[#E28564] font-medium hover:underline"
            >
              Start with Concept Exploration (/whiteboard/explore) →
            </a>
            <span aria-hidden="true">·</span>
            <a
              href="/toefl"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/toefl');
              }}
              className="hover:underline"
            >
              TOEFL Suite (/toefl)
            </a>
          </div>
        </section>

        <section className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 pb-3 border-b border-stone-900/10 dark:border-white/[0.08]">
            <h2 className="font-display text-xl font-semibold text-stone-900 dark:text-[#F3F2EE]">
              Five Scenarios on One Whiteboard
            </h2>
            <p className="text-xs text-stone-500 dark:text-zinc-400">
              Drag objects, pan/zoom the board, or ask the Agent to reorganize each canvas live
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {WHITEBOARD_SCENARIOS.map(renderCard)}
          </div>
        </section>
      </main>
    </div>
  );
};
