import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  ChevronRight,
  GitFork,
  Hash,
  Link2,
  ListTree,
  Network,
  Sparkles,
  Waypoints,
} from 'lucide-react';
import type { NoteDocument, VaultIndex } from '../../data/notesVault';

export type InspectorTab = 'graph' | 'backlinks' | 'outline';

interface NotesInspectorPanelProps {
  activeNote: NoteDocument | null;
  vaultIndex: VaultIndex;
  onSelectNote: (noteId: string, opts?: { split?: boolean; line?: number }) => void;
  onConvertUnlinkedMention: (
    sourceNoteId: string,
    from: number,
    to: number,
    targetTitle: string
  ) => void;
  onJumpToHeading: (pos: number, lineNumber: number) => void;
  onOpenInCanvas: (note: NoteDocument) => void;
}

export const NotesInspectorPanel: React.FC<NotesInspectorPanelProps> = ({
  activeNote,
  vaultIndex,
  onSelectNote,
  onConvertUnlinkedMention,
  onJumpToHeading,
  onOpenInCanvas,
}) => {
  const [tab, setTab] = useState<InspectorTab>('graph');
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [linkedOpen, setLinkedOpen] = useState(true);
  const [unlinkedOpen, setUnlinkedOpen] = useState(true);

  const outgoing = activeNote
    ? vaultIndex.outgoingByNoteId.get(activeNote.id) || []
    : [];
  const backlinks = activeNote
    ? vaultIndex.backlinksByNoteId.get(activeNote.id) || []
    : [];
  const unlinked = activeNote
    ? vaultIndex.unlinkedByNoteId.get(activeNote.id) || []
    : [];
  const headings = activeNote
    ? vaultIndex.headingsByNoteId.get(activeNote.id) || []
    : [];

  // Build radial Local Graph nodes around activeNote
  const localGraph = useMemo(() => {
    if (!activeNote) {
      return { cx: 140, cy: 112, nodes: [] };
    }

    type GraphNeighbor = {
      id: string;
      title: string;
      direction: 'outgoing' | 'incoming' | 'both' | 'unresolved';
      noteId?: string;
    };

    const neighborMap = new Map<string, GraphNeighbor>();

    for (const link of outgoing) {
      const target = vaultIndex.byTitleLower.get(link.targetTitle.toLowerCase());
      const key = target ? target.id : `unresolved:${link.targetTitle.toLowerCase()}`;
      if (target && target.id === activeNote.id) continue;
      if (!neighborMap.has(key)) {
        neighborMap.set(key, {
          id: key,
          title: target ? target.title : link.targetTitle,
          direction: target ? 'outgoing' : 'unresolved',
          noteId: target?.id,
        });
      }
    }

    for (const bl of backlinks) {
      if (bl.sourceNoteId === activeNote.id) continue;
      const existing = neighborMap.get(bl.sourceNoteId);
      if (existing) {
        existing.direction = 'both';
      } else {
        neighborMap.set(bl.sourceNoteId, {
          id: bl.sourceNoteId,
          title: bl.sourceTitle,
          direction: 'incoming',
          noteId: bl.sourceNoteId,
        });
      }
    }

    const neighbors = Array.from(neighborMap.values());
    const cx = 140;
    const cy = 112;
    const radius = neighbors.length <= 4 ? 76 : 86;

    const positioned = neighbors.map((n, idx) => {
      const angle =
        (idx / Math.max(1, neighbors.length)) * Math.PI * 2 - Math.PI / 2;
      return {
        ...n,
        x: cx + Math.cos(angle) * radius,
        y: cy + Math.sin(angle) * radius,
      };
    });

    return {
      cx,
      cy,
      nodes: positioned,
    };
  }, [activeNote, outgoing, backlinks, vaultIndex.byTitleLower]);

  if (!activeNote) {
    return (
      <aside className="w-[296px] shrink-0 border-l border-stone-900/8 dark:border-white/[0.08] bg-[#F4F2EC]/70 dark:bg-[#0B0B0E] p-4 flex items-center justify-center text-xs text-stone-500 dark:text-zinc-400">
        选择或新建一篇笔记以查看局部图谱与反向链接
      </aside>
    );
  }

  return (
    <aside
      aria-label="笔记局部图谱、反向链接与大纲检查器"
      className="w-[296px] shrink-0 border-l border-stone-900/8 dark:border-white/[0.08] bg-[#F4F2EC]/72 dark:bg-[#0B0B0E] flex flex-col min-h-0 select-none transition-colors"
    >
      {/* Inspector Tab Switcher */}
      <div className="h-11 px-3 border-b border-stone-900/8 dark:border-white/[0.08] flex items-center gap-1 shrink-0">
        <button
          type="button"
          onClick={() => setTab('graph')}
          className={`flex-1 inline-flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-lg text-[11.5px] font-medium transition-colors whitespace-nowrap ${
            tab === 'graph'
              ? 'bg-white dark:bg-[#17171D] text-stone-900 dark:text-[#F3F2EE] shadow-sm dark:shadow-none dark:border dark:border-white/[0.1]'
              : 'text-stone-500 dark:text-zinc-400 hover:text-stone-900 dark:hover:text-zinc-200'
          }`}
        >
          <Network className="w-3.5 h-3.5" />
          <span>局部图谱</span>
        </button>

        <button
          type="button"
          onClick={() => setTab('backlinks')}
          className={`flex-1 inline-flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-lg text-[11.5px] font-medium transition-colors whitespace-nowrap ${
            tab === 'backlinks'
              ? 'bg-white dark:bg-[#17171D] text-stone-900 dark:text-[#F3F2EE] shadow-sm dark:shadow-none dark:border dark:border-white/[0.1]'
              : 'text-stone-500 dark:text-zinc-400 hover:text-stone-900 dark:hover:text-zinc-200'
          }`}
        >
          <GitFork className="w-3.5 h-3.5" />
          <span>反链 ({backlinks.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setTab('outline')}
          className={`flex-1 inline-flex items-center justify-center gap-1.5 px-2 py-1.5 rounded-lg text-[11.5px] font-medium transition-colors whitespace-nowrap ${
            tab === 'outline'
              ? 'bg-white dark:bg-[#17171D] text-stone-900 dark:text-[#F3F2EE] shadow-sm dark:shadow-none dark:border dark:border-white/[0.1]'
              : 'text-stone-500 dark:text-zinc-400 hover:text-stone-900 dark:hover:text-zinc-200'
          }`}
        >
          <ListTree className="w-3.5 h-3.5" />
          <span>大纲</span>
        </button>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto p-3.5 space-y-4">
        {tab === 'graph' && (
          <>
            {/* Interactive Local Graph SVG */}
            <div className="rounded-2xl bg-[#FAF8F4] dark:bg-[#111115] border border-stone-900/8 dark:border-white/[0.08] p-2.5">
              <div className="flex items-center justify-between px-1 pb-1.5 text-[11px] text-stone-500 dark:text-zinc-400">
                <span>中心节点与直接关联</span>
                <span className="font-mono-tabular">
                  {localGraph.nodes.length} 相邻
                </span>
              </div>

              <svg
                viewBox="0 0 280 224"
                className="w-full h-[210px] overflow-visible"
              >
                {/* Edges */}
                {localGraph.nodes.map((node) => {
                  const isHl = hoveredNodeId === node.id;
                  const strokeColor =
                    node.direction === 'both'
                      ? '#E28564'
                      : node.direction === 'incoming'
                        ? '#38BDF8'
                        : node.direction === 'outgoing'
                          ? '#F59E0B'
                          : '#71717A';
                  return (
                    <line
                      key={`edge-${node.id}`}
                      x1={localGraph.cx}
                      y1={localGraph.cy}
                      x2={node.x}
                      y2={node.y}
                      stroke={strokeColor}
                      strokeWidth={isHl ? 2.2 : 1.3}
                      strokeOpacity={
                        hoveredNodeId && !isHl ? 0.2 : 0.72
                      }
                      strokeDasharray={
                        node.direction === 'unresolved' ? '3 3' : undefined
                      }
                    />
                  );
                })}

                {/* Neighbor Nodes */}
                {localGraph.nodes.map((node) => {
                  const isHl = hoveredNodeId === node.id;
                  const fill =
                    node.direction === 'both'
                      ? '#E28564'
                      : node.direction === 'incoming'
                        ? '#38BDF8'
                        : node.direction === 'outgoing'
                          ? '#F59E0B'
                          : '#71717A';
                  const shortLabel =
                    node.title.length > 10
                      ? `${node.title.slice(0, 10)}…`
                      : node.title;
                  return (
                    <g
                      key={node.id}
                      onMouseEnter={() => setHoveredNodeId(node.id)}
                      onMouseLeave={() => setHoveredNodeId(null)}
                      onClick={(e) => {
                        if (node.noteId) {
                          onSelectNote(node.noteId, {
                            split: e.metaKey || e.ctrlKey,
                          });
                        }
                      }}
                      className={
                        node.noteId ? 'cursor-pointer' : 'cursor-default'
                      }
                    >
                      <circle
                        cx={node.x}
                        cy={node.y}
                        r={isHl ? 7.5 : 5.5}
                        fill={fill}
                        className="stroke-[#FAF8F4] dark:stroke-[#111115]"
                        strokeWidth={2}
                      />
                      <text
                        x={node.x}
                        y={node.y + (node.y < localGraph.cy ? -11 : 15)}
                        textAnchor="middle"
                        fontSize="10"
                        fontWeight={isHl ? '600' : '500'}
                        className={
                          isHl
                            ? 'fill-[#1C1917] dark:fill-[#F3F2EE]'
                            : 'fill-[#57534E] dark:fill-zinc-400'
                        }
                      >
                        {shortLabel}
                      </text>
                    </g>
                  );
                })}

                {/* Active Center Node */}
                <g>
                  <circle
                    cx={localGraph.cx}
                    cy={localGraph.cy}
                    r={10}
                    className="fill-[#1C1917] dark:fill-[#F3F2EE] stroke-[#FAF8F4] dark:stroke-[#111115]"
                    strokeWidth={2.5}
                  />
                  <text
                    x={localGraph.cx}
                    y={localGraph.cy + 21}
                    textAnchor="middle"
                    fontSize="10.5"
                    fontWeight="600"
                    className="fill-[#1C1917] dark:fill-[#F3F2EE]"
                  >
                    {activeNote.title.length > 12
                      ? `${activeNote.title.slice(0, 12)}…`
                      : activeNote.title}
                  </text>
                </g>
              </svg>

              <div className="flex items-center justify-between gap-2 px-1.5 pt-2 border-t border-stone-900/8 dark:border-white/[0.08] text-[10.5px] text-stone-500 dark:text-zinc-400">
                <span>双向</span>
                <span aria-hidden="true">·</span>
                <span className="text-amber-700 dark:text-amber-400">出链</span>
                <span aria-hidden="true">·</span>
                <span className="text-sky-700 dark:text-sky-400">入链</span>
                <span aria-hidden="true">·</span>
                <span>点击节点跳转</span>
              </div>
            </div>

            {/* Outgoing & Canvas Bridge Summary */}
            <div className="space-y-2">
              <div className="text-[11px] font-medium text-stone-500 dark:text-zinc-400">
                出链笔记 ({outgoing.length})
              </div>
              {outgoing.length === 0 ? (
                <p className="text-xs text-stone-400 dark:text-zinc-500">
                  正文输入 <code className="font-mono-tabular">[[</code> 即可创建双向链接
                </p>
              ) : (
                <div className="space-y-1">
                  {outgoing.map((link, idx) => {
                    const target = vaultIndex.byTitleLower.get(
                      link.targetTitle.toLowerCase()
                    );
                    return (
                      <button
                        key={`${link.from}-${idx}`}
                        type="button"
                        onClick={(e) => {
                          if (target) {
                            onSelectNote(target.id, {
                              split: e.metaKey || e.ctrlKey,
                            });
                          }
                        }}
                        className="w-full text-left px-2.5 py-1.5 rounded-xl hover:bg-white/80 dark:hover:bg-white/[0.05] transition-colors flex items-center justify-between gap-2 group"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <Link2
                            className={`w-3.5 h-3.5 shrink-0 ${
                              target ? 'text-amber-700 dark:text-[#E28564]' : 'text-stone-400 dark:text-zinc-500'
                            }`}
                          />
                          <span className="text-xs text-stone-800 dark:text-zinc-200 truncate">
                            {link.targetTitle}
                            {link.heading ? ` › ${link.heading}` : ''}
                          </span>
                        </div>
                        <ArrowUpRight className="w-3 h-3 text-stone-400 dark:text-zinc-500 opacity-0 group-hover:opacity-100 shrink-0" />
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {activeNote.syncToCanvas && (
              <button
                type="button"
                onClick={() => onOpenInCanvas(activeNote)}
                className="w-full px-3 py-2 rounded-xl bg-stone-900 dark:bg-[#F3F2EE] hover:bg-stone-800 dark:hover:bg-white text-white dark:text-[#0B0B0E] text-xs font-medium flex items-center justify-between transition-colors"
              >
                <span className="inline-flex items-center gap-1.5">
                  <Waypoints className="w-3.5 h-3.5 text-amber-300 dark:text-[#B45309]" />
                  在 Canvas 画布查看演化连线
                </span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            )}
          </>
        )}

        {tab === 'backlinks' && (
          <div className="space-y-4">
            {/* Linked Mentions */}
            <div>
              <button
                type="button"
                onClick={() => setLinkedOpen((v) => !v)}
                className="w-full flex items-center justify-between text-xs font-semibold text-stone-800 dark:text-zinc-200 py-1"
              >
                <span className="inline-flex items-center gap-1.5">
                  <ChevronRight
                    className={`w-3.5 h-3.5 transition-transform ${
                      linkedOpen ? 'rotate-90' : ''
                    }`}
                  />
                  已链接提及
                </span>
                <span className="font-mono-tabular text-[11px] text-stone-500 dark:text-zinc-400">
                  {backlinks.length}
                </span>
              </button>

              {linkedOpen && (
                <div className="mt-1.5 space-y-2">
                  {backlinks.length === 0 ? (
                    <p className="text-xs text-stone-400 dark:text-zinc-500 px-1">
                      暂无其他笔记显式引用 [[{activeNote.title}]]
                    </p>
                  ) : (
                    backlinks.map((bl, idx) => (
                      <button
                        key={`${bl.sourceNoteId}-${bl.from}-${idx}`}
                        type="button"
                        onClick={(e) =>
                          onSelectNote(bl.sourceNoteId, {
                            split: e.metaKey || e.ctrlKey,
                            line: bl.lineNumber,
                          })
                        }
                        className="w-full text-left rounded-xl bg-white/75 dark:bg-[#121217] hover:bg-white dark:hover:bg-[#18181F] border border-stone-900/8 dark:border-white/[0.08] p-2.5 transition-colors group"
                      >
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span className="font-semibold text-stone-900 dark:text-[#F3F2EE] truncate">
                            {bl.sourceTitle}
                          </span>
                          <span className="font-mono-tabular text-stone-400 dark:text-zinc-500 shrink-0">
                            L{bl.lineNumber}
                          </span>
                        </div>
                        <p className="mt-1 text-[11.5px] text-stone-600 dark:text-zinc-400 leading-relaxed line-clamp-3">
                          {bl.snippet}
                        </p>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>

            {/* Unlinked Mentions with 1-Click Link Conversion */}
            <div className="pt-2 border-t border-stone-900/8 dark:border-white/[0.08]">
              <button
                type="button"
                onClick={() => setUnlinkedOpen((v) => !v)}
                className="w-full flex items-center justify-between text-xs font-semibold text-stone-800 dark:text-zinc-200 py-1"
              >
                <span className="inline-flex items-center gap-1.5">
                  <ChevronRight
                    className={`w-3.5 h-3.5 transition-transform ${
                      unlinkedOpen ? 'rotate-90' : ''
                    }`}
                  />
                  未链接提及
                </span>
                <span className="font-mono-tabular text-[11px] text-stone-500 dark:text-zinc-400">
                  {unlinked.length}
                </span>
              </button>

              {unlinkedOpen && (
                <div className="mt-1.5 space-y-2">
                  {unlinked.length === 0 ? (
                    <p className="text-xs text-stone-400 dark:text-zinc-500 px-1">
                      未检测到尚未建立双链的纯文本提及
                    </p>
                  ) : (
                    unlinked.map((um, idx) => (
                      <div
                        key={`${um.sourceNoteId}-${um.from}-${idx}`}
                        className="rounded-xl bg-[#FAF8F4] dark:bg-[#121217] border border-stone-900/8 dark:border-white/[0.08] p-2.5 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <button
                            type="button"
                            onClick={() =>
                              onSelectNote(um.sourceNoteId, {
                                line: um.lineNumber,
                              })
                            }
                            className="font-semibold text-stone-900 dark:text-[#F3F2EE] hover:underline truncate text-left"
                          >
                            {um.sourceTitle}
                          </button>
                          <span className="font-mono-tabular text-stone-400 dark:text-zinc-500 shrink-0">
                            L{um.lineNumber}
                          </span>
                        </div>
                        <p className="text-[11.5px] text-stone-600 dark:text-zinc-400 leading-relaxed line-clamp-3">
                          {um.snippet}
                        </p>
                        <button
                          type="button"
                          onClick={() =>
                            onConvertUnlinkedMention(
                              um.sourceNoteId,
                              um.from,
                              um.to,
                              activeNote.title
                            )
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-700/12 dark:bg-[#E28564]/15 hover:bg-amber-700/20 dark:hover:bg-[#E28564]/25 text-amber-900 dark:text-[#E89373] text-[11px] font-medium transition-colors"
                        >
                          <Sparkles className="w-3 h-3" />
                          <span>转为 [[双链]]</span>
                        </button>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {tab === 'outline' && (
          <div className="space-y-1.5">
            <div className="text-[11px] font-medium text-stone-500 dark:text-zinc-400 mb-2">
              文档标题大纲
            </div>
            {headings.length === 0 ? (
              <p className="text-xs text-stone-400 dark:text-zinc-500">
                使用 <code className="font-mono-tabular"># </code> 或{' '}
                <code className="font-mono-tabular">## </code> 创建结构标题
              </p>
            ) : (
              headings.map((h, idx) => (
                <button
                  key={`${h.pos}-${idx}`}
                  type="button"
                  onClick={() => onJumpToHeading(h.pos, h.lineNumber)}
                  style={{ paddingLeft: `${(h.level - 1) * 12 + 8}px` }}
                  className="w-full text-left py-1.5 pr-2 rounded-lg hover:bg-white/80 dark:hover:bg-white/[0.05] text-xs text-stone-700 dark:text-zinc-300 hover:text-stone-950 dark:hover:text-white transition-colors flex items-center gap-1.5"
                >
                  <Hash className="w-3 h-3 text-stone-400 dark:text-zinc-500 shrink-0" />
                  <span className="truncate">{h.text}</span>
                </button>
              ))
            )}
          </div>
        )}
      </div>
    </aside>
  );
};
