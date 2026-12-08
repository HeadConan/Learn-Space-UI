import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowUpRight,
  Compass,
  Crosshair,
  FileText,
  X,
} from 'lucide-react';
import type {
  CanvasCognitiveShiftPair,
  CanvasEdge,
  CanvasEvidenceSlice,
  CanvasNode,
  CanvasOpenQuestion,
} from '../../data/canvasGraph';

export type CuratorialDrawerTab = 'evidence' | 'questions';

interface CuratorialDrawerProps {
  open: boolean;
  activeTab: CuratorialDrawerTab;
  onTabChange: (tab: CuratorialDrawerTab) => void;
  onClose: () => void;
  rightDrawerOpen?: boolean;
  activeNode: CanvasNode | null;
  evidenceSlices: CanvasEvidenceSlice[];
  cognitiveShift: CanvasCognitiveShiftPair | null;
  nodeEdges: CanvasEdge[];
  nodeMap: Map<string, CanvasNode>;
  openQuestions: CanvasOpenQuestion[];
  onInspectPeerNode: (nodeId: string) => void;
  onFocusQuestionNode: (nodeId: string) => void;
  onJumpToWandering: (node: CanvasNode) => void;
  onResumeQuestionWandering: (question: CanvasOpenQuestion) => void;
  onOpenNoteFromCanvas?: (node: CanvasNode) => void;
}

export const CuratorialDrawer: React.FC<CuratorialDrawerProps> = ({
  open,
  activeTab,
  onTabChange,
  onClose,
  rightDrawerOpen = false,
  activeNode,
  evidenceSlices,
  cognitiveShift,
  nodeEdges,
  nodeMap,
  openQuestions,
  onInspectPeerNode,
  onFocusQuestionNode,
  onJumpToWandering,
  onResumeQuestionWandering,
  onOpenNoteFromCanvas,
}) => {
  return (
    <AnimatePresence>
      {open && (
        <motion.aside
          initial={{ opacity: 0, x: 28 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: 28 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          aria-label="Canvas 策展检视抽屉"
          className={`absolute top-0 bottom-0 z-30 w-full max-w-[420px] bg-[#FAF8F4]/96 backdrop-blur-xl border-l border-stone-900/10 shadow-[-16px_0_40px_-24px_rgba(20,20,19,0.2)] flex flex-col transition-all duration-200 ${
            rightDrawerOpen ? 'right-0 md:right-[440px]' : 'right-0'
          }`}
        >
          {/* Editorial Drawer Header & Mode Tabs */}
          <div className="px-6 pt-4 pb-3 border-b border-stone-900/8 flex items-center justify-between gap-3 shrink-0">
            <div
              role="tablist"
              aria-label="检视内容切换"
              className="flex items-center gap-5"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'evidence'}
                onClick={() => onTabChange('evidence')}
                className={`pb-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 border-b ${
                  activeTab === 'evidence'
                    ? 'text-[#141413] border-[#141413]'
                    : 'text-stone-500 border-transparent hover:text-stone-900'
                }`}
              >
                节点档案 · L3
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'questions'}
                onClick={() => onTabChange('questions')}
                className={`pb-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 border-b ${
                  activeTab === 'questions'
                    ? 'text-[#141413] border-[#D97757]'
                    : 'text-stone-500 border-transparent hover:text-stone-900'
                }`}
              >
                开放问题 · {openQuestions.length}
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-md text-stone-400 hover:text-stone-900 hover:bg-stone-900/5 transition-colors shrink-0"
              aria-label="收起检视抽屉"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Drawer Body */}
          {activeTab === 'evidence' && activeNode ? (
            <>
              <div className="flex-1 min-h-0 overflow-y-auto px-6 py-5 space-y-6">
                {/* Accession Header */}
                <header>
                  <div className="font-mono-tabular text-[11px] text-stone-500 flex flex-wrap items-center gap-1.5">
                    <span>{activeNode.timeLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span>{activeNode.domain}</span>
                  </div>
                  <h2 className="mt-2 font-display text-[22px] font-semibold text-[#141413] leading-snug text-balance">
                    {activeNode.title}
                  </h2>
                  <p className="mt-2.5 text-[13.5px] text-stone-700 leading-relaxed">
                    {activeNode.summary}
                  </p>
                </header>

                {/* Verbatim Cognitive Shift (Past vs Now) — Unboxed Editorial Contrast */}
                {cognitiveShift && (
                  <section className="pt-5 border-t border-stone-900/8">
                    <div className="flex items-center justify-between text-[11px] text-stone-500 mb-3">
                      <span className="font-semibold text-[#141413]">
                        认知变化 · 原话对照
                      </span>
                      <span>{cognitiveShift.sourceNote}</span>
                    </div>

                    <div className="space-y-3.5">
                      <div>
                        <div className="font-mono-tabular text-[11px] text-stone-400">
                          {cognitiveShift.thenLabel}
                        </div>
                        <p className="mt-1 font-display italic text-[14px] text-stone-600 leading-relaxed">
                          “{cognitiveShift.thenQuote}”
                        </p>
                      </div>

                      <div className="pt-3 border-t border-stone-900/6">
                        <div className="font-mono-tabular text-[11px] font-medium text-[#B85435]">
                          {cognitiveShift.nowLabel}
                        </div>
                        <p className="mt-1 font-display text-[15px] font-medium text-[#141413] leading-relaxed">
                          “{cognitiveShift.nowQuote}”
                        </p>
                      </div>
                    </div>
                  </section>
                )}

                {/* Historical Evidence Slices (Read-only Verbatim Quotes) */}
                <section className="pt-5 border-t border-stone-900/8">
                  <div className="flex items-center justify-between text-xs mb-3">
                    <span className="font-semibold text-[#141413]">
                      历史原话与当时在想
                    </span>
                    <span className="font-mono-tabular text-[11px] text-stone-400">
                      {evidenceSlices.length} 条记录
                    </span>
                  </div>

                  <div className="divide-y divide-stone-900/8">
                    {evidenceSlices.map((ev) => (
                      <article key={ev.id} className="py-3.5 first:pt-1 last:pb-0">
                        <div className="font-mono-tabular text-[11px] text-stone-500">
                          {ev.dateLabel} · {ev.threadLabel} · {ev.kindLabel}
                        </div>
                        <p className="mt-1.5 text-[13.5px] text-[#141413] leading-relaxed">
                          {ev.quote}
                        </p>
                        <div className="mt-2 text-xs text-[#8A452A] leading-relaxed">
                          当时在想：{ev.questionAtTime}
                        </div>
                      </article>
                    ))}
                  </div>
                </section>

                {/* Connected Transitions */}
                {nodeEdges.length > 0 && (
                  <section className="pt-5 border-t border-stone-900/8">
                    <div className="text-xs font-semibold text-[#141413] mb-2.5">
                      它改变了哪些理解（点击飞镜定位）
                    </div>
                    <div className="divide-y divide-stone-900/8">
                      {nodeEdges.map((edge) => {
                        const peerId =
                          edge.sourceId === activeNode.id
                            ? edge.targetId
                            : edge.sourceId;
                        const peer = nodeMap.get(peerId);
                        if (!peer) return null;
                        return (
                          <button
                            key={edge.id}
                            type="button"
                            onClick={() => onInspectPeerNode(peer.id)}
                            className="w-full text-left py-3 first:pt-1 last:pb-0 group transition-colors"
                          >
                            <div className="flex items-center justify-between gap-2 text-xs">
                              <span
                                className={`font-semibold ${
                                  edge.bridgeKind === 'cross-domain'
                                    ? 'text-[#B85435]'
                                    : 'text-[#1F3A5F]'
                                }`}
                              >
                                “{edge.label}”
                              </span>
                              <span className="text-stone-500 group-hover:text-[#141413] truncate">
                                → {peer.title}
                              </span>
                            </div>
                            <p className="mt-1 text-xs text-stone-600 leading-relaxed">
                              {edge.rationale}
                            </p>
                          </button>
                        );
                      })}
                    </div>
                  </section>
                )}
              </div>

              {/* Single Primary Escape Hatch to Wandering */}
              <footer className="px-6 py-4 border-t border-stone-900/8 bg-[#F4F1EA]/90 flex flex-col gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onJumpToWandering(activeNode)}
                  className="w-full px-4 py-2.5 rounded-lg bg-[#141413] hover:bg-[#2A2926] text-[#FAF8F4] text-xs font-medium flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  <Compass className="w-3.5 h-3.5" />
                  <span>在 Wandering 中继续此主题</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>

                {activeNode.sourceNoteId && onOpenNoteFromCanvas && (
                  <button
                    type="button"
                    onClick={() => onOpenNoteFromCanvas(activeNode)}
                    className="w-full px-4 py-2 rounded-lg text-stone-700 hover:text-[#141413] hover:bg-stone-900/5 text-xs font-medium flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>打开对应 Notes 笔记补充记录</span>
                  </button>
                )}
              </footer>
            </>
          ) : (
            /* Open Questions Index Tab */
            <div className="flex-1 min-h-0 overflow-y-auto px-6 py-5">
              <p className="text-xs text-stone-500 leading-relaxed pb-4 border-b border-stone-900/8">
                尚未闭合但值得保留的追问；它们不是待办清单，允许在几个月后被重新回答。
              </p>

              <div className="divide-y divide-stone-900/8">
                {openQuestions.length === 0 ? (
                  <div className="py-8 text-xs text-stone-400 text-center">
                    当前筛选条件下暂无开放问题
                  </div>
                ) : (
                  openQuestions.map((oq) => (
                    <article key={oq.id} className="py-4">
                      <button
                        type="button"
                        onClick={() => onResumeQuestionWandering(oq)}
                        className="w-full text-left group"
                      >
                        <h3 className="font-display text-[15px] font-medium text-[#141413] group-hover:text-[#B85435] leading-snug transition-colors">
                          {oq.question}
                        </h3>
                        <div className="mt-2 flex items-center justify-between gap-3 text-[11px] text-stone-500">
                          <span className="font-mono-tabular">
                            {oq.sourceThreadLabel} · {oq.dateLabel}
                          </span>
                          <span className="font-medium text-[#141413] group-hover:underline whitespace-nowrap shrink-0">
                            回线程继续 →
                          </span>
                        </div>
                      </button>

                      {oq.nodeId && (
                        <button
                          type="button"
                          onClick={() => onFocusQuestionNode(oq.nodeId!)}
                          className="mt-2 inline-flex items-center gap-1 text-[11px] text-stone-500 hover:text-[#141413] transition-colors"
                        >
                          <Crosshair className="w-3 h-3" />
                          <span>在长卷中定位来源节点</span>
                        </button>
                      )}
                    </article>
                  ))
                )}
              </div>
            </div>
          )}
        </motion.aside>
      )}
    </AnimatePresence>
  );
};
