import React, { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Sparkles, HelpCircle, PenTool, Loader2, X, AlertCircle } from 'lucide-react';
import type { MarginNote, ReadingParagraph } from '../../data/wanderingWorkspaces';

interface ReadingMarginStageProps {
  title: string;
  meta: string;
  paragraphs: ReadingParagraph[];
  marginNotes: MarginNote[];
  loadingSpark: boolean;
  sparkError: string | null;
  onTriggerMarginSpark: (
    paragraphId: string,
    excerpt: string,
    modePrompt: string
  ) => void;
  onSendExcerptToCanvas: (excerpt: string) => void;
}

export const ReadingMarginStage: React.FC<ReadingMarginStageProps> = ({
  title,
  meta,
  paragraphs,
  marginNotes,
  loadingSpark,
  sparkError,
  onTriggerMarginSpark,
  onSendExcerptToCanvas,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [selectionPopup, setSelectionPopup] = useState<{
    paragraphId: string;
    excerpt: string;
    x: number;
    y: number;
  } | null>(null);

  const handleMouseUpOnParagraph = (
    paragraphId: string,
    e: React.MouseEvent<HTMLParagraphElement>
  ) => {
    const sel = window.getSelection();
    const text = sel?.toString().trim() || '';
    if (text.length < 3 || !containerRef.current) {
      return;
    }
    const containerRect = containerRef.current.getBoundingClientRect();
    const range = sel?.getRangeAt(0);
    const rect = range?.getBoundingClientRect();

    const relX = rect
      ? Math.max(24, Math.min(containerRect.width - 300, rect.left - containerRect.left))
      : e.clientX - containerRect.left;
    const relY = rect
      ? Math.max(8, rect.top - containerRect.top - 48)
      : e.clientY - containerRect.top - 44;

    setSelectionPopup({
      paragraphId,
      excerpt: text.slice(0, 140),
      x: relX,
      y: relY,
    });
  };

  return (
    <div ref={containerRef} className="relative max-w-5xl mx-auto py-4">
      {/* Floating Highlight Selection Spark Toolbar */}
      <AnimatePresence>
        {selectionPopup && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.96 }}
            transition={{ duration: 0.14 }}
            style={{ left: selectionPopup.x, top: selectionPopup.y }}
            className="absolute z-30 bg-stone-900 text-white rounded-full px-2 py-1.5 shadow-xl flex items-center gap-1 text-xs border border-white/15"
          >
            <button
              type="button"
              onClick={() => {
                onTriggerMarginSpark(
                  selectionPopup.paragraphId,
                  selectionPopup.excerpt,
                  '请点破这段话背后的直觉与隐含假设'
                );
                setSelectionPopup(null);
                window.getSelection()?.removeAllRanges();
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full hover:bg-white/15 transition-colors whitespace-nowrap"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              追问直觉
            </button>
            <button
              type="button"
              onClick={() => {
                onTriggerMarginSpark(
                  selectionPopup.paragraphId,
                  selectionPopup.excerpt,
                  '从批判视角出发，这段表述存在什么潜在反例或边界条件？'
                );
                setSelectionPopup(null);
                window.getSelection()?.removeAllRanges();
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full hover:bg-white/15 transition-colors whitespace-nowrap"
            >
              <HelpCircle className="w-3.5 h-3.5 text-sky-300" />
              质疑假设
            </button>
            <button
              type="button"
              onClick={() => {
                onSendExcerptToCanvas(selectionPopup.excerpt);
                setSelectionPopup(null);
                window.getSelection()?.removeAllRanges();
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full hover:bg-white/15 transition-colors whitespace-nowrap"
            >
              <PenTool className="w-3.5 h-3.5 text-emerald-300" />
              收入画布
            </button>
            <button
              type="button"
              aria-label="关闭划词菜单"
              onClick={() => setSelectionPopup(null)}
              className="p-1 rounded-full text-stone-400 hover:text-white"
            >
              <X className="w-3 h-3" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Reading Header */}
      <div className="mb-8 pb-5 border-b border-stone-900/8 max-w-2xl">
        <div className="text-xs font-medium text-stone-500 flex flex-wrap items-center gap-2">
          <span>{meta}</span>
          <span aria-hidden="true">·</span>
          <span>划选任意句子即可在页边唤起 AI 思考火花</span>
        </div>
        <h2 className="mt-2 font-display text-2xl md:text-3xl font-semibold tracking-tight text-stone-900 text-balance">
          {title}
        </h2>
      </div>

      {sparkError && (
        <div className="mb-5 rounded-2xl bg-red-50/90 border border-red-900/12 px-4 py-3 text-xs text-red-900 flex items-center gap-2 max-w-2xl">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{sparkError}</span>
        </div>
      )}

      {/* Editorial Reading Paragraphs + Inline Right Margin Notes */}
      <div className="space-y-8">
        {paragraphs.map((para) => {
          const notesForPara = marginNotes.filter((n) => n.paragraphId === para.id);
          return (
            <div
              key={para.id}
              className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
            >
              <div className="lg:col-span-7">
                <p
                  onMouseUp={(e) => handleMouseUpOnParagraph(para.id, e)}
                  className="text-[16px] leading-[1.82] text-stone-800 selection:bg-amber-200/80 selection:text-stone-950"
                >
                  {para.text}
                </p>

                {/* Quick fallback action for keyboard/touch users */}
                <div className="mt-2 flex items-center gap-3 text-[11px] text-stone-400">
                  <button
                    type="button"
                    onClick={() =>
                      onTriggerMarginSpark(
                        para.id,
                        para.text.slice(0, 64),
                        '帮我抓住这一段的核心直觉'
                      )
                    }
                    className="hover:text-stone-700 transition-colors"
                  >
                    + 在页边生成段落批注
                  </button>
                </div>
              </div>

              {/* Right Margin Companion Column */}
              <div className="lg:col-span-5 space-y-3">
                {notesForPara.map((note) => (
                  <motion.div
                    key={note.id}
                    initial={{ opacity: 0, x: 10 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="liquid-glass-surface rounded-2xl p-4 text-xs space-y-2"
                  >
                    <div className="text-[11px] text-stone-500 italic line-clamp-1">
                      “{note.excerpt}”
                    </div>
                    <p className="text-stone-800 leading-relaxed">{note.reply}</p>
                    <div className="pt-1 flex items-center justify-between border-t border-stone-900/6">
                      <span className="text-[11px] font-medium text-stone-500">
                        {note.externalizeTitle}
                      </span>
                      <button
                        type="button"
                        onClick={() => onSendExcerptToCanvas(note.externalizeTitle)}
                        className="text-[11px] font-semibold text-stone-900 hover:underline"
                      >
                        收入画布 →
                      </button>
                    </div>
                  </motion.div>
                ))}
              </div>
            </div>
          );
        })}

        {loadingSpark && (
          <div className="lg:grid lg:grid-cols-12">
            <div className="lg:col-start-8 lg:col-span-5 liquid-glass-surface rounded-2xl p-4 flex items-center gap-2 text-xs text-stone-600">
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>同伴正在阅读你的划选内容并写下页边火花...</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
