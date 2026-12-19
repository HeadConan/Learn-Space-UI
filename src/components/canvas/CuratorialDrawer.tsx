import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Compass,
  Crosshair,
  FileText,
  X,
} from 'lucide-react';
import {
  CANVAS_ORIGIN_LABELS,
  type CanvasCognitiveShiftPair,
  type CanvasEdge,
  type CanvasEvidenceSlice,
  type CanvasNode,
  type CanvasOpenQuestion,
} from '../../data/canvasGraph';

export type CuratorialDrawerTab = 'evidence' | 'questions';

interface CuratorialDrawerProps {
  open: boolean;
  activeTab: CuratorialDrawerTab;
  onTabChange: (tab: CuratorialDrawerTab) => void;
  onClose: () => void;
  rightDrawerOpen?: boolean;
  activeNode: CanvasNode | null;
  activeNodeIndex: number;
  totalNodesCount: number;
  onStepChronological: (delta: -1 | 1) => void;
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
  activeNodeIndex,
  totalNodesCount,
  onStepChronological,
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
          initial={{ opacity: 0, x: 24, scale: 0.985 }}
          animate={{ opacity: 1, x: 0, scale: 1 }}
          exit={{ opacity: 0, x: 24, scale: 0.985 }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
          aria-label="Canvas 策展检视抽屉"
          className={`absolute top-3 bottom-3 z-30 w-[calc(100%-24px)] max-w-[408px] rounded-[22px] canvas-glass-drawer overflow-hidden flex flex-col transition-[right] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            rightDrawerOpen ? 'right-3 md:right-[452px]' : 'right-3'
          }`}
        >
          {/* Editorial Drawer Header & Mode Tabs */}
          <div className="px-6 pt-4 pb-3 border-b border-stone-900/8 dark:border-white/[0.08] flex items-center justify-between gap-3 shrink-0">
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
                className={`pb-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 border-b cursor-pointer ${
                  activeTab === 'evidence'
                    ? 'text-[#141413] dark:text-[#F3F2EE] border-[#141413] dark:border-[#F3F2EE]'
                    : 'text-stone-500 dark:text-zinc-400 border-transparent hover:text-stone-900 dark:hover:text-zinc-200'
                }`}
              >
                节点档案 · L3
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'questions'}
                onClick={() => onTabChange('questions')}
                className={`pb-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 border-b cursor-pointer ${
                  activeTab === 'questions'
                    ? 'text-[#141413] dark:text-[#F3F2EE] border-[#D97757]'
                    : 'text-stone-500 dark:text-zinc-400 border-transparent hover:text-stone-900 dark:hover:text-zinc-200'
                }`}
              >
                开放问题 · {openQuestions.length}
              </button>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {activeTab === 'evidence' && totalNodesCount > 1 && (
                <div className="flex items-center gap-0.5 mr-1">
                  <button
                    type="button"
                    onClick={() => onStepChronological(-1)}
                    title="上一个时间节点 (←)"
                    aria-label="上一个时间节点"
                    className="p-1 rounded text-stone-500 dark:text-zinc-400 hover:text-[#141413] dark:hover:text-white hover:bg-stone-900/5 dark:hover:bg-white/[0.07] transition-colors cursor-pointer"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                  <span className="font-mono-tabular text-[10.5px] text-stone-400 dark:text-zinc-500 px-1">
                    {activeNodeIndex + 1}/{totalNodesCount}
                  </span>
                  <button
                    type="button"
                    onClick={() => onStepChronological(1)}
                    title="下一个时间节点 (→)"
                    aria-label="下一个时间节点"
                    className="p-1 rounded text-stone-500 dark:text-zinc-400 hover:text-[#141413] dark:hover:text-white hover:bg-stone-900/5 dark:hover:bg-white/[0.07] transition-colors cursor-pointer"
                  >
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-md text-stone-400 dark:text-zinc-500 hover:text-stone-900 dark:hover:text-white hover:bg-stone-900/5 dark:hover:bg-white/[0.07] transition-colors shrink-0 cursor-pointer"
                aria-label="收起检视抽屉"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Drawer Body */}
          {activeTab === 'evidence' && activeNode ? (
            <>
              <div className="flex-1 min-h-0 overflow-y-auto px-6 py-5">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={activeNode.id}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                    className="space-y-6"
                  >
                    {/* Accession Header */}
                    <header>
                      <div className="font-mono-tabular text-[11px] text-stone-500 dark:text-zinc-400 flex flex-wrap items-center gap-1.5">
                        <span>{activeNode.timeLabel}</span>
                        <span aria-hidden="true">·</span>
                        <span>{activeNode.domain}</span>
                        <span aria-hidden="true">·</span>
                        <span className="text-stone-600 dark:text-zinc-300">
                          {CANVAS_ORIGIN_LABELS[activeNode.origin]}
                        </span>
                      </div>
                      <h2 className="mt-2 font-display text-[23px] font-semibold text-[#141413] dark:text-[#F3F2EE] leading-snug text-balance">
                        {activeNode.title}
                      </h2>
                      <p className="mt-2.5 text-[13.5px] text-stone-700 dark:text-zinc-300 leading-relaxed">
                        {activeNode.summary}
                      </p>
                    </header>

                    {/* Verbatim Cognitive Shift Timeline (Past -> Now) */}
                    {cognitiveShift && (
                      <section className="pt-5 border-t border-stone-900/8 dark:border-white/[0.08]">
                        <div className="flex items-center justify-between text-[11px] text-stone-500 dark:text-zinc-400 mb-3.5">
                          <span className="font-semibold text-[#141413] dark:text-[#F3F2EE]">
                            认知跃迁 · 原话演化
                          </span>
                          <span className="truncate max-w-[180px] text-right">
                            {cognitiveShift.sourceNote}
                          </span>
                        </div>

                        <div className="relative pl-5 space-y-4">
                          {/* Vertical Evolution Gradient Stem */}
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute left-[5px] top-2 bottom-2 w-[1.5px] rounded-full bg-gradient-to-b from-slate-400/55 via-stone-400/35 to-[#D97757] dark:from-slate-400/55 dark:via-white/20 dark:to-[#E89373]"
                          />

                          <div className="relative">
                            <span
                              aria-hidden="true"
                              className="absolute -left-[19px] top-[5px] w-2.5 h-2.5 rounded-full bg-slate-300 dark:bg-slate-500 ring-2 ring-[#FAF8F4] dark:ring-[#14141A]"
                            />
                            <div className="font-mono-tabular text-[10.5px] text-slate-500 dark:text-slate-400">
                              {cognitiveShift.thenLabel} · 过去
                            </div>
                            <p className="mt-1 font-display italic text-[14px] text-stone-600 dark:text-zinc-400 leading-relaxed">
                              “{cognitiveShift.thenQuote}”
                            </p>
                          </div>

                          <div className="relative">
                            <span
                              aria-hidden="true"
                              className="absolute -left-[19px] top-[5px] w-2.5 h-2.5 rounded-full bg-[#D97757] dark:bg-[#E89373] ring-2 ring-[#FAF8F4] dark:ring-[#14141A] shadow-[0_0_8px_rgba(232,147,115,0.65)]"
                            />
                            <div className="font-mono-tabular text-[10.5px] font-medium text-[#B85435] dark:text-[#E89373]">
                              {cognitiveShift.nowLabel} · 现在
                            </div>
                            <p className="mt-1 font-display text-[15px] font-medium text-[#141413] dark:text-[#F3F2EE] leading-relaxed">
                              “{cognitiveShift.nowQuote}”
                            </p>
                          </div>
                        </div>
                      </section>
                    )}

                    {/* Historical Evidence Slices */}
                    <section className="pt-5 border-t border-stone-900/8 dark:border-white/[0.08]">
                      <div className="flex items-center justify-between text-xs mb-3">
                        <span className="font-semibold text-[#141413] dark:text-[#F3F2EE]">
                          历史原话与当时在想
                        </span>
                        <span className="font-mono-tabular text-[11px] text-stone-400 dark:text-zinc-500">
                          {evidenceSlices.length} 条记录
                        </span>
                      </div>

                      <div className="divide-y divide-stone-900/8 dark:divide-white/[0.07]">
                        {evidenceSlices.map((ev) => (
                          <article key={ev.id} className="py-3.5 first:pt-1 last:pb-0">
                            <div className="font-mono-tabular text-[11px] text-stone-500 dark:text-zinc-400">
                              {ev.dateLabel} · {ev.threadLabel} · {ev.kindLabel}
                            </div>
                            <p className="mt-1.5 text-[13.5px] text-[#141413] dark:text-zinc-100 leading-relaxed">
                              {ev.quote}
                            </p>
                            <div className="mt-2 text-xs text-[#8A452A] dark:text-[#E28564] leading-relaxed">
                              当时在想：{ev.questionAtTime}
                            </div>
                          </article>
                        ))}
                      </div>
                    </section>

                    {/* Connected Transitions */}
                    {nodeEdges.length > 0 && (
                      <section className="pt-5 border-t border-stone-900/8 dark:border-white/[0.08]">
                        <div className="text-xs font-semibold text-[#141413] dark:text-[#F3F2EE] mb-2.5">
                          它改变了哪些理解（点击飞镜定位）
                        </div>
                        <div className="flex flex-col gap-1.5">
                          {nodeEdges.map((edge) => {
                            const peerId =
                              edge.sourceId === activeNode.id
                                ? edge.targetId
                                : edge.sourceId;
                            const peer = nodeMap.get(peerId);
                            if (!peer) return null;
                            const kindLabel =
                              edge.bridgeKind === 'cross-domain'
                                ? '跨域'
                                : edge.bridgeKind === 'tension'
                                  ? '张力'
                                  : '演化';
                            return (
                              <button
                                key={edge.id}
                                type="button"
                                onClick={() => onInspectPeerNode(peer.id)}
                                className="w-full text-left px-3 py-2.5 rounded-xl bg-stone-900/[0.025] dark:bg-white/[0.03] hover:bg-stone-900/[0.055] dark:hover:bg-white/[0.065] border border-stone-900/[0.06] dark:border-white/[0.07] group transition-colors cursor-pointer"
                              >
                                <div className="flex items-center justify-between gap-2 text-xs">
                                  <span className="flex items-center gap-1.5 min-w-0">
                                    <span
                                      className={`font-mono-tabular text-[9.5px] px-1.5 py-0.5 rounded-md shrink-0 ${
                                        edge.bridgeKind === 'cross-domain'
                                          ? 'bg-[#D97757]/15 text-[#9E462A] dark:text-[#E89373]'
                                          : edge.bridgeKind === 'tension'
                                            ? 'bg-violet-500/15 text-violet-700 dark:text-violet-300'
                                            : 'bg-sky-500/15 text-sky-800 dark:text-sky-300'
                                      }`}
                                    >
                                      {kindLabel}
                                    </span>
                                    <span className="font-medium text-[#141413] dark:text-[#F3F2EE] truncate">
                                      {edge.label}
                                    </span>
                                  </span>
                                  <span className="text-[11px] text-stone-500 dark:text-zinc-400 group-hover:text-[#141413] dark:group-hover:text-white truncate shrink-0 max-w-[140px]">
                                    → {peer.title}
                                  </span>
                                </div>
                                <p className="mt-1.5 text-[11.5px] text-stone-600 dark:text-zinc-400 leading-relaxed">
                                  {edge.rationale}
                                </p>
                              </button>
                            );
                          })}
                        </div>
                      </section>
                    )}
                  </motion.div>
                </AnimatePresence>
              </div>

              {/* Single Primary Escape Hatch to Wandering */}
              <footer className="px-5 py-4 border-t border-stone-900/8 dark:border-white/[0.08] bg-stone-900/[0.025] dark:bg-white/[0.02] flex flex-col gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onJumpToWandering(activeNode)}
                  className="w-full px-4 py-2.5 rounded-xl bg-[#141413] dark:bg-[#F3F2EE] hover:bg-[#2A2926] dark:hover:bg-white text-[#FAF8F4] dark:text-[#0B0B0E] text-xs font-medium flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer shadow-sm"
                >
                  <Compass className="w-3.5 h-3.5" />
                  <span>在 Wandering 中继续此主题</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>

                {activeNode.sourceNoteId && onOpenNoteFromCanvas && (
                  <button
                    type="button"
                    onClick={() => onOpenNoteFromCanvas(activeNode)}
                    className="w-full px-4 py-2 rounded-xl text-stone-700 dark:text-zinc-300 hover:text-[#141413] dark:hover:text-white hover:bg-stone-900/5 dark:hover:bg-white/[0.06] text-xs font-medium flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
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
              <p className="text-xs text-stone-500 dark:text-zinc-400 leading-relaxed pb-4 border-b border-stone-900/8 dark:border-white/[0.08]">
                尚未闭合但值得保留的追问；它们不是待办清单，允许在几个月后被重新回答。
              </p>

              <div className="divide-y divide-stone-900/8 dark:divide-white/[0.07]">
                {openQuestions.length === 0 ? (
                  <div className="py-8 text-xs text-stone-400 dark:text-zinc-500 text-center">
                    当前筛选条件下暂无开放问题
                  </div>
                ) : (
                  openQuestions.map((oq) => (
                    <article key={oq.id} className="py-4">
                      <button
                        type="button"
                        onClick={() => onResumeQuestionWandering(oq)}
                        className="w-full text-left group cursor-pointer"
                      >
                        <h3 className="font-display text-[15px] font-medium text-[#141413] dark:text-[#F3F2EE] group-hover:text-[#B85435] dark:group-hover:text-[#E28564] leading-snug transition-colors">
                          {oq.question}
                        </h3>
                        <div className="mt-2 flex items-center justify-between gap-3 text-[11px] text-stone-500 dark:text-zinc-400">
                          <span className="font-mono-tabular">
                            {oq.sourceThreadLabel} · {oq.dateLabel}
                          </span>
                          <span className="font-medium text-[#141413] dark:text-zinc-200 group-hover:underline whitespace-nowrap shrink-0">
                            回线程继续 →
                          </span>
                        </div>
                      </button>

                      {oq.nodeId && (
                        <button
                          type="button"
                          onClick={() => onFocusQuestionNode(oq.nodeId!)}
                          className="mt-2 inline-flex items-center gap-1 text-[11px] text-stone-500 dark:text-zinc-400 hover:text-[#141413] dark:hover:text-white transition-colors cursor-pointer"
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
