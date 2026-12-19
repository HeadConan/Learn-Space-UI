import React, { useEffect, useRef, useState } from 'react';
import katex from 'katex';
import 'katex/dist/katex.min.css';
import { Check, ChevronDown, ChevronUp, Copy } from 'lucide-react';
import type { EquationHotspot } from '../calculusData';

interface KaTeXNodeProps {
  tex: string;
  displayMode?: boolean;
  className?: string;
}

export const KaTeXNode: React.FC<KaTeXNodeProps> = ({
  tex,
  displayMode = false,
  className = '',
}) => {
  const containerRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    try {
      katex.render(tex, el, {
        displayMode,
        throwOnError: false,
        strict: false,
        trust: false,
      });
    } catch {
      el.textContent = tex;
    }
  }, [tex, displayMode]);

  return (
    <span
      ref={containerRef}
      className={`katex-math-shell select-text ${className}`}
    />
  );
};

/* ============================================================================
   InlineEquation — Seamless mathematical expression within prose
   ============================================================================ */

export const InlineEquation: React.FC<{
  tex: string;
  highlight?: boolean;
  className?: string;
}> = ({ tex, highlight = false, className = '' }) => (
  <span
    className={`inline-flex items-center align-baseline px-1 rounded transition-colors ${
      highlight
        ? 'bg-[#B85435]/12 dark:bg-[#E28564]/16 text-[#9A3412] dark:text-[#F5B99B]'
        : ''
    } ${className}`}
  >
    <KaTeXNode tex={tex} displayMode={false} />
  </span>
);

/* ============================================================================
   DisplayEquation — Standalone mathematical object with selection & copy
   ============================================================================ */

interface DisplayEquationProps {
  tex: string;
  numberLabel?: string;
  selected?: boolean;
  onSelect?: () => void;
  caption?: string;
  className?: string;
}

export const DisplayEquation: React.FC<DisplayEquationProps> = ({
  tex,
  numberLabel,
  selected = false,
  onSelect,
  caption,
  className = '',
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(tex).catch(() => {});
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div
      onClick={onSelect}
      role={onSelect ? 'button' : undefined}
      tabIndex={onSelect ? 0 : undefined}
      onKeyDown={
        onSelect
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onSelect();
              }
            }
          : undefined
      }
      className={`group relative rounded-xl border px-5 py-4 transition-all duration-150 ${
        onSelect ? 'cursor-pointer' : ''
      } ${
        selected
          ? 'border-[#B85435]/55 dark:border-[#E28564]/55 bg-[#B85435]/[0.05] dark:bg-[#E28564]/[0.06]'
          : 'border-stone-900/10 dark:border-white/[0.09] bg-[#FAF8F4]/70 dark:bg-[#101015]/70 hover:border-stone-900/22 dark:hover:border-white/22'
      } ${className}`}
    >
      <div className="flex items-center justify-between gap-4">
        <div className="flex-1 overflow-x-auto py-1 text-stone-950 dark:text-[#F6F5F1] text-base sm:text-lg">
          <KaTeXNode tex={tex} displayMode={true} />
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {numberLabel && (
            <span className="font-mono-tabular text-xs text-stone-400 dark:text-zinc-500">
              {numberLabel}
            </span>
          )}
          <button
            type="button"
            onClick={handleCopy}
            title="Copy TeX expression"
            aria-label="Copy TeX expression"
            className="w-7 h-7 rounded-lg flex items-center justify-center text-stone-400 dark:text-zinc-500 hover:text-stone-900 dark:hover:text-white hover:bg-stone-900/6 dark:hover:bg-white/[0.08] transition-colors cursor-pointer"
          >
            {copied ? (
              <Check className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
          </button>
        </div>
      </div>

      {caption && (
        <p className="mt-2 pt-2 border-t border-stone-900/7 dark:border-white/[0.07] text-xs text-stone-500 dark:text-zinc-400">
          {caption}
        </p>
      )}
    </div>
  );
};

/* ============================================================================
   AnnotatedEquation — Interactive equation with clickable symbol hotspots
   ============================================================================ */

interface AnnotatedEquationProps {
  tex: string;
  numberLabel?: string;
  hotspots: EquationHotspot[];
  activeHotspotId: string | null;
  onSelectHotspot: (id: string) => void;
  selected?: boolean;
  onSelectEquation?: () => void;
}

export const AnnotatedEquation: React.FC<AnnotatedEquationProps> = ({
  tex,
  numberLabel,
  hotspots,
  activeHotspotId,
  onSelectHotspot,
  selected = false,
  onSelectEquation,
}) => {
  return (
    <div className="space-y-2.5">
      <DisplayEquation
        tex={tex}
        numberLabel={numberLabel}
        selected={selected}
        onSelect={onSelectEquation}
      />

      {hotspots.length > 0 && (
        <div
          className="flex flex-wrap items-center gap-1.5"
          role="group"
          aria-label="Inspect mathematical terms"
        >
          <span className="text-[11px] text-stone-500 dark:text-zinc-400 mr-1">
            Inspect term:
          </span>
          {hotspots.map((spot) => {
            const active = activeHotspotId === spot.id;
            return (
              <button
                key={spot.id}
                type="button"
                onClick={() => onSelectHotspot(spot.id)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'border-[#0284C7] dark:border-[#60A5FA] bg-sky-500/10 text-sky-900 dark:text-sky-200 font-medium'
                    : 'border-stone-900/10 dark:border-white/[0.1] bg-white/50 dark:bg-white/[0.03] text-stone-700 dark:text-zinc-300 hover:border-stone-900/25 dark:hover:border-white/25'
                }`}
              >
                <KaTeXNode tex={spot.subTex} />
                <span className="text-[10.5px] opacity-70">{spot.role}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

/* ============================================================================
   EquationComparison — Side-by-side transformation or error diff comparison
   ============================================================================ */

interface EquationComparisonProps {
  leftLabel: string;
  leftTex: string;
  rightLabel: string;
  rightTex: string;
  status: 'diverges' | 'aligned' | 'transforms';
  note?: string;
}

export const EquationComparison: React.FC<EquationComparisonProps> = ({
  leftLabel,
  leftTex,
  rightLabel,
  rightTex,
  status,
  note,
}) => {
  return (
    <div className="rounded-xl border border-stone-900/10 dark:border-white/[0.09] bg-[#FAF8F4]/75 dark:bg-[#101015]/75 p-4 space-y-3">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div
          className={`rounded-lg border p-3.5 ${
            status === 'diverges'
              ? 'border-red-600/30 dark:border-red-400/30 bg-red-500/[0.04]'
              : 'border-stone-900/8 dark:border-white/[0.07] bg-white/50 dark:bg-white/[0.02]'
          }`}
        >
          <div className="text-[11px] font-medium text-stone-500 dark:text-zinc-400 mb-2">
            {leftLabel}
          </div>
          <div className="overflow-x-auto text-stone-900 dark:text-zinc-100">
            <KaTeXNode tex={leftTex} displayMode={true} />
          </div>
        </div>

        <div
          className={`rounded-lg border p-3.5 ${
            status === 'diverges' || status === 'aligned'
              ? 'border-emerald-700/30 dark:border-emerald-400/30 bg-emerald-500/[0.04]'
              : 'border-sky-600/25 dark:border-sky-400/25 bg-sky-500/[0.04]'
          }`}
        >
          <div className="text-[11px] font-medium text-stone-500 dark:text-zinc-400 mb-2">
            {rightLabel}
          </div>
          <div className="overflow-x-auto text-stone-900 dark:text-zinc-100">
            <KaTeXNode tex={rightTex} displayMode={true} />
          </div>
        </div>
      </div>

      {note && (
        <p className="text-xs leading-relaxed text-stone-600 dark:text-zinc-400">
          {note}
        </p>
      )}
    </div>
  );
};

/* ============================================================================
   ExpandableDerivation — Collapsible worked algebraic proof drawer
   ============================================================================ */

interface ExpandableDerivationProps {
  title: string;
  steps: { label: string; tex: string; note: string }[];
  defaultOpen?: boolean;
}

export const ExpandableDerivation: React.FC<ExpandableDerivationProps> = ({
  title,
  steps,
  defaultOpen = false,
}) => {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="rounded-xl border border-stone-900/10 dark:border-white/[0.09] bg-[#FAF8F4]/70 dark:bg-[#0F0F14]/75 overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full px-5 py-3.5 flex items-center justify-between gap-4 text-left hover:bg-stone-900/[0.03] dark:hover:bg-white/[0.03] transition-colors cursor-pointer"
      >
        <div>
          <div className="text-xs font-mono-tabular text-[#B85435] dark:text-[#E28564]">
            Worked Derivation · {steps.length} steps
          </div>
          <div className="font-display text-base font-medium text-stone-900 dark:text-[#F3F2EE] mt-0.5">
            {title}
          </div>
        </div>
        <span className="text-stone-500 dark:text-zinc-400 shrink-0">
          {open ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        </span>
      </button>

      {open && (
        <div className="px-5 pb-5 pt-2 border-t border-stone-900/8 dark:border-white/[0.08] space-y-3">
          {steps.map((st, idx) => (
            <div
              key={idx}
              className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center py-2.5 border-b last:border-b-0 border-stone-900/7 dark:border-white/[0.06]"
            >
              <div className="md:col-span-3 text-xs font-medium text-stone-600 dark:text-zinc-300">
                <span className="font-mono-tabular text-stone-400 dark:text-zinc-500 mr-2">
                  0{idx + 1}
                </span>
                {st.label}
              </div>
              <div className="md:col-span-5 overflow-x-auto text-stone-950 dark:text-white">
                <KaTeXNode tex={st.tex} displayMode={false} />
              </div>
              <div className="md:col-span-4 text-xs text-stone-500 dark:text-zinc-400 leading-relaxed">
                {st.note}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
