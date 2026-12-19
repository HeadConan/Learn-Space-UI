import React, { useMemo, useState } from 'react';
import { ArrowRight, BookOpen, Sparkles } from 'lucide-react';
import { EXPLAIN_SECTIONS } from './calculusData';
import { CalculusSceneChrome } from './components/CalculusSceneChrome';
import {
  AnnotatedEquation,
  ExpandableDerivation,
  InlineEquation,
  KaTeXNode,
} from './components/MathRender';
import {
  InteractiveMathGraph,
  type GraphViewportState,
} from './components/InteractiveMathGraph';
import type { ThemeMode } from '../../components/onboarding/LeftRail';

interface ExplainWorkspaceProps {
  onNavigate: (path: string) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
}

export const ExplainWorkspace: React.FC<ExplainWorkspaceProps> = ({
  onNavigate,
  theme,
  onToggleTheme,
}) => {
  const [activeSectionId, setActiveSectionId] = useState(EXPLAIN_SECTIONS[1].id);
  const [selectedEqSectionId, setSelectedEqSectionId] = useState<string>(
    EXPLAIN_SECTIONS[1].id
  );
  const [activeHotspotId, setActiveHotspotId] = useState<string>('hs-lim');
  const [miniH, setMiniH] = useState<number>(0.85);
  const [miniViewport, setMiniViewport] = useState<GraphViewportState>({
    centerX: 1.2,
    centerY: 2.0,
    pixelsPerUnit: 52,
  });

  const allHotspots = useMemo(
    () => EXPLAIN_SECTIONS.flatMap((s) => s.hotspots),
    []
  );
  const activeHotspot =
    allHotspots.find((h) => h.id === activeHotspotId) ?? allHotspots[0];

  const jumpToSection = (id: string) => {
    setActiveSectionId(id);
    setSelectedEqSectionId(id);
    const sec = EXPLAIN_SECTIONS.find((s) => s.id === id);
    if (sec?.hotspots[0]) {
      setActiveHotspotId(sec.hotspots[0].id);
    }
    const el = document.getElementById(id);
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden studio-ambient-bg text-stone-900 dark:text-[#F3F2EE]">
      <CalculusSceneChrome
        currentScene="explain"
        onNavigate={onNavigate}
        theme={theme}
        onToggleTheme={onToggleTheme}
      />

      <div className="flex-1 overflow-y-auto">
        <div className="max-w-[1260px] mx-auto px-6 sm:px-10 py-10 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Left/Center 8 cols: Editorial Mathematical Reading Column */}
          <article className="lg:col-span-8 space-y-12 max-w-[68ch]">
            {/* Editorial Chapter Header */}
            <header className="space-y-4 pb-8 border-b border-stone-900/10 dark:border-white/[0.09]">
              <div className="flex items-center gap-2 text-xs font-mono-tabular text-stone-500 dark:text-zinc-400">
                <span>P02</span>
                <span aria-hidden="true">·</span>
                <span>Differential Calculus Monograph</span>
                <span aria-hidden="true">·</span>
                <span>Limit Definition</span>
              </div>

              <h1
                className="font-display text-3xl sm:text-4xl font-semibold tracking-tight text-stone-950 dark:text-[#F6F5F1] leading-[1.15]"
                style={{ textWrap: 'balance' }}
              >
                Understanding the Limit Definition of a Derivative
              </h1>

              <p className="text-base leading-relaxed text-stone-600 dark:text-zinc-300">
                Equations in calculus are compressed instruments rather than inert text. Click any equation or term below to inspect how{' '}
                <InlineEquation tex="f'(x)" highlight /> emerges as <InlineEquation tex="h \to 0" />.
              </p>

              {/* Horizontal Section Navigator */}
              <nav
                aria-label="Reading sections"
                className="pt-2 flex flex-wrap items-center gap-4 text-xs"
              >
                {EXPLAIN_SECTIONS.map((sec) => {
                  const active = activeSectionId === sec.id;
                  return (
                    <button
                      key={sec.id}
                      type="button"
                      onClick={() => jumpToSection(sec.id)}
                      className={`py-1 border-b transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'border-[#B85435] dark:border-[#E28564] text-stone-950 dark:text-white font-medium'
                          : 'border-transparent text-stone-500 dark:text-zinc-400 hover:text-stone-900 dark:hover:text-zinc-200'
                      }`}
                    >
                      <span className="font-mono-tabular mr-1.5 opacity-70">
                        {sec.index}
                      </span>
                      {sec.title}
                    </button>
                  );
                })}
              </nav>
            </header>

            {/* Sections */}
            {EXPLAIN_SECTIONS.map((section, idx) => (
              <section
                key={section.id}
                id={section.id}
                className="space-y-5 scroll-mt-8"
              >
                <div className="space-y-1.5">
                  <div className="text-xs font-mono-tabular text-stone-400 dark:text-zinc-500">
                    Section {section.index}
                  </div>
                  <h2 className="font-display text-2xl font-semibold tracking-tight text-stone-950 dark:text-[#F6F5F1]">
                    {section.title}
                  </h2>
                  <p className="text-sm text-stone-500 dark:text-zinc-400">
                    {section.summary}
                  </p>
                </div>

                <div className="space-y-4 text-[15.5px] leading-[1.78] text-stone-700 dark:text-zinc-300">
                  {section.paragraphs.map((p, pIdx) => (
                    <p key={pIdx}>{p}</p>
                  ))}
                </div>

                <AnnotatedEquation
                  tex={section.equationTex}
                  numberLabel={section.equationNumber}
                  hotspots={section.hotspots}
                  selected={selectedEqSectionId === section.id}
                  onSelectEquation={() => {
                    setSelectedEqSectionId(section.id);
                    setActiveSectionId(section.id);
                  }}
                  activeHotspotId={activeHotspotId}
                  onSelectHotspot={(spotId) => {
                    setActiveHotspotId(spotId);
                    setSelectedEqSectionId(section.id);
                    setActiveSectionId(section.id);
                  }}
                />

                {/* Embedded Diagram inside Section 02 */}
                {idx === 1 && (
                  <div className="pt-2 space-y-2.5">
                    <div className="flex items-center justify-between text-xs text-stone-500 dark:text-zinc-400">
                      <span>
                        Fig 1.1 · Visual Companion for <InlineEquation tex="f(x)=x^2" /> at{' '}
                        <InlineEquation tex="x=1" />
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="font-mono-tabular">h = {miniH.toFixed(2)}</span>
                        <input
                          type="range"
                          min={0.05}
                          max={1.6}
                          step={0.05}
                          value={miniH}
                          onChange={(e) => setMiniH(Number(e.target.value))}
                          aria-label="Figure step width h"
                          className="w-24 accent-[#0284C7] cursor-pointer"
                        />
                      </div>
                    </div>
                    <InteractiveMathGraph
                      fn={(x) => x * x}
                      df={(x) => 2 * x}
                      primaryLabel="f(x) = x²"
                      x0={1}
                      h={miniH}
                      onChangeH={setMiniH}
                      showSecant={true}
                      showTangent={true}
                      showTriangle={true}
                      viewport={miniViewport}
                      onChangeViewport={setMiniViewport}
                      height={270}
                      compact={true}
                    />
                  </div>
                )}

                <ExpandableDerivation
                  title={section.workedTitle}
                  steps={section.workedSteps}
                  defaultOpen={idx === 1}
                />
              </section>
            ))}

            {/* Footer Next Step */}
            <footer className="pt-6 border-t border-stone-900/10 dark:border-white/[0.09] flex flex-wrap items-center justify-between gap-4">
              <div className="text-xs text-stone-500 dark:text-zinc-400">
                Ready to construct the limit derivation yourself?
              </div>
              <button
                type="button"
                onClick={() => onNavigate('/calculus/derive')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-stone-900 dark:bg-[#F3F2EE] text-white dark:text-[#0B0B0E] text-xs font-medium hover:opacity-90 transition-opacity cursor-pointer"
              >
                <span>Open Derivation Workspace</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </footer>
          </article>

          {/* Right 4 cols: Sticky Margin Symbol & Agent Explanation Rail */}
          <aside className="lg:col-span-4 lg:sticky lg:top-8 space-y-5">
            <div className="rounded-2xl border border-stone-900/10 dark:border-white/[0.09] bg-[#FAF8F4]/92 dark:bg-[#101015]/92 p-6 space-y-5">
              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1.5 font-medium text-[#B85435] dark:text-[#E28564]">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Symbol & Term Breakdown</span>
                </span>
                <BookOpen className="w-3.5 h-3.5 text-stone-400 dark:text-zinc-500" />
              </div>

              <div className="py-4 border-y border-stone-900/8 dark:border-white/[0.08] space-y-2">
                <div className="text-[11px] font-mono-tabular text-stone-500 dark:text-zinc-400">
                  {activeHotspot.role}
                </div>
                <div className="text-xl text-stone-950 dark:text-white overflow-x-auto">
                  <KaTeXNode tex={activeHotspot.subTex} />
                </div>
              </div>

              <div className="space-y-3 text-sm leading-relaxed text-stone-700 dark:text-zinc-300">
                <p>{activeHotspot.explanation}</p>
                <div className="pt-3 border-t border-stone-900/7 dark:border-white/[0.07]">
                  <div className="text-[11px] font-medium text-stone-500 dark:text-zinc-400 mb-1">
                    Concrete Example
                  </div>
                  <p className="text-xs leading-relaxed text-stone-600 dark:text-zinc-300">
                    {activeHotspot.agentExample}
                  </p>
                </div>
              </div>

              <div className="pt-3 border-t border-stone-900/8 dark:border-white/[0.08]">
                <div className="text-[11px] text-stone-500 dark:text-zinc-400 mb-2">
                  All Terms in This Monograph
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {allHotspots.map((spot) => (
                    <button
                      key={spot.id}
                      type="button"
                      onClick={() => setActiveHotspotId(spot.id)}
                      className={`px-2 py-1 rounded-md border text-[11px] transition-colors cursor-pointer ${
                        activeHotspot.id === spot.id
                          ? 'bg-stone-900 dark:bg-[#F3F2EE] text-white dark:text-[#0B0B0E] border-stone-900 dark:border-[#F3F2EE]'
                          : 'border-stone-900/10 dark:border-white/[0.1] text-stone-600 dark:text-zinc-400 hover:text-stone-950 dark:hover:text-white'
                      }`}
                    >
                      {spot.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
};
