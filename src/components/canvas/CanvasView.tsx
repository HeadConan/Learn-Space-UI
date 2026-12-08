import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  HelpCircle,
  Maximize2,
  Minus,
  Plus,
  RotateCcw,
} from 'lucide-react';
import {
  ATLAS_MONTH_COLUMNS,
  CANVAS_COGNITIVE_SHIFTS,
  CANVAS_EVIDENCE_SLICES,
  CANVAS_OPEN_QUESTIONS,
  CANVAS_RETURN_DIFF,
  CANVAS_THEME_TRACKS,
  DOMAIN_META,
  DOMAIN_TO_TRACK,
  SCROLL_RIVERS,
  SCROLL_WORLD,
  resolveNodeScrollPosition,
  type CanvasEdge,
  type CanvasNode,
  type CanvasOpenQuestion,
  type CanvasThemeTrackId,
  type CanvasZoomLevel,
} from '../../data/canvasGraph';
import type { AgentTone } from '../onboarding/LeftRail';
import {
  CuratorialDrawer,
  type CuratorialDrawerTab,
} from './CuratorialDrawer';

interface CanvasViewProps {
  nodes: CanvasNode[];
  edges: CanvasEdge[];
  agentTone: AgentTone;
  onJumpToWandering: (node: CanvasNode) => void;
  onOpenNoteFromCanvas?: (node: CanvasNode) => void;
  selectedNodeId?: string | null;
  onSelectNode?: (nodeId: string | null) => void;
  rightDrawerOpen?: boolean;
  focusHighlight?: { nodeId: string; snippet?: string; nonce: number } | null;
}

interface CameraState {
  x: number;
  y: number;
  zoom: number;
}

const MIN_ZOOM = 0.44;
const MAX_ZOOM = 1.85;

function clamp(val: number, min: number, max: number) {
  return Math.max(min, Math.min(max, val));
}

function renderHighlightedTitle(text: string, snippet?: string) {
  if (!snippet || !snippet.trim()) return text;
  const clean = snippet.trim();
  const idx = text.toLowerCase().indexOf(clean.slice(0, 12).toLowerCase());
  if (idx === -1) {
    return (
      <mark className="bg-[#D97757]/20 text-[#141413] rounded px-0.5 not-italic">
        {text}
      </mark>
    );
  }
  const matchLen = Math.min(text.length - idx, clean.length);
  return (
    <>
      {text.slice(0, idx)}
      <mark className="bg-[#D97757]/25 text-[#141413] rounded px-0.5 not-italic">
        {text.slice(idx, idx + matchLen)}
      </mark>
      {text.slice(idx + matchLen)}
    </>
  );
}

export const CanvasView: React.FC<CanvasViewProps> = ({
  nodes,
  edges,
  onJumpToWandering,
  onOpenNoteFromCanvas,
  selectedNodeId = null,
  onSelectNode,
  rightDrawerOpen = false,
  focusHighlight = null,
}) => {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const hasInitializedCameraRef = useRef(false);

  const [viewportSize, setViewportSize] = useState({ width: 1200, height: 760 });
  const [camera, setCamera] = useState<CameraState>({
    x: -560,
    y: -20,
    zoom: 0.88,
  });
  const cameraRef = useRef<CameraState>(camera);
  useEffect(() => {
    cameraRef.current = camera;
  }, [camera]);

  const [isDragging, setIsDragging] = useState(false);
  const dragOriginRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    camX: number;
    camY: number;
  } | null>(null);

  const [themeFilter, setThemeFilter] = useState<'all' | CanvasThemeTrackId>('all');
  const [onlyOpenQuestions, setOnlyOpenQuestions] = useState(false);
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [hoveredEdgeId, setHoveredEdgeId] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState<CuratorialDrawerTab>('evidence');
  const [returnHintDismissed, setReturnHintDismissed] = useState(false);

  // Measure viewport dimensions cleanly
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const update = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setViewportSize({ width: rect.width, height: rect.height });
      }
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const clampCamera = useCallback(
    (next: CameraState): CameraState => {
      const zoom = clamp(next.zoom, MIN_ZOOM, MAX_ZOOM);
      const { width, height } = viewportSize;
      const worldW = SCROLL_WORLD.width * zoom;
      const worldH = SCROLL_WORLD.height * zoom;
      const minX = Math.min(180, width - worldW - 140);
      const maxX = Math.max(180, width * 0.35);
      const minY = Math.min(110, height - worldH - 120);
      const maxY = Math.max(110, height * 0.25);
      return {
        x: clamp(next.x, minX, maxX),
        y: clamp(next.y, minY, maxY),
        zoom,
      };
    },
    [viewportSize]
  );

  // Initial landing camera: center gracefully on SEP–DEC at L1 (~0.88x)
  useEffect(() => {
    if (hasInitializedCameraRef.current || viewportSize.width < 200) return;
    hasInitializedCameraRef.current = true;
    const initialZoom = clamp(viewportSize.width / 1460, 0.78, 0.94);
    const focusWx = 1660;
    const focusWy = 500;
    setCamera(
      clampCamera({
        x: viewportSize.width * 0.5 - focusWx * initialZoom,
        y: viewportSize.height * 0.5 - focusWy * initialZoom,
        zoom: initialZoom,
      })
    );
  }, [viewportSize, clampCamera]);

  const flyToWorldPoint = useCallback(
    (wx: number, wy: number, targetZoom?: number, offsetRightForDrawer = false) => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
      }
      const start = cameraRef.current;
      const zoom = clamp(targetZoom ?? start.zoom, MIN_ZOOM, MAX_ZOOM);
      const drawerShift = offsetRightForDrawer ? 190 : 0;
      const target = clampCamera({
        x: (viewportSize.width - drawerShift) * 0.5 - wx * zoom,
        y: viewportSize.height * 0.5 - wy * zoom,
        zoom,
      });

      const reduceMotion =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reduceMotion) {
        setCamera(target);
        return;
      }

      const startTime = performance.now();
      const duration = 380;
      const step = (now: number) => {
        const t = Math.min(1, (now - startTime) / duration);
        const eased = 1 - Math.pow(1 - t, 3);
        setCamera({
          x: start.x + (target.x - start.x) * eased,
          y: start.y + (target.y - start.y) * eased,
          zoom: start.zoom + (target.zoom - start.zoom) * eased,
        });
        if (t < 1) {
          rafRef.current = requestAnimationFrame(step);
        } else {
          rafRef.current = null;
        }
      };
      rafRef.current = requestAnimationFrame(step);
    },
    [viewportSize, clampCamera]
  );

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  // Build world-coordinate lookup for every node
  const nodeCoords = useMemo(() => {
    const map = new Map<string, { wx: number; wy: number; dateTag: string }>();
    nodes.forEach((node) => {
      map.set(node.id, resolveNodeScrollPosition(node, nodes));
    });
    return map;
  }, [nodes]);

  const nodeMap = useMemo(() => {
    const map = new Map<string, CanvasNode>();
    nodes.forEach((n) => map.set(n.id, n));
    return map;
  }, [nodes]);

  const getTrackOfNode = (node: CanvasNode): CanvasThemeTrackId =>
    node.themeTrackId || DOMAIN_TO_TRACK[node.domain];

  const questionByNodeId = useMemo(() => {
    const map = new Map<string, CanvasOpenQuestion>();
    CANVAS_OPEN_QUESTIONS.forEach((q) => {
      if (q.nodeId && !map.has(q.nodeId)) map.set(q.nodeId, q);
    });
    return map;
  }, []);

  const shiftByNodeId = useMemo(() => {
    const map = new Map<string, (typeof CANVAS_COGNITIVE_SHIFTS)[number]>();
    CANVAS_COGNITIVE_SHIFTS.forEach((s) => map.set(s.nodeId, s));
    return map;
  }, []);

  const filteredNodes = useMemo(() => {
    return nodes.filter((node) => {
      if (themeFilter !== 'all' && getTrackOfNode(node) !== themeFilter) {
        return false;
      }
      if (onlyOpenQuestions && !questionByNodeId.has(node.id)) {
        return false;
      }
      return true;
    });
  }, [nodes, themeFilter, onlyOpenQuestions, questionByNodeId]);

  const filteredNodeIds = useMemo(
    () => new Set(filteredNodes.map((n) => n.id)),
    [filteredNodes]
  );

  const l0CoreIds = useMemo(() => {
    const core = filteredNodes.filter((n) => n.isCoreL0 !== false);
    const pool = core.length > 0 ? core : filteredNodes;
    return new Set(pool.slice(0, 7).map((n) => n.id));
  }, [filteredNodes]);

  const visibleTracks = useMemo(() => {
    return CANVAS_THEME_TRACKS.filter(
      (tr) => themeFilter === 'all' || tr.id === themeFilter
    );
  }, [themeFilter]);

  const meaningfulEdges = useMemo(
    () =>
      edges.filter(
        (e) =>
          e.status === 'confirmed' &&
          filteredNodeIds.has(e.sourceId) &&
          filteredNodeIds.has(e.targetId)
      ),
    [edges, filteredNodeIds]
  );

  const filteredQuestions = useMemo(() => {
    return CANVAS_OPEN_QUESTIONS.filter(
      (q) => themeFilter === 'all' || q.themeTrackId === themeFilter
    );
  }, [themeFilter]);

  // Semantic LOD driven strictly by continuous camera zoom
  const effectiveLod: CanvasZoomLevel = useMemo(() => {
    if (camera.zoom < 0.7) return 'L0';
    if (camera.zoom < 1.22) return 'L1';
    return 'L2';
  }, [camera.zoom]);

  // Active month in center of viewport for bottom HUD highlight
  const activeMonthCode = useMemo(() => {
    const centerWorldX =
      (viewportSize.width * 0.5 - camera.x) / Math.max(0.1, camera.zoom);
    let closest: (typeof ATLAS_MONTH_COLUMNS)[number] = ATLAS_MONTH_COLUMNS[3];
    let bestDist = Infinity;
    ATLAS_MONTH_COLUMNS.forEach((m) => {
      const d = Math.abs(m.x - centerWorldX);
      if (d < bestDist) {
        bestDist = d;
        closest = m;
      }
    });
    return closest.code;
  }, [camera, viewportSize.width]);

  const activeNode = useMemo(() => {
    if (selectedNodeId && nodeMap.has(selectedNodeId)) {
      return nodeMap.get(selectedNodeId)!;
    }
    return (
      filteredNodes.find((n) => n.id === 'cn-cafe-subjunctive') ||
      filteredNodes[0] ||
      nodes[0] ||
      null
    );
  }, [selectedNodeId, nodeMap, filteredNodes, nodes]);

  const activeEvidenceSlices = useMemo(() => {
    if (!activeNode) return [];
    const base = CANVAS_EVIDENCE_SLICES.filter((ev) => ev.nodeId === activeNode.id);
    if (base.length > 0) return base;
    return [
      {
        id: `ev-dyn-${activeNode.id}`,
        nodeId: activeNode.id,
        dateLabel: activeNode.timeLabel,
        threadLabel:
          activeNode.origin === 'note-vault' ? 'Notes 双链同步' : 'Wandering 沉淀',
        kindLabel: '解释' as const,
        quote: activeNode.excerpt || activeNode.summary,
        questionAtTime: '这段思考如何衔接到当前学习主题的下一阶段？',
      },
    ];
  }, [activeNode]);

  const activeNodeShift = useMemo(() => {
    if (!activeNode) return null;
    return shiftByNodeId.get(activeNode.id) || null;
  }, [activeNode, shiftByNodeId]);

  const activeNodeEdges = useMemo(() => {
    if (!activeNode) return [];
    return edges.filter(
      (e) =>
        e.status === 'confirmed' &&
        (e.sourceId === activeNode.id || e.targetId === activeNode.id)
    );
  }, [edges, activeNode]);

  // External focus jumps (from Grid Reflect, Notes, Command Palette, Global Agent)
  const lastHandledExternalIdRef = useRef<string | null>(null);
  useEffect(() => {
    if (focusHighlight?.nodeId) {
      const coord = nodeCoords.get(focusHighlight.nodeId);
      if (coord) {
        onSelectNode?.(focusHighlight.nodeId);
        setDrawerTab('evidence');
        setDrawerOpen(true);
        flyToWorldPoint(coord.wx, coord.wy, 1.28, true);
        return;
      }
    }
    if (
      selectedNodeId &&
      selectedNodeId !== lastHandledExternalIdRef.current &&
      nodeCoords.has(selectedNodeId)
    ) {
      lastHandledExternalIdRef.current = selectedNodeId;
      const coord = nodeCoords.get(selectedNodeId)!;
      setDrawerTab('evidence');
      setDrawerOpen(true);
      flyToWorldPoint(coord.wx, coord.wy, Math.max(cameraRef.current.zoom, 1.05), true);
    }
  }, [focusHighlight, selectedNodeId, nodeCoords, onSelectNode, flyToWorldPoint]);

  // Native non-passive Wheel handler for Figma-grade Pan + Cursor-Anchored Zoom
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      const rect = el.getBoundingClientRect();
      const prev = cameraRef.current;

      if (e.ctrlKey || e.metaKey) {
        const cursorX = e.clientX - rect.left;
        const cursorY = e.clientY - rect.top;
        const factor = Math.exp(-e.deltaY * 0.005);
        const nextZoom = clamp(prev.zoom * factor, MIN_ZOOM, MAX_ZOOM);
        const wx = (cursorX - prev.x) / prev.zoom;
        const wy = (cursorY - prev.y) / prev.zoom;
        setCamera(
          clampCamera({
            x: cursorX - wx * nextZoom,
            y: cursorY - wy * nextZoom,
            zoom: nextZoom,
          })
        );
      } else {
        const dx = e.shiftKey && Math.abs(e.deltaX) < 1 ? e.deltaY : e.deltaX;
        const dy = e.shiftKey && Math.abs(e.deltaX) < 1 ? 0 : e.deltaY;
        setCamera(
          clampCamera({
            x: prev.x - dx,
            y: prev.y - dy,
            zoom: prev.zoom,
          })
        );
      }
    };

    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleWheel);
  }, [clampCamera]);

  // Drag-to-pan handlers
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    const target = e.target as HTMLElement;
    if (target.closest('[data-canvas-interactive="true"]')) return;

    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    dragOriginRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      camX: cameraRef.current.x,
      camY: cameraRef.current.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragOriginRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    setCamera(
      clampCamera({
        x: drag.camX + dx,
        y: drag.camY + dy,
        zoom: cameraRef.current.zoom,
      })
    );
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragOriginRef.current?.pointerId === e.pointerId) {
      dragOriginRef.current = null;
      setIsDragging(false);
    }
  };

  const handleZoomToLod = (lod: CanvasZoomLevel) => {
    const targetZoom = lod === 'L0' ? 0.52 : lod === 'L1' ? 0.9 : 1.38;
    if (lod === 'L0') {
      flyToWorldPoint(1380, 520, targetZoom, false);
      return;
    }
    const focusCoord = activeNode ? nodeCoords.get(activeNode.id) : null;
    if (focusCoord && lod === 'L2') {
      flyToWorldPoint(focusCoord.wx, focusCoord.wy, targetZoom, drawerOpen);
    } else {
      const centerWx =
        (viewportSize.width * 0.5 - cameraRef.current.x) / cameraRef.current.zoom;
      const centerWy =
        (viewportSize.height * 0.5 - cameraRef.current.y) / cameraRef.current.zoom;
      flyToWorldPoint(centerWx, centerWy, targetZoom, drawerOpen);
    }
  };

  const handleFitAll = () => {
    const fitZoom = clamp(
      Math.min(
        (viewportSize.width - 120) / 2350,
        (viewportSize.height - 180) / 860
      ),
      MIN_ZOOM,
      0.72
    );
    flyToWorldPoint(1380, 520, fitZoom, false);
  };

  const handleZoomStep = (delta: number) => {
    const nextZoom = clamp(cameraRef.current.zoom + delta, MIN_ZOOM, MAX_ZOOM);
    const centerWx =
      (viewportSize.width * 0.5 - cameraRef.current.x) / cameraRef.current.zoom;
    const centerWy =
      (viewportSize.height * 0.5 - cameraRef.current.y) / cameraRef.current.zoom;
    flyToWorldPoint(centerWx, centerWy, nextZoom, drawerOpen);
  };

  const handleInspectNode = (nodeId: string, zoomIn = false) => {
    lastHandledExternalIdRef.current = nodeId;
    onSelectNode?.(nodeId);
    setDrawerTab('evidence');
    setDrawerOpen(true);
    const coord = nodeCoords.get(nodeId);
    if (coord) {
      flyToWorldPoint(
        coord.wx,
        coord.wy,
        zoomIn ? Math.max(1.36, cameraRef.current.zoom) : Math.max(0.92, cameraRef.current.zoom),
        true
      );
    }
  };

  const handleResumeQuestionWandering = (oq: CanvasOpenQuestion) => {
    const linked = oq.nodeId ? nodeMap.get(oq.nodeId) : undefined;
    if (linked) {
      onJumpToWandering(linked);
      return;
    }
    onJumpToWandering({
      id: 'cn-oq-resume',
      title: oq.sourceThreadLabel,
      summary: oq.question,
      domain: '语言与文学',
      origin: 'seed',
      timelineStage: 2,
      timeLabel: oq.dateLabel,
      x: 0,
      y: 0,
      targetWanderingId: oq.targetWanderingId || 'item-course-cafe',
    });
  };

  const hoveredEdge = useMemo(
    () => (hoveredEdgeId ? edges.find((e) => e.id === hoveredEdgeId) || null : null),
    [hoveredEdgeId, edges]
  );

  // Stage bracket ranges along X time axis
  const stageSpans = useMemo(() => {
    const spans: {
      id: string;
      trackAccent: string;
      orderLabel: string;
      title: string;
      coreQuestion: string;
      x1: number;
      x2: number;
      y: number;
    }[] = [];

    visibleTracks.forEach((track) => {
      track.stages.forEach((st) => {
        const coords = st.nodeIds
          .filter((id) => filteredNodeIds.has(id))
          .map((id) => nodeCoords.get(id))
          .filter((c): c is { wx: number; wy: number; dateTag: string } => Boolean(c));
        if (coords.length === 0) return;
        const minX = Math.min(...coords.map((c) => c.wx));
        const maxX = Math.max(...coords.map((c) => c.wx));
        const minY = Math.min(...coords.map((c) => c.wy));
        spans.push({
          id: st.id,
          trackAccent: track.accentHex,
          orderLabel: st.orderLabel,
          title: st.title,
          coreQuestion: st.coreQuestion,
          x1: minX - 48,
          x2: Math.max(minX + 195, maxX + 165),
          y: minY - 78,
        });
      });
    });

    return spans;
  }, [visibleTracks, filteredNodeIds, nodeCoords]);

  const highlightedEdgeIds = useMemo(() => {
    const focusId = hoveredNodeId || (drawerOpen ? activeNode?.id : null);
    const set = new Set<string>();
    if (hoveredEdgeId) set.add(hoveredEdgeId);
    if (focusId) {
      meaningfulEdges.forEach((e) => {
        if (e.sourceId === focusId || e.targetId === focusId) {
          set.add(e.id);
        }
      });
    }
    return set;
  }, [hoveredNodeId, hoveredEdgeId, drawerOpen, activeNode, meaningfulEdges]);

  return (
    <div
      className={`relative h-full w-full bg-[#F6F4EE] text-[#141413] flex flex-col overflow-hidden transition-all duration-200 ${
        rightDrawerOpen ? 'pr-0 md:pr-[440px]' : ''
      }`}
    >
      {/* Top Minimalist Editorial Header Bar */}
      <header className="relative z-20 px-6 h-12 border-b border-stone-900/8 bg-[#FAF8F4]/92 backdrop-blur-md flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <h1 className="font-display text-[15px] font-semibold tracking-tight text-[#141413] whitespace-nowrap shrink-0">
            认知演化长卷
          </h1>

          <span aria-hidden="true" className="h-3.5 w-px bg-stone-900/12 shrink-0" />

          <select
            aria-label="按学习主题筛选"
            value={themeFilter}
            onChange={(e) => {
              const next = e.target.value as 'all' | CanvasThemeTrackId;
              setThemeFilter(next);
              if (next !== 'all') {
                const river = SCROLL_RIVERS[next];
                flyToWorldPoint(1550, river.baseY, Math.max(0.86, cameraRef.current.zoom), drawerOpen);
              }
            }}
            className="bg-transparent text-xs font-medium text-stone-700 hover:text-[#141413] focus:outline-none cursor-pointer pr-1 whitespace-nowrap shrink-0"
          >
            <option value="all">全部主题 ({CANVAS_THEME_TRACKS.length})</option>
            {CANVAS_THEME_TRACKS.map((tr) => (
              <option key={tr.id} value={tr.id}>
                {tr.title}
              </option>
            ))}
          </select>

          <span aria-hidden="true" className="hidden sm:inline h-3.5 w-px bg-stone-900/12 shrink-0" />

          <button
            type="button"
            onClick={() => setOnlyOpenQuestions((v) => !v)}
            className={`text-xs transition-colors whitespace-nowrap shrink-0 ${
              onlyOpenQuestions
                ? 'font-semibold text-[#B85435]'
                : 'text-stone-500 hover:text-[#141413]'
            }`}
          >
            {onlyOpenQuestions ? '✓ 仅看含追问节点' : '只看含追问节点'}
          </button>
        </div>

        <div className="flex items-center gap-4 shrink-0">
          {/* Quiet 7-day Return Whisper (Replaces full-width banner) */}
          {!returnHintDismissed && (
            <div className="hidden lg:flex items-center gap-2 text-xs text-stone-500">
              <button
                type="button"
                onClick={() => handleInspectNode(CANVAS_RETURN_DIFF.focusNodeId, true)}
                className="hover:text-[#141413] transition-colors whitespace-nowrap"
              >
                7 天前离开 · <span className="text-[#B85435] font-medium">1 处新变化 →</span>
              </button>
              <button
                type="button"
                onClick={() => setReturnHintDismissed(true)}
                className="text-stone-400 hover:text-stone-700 px-1"
                aria-label="隐藏回访提示"
              >
                ×
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              setDrawerTab('questions');
              setDrawerOpen((prev) => (drawerTab === 'questions' ? !prev : true));
            }}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              drawerOpen && drawerTab === 'questions'
                ? 'bg-[#D97757]/12 text-[#B85435]'
                : 'text-stone-700 hover:text-[#141413] hover:bg-stone-900/5'
            }`}
          >
            <HelpCircle className="w-3.5 h-3.5 text-[#D97757]" />
            <span>开放问题</span>
            <span className="font-mono-tabular text-[11px] text-stone-500">
              {filteredQuestions.length}
            </span>
          </button>
        </div>
      </header>

      {/* 1:1 Synced Sticky Chronological Coordinate Ruler */}
      <div
        aria-label="时间刻度标尺"
        className="relative z-10 h-8 border-b border-stone-900/8 bg-[#F6F4EE]/90 backdrop-blur-sm overflow-hidden select-none shrink-0"
      >
        {ATLAS_MONTH_COLUMNS.map((col) => {
          const sx = col.x * camera.zoom + camera.x;
          if (sx < -120 || sx > viewportSize.width + 120) return null;
          const isCurrent = activeMonthCode === col.code;
          return (
            <button
              key={col.code}
              type="button"
              onClick={() => flyToWorldPoint(col.x, 490, cameraRef.current.zoom, drawerOpen)}
              style={{ transform: `translate3d(${sx}px, 0, 0)` }}
              className="absolute top-0 bottom-0 -translate-x-1/2 px-2 flex flex-col items-center justify-end pb-1 group cursor-pointer"
              title={`定位到 ${col.full}`}
            >
              <span
                className={`font-mono-tabular text-[10.5px] tracking-wider transition-colors whitespace-nowrap ${
                  isCurrent
                    ? 'text-[#141413] font-semibold'
                    : 'text-stone-400 group-hover:text-stone-800'
                }`}
              >
                {col.full}
              </span>
              <span
                aria-hidden="true"
                className={`mt-0.5 w-px h-1.5 ${
                  isCurrent ? 'bg-[#D97757]' : 'bg-stone-900/20'
                }`}
              />
            </button>
          );
        })}
      </div>

      {/* Main Full-Bleed Pan & Zoom Spatial Viewport */}
      <div
        ref={viewportRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className={`relative flex-1 min-h-0 overflow-hidden select-none ${
          isDragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
        style={{
          backgroundImage:
            'radial-gradient(rgba(20, 20, 19, 0.085) 1px, transparent 1px)',
          backgroundSize: `${Math.max(18, 28 * camera.zoom)}px ${Math.max(
            18,
            28 * camera.zoom
          )}px`,
          backgroundPosition: `${camera.x}px ${camera.y}px`,
        }}
      >
        {/* Sticky Left Theme Stream Indicators (appear seamlessly only once left horizon scrolls out) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-4 top-0 bottom-0 z-10 overflow-hidden"
        >
          {visibleTracks.map((track) => {
            const river = SCROLL_RIVERS[track.id];
            const horizonRightScreenX = (river.labelX + 150) * camera.zoom + camera.x;
            const sy = river.baseY * camera.zoom + camera.y;
            if (horizonRightScreenX > 36 || sy < 24 || sy > viewportSize.height - 64) {
              return null;
            }
            return (
              <div
                key={track.id}
                style={{ transform: `translate3d(0, ${sy - 14}px, 0)` }}
                className="flex items-center gap-2 transition-opacity duration-200"
              >
                <span
                  className="w-1.5 h-1.5 rounded-full shrink-0"
                  style={{ backgroundColor: track.accentHex }}
                />
                <span className="font-display text-xs font-medium text-[#141413]/75 bg-[#F6F4EE]/85 backdrop-blur-sm px-1.5 py-0.5 rounded">
                  {track.title}
                </span>
              </div>
            );
          })}
        </div>

        {/* Subtle Edge Hover Rationale Whisper (Only when hovering an understanding arc) */}
        {hoveredEdge && (
          <div className="pointer-events-none absolute top-4 left-1/2 -translate-x-1/2 z-20 max-w-lg px-4 py-2 rounded-full bg-[#FAF8F4]/95 border border-stone-900/10 shadow-sm text-xs text-[#141413] flex items-center gap-2">
            <span className="font-semibold text-[#B85435] whitespace-nowrap">
              “{hoveredEdge.label}”
            </span>
            <span aria-hidden="true" className="text-stone-300">
              ·
            </span>
            <span className="text-stone-600 truncate">{hoveredEdge.rationale}</span>
          </div>
        )}

        {/* World Transform Layer */}
        <div
          style={{
            width: SCROLL_WORLD.width,
            height: SCROLL_WORLD.height,
            transform: `translate3d(${camera.x}px, ${camera.y}px, 0) scale(${camera.zoom})`,
            transformOrigin: '0 0',
          }}
          className="absolute top-0 left-0 will-change-transform"
        >
          {/* Cartographic SVG Layer: Month Meridians + Theme Rivers + Cross-Domain Arcs */}
          <svg
            width={SCROLL_WORLD.width}
            height={SCROLL_WORLD.height}
            viewBox={`0 0 ${SCROLL_WORLD.width} ${SCROLL_WORLD.height}`}
            className="absolute inset-0 overflow-visible"
          >
            {/* Vertical Chronological Hairlines */}
            {ATLAS_MONTH_COLUMNS.map((col) => (
              <line
                key={col.code}
                x1={col.x}
                y1={24}
                x2={col.x}
                y2={SCROLL_WORLD.height - 40}
                stroke="rgba(20, 20, 19, 0.06)"
                strokeWidth={1}
                strokeDasharray="3 5"
              />
            ))}

            {/* Theme Trajectory Rivers (Replaces redundant bottom Interest Evolution card) */}
            {visibleTracks.map((track) => {
              const river = SCROLL_RIVERS[track.id];
              return (
                <g key={track.id}>
                  {/* Atmospheric Ribbon Wash */}
                  <path
                    d={river.centerPath}
                    fill="none"
                    stroke={track.accentHex}
                    strokeWidth={river.ribbonWidth}
                    strokeOpacity={0.075}
                    strokeLinecap="round"
                  />
                  {/* Precision River Spine */}
                  <path
                    d={river.centerPath}
                    fill="none"
                    stroke={track.accentHex}
                    strokeWidth={1.6}
                    strokeOpacity={0.5}
                    strokeLinecap="round"
                  />
                </g>
              );
            })}

            {/* Confluence Marker in October ("结构直觉") */}
            {(themeFilter === 'all' ||
              themeFilter === 'math-visual' ||
              themeFilter === 'spanish-b1') && (
              <g className="pointer-events-none">
                <line
                  x1={1482}
                  y1={350}
                  x2={1482}
                  y2={534}
                  stroke="#D97757"
                  strokeWidth={1.2}
                  strokeDasharray="2 3"
                  strokeOpacity={0.65}
                />
                <circle
                  cx={1482}
                  cy={442}
                  r={4.5}
                  fill="#F6F4EE"
                  stroke="#D97757"
                  strokeWidth={1.6}
                />
                <text
                  x={1468}
                  y={446}
                  textAnchor="end"
                  fontSize={11}
                  fontFamily="var(--font-display)"
                  fontStyle="italic"
                  fill="#9A4125"
                >
                  十月交汇 · “结构直觉”
                </text>
              </g>
            )}

            {/* Meaningful Understanding Arcs */}
            {meaningfulEdges.map((edge) => {
              const p1 = nodeCoords.get(edge.sourceId);
              const p2 = nodeCoords.get(edge.targetId);
              if (!p1 || !p2) return null;

              const dx = p2.wx - p1.wx;
              const dy = p2.wy - p1.wy;
              const sameLane = Math.abs(dy) < 40;
              const ctrlX = (p1.wx + p2.wx) / 2 + (sameLane ? 0 : dx * 0.08);
              const ctrlY =
                (p1.wy + p2.wy) / 2 - (sameLane ? 78 : Math.min(85, Math.abs(dx) * 0.16));
              const d = `M ${p1.wx} ${p1.wy} Q ${ctrlX} ${ctrlY} ${p2.wx} ${p2.wy}`;

              const isCross = edge.bridgeKind === 'cross-domain';
              const anyFocus = highlightedEdgeIds.size > 0;
              const isHighlighted = highlightedEdgeIds.has(edge.id);
              const opacity = anyFocus ? (isHighlighted ? 0.95 : 0.16) : isCross ? 0.72 : 0.42;

              return (
                <g
                  key={edge.id}
                  data-canvas-interactive="true"
                  onMouseEnter={() => setHoveredEdgeId(edge.id)}
                  onMouseLeave={() => setHoveredEdgeId(null)}
                  onClick={() => handleInspectNode(edge.targetId)}
                  className="cursor-pointer"
                >
                  <path d={d} fill="none" stroke="transparent" strokeWidth={18} />
                  <path
                    d={d}
                    fill="none"
                    stroke={isCross ? '#D97757' : '#3E4C5E'}
                    strokeWidth={isHighlighted ? 2.2 : isCross ? 1.5 : 1.15}
                    strokeDasharray={isCross ? '5 4' : undefined}
                    strokeOpacity={opacity}
                  />
                  {(isCross || isHighlighted || effectiveLod === 'L2') && (
                    <text
                      x={ctrlX}
                      y={ctrlY - 6}
                      textAnchor="middle"
                      fontSize={11}
                      fontWeight={isHighlighted ? 600 : 500}
                      fill={isCross ? '#9A4125' : '#3E4C5E'}
                      opacity={anyFocus && !isHighlighted ? 0.2 : 0.92}
                      style={{
                        paintOrder: 'stroke',
                        stroke: '#F6F4EE',
                        strokeWidth: 4,
                        strokeLinejoin: 'round',
                      }}
                    >
                      “{edge.label}”
                    </text>
                  )}
                </g>
              );
            })}
          </svg>

          {/* Integrated Theme Horizon Labels & Goal Captions */}
          {visibleTracks.map((track) => {
            const river = SCROLL_RIVERS[track.id];
            return (
              <div
                key={`header-${track.id}`}
                style={{
                  left: river.labelX,
                  top: river.labelY - 22,
                }}
                className="pointer-events-none absolute w-[168px]"
              >
                <div className="font-display text-base font-semibold text-[#141413]">
                  {track.title}
                </div>
                <div
                  className={`mt-1 text-[11px] text-stone-500 leading-snug transition-opacity duration-200 ${
                    effectiveLod === 'L0' ? 'opacity-0' : 'opacity-100'
                  }`}
                >
                  {track.goalLabel}
                </div>
              </div>
            );
          })}

          {/* Integrated L1+ Stage Brackets along the Real Time Axis (Zero Kanban Cards) */}
          <div
            className={`pointer-events-none transition-opacity duration-200 ${
              effectiveLod === 'L0' ? 'opacity-0' : 'opacity-100'
            }`}
          >
            {stageSpans.map((span) => (
              <div
                key={span.id}
                style={{
                  left: span.x1,
                  top: span.y,
                  width: span.x2 - span.x1,
                }}
                className="absolute"
              >
                <div className="flex items-baseline gap-2 mb-1.5">
                  <span
                    className="font-mono-tabular text-[10.5px] font-semibold shrink-0"
                    style={{ color: span.trackAccent }}
                  >
                    {span.orderLabel}
                  </span>
                  <span className="font-display text-[13px] font-medium text-[#141413] truncate">
                    {span.title}
                  </span>
                </div>
                {/* Architectural Hairline Span Bracket */}
                <div className="relative h-2 border-t border-l border-r border-stone-900/18 rounded-t-[2px]" />
                {effectiveLod === 'L2' && (
                  <p className="mt-1 text-[11px] text-stone-500 leading-snug max-w-[260px]">
                    {span.coreQuestion}
                  </p>
                )}
              </div>
            ))}
          </div>

          {/* Spatial Editorial Nodes (Unboxed Typography + Semantic LOD Reveal) */}
          {filteredNodes.map((node) => {
            const coord = nodeCoords.get(node.id);
            if (!coord) return null;

            const track = getTrackOfNode(node);
            const riverColor =
              CANVAS_THEME_TRACKS.find((t) => t.id === track)?.accentHex ||
              DOMAIN_META[node.domain].accent;
            const isSelected = activeNode?.id === node.id && drawerOpen;
            const isHovered = hoveredNodeId === node.id;
            const isCore = l0CoreIds.has(node.id);
            const openQuestion = questionByNodeId.get(node.id);
            const shift = shiftByNodeId.get(node.id);

            // At L0, fade out minor nodes so <= 7 milestones stay ultra-clean
            const fadedAtL0 = effectiveLod === 'L0' && !isCore && !isSelected;

            return (
              <div
                key={node.id}
                data-canvas-interactive="true"
                style={{
                  left: coord.wx,
                  top: coord.wy,
                  opacity: fadedAtL0 ? 0.22 : 1,
                }}
                onMouseEnter={() => setHoveredNodeId(node.id)}
                onMouseLeave={() => setHoveredNodeId(null)}
                className="absolute -translate-x-3 -translate-y-3 transition-opacity duration-200"
              >
                <div className="flex items-start gap-3">
                  {/* Precision Engraved Anchor Point */}
                  <button
                    type="button"
                    onClick={() => handleInspectNode(node.id, false)}
                    onDoubleClick={() => handleInspectNode(node.id, true)}
                    aria-label={`查看节点：${node.title}`}
                    className="relative w-6 h-6 flex items-center justify-center shrink-0 group cursor-pointer focus:outline-none"
                  >
                    <span
                      className={`w-4 h-4 rounded-full bg-[#F6F4EE] border-2 transition-transform duration-150 flex items-center justify-center ${
                        isSelected || isHovered ? 'scale-125' : 'group-hover:scale-115'
                      }`}
                      style={{
                        borderColor: isSelected ? '#D97757' : riverColor,
                        boxShadow: isSelected
                          ? '0 0 0 6px rgba(217, 119, 87, 0.16)'
                          : isHovered
                            ? '0 0 0 4px rgba(20, 20, 19, 0.06)'
                            : undefined,
                      }}
                    >
                      <span
                        className="w-1.5 h-1.5 rounded-full"
                        style={{
                          backgroundColor: isSelected ? '#D97757' : riverColor,
                        }}
                      />
                    </span>
                  </button>

                  {/* Unboxed Editorial Typography Anchored Directly on Paper */}
                  <div className="pt-0.5 max-w-[270px]">
                    <div className="flex items-center gap-2">
                      <span className="font-mono-tabular text-[10.5px] text-stone-400">
                        {coord.dateTag}
                      </span>
                      {openQuestion && effectiveLod !== 'L0' && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            lastHandledExternalIdRef.current = node.id;
                            onSelectNode?.(node.id);
                            setDrawerTab('questions');
                            setDrawerOpen(true);
                          }}
                          title={`未闭合问题：${openQuestion.question}`}
                          className="w-4 h-4 rounded-full bg-[#D97757]/14 hover:bg-[#D97757]/24 text-[#B85435] text-[10px] font-semibold flex items-center justify-center transition-colors cursor-pointer"
                        >
                          ?
                        </button>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => handleInspectNode(node.id, false)}
                      onDoubleClick={() => handleInspectNode(node.id, true)}
                      className={`mt-0.5 text-left font-medium leading-snug transition-colors cursor-pointer block ${
                        effectiveLod === 'L0'
                          ? 'text-[15px] font-semibold text-[#141413]'
                          : 'text-[13.5px] text-[#141413] hover:text-[#B85435]'
                      } ${fadedAtL0 ? 'pointer-events-none hidden' : ''}`}
                    >
                      {focusHighlight?.nodeId === node.id
                        ? renderHighlightedTitle(node.title, focusHighlight.snippet)
                        : node.title}
                    </button>

                    {/* L1 Summary Line */}
                    {effectiveLod !== 'L0' && (
                      <p className="mt-1 text-[11.5px] text-stone-600 leading-relaxed line-clamp-2">
                        {node.summary}
                      </p>
                    )}

                    {/* L2 On-Paper Deep Annotation & Verbatim Contrast */}
                    {effectiveLod === 'L2' && (
                      <div className="mt-2 pt-2 border-t border-stone-900/10 space-y-1.5">
                        {shift ? (
                          <div className="text-[11px] leading-relaxed">
                            <div className="text-stone-400 line-clamp-1">
                              过去：“{shift.thenQuote}”
                            </div>
                            <div className="text-[#141413] font-medium line-clamp-2 mt-0.5">
                              现在：“{shift.nowQuote}”
                            </div>
                          </div>
                        ) : (
                          node.excerpt && (
                            <div className="font-display italic text-[11.5px] text-stone-700 leading-relaxed">
                              “{node.excerpt}”
                            </div>
                          )
                        )}
                        <div className="flex items-center gap-3 pt-0.5">
                          <button
                            type="button"
                            onClick={() => handleInspectNode(node.id, true)}
                            className="text-[11px] font-medium text-[#B85435] hover:underline cursor-pointer"
                          >
                            展开 L3 档案
                          </button>
                          <button
                            type="button"
                            onClick={() => onJumpToWandering(node)}
                            className="text-[11px] text-stone-500 hover:text-[#141413] hover:underline cursor-pointer"
                          >
                            去 Wandering →
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Quiet Spatial Navigation Hint (Bottom-Left) */}
        <div className="pointer-events-none hidden xl:flex items-center gap-2 absolute left-5 bottom-4 z-10 text-[11px] text-stone-400">
          <span>拖拽纸面平移</span>
          <span aria-hidden="true">·</span>
          <span>滚轮漫游</span>
          <span aria-hidden="true">·</span>
          <span>⌘/Ctrl + 滚轮缩放</span>
        </div>

        {/* Bottom-Center Floating Camera & Chronological Scrubber HUD */}
        <div
          data-canvas-interactive="true"
          className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 max-w-[94vw] overflow-x-auto"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#FAF8F4]/92 backdrop-blur-md border border-stone-900/10 shadow-[0_8px_24px_-8px_rgba(20,20,19,0.12)]">
            {/* Month Quick Jump Ticks */}
            <div className="hidden md:flex items-center gap-0.5">
              {ATLAS_MONTH_COLUMNS.map((m) => {
                const isActive = activeMonthCode === m.code;
                return (
                  <button
                    key={m.code}
                    type="button"
                    onClick={() =>
                      flyToWorldPoint(m.x, 490, cameraRef.current.zoom, drawerOpen)
                    }
                    className={`px-2 py-1 rounded-full font-mono-tabular text-[11px] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isActive
                        ? 'bg-[#141413] text-[#FAF8F4] font-medium'
                        : 'text-stone-500 hover:text-[#141413] hover:bg-stone-900/5'
                    }`}
                  >
                    {m.code}
                  </button>
                );
              })}
            </div>

            <span
              aria-hidden="true"
              className="hidden md:inline h-3.5 w-px bg-stone-900/10 shrink-0"
            />

            {/* Semantic LOD Presets */}
            <div
              role="tablist"
              aria-label="语义缩放层级"
              className="inline-flex items-center gap-0.5"
            >
              {(
                [
                  { id: 'L0', label: 'L0 全貌' },
                  { id: 'L1', label: 'L1 阶段' },
                  { id: 'L2', label: 'L2 深潜' },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={effectiveLod === item.id}
                  onClick={() => handleZoomToLod(item.id)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    effectiveLod === item.id
                      ? 'bg-[#D97757]/16 text-[#9A4125]'
                      : 'text-stone-600 hover:text-[#141413] hover:bg-stone-900/5'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <span aria-hidden="true" className="h-3.5 w-px bg-stone-900/10 shrink-0" />

            {/* Fine Zoom Controls & Fit-All */}
            <div className="flex items-center gap-0.5 shrink-0">
              <button
                type="button"
                onClick={() => handleZoomStep(-0.18)}
                aria-label="缩小画布"
                className="p-1.5 rounded-full text-stone-600 hover:text-[#141413] hover:bg-stone-900/5 transition-colors cursor-pointer"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="font-mono-tabular text-[11px] text-stone-600 w-10 text-center">
                {Math.round(camera.zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() => handleZoomStep(0.18)}
                aria-label="放大画布"
                className="p-1.5 rounded-full text-stone-600 hover:text-[#141413] hover:bg-stone-900/5 transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handleFitAll}
                title="总览半年全卷 (L0)"
                aria-label="总览半年全卷"
                className="p-1.5 rounded-full text-stone-600 hover:text-[#141413] hover:bg-stone-900/5 transition-colors cursor-pointer"
              >
                <Maximize2 className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  const initialZoom = clamp(viewportSize.width / 1460, 0.78, 0.94);
                  flyToWorldPoint(1660, 500, initialZoom, drawerOpen);
                }}
                title="回到默认视角"
                aria-label="回到默认视角"
                className="p-1.5 rounded-full text-stone-600 hover:text-[#141413] hover:bg-stone-900/5 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Unified Contextual Curatorial Drawer (L3 Evidence + Open Questions) */}
      <CuratorialDrawer
        open={drawerOpen}
        activeTab={drawerTab}
        onTabChange={setDrawerTab}
        onClose={() => setDrawerOpen(false)}
        rightDrawerOpen={rightDrawerOpen}
        activeNode={activeNode}
        evidenceSlices={activeEvidenceSlices}
        cognitiveShift={activeNodeShift}
        nodeEdges={activeNodeEdges}
        nodeMap={nodeMap}
        openQuestions={filteredQuestions}
        onInspectPeerNode={(peerId) => handleInspectNode(peerId, true)}
        onFocusQuestionNode={(nodeId) => handleInspectNode(nodeId, true)}
        onJumpToWandering={onJumpToWandering}
        onResumeQuestionWandering={handleResumeQuestionWandering}
        onOpenNoteFromCanvas={onOpenNoteFromCanvas}
      />
    </div>
  );
};
