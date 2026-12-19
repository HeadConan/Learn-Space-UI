import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ChevronLeft,
  ChevronRight,
  Compass,
  Crosshair,
  Filter,
  HelpCircle,
  History,
  Map as MapIcon,
  Maximize2,
  Minus,
  Plus,
  X,
} from 'lucide-react';
import {
  ATLAS_MONTH_COLUMNS,
  BRAID_DRAW_ORDER,
  CANVAS_COGNITIVE_SHIFTS,
  CANVAS_EVIDENCE_SLICES,
  CANVAS_OPEN_QUESTIONS,
  CANVAS_RETURN_DIFF,
  CANVAS_SPECIMENS,
  CANVAS_THEME_TRACKS,
  DOMAIN_META,
  DOMAIN_TO_TRACK,
  SCROLL_RIVERS,
  SCROLL_WORLD,
  resolveNodeScrollPosition,
  resolveSpecimenBoxLayout,
  type CanvasEdge,
  type CanvasNode,
  type CanvasOpenQuestion,
  type CanvasSpecimenMeta,
  type CanvasThemeTrackId,
  type CanvasZoomLevel,
} from '../../data/canvasGraph';
import type { AgentTone, ThemeMode } from '../onboarding/LeftRail';
import {
  CuratorialDrawer,
  type CuratorialDrawerTab,
} from './CuratorialDrawer';
import { GallerySpecimen } from './GallerySpecimen';
import { useLiquidJelly } from '../onboarding/useLiquidJelly';

interface CanvasViewProps {
  nodes: CanvasNode[];
  edges: CanvasEdge[];
  agentTone: AgentTone;
  theme?: ThemeMode;
  onJumpToWandering: (node: CanvasNode) => void;
  onOpenNoteFromCanvas?: (node: CanvasNode) => void;
  selectedNodeId?: string | null;
  onSelectNode?: (nodeId: string | null) => void;
  rightDrawerOpen?: boolean;
  focusHighlight?: { nodeId: string; snippet?: string; nonce: number } | null;
  voiceCueTargetId?: string | null;
  voiceFocusSignal?: { nodeId: string; edgeId?: string; nonce: number } | null;
}

interface CameraState {
  x: number;
  y: number;
  zoom: number;
}

type LeftPopoverKind = 'filter' | 'questions' | 'return' | null;

const MIN_ZOOM = 0.14;
const MAX_ZOOM = 1.85;

function clamp(val: number, min: number, max: number) {
  return Math.max(min, Math.min(max, val));
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export const CanvasView: React.FC<CanvasViewProps> = ({
  nodes,
  edges,
  theme = 'dark',
  onJumpToWandering,
  onOpenNoteFromCanvas,
  selectedNodeId = null,
  onSelectNode,
  rightDrawerOpen = false,
  focusHighlight = null,
  voiceCueTargetId = null,
  voiceFocusSignal = null,
}) => {
  const isDark = theme === 'dark';
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const flyRafRef = useRef<number | null>(null);
  const inertiaRafRef = useRef<number | null>(null);
  const hasInitializedCameraRef = useRef(false);

  const [viewportSize, setViewportSize] = useState({ width: 1200, height: 760 });
  const [camera, setCamera] = useState<CameraState>({
    x: -3100,
    y: -380,
    zoom: 0.86,
  });
  const cameraRef = useRef<CameraState>(camera);
  useEffect(() => {
    cameraRef.current = camera;
  }, [camera]);

  const [isDragging, setIsDragging] = useState(false);
  const dragStateRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    lastX: number;
    lastY: number;
    lastTime: number;
    vx: number;
    vy: number;
    camX: number;
    camY: number;
    moved: boolean;
  } | null>(null);

  const [themeFilter, setThemeFilter] = useState<'all' | CanvasThemeTrackId>('all');
  const [onlyOpenQuestions, setOnlyOpenQuestions] = useState(false);
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [hoveredEdgeId, setHoveredEdgeId] = useState<string | null>(null);
  const [pastModeNodeId, setPastModeNodeId] = useState<string | null>(null);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState<CuratorialDrawerTab>('evidence');
  const [leftPopover, setLeftPopover] = useState<LeftPopoverKind>(null);
  const [miniMapOpen, setMiniMapOpen] = useState(false);
  const [returnHintDismissed, setReturnHintDismissed] = useState(false);

  const leftCapsuleJelly = useLiquidJelly<HTMLDivElement>({
    maxTiltDeg: 3.2,
    pressSquish: 0.036,
    tremorStrength: 0.024,
    applyTransform: true,
  });
  const rightCapsuleJelly = useLiquidJelly<HTMLDivElement>({
    maxTiltDeg: 2.8,
    pressSquish: 0.032,
    tremorStrength: 0.022,
    applyTransform: true,
  });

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

  const stopAnimations = useCallback(() => {
    if (flyRafRef.current) {
      cancelAnimationFrame(flyRafRef.current);
      flyRafRef.current = null;
    }
    if (inertiaRafRef.current) {
      cancelAnimationFrame(inertiaRafRef.current);
      inertiaRafRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => stopAnimations();
  }, [stopAnimations]);

  const clampCamera = useCallback(
    (next: CameraState): CameraState => {
      const zoom = clamp(next.zoom, MIN_ZOOM, MAX_ZOOM);
      const { width, height } = viewportSize;
      const worldW = SCROLL_WORLD.width * zoom;
      const worldH = SCROLL_WORLD.height * zoom;
      const centerFallbackX = (width - worldW) * 0.5;
      const centerFallbackY = (height - worldH) * 0.5;
      const minX = Math.min(180, width - worldW - 140, centerFallbackX - 60);
      const maxX = Math.max(180, width * 0.28, centerFallbackX + 60);
      const minY = Math.min(140, height - worldH - 120, centerFallbackY - 60);
      const maxY = Math.max(140, height * 0.24, centerFallbackY + 60);
      return {
        x: clamp(next.x, minX, maxX),
        y: clamp(next.y, minY, maxY),
        zoom,
      };
    },
    [viewportSize]
  );

  // Semantic LOD derived directly from camera zoom
  const lod: CanvasZoomLevel = useMemo(() => {
    if (camera.zoom < 0.62) return 'L0';
    if (camera.zoom < 1.15) return 'L1';
    return 'L2';
  }, [camera.zoom]);

  const animateCameraTo = useCallback(
    (target: CameraState, durationMs = 420) => {
      stopAnimations();
      const clampedTarget = clampCamera(target);
      if (prefersReducedMotion() || durationMs <= 0) {
        setCamera(clampedTarget);
        return;
      }

      const start = { ...cameraRef.current };
      const startTime = performance.now();

      const tick = (now: number) => {
        const t = Math.min(1, (now - startTime) / durationMs);
        const eased = 1 - Math.pow(1 - t, 3.2);
        setCamera({
          x: start.x + (clampedTarget.x - start.x) * eased,
          y: start.y + (clampedTarget.y - start.y) * eased,
          zoom: start.zoom + (clampedTarget.zoom - start.zoom) * eased,
        });
        if (t < 1) {
          flyRafRef.current = requestAnimationFrame(tick);
        } else {
          flyRafRef.current = null;
        }
      };

      flyRafRef.current = requestAnimationFrame(tick);
    },
    [clampCamera, stopAnimations]
  );

  const zoomAtPoint = useCallback(
    (nextZoomRaw: number, screenX: number, screenY: number) => {
      stopAnimations();
      setCamera((prev) => {
        const nextZoom = clamp(nextZoomRaw, MIN_ZOOM, MAX_ZOOM);
        const worldX = (screenX - prev.x) / prev.zoom;
        const worldY = (screenY - prev.y) / prev.zoom;
        return clampCamera({
          zoom: nextZoom,
          x: screenX - worldX * nextZoom,
          y: screenY - worldY * nextZoom,
        });
      });
    },
    [clampCamera, stopAnimations]
  );

  const flyToWorldPoint = useCallback(
    (wx: number, wy: number, targetZoom?: number) => {
      const nextZoom = clamp(
        targetZoom ?? Math.max(cameraRef.current.zoom, 0.9),
        MIN_ZOOM,
        MAX_ZOOM
      );
      const { width, height } = viewportSize;
      const visibleWidth = drawerOpen ? Math.max(360, width - 420) : width;
      animateCameraTo({
        x: visibleWidth * 0.5 - wx * nextZoom,
        y: height * 0.5 - wy * nextZoom,
        zoom: nextZoom,
      });
    },
    [animateCameraTo, drawerOpen, viewportSize]
  );

  const fitFullScroll = useCallback(() => {
    const { width, height } = viewportSize;
    const fitZoom = clamp(
      Math.min((width - 80) / SCROLL_WORLD.width, (height - 80) / SCROLL_WORLD.height),
      MIN_ZOOM,
      0.56
    );
    animateCameraTo({
      x: (width - SCROLL_WORLD.width * fitZoom) / 2,
      y: (height - SCROLL_WORLD.height * fitZoom) / 2,
      zoom: fitZoom,
    });
  }, [animateCameraTo, viewportSize]);

  // Node river coordinates, specimen metadata, and chronological sorting
  const nodePositionMap = useMemo(() => {
    const map = new Map<string, { wx: number; wy: number; dateTag: string }>();
    nodes.forEach((n) => {
      map.set(n.id, resolveNodeScrollPosition(n, nodes));
    });
    return map;
  }, [nodes]);

  const specimenMap = useMemo(() => {
    const map = new Map<string, CanvasSpecimenMeta>();
    nodes.forEach((n, idx) => {
      const fixed = CANVAS_SPECIMENS[n.id];
      if (fixed) {
        map.set(n.id, fixed);
      } else {
        map.set(n.id, {
          kind: 'manuscript-folio',
          accessionCode: `SLIP · #${String(idx + 52).padStart(2, '0')}`,
          docRef: n.timeLabel,
          pullQuote: n.excerpt || n.summary,
          salience: 'secondary',
          placement: idx % 2 === 0 ? 'above' : 'below',
        });
      }
    });
    return map;
  }, [nodes]);

  const nodeMap = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes]);

  const chronologicalNodes = useMemo(() => {
    return [...nodes].sort((a, b) => {
      const pa = nodePositionMap.get(a.id)?.wx ?? 0;
      const pb = nodePositionMap.get(b.id)?.wx ?? 0;
      return pa - pb;
    });
  }, [nodes, nodePositionMap]);

  const questionNodeIds = useMemo(
    () =>
      new Set(
        CANVAS_OPEN_QUESTIONS.map((q) => q.nodeId).filter(Boolean) as string[]
      ),
    []
  );

  const visibleNodes = useMemo(() => {
    return chronologicalNodes.filter((n) => {
      const trackId = n.themeTrackId || DOMAIN_TO_TRACK[n.domain];
      if (themeFilter !== 'all' && trackId !== themeFilter) return false;
      if (onlyOpenQuestions && !questionNodeIds.has(n.id)) return false;
      return true;
    });
  }, [chronologicalNodes, onlyOpenQuestions, questionNodeIds, themeFilter]);

  const visibleNodeIds = useMemo(
    () => new Set(visibleNodes.map((n) => n.id)),
    [visibleNodes]
  );

  const visibleEdges = useMemo(
    () =>
      edges.filter(
        (e) => visibleNodeIds.has(e.sourceId) && visibleNodeIds.has(e.targetId)
      ),
    [edges, visibleNodeIds]
  );

  // In overview zoom level (L0), show only key milestone nodes (isCoreL0) plus active focus
  const displayedNodes = useMemo(() => {
    if (lod !== 'L0') return visibleNodes;
    return visibleNodes.filter(
      (n) =>
        Boolean(n.isCoreL0) ||
        n.id === selectedNodeId ||
        n.id === focusHighlight?.nodeId
    );
  }, [focusHighlight?.nodeId, lod, selectedNodeId, visibleNodes]);

  const displayedNodeIds = useMemo(
    () => new Set(displayedNodes.map((n) => n.id)),
    [displayedNodes]
  );

  const displayedEdges = useMemo(
    () =>
      visibleEdges.filter(
        (e) =>
          displayedNodeIds.has(e.sourceId) && displayedNodeIds.has(e.targetId)
      ),
    [displayedNodeIds, visibleEdges]
  );

  // Collision-free bounding-box layout around braided river crossings
  const specimenLayoutMap = useMemo(
    () => resolveSpecimenBoxLayout(displayedNodes, nodePositionMap, specimenMap, lod),
    [displayedNodes, lod, nodePositionMap, specimenMap]
  );

  const filteredQuestions = useMemo(() => {
    if (themeFilter === 'all') return CANVAS_OPEN_QUESTIONS;
    return CANVAS_OPEN_QUESTIONS.filter((q) => q.themeTrackId === themeFilter);
  }, [themeFilter]);

  const effectiveHoveredEdgeId = hoveredEdgeId || (voiceCueTargetId && displayedEdges.some((e) => e.id === voiceCueTargetId) ? voiceCueTargetId : null);
  const voiceCuedNodeId = voiceCueTargetId && displayedNodes.some((n) => n.id === voiceCueTargetId) ? voiceCueTargetId : null;

  // 2-hop Constellation Spotlighting when hovering a specimen/bridge or driven by voice cue
  const spotlightActiveId = hoveredNodeId || voiceCuedNodeId;
  const { connectedNodeIds, secondHopNodeIds } = useMemo(() => {
    const hop1 = new Set<string>();
    const hop2 = new Set<string>();

    if (spotlightActiveId) {
      hop1.add(spotlightActiveId);
      displayedEdges.forEach((e) => {
        if (e.sourceId === spotlightActiveId) hop1.add(e.targetId);
        if (e.targetId === spotlightActiveId) hop1.add(e.sourceId);
      });
      displayedEdges.forEach((e) => {
        if (hop1.has(e.sourceId) && !hop1.has(e.targetId)) hop2.add(e.targetId);
        if (hop1.has(e.targetId) && !hop1.has(e.sourceId)) hop2.add(e.sourceId);
      });
    }

    if (effectiveHoveredEdgeId) {
      const edge = displayedEdges.find((e) => e.id === effectiveHoveredEdgeId);
      if (edge) {
        hop1.add(edge.sourceId);
        hop1.add(edge.targetId);
      }
    }

    return { connectedNodeIds: hop1, secondHopNodeIds: hop2 };
  }, [displayedEdges, effectiveHoveredEdgeId, spotlightActiveId]);

  const hasSpotlight = Boolean(spotlightActiveId || effectiveHoveredEdgeId);

  // Initial camera framing centered on October Confluence Astrolabe (4120, 765)
  useEffect(() => {
    if (hasInitializedCameraRef.current) return;
    if (viewportSize.width <= 100) return;
    hasInitializedCameraRef.current = true;

    if (selectedNodeId && nodePositionMap.has(selectedNodeId)) {
      const layout = specimenLayoutMap.get(selectedNodeId);
      const pos = nodePositionMap.get(selectedNodeId)!;
      const targetX = layout ? layout.cardX : pos.wx;
      const targetY = layout ? (layout.cardY + pos.wy) * 0.5 : pos.wy;
      setCamera(
        clampCamera({
          x: viewportSize.width * 0.5 - targetX * 0.9,
          y: viewportSize.height * 0.5 - targetY * 0.9,
          zoom: 0.9,
        })
      );
      return;
    }

    setCamera(
      clampCamera({
        x: viewportSize.width * 0.5 - 4120 * 0.84,
        y: viewportSize.height * 0.5 - 765 * 0.84,
        zoom: 0.84,
      })
    );
  }, [clampCamera, nodePositionMap, selectedNodeId, specimenLayoutMap, viewportSize]);

  // Provenance navigation from Global Agent / Grid / Notes
  useEffect(() => {
    if (!focusHighlight) return;
    const layout = specimenLayoutMap.get(focusHighlight.nodeId);
    const pos = nodePositionMap.get(focusHighlight.nodeId);
    onSelectNode?.(focusHighlight.nodeId);
    setDrawerTab('evidence');
    setDrawerOpen(true);
    setLeftPopover(null);
    setMiniMapOpen(false);
    if (layout) {
      flyToWorldPoint(
        layout.cardX,
        (layout.cardY + layout.pinY) * 0.5,
        Math.max(cameraRef.current.zoom, 0.98)
      );
    } else if (pos) {
      flyToWorldPoint(pos.wx, pos.wy, Math.max(cameraRef.current.zoom, 0.98));
    }
  }, [focusHighlight, flyToWorldPoint, nodePositionMap, onSelectNode, specimenLayoutMap]);

  // Read-only Voice Navigation Focus (Medium weight: pan smoothly without altering graph)
  useEffect(() => {
    if (!voiceFocusSignal) return;
    const layout = specimenLayoutMap.get(voiceFocusSignal.nodeId);
    const pos = nodePositionMap.get(voiceFocusSignal.nodeId);
    onSelectNode?.(voiceFocusSignal.nodeId);
    if (layout) {
      flyToWorldPoint(
        layout.cardX,
        (layout.cardY + layout.pinY) * 0.5,
        Math.max(cameraRef.current.zoom, 0.96)
      );
    } else if (pos) {
      flyToWorldPoint(pos.wx, pos.wy, Math.max(cameraRef.current.zoom, 0.96));
    }
  }, [voiceFocusSignal, flyToWorldPoint, nodePositionMap, onSelectNode, specimenLayoutMap]);

  // Wheel & pinch-zoom support
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      stopAnimations();
      const rect = el.getBoundingClientRect();
      if (e.ctrlKey || e.metaKey) {
        const factor = Math.exp(-e.deltaY * 0.0024);
        zoomAtPoint(
          cameraRef.current.zoom * factor,
          e.clientX - rect.left,
          e.clientY - rect.top
        );
      } else {
        setCamera((prev) =>
          clampCamera({
            ...prev,
            x: prev.x - e.deltaX,
            y: prev.y - e.deltaY,
          })
        );
      }
    };
    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleWheel);
  }, [clampCamera, stopAnimations, zoomAtPoint]);

  // Drag panning with velocity tracking for inertial momentum glide
  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    const target = e.target as HTMLElement;
    if (target.closest('[data-canvas-interactive="true"]')) return;

    stopAnimations();
    setLeftPopover(null);
    setMiniMapOpen(false);
    setIsDragging(true);

    const now = performance.now();
    dragStateRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      lastX: e.clientX,
      lastY: e.clientY,
      lastTime: now,
      vx: 0,
      vy: 0,
      camX: cameraRef.current.x,
      camY: cameraRef.current.y,
      moved: false,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag) return;

    const now = performance.now();
    const dt = Math.max(8, now - drag.lastTime);
    const stepDx = e.clientX - drag.lastX;
    const stepDy = e.clientY - drag.lastY;

    const instVx = (stepDx / dt) * 16;
    const instVy = (stepDy / dt) * 16;
    drag.vx = drag.vx * 0.55 + instVx * 0.45;
    drag.vy = drag.vy * 0.55 + instVy * 0.45;
    drag.lastX = e.clientX;
    drag.lastY = e.clientY;
    drag.lastTime = now;

    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    if (Math.hypot(dx, dy) > 4) {
      drag.moved = true;
    }

    setCamera((prev) =>
      clampCamera({
        ...prev,
        x: drag.camX + dx,
        y: drag.camY + dy,
      })
    );
  };

  const handleCanvasPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag) return;

    if (e.currentTarget.hasPointerCapture(drag.pointerId)) {
      e.currentTarget.releasePointerCapture(drag.pointerId);
    }

    const wasClick = !drag.moved;
    let vx = drag.vx;
    let vy = drag.vy;
    const staleMs = performance.now() - drag.lastTime;
    dragStateRef.current = null;
    setIsDragging(false);

    if (wasClick) {
      setLeftPopover(null);
      setMiniMapOpen(false);
      onSelectNode?.(null);
      return;
    }

    if (!prefersReducedMotion() && staleMs < 80 && Math.hypot(vx, vy) > 1.1) {
      const stepGlide = () => {
        vx *= 0.91;
        vy *= 0.91;
        if (Math.hypot(vx, vy) < 0.25) {
          inertiaRafRef.current = null;
          return;
        }
        setCamera((prev) =>
          clampCamera({
            ...prev,
            x: prev.x + vx,
            y: prev.y + vy,
          })
        );
        inertiaRafRef.current = requestAnimationFrame(stepGlide);
      };
      inertiaRafRef.current = requestAnimationFrame(stepGlide);
    }
  };

  // Inspect / focus a specimen and open CuratorialDrawer
  const handleInspectNode = useCallback(
    (nodeId: string) => {
      onSelectNode?.(nodeId);
      setDrawerTab('evidence');
      setDrawerOpen(true);
      setLeftPopover(null);
      setMiniMapOpen(false);
      const layout = specimenLayoutMap.get(nodeId);
      const pos = nodePositionMap.get(nodeId);
      const fx = layout ? layout.cardX : pos?.wx;
      const fy = layout ? (layout.cardY + layout.pinY) * 0.5 : pos?.wy;
      if (fx !== undefined && fy !== undefined) {
        const visibleWidth = Math.max(360, viewportSize.width - 420);
        const nextZoom = clamp(Math.max(cameraRef.current.zoom, 0.92), MIN_ZOOM, MAX_ZOOM);
        animateCameraTo({
          x: visibleWidth * 0.5 - fx * nextZoom,
          y: viewportSize.height * 0.5 - fy * nextZoom,
          zoom: nextZoom,
        });
      }
    },
    [animateCameraTo, nodePositionMap, onSelectNode, specimenLayoutMap, viewportSize.height, viewportSize.width]
  );

  const handleOpenQuestionForNode = useCallback(
    (nodeId: string) => {
      onSelectNode?.(nodeId);
      setDrawerTab('questions');
      setDrawerOpen(true);
      setLeftPopover(null);
      setMiniMapOpen(false);
      const layout = specimenLayoutMap.get(nodeId);
      const pos = nodePositionMap.get(nodeId);
      if (layout) {
        flyToWorldPoint(
          layout.cardX,
          (layout.cardY + layout.pinY) * 0.5,
          Math.max(cameraRef.current.zoom, 0.92)
        );
      } else if (pos) {
        flyToWorldPoint(pos.wx, pos.wy, Math.max(cameraRef.current.zoom, 0.92));
      }
    },
    [flyToWorldPoint, nodePositionMap, onSelectNode, specimenLayoutMap]
  );

  const activeNode = useMemo(() => {
    if (selectedNodeId && nodeMap.has(selectedNodeId)) {
      return nodeMap.get(selectedNodeId)!;
    }
    return chronologicalNodes[0] || null;
  }, [chronologicalNodes, nodeMap, selectedNodeId]);

  const activeNodeIndex = useMemo(() => {
    if (!activeNode) return 0;
    const idx = displayedNodes.findIndex((n) => n.id === activeNode.id);
    return idx >= 0 ? idx : 0;
  }, [activeNode, displayedNodes]);

  const handleStepChronological = useCallback(
    (delta: -1 | 1, openDrawerOnStep = false) => {
      if (displayedNodes.length === 0) return;
      const currentIdx = selectedNodeId
        ? displayedNodes.findIndex((n) => n.id === selectedNodeId)
        : -1;
      const baseIdx = currentIdx >= 0 ? currentIdx : delta > 0 ? -1 : 0;
      const nextIdx =
        (baseIdx + delta + displayedNodes.length) % displayedNodes.length;
      const targetNode = displayedNodes[nextIdx];
      if (!targetNode) return;

      onSelectNode?.(targetNode.id);
      if (openDrawerOnStep) {
        setDrawerTab('evidence');
        setDrawerOpen(true);
      }
      const targetZoom =
        lod === 'L0' && !openDrawerOnStep
          ? Math.max(cameraRef.current.zoom, 0.52)
          : Math.max(cameraRef.current.zoom, 0.92);
      const layout = specimenLayoutMap.get(targetNode.id);
      const pos = nodePositionMap.get(targetNode.id);
      if (layout) {
        flyToWorldPoint(
          layout.cardX,
          (layout.cardY + layout.pinY) * 0.5,
          targetZoom
        );
      } else if (pos) {
        flyToWorldPoint(pos.wx, pos.wy, targetZoom);
      }
    },
    [displayedNodes, flyToWorldPoint, lod, nodePositionMap, onSelectNode, selectedNodeId, specimenLayoutMap]
  );

  // Keyboard shortcuts: 0/1/2 LOD, Left/Right stepping, Esc close panels
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.key === '0') {
        fitFullScroll();
      } else if (e.key === '1') {
        zoomAtPoint(0.88, viewportSize.width / 2, viewportSize.height / 2);
      } else if (e.key === '2') {
        zoomAtPoint(1.26, viewportSize.width / 2, viewportSize.height / 2);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        handleStepChronological(-1, false);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        handleStepChronological(1, false);
      } else if (e.key === 'Escape') {
        setLeftPopover(null);
        setMiniMapOpen(false);
        setDrawerOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    fitFullScroll,
    handleStepChronological,
    viewportSize.height,
    viewportSize.width,
    zoomAtPoint,
  ]);

  const handleResumeQuestionWandering = useCallback(
    (oq: CanvasOpenQuestion) => {
      const linkedNode = oq.nodeId ? nodeMap.get(oq.nodeId) : undefined;
      if (linkedNode) {
        onJumpToWandering(linkedNode);
        return;
      }
      onJumpToWandering({
        id: oq.id,
        title: oq.question,
        summary: oq.sourceThreadLabel,
        domain:
          CANVAS_THEME_TRACKS.find((t) => t.id === oq.themeTrackId)?.domain ||
          '元认知反思',
        origin: 'seed',
        timelineStage: 2,
        timeLabel: oq.dateLabel,
        x: 0,
        y: 0,
        targetWanderingId: oq.targetWanderingId,
        sourceNoteId: oq.targetNoteId,
      });
    },
    [nodeMap, onJumpToWandering]
  );

  const activeEvidenceSlices = useMemo(() => {
    if (!activeNode) return [];
    const exact = CANVAS_EVIDENCE_SLICES.filter((ev) => ev.nodeId === activeNode.id);
    if (exact.length > 0) return exact;
    return [
      {
        id: `ev-dyn-${activeNode.id}`,
        nodeId: activeNode.id,
        dateLabel: activeNode.timeLabel,
        threadLabel: '最新凝结',
        kindLabel: '摘录' as const,
        quote: activeNode.excerpt || activeNode.summary,
        questionAtTime: '这条记录如何与之前的长期主题产生呼应？',
      },
    ];
  }, [activeNode]);

  const activeCognitiveShift = useMemo(() => {
    if (!activeNode) return null;
    return (
      CANVAS_COGNITIVE_SHIFTS.find((cs) => cs.nodeId === activeNode.id) || null
    );
  }, [activeNode]);

  const activeNodeEdges = useMemo(() => {
    if (!activeNode) return [];
    return edges.filter(
      (e) => e.sourceId === activeNode.id || e.targetId === activeNode.id
    );
  }, [activeNode, edges]);

  const activeTrackLabel =
    themeFilter === 'all'
      ? '主题筛选'
      : CANVAS_THEME_TRACKS.find((t) => t.id === themeFilter)?.title || '主题筛选';

  const zoomPercent = Math.round(camera.zoom * 100);

  return (
    <div
      className={`relative w-full h-full overflow-hidden bg-[#F3ECE0] dark:bg-[#08080B] transition-[padding] duration-200 ${
        rightDrawerOpen ? 'pr-0 md:pr-[440px]' : ''
      }`}
    >
      {/* Full-Bleed Pure Museum Broadsheet Scroll Viewport */}
      <div
        ref={viewportRef}
        onPointerDown={handleCanvasPointerDown}
        onPointerMove={handleCanvasPointerMove}
        onPointerUp={handleCanvasPointerUp}
        onPointerCancel={handleCanvasPointerUp}
        className={`relative w-full h-full overflow-hidden select-none touch-none ${
          isDragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
        style={{
          backgroundColor: isDark ? '#08080B' : '#F3ECE0',
          backgroundImage: isDark
            ? 'radial-gradient(ellipse at 50% 44%, rgba(20, 20, 28, 0.92) 0%, rgba(10, 10, 14, 0.96) 62%, rgba(5, 5, 7, 1) 100%)'
            : 'radial-gradient(ellipse at 50% 44%, rgba(252,249,242,0.92) 0%, rgba(243,236,224,0.94) 62%, rgba(232,223,207,0.88) 100%)',
        }}
      >
        {/* Ultra-Subtle Archival Grain / Obsidian Micro-Matrix */}
        <svg
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 w-full h-full ${
            isDark ? 'opacity-[0.045]' : 'opacity-[0.032]'
          }`}
        >
          <filter id="vellum-paper-grain">
            <feTurbulence
              type="fractalNoise"
              baseFrequency="0.78"
              numOctaves="3"
              stitchTiles="stitch"
            />
          </filter>
          <rect width="100%" height="100%" filter="url(#vellum-paper-grain)" />
        </svg>

        {/* World Stage (7800 x 2160 Continuous Braided Monograph Scroll) */}
        <div
          style={{
            width: SCROLL_WORLD.width,
            height: SCROLL_WORLD.height,
            transform: `translate3d(${camera.x}px, ${camera.y}px, 0) scale(${camera.zoom})`,
            transformOrigin: '0 0',
          }}
          className="relative will-change-transform"
        >
          {/* Architectural Golden-Section Drafting Hairlines */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
          >
            <div className="absolute left-[48px] right-[64px] top-[128px] h-px bg-[#141413]/14 dark:bg-white/[0.11]" />
            <div className="absolute left-[48px] right-[64px] top-[132px] h-px bg-[#141413]/6 dark:bg-white/[0.04]" />
            <div className="absolute left-[260px] right-[80px] top-[580px] h-px bg-[#141413]/[0.035] dark:bg-white/[0.03]" />
            <div className="absolute left-[260px] right-[80px] top-[1080px] h-px bg-[#141413]/[0.04] dark:bg-white/[0.035]" />
            <div className="absolute left-[260px] right-[80px] top-[1580px] h-px bg-[#141413]/[0.035] dark:bg-white/[0.03]" />
          </div>

          {/* Left Gallery Colophon + Editorial Chapter Mastheads (y = 26..126) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 bottom-0"
          >
            {/* Opening Monograph Colophon */}
            <div className="absolute left-[56px] top-[28px] w-[260px]">
              <div className="font-mono-tabular text-[9.5px] tracking-[0.18em] text-stone-500 dark:text-zinc-500 uppercase">
                LEMMA · CURATORIAL MONOGRAPH
              </div>
              <div className="mt-1 font-display text-[22px] font-semibold tracking-tight text-[#141413] dark:text-[#F3F2EE]">
                半年认知长卷
              </div>
              <div className="mt-0.5 text-[11px] text-stone-500 dark:text-zinc-400">
                4 条脉络 · 6 处编织交汇 ·{' '}
                {lod === 'L0'
                  ? `${displayedNodes.length} 件关键节点`
                  : `${displayedNodes.length} 件展品切片`}
              </div>
            </div>

            {ATLAS_MONTH_COLUMNS.map((col) => (
              <div
                key={col.code}
                style={{ left: col.x }}
                className="absolute top-0 bottom-0"
              >
                <div className="pt-[24px] pl-4">
                  <div className="flex items-center gap-2 font-mono-tabular text-[10px] tracking-[0.16em] text-stone-500 dark:text-zinc-500 uppercase">
                    <span className="text-[#8A452A] dark:text-[#E28564] font-semibold">
                      CH. {col.roman}
                    </span>
                    <span className="text-stone-300 dark:text-zinc-700">·</span>
                    <span>{col.full}</span>
                    <span className="text-stone-300 dark:text-zinc-700">·</span>
                    <span>{col.code}</span>
                  </div>
                  <div className="mt-0.5 font-display text-[21px] font-semibold tracking-tight text-[#141413] dark:text-[#F3F2EE]">
                    {col.chapterTitle}
                  </div>
                  <div className="mt-0.5 text-[11px] text-stone-500 dark:text-zinc-400">
                    {col.chapterSubtitle}
                  </div>
                </div>
                <div className="mt-3 h-[calc(100%-132px)] w-px border-l border-dashed border-[#141413]/10 dark:border-white/[0.07]" />
              </div>
            ))}
          </div>

          {/* Left Stream Origin Editorial Titles */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
          >
            {CANVAS_THEME_TRACKS.map((track) => {
              const river = SCROLL_RIVERS[track.id];
              const muted = themeFilter !== 'all' && themeFilter !== track.id;
              return (
                <div
                  key={`label-${track.id}`}
                  style={{ left: river.labelX, top: river.labelY - 26 }}
                  className={`absolute w-[184px] transition-opacity duration-300 ${
                    muted ? 'opacity-25' : 'opacity-95'
                  }`}
                >
                  <div className="font-mono-tabular text-[9px] tracking-[0.14em] text-stone-500 dark:text-zinc-500 uppercase">
                    {track.domain}
                  </div>
                  <div className="mt-0.5 flex items-center gap-2">
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: track.accentHex }}
                    />
                    <span className="font-display text-[15px] font-semibold text-[#141413] dark:text-[#F3F2EE]">
                      {track.title}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[10.5px] text-stone-600 dark:text-zinc-400 leading-snug">
                    {track.goalLabel}
                  </p>
                </div>
              );
            })}
          </div>

          {/* SVG Layer: 6-Braid Over/Under Calligraphic Rivers + Astrolabe Seal + 74 Knowledge Bridges */}
          <svg
            width={SCROLL_WORLD.width}
            height={SCROLL_WORLD.height}
            viewBox={`0 0 ${SCROLL_WORLD.width} ${SCROLL_WORLD.height}`}
            className="absolute inset-0 overflow-visible"
          >
            <defs>
              {CANVAS_THEME_TRACKS.map((track) => (
                <linearGradient
                  key={`grad-${track.id}`}
                  id={`river-fade-${track.id}`}
                  x1="0%"
                  y1="0%"
                  x2="100%"
                  y2="0%"
                >
                  <stop offset="0%" stopColor={track.accentHex} stopOpacity="0" />
                  <stop
                    offset="8%"
                    stopColor={track.accentHex}
                    stopOpacity={isDark ? '0.18' : '0.14'}
                  />
                  <stop
                    offset="56%"
                    stopColor={track.accentHex}
                    stopOpacity={isDark ? '0.26' : '0.19'}
                  />
                  <stop
                    offset="92%"
                    stopColor={track.accentHex}
                    stopOpacity={isDark ? '0.17' : '0.13'}
                  />
                  <stop offset="100%" stopColor={track.accentHex} stopOpacity="0" />
                </linearGradient>
              ))}

              <marker
                id="bridge-arrow-cross"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="5.5"
                markerHeight="5.5"
                orient="auto-start-reverse"
              >
                <path
                  d="M 1 1.5 L 8.5 5 L 1 8.5 z"
                  fill={isDark ? '#E28564' : '#B85435'}
                />
              </marker>
              <marker
                id="bridge-arrow-evo"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="5.5"
                markerHeight="5.5"
                orient="auto-start-reverse"
              >
                <path
                  d="M 1 1.5 L 8.5 5 L 1 8.5 z"
                  fill={isDark ? '#60A5FA' : '#1F3A5F'}
                />
              </marker>
              <marker
                id="bridge-arrow-tension"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="5.5"
                markerHeight="5.5"
                orient="auto-start-reverse"
              >
                <path
                  d="M 1 1.5 L 8.5 5 L 1 8.5 z"
                  fill={isDark ? '#A78BFA' : '#5C527A'}
                />
              </marker>
            </defs>

            {/* 6-Braid Over/Under Calligraphic Rivers */}
            {BRAID_DRAW_ORDER.map((trackId) => {
              const track = CANVAS_THEME_TRACKS.find((t) => t.id === trackId);
              const river = SCROLL_RIVERS[trackId];
              if (!track || !river) return null;
              const isMuted = themeFilter !== 'all' && themeFilter !== track.id;

              return (
                <g
                  key={track.id}
                  style={{
                    opacity: isMuted ? 0.14 : hasSpotlight ? 0.42 : 1,
                    transition: 'opacity 220ms ease',
                  }}
                >
                  {/* Under-casing halo creates crisp over/under weaving gaps at all 6 crossings */}
                  <path
                    d={river.centerPath}
                    fill="none"
                    stroke={isDark ? '#09090D' : '#F3ECE0'}
                    strokeWidth={12}
                    strokeOpacity={0.94}
                    strokeLinecap="round"
                  />

                  {/* Tapered variable-width mineral wash ribbon */}
                  <path
                    d={river.ribbonAreaPath}
                    fill={`url(#river-fade-${track.id})`}
                  />

                  {/* Dual flanking harmonic micro-filaments */}
                  <path
                    d={river.filamentTopPath}
                    fill="none"
                    stroke={track.accentHex}
                    strokeWidth={0.55}
                    strokeOpacity={isDark ? 0.36 : 0.26}
                  />
                  <path
                    d={river.filamentBottomPath}
                    fill="none"
                    stroke={track.accentHex}
                    strokeWidth={0.55}
                    strokeOpacity={isDark ? 0.36 : 0.26}
                  />

                  {/* Crisp primary calligraphic ink thread */}
                  <path
                    d={river.centerPath}
                    fill="none"
                    stroke={track.accentHex}
                    strokeWidth={1.75}
                    strokeOpacity={isDark ? 0.78 : 0.58}
                    strokeLinecap="round"
                  />
                </g>
              );
            })}

            {/* October Astrolabe Confluence Seal: locked directly over the Math+Spanish braid (4120, 765) */}
            <g
              transform="translate(4120, 765)"
              style={{
                opacity: themeFilter === 'all' ? (hasSpotlight ? 0.3 : 0.94) : 0.2,
                transition: 'opacity 240ms ease',
              }}
              className="pointer-events-none"
            >
              <circle
                r="104"
                fill={isDark ? 'rgba(17, 17, 22, 0.72)' : 'rgba(252, 249, 242, 0.36)'}
                stroke={isDark ? 'rgba(217, 119, 87, 0.34)' : 'rgba(184, 84, 53, 0.22)'}
                strokeWidth="1"
                strokeDasharray="3 5"
              />
              <circle
                r="70"
                fill="none"
                stroke={isDark ? 'rgba(96, 165, 250, 0.24)' : 'rgba(31, 58, 95, 0.16)'}
                strokeWidth="0.9"
              />
              <line
                x1="-20"
                y1="0"
                x2="20"
                y2="0"
                stroke={isDark ? 'rgba(255, 255, 255, 0.2)' : 'rgba(20, 20, 19, 0.2)'}
                strokeWidth="0.8"
              />
              <line
                x1="0"
                y1="-20"
                x2="0"
                y2="20"
                stroke={isDark ? 'rgba(255, 255, 255, 0.2)' : 'rgba(20, 20, 19, 0.2)'}
                strokeWidth="0.8"
              />
              <text
                y="-5"
                textAnchor="middle"
                fill={isDark ? '#E28564' : '#7A3E21'}
                fontSize="9.5"
                fontFamily="JetBrains Mono, monospace"
                letterSpacing="0.16em"
                style={{ paintOrder: 'stroke' }}
                stroke={isDark ? '#09090D' : '#F3ECE0'}
                strokeWidth={4}
                strokeLinejoin="round"
              >
                CONFLUENCE · OCT
              </text>
              <text
                y="14"
                textAnchor="middle"
                fill={isDark ? '#F3F2EE' : '#141413'}
                fontSize="13.5"
                fontFamily="Fraunces, Songti SC, serif"
                fontWeight="600"
                style={{ paintOrder: 'stroke' }}
                stroke={isDark ? '#09090D' : '#F3ECE0'}
                strokeWidth={5}
                strokeLinejoin="round"
              >
                结构直觉共鸣带
              </text>
            </g>

            {/* Sweeping Chord Filaments + 2-Hop Constellation Spotlighting + Haloed Unboxed Typography */}
            {displayedEdges.map((edge) => {
              const sPos = nodePositionMap.get(edge.sourceId);
              const tPos = nodePositionMap.get(edge.targetId);
              if (!sPos || !tPos) return null;

              const isCross = edge.bridgeKind === 'cross-domain';
              const isTension = edge.bridgeKind === 'tension';
              const strokeColor = isCross
                ? isDark
                  ? '#E28564'
                  : '#B85435'
                : isTension
                  ? isDark
                    ? '#A78BFA'
                    : '#5C527A'
                  : isDark
                    ? '#60A5FA'
                    : '#1F3A5F';

              const isDirectHighlight =
                effectiveHoveredEdgeId === edge.id ||
                (spotlightActiveId !== null &&
                  (edge.sourceId === spotlightActiveId ||
                    edge.targetId === spotlightActiveId)) ||
                (selectedNodeId !== null &&
                  (edge.sourceId === selectedNodeId ||
                    edge.targetId === selectedNodeId));

              const isSecondHop =
                !isDirectHighlight &&
                spotlightActiveId !== null &&
                ((connectedNodeIds.has(edge.sourceId) &&
                  (connectedNodeIds.has(edge.targetId) ||
                    secondHopNodeIds.has(edge.targetId))) ||
                  (connectedNodeIds.has(edge.targetId) &&
                    (connectedNodeIds.has(edge.sourceId) ||
                      secondHopNodeIds.has(edge.sourceId))));

              const dimmed = hasSpotlight && !isDirectHighlight && !isSecondHop;

              const dx = tPos.wx - sPos.wx;
              const dy = tPos.wy - sPos.wy;
              const span = Math.hypot(dx, dy);
              const arcDir = dy >= 0 ? -1 : 1;
              const lift = isCross
                ? arcDir * Math.min(138, span * 0.14 + 44)
                : -Math.min(72, Math.abs(dx) * 0.1 + 32);

              const cx1 = sPos.wx + dx * 0.34;
              const cy1 = sPos.wy + dy * 0.18 + lift;
              const cx2 = sPos.wx + dx * 0.68;
              const cy2 = tPos.wy - dy * 0.18 + lift;
              const pathD = `M ${sPos.wx} ${sPos.wy} C ${cx1} ${cy1}, ${cx2} ${cy2}, ${tPos.wx} ${tPos.wy}`;

              const midX =
                0.125 * sPos.wx + 0.375 * cx1 + 0.375 * cx2 + 0.125 * tPos.wx;
              const midY =
                0.125 * sPos.wy + 0.375 * cy1 + 0.375 * cy2 + 0.125 * tPos.wy;

              const showLabel =
                isDirectHighlight || (lod === 'L2' && isCross && !hasSpotlight);

              const edgeOpacity = dimmed
                ? 0.08
                : isDirectHighlight
                  ? 0.96
                  : isSecondHop
                    ? 0.52
                    : isCross
                      ? isDark
                        ? 0.56
                        : 0.46
                      : isDark
                        ? 0.36
                        : 0.28;

              const isPastRecallEdge =
                pastModeNodeId !== null &&
                (edge.sourceId === pastModeNodeId ||
                  edge.targetId === pastModeNodeId);

              const edgeColor = isPastRecallEdge
                ? isDark
                  ? '#CBD5E1'
                  : '#64748B'
                : strokeColor;

              const labelWidth = Math.max(46, edge.label.length * 11.5 + 18);

              return (
                <g
                  key={edge.id}
                  data-canvas-interactive="true"
                  onMouseEnter={() => setHoveredEdgeId(edge.id)}
                  onMouseLeave={() => setHoveredEdgeId(null)}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleInspectNode(edge.targetId);
                  }}
                  style={{
                    opacity: isPastRecallEdge ? 0.94 : edgeOpacity,
                    transition: 'opacity 220ms ease',
                  }}
                  className="cursor-pointer"
                >
                  <path
                    d={pathD}
                    fill="none"
                    stroke="transparent"
                    strokeWidth={18}
                  />

                  {/* Soft luminous optical halo underlay for spotlighted edges */}
                  {(isDirectHighlight || isPastRecallEdge) && (
                    <path
                      d={pathD}
                      fill="none"
                      stroke={edgeColor}
                      strokeWidth={6}
                      strokeOpacity={isDark ? 0.2 : 0.14}
                      strokeLinecap="round"
                    />
                  )}

                  <path
                    d={pathD}
                    fill="none"
                    stroke={edgeColor}
                    strokeWidth={
                      isDirectHighlight || isPastRecallEdge
                        ? 1.9
                        : isSecondHop
                          ? 1.3
                          : 1.05
                    }
                    strokeDasharray={
                      isCross ? '5 4' : isTension ? '2 3' : undefined
                    }
                    markerEnd={
                      isCross
                        ? 'url(#bridge-arrow-cross)'
                        : isTension
                          ? 'url(#bridge-arrow-tension)'
                          : 'url(#bridge-arrow-evo)'
                    }
                  />

                  {/* Animated optical pulse flowing along highlighted or past-recall edges */}
                  {(isDirectHighlight || isPastRecallEdge) && (
                    <path
                      d={pathD}
                      fill="none"
                      stroke={isPastRecallEdge ? '#E2E8F0' : '#FFFFFF'}
                      strokeOpacity={isDark ? 0.72 : 0.65}
                      strokeWidth={1.6}
                      strokeDasharray="6 30"
                      strokeLinecap="round"
                      className="canvas-edge-pulse pointer-events-none"
                    />
                  )}

                  {/* Translucent Rounded Glass Label Chip */}
                  {(showLabel || isPastRecallEdge) && (
                    <g className="pointer-events-none">
                      <rect
                        x={midX - labelWidth / 2}
                        y={midY - 19}
                        width={labelWidth}
                        height={19}
                        rx={9.5}
                        fill={
                          isDark
                            ? 'rgba(15, 15, 21, 0.88)'
                            : 'rgba(255, 253, 248, 0.92)'
                        }
                        stroke={edgeColor}
                        strokeOpacity={isDark ? 0.35 : 0.28}
                        strokeWidth={0.9}
                      />
                      <text
                        x={midX}
                        y={midY - 6.2}
                        textAnchor="middle"
                        fill={
                          isPastRecallEdge
                            ? isDark
                              ? '#E2E8F0'
                              : '#334155'
                            : isCross
                              ? isDark
                                ? '#F2B097'
                                : '#8A452A'
                              : isTension
                                ? isDark
                                  ? '#DDD6FE'
                                  : '#463E5E'
                                : isDark
                                  ? '#BFDBFE'
                                  : '#1F3A5F'
                        }
                        fontSize="10"
                        fontWeight="600"
                        fontFamily="Plus Jakarta Sans, PingFang SC, sans-serif"
                      >
                        {edge.label}
                      </text>
                    </g>
                  )}
                </g>
              );
            })}
          </svg>

          {/* Collision-Free Physical Curatorial Specimens (with generous overscan culling) */}
          {displayedNodes.map((node) => {
            const layout = specimenLayoutMap.get(node.id);
            const specimen = specimenMap.get(node.id);
            if (!layout || !specimen) return null;

            const isSelected = selectedNodeId === node.id;
            const isHovered = hoveredNodeId === node.id;
            const isConnectedToActive =
              connectedNodeIds.has(node.id) || secondHopNodeIds.has(node.id);
            const isFocusTarget =
              focusHighlight?.nodeId === node.id || voiceCuedNodeId === node.id;

            const overscan = 620 / camera.zoom;
            const viewMinX = -camera.x / camera.zoom - overscan;
            const viewMaxX = (viewportSize.width - camera.x) / camera.zoom + overscan;
            const viewMinY = -camera.y / camera.zoom - overscan;
            const viewMaxY = (viewportSize.height - camera.y) / camera.zoom + overscan;
            const inViewport =
              layout.cardX >= viewMinX &&
              layout.cardX <= viewMaxX &&
              layout.cardY >= viewMinY &&
              layout.cardY <= viewMaxY;

            if (
              !inViewport &&
              !isSelected &&
              !isHovered &&
              !isConnectedToActive &&
              !isFocusTarget
            ) {
              return null;
            }

            const trackId = node.themeTrackId || DOMAIN_TO_TRACK[node.domain];
            const trackAccent =
              CANVAS_THEME_TRACKS.find((t) => t.id === trackId)?.accentHex ||
              DOMAIN_META[node.domain]?.accent ||
              '#141413';

            const nodeQuestion = CANVAS_OPEN_QUESTIONS.find(
              (q) => q.nodeId === node.id
            );
            const cognitiveShift =
              CANVAS_COGNITIVE_SHIFTS.find((cs) => cs.nodeId === node.id) || null;

            const dimmedBySpotlight = hasSpotlight && !isConnectedToActive;
            const isFadedAtL0 = lod === 'L0' && !node.isCoreL0;
            const highlightSnippet =
              focusHighlight?.nodeId === node.id
                ? focusHighlight.snippet
                : undefined;

            return (
              <GallerySpecimen
                key={node.id}
                node={node}
                specimen={specimen}
                dateTag={layout.dateTag}
                accentHex={trackAccent}
                theme={theme}
                lod={lod}
                pinX={layout.pinX}
                pinY={layout.pinY}
                cardX={layout.cardX}
                cardY={layout.cardY}
                boxW={layout.boxW}
                boxH={layout.boxH}
                isSelected={isSelected}
                isHovered={isHovered}
                isConnectedToActive={isConnectedToActive}
                isFadedAtL0={isFadedAtL0}
                dimmedBySpotlight={dimmedBySpotlight}
                hasOpenQuestion={Boolean(nodeQuestion)}
                openQuestionText={nodeQuestion?.question}
                cognitiveShift={cognitiveShift}
                highlightSnippet={highlightSnippet}
                onHoverChange={(hovered) =>
                  setHoveredNodeId(hovered ? node.id : null)
                }
                onInspectNode={handleInspectNode}
                onOpenQuestion={handleOpenQuestionForNode}
                onJumpToWandering={onJumpToWandering}
                onOpenNote={onOpenNoteFromCanvas}
                onShiftModeChange={(nodeId, mode) => {
                  setPastModeNodeId((cur) => {
                    if (mode === 'then') return nodeId;
                    return cur === nodeId ? null : cur;
                  });
                }}
              />
            );
          })}
        </div>

        {/* ====================================================================
            MINIMAL FLOATING CAPSULE 1 (BOTTOM-LEFT):
            主题筛选 · 开放追问 · 7 天回访
            ==================================================================== */}
        <div
          data-canvas-interactive="true"
          className="absolute bottom-5 left-5 z-20 flex flex-col items-start gap-2.5"
        >
          <AnimatePresence>
            {leftPopover === 'filter' && (
              <motion.div
                initial={{ opacity: 0, y: 8, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 6, scale: 0.98 }}
                transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                className="w-[272px] rounded-xl bg-[#FAF7F0]/95 dark:bg-[#111116]/95 backdrop-blur-xl border border-[#141413]/14 dark:border-white/[0.11] shadow-[0_18px_42px_-16px_rgba(20,20,19,0.22)] dark:shadow-[0_24px_56px_-14px_rgba(0,0,0,0.85)] p-3.5"
              >
                <div className="flex items-center justify-between pb-2 border-b border-[#141413]/10 dark:border-white/[0.08]">
                  <span className="text-xs font-semibold text-[#141413] dark:text-[#F3F2EE]">
                    主题脉络筛选
                  </span>
                  <button
                    type="button"
                    onClick={() => setLeftPopover(null)}
                    className="p-0.5 rounded text-stone-400 hover:text-[#141413] dark:hover:text-white cursor-pointer"
                    aria-label="关闭筛选"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="mt-2 space-y-1">
                  <button
                    type="button"
                    onClick={() => setThemeFilter('all')}
                    className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs transition-colors cursor-pointer ${
                      themeFilter === 'all'
                        ? 'bg-[#141413] dark:bg-[#F3F2EE] text-[#FAF7F0] dark:text-[#0B0B0E] font-medium'
                        : 'text-stone-700 dark:text-zinc-300 hover:bg-stone-900/5 dark:hover:bg-white/[0.06]'
                    }`}
                  >
                    <span>全部主题脉络</span>
                    <span className="font-mono-tabular text-[11px] opacity-75">
                      {nodes.length}
                    </span>
                  </button>

                  {CANVAS_THEME_TRACKS.map((track) => {
                    const count = nodes.filter(
                      (n) => (n.themeTrackId || DOMAIN_TO_TRACK[n.domain]) === track.id
                    ).length;
                    const active = themeFilter === track.id;
                    return (
                      <button
                        key={track.id}
                        type="button"
                        onClick={() => {
                          setThemeFilter(track.id);
                          const river = SCROLL_RIVERS[track.id];
                          if (river) {
                            flyToWorldPoint(4120, river.baseY, 0.86);
                          }
                        }}
                        className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#141413] dark:bg-[#F3F2EE] text-[#FAF7F0] dark:text-[#0B0B0E] font-medium'
                            : 'text-stone-700 dark:text-zinc-300 hover:bg-stone-900/5 dark:hover:bg-white/[0.06]'
                        }`}
                      >
                        <span className="flex items-center gap-2 truncate">
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: track.accentHex }}
                          />
                          <span className="truncate">{track.title}</span>
                        </span>
                        <span className="font-mono-tabular text-[11px] opacity-75">
                          {count}
                        </span>
                      </button>
                    );
                  })}
                </div>

                <div className="mt-2.5 pt-2.5 border-t border-[#141413]/10 dark:border-white/[0.08]">
                  <button
                    type="button"
                    onClick={() => setOnlyOpenQuestions((prev) => !prev)}
                    className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs transition-colors cursor-pointer ${
                      onlyOpenQuestions
                        ? 'bg-[#B85435]/12 dark:bg-[#D97757]/18 text-[#8A452A] dark:text-[#E89373] font-medium'
                        : 'text-stone-600 dark:text-zinc-400 hover:bg-stone-900/5 dark:hover:bg-white/[0.06]'
                    }`}
                  >
                    <span>只看含开放追问节点</span>
                    <span className="font-mono-tabular text-[11px]">
                      {onlyOpenQuestions ? '已开启' : '全部'}
                    </span>
                  </button>
                </div>
              </motion.div>
            )}

            {leftPopover === 'questions' && (
              <motion.div
                initial={{ opacity: 0, y: 8, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 6, scale: 0.98 }}
                transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                className="w-[340px] max-w-[calc(100vw-40px)] rounded-xl bg-[#FAF7F0]/95 dark:bg-[#111116]/95 backdrop-blur-xl border border-[#141413]/14 dark:border-white/[0.11] shadow-[0_18px_42px_-16px_rgba(20,20,19,0.22)] dark:shadow-[0_24px_56px_-14px_rgba(0,0,0,0.85)] p-4"
              >
                <div className="flex items-center justify-between pb-2.5 border-b border-[#141413]/10 dark:border-white/[0.08]">
                  <span className="text-xs font-semibold text-[#141413] dark:text-[#F3F2EE]">
                    开放追问 · {filteredQuestions.length}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setLeftPopover(null);
                        setDrawerTab('questions');
                        setDrawerOpen(true);
                      }}
                      className="text-[11px] text-[#B85435] dark:text-[#E28564] hover:underline cursor-pointer"
                    >
                      在右侧展开
                    </button>
                    <button
                      type="button"
                      onClick={() => setLeftPopover(null)}
                      className="p-0.5 rounded text-stone-400 hover:text-[#141413] dark:hover:text-white cursor-pointer"
                      aria-label="关闭开放问题"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="mt-1 divide-y divide-[#141413]/8 dark:divide-white/[0.06] max-h-[280px] overflow-y-auto">
                  {filteredQuestions.map((oq) => (
                    <div key={oq.id} className="py-2.5 first:pt-2 last:pb-0.5">
                      <button
                        type="button"
                        onClick={() => handleResumeQuestionWandering(oq)}
                        className="w-full text-left group cursor-pointer"
                      >
                        <div className="font-display text-[13.5px] font-medium text-[#141413] dark:text-[#F3F2EE] group-hover:text-[#B85435] dark:group-hover:text-[#E28564] leading-snug transition-colors">
                          {oq.question}
                        </div>
                        <div className="mt-1 flex items-center justify-between text-[10.5px] text-stone-500 dark:text-zinc-400">
                          <span className="font-mono-tabular">
                            {oq.sourceThreadLabel} · {oq.dateLabel}
                          </span>
                          <span className="text-[#141413] dark:text-zinc-200 group-hover:underline">
                            回线程 →
                          </span>
                        </div>
                      </button>

                      {oq.nodeId && (
                        <button
                          type="button"
                          onClick={() => {
                            const layout = specimenLayoutMap.get(oq.nodeId!);
                            const pos = nodePositionMap.get(oq.nodeId!);
                            onSelectNode?.(oq.nodeId!);
                            if (layout) {
                              flyToWorldPoint(
                                layout.cardX,
                                (layout.cardY + layout.pinY) * 0.5,
                                0.96
                              );
                            } else if (pos) {
                              flyToWorldPoint(pos.wx, pos.wy, 0.96);
                            }
                            setLeftPopover(null);
                          }}
                          className="mt-1 inline-flex items-center gap-1 text-[10.5px] text-stone-500 dark:text-zinc-400 hover:text-[#141413] dark:hover:text-white cursor-pointer"
                        >
                          <Crosshair className="w-3 h-3" />
                          <span>飞镜定位展品</span>
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </motion.div>
            )}

            {leftPopover === 'return' && !returnHintDismissed && (
              <motion.div
                initial={{ opacity: 0, y: 8, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 6, scale: 0.98 }}
                transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                className="w-[308px] rounded-xl bg-[#FAF7F0]/95 dark:bg-[#111116]/95 backdrop-blur-xl border border-[#141413]/14 dark:border-white/[0.11] shadow-[0_18px_42px_-16px_rgba(20,20,19,0.22)] dark:shadow-[0_24px_56px_-14px_rgba(0,0,0,0.85)] p-4"
              >
                <div className="flex items-center justify-between pb-2 border-b border-[#141413]/10 dark:border-white/[0.08]">
                  <span className="font-mono-tabular text-[11px] font-medium text-[#8A452A] dark:text-[#E28564]">
                    {CANVAS_RETURN_DIFF.awayLabel}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setReturnHintDismissed(true);
                      setLeftPopover(null);
                    }}
                    className="text-[10.5px] text-stone-400 dark:text-zinc-500 hover:text-stone-700 dark:hover:text-zinc-300 cursor-pointer"
                  >
                    不再提示
                  </button>
                </div>
                <p className="mt-2.5 text-xs text-[#141413] dark:text-zinc-100 leading-relaxed">
                  {CANVAS_RETURN_DIFF.leftBehind}
                </p>
                <p className="mt-1 text-[11px] text-stone-500 dark:text-zinc-400 leading-relaxed">
                  {CANVAS_RETURN_DIFF.changes}
                </p>
                <div className="mt-3 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const layout = specimenLayoutMap.get(CANVAS_RETURN_DIFF.focusNodeId);
                      const pos = nodePositionMap.get(CANVAS_RETURN_DIFF.focusNodeId);
                      onSelectNode?.(CANVAS_RETURN_DIFF.focusNodeId);
                      setLeftPopover(null);
                      if (layout) {
                        flyToWorldPoint(
                          layout.cardX,
                          (layout.cardY + layout.pinY) * 0.5,
                          0.98
                        );
                      } else if (pos) {
                        flyToWorldPoint(pos.wx, pos.wy, 0.98);
                      }
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-[#141413] dark:bg-[#F3F2EE] text-[#FAF7F0] dark:text-[#0B0B0E] text-[11px] font-medium hover:bg-[#2A2926] dark:hover:bg-white transition-colors cursor-pointer"
                  >
                    定位展品
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const focusNode = nodeMap.get(CANVAS_RETURN_DIFF.focusNodeId);
                      if (focusNode) onJumpToWandering(focusNode);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] text-stone-700 dark:text-zinc-300 hover:bg-stone-900/6 dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
                  >
                    <Compass className="w-3 h-3" />
                    <span>{CANVAS_RETURN_DIFF.resumeLabel}</span>
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Bottom-Left Compact Frosted Capsule */}
          <div
            ref={leftCapsuleJelly.ref}
            {...leftCapsuleJelly.handlers}
            className="liquid-glass-surface jelly-optical-shell relative overflow-hidden flex items-center gap-1 rounded-full px-2 py-1.5 will-change-transform"
          >
            <span aria-hidden="true" className="jelly-fresnel-rim" />
            <span aria-hidden="true" className="jelly-chromatic-rim" />
            <span aria-hidden="true" className="jelly-caustic-sheen" />
            <button
              type="button"
              onClick={() => {
                leftCapsuleJelly.triggerPulse(0.85);
                setLeftPopover((prev) => (prev === 'filter' ? null : 'filter'));
              }}
              className={`relative z-[1] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                leftPopover === 'filter' || themeFilter !== 'all' || onlyOpenQuestions
                  ? 'bg-[#141413] dark:bg-[#F3F2EE] text-[#FAF7F0] dark:text-[#0B0B0E]'
                  : 'text-stone-700 dark:text-zinc-300 hover:text-[#141413] dark:hover:text-white hover:bg-stone-900/5 dark:hover:bg-white/[0.06]'
              }`}
            >
              <Filter className="w-3.5 h-3.5" />
              <span>{activeTrackLabel}</span>
            </button>

            <span className="relative z-[1] h-3.5 w-px bg-[#141413]/10 dark:bg-white/[0.1]" aria-hidden="true" />

            <button
              type="button"
              onClick={() => {
                leftCapsuleJelly.triggerPulse(0.85);
                setLeftPopover((prev) =>
                  prev === 'questions' ? null : 'questions'
                );
              }}
              className={`relative z-[1] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                leftPopover === 'questions'
                  ? 'bg-[#B85435] dark:bg-[#D97757] text-white'
                  : 'text-stone-700 dark:text-zinc-300 hover:text-[#141413] dark:hover:text-white hover:bg-stone-900/5 dark:hover:bg-white/[0.06]'
              }`}
            >
              <HelpCircle className={`w-3.5 h-3.5 ${leftPopover === 'questions' ? 'text-white' : 'text-[#B85435] dark:text-[#E28564]'}`} />
              <span
                className={
                  leftPopover === 'questions' ? 'text-white' : undefined
                }
              >
                开放追问 · {filteredQuestions.length}
              </span>
            </button>

            {!returnHintDismissed && (
              <>
                <span className="relative z-[1] h-3.5 w-px bg-[#141413]/10 dark:bg-white/[0.1]" aria-hidden="true" />
                <button
                  type="button"
                  onClick={() => {
                    leftCapsuleJelly.triggerPulse(0.85);
                    setLeftPopover((prev) =>
                      prev === 'return' ? null : 'return'
                    );
                  }}
                  className={`relative z-[1] inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    leftPopover === 'return'
                      ? 'bg-stone-900/10 dark:bg-white/[0.12] text-[#141413] dark:text-white font-medium'
                      : 'text-stone-500 dark:text-zinc-400 hover:text-[#141413] dark:hover:text-white hover:bg-stone-900/5 dark:hover:bg-white/[0.06]'
                  }`}
                >
                  <History className="w-3.5 h-3.5" />
                  <span>7 天回访</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* ====================================================================
            MINIMAL FLOATING CAPSULE 2 (BOTTOM-RIGHT):
            ← X/Y → · 全貌/展陈/深读 · - 84% + · 适应全卷 · Braided Mini-Map
            ==================================================================== */}
        <div
          data-canvas-interactive="true"
          className={`absolute bottom-5 z-20 flex flex-col items-end gap-2.5 transition-[right] duration-200 ${
            drawerOpen ? 'right-5 md:right-[440px]' : 'right-5'
          }`}
        >
          <AnimatePresence>
            {miniMapOpen && (
              <motion.div
                initial={{ opacity: 0, y: 8, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 6, scale: 0.98 }}
                transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                className="rounded-xl bg-[#FAF7F0]/95 dark:bg-[#111116]/95 backdrop-blur-xl border border-[#141413]/14 dark:border-white/[0.11] shadow-[0_18px_42px_-16px_rgba(20,20,19,0.22)] dark:shadow-[0_24px_56px_-14px_rgba(0,0,0,0.85)] p-2.5"
              >
                <div className="flex items-center justify-between mb-1.5 px-0.5 text-[10px] font-mono-tabular text-stone-500 dark:text-zinc-400">
                  <span>长卷空间缩略图 · 点击定位</span>
                  <span>
                    {Math.round(SCROLL_WORLD.width)} × {SCROLL_WORLD.height}
                  </span>
                </div>
                <svg
                  width={264}
                  height={73}
                  viewBox={`0 0 ${SCROLL_WORLD.width} ${SCROLL_WORLD.height}`}
                  onClick={(e) => {
                    const rect = e.currentTarget.getBoundingClientRect();
                    const relX = clamp((e.clientX - rect.left) / rect.width, 0, 1);
                    const relY = clamp((e.clientY - rect.top) / rect.height, 0, 1);
                    flyToWorldPoint(
                      relX * SCROLL_WORLD.width,
                      relY * SCROLL_WORLD.height
                    );
                  }}
                  className="rounded-md bg-[#EFE8DA] dark:bg-[#08080B] border border-[#141413]/12 dark:border-white/[0.1] cursor-crosshair block"
                >
                  {BRAID_DRAW_ORDER.map((trackId) => {
                    const track = CANVAS_THEME_TRACKS.find((t) => t.id === trackId);
                    const river = SCROLL_RIVERS[trackId];
                    if (!track || !river) return null;
                    return (
                      <path
                        key={`mini-${track.id}`}
                        d={river.centerPath}
                        fill="none"
                        stroke={track.accentHex}
                        strokeWidth={44}
                        strokeOpacity={isDark ? 0.68 : 0.52}
                      />
                    );
                  })}
                  {visibleNodes
                    .filter((n) => Boolean(n.isCoreL0) || n.id === selectedNodeId)
                    .map((n) => {
                      const pos = nodePositionMap.get(n.id);
                      if (!pos) return null;
                      const isSel = selectedNodeId === n.id;
                      return (
                        <circle
                          key={`mini-dot-${n.id}`}
                          cx={pos.wx}
                          cy={pos.wy}
                          r={isSel ? 95 : 64}
                          fill={
                            isSel
                              ? isDark
                                ? '#E28564'
                                : '#B85435'
                              : isDark
                                ? '#F3F2EE'
                                : '#141413'
                          }
                          fillOpacity={isSel ? 1 : 0.9}
                        />
                      );
                    })}
                  <rect
                    x={-camera.x / camera.zoom}
                    y={-camera.y / camera.zoom}
                    width={viewportSize.width / camera.zoom}
                    height={viewportSize.height / camera.zoom}
                    fill={isDark ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.22)'}
                    stroke={isDark ? '#F3F2EE' : '#141413'}
                    strokeWidth={36}
                  />
                </svg>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Bottom-Right Compact Frosted Capsule */}
          <div
            ref={rightCapsuleJelly.ref}
            {...rightCapsuleJelly.handlers}
            className="liquid-glass-surface jelly-optical-shell relative overflow-hidden flex items-center gap-1 rounded-full px-2 py-1.5 will-change-transform"
          >
            <span aria-hidden="true" className="jelly-fresnel-rim" />
            <span aria-hidden="true" className="jelly-chromatic-rim" />
            <span aria-hidden="true" className="jelly-caustic-sheen" />
            <div className="relative z-[1] flex items-center gap-0.5">
              <button
                type="button"
                onClick={() => {
                  rightCapsuleJelly.triggerPulse(0.75);
                  handleStepChronological(-1, false);
                }}
                title="上一个时间展品 (←)"
                aria-label="上一个时间展品"
                className="p-1 rounded-full text-stone-600 dark:text-zinc-400 hover:text-[#141413] dark:hover:text-white hover:bg-stone-900/6 dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <span className="font-mono-tabular text-[11px] text-stone-600 dark:text-zinc-300 px-1 whitespace-nowrap">
                {displayedNodes.length > 0
                  ? `${activeNodeIndex + 1}/${displayedNodes.length}`
                  : '0/0'}
              </span>
              <button
                type="button"
                onClick={() => {
                  rightCapsuleJelly.triggerPulse(0.75);
                  handleStepChronological(1, false);
                }}
                title="下一个时间展品 (→)"
                aria-label="下一个时间展品"
                className="p-1 rounded-full text-stone-600 dark:text-zinc-400 hover:text-[#141413] dark:hover:text-white hover:bg-stone-900/6 dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <span className="relative z-[1] h-3.5 w-px bg-[#141413]/10 dark:bg-white/[0.1] mx-0.5" aria-hidden="true" />

            <div className="relative z-[1] flex items-center gap-0.5" role="group" aria-label="信息密度视图">
              {(
                [
                  { id: 'L0', label: '全貌', zoom: 0.52 },
                  { id: 'L1', label: '展陈', zoom: 0.88 },
                  { id: 'L2', label: '深读', zoom: 1.26 },
                ] as const
              ).map((item) => {
                const active = lod === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      rightCapsuleJelly.triggerPulse(0.95);
                      const cx = viewportSize.width / 2;
                      const cy = viewportSize.height / 2;
                      const worldCenterX = (cx - cameraRef.current.x) / cameraRef.current.zoom;
                      const worldCenterY = (cy - cameraRef.current.y) / cameraRef.current.zoom;
                      animateCameraTo({
                        zoom: item.zoom,
                        x: cx - worldCenterX * item.zoom,
                        y: cy - worldCenterY * item.zoom,
                      });
                    }}
                    className={`px-2 py-1 rounded-full text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-[#141413] dark:bg-[#F3F2EE] text-[#FAF7F0] dark:text-[#0B0B0E]'
                        : 'text-stone-600 dark:text-zinc-400 hover:text-[#141413] dark:hover:text-white hover:bg-stone-900/5 dark:hover:bg-white/[0.06]'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>

            <span className="relative z-[1] h-3.5 w-px bg-[#141413]/10 dark:bg-white/[0.1] mx-0.5" aria-hidden="true" />

            <div className="relative z-[1] flex items-center gap-0.5">
              <button
                type="button"
                onClick={() => {
                  rightCapsuleJelly.triggerPulse(0.65);
                  zoomAtPoint(
                    cameraRef.current.zoom - 0.14,
                    viewportSize.width / 2,
                    viewportSize.height / 2
                  );
                }}
                title="缩小"
                aria-label="缩小画布"
                className="p-1 rounded-full text-stone-600 dark:text-zinc-400 hover:text-[#141413] dark:hover:text-white hover:bg-stone-900/6 dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
              <span className="font-mono-tabular text-[11px] text-stone-600 dark:text-zinc-300 min-w-[36px] text-center">
                {zoomPercent}%
              </span>
              <button
                type="button"
                onClick={() => {
                  rightCapsuleJelly.triggerPulse(0.65);
                  zoomAtPoint(
                    cameraRef.current.zoom + 0.14,
                    viewportSize.width / 2,
                    viewportSize.height / 2
                  );
                }}
                title="放大"
                aria-label="放大画布"
                className="p-1 rounded-full text-stone-600 dark:text-zinc-400 hover:text-[#141413] dark:hover:text-white hover:bg-stone-900/6 dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                rightCapsuleJelly.triggerPulse(0.85);
                fitFullScroll();
              }}
              title="适应全卷 (快捷键 0)"
              aria-label="适应全卷"
              className="relative z-[1] p-1.5 rounded-full text-stone-600 dark:text-zinc-400 hover:text-[#141413] dark:hover:text-white hover:bg-stone-900/6 dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() => {
                rightCapsuleJelly.triggerPulse(0.85);
                setMiniMapOpen((prev) => !prev);
              }}
              title="展开长卷缩略导航"
              aria-label="切换长卷缩略导航"
              className={`relative z-[1] p-1.5 rounded-full transition-colors cursor-pointer ${
                miniMapOpen
                  ? 'bg-[#141413] dark:bg-[#F3F2EE] text-[#FAF7F0] dark:text-[#0B0B0E]'
                  : 'text-stone-600 dark:text-zinc-400 hover:text-[#141413] dark:hover:text-white hover:bg-stone-900/6 dark:hover:bg-white/[0.06]'
              }`}
            >
              <MapIcon className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* On-Demand L3 Curatorial Drawer */}
      <CuratorialDrawer
        open={drawerOpen}
        activeTab={drawerTab}
        onTabChange={setDrawerTab}
        onClose={() => setDrawerOpen(false)}
        rightDrawerOpen={rightDrawerOpen}
        activeNode={activeNode}
        activeNodeIndex={activeNodeIndex}
        totalNodesCount={displayedNodes.length}
        onStepChronological={(delta) => handleStepChronological(delta, true)}
        evidenceSlices={activeEvidenceSlices}
        cognitiveShift={activeCognitiveShift}
        nodeEdges={activeNodeEdges}
        nodeMap={nodeMap}
        openQuestions={filteredQuestions}
        onInspectPeerNode={(peerId) => handleInspectNode(peerId)}
        onFocusQuestionNode={(nodeId) => {
          onSelectNode?.(nodeId);
          setDrawerTab('evidence');
          const layout = specimenLayoutMap.get(nodeId);
          const pos = nodePositionMap.get(nodeId);
          if (layout) {
            flyToWorldPoint(layout.cardX, (layout.cardY + layout.pinY) * 0.5, 0.98);
          } else if (pos) {
            flyToWorldPoint(pos.wx, pos.wy, 0.98);
          }
        }}
        onJumpToWandering={onJumpToWandering}
        onResumeQuestionWandering={handleResumeQuestionWandering}
        onOpenNoteFromCanvas={onOpenNoteFromCanvas}
      />
    </div>
  );
};
