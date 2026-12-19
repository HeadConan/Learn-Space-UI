import React, { useRef, useState } from 'react';
import { Divide, Sparkles, Superscript } from 'lucide-react';
import { KaTeXNode } from './MathRender';
import { compileMathExpression, exprToLatex } from '../mathEngine';

interface SymbolTemplate {
  id: string;
  label: string;
  tex: string;
  insertText: string;
  cursorBack?: number;
}

const SYMBOL_PALETTE: SymbolTemplate[] = [
  { id: 'frac', label: 'Fraction', tex: '\\frac{a}{b}', insertText: '()/()', cursorBack: 4 },
  { id: 'pow2', label: 'Square', tex: 'x^2', insertText: 'x^2' },
  { id: 'pow3', label: 'Cube', tex: 'x^3', insertText: 'x^3' },
  { id: 'exp', label: 'Power', tex: '□^□', insertText: '^()', cursorBack: 1 },
  { id: 'binomial', label: '(x+h)²', tex: '(x+h)^2', insertText: '(x+h)^2' },
  { id: 'diffq', label: 'Δf/h', tex: '\\frac{f(x+h)-f(x)}{h}', insertText: '(f(x+h)-f(x))/h' },
  { id: 'plus', label: '+', tex: '+', insertText: ' + ' },
  { id: 'minus', label: '−', tex: '-', insertText: ' - ' },
  { id: 'varx', label: 'x', tex: 'x', insertText: 'x' },
  { id: 'varh', label: 'h', tex: 'h', insertText: 'h' },
];

interface StructuredMathFieldProps {
  value: string;
  onChange: (next: string) => void;
  placeholder?: string;
  label?: string;
  compact?: boolean;
  quickTransforms?: { label: string; expr: string; rule?: string }[];
  onApplyTransform?: (expr: string, rule?: string) => void;
}

export const StructuredMathField: React.FC<StructuredMathFieldProps> = ({
  value,
  onChange,
  placeholder = 'Construct expression (e.g. (2xh + h^2 + 3h) / h)',
  label,
  compact = false,
  quickTransforms,
  onApplyTransform,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [paletteOpen, setPaletteOpen] = useState(!compact);

  const compiled = value.trim() ? compileMathExpression(value) : null;
  const previewTex = exprToLatex(value);

  const insertToken = (insertText: string, cursorBack = 0) => {
    const el = inputRef.current;
    if (!el) {
      onChange(`${value}${insertText}`);
      return;
    }
    const start = el.selectionStart ?? value.length;
    const end = el.selectionEnd ?? value.length;
    const next = value.slice(0, start) + insertText + value.slice(end);
    onChange(next);
    window.requestAnimationFrame(() => {
      el.focus();
      const caret = start + insertText.length - cursorBack;
      el.setSelectionRange(caret, caret);
    });
  };

  return (
    <div className="space-y-2.5">
      {label && (
        <div className="flex items-center justify-between gap-2 text-xs text-stone-600 dark:text-zinc-400">
          <span className="font-medium">{label}</span>
          <button
            type="button"
            onClick={() => setPaletteOpen((v) => !v)}
            className="text-[11px] font-medium text-[#B85435] dark:text-[#E28564] hover:underline cursor-pointer"
          >
            {paletteOpen ? 'Hide Math Palette' : 'Show Math Palette'}
          </button>
        </div>
      )}

      {/* Visual Rendered Formula Canvas */}
      <div className="rounded-xl border border-stone-900/14 dark:border-white/[0.14] bg-white/80 dark:bg-[#111116]/90 overflow-hidden">
        <div className="px-4 py-3 min-h-[54px] flex items-center justify-between gap-3 border-b border-stone-900/8 dark:border-white/[0.08]">
          <div className="flex-1 overflow-x-auto text-stone-950 dark:text-[#F4F3EF]">
            {previewTex ? (
              <KaTeXNode tex={previewTex} displayMode={false} />
            ) : (
              <span className="text-xs italic text-stone-400 dark:text-zinc-500">
                Rendered mathematical expression appears here
              </span>
            )}
          </div>
          {compiled && (
            <span
              className={`text-[11px] font-mono-tabular whitespace-nowrap shrink-0 ${
                compiled.error
                  ? 'text-amber-700 dark:text-amber-300'
                  : 'text-emerald-700 dark:text-emerald-300'
              }`}
            >
              {compiled.error ? 'Incomplete syntax' : 'Valid syntax'}
            </span>
          )}
        </div>

        {/* Structured Token Input Line */}
        <div className="px-3 py-2 flex items-center gap-2 bg-stone-900/[0.02] dark:bg-white/[0.02]">
          <input
            ref={inputRef}
            type="text"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            aria-label={label || 'Mathematical formula input'}
            className="flex-1 bg-transparent text-sm font-mono-tabular text-stone-900 dark:text-zinc-100 placeholder:text-stone-400 dark:placeholder:text-zinc-600 focus:outline-none"
          />
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={() => insertToken('()/()', 4)}
              title="Insert Fraction"
              className="p-1.5 rounded-md border border-stone-900/10 dark:border-white/[0.1] text-stone-600 dark:text-zinc-300 hover:bg-stone-900/6 dark:hover:bg-white/[0.08] cursor-pointer"
            >
              <Divide className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => insertToken('^2', 0)}
              title="Insert Exponent"
              className="p-1.5 rounded-md border border-stone-900/10 dark:border-white/[0.1] text-stone-600 dark:text-zinc-300 hover:bg-stone-900/6 dark:hover:bg-white/[0.08] cursor-pointer"
            >
              <Superscript className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Interactive Symbol & Structure Palette */}
      {paletteOpen && (
        <div className="flex flex-wrap items-center gap-1.5">
          {SYMBOL_PALETTE.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => insertToken(item.insertText, item.cursorBack ?? 0)}
              title={`Insert ${item.label}`}
              className="px-2.5 py-1 rounded-lg border border-stone-900/10 dark:border-white/[0.1] bg-[#FAF8F4]/90 dark:bg-[#14141A]/90 text-xs text-stone-800 dark:text-zinc-200 hover:border-stone-900/28 dark:hover:border-white/28 transition-colors cursor-pointer"
            >
              <KaTeXNode tex={item.tex} />
            </button>
          ))}
        </div>
      )}

      {/* Optional Algebraic Transformation Shortcuts */}
      {quickTransforms && quickTransforms.length > 0 && (
        <div className="pt-1 flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1 text-[11px] text-[#B85435] dark:text-[#E28564] mr-1">
            <Sparkles className="w-3 h-3" />
            <span>Transform:</span>
          </span>
          {quickTransforms.map((tr) => (
            <button
              key={tr.label}
              type="button"
              onClick={() => {
                onChange(tr.expr);
                onApplyTransform?.(tr.expr, tr.rule);
              }}
              className="px-2.5 py-1 rounded-lg border border-[#B85435]/25 dark:border-[#E28564]/25 bg-[#B85435]/[0.05] dark:bg-[#E28564]/[0.07] text-[11.5px] font-medium text-[#9A3412] dark:text-[#F5B99B] hover:bg-[#B85435]/12 dark:hover:bg-[#E28564]/15 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {tr.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
