import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Maximize2, Minus, Plus, SlidersHorizontal } from 'lucide-react';
import type {
  CanvasEdge,
  CanvasNode,
  CanvasThemeTrackId,
} from '../../data/canvasGraph';
import {
  MONTH_SHORT_CODES,
  TRAJECTORY_BRANCHES,
  TRAJECTORY_BRANCH_MAP,
  TRAJECTORY_CALENDAR,
  TRAJECTORY_MONTH_TICKS,
  TRAJECTORY_TRACKS,
  TRAJECTORY_TRACK_MAP,
  TRAJECTORY_WORLD,
  TRAJECTORY_ZOOM_BOUNDS,
  buildJunctionRibbonPaths,
  buildRibbonPaths,
  buildTrajectoryEdges,
  buildTrajectoryNodePlacements,
  calendarDateToWorldX,
  computeSemanticZoomVisuals,
  worldXToCalendarDate,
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
  const inkHex = isDark ? '#F3F1EC' : '#181715';
  const mutedInkHex = isDark ? 'rgba(243, 241, 236, 0.42)' : 'rgba(24, 23, 21, 0.42)';
  const topRimColor = isDark ? 'rgba(255, 255, 255, 0.24)' : 'rgba(255, 255, 255, 0.38)';
  const botRimColor = isDark ? 'rgba(0, 0, 0, 0.32)' : 'rgba(24, 20, 16, 0.16)';

  const viewportRef = useRef<HTMLDivElement | null>(null);
  const worldRef = useRef<HTMLDivElement | null>(null);
  const rulerCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const cursorScreenXRef = useRef<number | null>(null);
  const pinnedWorldXRef = useRef<{ x: number; color: string } | null>(null);
  const zoomReadoutRef = useRef<HTMLSpanElement | null>(null);
  const flyRafRef = useRef<number | null>(null);
  const inertiaRafRef = useRef<number | null>(null);
  const settleTimerRef = useRef<number | null>(null);
  const hasInitializedCameraRef = useRef(false);

  // Direct DOM refs for 60fps variable-width Sankey ribbon morphing (zero React re-render per tick)
  const primaryFillRefs = useRef<Record<string, SVGPathElement | null>>({});
  const primaryTopRimRefs = useRef<Record<string, SVGPathElement | null>>({});
  const primaryBotRimRefs = useRef<Record<string, SVGPathElement | null>>({});
  const branchFillRefs = useRef<Record<string, SVGPathElement | null>>({});
  const branchTopRimRefs = useRef<Record<string, SVGPathElement | null>>({});
  const branchBotRimRefs = useRef<Record<string, SVGPathElement | null>>({});

  const [viewportSize, setViewportSize] = useState({ width: 1280, height: 780 });
  const [camera, setCamera] = useState<CameraState>({
    x: 40,
    y: 40,
    zoom: 0.23,
  });
  const cameraRef = useRef<CameraState>(camera);
  const [isDragging, setIsDragging] = useState(false);
  const [trackFilter, setTrackFilter] = useState<'all' | CanvasThemeTrackId>('all');
  const [filterOpen, setFilterOpen] = useState(false);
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

  // Draws the permanently viewport-pinned architectural Time Ruler along the top border (DPR-crisp, zero React re-renders)
  const drawTimeRuler = useCallback(
    (cam: CameraState) => {
      const canvas = rulerCanvasRef.current;
      if (!canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cssW = Math.max(1, viewportSize.width);
      const cssH = 38;
      if (canvas.width !== Math.round(cssW * dpr) || canvas.height !== Math.round(cssH * dpr)) {
        canvas.width = Math.round(cssW * dpr);
        canvas.height = Math.round(cssH * dpr);
      }
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, cssW, cssH);

      const { originX, pxPerMonth, startYear, startMonthIndex } = TRAJECTORY_CALENDAR;
      const pxPerMonthScreen = pxPerMonth * cam.zoom;
      const leftWorldX = -cam.x / cam.zoom;
      const rightWorldX = (cssW - cam.x) / cam.zoom;

      const startMonthFloat = Math.floor((leftWorldX - originX) / pxPerMonth) - 1;
      const endMonthFloat = Math.ceil((rightWorldX - originX) / pxPerMonth) + 1;

      const majorTickColor = isDark ? 'rgba(243,241,236,0.28)' : 'rgba(24,23,21,0.26)';
      const minorTickColor = isDark ? 'rgba(243,241,236,0.12)' : 'rgba(24,23,21,0.12)';
      const microTickColor = isDark ? 'rgba(243,241,236,0.065)' : 'rgba(24,23,21,0.07)';
      const majorTextColor = isDark ? 'rgba(243,241,236,0.72)' : 'rgba(24,23,21,0.68)';
      const subTextColor = isDark ? 'rgba(243,241,236,0.40)' : 'rgba(24,23,21,0.42)';
      const borderColor = isDark ? 'rgba(255,255,255,0.075)' : 'rgba(24,23,21,0.08)';

      // Subtle architectural baseline strictly along the bottom edge of the top ruler
      const baseGrad = ctx.createLinearGradient(0, 0, cssW, 0);
      baseGrad.addColorStop(0, 'rgba(0,0,0,0)');
      baseGrad.addColorStop(0.06, borderColor);
      baseGrad.addColorStop(0.94, borderColor);
      baseGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = baseGrad;
      ctx.fillRect(0, cssH - 1, cssW, 1);

      ctx.textBaseline = 'top';
      ctx.font = '500 10px ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace';

      for (let mOff = startMonthFloat; mOff <= endMonthFloat; mOff++) {
        const year = startYear + Math.floor((startMonthIndex + mOff) / 12);
        const month0 = (((startMonthIndex + mOff) % 12) + 12) % 12;
        const monthNum = String(month0 + 1).padStart(2, '0');
        const monthWorldX = calendarDateToWorldX(year, month0, 1);
        const sx = monthWorldX * cam.zoom + cam.x;

        // Major month tick
        if (sx >= -120 && sx <= cssW + 120) {
          ctx.fillStyle = majorTickColor;
          ctx.fillRect(Math.round(sx) - 0.5, cssH - 13, 1, 12);

          // Avoid label clipping right under the corner controls
          if (sx >= 14 && sx <= cssW - 14) {
            ctx.textAlign = 'left';
            ctx.fillStyle = majorTextColor;
            const showCode = pxPerMonthScreen >= 150;
            const label = showCode
              ? `${year} · ${monthNum} ${MONTH_SHORT_CODES[month0]}`
              : `${year}.${monthNum}`;
            ctx.fillText(label, Math.round(sx) + 6, 11);
          }
        }

        const daysInMonth = new Date(year, month0 + 1, 0).getDate();

        // Adaptive intermediate sub-ticks: mid-month → 10-day / weekly → daily
        if (pxPerMonthScreen >= 640) {
          // Fine daily ticks + weekly date labels
          for (let d = 2; d <= daysInMonth; d++) {
            const dx = calendarDateToWorldX(year, month0, d) * cam.zoom + cam.x;
            if (dx < -40 || dx > cssW + 40) continue;
            const isWeekAnchor = d === 8 || d === 15 || d === 22 || d === 29;
            ctx.fillStyle = isWeekAnchor ? minorTickColor : microTickColor;
            ctx.fillRect(Math.round(dx) - 0.5, cssH - (isWeekAnchor ? 9 : 5), 1, isWeekAnchor ? 8 : 4);
            if (isWeekAnchor && dx > 20 && dx < cssW - 20) {
              ctx.textAlign = 'left';
              ctx.fillStyle = subTextColor;
              ctx.fillText(`${monthNum}.${String(d).padStart(2, '0')}`, Math.round(dx) + 5, 13);
            } else if (pxPerMonthScreen >= 1200 && d % 2 === 1 && dx > 16 && dx < cssW - 16) {
              ctx.textAlign = 'center';
              ctx.fillStyle = subTextColor;
              ctx.fillText(String(d).padStart(2, '0'), Math.round(dx), 14);
            }
          }
        } else if (pxPerMonthScreen >= 240) {
          // 10-day / mid-month ticks with subtle date markers
          for (const d of [8, 15, 22]) {
            const dx = calendarDateToWorldX(year, month0, d) * cam.zoom + cam.x;
            if (dx < -20 || dx > cssW + 20) continue;
            const isMid = d === 15;
            ctx.fillStyle = isMid ? minorTickColor : microTickColor;
            ctx.fillRect(Math.round(dx) - 0.5, cssH - (isMid ? 8 : 5), 1, isMid ? 7 : 4);
            if (isMid && pxPerMonthScreen >= 310 && dx > 24 && dx < cssW - 24) {
              ctx.textAlign = 'center';
              ctx.fillStyle = subTextColor;
              ctx.fillText(`${monthNum}.15`, Math.round(dx), 13);
            }
          }
        } else {
          // Macro overview: delicate mid-month hairline ticks
          const midDx = calendarDateToWorldX(year, month0, 15) * cam.zoom + cam.x;
          if (midDx >= 0 && midDx <= cssW) {
            ctx.fillStyle = microTickColor;
            ctx.fillRect(Math.round(midDx) - 0.5, cssH - 6, 1, 5);
          }
        }
      }

      // Active pinned node date indicator (mineral dot right on the top border ruler)
      const pinned = pinnedWorldXRef.current;
      if (pinned) {
        const px = pinned.x * cam.zoom + cam.x;
        if (px >= 8 && px <= cssW - 8) {
          ctx.fillStyle = pinned.color;
          ctx.fillRect(Math.round(px) - 0.5, cssH - 14, 1.5, 14);
          ctx.beginPath();
          ctx.arc(px, cssH - 1, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Subtle real-time cursor hairline & date readout along the top border
      const cursorSx = cursorScreenXRef.current;
      if (cursorSx !== null && cursorSx >= 16 && cursorSx <= cssW - 16) {
        const hoverWorldX = (cursorSx - cam.x) / cam.zoom;
        const dt = worldXToCalendarDate(hoverWorldX);
        const dtStr = `${dt.getFullYear()}.${String(dt.getMonth() + 1).padStart(2, '0')}.${String(dt.getDate()).padStart(2, '0')}`;
        ctx.fillStyle = isDark ? 'rgba(232,147,115,0.72)' : 'rgba(217,119,87,0.78)';
        ctx.fillRect(Math.round(cursorSx) - 0.5, cssH - 10, 1, 10);

        const padX = 6;
        const textW = ctx.measureText(dtStr).width;
        const pillW = textW + padX * 2;
        const pillX = Math.max(8, Math.min(cssW - pillW - 8, cursorSx - pillW * 0.5));
        ctx.fillStyle = isDark ? '#16161B' : '#FAF8F4';
        ctx.fillRect(pillX, 5, pillW, 18);
        ctx.textAlign = 'center';
        ctx.fillStyle = isDark ? 'rgba(243,241,236,0.92)' : 'rgba(24,23,21,0.9)';
        ctx.fillText(dtStr, pillX + pillW * 0.5, 9);
      }

      ctx.restore();
    },
    [isDark, viewportSize.width]
  );

  // Direct DOM transform + live variable-width Sankey polygon update + pinned ruler sync (pure 60fps)
  const applyWorldTransform = useCallback(
    (cam: CameraState) => {
      cameraRef.current = cam;
      const el = worldRef.current;
      const vis = computeSemanticZoomVisuals(cam.zoom);

      if (el) {
        const s = el.style;
        s.transform = `translate3d(${cam.x}px, ${cam.y}px, 0) scale(${cam.zoom})`;
        s.setProperty('--traj-op-l0', vis.opL0.toFixed(3));
        s.setProperty('--traj-op-l1', vis.opL1.toFixed(3));
        s.setProperty('--traj-op-l2', vis.opL2.toFixed(3));
        s.setProperty('--traj-op-fm', vis.opForkMerge.toFixed(3));
        s.setProperty('--traj-op-sub', vis.opSubstreams.toFixed(3));
        s.setProperty('--traj-op-dot', vis.opNodeDot.toFixed(3));
        s.setProperty('--traj-op-anchor-title', vis.opNodeAnchorTitle.toFixed(3));
        s.setProperty('--traj-op-std-title', vis.opNodeStdTitle.toFixed(3));
        s.setProperty('--traj-inv-scale', vis.invScale.toFixed(4));
        s.setProperty('--traj-dot-scale', vis.dotScale.toFixed(3));
        s.setProperty(
          '--traj-l1-offset',
          `${(vis.primaryHalfWorldW * 1.18 + 20 / cam.zoom).toFixed(1)}px`
        );
        s.setProperty(
          '--traj-edge-w',
          `${Math.max(1.2, Math.min(4.2, 1.9 / cam.zoom)).toFixed(2)}px`
        );
      }

      // Morph primary organic Sankey ribbon polygons smoothly to match continuous zoom
      for (const track of TRAJECTORY_TRACKS) {
        const paths = buildRibbonPaths(track.spine, vis.primaryHalfWorldW);
        primaryFillRefs.current[track.id]?.setAttribute('d', paths.fillPath);
        primaryTopRimRefs.current[track.id]?.setAttribute('d', paths.topRimPath);
        primaryBotRimRefs.current[track.id]?.setAttribute('d', paths.bottomRimPath);
      }

      // Morph tangent-continuous Y-shaped junctions, tributaries, tendrils & 2nd-level sub-forks
      for (const branch of TRAJECTORY_BRANCHES) {
        const pTrack = TRAJECTORY_TRACK_MAP.get(branch.parentTrackId);
        const tTrack = TRAJECTORY_TRACK_MAP.get(branch.targetTrackId);
        if (!pTrack || !tTrack) continue;
        const pBranch = branch.parentBranchId
          ? TRAJECTORY_BRANCH_MAP.get(branch.parentBranchId)
          : undefined;
        const paths = buildJunctionRibbonPaths(
          branch,
          pTrack.spine,
          tTrack.spine,
          vis.primaryHalfWorldW,
          pBranch?.spine,
          pBranch?.widthShare
        );
        branchFillRefs.current[branch.id]?.setAttribute('d', paths.fillPath);
        branchTopRimRefs.current[branch.id]?.setAttribute('d', paths.topRimPath);
        branchBotRimRefs.current[branch.id]?.setAttribute('d', paths.bottomRimPath);
      }

      if (zoomReadoutRef.current) {
        zoomReadoutRef.current.textContent = `${Math.round(cam.zoom * 100)}%`;
      }

      drawTimeRuler(cam);
    },
    [drawTimeRuler]
  );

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

      const minX = Math.min(width * 0.25, width - worldW - 80, centerX - 180);
      const maxX = Math.max(width * 0.25, 80, centerX + 180);
      const minY = Math.min(height * 0.25, height - worldH - 96, centerY - 140);
      const maxY = Math.max(height * 0.25, 72, centerY + 140);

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
      const topClear = 48; // clear fixed 38px top border Time Ruler
      const bottomClear = 78; // clear centered Voice Workspace dock
      const fitZoom = clamp(
        Math.min(
          (vp.width - 16) / TRAJECTORY_WORLD.width,
          (vp.height - topClear - bottomClear) / TRAJECTORY_WORLD.height
        ),
        TRAJECTORY_ZOOM_BOUNDS.min,
        0.34
      );
      return {
        x: (vp.width - TRAJECTORY_WORLD.width * fitZoom) * 0.5,
        y: topClear + (vp.height - topClear - bottomClear - TRAJECTORY_WORLD.height * fitZoom) * 0.5,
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
        targetZoom ?? Math.max(cameraRef.current.zoom, 0.96),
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

  useEffect(() => {
    if (hasInitializedCameraRef.current) return;
    if (viewportSize.width <= 120) return;
    hasInitializedCameraRef.current = true;
    setCamera(computeOverviewCamera(viewportSize));
  }, [computeOverviewCamera, viewportSize]);

  // Precompute deterministic anti-collision node placements & resolved edges
  const placements = useMemo(() => buildTrajectoryNodePlacements(nodes), [nodes]);
  const placementMap = useMemo(
    () => new Map(placements.map((p) => [p.node.id, p])),
    [placements]
  );
  const resolvedEdges = useMemo(
    () => buildTrajectoryEdges(edges, placementMap),
    [edges, placementMap]
  );

  // Initial SVG path strings so first SSR/paint frame is crisp before rAF
  const initialVisuals = useMemo(
    () => computeSemanticZoomVisuals(camera.zoom),
    [camera.zoom]
  );
  const initialTrackPaths = useMemo(() => {
    const out: Record<string, ReturnType<typeof buildRibbonPaths>> = {};
    TRAJECTORY_TRACKS.forEach((t) => {
      out[t.id] = buildRibbonPaths(t.spine, initialVisuals.primaryHalfWorldW);
    });
    return out;
  }, [initialVisuals.primaryHalfWorldW]);
  const initialBranchPaths = useMemo(() => {
    const out: Record<string, ReturnType<typeof buildRibbonPaths>> = {};
    TRAJECTORY_BRANCHES.forEach((b) => {
      const pTrack = TRAJECTORY_TRACK_MAP.get(b.parentTrackId);
      const tTrack = TRAJECTORY_TRACK_MAP.get(b.targetTrackId);
      const pBranch = b.parentBranchId
        ? TRAJECTORY_BRANCH_MAP.get(b.parentBranchId)
        : undefined;
      if (pTrack && tTrack) {
        out[b.id] = buildJunctionRibbonPaths(
          b,
          pTrack.spine,
          tTrack.spine,
          initialVisuals.primaryHalfWorldW,
          pBranch?.spine,
          pBranch?.widthShare
        );
      }
    });
    return out;
  }, [initialVisuals.primaryHalfWorldW]);

  // Adjacency maps for bidirectional upstream/downstream lineage highlighting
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

  const lineage = useMemo(() => {
    const nodeIds = new Set<string>();
    const edgeIds = new Set<string>();
    const trackIds = new Set<CanvasThemeTrackId>();
    const branchIds = new Set<string>();

    if (!activeFocusNodeId || !placementMap.has(activeFocusNodeId)) {
      return { active: false, nodeIds, edgeIds, trackIds, branchIds };
    }

    const root = placementMap.get(activeFocusNodeId)!;
    nodeIds.add(activeFocusNodeId);
    trackIds.add(root.trackId);
    if (root.branchId) branchIds.add(root.branchId);

    const upQueue: string[] = [activeFocusNodeId];
    const upVisited = new Set<string>([activeFocusNodeId]);
    while (upQueue.length > 0) {
      const cur = upQueue.shift()!;
      for (const re of incomingEdgesByNode.get(cur) ?? []) {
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
      }
    }

    const downQueue: string[] = [activeFocusNodeId];
    const downVisited = new Set<string>([activeFocusNodeId]);
    while (downQueue.length > 0) {
      const cur = downQueue.shift()!;
      for (const re of outgoingEdgesByNode.get(cur) ?? []) {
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
      }
    }

    return { active: true, nodeIds, edgeIds, trackIds, branchIds };
  }, [activeFocusNodeId, incomingEdgesByNode, outgoingEdgesByNode, placementMap]);

  useEffect(() => {
    if (!focusHighlight) return;
    const p = placementMap.get(focusHighlight.nodeId);
    onSelectNode?.(focusHighlight.nodeId);
    if (p) flyToWorldPoint(p.x, p.y, Math.max(cameraRef.current.zoom, 1.0));
  }, [focusHighlight, flyToWorldPoint, onSelectNode, placementMap]);

  useEffect(() => {
    if (!voiceFocusSignal) return;
    const p = placementMap.get(voiceFocusSignal.nodeId);
    onSelectNode?.(voiceFocusSignal.nodeId);
    if (p) flyToWorldPoint(p.x, p.y, Math.max(cameraRef.current.zoom, 1.0));
  }, [voiceFocusSignal, flyToWorldPoint, onSelectNode, placementMap]);

  // Smooth continuous wheel/pinch zoom + Shift/horizontal swipe pan
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const handleWheel = (e: WheelEvent) => {
      e.preventDefault();
      stopAnimations();
      const rect = el.getBoundingClientRect();

      if (e.shiftKey) {
        const prev = cameraRef.current;
        applyWorldTransform(clampCamera({ ...prev, x: prev.x - (e.deltaY || e.deltaX) }));
        scheduleCameraCommit(110);
        return;
      }

      const isHorizontalPan =
        !e.ctrlKey && !e.metaKey && Math.abs(e.deltaX) > Math.abs(e.deltaY) * 1.15;

      if (isHorizontalPan) {
        const prev = cameraRef.current;
        applyWorldTransform(
          clampCamera({ ...prev, x: prev.x - e.deltaX, y: prev.y - e.deltaY })
        );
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
        setFilterOpen(false);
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

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    const target = e.target as HTMLElement;
    if (target.closest('[data-traj-interactive="true"]')) return;

    stopAnimations();
    setHoveredNodeId(null);
    setFilterOpen(false);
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
    const rect = viewportRef.current?.getBoundingClientRect();
    if (rect) {
      cursorScreenXRef.current = e.clientX - rect.left;
    }

    const drag = dragStateRef.current;
    if (!drag) {
      drawTimeRuler(cameraRef.current);
      return;
    }

    const now = performance.now();
    const dt = Math.max(8, now - drag.lastTime);
    drag.vx = drag.vx * 0.55 + (((e.clientX - drag.lastX) / dt) * 16) * 0.45;
    drag.vy = drag.vy * 0.55 + (((e.clientY - drag.lastY) / dt) * 16) * 0.45;
    drag.lastX = e.clientX;
    drag.lastY = e.clientY;
    drag.lastTime = now;

    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    if (Math.hypot(dx, dy) > 4) drag.moved = true;

    applyWorldTransform(
      clampCamera({ ...cameraRef.current, x: drag.camX + dx, y: drag.camY + dy })
    );
  };

  const handlePointerLeave = () => {
    cursorScreenXRef.current = null;
    drawTimeRuler(cameraRef.current);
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
        applyWorldTransform(
          clampCamera({
            ...cameraRef.current,
            x: cameraRef.current.x + vx,
            y: cameraRef.current.y + vy,
          })
        );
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
      onSelectNode?.(selectedNodeId === nodeId ? null : nodeId);
    },
    [onSelectNode, selectedNodeId]
  );

  const selectedPlacement = selectedNodeId ? placementMap.get(selectedNodeId) : undefined;
  const hoveredPlacement = hoveredNodeId ? placementMap.get(hoveredNodeId) : undefined;

  // Keep the pinned top-border ruler indicator synced with selected/hovered node
  useEffect(() => {
    const active = selectedPlacement || hoveredPlacement;
    pinnedWorldXRef.current = active
      ? {
          x: active.x,
          color: isDark ? active.accentColorDark : active.accentColor,
        }
      : null;
    drawTimeRuler(cameraRef.current);
  }, [drawTimeRuler, hoveredPlacement, isDark, selectedPlacement]);

  const activeTrackSwatch =
    trackFilter === 'all'
      ? null
      : isDark
        ? TRAJECTORY_TRACK_MAP.get(trackFilter)?.matteColorDark
        : TRAJECTORY_TRACK_MAP.get(trackFilter)?.matteColor;

  const gridLineColor = isDark
    ? 'rgba(255, 255, 255, 0.042)'
    : 'rgba(24, 23, 21, 0.048)';

  return (
    <div
      className={`relative w-full h-full overflow-hidden transition-[padding] duration-200 ${
        rightDrawerOpen ? 'pr-0 md:pr-[440px]' : ''
      }`}
      style={{ backgroundColor: canvasBgHex }}
    >
      {/* Whisper-faint architectural coordinate grid backdrop with radial fade */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage: `linear-gradient(to right, ${gridLineColor} 1px, transparent 1px), linear-gradient(to bottom, ${gridLineColor} 1px, transparent 1px)`,
          backgroundSize: '72px 72px',
          maskImage:
            'radial-gradient(ellipse 84% 78% at 50% 48%, #000 18%, transparent 94%)',
          WebkitMaskImage:
            'radial-gradient(ellipse 84% 78% at 50% 48%, #000 18%, transparent 94%)',
        }}
      />

      {/* Full-bleed Continuous Semantic-Zoom Viewport */}
      <div
        ref={viewportRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onPointerLeave={handlePointerLeave}
        onDoubleClick={(e) => {
          const target = e.target as HTMLElement;
          if (target.closest('[data-traj-interactive="true"]')) return;
          fitOverview();
        }}
        className={`relative w-full h-full overflow-hidden select-none touch-none ${
          isDragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
      >
        {/* World Stage */}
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
          {/* Single Shared World SVG: Meridians, Variable-Width Sankey Ribbons, Y-Junctions, Matte Bevels */}
          <svg
            width={TRAJECTORY_WORLD.width}
            height={TRAJECTORY_WORLD.height}
            viewBox={`0 0 ${TRAJECTORY_WORLD.width} ${TRAJECTORY_WORLD.height}`}
            className="absolute inset-0 overflow-visible"
          >
            <defs>
              {/* Soft vertical fade gradient for month meridian hairlines */}
              <linearGradient id="sankey-meridian-fade" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={isDark ? '#FFFFFF' : '#181715'} stopOpacity="0" />
                <stop offset="10%" stopColor={isDark ? '#FFFFFF' : '#181715'} stopOpacity={isDark ? '0.075' : '0.085'} />
                <stop offset="88%" stopColor={isDark ? '#FFFFFF' : '#181715'} stopOpacity={isDark ? '0.055' : '0.065'} />
                <stop offset="100%" stopColor={isDark ? '#FFFFFF' : '#181715'} stopOpacity="0" />
              </linearGradient>

              {/* Subtle vertical matte cross-section tonal gradients for primary rivers */}
              {TRAJECTORY_TRACKS.map((track) => {
                const pal = isDark ? track.darkGrad : track.lightGrad;
                return (
                  <linearGradient
                    key={`mat-${track.id}`}
                    id={`sankey-track-grad-${track.id}`}
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop offset="0%" stopColor={pal.top} />
                    <stop offset="46%" stopColor={pal.mid} />
                    <stop offset="100%" stopColor={pal.bottom} />
                  </linearGradient>
                );
              })}

              {/* Directional userSpaceOnUse gradients for seamless Y-junctions, tributaries, tendrils & sub-forks */}
              {TRAJECTORY_BRANCHES.map((branch) => {
                const startTrack = TRAJECTORY_TRACK_MAP.get(branch.parentTrackId);
                const endTrack = TRAJECTORY_TRACK_MAP.get(branch.targetTrackId);
                const sPal = isDark ? startTrack?.darkGrad : startTrack?.lightGrad;
                const ePal = isDark ? endTrack?.darkGrad : endTrack?.lightGrad;
                const cStart = sPal
                  ? branch.exitSide === 1
                    ? sPal.bottom
                    : sPal.top
                  : isDark
                    ? branch.midColorDark
                    : branch.midColorLight;
                const cEnd = ePal
                  ? branch.entrySide === 1
                    ? ePal.bottom
                    : ePal.top
                  : isDark
                    ? branch.midColorDark
                    : branch.midColorLight;
                const cMid = isDark ? branch.midColorDark : branch.midColorLight;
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
                    {branch.kind === 'tributary' ? (
                      <>
                        <stop offset="0%" stopColor={cMid} stopOpacity="0.62" />
                        <stop offset="32%" stopColor={cMid} stopOpacity="0.96" />
                        <stop offset="100%" stopColor={cEnd} stopOpacity="1" />
                      </>
                    ) : branch.kind === 'tendril' || branch.kind === 'sub-fork' ? (
                      branch.continuesOut ? (
                        <>
                          <stop offset="0%" stopColor={cStart} stopOpacity="1" />
                          <stop offset="28%" stopColor={cMid} stopOpacity="0.95" />
                          <stop offset="100%" stopColor={cMid} stopOpacity="0.82" />
                        </>
                      ) : (
                        <>
                          <stop offset="0%" stopColor={cStart} stopOpacity="0.98" />
                          <stop offset="35%" stopColor={cMid} stopOpacity="0.84" />
                          <stop offset="100%" stopColor={cMid} stopOpacity="0.16" />
                        </>
                      )
                    ) : branch.kind === 'substream' ? (
                      <>
                        <stop offset="0%" stopColor={cStart} />
                        <stop offset="22%" stopColor={cMid} />
                        <stop offset="78%" stopColor={cMid} />
                        <stop offset="100%" stopColor={cEnd} />
                      </>
                    ) : (
                      <>
                        <stop offset="0%" stopColor={cStart} />
                        <stop offset="50%" stopColor={cMid} />
                        <stop offset="100%" stopColor={cEnd} />
                      </>
                    )}
                  </linearGradient>
                );
              })}

              {/* Directional gradients for active upstream/downstream lineage edges */}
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
                  <stop
                    offset="0%"
                    stopColor={isDark ? re.sourceColorDark : re.sourceColorLight}
                  />
                  <stop
                    offset="100%"
                    stopColor={isDark ? re.targetColorDark : re.targetColorLight}
                  />
                </linearGradient>
              ))}
            </defs>

            {/* Layer 0: Architectural Month Meridians & Subtle Latitude Crosshairs */}
            <g className="pointer-events-none">
              {TRAJECTORY_MONTH_TICKS.map((tick) => (
                <g key={`mer-${tick.code}`}>
                  <line
                    x1={tick.x}
                    y1={80}
                    x2={tick.x}
                    y2={TRAJECTORY_WORLD.height - 60}
                    stroke="url(#sankey-meridian-fade)"
                    strokeWidth={1}
                    vectorEffect="non-scaling-stroke"
                  />
                  {TRAJECTORY_TRACKS.map((tr) => (
                    <g
                      key={`xh-${tick.code}-${tr.id}`}
                      transform={`translate(${tick.x}, ${tr.waypoints[1].y})`}
                      opacity={isDark ? 0.14 : 0.12}
                    >
                      <line
                        x1={-14}
                        y1={0}
                        x2={14}
                        y2={0}
                        stroke={inkHex}
                        strokeWidth={1}
                        vectorEffect="non-scaling-stroke"
                      />
                    </g>
                  ))}
                </g>
              ))}
            </g>

            {/* Layer 1: Intra-track Sub-Streams, Early Tributaries, Exploring Tendrils & 2nd-Level Sub-Forks */}
            <g
              className="pointer-events-none"
              style={{ opacity: 'var(--traj-op-sub, 0.84)' }}
            >
              {TRAJECTORY_BRANCHES.filter((b) => b.kind !== 'fork-merge').map((branch) => {
                const trackMuted = trackFilter !== 'all' && trackFilter !== branch.parentTrackId;
                const lineageDimmed =
                  lineage.active &&
                  !lineage.branchIds.has(branch.id) &&
                  !lineage.trackIds.has(branch.parentTrackId);
                const opacity = trackMuted ? 0.08 : lineageDimmed ? 0.13 : 0.94;
                const init = initialBranchPaths[branch.id];
                const isSoftTip =
                  (branch.kind === 'tendril' || branch.kind === 'sub-fork') &&
                  !branch.continuesOut;
                return (
                  <g
                    key={`sub-${branch.id}`}
                    style={{ opacity, transition: 'opacity 220ms ease' }}
                  >
                    <path
                      ref={(el) => {
                        branchFillRefs.current[branch.id] = el;
                      }}
                      d={init?.fillPath || ''}
                      fill={`url(#${branch.gradId})`}
                    />
                    <path
                      ref={(el) => {
                        branchTopRimRefs.current[branch.id] = el;
                      }}
                      d={init?.topRimPath || ''}
                      fill="none"
                      stroke={topRimColor}
                      strokeOpacity={isSoftTip ? 0.45 : 0.88}
                      strokeWidth={0.85}
                      vectorEffect="non-scaling-stroke"
                    />
                    <path
                      ref={(el) => {
                        branchBotRimRefs.current[branch.id] = el;
                      }}
                      d={init?.bottomRimPath || ''}
                      fill="none"
                      stroke={botRimColor}
                      strokeOpacity={isSoftTip ? 0.42 : 0.85}
                      strokeWidth={0.85}
                      vectorEffect="non-scaling-stroke"
                    />
                  </g>
                );
              })}
            </g>

            {/* Layer 2: Sculpted Cross-Track Y-Shaped Fork & Merge Alluvial Bridges */}
            <g
              className="pointer-events-none"
              style={{ opacity: 'var(--traj-op-fm, 0.88)' }}
            >
              {TRAJECTORY_BRANCHES.filter((b) => b.kind === 'fork-merge').map((branch) => {
                const trackMuted =
                  trackFilter !== 'all' &&
                  trackFilter !== branch.parentTrackId &&
                  trackFilter !== branch.targetTrackId;
                const touchesBoth =
                  lineage.trackIds.has(branch.parentTrackId) &&
                  lineage.trackIds.has(branch.targetTrackId);
                const touchesOne =
                  lineage.trackIds.has(branch.parentTrackId) ||
                  lineage.trackIds.has(branch.targetTrackId);
                const opacity = trackMuted
                  ? 0.06
                  : lineage.active
                    ? touchesBoth
                      ? 0.96
                      : touchesOne
                        ? 0.24
                        : 0.08
                    : 0.9;
                const init = initialBranchPaths[branch.id];
                return (
                  <g
                    key={`fm-${branch.id}`}
                    style={{ opacity, transition: 'opacity 220ms ease' }}
                  >
                    <path
                      ref={(el) => {
                        branchFillRefs.current[branch.id] = el;
                      }}
                      d={init?.fillPath || ''}
                      fill={`url(#${branch.gradId})`}
                    />
                    <path
                      ref={(el) => {
                        branchTopRimRefs.current[branch.id] = el;
                      }}
                      d={init?.topRimPath || ''}
                      fill="none"
                      stroke={topRimColor}
                      strokeWidth={1}
                      vectorEffect="non-scaling-stroke"
                    />
                    <path
                      ref={(el) => {
                        branchBotRimRefs.current[branch.id] = el;
                      }}
                      d={init?.bottomRimPath || ''}
                      fill="none"
                      stroke={botRimColor}
                      strokeWidth={1}
                      vectorEffect="non-scaling-stroke"
                    />
                  </g>
                );
              })}
            </g>

            {/* Layer 3: Primary Variable-Width Matte Mineral Rivers + 1px Crisp Bevel Rim Light */}
            <g className="pointer-events-none">
              {TRAJECTORY_TRACKS.map((track) => {
                const trackMuted = trackFilter !== 'all' && trackFilter !== track.id;
                const lineageDimmed = lineage.active && !lineage.trackIds.has(track.id);
                const opacity = trackMuted ? 0.09 : lineageDimmed ? 0.14 : 1;
                const init = initialTrackPaths[track.id];
                return (
                  <g
                    key={`primary-${track.id}`}
                    style={{ opacity, transition: 'opacity 220ms ease' }}
                  >
                    <path
                      ref={(el) => {
                        primaryFillRefs.current[track.id] = el;
                      }}
                      d={init?.fillPath || ''}
                      fill={`url(#sankey-track-grad-${track.id})`}
                    />
                    <path
                      ref={(el) => {
                        primaryTopRimRefs.current[track.id] = el;
                      }}
                      d={init?.topRimPath || ''}
                      fill="none"
                      stroke={topRimColor}
                      strokeWidth={1.15}
                      vectorEffect="non-scaling-stroke"
                    />
                    <path
                      ref={(el) => {
                        primaryBotRimRefs.current[track.id] = el;
                      }}
                      d={init?.bottomRimPath || ''}
                      fill="none"
                      stroke={botRimColor}
                      strokeWidth={1.1}
                      vectorEffect="non-scaling-stroke"
                    />
                  </g>
                );
              })}
            </g>

            {/* Layer 4: Directed Upstream/Downstream Lineage Edges (active on node click) */}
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
                        strokeWidth: 'var(--traj-edge-w, 2.5px)',
                        opacity: 0.96,
                      }}
                    />
                  );
                })}
              </g>
            )}
          </svg>

          {/* In-world month labels intentionally removed — time ruler is permanently pinned to the viewport top border! */}

          {/* Layer 5: L0 Horizontal Monumental Inverted Serif Titles (razor-sharp HTML glyphs!) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{ opacity: 'var(--traj-op-l0, 1)' }}
          >
            {TRAJECTORY_TRACKS.map((track) => {
              const trackMuted = trackFilter !== 'all' && trackFilter !== track.id;
              const lineageDimmed = lineage.active && !lineage.trackIds.has(track.id);
              const opacity = trackMuted ? 0.1 : lineageDimmed ? 0.16 : 1;
              return track.macroAnchors.map((anchor, idx) => (
                <div
                  key={anchor.id}
                  style={{
                    left: anchor.x,
                    top: anchor.y,
                    transform: 'translate(-50%, -50%) scale(var(--traj-inv-scale, 1))',
                    transformOrigin: 'center center',
                    opacity,
                    transition: 'opacity 220ms ease',
                  }}
                  className="absolute flex flex-col items-center text-center whitespace-nowrap"
                >
                  <span
                    style={{
                      color: track.textOnBand,
                      textShadow: '0 1px 2px rgba(0, 0, 0, 0.18)',
                    }}
                    className={`font-display font-semibold tracking-[0.12em] leading-none ${
                      idx === 0 ? 'text-[34px]' : 'text-[20px] opacity-88'
                    }`}
                  >
                    {anchor.text}
                  </span>
                  {anchor.subText && (
                    <span
                      style={{ color: 'rgba(250, 248, 244, 0.72)' }}
                      className="mt-1.5 text-[11px] font-medium tracking-[0.12em] leading-none"
                    >
                      {anchor.subText}
                    </span>
                  )}
                </div>
              ));
            })}
          </div>

          {/* Layer 6: L1 Horizontal Stage Semantic Notes (hover cleanly in calm space above each bay) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{ opacity: 'var(--traj-op-l1, 0)' }}
          >
            {TRAJECTORY_TRACKS.map((track) => {
              const trackMuted = trackFilter !== 'all' && trackFilter !== track.id;
              const lineageDimmed = lineage.active && !lineage.trackIds.has(track.id);
              const opacity = trackMuted ? 0.06 : lineageDimmed ? 0.12 : 0.9;
              const colorHex = isDark ? track.darkGrad.top : track.matteColor;
              return track.stageAnchors.map((anchor) => (
                <div
                  key={anchor.id}
                  style={{
                    left: anchor.x,
                    top: `calc(${anchor.y}px - var(--traj-l1-offset, 60px))`,
                    transform: 'translate(-50%, -100%) scale(var(--traj-inv-scale, 1))',
                    transformOrigin: 'bottom center',
                    opacity,
                    transition: 'opacity 220ms ease',
                  }}
                  className="absolute flex flex-col items-center whitespace-nowrap"
                >
                  <span
                    style={{ color: isDark ? 'rgba(243,241,236,0.9)' : 'rgba(24,23,21,0.88)' }}
                    className="text-[12.5px] font-medium tracking-[0.06em] leading-none"
                  >
                    {anchor.text}
                  </span>
                  <span
                    aria-hidden="true"
                    style={{ backgroundColor: colorHex }}
                    className="mt-1.5 w-px h-2.5 opacity-60"
                  />
                </div>
              ));
            })}
          </div>

          {/* Layer 7: L2 Horizontal Branch & Y-Junction Labels (zero ugly thick outlines!) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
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
              const opacity = trackMuted ? 0.04 : lineageDimmed ? 0.12 : 0.78;
              return (
                <div
                  key={`blbl-${branch.id}`}
                  style={{
                    left: branch.labelPos.x,
                    top: branch.labelPos.y,
                    transform: 'translate(-50%, -50%) scale(var(--traj-inv-scale, 1))',
                    transformOrigin: 'center center',
                    color: mutedInkHex,
                    backgroundColor: isDark
                      ? 'rgba(7, 7, 9, 0.72)'
                      : 'rgba(244, 242, 236, 0.76)',
                    opacity,
                    transition: 'opacity 220ms ease',
                  }}
                  className="absolute px-1.5 py-0.5 rounded text-[10.5px] tracking-[0.06em] whitespace-nowrap"
                >
                  {branch.label}
                </div>
              );
            })}
          </div>

          {/* Layer 8: Ultra-Minimalist Horizontal Nodes (ONLY dot + short title, staggered & collision-avoided) */}
          <div className="pointer-events-none absolute inset-0">
            {placements.map((p) => {
              const id = p.node.id;
              const trackMuted = trackFilter !== 'all' && trackFilter !== p.trackId;
              if (trackMuted) return null;

              const isSelected = selectedNodeId === id;
              const isHovered = hoveredNodeId === id;
              const inLineage = lineage.nodeIds.has(id);
              const lineageDimmed = lineage.active && !inLineage;

              const isAnchor = p.importance === 'anchor';
              const dotColor = isDark ? p.accentColorDark : p.accentColor;
              const dotSize = isSelected
                ? (isAnchor ? 13 : 11)
                : isHovered
                  ? (isAnchor ? 12 : 10)
                  : (isAnchor ? 9.5 : 7.5);

              const stemH = p.labelTier === 1 ? 26 : 11;
              const labelGap = stemH + 4;

              const dotOpacityStyle = lineage.active
                ? inLineage
                  ? 1
                  : 0.14
                : undefined;

              const titleOpacityStyle =
                isSelected || isHovered
                  ? 1
                  : lineage.active
                    ? inLineage
                      ? 0.96
                      : 0.1
                    : undefined;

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
                  {/* Quiet hairline ring when selected */}
                  {isSelected && (
                    <span
                      aria-hidden="true"
                      style={{
                        width: dotSize + 10,
                        height: dotSize + 10,
                        borderColor: inkHex,
                      }}
                      className="absolute rounded-full border opacity-85"
                    />
                  )}

                  {/* Minimal Dot Anchor */}
                  <span
                    style={{
                      width: dotSize,
                      height: dotSize,
                      backgroundColor: dotColor,
                      boxShadow: `0 0 0 1.8px ${canvasBgHex}`,
                      transform: 'scale(var(--traj-dot-scale, 1))',
                    }}
                    className={`block rounded-full transition-transform duration-150 ${
                      lineageDimmed ? '' : 'group-hover:scale-125'
                    }`}
                  />

                  {/* Whisper-thin hairline tick for staggered tier-1 labels */}
                  {p.labelTier === 1 && (
                    <span
                      aria-hidden="true"
                      style={{
                        position: 'absolute',
                        left: '50%',
                        top: p.labelSide === 'above' ? undefined : '50%',
                        bottom: p.labelSide === 'above' ? '50%' : undefined,
                        height: stemH - 2,
                        width: 1,
                        transform: 'translateX(-50%)',
                        backgroundColor: dotColor,
                        opacity:
                          titleOpacityStyle !== undefined
                            ? titleOpacityStyle * 0.48
                            : isAnchor
                              ? 'calc(var(--traj-op-anchor-title, 0) * 0.48)'
                              : 'calc(var(--traj-op-std-title, 0) * 0.4)',
                      }}
                    />
                  )}

                  {/* Crisp Horizontal Short Title (zero explanation, zero pills, zero thick halo) */}
                  <span
                    style={{
                      position: 'absolute',
                      left: '50%',
                      top: p.labelSide === 'above' ? undefined : `calc(50% + ${labelGap}px)`,
                      bottom: p.labelSide === 'above' ? `calc(50% + ${labelGap}px)` : undefined,
                      transform: 'translateX(-50%)',
                      color:
                        isSelected || isHovered
                          ? inkHex
                          : isDark
                            ? 'rgba(243, 241, 236, 0.88)'
                            : 'rgba(24, 23, 21, 0.86)',
                      opacity:
                        titleOpacityStyle !== undefined
                          ? titleOpacityStyle
                          : isAnchor
                            ? 'var(--traj-op-anchor-title, 0)'
                            : 'var(--traj-op-std-title, 0)',
                    }}
                    className={`whitespace-nowrap text-[11.5px] leading-none tracking-[0.015em] transition-opacity duration-150 ${
                      isSelected || isAnchor ? 'font-semibold' : 'font-normal'
                    }`}
                  >
                    {p.shortTitle}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Permanently Viewport-Pinned Top Frame Time Ruler (synced live to camera pan & zoom!) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-0 right-0 h-[38px] z-20"
          style={{
            background: isDark
              ? 'linear-gradient(180deg, rgba(7,7,9,0.92) 0%, rgba(7,7,9,0.72) 68%, rgba(7,7,9,0) 100%)'
              : 'linear-gradient(180deg, rgba(244,242,236,0.94) 0%, rgba(244,242,236,0.74) 68%, rgba(244,242,236,0) 100%)',
            backdropFilter: 'blur(10px)',
            WebkitBackdropFilter: 'blur(10px)',
          }}
        >
          <canvas
            ref={rulerCanvasRef}
            className="block w-full h-full"
          />
        </div>

        {/* Bottom-Left: Ultra-Minimal Single Filter Trigger Icon (replaces bulky 5-pill bar!) */}
        <div
          data-traj-interactive="true"
          className="absolute bottom-5 left-5 z-20 flex flex-col items-start gap-2"
        >
          {filterOpen && (
            <div className="w-[180px] rounded-xl py-1.5 sidebar-optical-menu">
              <button
                type="button"
                onClick={() => {
                  setTrackFilter('all');
                  setFilterOpen(false);
                }}
                className={`w-full flex items-center justify-between px-3 py-1.5 text-[12px] transition-colors cursor-pointer ${
                  trackFilter === 'all'
                    ? 'text-[#181715] dark:text-[#F3F1EC] font-medium'
                    : 'text-stone-500 dark:text-zinc-400 hover:text-[#181715] dark:hover:text-white'
                }`}
              >
                <span>全部流域</span>
                {trackFilter === 'all' && <span className="w-1.5 h-1.5 rounded-full bg-current" />}
              </button>
              <div className="my-1 mx-3 h-px bg-[#181715]/8 dark:bg-white/[0.08]" />
              {TRAJECTORY_TRACKS.map((track) => {
                const active = trackFilter === track.id;
                const swatch = isDark ? track.matteColorDark : track.matteColor;
                return (
                  <button
                    key={track.id}
                    type="button"
                    onClick={() => {
                      setTrackFilter(active ? 'all' : track.id);
                      setFilterOpen(false);
                    }}
                    className={`w-full flex items-center gap-2 px-3 py-1.5 text-[12px] transition-colors cursor-pointer ${
                      active
                        ? 'text-[#181715] dark:text-[#F3F1EC] font-medium bg-[#181715]/[0.04] dark:bg-white/[0.06]'
                        : 'text-stone-600 dark:text-zinc-400 hover:text-[#181715] dark:hover:text-white'
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: swatch }}
                    />
                    <span className="truncate">{track.macroLabel}</span>
                  </button>
                );
              })}
            </div>
          )}

          <button
            type="button"
            onClick={() => setFilterOpen((v) => !v)}
            aria-label="筛选流域"
            title="筛选流域"
            aria-expanded={filterOpen}
            className="relative w-9 h-9 rounded-full flex items-center justify-center canvas-optical-chip text-stone-600 dark:text-zinc-300 hover:text-[#181715] dark:hover:text-white transition-colors cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            {activeTrackSwatch && (
              <span
                aria-hidden="true"
                className="w-2 h-2 rounded-full absolute top-1 right-1"
                style={{
                  backgroundColor: activeTrackSwatch,
                  boxShadow: `0 0 0 1.5px ${canvasBgHex}`,
                }}
              />
            )}
          </button>
        </div>

        {/* Quiet Single-Line Lineage Focus Caption strictly ABOVE the centered Voice Workspace */}
        {selectedPlacement && (
          <div
            data-traj-interactive="true"
            className="hidden md:flex absolute bottom-[68px] left-1/2 -translate-x-1/2 z-20 items-center gap-2 text-[11.5px] text-stone-500 dark:text-zinc-400 whitespace-nowrap"
          >
            <span>已聚焦 ·</span>
            <span className="font-medium text-[#181715] dark:text-[#F3F1EC]">
              {selectedPlacement.shortTitle}
            </span>
            <span className="opacity-40">·</span>
            <button
              type="button"
              onClick={() => onSelectNode?.(null)}
              className="underline underline-offset-4 opacity-75 hover:opacity-100 cursor-pointer transition-opacity"
            >
              Esc 恢复
            </button>
          </div>
        )}

        {/* Bottom-Right: Borderless Whisper-Quiet Zoom Strip (keeps centered Voice Workspace as sole hero dock!) */}
        <div
          data-traj-interactive="true"
          className={`absolute bottom-5 z-20 flex items-center gap-0.5 text-stone-600 dark:text-zinc-400 opacity-70 hover:opacity-100 transition-opacity ${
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
            className="w-7 h-7 rounded-full flex items-center justify-center hover:text-[#181715] dark:hover:text-white transition-colors cursor-pointer"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <span
            ref={zoomReadoutRef}
            className="font-mono-tabular text-[11.5px] min-w-[38px] text-center select-none"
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
            className="w-7 h-7 rounded-full flex items-center justify-center hover:text-[#181715] dark:hover:text-white transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={fitOverview}
            aria-label="适应全景"
            title="适应全景 (0)"
            className="ml-0.5 w-7 h-7 rounded-full flex items-center justify-center hover:text-[#181715] dark:hover:text-white transition-colors cursor-pointer"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
