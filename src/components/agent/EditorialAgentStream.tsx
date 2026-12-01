import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertCircle,
  ArrowUpRight,
  BookOpen,
  Check,
  ChevronRight,
  Compass,
  GitBranch,
  LineChart,
  Loader2,
  MessageSquare,
  Quote,
  RotateCcw,
  Search,
  Sparkles,
  Waypoints,
} from 'lucide-react';
import {
  VIEW_SOURCE_LABELS,
  type AgentCitation,
  type AgentCrystallizeSuggestion,
  type AgentMessage,
  type ContextSourceView,
} from '../../data/globalAgent';
import { ANNOTATION_PALETTE } from '../../data/onboardingItems';

interface EditorialAgentStreamProps {
  messages: AgentMessage[];
  starterPrompts: string[];
  recentTitle: string;
  recentTimeAgo: string;
  loading: boolean;
  error: string | null;
  activeContextLabel?: string;
  onSendPrompt: (prompt: string) => void;
  onRetryLast?: () => void;
  onLoadRecent: () => void;
  onResetThread: () => void;
  onCrystallizeToWandering: (
    messageId: string,
    suggestion: AgentCrystallizeSuggestion
  ) => void;
  onCrystallizeToCanvas: (
    messageId: string,
    suggestion: AgentCrystallizeSuggestion
  ) => void;
  onJumpToSource: (
    sourceView: ContextSourceView,
    refId: string,
    snippet?: string
  ) => void;
}

const STARTER_STYLES = [
  { icon: BookOpen, bg: 'bg-[#F5EBE3]', color: 'text-[#9C6147]' },
  { icon: Search, bg: 'bg-[#F5E6EA]', color: 'text-[#9E5A6E]' },
  { icon: LineChart, bg: 'bg-[#F7EBE6]', color: 'text-[#AD6757]' },
  { icon: GitBranch, bg: 'bg-[#EEEAF4]', color: 'text-[#736494]' },
];

interface HoveredCitationState {
  msgId: string;
  cit: AgentCitation;
  rect: DOMRect;
}

export const EditorialAgentStream: React.FC<EditorialAgentStreamProps> = ({
  messages,
  starterPrompts,
  recentTitle,
  recentTimeAgo,
  loading,
  error,
  activeContextLabel,
  onSendPrompt,
  onRetryLast,
  onLoadRecent,
  onResetThread,
  onCrystallizeToWandering,
  onCrystallizeToCanvas,
  onJumpToSource,
}) => {
  const endRef = useRef<HTMLDivElement | null>(null);
  const closeHoverTimerRef = useRef<number | null>(null);
  const [expandedCitationKey, setExpandedCitationKey] = useState<string | null>(
    null
  );
  const [activeCitationKey, setActiveCitationKey] = useState<string | null>(
    null
  );
  const [hoveredCitation, setHoveredCitation] =
    useState<HoveredCitationState | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, loading, error]);

  useEffect(() => {
    return () => {
      if (closeHoverTimerRef.current) {
        window.clearTimeout(closeHoverTimerRef.current);
      }
    };
  }, []);

  const cancelCloseHover = () => {
    if (closeHoverTimerRef.current) {
      window.clearTimeout(closeHoverTimerRef.current);
      closeHoverTimerRef.current = null;
    }
  };

  const openCitationHover = (
    msgId: string,
    cit: AgentCitation,
    targetEl: HTMLElement
  ) => {
    cancelCloseHover();
    setHoveredCitation({
      msgId,
      cit,
      rect: targetEl.getBoundingClientRect(),
    });
  };

  const scheduleCloseHover = () => {
    cancelCloseHover();
    closeHoverTimerRef.current = window.setTimeout(() => {
      setHoveredCitation(null);
    }, 150);
  };

  const triggerCitationJump = (msgId: string, cit: AgentCitation) => {
    const key = `${msgId}::${cit.index}`;
    setActiveCitationKey(key);
    setExpandedCitationKey(key);
    setHoveredCitation(null);
    onJumpToSource(cit.sourceView, cit.refId, cit.snippet);
  };

  const renderProseWithCitations = (
    msgId: string,
    text: string,
    citations?: AgentCitation[]
  ) => {
    const parts = text.split(/(\[\d+\])/g);
    return (
      <div className="text-[14px] leading-[1.72] text-stone-800 whitespace-pre-wrap">
        {parts.map((part, idx) => {
          const match = /^\[(\d+)\]$/.exec(part);
          if (!match) return <React.Fragment key={idx}>{part}</React.Fragment>;
          const citIdx = Number(match[1]);
          const matched = citations?.find((c) => c.index === citIdx);
          if (!matched) return <React.Fragment key={idx}>{part}</React.Fragment>;
          const key = `${msgId}::${citIdx}`;
          const isActive =
            activeCitationKey === key || expandedCitationKey === key;
          const isHovered =
            hoveredCitation?.msgId === msgId &&
            hoveredCitation.cit.index === citIdx;
          return (
            <button
              key={idx}
              type="button"
              onMouseEnter={(e) =>
                openCitationHover(msgId, matched, e.currentTarget)
              }
              onMouseLeave={scheduleCloseHover}
              onFocus={(e) =>
                openCitationHover(msgId, matched, e.currentTarget)
              }
              onBlur={scheduleCloseHover}
              onClick={() => triggerCitationJump(msgId, matched)}
              className={`inline-flex items-center justify-center mx-0.5 px-1.5 py-0 rounded-md font-mono-tabular text-[11px] font-semibold align-baseline transition-all cursor-pointer ${
                isActive
                  ? 'bg-amber-700 text-white shadow-[0_0_0_2px_rgba(217,119,6,0.22)]'
                  : isHovered
                    ? 'bg-amber-700/25 text-stone-950 ring-1 ring-amber-700/35'
                    : 'bg-amber-700/12 text-amber-900 hover:bg-amber-700/22'
              }`}
              aria-label={`引文 ${citIdx}：${matched.label}，点击高亮并跳转至原始上下文`}
            >
              [{citIdx}]
            </button>
          );
        })}
      </div>
    );
  };

  if (messages.length === 0) {
    return (
      <div className="flex-1 min-h-0 overflow-y-auto px-5 sm:px-6 py-5">
        <div className="max-w-xl mx-auto space-y-7 pt-1">
          <div>
            <p className="text-xs text-stone-500 mb-1.5">
              Rym · 跨空间智识同伴
            </p>
            <h2 className="font-display text-[21px] font-semibold tracking-tight text-stone-900 text-balance">
              我们接下来从哪里开始？
            </h2>

            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
              {starterPrompts.map((prompt, idx) => {
                const style = STARTER_STYLES[idx % STARTER_STYLES.length];
                const Icon = style.icon;
                return (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => onSendPrompt(prompt)}
                    className="group text-left rounded-2xl bg-[#FAF8F4]/90 hover:bg-[#F3EFE6] border border-stone-900/8 hover:border-stone-900/16 p-3.5 transition-all flex flex-col justify-between min-h-[100px]"
                  >
                    <div className="flex items-start justify-between w-full mb-2.5">
                      <span
                        className={`w-7 h-7 rounded-lg ${style.bg} ${style.color} flex items-center justify-center shrink-0`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                      </span>
                      <ChevronRight className="w-3.5 h-3.5 text-stone-400 group-hover:text-stone-800 group-hover:translate-x-0.5 transition-all" />
                    </div>
                    <span className="text-[12.5px] font-medium text-stone-800 leading-snug">
                      {prompt}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="pt-2 border-t border-stone-900/8">
            <h3 className="text-xs font-semibold text-stone-700 mb-2.5">
              继续最近的跨界对话
            </h3>
            <button
              type="button"
              onClick={onLoadRecent}
              className="w-full text-left rounded-2xl bg-[#FAF8F4]/85 hover:bg-[#F3EFE6] border border-stone-900/8 hover:border-stone-900/16 px-4 py-3 transition-all flex items-center justify-between gap-3 group"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-8 h-8 rounded-lg bg-stone-900/6 text-stone-600 flex items-center justify-center shrink-0">
                  <MessageSquare className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <div className="text-[13px] font-medium text-stone-900 truncate">
                    {recentTitle}
                  </div>
                  <div className="text-[11px] text-stone-500 mt-0.5">
                    {recentTimeAgo} · 点击载入完整溯源流
                  </div>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-stone-400 group-hover:text-stone-800 group-hover:translate-x-0.5 transition-all shrink-0" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  const lastCompanionIdx = (() => {
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i].role === 'companion') return i;
    }
    return -1;
  })();

  return (
    <div
      onScroll={() => {
        if (hoveredCitation) setHoveredCitation(null);
      }}
      className="flex-1 min-h-0 overflow-y-auto px-5 sm:px-6 py-4"
    >
      <div className="max-w-xl mx-auto">
        {/* Quiet top context strip */}
        <div className="flex items-center justify-between gap-3 pb-3 mb-4 border-b border-stone-900/8 text-[11px] text-stone-500">
          <span className="truncate">
            编辑部对话流{activeContextLabel ? ` · ${activeContextLabel}` : ''}
          </span>
          <button
            type="button"
            onClick={onResetThread}
            className="hover:text-stone-900 font-medium whitespace-nowrap shrink-0 transition-colors"
          >
            回到起始卡片
          </button>
        </div>

        {/* Bubble-Free Editorial Stream */}
        <div className="divide-y divide-stone-900/8">
          {messages.map((msg, msgIdx) => {
            if (msg.role === 'user') {
              return (
                <article key={msg.id} className="py-4 first:pt-1">
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-stone-500 mb-1.5">
                    <span className="font-semibold text-stone-800">Ceaser</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular">{msg.timestamp}</span>
                    {msg.attachedContexts && msg.attachedContexts.length > 0 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-amber-800 truncate max-w-[280px]">
                          结合 {msg.attachedContexts.map((c) => c.title).join('、')}
                        </span>
                      </>
                    )}
                  </div>

                  {msg.excerpt && (
                    <div className="mb-2 rounded-xl bg-[#F4F1EA]/80 border border-stone-900/8 px-3 py-2 flex items-start gap-2 text-xs text-stone-600">
                      <Quote className="w-3.5 h-3.5 text-amber-700 shrink-0 mt-0.5" />
                      <span className="italic line-clamp-3 leading-relaxed">
                        “{msg.excerpt}”
                      </span>
                    </div>
                  )}

                  <p className="text-[14px] font-medium text-stone-950 leading-relaxed whitespace-pre-wrap">
                    {msg.text}
                  </p>
                </article>
              );
            }

            const suggestion = msg.crystallizeSuggestion;
            const paletteRing = suggestion
              ? ANNOTATION_PALETTE[suggestion.color]?.ring || '#D97706'
              : '#D97706';

            return (
              <article key={msg.id} className="py-5 space-y-3.5">
                {/* Editorial Companion Attribution */}
                <div className="flex items-center justify-between gap-2 text-[11px] text-stone-500">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="font-display font-semibold text-[13px] text-stone-900">
                      {msg.personaLabel || 'Rym'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular">{msg.timestamp}</span>
                  </div>
                  {msg.isVoiceTurn && (
                    <span className="text-[11px] text-stone-500">语音转写同步</span>
                  )}
                </div>

                {/* Bubble-Free Editorial Prose */}
                {renderProseWithCitations(msg.id, msg.text, msg.citations)}

                {/* Provenance / Citations Strip */}
                {msg.citations && msg.citations.length > 0 && (
                  <div className="pt-2 space-y-1.5">
                    <div className="text-[11px] font-medium text-stone-500">
                      参考溯源
                    </div>
                    <div className="space-y-1.5">
                      {msg.citations.map((cit) => {
                        const cKey = `${msg.id}::${cit.index}`;
                        const isExpanded = expandedCitationKey === cKey;
                        const isActiveRow = activeCitationKey === cKey;
                        return (
                          <div
                            key={cKey}
                            className={`rounded-xl border transition-colors ${
                              isActiveRow
                                ? 'bg-[#FBF6EA] border-amber-700/40 shadow-[0_2px_10px_-4px_rgba(180,83,9,0.22)]'
                                : isExpanded
                                  ? 'bg-[#FAF7F0] border-amber-800/25'
                                  : 'bg-white/55 border-stone-900/8 hover:border-stone-900/16'
                            } px-3 py-2`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <button
                                type="button"
                                onMouseEnter={(e) => {
                                  if (!isExpanded) {
                                    openCitationHover(msg.id, cit, e.currentTarget);
                                  }
                                }}
                                onMouseLeave={scheduleCloseHover}
                                onClick={() =>
                                  setExpandedCitationKey(isExpanded ? null : cKey)
                                }
                                className="flex items-center gap-2 text-left min-w-0 flex-1"
                              >
                                <span className="font-mono-tabular text-[11px] font-semibold text-amber-900 shrink-0">
                                  [{cit.index}]
                                </span>
                                <span className="text-xs font-medium text-stone-900 truncate">
                                  {cit.label}
                                </span>
                                <span className="text-[11px] text-stone-400 shrink-0 hidden sm:inline">
                                  · {VIEW_SOURCE_LABELS[cit.sourceView]}
                                </span>
                              </button>

                              <button
                                type="button"
                                onClick={() => triggerCitationJump(msg.id, cit)}
                                className="inline-flex items-center gap-0.5 text-[11px] font-medium text-amber-900 hover:text-stone-950 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                              >
                                高亮跳转
                                <ArrowUpRight className="w-3 h-3" />
                              </button>
                            </div>

                            {isExpanded && cit.snippet && (
                              <p className="mt-1.5 pt-1.5 border-t border-stone-900/8 text-xs text-stone-600 leading-relaxed">
                                {cit.snippet}
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Inline Crystallization Action Card */}
                {suggestion && (
                  <div className="rounded-2xl border border-stone-900/10 bg-[#FAF8F4]/90 p-3.5 space-y-2.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-[11px] text-stone-500">
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: paletteRing }}
                          />
                          <span>{suggestion.domain}</span>
                          {suggestion.actionHint && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="truncate">{suggestion.actionHint}</span>
                            </>
                          )}
                        </div>
                        <div className="mt-1 font-display text-[15px] font-semibold text-stone-900 leading-snug">
                          {suggestion.title}
                        </div>
                        {suggestion.summary && (
                          <p className="mt-0.5 text-xs text-stone-600 leading-relaxed">
                            {suggestion.summary}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      {msg.savedToWanderingId ? (
                        <button
                          type="button"
                          onClick={() =>
                            onJumpToSource(
                              'wandering',
                              msg.savedToWanderingId!,
                              suggestion.title
                            )
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-900/10 text-emerald-950 text-xs font-medium hover:bg-emerald-900/15 transition-colors whitespace-nowrap shrink-0"
                        >
                          <Check className="w-3.5 h-3.5 text-emerald-700" />
                          <span>已投入桌面 · 查看</span>
                          <ArrowUpRight className="w-3 h-3" />
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            onCrystallizeToWandering(msg.id, suggestion)
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-stone-100 border border-stone-900/12 text-xs font-medium text-stone-800 transition-colors whitespace-nowrap shrink-0"
                        >
                          <Compass className="w-3.5 h-3.5 text-amber-700" />
                          <span>投放到 Wandering 桌面</span>
                        </button>
                      )}

                      {msg.savedToCanvasNodeId ? (
                        <button
                          type="button"
                          onClick={() =>
                            onJumpToSource(
                              'canvas',
                              msg.savedToCanvasNodeId!,
                              suggestion.title
                            )
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-stone-900 text-white text-xs font-medium hover:bg-stone-800 transition-colors whitespace-nowrap shrink-0"
                        >
                          <Check className="w-3.5 h-3.5 text-amber-300" />
                          <span>已收入 Canvas · 前往</span>
                          <ArrowUpRight className="w-3 h-3" />
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            onCrystallizeToCanvas(msg.id, suggestion)
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0"
                        >
                          <Waypoints className="w-3.5 h-3.5 text-amber-300" />
                          <span>沉淀为 Canvas 节点</span>
                        </button>
                      )}
                    </div>
                  </div>
                )}

                {/* Follow-Up Prompts on Latest Companion Turn */}
                {msgIdx === lastCompanionIdx &&
                  msg.followUpPrompts &&
                  msg.followUpPrompts.length > 0 &&
                  !loading && (
                    <div className="pt-1 flex flex-wrap gap-2">
                      {msg.followUpPrompts.map((q) => (
                        <button
                          key={q}
                          type="button"
                          onClick={() => onSendPrompt(q)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/75 hover:bg-white border border-stone-900/10 text-xs text-stone-700 hover:text-stone-950 transition-colors text-left"
                        >
                          <Sparkles className="w-3 h-3 text-amber-700 shrink-0" />
                          <span>{q}</span>
                        </button>
                      ))}
                    </div>
                  )}
              </article>
            );
          })}
        </div>

        {loading && (
          <div className="py-5 border-t border-stone-900/8 flex items-center gap-2.5 text-xs text-stone-600">
            <Loader2 className="w-4 h-4 animate-spin text-stone-700 shrink-0" />
            <span>
              Rym 正在结合当前空间上下文梳理思路
              {activeContextLabel ? `（${activeContextLabel}）` : ''}…
            </span>
          </div>
        )}

        {error && (
          <div className="my-3 rounded-2xl p-3.5 bg-red-50/90 border border-red-900/15 flex items-center justify-between gap-3 text-xs text-red-900">
            <div className="flex items-center gap-2 min-w-0">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span className="leading-snug">{error}</span>
            </div>
            {onRetryLast && (
              <button
                type="button"
                onClick={onRetryLast}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-900/10 hover:bg-red-900/15 font-medium whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3 h-3" />
                重试
              </button>
            )}
          </div>
        )}

        <div ref={endRef} />
      </div>

      {hoveredCitation &&
        typeof document !== 'undefined' &&
        createPortal(
          (() => {
            const { msgId, cit, rect } = hoveredCitation;
            const popoverW = Math.min(324, window.innerWidth - 32);
            const left = Math.min(
              Math.max(16, rect.left - 36),
              window.innerWidth - popoverW - 16
            );
            const openAbove = rect.top > 188;
            return (
              <div
                role="dialog"
                aria-label="引文溯源预览"
                onMouseEnter={cancelCloseHover}
                onMouseLeave={scheduleCloseHover}
                style={{
                  position: 'fixed',
                  left,
                  width: popoverW,
                  ...(openAbove
                    ? { bottom: window.innerHeight - rect.top + 8 }
                    : { top: rect.bottom + 8 }),
                  zIndex: 90,
                }}
                className="rounded-2xl bg-[#FCFAF7]/96 backdrop-blur-2xl border border-stone-900/12 shadow-[0_20px_44px_-14px_rgba(28,25,23,0.28)] p-3.5 text-stone-900 transition-opacity duration-150"
              >
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className="font-mono-tabular font-semibold text-amber-900 shrink-0">
                      [{cit.index}]
                    </span>
                    <span className="font-semibold text-stone-900 truncate">
                      {cit.label}
                    </span>
                  </div>
                  <span className="text-stone-500 whitespace-nowrap shrink-0">
                    {VIEW_SOURCE_LABELS[cit.sourceView]}
                  </span>
                </div>

                {cit.snippet ? (
                  <div className="mt-2 rounded-xl bg-[#F4EFE4]/85 border border-stone-900/8 px-2.5 py-2 flex items-start gap-1.5">
                    <Quote className="w-3 h-3 text-amber-700 shrink-0 mt-0.5" />
                    <p className="text-[12px] leading-relaxed text-stone-700 line-clamp-4">
                      {cit.snippet}
                    </p>
                  </div>
                ) : (
                  <p className="mt-2 text-[12px] text-stone-600 leading-relaxed">
                    来源于 {VIEW_SOURCE_LABELS[cit.sourceView]} · {cit.label}
                  </p>
                )}

                <div className="mt-2.5 flex items-center justify-between gap-2">
                  <span className="text-[10.5px] text-stone-400">
                    点击高亮并定位原文
                  </span>
                  <button
                    type="button"
                    onClick={() => triggerCitationJump(msgId, cit)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-stone-900 hover:bg-stone-800 text-white text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>高亮跳转</span>
                    <ArrowUpRight className="w-3 h-3 text-amber-300" />
                  </button>
                </div>
              </div>
            );
          })(),
          document.body
        )}
    </div>
  );
};
