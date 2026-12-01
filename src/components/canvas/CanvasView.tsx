import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Sparkles,
  Plus,
  Minus,
  Maximize2,
  ArrowUpRight,
  Check,
  X,
  Play,
  Pause,
  Compass,
  Link2,
  Trash2,
  Loader2,
  AlertCircle,
  RotateCcw,
} from 'lucide-react';
import {
  DOMAIN_META,
  TIMELINE_STAGES,
  type CanvasDomain,
  type CanvasEdge,
  type CanvasNode,
  type CanvasTimelineStage,
} from '../../data/canvasGraph';
import { ANNOTATION_PALETTE } from '../../data/onboardingItems';
import type { AgentTone } from '../onboarding/LeftRail';

interface CanvasViewProps {
  nodes: CanvasNode[];
  edges: CanvasEdge[];
  agentTone: AgentTone;
  onUpdateNodePos: (nodeId: string, x: number, y: number) => void;
  onCreateCustomNode: (input: {
    title: string;
    summary: string;
    domain: CanvasDomain;
    x: number;
    y: number;
  }) => void;
  onAddManualEdge: (sourceId: string, targetId: string) => string;
  onConfirmEdge: (edgeId: string) => void;
  onDismissEdge: (edgeId: string) => void;
  onDeleteEdge: (edgeId: string) => void;
  onRenameEdge: (edgeId: string, label: string) => void;
  onAddSuggestedEdges: (
    bridges: {
      sourceId: string;
      targetId: string;
      bridgeKind: 'cross-domain' | 'evolution' | 'tension';
      label: string;
      rationale: string;
      followUpQuestion: string;
    }[]
  ) => number;
  onJumpToWandering: (node: CanvasNode) => void;
  onLaunchWanderingFromBridge: (
    title: string,
    question: string,
    domain: CanvasDomain
  ) => void;
  selectedNodeId?: string | null;
  onSelectNode?: (nodeId: string | null) => void;
  rightDrawerOpen?: boolean;
  focusHighlight?: { nodeId: string; snippet?: string; nonce: number } | null;
  onOpenNoteFromCanvas?: (node: CanvasNode) => void;
}

function renderCanvasHighlighted(text: string, snippet?: string) {
  if (!snippet || !snippet.trim()) return text;
  const clean = snippet.trim();
  const idx = text.toLowerCase().indexOf(clean.slice(0, 12).toLowerCase());
  if (idx === -1) {
    return (
      <mark className="bg-amber-300/75 text-stone-950 rounded px-0.5 not-italic">
        {text}
      </mark>
    );
  }
  const matchLen = Math.min(text.length - idx, clean.length);
  return (
    <>
      {text.slice(0, idx)}
      <mark className="bg-amber-300/80 text-stone-950 rounded px-0.5 not-italic">
        {text.slice(idx, idx + matchLen)}
      </mark>
      {text.slice(idx + matchLen)}
    </>
  );
}

type CanvasFilter = 'all' | 'cross-bridges' | 'wandering-synced';

const NODE_WIDTH = 264;
const NODE_HEIGHT_EST = 148;

function getAnchorPair(
  source: CanvasNode,
  target: CanvasNode
): { sx: number; sy: number; tx: number; ty: number; cx1: number; cy1: number; cx2: number; cy2: number; mx: number; my: number } {
  const sCx = source.x + NODE_WIDTH / 2;
  const sCy = source.y + NODE_HEIGHT_EST / 2;
  const tCx = target.x + NODE_WIDTH / 2;
  const tCy = target.y + NODE_HEIGHT_EST / 2;

  const dx = tCx - sCx;
  const dy = tCy - sCy;

  let sx = sCx;
  let sy = sCy;
  let tx = tCx;
  let ty = tCy;
  let cx1 = sCx;
  let cy1 = sCy;
  let cx2 = tCx;
  let cy2 = tCy;

  if (Math.abs(dx) >= Math.abs(dy) * 0.75) {
    const dir = dx >= 0 ? 1 : -1;
    sx = sCx + dir * (NODE_WIDTH / 2);
    tx = tCx - dir * (NODE_WIDTH / 2);
    const offset = Math.max(60, Math.abs(tx - sx) * 0.45);
    cx1 = sx + dir * offset;
    cy1 = sy;
    cx2 = tx - dir * offset;
    cy2 = ty;
  } else {
    const dir = dy >= 0 ? 1 : -1;
    sy = sCy + dir * (NODE_HEIGHT_EST / 2);
    ty = tCy - dir * (NODE_HEIGHT_EST / 2);
    const offset = Math.max(55, Math.abs(ty - sy) * 0.45);
    cx1 = sx;
    cy1 = sy + dir * offset;
    cx2 = tx;
    cy2 = ty - dir * offset;
  }

  // Exact cubic Bezier midpoint at t=0.5
  const mx = 0.125 * sx + 0.375 * cx1 + 0.375 * cx2 + 0.125 * tx;
  const my = 0.125 * sy + 0.375 * cy1 + 0.375 * cy2 + 0.125 * ty;

  return { sx, sy, tx, ty, cx1, cy1, cx2, cy2, mx, my };
}

export const CanvasView: React.FC<CanvasViewProps> = ({
  nodes,
  edges,
  agentTone,
  onUpdateNodePos,
  onCreateCustomNode,
  onAddManualEdge,
  onConfirmEdge,
  onDismissEdge,
  onDeleteEdge,
  onRenameEdge,
  onAddSuggestedEdges,
  onJumpToWandering,
  onLaunchWanderingFromBridge,
  selectedNodeId = null,
  onSelectNode,
  rightDrawerOpen = false,
  focusHighlight = null,
  onOpenNoteFromCanvas,
}) => {
  const stageRef = useRef<HTMLDivElement | null>(null);

  const [viewport, setViewport] = useState({ panX: 40, panY: 54, zoom: 0.86 });
  const [filterMode, setFilterMode] = useState<CanvasFilter>('all');
  const [timelineStage, setTimelineStage] = useState<'all' | CanvasTimelineStage>('all');
  const [isPlayingTimeline, setIsPlayingTimeline] = useState(false);

  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(
    () => edges.find((e) => e.status === 'suggested')?.id || null
  );
  const [editingEdgeLabel, setEditingEdgeLabel] = useState('');

  // AI Cross-domain bridge discovery
  const [discovering, setDiscovering] = useState(false);
  const [discoverError, setDiscoverError] = useState<string | null>(null);
  const [noticeToast, setNoticeToast] = useState<string | null>(null);

  // Create custom node popover
  const [creatingOpen, setCreatingOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newSummary, setNewSummary] = useState('');
  const [newDomain, setNewDomain] = useState<CanvasDomain>('数学与视觉');

  // Panning / Node dragging / Port linking refs
  const panStateRef = useRef<{
    startClientX: number;
    startClientY: number;
    startPanX: number;
    startPanY: number;
  } | null>(null);

  const dragNodeRef = useRef<{
    nodeId: string;
    startClientX: number;
    startClientY: number;
    startX: number;
    startY: number;
  } | null>(null);

  const [linkingPreview, setLinkingPreview] = useState<{
    sourceId: string;
    sx: number;
    sy: number;
    tx: number;
    ty: number;
  } | null>(null);
  const linkingRef = useRef<{ sourceId: string; sx: number; sy: number } | null>(null);

  const showToast = useCallback((msg: string) => {
    setNoticeToast(msg);
    window.setTimeout(() => setNoticeToast(null), 2600);
  }, []);

  // Auto-fit nodes nicely inside container on initial mount
  const fitAllNodes = useCallback(() => {
    const el = stageRef.current;
    if (!el || nodes.length === 0) return;
    const rect = el.getBoundingClientRect();
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const n of nodes) {
      minX = Math.min(minX, n.x);
      minY = Math.min(minY, n.y);
      maxX = Math.max(maxX, n.x + NODE_WIDTH);
      maxY = Math.max(maxY, n.y + NODE_HEIGHT_EST);
    }
    const worldW = Math.max(300, maxX - minX);
    const worldH = Math.max(240, maxY - minY);
    const padX = 110;
    const padY = 140;
    const scaleX = (rect.width - padX * 2) / worldW;
    const scaleY = (rect.height - padY * 2) / worldH;
    const zoom = Math.max(0.52, Math.min(1.05, Math.min(scaleX, scaleY)));
    const panX = (rect.width - worldW * zoom) / 2 - minX * zoom;
    const panY = (rect.height - worldH * zoom) / 2 - minY * zoom - 12;
    setViewport({ panX, panY, zoom });
  }, [nodes]);

  const didInitialFitRef = useRef(false);
  useEffect(() => {
    if (!didInitialFitRef.current && stageRef.current) {
      didInitialFitRef.current = true;
      fitAllNodes();
    }
  }, [fitAllNodes]);

  useEffect(() => {
    if (!focusHighlight || !stageRef.current) return;
    const targetNode = nodes.find((n) => n.id === focusHighlight.nodeId);
    if (!targetNode) return;

    setTimelineStage('all');
    setFilterMode('all');
    setIsPlayingTimeline(false);

    const rect = stageRef.current.getBoundingClientRect();
    const usableW = Math.max(320, rect.width - (rightDrawerOpen ? 440 : 0));
    const zoom = Math.max(0.95, Math.min(1.12, viewport.zoom));
    const nodeCenterX = targetNode.x + NODE_WIDTH / 2;
    const nodeCenterY = targetNode.y + NODE_HEIGHT_EST / 2;
    setViewport({
      zoom,
      panX: usableW / 2 - nodeCenterX * zoom,
      panY: rect.height / 2 - nodeCenterY * zoom - 12,
    });
  }, [focusHighlight, nodes, rightDrawerOpen]);

  // Auto-playback for timeline scrubber
  useEffect(() => {
    if (!isPlayingTimeline) return;
    const id = window.setInterval(() => {
      setTimelineStage((cur) => {
        if (cur === 'all') return 0;
        if (cur < 3) return (cur + 1) as CanvasTimelineStage;
        setIsPlayingTimeline(false);
        return 'all';
      });
    }, 1600);
    return () => window.clearInterval(id);
  }, [isPlayingTimeline]);

  const nodeMap = useMemo(() => {
    const map = new Map<string, CanvasNode>();
    for (const n of nodes) map.set(n.id, n);
    return map;
  }, [nodes]);

  const selectedEdge = useMemo(
    () => edges.find((e) => e.id === selectedEdgeId) || null,
    [edges, selectedEdgeId]
  );

  useEffect(() => {
    if (selectedEdge) {
      setEditingEdgeLabel(selectedEdge.label);
    }
  }, [selectedEdge]);

  const suggestedCount = useMemo(
    () => edges.filter((e) => e.status === 'suggested').length,
    [edges]
  );
  const confirmedCount = edges.length - suggestedCount;

  // Determine which nodes/edges are dimmed by timeline or top filter
  const isNodeVisibleByTimeline = useCallback(
    (node: CanvasNode) =>
      timelineStage === 'all' || node.timelineStage <= timelineStage,
    [timelineStage]
  );

  const crossBridgeNodeIds = useMemo(() => {
    const set = new Set<string>();
    for (const e of edges) {
      if (e.bridgeKind === 'cross-domain') {
        set.add(e.sourceId);
        set.add(e.targetId);
      }
    }
    return set;
  }, [edges]);

  const isNodeFocused = useCallback(
    (node: CanvasNode) => {
      if (!isNodeVisibleByTimeline(node)) return false;
      if (filterMode === 'wandering-synced') {
        return node.origin !== 'seed';
      }
      if (filterMode === 'cross-bridges') {
        return crossBridgeNodeIds.has(node.id);
      }
      return true;
    },
    [filterMode, isNodeVisibleByTimeline, crossBridgeNodeIds]
  );

  // Wheel zoom around cursor
  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = e.clientX - rect.left;
    const cy = e.clientY - rect.top;

    const factor = e.deltaY < 0 ? 1.08 : 0.92;
    setViewport((prev) => {
      const nextZoom = Math.max(0.45, Math.min(1.65, prev.zoom * factor));
      const scale = nextZoom / prev.zoom;
      return {
        zoom: nextZoom,
        panX: cx - (cx - prev.panX) * scale,
        panY: cy - (cy - prev.panY) * scale,
      };
    });
  };

  // Global stage pointer move & up for panning, node dragging, and port linking
  const handleStagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('[data-canvas-ui="true"]')) return;
    setSelectedEdgeId(null);
    onSelectNode?.(null);
    panStateRef.current = {
      startClientX: e.clientX,
      startClientY: e.clientY,
      startPanX: viewport.panX,
      startPanY: viewport.panY,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleStagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (linkingRef.current && stageRef.current) {
      const rect = stageRef.current.getBoundingClientRect();
      const worldX = (e.clientX - rect.left - viewport.panX) / viewport.zoom;
      const worldY = (e.clientY - rect.top - viewport.panY) / viewport.zoom;
      setLinkingPreview({
        sourceId: linkingRef.current.sourceId,
        sx: linkingRef.current.sx,
        sy: linkingRef.current.sy,
        tx: worldX,
        ty: worldY,
      });
      return;
    }

    if (dragNodeRef.current) {
      const { nodeId, startClientX, startClientY, startX, startY } =
        dragNodeRef.current;
      const dx = (e.clientX - startClientX) / viewport.zoom;
      const dy = (e.clientY - startClientY) / viewport.zoom;
      onUpdateNodePos(nodeId, Math.round(startX + dx), Math.round(startY + dy));
      return;
    }

    if (panStateRef.current) {
      const { startClientX, startClientY, startPanX, startPanY } =
        panStateRef.current;
      setViewport((prev) => ({
        ...prev,
        panX: startPanX + (e.clientX - startClientX),
        panY: startPanY + (e.clientY - startClientY),
      }));
    }
  };

  const handleStagePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (linkingRef.current && stageRef.current) {
      const sourceId = linkingRef.current.sourceId;
      const hitEl = document
        .elementFromPoint(e.clientX, e.clientY)
        ?.closest('[data-canvas-node-id]') as HTMLElement | null;
      const targetId = hitEl?.dataset.canvasNodeId;
      if (targetId && targetId !== sourceId) {
        const createdEdgeId = onAddManualEdge(sourceId, targetId);
        setSelectedEdgeId(createdEdgeId);
        showToast('已建立手动画布连线');
      }
      linkingRef.current = null;
      setLinkingPreview(null);
    }

    dragNodeRef.current = null;
    panStateRef.current = null;
  };

  const handleDiscoverAiBridges = async () => {
    if (discovering) return;
    setDiscovering(true);
    setDiscoverError(null);

    try {
      const existingPairs = edges.map((e) => [e.sourceId, e.targetId]);
      const res = await fetch('/api/canvas/discover-bridges', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nodes: nodes.map((n) => ({
            id: n.id,
            title: n.title,
            summary: n.summary,
            domain: n.domain,
            origin: n.origin,
            excerpt: n.excerpt,
          })),
          existingPairs,
          agentTone,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || `请求失败 (${res.status})`);
      }
      const bridges = Array.isArray(data.bridges) ? data.bridges : [];
      const added = onAddSuggestedEdges(bridges);
      if (added > 0) {
        showToast(`AI 新发现了 ${added} 条跨界虚线建议，点击虚线即可审阅确认`);
      } else {
        showToast('当前节点群暂无新的未连线跨界组合，可新建或从 Wandering 汇入更多节点');
      }
    } catch (err: unknown) {
      setDiscoverError(
        err instanceof Error ? err.message : '无法调用跨界发现服务，请稍后重试'
      );
    } finally {
      setDiscovering(false);
    }
  };

  const handleCreateNodeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const title = newTitle.trim();
    if (!title) return;
    const rect = stageRef.current?.getBoundingClientRect();
    const centerWorldX = rect
      ? (rect.width / 2 - viewport.panX) / viewport.zoom - NODE_WIDTH / 2
      : 540;
    const centerWorldY = rect
      ? (rect.height / 2 - viewport.panY) / viewport.zoom - NODE_HEIGHT_EST / 2
      : 320;
    onCreateCustomNode({
      title,
      summary: newSummary.trim() || '直接在认知画布添加的想法节点，可拖拽连线关联其他概念。',
      domain: newDomain,
      x: Math.round(centerWorldX),
      y: Math.round(centerWorldY),
    });
    setNewTitle('');
    setNewSummary('');
    setCreatingOpen(false);
    showToast(`已在画布中心添加节点「${title}」`);
  };

  return (
    <div
      ref={stageRef}
      onWheel={handleWheel}
      onPointerDown={handleStagePointerDown}
      onPointerMove={handleStagePointerMove}
      onPointerUp={handleStagePointerUp}
      className="relative w-full h-full overflow-hidden bg-[#F7F6F2] select-none cursor-grab active:cursor-grabbing"
      style={{
        backgroundImage:
          'radial-gradient(circle, rgba(28, 25, 23, 0.13) 1px, transparent 1px)',
        backgroundSize: `${Math.max(14, 24 * viewport.zoom)}px ${Math.max(
          14,
          24 * viewport.zoom
        )}px`,
        backgroundPosition: `${viewport.panX}px ${viewport.panY}px`,
      }}
    >
      {/* Top Floating Header & Controls (pr-16 avoids top-right ViewSwitchCapsule dot) */}
      <div
        data-canvas-ui="true"
        className={`pointer-events-none absolute top-4 left-6 z-30 flex flex-wrap items-center justify-between gap-3 transition-all ${
          rightDrawerOpen ? 'right-16 md:right-[464px]' : 'right-16'
        }`}
      >
        {/* Left: Quiet Title + Unboxed Metrics + Filter Segmented Tabs */}
        <div className="pointer-events-auto flex flex-wrap items-center gap-3">
          <div className="liquid-glass-surface rounded-2xl px-4 py-2 flex items-center gap-3">
            <div>
              <div className="font-display text-sm font-semibold text-stone-900">
                认知轨迹与演变画布
              </div>
              <div className="text-[11px] font-mono-tabular text-stone-500 flex items-center gap-1.5">
                <span>{nodes.length} 节点</span>
                <span aria-hidden="true">·</span>
                <span>{confirmedCount} 已连线</span>
                <span aria-hidden="true">·</span>
                <span className={suggestedCount > 0 ? 'text-amber-700 font-medium' : ''}>
                  {suggestedCount} AI 跨界建议
                </span>
              </div>
            </div>

            <span aria-hidden="true" className="h-5 w-px bg-stone-900/10" />

            <div className="flex items-center gap-1" role="tablist" aria-label="画布焦点筛选">
              {(
                [
                  { id: 'all', label: '全部图谱' },
                  { id: 'cross-bridges', label: '跨界桥梁' },
                  { id: 'wandering-synced', label: 'Wandering 汇入' },
                ] as const
              ).map((tab) => {
                const active = filterMode === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setFilterMode(tab.id)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-stone-900 text-white'
                        : 'text-stone-600 hover:text-stone-900 hover:bg-stone-900/6'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Primary AI Bridge Discovery + New Custom Node */}
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={() => setCreatingOpen((v) => !v)}
            className="liquid-glass-surface inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium text-stone-800 hover:bg-white transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            新建概念
          </button>

          <button
            type="button"
            disabled={discovering}
            onClick={handleDiscoverAiBridges}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-stone-900 hover:bg-stone-800 disabled:opacity-60 text-white text-xs font-medium shadow-md transition-colors whitespace-nowrap shrink-0"
          >
            {discovering ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-300" />
            ) : (
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            )}
            <span>{discovering ? '正在扫描隐性关联…' : 'AI 发现跨界连线'}</span>
          </button>
        </div>
      </div>

      {/* Create Custom Node Popover */}
      <AnimatePresence>
        {creatingOpen && (
          <motion.form
            data-canvas-ui="true"
            onSubmit={handleCreateNodeSubmit}
            initial={{ opacity: 0, y: -8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.97 }}
            className="absolute top-20 right-16 z-40 w-80 rounded-2xl bg-white/95 backdrop-blur-md border border-stone-900/12 shadow-2xl p-4 space-y-3 text-xs"
          >
            <div className="flex items-center justify-between">
              <span className="font-semibold text-stone-900">在画布中心新建概念节点</span>
              <button
                type="button"
                onClick={() => setCreatingOpen(false)}
                className="p-1 text-stone-400 hover:text-stone-800"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="flex flex-wrap gap-1">
              {(Object.keys(DOMAIN_META) as CanvasDomain[]).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setNewDomain(d)}
                  className={`px-2 py-1 rounded-lg text-[11px] font-medium transition-colors ${
                    newDomain === d
                      ? 'bg-stone-900 text-white'
                      : 'bg-stone-100 text-stone-600 hover:text-stone-900'
                  }`}
                >
                  {d}
                </button>
              ))}
            </div>

            <input
              type="text"
              autoFocus
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="概念或问题标题..."
              className="w-full rounded-xl bg-stone-50 border border-stone-900/10 px-3 py-2 text-xs text-stone-900 focus:outline-none focus:border-stone-900/25"
            />

            <textarea
              rows={2}
              value={newSummary}
              onChange={(e) => setNewSummary(e.target.value)}
              placeholder="补充简短观察或联想（可选）"
              className="w-full rounded-xl bg-stone-50 border border-stone-900/10 px-3 py-2 text-xs text-stone-900 focus:outline-none focus:border-stone-900/25 resize-none"
            />

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCreatingOpen(false)}
                className="px-3 py-1.5 rounded-lg text-stone-500 hover:bg-stone-100"
              >
                取消
              </button>
              <button
                type="submit"
                disabled={!newTitle.trim()}
                className="px-3.5 py-1.5 rounded-lg bg-stone-900 text-white font-medium hover:bg-stone-800 disabled:opacity-40"
              >
                放入画布
              </button>
            </div>
          </motion.form>
        )}
      </AnimatePresence>

      {/* Error Feedback Banner */}
      <AnimatePresence>
        {discoverError && (
          <motion.div
            data-canvas-ui="true"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="absolute top-20 left-6 z-40 rounded-xl bg-red-50 border border-red-900/15 px-3.5 py-2 shadow-lg flex items-center gap-2 text-xs text-red-900"
          >
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{discoverError}</span>
            <button
              type="button"
              onClick={handleDiscoverAiBridges}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-red-900/10 hover:bg-red-900/18 font-medium"
            >
              <RotateCcw className="w-3 h-3" />
              重试
            </button>
            <button
              type="button"
              onClick={() => setDiscoverError(null)}
              className="p-0.5 text-red-700 hover:text-red-950"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Infinite Transformed World Layer */}
      <div
        className="absolute top-0 left-0 origin-top-left"
        style={{
          transform: `translate3d(${viewport.panX}px, ${viewport.panY}px, 0) scale(${viewport.zoom})`,
          width: 3000,
          height: 2200,
        }}
      >
        {/* SVG Bezier Connections Layer */}
        <svg
          width={3000}
          height={2200}
          className="absolute inset-0 pointer-events-none overflow-visible"
        >
          {edges.map((edge) => {
            const source = nodeMap.get(edge.sourceId);
            const target = nodeMap.get(edge.targetId);
            if (!source || !target) return null;

            const sourceVisible = isNodeFocused(source);
            const targetVisible = isNodeFocused(target);
            const dimmed = !sourceVisible || !targetVisible;

            const { sx, sy, tx, ty, cx1, cy1, cx2, cy2 } = getAnchorPair(
              source,
              target
            );
            const d = `M ${sx} ${sy} C ${cx1} ${cy1}, ${cx2} ${cy2}, ${tx} ${ty}`;
            const isSuggested = edge.status === 'suggested';
            const isSelected = selectedEdgeId === edge.id;

            return (
              <g key={edge.id} style={{ opacity: dimmed ? 0.14 : 1 }}>
                {/* Wide transparent hit path for easy clicking */}
                <path
                  d={d}
                  fill="none"
                  stroke="transparent"
                  strokeWidth={18}
                  className="pointer-events-auto cursor-pointer"
                  onClick={(ev) => {
                    ev.stopPropagation();
                    setSelectedEdgeId(edge.id);
                  }}
                />
                <path
                  d={d}
                  fill="none"
                  stroke={isSuggested ? '#D97706' : '#292524'}
                  strokeWidth={isSelected ? 3 : isSuggested ? 2.2 : 1.9}
                  strokeOpacity={
                    isSelected ? 0.95 : isSuggested ? 0.82 : 0.38
                  }
                  strokeDasharray={isSuggested ? '7 5' : undefined}
                  strokeLinecap="round"
                >
                  {isSuggested && (
                    <animate
                      attributeName="stroke-dashoffset"
                      from="24"
                      to="0"
                      dur="1.4s"
                      repeatCount="indefinite"
                    />
                  )}
                </path>
                {/* Endpoint terminal dot */}
                <circle
                  cx={tx}
                  cy={ty}
                  r={isSuggested ? 3.5 : 3}
                  fill={isSuggested ? '#D97706' : '#292524'}
                  fillOpacity={isSuggested ? 0.85 : 0.45}
                />
              </g>
            );
          })}

          {/* Live Manual Linking Preview Curve */}
          {linkingPreview && (
            <path
              d={`M ${linkingPreview.sx} ${linkingPreview.sy} C ${
                linkingPreview.sx + 70
              } ${linkingPreview.sy}, ${linkingPreview.tx - 70} ${
                linkingPreview.ty
              }, ${linkingPreview.tx} ${linkingPreview.ty}`}
              fill="none"
              stroke="#1C1917"
              strokeWidth={2.2}
              strokeDasharray="5 4"
            />
          )}
        </svg>

        {/* Interactive Midpoint Bridge Labels (HTML layer for crisp typography & hover) */}
        {edges.map((edge) => {
          const source = nodeMap.get(edge.sourceId);
          const target = nodeMap.get(edge.targetId);
          if (!source || !target) return null;
          const dimmed = !isNodeFocused(source) || !isNodeFocused(target);
          const { mx, my } = getAnchorPair(source, target);
          const isSuggested = edge.status === 'suggested';
          const isSelected = selectedEdgeId === edge.id;

          return (
            <button
              key={`lbl-${edge.id}`}
              type="button"
              data-canvas-ui="true"
              onClick={(ev) => {
                ev.stopPropagation();
                setSelectedEdgeId(isSelected ? null : edge.id);
              }}
              style={{
                left: mx,
                top: my,
                opacity: dimmed ? 0.14 : 1,
              }}
              className={`absolute -translate-x-1/2 -translate-y-1/2 z-10 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium transition-all whitespace-nowrap shadow-sm ${
                isSuggested
                  ? isSelected
                    ? 'bg-amber-600 text-white shadow-md scale-105'
                    : 'bg-[#FFF9ED]/95 text-amber-900 border border-amber-600/35 hover:bg-amber-50'
                  : isSelected
                    ? 'bg-stone-900 text-white shadow-md'
                    : 'bg-white/92 text-stone-700 border border-stone-900/12 hover:border-stone-900/30'
              }`}
            >
              {isSuggested && <Sparkles className="w-3 h-3 shrink-0" />}
              <span>
                {isSuggested ? `建议 · ${edge.label}` : edge.label}
              </span>
            </button>
          );
        })}

        {/* Spatial Draggable Concept & Crystallized Nodes */}
        {nodes.map((node) => {
          const domainStyle = DOMAIN_META[node.domain];
          const tint = node.color ? ANNOTATION_PALETTE[node.color] : null;
          const focused = isNodeFocused(node);
          const isSyncedOrigin = node.origin !== 'seed';

          const originLabel =
            node.origin === 'pdf-annotation'
              ? 'PDF 标注沉淀'
              : node.origin === 'voice-fragment'
                ? '语音对话沉淀'
                : node.origin === 'agent-crystallize'
                  ? 'Agent 讨论沉淀'
                  : node.origin === 'note-vault'
                    ? 'Obsidian 笔记同步'
                    : node.domain;

          return (
            <div
              key={node.id}
              data-canvas-node-id={node.id}
              data-canvas-ui="true"
              onDoubleClick={(e) => {
                if ((e.target as HTMLElement).closest('button')) return;
                if (node.sourceNoteId && onOpenNoteFromCanvas) {
                  e.stopPropagation();
                  onOpenNoteFromCanvas(node);
                }
              }}
              onPointerDown={(e) => {
                if ((e.target as HTMLElement).closest('button')) return;
                e.stopPropagation();
                onSelectNode?.(node.id);
                dragNodeRef.current = {
                  nodeId: node.id,
                  startClientX: e.clientX,
                  startClientY: e.clientY,
                  startX: node.x,
                  startY: node.y,
                };
              }}
              style={{
                left: node.x,
                top: node.y,
                width: NODE_WIDTH,
                opacity: focused ? 1 : 0.16,
                backgroundColor: isSyncedOrigin && tint ? tint.bg : undefined,
                color: isSyncedOrigin && tint ? tint.text : undefined,
                borderColor:
                  isSyncedOrigin && tint ? 'rgba(28, 25, 23, 0.1)' : undefined,
              }}
              className={`group absolute z-20 rounded-[22px] p-4 transition-opacity duration-200 cursor-grab active:cursor-grabbing ${
                isSyncedOrigin && tint
                  ? 'border shadow-[0_10px_26px_-12px_rgba(28,25,23,0.16)]'
                  : 'liquid-glass-surface'
              } ${
                focusHighlight?.nodeId === node.id
                  ? 'ring-2 ring-amber-600/90 shadow-[0_0_0_8px_rgba(217,119,6,0.18)]'
                  : selectedNodeId === node.id
                    ? 'ring-2 ring-stone-900/70 shadow-lg'
                    : ''
              } ${!focused ? 'pointer-events-none' : ''}`}
            >
              {/* Header: Clean Unboxed Metadata + Jump Back to Notes / Wandering */}
              <div className="flex items-center justify-between gap-2 text-[10.5px]">
                <span
                  className="font-medium truncate"
                  style={{
                    color:
                      isSyncedOrigin && tint
                        ? tint.muted
                        : domainStyle.text,
                  }}
                >
                  {originLabel} · {node.timeLabel}
                </span>

                <div className="flex items-center gap-2 shrink-0">
                  {node.sourceNoteId && onOpenNoteFromCanvas && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenNoteFromCanvas(node);
                      }}
                      className="inline-flex items-center gap-0.5 font-medium text-amber-800 hover:underline whitespace-nowrap shrink-0"
                      title="在 Notes 中打开对应笔记（或双击节点）"
                    >
                      <span>笔记</span>
                      <ArrowUpRight className="w-3 h-3" />
                    </button>
                  )}

                  {(node.targetWanderingId || node.sourceDocId) && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onJumpToWandering(node);
                      }}
                      className="inline-flex items-center gap-0.5 font-medium opacity-70 hover:opacity-100 hover:underline whitespace-nowrap shrink-0"
                      title="回到 Wandering 对应位置或文献上下文"
                    >
                      <span>溯源</span>
                      <ArrowUpRight className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>

              {/* Title */}
              <h3 className="mt-1.5 font-display text-[15px] font-semibold leading-snug text-balance">
                {focusHighlight?.nodeId === node.id && !node.excerpt
                  ? renderCanvasHighlighted(node.title, focusHighlight.snippet)
                  : node.title}
              </h3>

              {/* Summary */}
              <p
                className="mt-1.5 text-[11.5px] leading-relaxed line-clamp-2"
                style={{
                  color:
                    isSyncedOrigin && tint ? tint.muted : '#57534E',
                }}
              >
                {focusHighlight?.nodeId === node.id && !node.excerpt
                  ? renderCanvasHighlighted(node.summary, focusHighlight.snippet)
                  : node.summary}
              </p>

              {/* Optional Quoted Excerpt from PDF or Voice */}
              {node.excerpt && (
                <div className="mt-2 pt-1.5 border-t border-stone-900/10 text-[10.5px] italic opacity-90 line-clamp-2">
                  “
                  {focusHighlight?.nodeId === node.id
                    ? renderCanvasHighlighted(node.excerpt, focusHighlight.snippet)
                    : node.excerpt}
                  ”
                </div>
              )}

              {/* Right-Edge Manual Connection Port */}
              <button
                type="button"
                aria-label="拖拽连线至其他节点"
                title="按住拖拽连接其他节点"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  const sx = node.x + NODE_WIDTH;
                  const sy = node.y + NODE_HEIGHT_EST / 2;
                  linkingRef.current = { sourceId: node.id, sx, sy };
                  setLinkingPreview({
                    sourceId: node.id,
                    sx,
                    sy,
                    tx: sx + 12,
                    ty: sy,
                  });
                }}
                className="opacity-0 group-hover:opacity-100 focus:opacity-100 absolute -right-2.5 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full bg-stone-900 text-white shadow-md flex items-center justify-center hover:scale-110 transition-all cursor-crosshair"
              >
                <Link2 className="w-2.5 h-2.5" />
              </button>
            </div>
          );
        })}
      </div>

      {/* Selected Edge Insight & One-Click Confirm Popover */}
      <AnimatePresence>
        {selectedEdge && (
          <motion.div
            data-canvas-ui="true"
            initial={{ opacity: 0, y: 10, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.97 }}
            transition={{ duration: 0.18 }}
            className="absolute bottom-22 right-6 z-40 w-[360px] max-w-[calc(100vw-48px)] liquid-glass-surface rounded-[24px] p-4 shadow-2xl space-y-3"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-[11px] font-medium">
                  {selectedEdge.status === 'suggested' ? (
                    <>
                      <Sparkles className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                      <span className="text-amber-800">AI 发现跨界虚线建议</span>
                    </>
                  ) : (
                    <>
                      <Link2 className="w-3.5 h-3.5 text-stone-700 shrink-0" />
                      <span className="text-stone-600">已确认认知连线</span>
                    </>
                  )}
                </div>
                <div className="mt-1 text-xs font-semibold text-stone-900 leading-snug">
                  {nodeMap.get(selectedEdge.sourceId)?.title} ↔{' '}
                  {nodeMap.get(selectedEdge.targetId)?.title}
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedEdgeId(null)}
                className="p-1 rounded-lg text-stone-400 hover:text-stone-800 shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            {selectedEdge.status === 'confirmed' ? (
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={editingEdgeLabel}
                  onChange={(e) => setEditingEdgeLabel(e.target.value)}
                  onBlur={() => {
                    if (editingEdgeLabel.trim()) {
                      onRenameEdge(selectedEdge.id, editingEdgeLabel.trim());
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && editingEdgeLabel.trim()) {
                      onRenameEdge(selectedEdge.id, editingEdgeLabel.trim());
                    }
                  }}
                  className="flex-1 rounded-xl bg-white/80 border border-stone-900/12 px-2.5 py-1.5 text-xs font-medium text-stone-900 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (editingEdgeLabel.trim()) {
                      onRenameEdge(selectedEdge.id, editingEdgeLabel.trim());
                      showToast('连线关系标签已更新');
                    }
                  }}
                  className="px-2.5 py-1.5 rounded-xl bg-stone-900/8 hover:bg-stone-900/14 text-[11px] font-medium text-stone-800"
                >
                  更新
                </button>
              </div>
            ) : null}

            <p className="text-xs text-stone-700 leading-relaxed">
              {selectedEdge.rationale}
            </p>

            {selectedEdge.followUpQuestion && (
              <div className="rounded-xl bg-white/75 border border-stone-900/8 p-2.5 text-[11.5px] text-stone-800 leading-relaxed">
                <span className="font-semibold text-stone-900">延伸追问：</span>
                {selectedEdge.followUpQuestion}
              </div>
            )}

            <div className="flex items-center justify-between gap-2 pt-1">
              {selectedEdge.status === 'suggested' ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      onDismissEdge(selectedEdge.id);
                      setSelectedEdgeId(null);
                      showToast('已忽略该连线建议');
                    }}
                    className="px-3 py-1.5 rounded-xl text-[11px] font-medium text-stone-600 hover:bg-stone-900/8 whitespace-nowrap"
                  >
                    暂不连接
                  </button>

                  <div className="flex items-center gap-1.5">
                    {selectedEdge.followUpQuestion && (
                      <button
                        type="button"
                        onClick={() => {
                          const targetNode = nodeMap.get(selectedEdge.targetId);
                          onLaunchWanderingFromBridge(
                            selectedEdge.label,
                            selectedEdge.followUpQuestion!,
                            targetNode?.domain || '元认知反思'
                          );
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white/90 border border-stone-900/12 hover:bg-white text-[11px] font-medium text-stone-800 whitespace-nowrap"
                      >
                        <Compass className="w-3 h-3" />
                        去漫游
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        onConfirmEdge(selectedEdge.id);
                        showToast(`已确认跨界连线：「${selectedEdge.label}」`);
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-[11px] font-medium whitespace-nowrap"
                    >
                      <Check className="w-3 h-3 text-emerald-400" />
                      确认连线
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      onDeleteEdge(selectedEdge.id);
                      setSelectedEdgeId(null);
                      showToast('已删除连线');
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-medium text-red-700 hover:bg-red-50 whitespace-nowrap"
                  >
                    <Trash2 className="w-3 h-3" />
                    移除连线
                  </button>

                  {selectedEdge.followUpQuestion && (
                    <button
                      type="button"
                      onClick={() => {
                        const targetNode = nodeMap.get(selectedEdge.targetId);
                        onLaunchWanderingFromBridge(
                          selectedEdge.label,
                          selectedEdge.followUpQuestion!,
                          targetNode?.domain || '元认知反思'
                        );
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-stone-900 hover:bg-stone-800 text-white text-[11px] font-medium whitespace-nowrap"
                    >
                      <Compass className="w-3 h-3 text-amber-300" />
                      带入 Wandering 漫游
                    </button>
                  )}
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom Center: Lightweight Timeline Evolution Scrubber */}
      <div
        data-canvas-ui="true"
        className={`absolute bottom-5 z-30 max-w-[calc(100vw-32px)] -translate-x-1/2 transition-all ${
          rightDrawerOpen
            ? 'left-1/2 md:left-[calc(50%-220px)]'
            : 'left-1/2'
        }`}
      >
        <div className="liquid-glass-surface rounded-full px-2.5 py-1.5 shadow-xl flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              if (!isPlayingTimeline && timelineStage === 'all') {
                setTimelineStage(0);
              }
              setIsPlayingTimeline((v) => !v);
            }}
            className="w-7 h-7 rounded-full bg-stone-900 text-white hover:bg-stone-800 flex items-center justify-center shrink-0 transition-colors"
            title={isPlayingTimeline ? '暂停时间演化回放' : '回放认知随时间生长过程'}
          >
            {isPlayingTimeline ? (
              <Pause className="w-3 h-3" />
            ) : (
              <Play className="w-3 h-3 ml-0.5" />
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setIsPlayingTimeline(false);
              setTimelineStage('all');
            }}
            className={`relative px-2.5 py-1 rounded-full text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
              timelineStage === 'all'
                ? 'text-stone-950'
                : 'text-stone-600 hover:text-stone-900'
            }`}
          >
            {timelineStage === 'all' && (
              <motion.span
                layoutId="canvas-timeline-active"
                transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                className="absolute inset-0 rounded-full bg-white shadow-sm"
              />
            )}
            <span className="relative z-10">全部历程</span>
          </button>

          <span aria-hidden="true" className="h-3.5 w-px bg-stone-900/12 mx-0.5 shrink-0" />

          {TIMELINE_STAGES.map((st) => {
            const active = timelineStage === st.stage;
            return (
              <button
                key={st.stage}
                type="button"
                onClick={() => {
                  setIsPlayingTimeline(false);
                  setTimelineStage(st.stage);
                }}
                title={st.caption}
                className={`relative px-2.5 py-1 rounded-full text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'text-stone-950'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="canvas-timeline-active"
                    transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                    className="absolute inset-0 rounded-full bg-white shadow-sm"
                  />
                )}
                <span className="relative z-10">{st.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Bottom-Right Zoom & Fit-View Controls */}
      <div
        data-canvas-ui="true"
        className={`hidden sm:flex absolute bottom-5 z-30 liquid-glass-surface rounded-full px-2 py-1 shadow-lg items-center gap-0.5 text-[11px] font-mono-tabular text-stone-700 transition-all ${
          rightDrawerOpen ? 'right-6 md:right-[464px]' : 'right-6'
        }`}
      >
        <button
          type="button"
          onClick={() =>
            setViewport((v) => ({
              ...v,
              zoom: Math.max(0.45, Number((v.zoom - 0.12).toFixed(2))),
            }))
          }
          className="p-1.5 rounded-full hover:bg-stone-900/8"
          title="缩小画布"
        >
          <Minus className="w-3 h-3" />
        </button>
        <span className="px-1.5 min-w-[42px] text-center">
          {Math.round(viewport.zoom * 100)}%
        </span>
        <button
          type="button"
          onClick={() =>
            setViewport((v) => ({
              ...v,
              zoom: Math.min(1.65, Number((v.zoom + 0.12).toFixed(2))),
            }))
          }
          className="p-1.5 rounded-full hover:bg-stone-900/8"
          title="放大画布"
        >
          <Plus className="w-3 h-3" />
        </button>
        <span aria-hidden="true" className="h-3 w-px bg-stone-900/12 mx-0.5" />
        <button
          type="button"
          onClick={fitAllNodes}
          className="p-1.5 rounded-full hover:bg-stone-900/8 text-stone-700"
          title="居中适配全览"
        >
          <Maximize2 className="w-3 h-3" />
        </button>
      </div>

      {/* Confirmation Toast */}
      <AnimatePresence>
        {noticeToast && (
          <motion.div
            data-canvas-ui="true"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            className="absolute bottom-20 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-stone-900 text-white text-xs font-medium shadow-xl flex items-center gap-2 whitespace-nowrap"
          >
            <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
            <span>{noticeToast}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
