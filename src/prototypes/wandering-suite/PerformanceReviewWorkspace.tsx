import React, { useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Compass,
} from 'lucide-react';
import { PERFORMANCE_REVIEW_DATA } from './suiteData';
import { WanderingSceneChrome } from './WanderingSceneChrome';
import type { ThemeMode } from '../../components/onboarding/LeftRail';

interface PerformanceReviewWorkspaceProps {
  onNavigate: (path: string) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
}

export const PerformanceReviewWorkspace: React.FC<
  PerformanceReviewWorkspaceProps
> = ({ onNavigate, theme, onToggleTheme }) => {
  const [expandedMissId, setExpandedMissId] = useState<string | null>(
    PERFORMANCE_REVIEW_DATA.missedItems[0]?.id || null
  );

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden bg-[#F5F3EE] dark:bg-[#08080B] text-stone-900 dark:text-[#F3F2EE]">
      <WanderingSceneChrome
        currentScene="report"
        onNavigate={onNavigate}
        theme={theme}
        onToggleTheme={onToggleTheme}
      />

      <main className="flex-1 overflow-y-auto px-6 sm:px-10 py-10">
        <div className="max-w-5xl mx-auto space-y-12">
          {/* Editorial Diagnostic Verdict */}
          <section className="pb-8 border-b border-stone-900/10 dark:border-white/[0.09] grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
            <div className="lg:col-span-8 space-y-3">
              <div className="text-xs font-mono-tabular text-stone-500 dark:text-zinc-400">
                {PERFORMANCE_REVIEW_DATA.threadTitle} ·{' '}
                {PERFORMANCE_REVIEW_DATA.evaluatedSession}
              </div>
              <h1
                className="font-display text-2xl sm:text-3xl font-semibold leading-snug text-stone-900 dark:text-[#F3F2EE]"
                style={{ textWrap: 'balance' }}
              >
                {PERFORMANCE_REVIEW_DATA.headlineVerdict}
              </h1>
            </div>

            <div className="lg:col-span-4 flex lg:justify-end gap-8">
              <div>
                <div className="text-[11px] text-stone-500 dark:text-zinc-400">
                  Session Band
                </div>
                <div className="font-display text-2xl font-semibold font-mono-tabular mt-0.5">
                  {PERFORMANCE_REVIEW_DATA.overallBand}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-stone-500 dark:text-zinc-400">
                  Projected Composite
                </div>
                <div className="font-display text-2xl font-semibold font-mono-tabular text-[#B85435] dark:text-[#E28564] mt-0.5">
                  {PERFORMANCE_REVIEW_DATA.projectedReadiness}
                </div>
              </div>
            </div>
          </section>

          {/* Skill Breakdown (Clean Analytical Rows with Direct Drill Links) */}
          <section className="space-y-4">
            <div className="flex items-baseline justify-between">
              <h2 className="font-display text-lg font-semibold">
                Skill Breakdown & Routing
              </h2>
              <span className="text-xs text-stone-500 dark:text-zinc-400">
                Each bottleneck maps directly to a dedicated practice environment
              </span>
            </div>

            <div className="divide-y divide-stone-900/8 dark:divide-white/[0.08] rounded-2xl border border-stone-900/10 dark:border-white/[0.09] bg-[#FAF8F4] dark:bg-[#111116]">
              {PERFORMANCE_REVIEW_DATA.skills.map((skill) => (
                <div
                  key={skill.id}
                  className="p-5 grid grid-cols-1 md:grid-cols-12 gap-4 items-center"
                >
                  <div className="md:col-span-4 space-y-1">
                    <div className="text-sm font-semibold text-stone-900 dark:text-zinc-100">
                      {skill.label}
                    </div>
                    <div className="text-xs text-stone-500 dark:text-zinc-400">
                      {skill.summary}
                    </div>
                  </div>

                  <div className="md:col-span-4 space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-mono-tabular">
                      <span
                        className={
                          skill.scorePct >= 80
                            ? 'text-emerald-700 dark:text-emerald-300 font-medium'
                            : skill.scorePct >= 70
                              ? 'text-amber-700 dark:text-amber-300 font-medium'
                              : 'text-[#B85435] dark:text-[#E89373] font-medium'
                        }
                      >
                        {skill.statusText}
                      </span>
                      <span className="text-stone-700 dark:text-zinc-200">
                        {skill.scorePct}% · {skill.deltaLabel}
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-stone-900/8 dark:bg-white/[0.08] overflow-hidden">
                      <div
                        style={{ width: `${skill.scorePct}%` }}
                        className={`h-full rounded-full ${
                          skill.scorePct >= 80
                            ? 'bg-emerald-600 dark:bg-emerald-400'
                            : skill.scorePct >= 70
                              ? 'bg-amber-600 dark:bg-amber-400'
                              : 'bg-[#B85435] dark:bg-[#E28564]'
                        }`}
                      />
                    </div>
                  </div>

                  <div className="md:col-span-4 flex md:justify-end">
                    <button
                      type="button"
                      onClick={() => onNavigate(skill.targetRoute)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-stone-900/14 dark:border-white/[0.14] bg-white dark:bg-[#17171E] text-xs font-medium hover:border-stone-900/35 dark:hover:border-white/35 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>{skill.targetActionLabel}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Strengths vs Weaknesses + Actionable Next Exercises */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-6 space-y-6">
              <div className="space-y-3">
                <h2 className="font-display text-lg font-semibold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
                  <span>Confirmed Strengths</span>
                </h2>
                <ul className="space-y-2.5 text-sm leading-relaxed text-stone-700 dark:text-zinc-300">
                  {PERFORMANCE_REVIEW_DATA.strengths.map((item, idx) => (
                    <li
                      key={idx}
                      className="rounded-xl border border-stone-900/8 dark:border-white/[0.07] bg-[#FAF8F4] dark:bg-[#111116] p-4"
                    >
                      {item}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="space-y-3">
                <h2 className="font-display text-lg font-semibold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-[#B85435] dark:text-[#E28564]" />
                  <span>Priority Blindspots</span>
                </h2>
                <ul className="space-y-2.5 text-sm leading-relaxed text-stone-700 dark:text-zinc-300">
                  {PERFORMANCE_REVIEW_DATA.weaknesses.map((item, idx) => (
                    <li
                      key={idx}
                      className="rounded-xl border border-stone-900/8 dark:border-white/[0.07] bg-[#FAF8F4] dark:bg-[#111116] p-4"
                    >
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Concrete Next Sequence */}
            <div className="lg:col-span-6 space-y-3">
              <h2 className="font-display text-lg font-semibold flex items-center gap-2">
                <Compass className="w-4 h-4 text-stone-700 dark:text-zinc-300" />
                <span>Recommended Next Sequence</span>
              </h2>
              <div className="rounded-2xl border border-stone-900/12 dark:border-white/[0.1] bg-[#FAF8F4] dark:bg-[#111116] divide-y divide-stone-900/8 dark:divide-white/[0.08]">
                {PERFORMANCE_REVIEW_DATA.recommendedNextDrills.map((drill) => (
                  <div
                    key={drill.step}
                    className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="text-xs font-mono-tabular text-[#B85435] dark:text-[#E28564]">
                        Step {drill.step}
                      </div>
                      <div className="text-sm font-semibold text-stone-900 dark:text-zinc-100">
                        {drill.title}
                      </div>
                      <p className="text-xs text-stone-500 dark:text-zinc-400">
                        {drill.detail}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onNavigate(drill.route)}
                      className="px-3.5 py-2 rounded-lg bg-stone-900 dark:bg-[#F3F2EE] text-white dark:text-[#0B0B0E] text-xs font-medium hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {drill.cta}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Expandable Incorrect Answer Diagnostics */}
          <section className="space-y-4 pb-8">
            <h2 className="font-display text-lg font-semibold">
              Incorrect & Uncertain Item Diagnostics
            </h2>

            <div className="space-y-3">
              {PERFORMANCE_REVIEW_DATA.missedItems.map((miss) => {
                const isOpen = expandedMissId === miss.id;
                return (
                  <div
                    key={miss.id}
                    className="rounded-2xl border border-stone-900/10 dark:border-white/[0.09] bg-[#FAF8F4] dark:bg-[#111116] overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedMissId(isOpen ? null : miss.id)
                      }
                      className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 hover:bg-stone-900/[0.025] dark:hover:bg-white/[0.025] cursor-pointer"
                    >
                      <div className="space-y-0.5">
                        <div className="text-xs font-mono-tabular text-stone-500 dark:text-zinc-400">
                          {miss.sourceLabel} · {miss.skill}
                        </div>
                        <div className="text-sm font-semibold text-stone-900 dark:text-zinc-100">
                          {miss.questionLabel}
                        </div>
                      </div>
                      {isOpen ? (
                        <ChevronUp className="w-4 h-4 text-stone-400 shrink-0" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-stone-400 shrink-0" />
                      )}
                    </button>

                    {isOpen && (
                      <div className="px-5 pb-5 pt-2 border-t border-stone-900/8 dark:border-white/[0.08] space-y-3 text-xs">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div className="rounded-lg bg-[#B85435]/8 dark:bg-[#E28564]/10 p-3">
                            <div className="font-semibold text-[#B85435] dark:text-[#E89373] mb-1">
                              Your Selection
                            </div>
                            <p className="text-stone-700 dark:text-zinc-300">
                              {miss.yourChoice}
                            </p>
                          </div>
                          <div className="rounded-lg bg-emerald-600/8 dark:bg-emerald-500/10 p-3">
                            <div className="font-semibold text-emerald-700 dark:text-emerald-300 mb-1">
                              Evidence-Backed Key
                            </div>
                            <p className="text-stone-700 dark:text-zinc-300">
                              {miss.correctChoice}
                            </p>
                          </div>
                        </div>

                        <p className="text-sm leading-relaxed text-stone-700 dark:text-zinc-300">
                          {miss.diagnosis}
                        </p>

                        <button
                          type="button"
                          onClick={() => onNavigate(miss.actionRoute)}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B85435] dark:text-[#E28564] hover:underline cursor-pointer"
                        >
                          <span>{miss.actionLabel}</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
};
