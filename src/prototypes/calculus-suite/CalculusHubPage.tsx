import React from 'react';
import { ArrowRight, ArrowUpRight, Moon, Sun } from 'lucide-react';
import { CALCULUS_CATALOG, type CalculusSceneId, type CalculusSceneMeta } from './calculusData';
import { KaTeXNode } from './components/MathRender';
import type { ThemeMode } from '../../components/onboarding/LeftRail';

interface CalculusHubPageProps {
  onNavigate: (path: string) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
}

const HUB_GROUPS: {
  id: string;
  label: string;
  subtitle: string;
  sceneIds: CalculusSceneId[];
}[] = [
  {
    id: 'foundations',
    label: '01 · Geometric & Conceptual Foundations',
    subtitle: 'Observe tangent convergence directly and inspect equations as interactive objects.',
    sceneIds: ['explore', 'explain'],
  },
  {
    id: 'inquiry',
    label: '02 · Symbolic Construction & Inquiry',
    subtitle: 'Build rigorous derivations step by step and test parameter hypotheses on linked plots.',
    sceneIds: ['derive', 'lab'],
  },
  {
    id: 'mastery',
    label: '03 · Problem Solving & Diagnostic Review',
    subtitle: 'Verify differentiation fluency across six exercise formats and isolate exact reasoning slips.',
    sceneIds: ['practice', 'review'],
  },
];

const CalculusSceneSchematic: React.FC<{ id: CalculusSceneId }> = ({ id }) => {
  switch (id) {
    case 'explore':
      return (
        <div className="h-36 rounded-lg border border-stone-900/10 dark:border-white/[0.08] bg-[#F1EDE4] dark:bg-[#101015] p-3 relative overflow-hidden">
          <svg viewBox="0 0 280 110" className="w-full h-full" aria-hidden="true">
            {/* Subtle coordinate axes */}
            <line
              x1="18"
              y1="92"
              x2="262"
              y2="92"
              stroke="currentColor"
              className="text-stone-900/15 dark:text-white/15"
              strokeWidth="1"
            />
            <line
              x1="56"
              y1="10"
              x2="56"
              y2="100"
              stroke="currentColor"
              className="text-stone-900/15 dark:text-white/15"
              strokeWidth="1"
            />
            {/* Parabola f(x) */}
            <path
              d="M 28 36 Q 92 122 232 14"
              fill="none"
              stroke="currentColor"
              className="text-stone-900 dark:text-zinc-100"
              strokeWidth="1.75"
            />
            {/* Tangent line at P */}
            <line
              x1="78"
              y1="104"
              x2="214"
              y2="46"
              stroke="currentColor"
              className="text-[#B85435] dark:text-[#E28564]"
              strokeWidth="1.5"
              strokeDasharray="4 3"
            />
            {/* Secant line P -> Q */}
            <line
              x1="72"
              y1="98"
              x2="236"
              y2="12"
              stroke="currentColor"
              className="text-[#0284C7] dark:text-[#60A5FA]"
              strokeWidth="1.6"
            />
            {/* Delta x / Delta y triangle */}
            <path
              d="M 122 76 L 198 76 L 198 32"
              fill="none"
              stroke="currentColor"
              className="text-[#0284C7]/45 dark:text-[#60A5FA]/45"
              strokeWidth="1"
              strokeDasharray="2 2"
            />
            <circle cx="122" cy="76" r="3.5" className="fill-[#B85435] dark:fill-[#E28564]" />
            <circle cx="198" cy="32" r="3.5" className="fill-[#0284C7] dark:fill-[#60A5FA]" />
            <text x="115" y="66" className="fill-[#B85435] dark:fill-[#E28564] text-[8px] font-mono-tabular">
              P(x₀)
            </text>
            <text x="204" y="34" className="fill-[#0284C7] dark:fill-[#60A5FA] text-[8px] font-mono-tabular">
              Q(x₀+h)
            </text>
            <text x="148" y="88" className="fill-stone-500 dark:fill-zinc-400 text-[8px] font-mono-tabular">
              h → 0
            </text>
          </svg>
        </div>
      );

    case 'explain':
      return (
        <div className="h-36 rounded-lg border border-stone-900/10 dark:border-white/[0.08] bg-[#F1EDE4] dark:bg-[#101015] p-3.5 flex flex-col justify-between">
          <div className="flex items-center justify-between text-[9px] font-mono-tabular text-stone-500 dark:text-zinc-400">
            <span>Eq. (1.2) · Limit Definition</span>
            <span className="text-[#B85435] dark:text-[#E28564]">2 Symbols Selected</span>
          </div>
          <div className="rounded bg-white/90 dark:bg-[#17171D] border border-stone-900/8 dark:border-white/[0.06] px-3 py-2 text-xs text-stone-900 dark:text-zinc-100 flex items-center justify-center overflow-hidden">
            <KaTeXNode tex={"f'(x) = \\lim_{h \\to 0} \\frac{f(x+h) - f(x)}{h}"} />
          </div>
          <div className="grid grid-cols-3 gap-1.5 text-[8.5px] font-mono-tabular">
            <div className="rounded px-2 py-1 bg-[#B85435]/10 dark:bg-[#E28564]/15 text-[#9A3412] dark:text-[#F5B99B] truncate">
              f(x+h)-f(x) · Rise
            </div>
            <div className="rounded px-2 py-1 bg-sky-600/10 dark:bg-sky-400/15 text-sky-700 dark:text-sky-300 truncate">
              h · Step Width
            </div>
            <div className="rounded px-2 py-1 bg-stone-900/5 dark:bg-white/[0.06] text-stone-600 dark:text-zinc-300 truncate">
              f&apos;(x) · Slope
            </div>
          </div>
        </div>
      );

    case 'derive':
      return (
        <div className="h-36 rounded-lg border border-stone-900/10 dark:border-white/[0.08] bg-[#F1EDE4] dark:bg-[#101015] p-3 flex flex-col justify-between">
          <div className="space-y-1.5">
            <div className="rounded px-2.5 py-1 bg-stone-900/5 dark:bg-white/[0.04] flex items-center justify-between text-[8.5px] font-mono-tabular text-stone-500 dark:text-zinc-400">
              <span>READ-ONLY · GIVEN</span>
              <span className="text-stone-800 dark:text-zinc-200">f(x) = x² + 3x</span>
            </div>
            <div className="rounded px-2.5 py-1.5 bg-white/95 dark:bg-[#17171D] border border-[#047857]/35 dark:border-[#34D399]/35 flex items-center justify-between text-[9px] font-mono-tabular">
              <span className="text-stone-900 dark:text-zinc-100">
                [(x+h)² + 3(x+h) - x² - 3x] / h
              </span>
              <span className="text-[#047857] dark:text-[#34D399] font-semibold">Valid</span>
            </div>
            <div className="rounded px-2.5 py-1 bg-[#B85435]/8 dark:bg-[#E28564]/12 flex items-center justify-between text-[8.5px] font-mono-tabular text-[#9A3412] dark:text-[#F5B99B]">
              <span>AGENT · NEXT</span>
              <span>Cancel h ≠ 0</span>
            </div>
          </div>
          <div className="flex items-center justify-between text-[8px] font-mono-tabular text-stone-400 dark:text-zinc-500">
            <span>5-Region Symbolic IDE</span>
            <span>Equivalence Checked</span>
          </div>
        </div>
      );

    case 'lab':
      return (
        <div className="h-36 rounded-lg border border-stone-900/10 dark:border-white/[0.08] bg-[#F1EDE4] dark:bg-[#101015] p-3 flex flex-col justify-between">
          <svg viewBox="0 0 280 86" className="w-full h-20" aria-hidden="true">
            {/* Shared x0 probe */}
            <line
              x1="158"
              y1="6"
              x2="158"
              y2="82"
              stroke="currentColor"
              className="text-[#B85435]/60 dark:text-[#E28564]/60"
              strokeWidth="1"
              strokeDasharray="3 2"
            />
            {/* Upper plot f(x) */}
            <line x1="16" y1="36" x2="264" y2="36" stroke="currentColor" className="text-stone-900/12 dark:text-white/12" strokeWidth="1" />
            <path
              d="M 42 10 Q 126 56 238 8"
              fill="none"
              stroke="currentColor"
              className="text-stone-900 dark:text-zinc-100"
              strokeWidth="1.5"
            />
            <circle cx="158" cy="30" r="3" className="fill-[#B85435] dark:fill-[#E28564]" />

            {/* Lower plot f'(x) */}
            <line x1="16" y1="68" x2="264" y2="68" stroke="currentColor" className="text-stone-900/12 dark:text-white/12" strokeWidth="1" />
            <line
              x1="46"
              y1="82"
              x2="236"
              y2="46"
              stroke="currentColor"
              className="text-[#0284C7] dark:text-[#60A5FA]"
              strokeWidth="1.6"
            />
            <circle cx="158" cy="61" r="3" className="fill-[#0284C7] dark:fill-[#60A5FA]" />
          </svg>
          <div className="flex items-center justify-between text-[8.5px] font-mono-tabular text-stone-600 dark:text-zinc-400">
            <span>a = 1.0 · b = -2.0 · c = 1.5</span>
            <span className="text-[#0284C7] dark:text-[#60A5FA]">f&apos;(x₀) = 0.00</span>
          </div>
        </div>
      );

    case 'practice':
      return (
        <div className="h-36 rounded-lg border border-stone-900/10 dark:border-white/[0.08] bg-[#F1EDE4] dark:bg-[#101015] p-3 flex flex-col justify-between">
          <div className="flex items-center justify-between text-[8.5px] font-mono-tabular text-stone-500 dark:text-zinc-400">
            <span>6 Exercise Modes</span>
            <span>Format 02 · Symbolic</span>
          </div>
          <div className="rounded bg-white/95 dark:bg-[#17171D] border border-stone-900/8 dark:border-white/[0.06] px-2.5 py-2 text-xs text-stone-900 dark:text-zinc-100">
            <KaTeXNode tex={"\\frac{d}{dx}(3x^2 - 4x + 7) = 6x - 4"} />
          </div>
          <div className="grid grid-cols-3 gap-1.5 text-[8px] font-mono-tabular text-stone-500 dark:text-zinc-400">
            <div className="rounded px-2 py-1 bg-white/80 dark:bg-white/[0.04] truncate">
              Graph Match
            </div>
            <div className="rounded px-2 py-1 bg-[#047857]/12 dark:bg-[#34D399]/15 text-[#047857] dark:text-[#34D399] truncate">
              Step Order
            </div>
            <div className="rounded px-2 py-1 bg-white/80 dark:bg-white/[0.04] truncate">
              Proof Audit
            </div>
          </div>
        </div>
      );

    case 'review':
      return (
        <div className="h-36 rounded-lg border border-stone-900/10 dark:border-white/[0.08] bg-[#F1EDE4] dark:bg-[#101015] p-3 grid grid-cols-12 gap-2">
          <div className="col-span-6 rounded bg-white/95 dark:bg-[#17171D] border border-[#B91C1C]/30 dark:border-[#F87171]/30 p-2.5 flex flex-col justify-between">
            <div className="text-[8px] font-mono-tabular text-[#B91C1C] dark:text-[#F87171]">
              LEARNER TRACE · STEP 2
            </div>
            <div className="text-xs text-[#B91C1C] dark:text-[#F87171] line-through opacity-85">
              <KaTeXNode tex={'3x^2 + 2x'} />
            </div>
            <div className="text-[8px] text-stone-500 dark:text-zinc-400 truncate">
              Retained x on linear term
            </div>
          </div>
          <div className="col-span-6 rounded bg-white/95 dark:bg-[#17171D] border border-[#047857]/30 dark:border-[#34D399]/30 p-2.5 flex flex-col justify-between">
            <div className="text-[8px] font-mono-tabular text-[#047857] dark:text-[#34D399]">
              VALIDATED RULE
            </div>
            <div className="text-xs text-[#047857] dark:text-[#34D399]">
              <KaTeXNode tex={'3x^2 + 2'} />
            </div>
            <div className="text-[8px] text-stone-500 dark:text-zinc-400 truncate">
              d/dx(2x) = 2 · x⁰
            </div>
          </div>
        </div>
      );
  }
};

export const CalculusHubPage: React.FC<CalculusHubPageProps> = ({
  onNavigate,
  theme,
  onToggleTheme,
}) => {
  const renderCard = (item: CalculusSceneMeta) => (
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
            {item.code} · {item.environmentType}
          </span>
          <ArrowUpRight className="w-4 h-4 text-stone-400 dark:text-zinc-500 group-hover:text-stone-900 dark:group-hover:text-white transition-colors" />
        </div>

        <CalculusSceneSchematic id={item.id} />

        <div>
          <div className="flex items-baseline justify-between gap-2">
            <h3 className="font-display text-lg font-semibold text-stone-900 dark:text-[#F3F2EE] group-hover:text-[#B85435] dark:group-hover:text-[#E28564] transition-colors">
              {item.name}
            </h3>
            <span className="text-[11px] font-mono-tabular text-stone-500 dark:text-zinc-400 shrink-0">
              {item.cognitiveMode}
            </span>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-stone-600 dark:text-zinc-400">
            {item.description}
          </p>
        </div>
      </div>

      <div className="pt-3 border-t border-stone-900/8 dark:border-white/[0.07] flex items-center justify-between text-xs">
        <span className="font-mono-tabular text-stone-500 dark:text-zinc-500">
          {item.route}
        </span>
        <span className="inline-flex items-center gap-1 font-medium text-stone-900 dark:text-zinc-200 group-hover:translate-x-0.5 transition-transform">
          Open Environment
          <ArrowRight className="w-3.5 h-3.5" />
        </span>
      </div>
    </a>
  );

  return (
    <div className="h-screen w-screen overflow-y-auto studio-ambient-bg text-stone-900 dark:text-[#F3F2EE]">
      {/* Strict 3-zone single-line top navigation bar */}
      <header className="max-w-6xl mx-auto px-6 sm:px-10 py-5 flex items-center justify-between gap-8 border-b border-stone-900/8 dark:border-white/[0.08]">
        <a
          href="/calculus/index"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('/calculus/index');
          }}
          className="font-display text-lg font-semibold tracking-tight text-stone-900 dark:text-[#F3F2EE] whitespace-nowrap shrink-0"
        >
          Lemma AI
        </a>

        <nav className="hidden md:flex items-center gap-6 text-sm text-stone-600 dark:text-zinc-400">
          <a
            href="#foundations"
            className="hover:text-stone-950 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            Foundations
          </a>
          <a
            href="#inquiry"
            className="hover:text-stone-950 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            Inquiry
          </a>
          <a
            href="#mastery"
            className="hover:text-stone-950 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            Mastery
          </a>
          <a
            href="/toefl"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/toefl');
            }}
            className="hover:text-stone-950 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            TOEFL Suite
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
            <span>Calculus Learning Environments</span>
            <span aria-hidden="true">·</span>
            <span>V0.1</span>
          </div>

          <h1
            className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-stone-900 dark:text-[#F3F2EE]"
            style={{ textWrap: 'balance' }}
          >
            Six computational environments shaped around how mathematical understanding happens.
          </h1>

          <p className="text-sm sm:text-base leading-relaxed text-stone-600 dark:text-zinc-400 max-w-2xl">
            Centered on derivatives as a continuous thread, each workspace adapts its spatial rules, symbolic primitives, and agent role to the cognitive task—moving smoothly from geometric intuition to formal proof and diagnostic reasoning.
          </p>

          <div className="pt-2 flex flex-wrap items-center gap-4 text-xs text-stone-500 dark:text-zinc-400">
            <span>Active Thread: Differential Calculus · Secant to Symbolic Proof</span>
            <span aria-hidden="true">·</span>
            <a
              href="/calculus/explore"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/calculus/explore');
              }}
              className="text-[#B85435] dark:text-[#E28564] font-medium hover:underline"
            >
              Launch P01 Concept Exploration (/calculus/explore) →
            </a>
            <span aria-hidden="true">·</span>
            <a
              href="/calculus/review"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/calculus/review');
              }}
              className="text-stone-700 dark:text-zinc-200 font-medium hover:underline"
            >
              Inspect Error Dossier (/calculus/review) →
            </a>
          </div>
        </section>

        {/* Grouped Environment Directory */}
        {HUB_GROUPS.map((group) => {
          const items = group.sceneIds
            .map((sceneId) => CALCULUS_CATALOG.find((item) => item.id === sceneId))
            .filter((item): item is CalculusSceneMeta => Boolean(item));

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
