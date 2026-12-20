import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Maximize2, Minus, Plus } from 'lucide-react';
import type {
  CanvasEdge,
  CanvasNode,
  CanvasThemeTrackId,
} from '../../data/canvasGraph';
import {
  TRAJECTORY_BRANCHES,
  TRAJECTORY_MONTH_TICKS,
  TRAJECTORY_TRACKS,
  TRAJECTORY_WORLD,
  TRAJECTORY_ZOOM_BOUNDS,
  buildTrajectoryEdges,
  buildTrajectoryNodePlacements,
  computeSemanticZoomVisuals,
} from '../../data/trajectoryTopology';
import type { AgentTone, ThemeMode } from '../onboarding/LeftRail';

export interface CanvasViewProps {
  nodes: CanvasNode[];
  edges: CanvasEdge[];
  agentTone: AgentTone;
  theme?: ThemeMode;
  onJumpToWandering: (node: CanvasNode) => void;
  onOpenNoteFromCanvas?: (node: CanvasNode) => void;
  selectedNodeId?: string | null;
  /** Open extension hook: fired when a node is selected/cleared (for upcoming detail page). */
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

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function applyZoomVisualVars(el: HTMLDivElement | null, zoom: number) {
  if (!el) return;
  const v = computeSemanticZoomVisuals(zoom);
  const s = el.style;
  s.setProperty('--traj-primary-w', `${v.primaryWorldW.toFixed(2)}px`);
  s.setProperty('--traj-fm-w', `${(v.primaryWorldW * 0.4).toFixed(2)}px`);
  s.setProperty('--traj-sub-w', `${(v.primaryWorldW * 0.28).toFixed(2)}px`);
  s.setProperty('--traj-edge-w', `${Math.max(1.2, Math.min(4.6, 2.2 / zoom)).toFixed(2)}px`);
  s.setProperty('--traj-op-l0', v.opL0Label.toFixed(3));
  s.setProperty('--traj-fs-l0', `${v.fontL0World.toFixed(1)}px`);
  s.setProperty('--traj-op-l1', v.opL1Label.toFixed(3));
  s.setProperty('--traj-fs-l1', `${v.fontL1World.toFixed(1)}px`);
  s.setProperty('--traj-op-l2', v.opL2Label.toFixed(3));
  s.setProperty('--traj-fs-l2', `${v.fontL2World.toFixed(1)}px`);
  s.setProperty('--traj-op-fm', v.opForkMerge.toFixed(3));
  s.setProperty('--traj-op-sub', v.opSubstreams.toFixed(3));
  s.setProperty('--traj-op-dot', v.opNodeDot.toFixed(3));
  s.setProperty('--traj-op-title', v.opNodeTitle.toFixed(3));
  s.setProperty('--traj-inv-scale', v.invScale.toFixed(4));
  s.setProperty('--traj-dot-scale', v.dotScale.toFixed(3));
  s.setProperty('--traj-tick-fs', `${Math.min(76, 11.5 / zoom).toFixed(1)}px`);
}

export const CanvasView: React.FC<CanvasViewProps> = ({
  nodes,
  edges,
  theme = 'dark',
  selectedNodeId = null,
  onSelectNode,
  rightDrawerOpen = false,
  focusHighlight = null,
  voiceCueTargetId = null,
  voiceFocusSignal = null,
}) => {
  const isDark = theme === 'dark';
  const canvasBgHex = isDark ? '#070709' : '#F4F2EC';
  const inkHex = isDark ? '#F1EFEA' : '#181715';
  const mutedInkHex = isDark ? 'rgba(241, 239, 234, 0.56)' : 'rgba(24, 23, 21, 0.52)';

  const viewportRef = useRef<HTMLDivElement | null>(null);
  const worldRef = useRef<HTMLDivElement | null>(null);
  const zoomReadoutRef = useRef<HTMLSpanElement | null>(null);
  const flyRafRef = useRef<number | null>(null);
  const inertiaRafRef = useRef<number | null>(null);
  const settleTimerRef = useRef<number | null>(null);
  const hasInitializedCameraRef = useRef(false);

  const [viewportSize, setViewportSize] = useState({ width: 1280, height: 780 });
  const [camera, setCamera] = useState<CameraState>({
    x: 40,
    y: 40,
    zoom: 0.22,
  });
  const cameraRef = useRef<CameraState>(camera);
  const [isDragging, setIsDragging] = useState(false);
  const [trackFilter, setTrackFilter] = useState<'all' | CanvasThemeTrackId>('all');
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);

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

  const stopAnimations = useCallback(() => {
    if (flyRafRef.current) {
      cancelAnimationFrame(flyRafRef.current);
      flyRafRef.current = null;
    }
    if (inertiaRafRef.current) {
      cancelAnimationFrame(inertiaRafRef.current);
      inertiaRafRef.current = null;
    }
    if (settleTimerRef.current) {
      window.clearTimeout(settleTimerRef.current);
      settleTimerRef.current = null;
    }
  }, []);

  useEffect(() => () => stopAnimations(), [stopAnimations]);

  // Direct DOM camera & continuous semantic-zoom update (zero React re-renders per frame)
  const applyWorldTransform = useCallback((cam: CameraState) => {
    cameraRef.current = cam;
    const el = worldRef.current;
    if (el) {
      el.style.transform = `translate3d(${cam.x}px, ${cam.y}px, 0) scale(${cam.zoom})`;
      applyZoomVisualVars(el, cam.zoom);
    }
    if (zoomReadoutRef.current) {
      zoomReadoutRef.current.textContent = `${Math.round(cam.zoom * 100)}%`;
    }
  }, []);

  useEffect(() => {
    applyWorldTransform(camera);
  }, [applyWorldTransform, camera]);

  const scheduleCameraCommit = useCallback((delayMs = 110) => {
    if (settleTimerRef.current) {
      window.clearTimeout(settleTimerRef.current);
    }
    settleTimerRef.current = window.setTimeout(() => {
      settleTimerRef.current = null;
      setCamera({ ...cameraRef.current });
    }, delayMs);
  }, []);

  // Measure viewport cleanly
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
      const zoom = clamp(next.zoom, TRAJECTORY_ZOOM_BOUNDS.min, TRAJECTORY_ZOOM_BOUNDS.max);
      const { width, height } = viewportSize;
      const worldW = TRAJECTORY_WORLD.width * zoom;
      const worldH = TRAJECTORY_WORLD.height * zoom;
      const centerX = (width - worldW) * 0.5;
      const centerY = (height - worldH) * 0.5;

      const minX = Math.min(width * 0.3, width - worldW - 80, centerX - 160);
      const maxX = Math.max(width * 0.3, 80, centerX + 160);
      const minY = Math.min(height * 0.28, height - worldH - 80, centerY - 140);
      const maxY = Math.max(height * 0.28, 80, centerY + 140);

      return {
        x: clamp(next.x, minX, maxX),
        y: clamp(next.y, minY, maxY),
        zoom,
      };
    },
    [viewportSize]
  );

  const animateCameraTo = useCallback(
    (target: CameraState, durationMs = 420) => {
      stopAnimations();
      const clampedTarget = clampCamera(target);
      if (prefersReducedMotion() || durationMs <= 0) {
        applyWorldTransform(clampedTarget);
        setCamera(clampedTarget);
        return;
      }

      const start = { ...cameraRef.current };
      const startTime = performance.now();

      const tick = (now: number) => {
        const t = Math.min(1, (now - startTime) / durationMs);
        const eased = 1 - Math.pow(1 - t, 3.2);
        const nextCam: CameraState = {
          x: start.x + (clampedTarget.x - start.x) * eased,
          y: start.y + (clampedTarget.y - start.y) * eased,
          zoom: start.zoom + (clampedTarget.zoom - start.zoom) * eased,
        };
        applyWorldTransform(nextCam);
        if (t < 1) {
          flyRafRef.current = requestAnimationFrame(tick);
        } else {
          flyRafRef.current = null;
          setCamera(clampedTarget);
        }
      };

      flyRafRef.current = requestAnimationFrame(tick);
    },
    [applyWorldTransform, clampCamera, stopAnimations]
  );

  const zoomAtPoint = useCallback(
    (nextZoomRaw: number, screenX: number, screenY: number) => {
      stopAnimations();
      const prev = cameraRef.current;
      const nextZoom = clamp(
        nextZoomRaw,
        TRAJECTORY_ZOOM_BOUNDS.min,
        TRAJECTORY_ZOOM_BOUNDS.max
      );
      const worldX = (screenX - prev.x) / prev.zoom;
      const worldY = (screenY - prev.y) / prev.zoom;
      const nextCam = clampCamera({
        zoom: nextZoom,
        x: screenX - worldX * nextZoom,
        y: screenY - worldY * nextZoom,
      });
      applyWorldTransform(nextCam);
      scheduleCameraCommit(95);
    },
    [applyWorldTransform, clampCamera, scheduleCameraCommit, stopAnimations]
  );

  const computeOverviewCamera = useCallback(
    (vp: { width: number; height: number }): CameraState => {
      const fitZoom = clamp(
        Math.min(
          (vp.width - 64) / TRAJECTORY_WORLD.width,
          (vp.height - 96) / TRAJECTORY_WORLD.height
        ),
        TRAJECTORY_ZOOM_BOUNDS.min,
        0.34
      );
      return {
        x: (vp.width - TRAJECTORY_WORLD.width * fitZoom) * 0.5,
        y: (vp.height - TRAJECTORY_WORLD.height * fitZoom) * 0.5 - 8,
        zoom: fitZoom,
      };
    },
    []
  );

  const fitOverview = useCallback(() => {
    animateCameraTo(computeOverviewCamera(viewportSize), 440);
  }, [animateCameraTo, computeOverviewCamera, viewportSize]);

  const flyToWorldPoint = useCallback(
    (wx: number, wy: number, targetZoom?: number) => {
      const nextZoom = clamp(
        targetZoom ?? Math.max(cameraRef.current.zoom, 0.92),
        TRAJECTORY_ZOOM_BOUNDS.min,
        TRAJECTORY_ZOOM_BOUNDS.max
      );
      animateCameraTo({
        x: viewportSize.width * 0.5 - wx * nextZoom,
        y: viewportSize.height * 0.5 - wy * nextZoom,
        zoom: nextZoom,
      });
    },
    [animateCameraTo, viewportSize]
  );

  // Initial framing: land directly on the monumental macro overview (~110px wide matte ribbons!)
  useEffect(() => {
    if (hasInitializedCameraRef.current) return;
    if (viewportSize.width <= 120) return;
    hasInitializedCameraRef.current = true;

    const overview = computeOverviewCamera(viewportSize);
    setCamera(overview);
  }, [computeOverviewCamera, viewportSize]);

  // Precompute deterministic topology placements & resolved edge curves
  const placements = useMemo(() => buildTrajectoryNodePlacements(nodes), [nodes]);
  const placementMap = useMemo(
    () => new Map(placements.map((p) => [p.node.id, p])),
    [placements]
  );
  const resolvedEdges = useMemo(
    () => buildTrajectoryEdges(edges, placementMap),
    [edges, placementMap]
  );

  // Build adjacency tables for instant BFS upstream/downstream lineage highlighting
  const { incomingEdgesByNode, outgoingEdgesByNode } = useMemo(() => {
    const incoming = new Map<string, typeof resolvedEdges>();
    const outgoing = new Map<string, typeof resolvedEdges>();

    resolvedEdges.forEach((re) => {
      const s = re.edge.sourceId;
      const t = re.edge.targetId;
      if (!outgoing.has(s)) outgoing.set(s, []);
      outgoing.get(s)!.push(re);
      if (!incoming.has(t)) incoming.set(t, []);
      incoming.get(t)!.push(re);
    });

    return { incomingEdgesByNode: incoming, outgoingEdgesByNode: outgoing };
  }, [resolvedEdges]);

  const activeFocusNodeId = selectedNodeId || voiceCueTargetId || null;

  // Full bidirectional ancestor + descendant lineage traversal for selected node
  const lineage = useMemo(() => {
    const nodeIds = new Set<string>();
    const edgeIds = new Set<string>();
    const trackIds = new Set<CanvasThemeTrackId>();
    const branchIds = new Set<string>();

    if (!activeFocusNodeId || !placementMap.has(activeFocusNodeId)) {
      return { active: false, nodeIds, edgeIds, trackIds, branchIds };
    }

    const rootPlacement = placementMap.get(activeFocusNodeId)!;
    nodeIds.add(activeFocusNodeId);
    trackIds.add(rootPlacement.trackId);
    if (rootPlacement.branchId) branchIds.add(rootPlacement.branchId);

    // Traverse upstream (ancestors)
    const upQueue: string[] = [activeFocusNodeId];
    const upVisited = new Set<string>([activeFocusNodeId]);
    while (upQueue.length > 0) {
      const cur = upQueue.shift()!;
      const inc = incomingEdgesByNode.get(cur) ?? [];
      inc.forEach((re) => {
        edgeIds.add(re.edge.id);
        const src = re.edge.sourceId;
        nodeIds.add(src);
        const sp = placementMap.get(src);
        if (sp) {
          trackIds.add(sp.trackId);
          if (sp.branchId) branchIds.add(sp.branchId);
        }
        if (!upVisited.has(src)) {
          upVisited.add(src);
          upQueue.push(src);
        }
      });
    }

    // Traverse downstream (descendants)
    const downQueue: string[] = [activeFocusNodeId];
    const downVisited = new Set<string>([activeFocusNodeId]);
    while (downQueue.length > 0) {
      const cur = downQueue.shift()!;
      const out = outgoingEdgesByNode.get(cur) ?? [];
      out.forEach((re) => {
        edgeIds.add(re.edge.id);
        const tgt = re.edge.targetId;
        nodeIds.add(tgt);
        const tp = placementMap.get(tgt);
        if (tp) {
          trackIds.add(tp.trackId);
          if (tp.branchId) branchIds.add(tp.branchId);
        }
        if (!downVisited.has(tgt)) {
          downVisited.add(tgt);
          downQueue.push(tgt);
        }
      });
    }

    return { active: true, nodeIds, edgeIds, trackIds, branchIds };
  }, [activeFocusNodeId, incomingEdgesByNode, outgoingEdgesByNode, placementMap]);

  // Handle external provenance/voice focus requests by panning & highlighting lineage only
  useEffect(() => {
    if (!focusHighlight) return;
    const p = placementMap.get(focusHighlight.nodeId);
    onSelectNode?.(focusHighlight.nodeId);
    if (p) {
      flyToWorldPoint(p.x, p.y, Math.max(cameraRef.current.zoom, 1.0));
    }
  }, [focusHighlight, flyToWorldPoint, onSelectNode, placementMap]);

  useEffect(() => {
    if (!voiceFocusSignal) return;
    const p = placementMap.get(voiceFocusSignal.nodeId);
    onSelectNode?.(voiceFocusSignal.nodeId);
    if (p) {
      flyToWorldPoint(p.x, p.y, Math.max(cameraRef.current.zoom, 1.0));
    }
  }, [voiceFocusSignal, flyToWorldPoint, onSelectNode, placementMap]);

  // Wheel pan + smooth continuous zoom (mouse wheel & pinch zoom straight into cursor; horizontal swipe & Shift+wheel pan)
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      stopAnimations();
      const rect = el.getBoundingClientRect();
      if (e.shiftKey) {
        const prev = cameraRef.current;
        const nextCam = clampCamera({
          ...prev,
          x: prev.x - (e.deltaY || e.deltaX),
        });
        applyWorldTransform(nextCam);
        scheduleCameraCommit(110);
        return;
      }

      const isHorizontalPan =
        !e.ctrlKey &&
        !e.metaKey &&
        Math.abs(e.deltaX) > Math.abs(e.deltaY) * 1.15;

      if (isHorizontalPan) {
        const prev = cameraRef.current;
        const nextCam = clampCamera({
          ...prev,
          x: prev.x - e.deltaX,
          y: prev.y - e.deltaY,
        });
        applyWorldTransform(nextCam);
        scheduleCameraCommit(110);
      } else {
        const sensitivity = e.ctrlKey || e.metaKey ? 0.0028 : 0.0017;
        const factor = Math.exp(-e.deltaY * sensitivity);
        zoomAtPoint(
          cameraRef.current.zoom * factor,
          e.clientX - rect.left,
          e.clientY - rect.top
        );
      }
    };
    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleWheel);
  }, [applyWorldTransform, clampCamera, scheduleCameraCommit, stopAnimations, zoomAtPoint]);

  // Keyboard shortcuts: Esc clears selection, 0 fits overview, +/- zooms smoothly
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
      if (e.key === 'Escape') {
        onSelectNode?.(null);
      } else if (e.key === '0') {
        fitOverview();
      } else if (e.key === '=' || e.key === '+') {
        e.preventDefault();
        zoomAtPoint(
          cameraRef.current.zoom * 1.24,
          viewportSize.width * 0.5,
          viewportSize.height * 0.5
        );
      } else if (e.key === '-') {
        e.preventDefault();
        zoomAtPoint(
          cameraRef.current.zoom / 1.24,
          viewportSize.width * 0.5,
          viewportSize.height * 0.5
        );
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [fitOverview, onSelectNode, viewportSize.height, viewportSize.width, zoomAtPoint]);

  // Pointer drag panning + inertial glide
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    const target = e.target as HTMLElement;
    if (target.closest('[data-traj-interactive="true"]')) return;

    stopAnimations();
    setHoveredNodeId(null);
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

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag) return;

    const now = performance.now();
    const dt = Math.max(8, now - drag.lastTime);
    const stepDx = e.clientX - drag.lastX;
    const stepDy = e.clientY - drag.lastY;

    drag.vx = drag.vx * 0.55 + ((stepDx / dt) * 16) * 0.45;
    drag.vy = drag.vy * 0.55 + ((stepDy / dt) * 16) * 0.45;
    drag.lastX = e.clientX;
    drag.lastY = e.clientY;
    drag.lastTime = now;

    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    if (Math.hypot(dx, dy) > 4) drag.moved = true;

    const nextCam = clampCamera({
      ...cameraRef.current,
      x: drag.camX + dx,
      y: drag.camY + dy,
    });
    applyWorldTransform(nextCam);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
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
      onSelectNode?.(null);
      return;
    }

    if (!prefersReducedMotion() && staleMs < 80 && Math.hypot(vx, vy) > 1.2) {
      const glide = () => {
        vx *= 0.9;
        vy *= 0.9;
        if (Math.hypot(vx, vy) < 0.35) {
          inertiaRafRef.current = null;
          setCamera({ ...cameraRef.current });
          return;
        }
        const nextCam = clampCamera({
          ...cameraRef.current,
          x: cameraRef.current.x + vx,
          y: cameraRef.current.y + vy,
        });
        applyWorldTransform(nextCam);
        inertiaRafRef.current = requestAnimationFrame(glide);
      };
      inertiaRafRef.current = requestAnimationFrame(glide);
    } else {
      setCamera({ ...cameraRef.current });
    }
  };

  const handleNodeClick = useCallback(
    (nodeId: string, e: React.MouseEvent) => {
      e.stopPropagation();
      // Toggle off when clicking the already-selected node; otherwise highlight lineage only
      const next = selectedNodeId === nodeId ? null : nodeId;
      onSelectNode?.(next);
    },
    [onSelectNode, selectedNodeId]
  );

  const selectedPlacement = selectedNodeId ? placementMap.get(selectedNodeId) : undefined;
  const textHaloShadow = isDark
    ? '0 0 6px #070709, 0 0 3px #070709, 0 0 1px #070709'
    : '0 0 6px #F4F2EC, 0 0 3px #F4F2EC, 0 0 1px #F4F2EC';

  return (
    <div
      className={`relative w-full h-full overflow-hidden transition-[padding] duration-200 ${
        rightDrawerOpen ? 'pr-0 md:pr-[440px]' : ''
      }`}
      style={{ backgroundColor: canvasBgHex }}
    >
      {/* Full-bleed Continuous Semantic-Zoom Viewport */}
      <div
        ref={viewportRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onDoubleClick={(e) => {
          const target = e.target as HTMLElement;
          if (target.closest('[data-traj-interactive="true"]')) return;
          fitOverview();
        }}
        className={`relative w-full h-full overflow-hidden select-none touch-none ${
          isDragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
      >
        {/* World Stage: direct DOM transform + CSS custom properties */}
        <div
          ref={worldRef}
          style={{
            width: TRAJECTORY_WORLD.width,
            height: TRAJECTORY_WORLD.height,
            transform: `translate3d(${camera.x}px, ${camera.y}px, 0) scale(${camera.zoom})`,
            transformOrigin: '0 0',
            pointerEvents: isDragging ? 'none' : undefined,
          }}
          className="relative will-change-transform"
        >
          {/* Quiet Minimal Month Ticks along the top edge */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-[44px]">
            {TRAJECTORY_MONTH_TICKS.map((tick) => (
              <div
                key={tick.code}
                style={{
                  left: tick.x,
                  color: mutedInkHex,
                  fontSize: 'var(--traj-tick-fs, 48px)',
                }}
                className="absolute top-0 font-mono-tabular tracking-[0.14em] whitespace-nowrap -translate-x-1/2 opacity-80"
              >
                {tick.label}
              </div>
            ))}
          </div>

          {/* Single Shared World SVG: Matte Ribbons, Gradient Forks/Merges, Lineage Edges & Inline Text */}
          <svg
            width={TRAJECTORY_WORLD.width}
            height={TRAJECTORY_WORLD.height}
            viewBox={`0 0 ${TRAJECTORY_WORLD.width} ${TRAJECTORY_WORLD.height}`}
            className="absolute inset-0 overflow-visible"
          >
            <defs>
              {/* Reusable geometry paths for inline textPath semantics */}
              {TRAJECTORY_TRACKS.map((track) => (
                <path key={`def-track-${track.id}`} id={`traj-path-${track.id}`} d={track.pathD} />
              ))}
              {TRAJECTORY_BRANCHES.map((branch) => (
                <path key={`def-br-${branch.id}`} id={`traj-bpath-${branch.id}`} d={branch.pathD} />
              ))}

              {/* Directional userSpaceOnUse Gradients for EVERY Fork & Merge (seamlessly match active theme ribbon hue) */}
              {TRAJECTORY_BRANCHES.map((branch) => {
                const startTrack = TRAJECTORY_TRACKS.find((t) => t.id === branch.parentTrackId);
                const endTrack = TRAJECTORY_TRACKS.find((t) => t.id === branch.targetTrackId);
                const cStart = isDark
                  ? startTrack?.matteColorDark || branch.startColor
                  : startTrack?.matteColor || branch.startColor;
                const cEnd = isDark
                  ? endTrack?.matteColorDark || branch.endColor
                  : endTrack?.matteColor || branch.endColor;
                return (
                  <linearGradient
                    key={branch.gradId}
                    id={branch.gradId}
                    gradientUnits="userSpaceOnUse"
                    x1={branch.gradCoords.x1}
                    y1={branch.gradCoords.y1}
                    x2={branch.gradCoords.x2}
                    y2={branch.gradCoords.y2}
                  >
                    {branch.kind === 'substream' ? (
                      <>
                        <stop offset="0%" stopColor={cStart} />
                        <stop offset="22%" stopColor={branch.midColor} />
                        <stop offset="78%" stopColor={branch.midColor} />
                        <stop offset="100%" stopColor={cEnd} />
                      </>
                    ) : (
                      <>
                        <stop offset="0%" stopColor={cStart} />
                        <stop offset="50%" stopColor={branch.midColor} />
                        <stop offset="100%" stopColor={cEnd} />
                      </>
                    )}
                  </linearGradient>
                );
              })}

              {/* Directional Gradients for Active Lineage Edges */}
              {resolvedEdges.map((re) => (
                <linearGradient
                  key={re.gradId}
                  id={re.gradId}
                  gradientUnits="userSpaceOnUse"
                  x1={re.sourceX}
                  y1={re.sourceY}
                  x2={re.targetX}
                  y2={re.targetY}
                >
                  <stop offset="0%" stopColor={re.sourceColor} />
                  <stop offset="100%" stopColor={re.targetColor} />
                </linearGradient>
              ))}
            </defs>

            {/* Layer 1: Intra-track Sub-Streams (smoothly unfurl as ribbons thin down) */}
            <g
              className="pointer-events-none"
              style={{ opacity: 'var(--traj-op-sub, 0)' }}
            >
              {TRAJECTORY_BRANCHES.filter((b) => b.kind === 'substream').map((branch) => {
                const trackMuted = trackFilter !== 'all' && trackFilter !== branch.parentTrackId;
                const lineageDimmed =
                  lineage.active &&
                  !lineage.branchIds.has(branch.id) &&
                  !lineage.trackIds.has(branch.parentTrackId);
                const opacity = trackMuted ? 0.08 : lineageDimmed ? 0.14 : 0.94;
                return (
                  <path
                    key={`sub-stroke-${branch.id}`}
                    d={branch.pathD}
                    fill="none"
                    stroke={`url(#${branch.gradId})`}
                    strokeLinecap="round"
                    style={{
                      strokeWidth: 'var(--traj-sub-w, 120px)',
                      opacity,
                      transition: 'opacity 200ms ease',
                    }}
                  />
                );
              })}
            </g>

            {/* Layer 2: Cross-Track Fork & Merge Gradient Bridges */}
            <g
              className="pointer-events-none"
              style={{ opacity: 'var(--traj-op-fm, 0.92)' }}
            >
              {TRAJECTORY_BRANCHES.filter((b) => b.kind === 'fork-merge').map((branch) => {
                const trackMuted =
                  trackFilter !== 'all' &&
                  trackFilter !== branch.parentTrackId &&
                  trackFilter !== branch.targetTrackId;
                const touchesLineage =
                  lineage.trackIds.has(branch.parentTrackId) &&
                  lineage.trackIds.has(branch.targetTrackId);
                const singleSideLineage =
                  lineage.trackIds.has(branch.parentTrackId) ||
                  lineage.trackIds.has(branch.targetTrackId);
                const opacity = trackMuted
                  ? 0.07
                  : lineage.active
                    ? touchesLineage
                      ? 0.95
                      : singleSideLineage
                        ? 0.28
                        : 0.08
                    : 0.92;
                return (
                  <path
                    key={`fm-stroke-${branch.id}`}
                    d={branch.pathD}
                    fill="none"
                    stroke={`url(#${branch.gradId})`}
                    strokeLinecap="round"
                    style={{
                      strokeWidth: 'var(--traj-fm-w, 180px)',
                      opacity,
                      transition: 'opacity 200ms ease',
                    }}
                  />
                );
              })}
            </g>

            {/* Layer 3: Primary Matte Solid Ribbons (100+ px macro → ~2.8px micro) */}
            <g className="pointer-events-none">
              {TRAJECTORY_TRACKS.map((track) => {
                const trackMuted = trackFilter !== 'all' && trackFilter !== track.id;
                const lineageDimmed = lineage.active && !lineage.trackIds.has(track.id);
                const opacity = trackMuted ? 0.1 : lineageDimmed ? 0.14 : 1;
                const fillHex = isDark ? track.matteColorDark : track.matteColor;
                return (
                  <path
                    key={`primary-${track.id}`}
                    d={track.pathD}
                    fill="none"
                    stroke={fillHex}
                    strokeLinecap="round"
                    style={{
                      strokeWidth: 'var(--traj-primary-w, 460px)',
                      opacity,
                      transition: 'opacity 200ms ease',
                    }}
                  />
                );
              })}
            </g>

            {/* Layer 4: Directed Upstream/Downstream Lineage Edges (crisp gradient links when selected) */}
            {lineage.active && (
              <g className="pointer-events-none">
                {resolvedEdges.map((re) => {
                  if (!lineage.edgeIds.has(re.edge.id)) return null;
                  return (
                    <path
                      key={`lin-edge-${re.edge.id}`}
                      d={re.pathD}
                      fill="none"
                      stroke={`url(#${re.gradId})`}
                      strokeLinecap="round"
                      style={{
                        strokeWidth: 'var(--traj-edge-w, 3px)',
                        opacity: 0.96,
                      }}
                    />
                  );
                })}
              </g>
            )}

            {/* Layer 5: L0 Monumental Inverted Serif Labels centered inside thick matte ribbons */}
            <g
              className="pointer-events-none"
              style={{ opacity: 'var(--traj-op-l0, 1)' }}
            >
              {TRAJECTORY_TRACKS.map((track) => {
                const trackMuted = trackFilter !== 'all' && trackFilter !== track.id;
                const lineageDimmed = lineage.active && !lineage.trackIds.has(track.id);
                const opacity = trackMuted ? 0.12 : lineageDimmed ? 0.18 : 0.98;
                return track.macroLabels.map((lbl) => (
                  <text
                    key={lbl.id}
                    fill={track.textOnBand}
                    fontFamily="Fraunces, 'Songti SC', 'Noto Serif SC', Georgia, serif"
                    fontWeight={600}
                    letterSpacing="0.06em"
                    style={{
                      fontSize: 'var(--traj-fs-l0, 165px)',
                      opacity,
                      transition: 'opacity 200ms ease',
                    }}
                  >
                    <textPath
                      href={`#traj-path-${track.id}`}
                      startOffset={lbl.offsetPct}
                      textAnchor="middle"
                    >
                      <tspan dy="0.33em">{lbl.text}</tspan>
                    </textPath>
                  </text>
                ));
              })}
            </g>

            {/* Layer 6: L1 Stage Semantic Labels emerging smoothly along thinning primary bands */}
            <g
              className="pointer-events-none"
              style={{ opacity: 'var(--traj-op-l1, 0)' }}
            >
              {TRAJECTORY_TRACKS.map((track) => {
                const trackMuted = trackFilter !== 'all' && trackFilter !== track.id;
                const lineageDimmed = lineage.active && !lineage.trackIds.has(track.id);
                const opacity = trackMuted ? 0.08 : lineageDimmed ? 0.16 : 0.92;
                return track.stageLabels.map((lbl) => (
                  <text
                    key={lbl.id}
                    fill={isDark ? '#F3F1EC' : '#181715'}
                    fontFamily="'Plus Jakarta Sans', 'PingFang SC', 'Microsoft YaHei', sans-serif"
                    fontWeight={500}
                    letterSpacing="0.04em"
                    stroke={canvasBgHex}
                    strokeLinejoin="round"
                    style={{
                      fontSize: 'var(--traj-fs-l1, 24px)',
                      strokeWidth: '0.28em',
                      paintOrder: 'stroke',
                      opacity,
                      transition: 'opacity 200ms ease',
                    }}
                  >
                    <textPath
                      href={`#traj-path-${track.id}`}
                      startOffset={lbl.offsetPct}
                      textAnchor="middle"
                    >
                      <tspan dy="-1.05em">{lbl.text}</tspan>
                    </textPath>
                  </text>
                ));
              })}
            </g>

            {/* Layer 7: L2 Branch & Fork/Merge Semantic Labels floating quietly beside gradient curves */}
            <g
              className="pointer-events-none"
              style={{ opacity: 'var(--traj-op-l2, 0)' }}
            >
              {TRAJECTORY_BRANCHES.map((branch) => {
                const trackMuted =
                  trackFilter !== 'all' &&
                  trackFilter !== branch.parentTrackId &&
                  trackFilter !== branch.targetTrackId;
                const lineageDimmed =
                  lineage.active &&
                  !lineage.trackIds.has(branch.parentTrackId) &&
                  !lineage.trackIds.has(branch.targetTrackId);
                const opacity = trackMuted ? 0.05 : lineageDimmed ? 0.12 : 0.86;
                return (
                  <text
                    key={`blbl-${branch.id}`}
                    fill={isDark ? 'rgba(241,239,234,0.82)' : 'rgba(24,23,21,0.72)'}
                    fontFamily="'Plus Jakarta Sans', 'PingFang SC', 'Microsoft YaHei', sans-serif"
                    fontWeight={500}
                    letterSpacing="0.03em"
                    stroke={canvasBgHex}
                    strokeLinejoin="round"
                    style={{
                      fontSize: 'var(--traj-fs-l2, 13px)',
                      strokeWidth: '0.32em',
                      paintOrder: 'stroke',
                      opacity,
                      transition: 'opacity 200ms ease',
                    }}
                  >
                    <textPath
                      href={`#traj-bpath-${branch.id}`}
                      startOffset={branch.labelOffsetPct}
                      textAnchor="middle"
                    >
                      <tspan dy="-0.7em">{branch.label}</tspan>
                    </textPath>
                  </text>
                );
              })}
            </g>
          </svg>

          {/* Layer 8: Ultra-Minimalist Nodes (ONLY dot anchor + short title, ZERO explanation text) */}
          <div className="pointer-events-none absolute inset-0">
            {placements.map((p) => {
              const id = p.node.id;
              const trackMuted = trackFilter !== 'all' && trackFilter !== p.trackId;
              if (trackMuted) return null;

              const isSelected = selectedNodeId === id;
              const isHovered = hoveredNodeId === id;
              const inLineage = lineage.nodeIds.has(id);
              const lineageDimmed = lineage.active && !inLineage;

              const dotOpacityStyle = lineage.active
                ? inLineage
                  ? 1
                  : 0.16
                : undefined;

              const titleOpacityStyle = isSelected || isHovered
                ? 1
                : lineage.active
                  ? inLineage
                    ? 0.96
                    : 0.12
                  : undefined;

              const baseDotSize = p.importance === 'anchor' ? 10 : 7.5;
              const dotSize = isSelected ? baseDotSize + 3 : isHovered ? baseDotSize + 2 : baseDotSize;

              return (
                <button
                  key={id}
                  type="button"
                  data-traj-interactive="true"
                  onMouseEnter={() => setHoveredNodeId(id)}
                  onMouseLeave={() => setHoveredNodeId((cur) => (cur === id ? null : cur))}
                  onClick={(e) => handleNodeClick(id, e)}
                  aria-label={p.node.title}
                  aria-pressed={isSelected}
                  style={{
                    left: p.x,
                    top: p.y,
                    transform: 'translate(-50%, -50%) scale(var(--traj-inv-scale, 1))',
                    transformOrigin: 'center center',
                    pointerEvents: camera.zoom < 0.36 && !lineage.active ? 'none' : 'auto',
                    opacity:
                      dotOpacityStyle !== undefined
                        ? dotOpacityStyle
                        : 'var(--traj-op-dot, 0)',
                    transition: 'opacity 180ms ease',
                  }}
                  className="absolute flex items-center justify-center p-2 cursor-pointer focus-visible:outline-none group"
                >
                  {/* Selection ring (quiet architectural hairline, zero neon glow) */}
                  {isSelected && (
                    <span
                      aria-hidden="true"
                      style={{
                        width: dotSize + 10,
                        height: dotSize + 10,
                        borderColor: isDark ? '#F1EFEA' : '#181715',
                      }}
                      className="absolute rounded-full border opacity-85"
                    />
                  )}

                  {/* Minimal Dot Anchor */}
                  <span
                    style={{
                      width: dotSize,
                      height: dotSize,
                      backgroundColor: p.accentColor,
                      boxShadow: `0 0 0 1.8px ${canvasBgHex}`,
                      transform: 'scale(var(--traj-dot-scale, 1))',
                    }}
                    className={`block rounded-full transition-transform duration-150 ${
                      lineageDimmed ? '' : 'group-hover:scale-125'
                    }`}
                  />

                  {/* Short Title Only — zero explanation copy, zero pills */}
                  <span
                    style={{
                      position: 'absolute',
                      left: '50%',
                      top: p.labelSide === 'above' ? undefined : 'calc(50% + 12px)',
                      bottom: p.labelSide === 'above' ? 'calc(50% + 12px)' : undefined,
                      transform: 'translateX(-50%)',
                      color: isSelected || isHovered ? inkHex : isDark ? 'rgba(241,239,234,0.88)' : 'rgba(24,23,21,0.86)',
                      textShadow: textHaloShadow,
                      opacity:
                        titleOpacityStyle !== undefined
                          ? titleOpacityStyle
                          : 'var(--traj-op-title, 0)',
                    }}
                    className={`whitespace-nowrap text-[12px] leading-none tracking-[0.01em] transition-opacity duration-150 ${
                      isSelected || p.importance === 'anchor' ? 'font-semibold' : 'font-normal'
                    }`}
                  >
                    {p.shortTitle}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Bottom-Left: Minimal Track Filter Capsule */}
        <div
          data-traj-interactive="true"
          className="absolute bottom-5 left-5 z-20 flex items-center gap-1 rounded-full px-1.5 py-1.5 border border-[#181715]/10 dark:border-white/[0.1] bg-[#FAF8F4]/88 dark:bg-[#101014]/88 backdrop-blur-xl shadow-[0_8px_28px_-12px_rgba(0,0,0,0.18)]"
        >
          <button
            type="button"
            onClick={() => setTrackFilter('all')}
            className={`px-3 py-1 rounded-full text-[12px] whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              trackFilter === 'all'
                ? 'bg-[#181715] dark:bg-[#F1EFEA] text-[#FAF8F4] dark:text-[#070709] font-medium'
                : 'text-stone-600 dark:text-zinc-400 hover:text-[#181715] dark:hover:text-white'
            }`}
          >
            全部
          </button>
          {TRAJECTORY_TRACKS.map((track) => {
            const active = trackFilter === track.id;
            const swatch = isDark ? track.matteColorDark : track.matteColor;
            return (
              <button
                key={track.id}
                type="button"
                onClick={() => setTrackFilter(active ? 'all' : track.id)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[12px] whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#181715] dark:bg-[#F1EFEA] text-[#FAF8F4] dark:text-[#070709] font-medium'
                    : 'text-stone-600 dark:text-zinc-400 hover:text-[#181715] dark:hover:text-white'
                }`}
              >
                <span
                  aria-hidden="true"
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: active ? swatch : swatch }}
                />
                <span>{track.macroLabel}</span>
              </button>
            );
          })}
        </div>

        {/* Bottom-Center: Quiet Unboxed Lineage Hint (appears strictly when a node is selected) */}
        {selectedPlacement && (
          <div
            data-traj-interactive="true"
            className="hidden md:flex absolute bottom-6 left-1/2 -translate-x-1/2 z-20 items-center gap-2 text-[12px] text-stone-600 dark:text-zinc-300 whitespace-nowrap"
          >
            <span>已聚焦脉络 ·</span>
            <span className="font-medium text-[#181715] dark:text-[#F1EFEA]">
              {selectedPlacement.shortTitle}
            </span>
            <span className="opacity-45">·</span>
            <button
              type="button"
              onClick={() => onSelectNode?.(null)}
              className="underline underline-offset-4 opacity-75 hover:opacity-100 cursor-pointer transition-opacity"
            >
              Esc 恢复
            </button>
          </div>
        )}

        {/* Bottom-Right: Minimal Continuous Zoom Capsule */}
        <div
          data-traj-interactive="true"
          className={`absolute bottom-5 z-20 flex items-center gap-0.5 rounded-full px-1.5 py-1.5 border border-[#181715]/10 dark:border-white/[0.1] bg-[#FAF8F4]/88 dark:bg-[#101014]/88 backdrop-blur-xl shadow-[0_8px_28px_-12px_rgba(0,0,0,0.18)] ${
            rightDrawerOpen ? 'right-5 md:right-[456px]' : 'right-5'
          }`}
        >
          <button
            type="button"
            onClick={() =>
              zoomAtPoint(
                cameraRef.current.zoom / 1.28,
                viewportSize.width * 0.5,
                viewportSize.height * 0.5
              )
            }
            aria-label="缩小"
            title="缩小 (-)"
            className="p-1.5 rounded-full text-stone-600 dark:text-zinc-400 hover:text-[#181715] dark:hover:text-white transition-colors cursor-pointer"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <span
            ref={zoomReadoutRef}
            className="font-mono-tabular text-[11.5px] text-stone-700 dark:text-zinc-300 min-w-[40px] text-center"
          >
            {Math.round(camera.zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() =>
              zoomAtPoint(
                cameraRef.current.zoom * 1.28,
                viewportSize.width * 0.5,
                viewportSize.height * 0.5
              )
            }
            aria-label="放大"
            title="放大 (+)"
            className="p-1.5 rounded-full text-stone-600 dark:text-zinc-400 hover:text-[#181715] dark:hover:text-white transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
          <span
            aria-hidden="true"
            className="h-3.5 w-px bg-[#181715]/10 dark:bg-white/[0.1] mx-0.5"
          />
          <button
            type="button"
            onClick={fitOverview}
            aria-label="适应全景"
            title="适应全景 (0)"
            className="p-1.5 rounded-full text-stone-600 dark:text-zinc-400 hover:text-[#181715] dark:hover:text-white transition-colors cursor-pointer"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
