import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Compass,
  Grid,
  LocateFixed,
  Minus,
  Moon,
  Plus,
  RotateCcw,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import {
  WHITEBOARD_SCENARIOS,
  type BoardConnector,
  type BoardNodeFrame,
  type WhiteboardScenarioId,
} from '../whiteboardData';
import { useLiquidJelly } from '../../../components/onboarding/useLiquidJelly';
import type { ThemeMode } from '../../../components/onboarding/LeftRail';

/* ============================================================================
   WhiteboardNodeCard — Draggable object residing on the shared whiteboard
   ============================================================================ */

interface WhiteboardNodeCardProps {
  id: string;
  frame: BoardNodeFrame;
  surface?: 'paper' | 'liquid-glass' | 'sticky';
  tone?: 'neutral' | 'terracotta' | 'cobalt' | 'emerald' | 'crimson';
  selected?: boolean;
  dimmed?: boolean;
  label?: string;
  metaRight?: React.ReactNode;
  onSelect?: (id: string) => void;
  onMove: (id: string, x: number, y: number) => void;
  zoom: number;
  children: React.ReactNode;
}

const TONE_RING_STYLES: Record<NonNullable<WhiteboardNodeCardProps['tone']>, string> = {
  neutral: 'border-stone-900/11 dark:border-white/[0.1]',
  terracotta: 'border-[#B85435]/40 dark:border-[#E28564]/42',
  cobalt: 'border-[#0284C7]/38 dark:border-[#60A5FA]/40',
  emerald: 'border-[#047857]/38 dark:border-[#34D399]/40',
  crimson: 'border-[#B91C1C]/42 dark:border-[#F87171]/45',
};

export const WhiteboardNodeCard: React.FC<WhiteboardNodeCardProps> = ({
  id,
  frame,
  surface = 'paper',
  tone = 'neutral',
  selected = false,
  dimmed = false,
  label,
  metaRight,
  onSelect,
  onMove,
  zoom,
  children,
}) => {
  const [dragging, setDragging] = useState(false);
  const dragOriginRef = useRef<{
    pointerId: number;
    startClientX: number;
    startClientY: number;
    origX: number;
    origY: number;
  } | null>(null);

  const jelly = useLiquidJelly<HTMLDivElement>({
    maxTiltDeg: 1.4,
    pressSquish: 0.014,
    tremorStrength: 0.01,
    applyTransform: false,
  });

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    const target = e.target as HTMLElement;
    // Allow interactive controls, math inputs, and SVG plots inside the card to receive native pointer interaction
    if (
      target.closest(
        'button, input, textarea, select, a, svg, [data-no-board-drag="true"]'
      )
    ) {
      onSelect?.(id);
      return;
    }
    e.stopPropagation();
    onSelect?.(id);
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    dragOriginRef.current = {
      pointerId: e.pointerId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origX: frame.x,
      origY: frame.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (surface === 'liquid-glass') {
      jelly.handlers.onPointerMove(e);
    }
    const drag = dragOriginRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    const dx = (e.clientX - drag.startClientX) / zoom;
    const dy = (e.clientY - drag.startClientY) / zoom;
    onMove(id, Math.round(drag.origX + dx), Math.round(drag.origY + dy));
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (surface === 'liquid-glass') {
      jelly.handlers.onPointerUp();
    }
    if (dragOriginRef.current?.pointerId === e.pointerId) {
      dragOriginRef.current = null;
      setDragging(false);
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    }
  };

  const baseSurfaceClass =
    surface === 'liquid-glass'
      ? 'liquid-glass-surface jelly-optical-shell rounded-[20px]'
      : surface === 'sticky'
        ? 'rounded-2xl bg-[#FAF3DF]/95 dark:bg-[#191612]/95 border border-[#B85435]/28 dark:border-[#E28564]/30 shadow-[0_14px_30px_-14px_rgba(24,23,21,0.18)]'
        : `rounded-[18px] bg-[#FAF8F4]/95 dark:bg-[#111116]/95 border ${TONE_RING_STYLES[tone]} shadow-[0_14px_34px_-16px_rgba(24,23,21,0.16)] dark:shadow-[0_18px_40px_-16px_rgba(0,0,0,0.65)]`;

  return (
    <div
      ref={surface === 'liquid-glass' ? jelly.ref : undefined}
      data-board-card="true"
      onPointerEnter={surface === 'liquid-glass' ? jelly.handlers.onPointerEnter : undefined}
      onPointerLeave={surface === 'liquid-glass' ? jelly.handlers.onPointerLeave : undefined}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      style={{
        transform: `translate3d(${frame.x}px, ${frame.y}px, 0)`,
        width: `${frame.width}px`,
      }}
      className={`absolute top-0 left-0 transition-opacity duration-200 ${baseSurfaceClass} ${
        dragging ? 'z-30 cursor-grabbing' : 'z-10 cursor-grab'
      } ${selected ? 'ring-2 ring-[#B85435]/65 dark:ring-[#E28564]/70 z-20' : ''} ${
        dimmed ? 'opacity-28 hover:opacity-85' : 'opacity-100'
      }`}
    >
      {surface === 'liquid-glass' && (
        <>
          <span aria-hidden="true" className="jelly-fresnel-rim" />
          <span aria-hidden="true" className="jelly-chromatic-rim" />
        </>
      )}

      {(label || metaRight) && (
        <div className="relative z-10 px-4 pt-3 pb-2 border-b border-stone-900/7 dark:border-white/[0.07] flex items-center justify-between gap-3 select-none">
          <span className="text-[11px] font-medium text-stone-500 dark:text-zinc-400 truncate">
            {label}
          </span>
          {metaRight && <div className="shrink-0">{metaRight}</div>}
        </div>
      )}

      <div className="relative z-10 p-4">{children}</div>
    </div>
  );
};

/* ============================================================================
   WhiteboardShell — Unified spatial whiteboard shared across all 5 scenarios
   ============================================================================ */

export interface AgentBoardAction {
  id: string;
  label: string;
  onClick: () => void;
  active?: boolean;
}

interface WhiteboardShellProps {
  scenarioId: WhiteboardScenarioId;
  onNavigate: (path: string) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
  frames: Record<string, BoardNodeFrame>;
  connectors?: BoardConnector[];
  onResetLayout: () => void;
  layoutModeLabel?: string;
  onToggleLayoutMode?: () => void;
  agentStatusLine: string;
  agentMessage: string;
  agentActions?: AgentBoardAction[];
  /** Optional scenario-specific floating top-left switcher on the whiteboard itself */
  canvasToolbar?: React.ReactNode;
  /** Optional typography class applied across the whiteboard (e.g. 'sim-font-anthropic-serif') */
  fontClassName?: string;
  children: (ctx: { zoom: number }) => React.ReactNode;
}

const CONNECTOR_STROKE_CLASS: Record<
  NonNullable<BoardConnector['tone']>,
  string
> = {
  neutral: 'stroke-stone-900/22 dark:stroke-white/22',
  terracotta: 'stroke-[#B85435]/55 dark:stroke-[#E28564]/60',
  cobalt: 'stroke-[#0284C7]/55 dark:stroke-[#60A5FA]/60',
  emerald: 'stroke-[#047857]/55 dark:stroke-[#34D399]/60',
  crimson: 'stroke-[#B91C1C]/65 dark:stroke-[#F87171]/68',
};

export const WhiteboardShell: React.FC<WhiteboardShellProps> = ({
  scenarioId,
  onNavigate,
  theme,
  onToggleTheme,
  frames,
  connectors = [],
  onResetLayout,
  layoutModeLabel,
  onToggleLayoutMode,
  agentStatusLine,
  agentMessage,
  agentActions = [],
  canvasToolbar,
  fontClassName = '',
  children,
}) => {
  const scenario = WHITEBOARD_SCENARIOS.find((s) => s.id === scenarioId)!;

  const [pan, setPan] = useState({ x: 36, y: 24 });
  const [zoom, setZoom] = useState(0.92);
  const [agentOpen, setAgentOpen] = useState(true);
  const [panning, setPanning] = useState(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const panDragRef = useRef<{
    pointerId: number;
    startClientX: number;
    startClientY: number;
    origPanX: number;
    origPanY: number;
  } | null>(null);

  const dockJelly = useLiquidJelly<HTMLDivElement>({
    maxTiltDeg: 2.2,
    pressSquish: 0.024,
    tremorStrength: 0.018,
    applyTransform: true,
  });

  // Fit viewport cleanly on mount
  const fitToBoard = useCallback(() => {
    const entries = Object.values(frames) as BoardNodeFrame[];
    if (!entries.length || !stageRef.current) {
      setPan({ x: 36, y: 24 });
      setZoom(0.92);
      return;
    }
    const minX = Math.min(...entries.map((f) => f.x));
    const minY = Math.min(...entries.map((f) => f.y));
    const maxX = Math.max(...entries.map((f) => f.x + f.width));
    const maxY = Math.max(...entries.map((f) => f.y + 320));
    const rect = stageRef.current.getBoundingClientRect();
    const bw = Math.max(400, maxX - minX + 80);
    const bh = Math.max(360, maxY - minY + 110);
    const fitZoom = Math.min(1.0, Math.max(0.56, Math.min(rect.width / bw, rect.height / bh)));
    const nextZoom = Number(fitZoom.toFixed(2));
    const offsetX = (rect.width - (maxX - minX) * nextZoom) * 0.5 - minX * nextZoom;
    const offsetY = Math.max(22, (rect.height - (maxY - minY) * nextZoom) * 0.35 - minY * nextZoom);
    setZoom(nextZoom);
    setPan({ x: Math.round(offsetX), y: Math.round(offsetY) });
  }, [frames]);

  useEffect(() => {
    const id = window.requestAnimationFrame(() => fitToBoard());
    return () => window.cancelAnimationFrame(id);
    // Run on scenario entry only
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scenarioId]);

  const handleStagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    const target = e.target as HTMLElement;
    if (target.closest('[data-board-card="true"], button, a, input, textarea, [data-no-pan="true"]')) {
      return;
    }
    e.currentTarget.setPointerCapture(e.pointerId);
    setPanning(true);
    panDragRef.current = {
      pointerId: e.pointerId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origPanX: pan.x,
      origPanY: pan.y,
    };
  };

  const handleStagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = panDragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    setPan({
      x: Math.round(drag.origPanX + (e.clientX - drag.startClientX)),
      y: Math.round(drag.origPanY + (e.clientY - drag.startClientY)),
    });
  };

  const handleStagePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (panDragRef.current?.pointerId === e.pointerId) {
      panDragRef.current = null;
      setPanning(false);
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (target.closest('svg[data-graph-interactive="true"], textarea')) return;
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.06 : -0.06;
      setZoom((z) => Number(Math.min(1.35, Math.max(0.5, z + delta)).toFixed(2)));
    } else {
      setPan((prev) => ({
        x: Math.round(prev.x - e.deltaX * 0.65),
        y: Math.round(prev.y - e.deltaY * 0.65),
      }));
    }
  };

  const computedEdges = useMemo(() => {
    return connectors
      .map((edge) => {
        const from = frames[edge.from];
        const to = frames[edge.to];
        if (!from || !to) return null;
        const fromCenterX = from.x + from.width * 0.5;
        const fromCenterY = from.y + 115;
        const toCenterX = to.x + to.width * 0.5;
        const toCenterY = to.y + 115;

        const dx = toCenterX - fromCenterX;
        const dy = toCenterY - fromCenterY;
        const horizontal = Math.abs(dx) >= Math.abs(dy);

        const x1 = horizontal
          ? dx >= 0
            ? from.x + from.width
            : from.x
          : fromCenterX;
        const y1 = horizontal ? fromCenterY : dy >= 0 ? from.y + 210 : from.y;

        const x2 = horizontal
          ? dx >= 0
            ? to.x
            : to.x + to.width
          : toCenterX;
        const y2 = horizontal ? toCenterY : dy >= 0 ? to.y : to.y + 210;

        const cx1 = horizontal ? x1 + (x2 - x1) * 0.45 : x1;
        const cy1 = horizontal ? y1 : y1 + (y2 - y1) * 0.45;
        const cx2 = horizontal ? x2 - (x2 - x1) * 0.45 : x2;
        const cy2 = horizontal ? y2 : y2 - (y2 - y1) * 0.45;

        const midX = (x1 + x2) * 0.5;
        const midY = (y1 + y2) * 0.5;

        return {
          ...edge,
          path: `M ${x1} ${y1} C ${cx1} ${cy1}, ${cx2} ${cy2}, ${x2} ${y2}`,
          midX,
          midY,
        };
      })
      .filter((e): e is NonNullable<typeof e> => Boolean(e));
  }, [connectors, frames]);

  return (
    <div className={`h-screen w-screen flex flex-col overflow-hidden studio-ambient-bg text-stone-900 dark:text-[#F3F2EE] ${fontClassName}`}>
      {/* Strict 3-Zone Top Navigation Bar */}
      <header className="w-full px-5 sm:px-8 py-2.5 border-b border-stone-900/8 dark:border-white/[0.08] bg-[#FAF8F4]/86 dark:bg-[#09090C]/88 backdrop-blur-xl flex items-center justify-between gap-8 z-40 shrink-0">
        <a
          href="/whiteboard/index"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('/whiteboard/index');
          }}
          className="inline-flex items-center gap-1.5 font-display text-base font-semibold tracking-tight text-stone-900 dark:text-[#F3F2EE] hover:text-[#B85435] dark:hover:text-[#E28564] transition-colors whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="w-3.5 h-3.5 opacity-65" />
          <span>Wandering Whiteboard</span>
        </a>

        <nav
          aria-label="Whiteboard scenarios"
          className="hidden md:flex items-center gap-5 text-xs font-medium"
        >
          {WHITEBOARD_SCENARIOS.map((item) => {
            const active = item.id === scenarioId;
            return (
              <a
                key={item.id}
                href={item.route}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(item.route);
                }}
                className={`relative py-1 transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'text-stone-950 dark:text-white'
                    : 'text-stone-500 dark:text-zinc-400 hover:text-stone-900 dark:hover:text-zinc-100'
                }`}
              >
                <span>{item.shortLabel}</span>
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[11px] h-[1.5px] bg-[#B85435] dark:bg-[#E28564]"
                  />
                )}
              </a>
            );
          })}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleTheme}
            title={theme === 'dark' ? 'Switch to Archival Vellum' : 'Switch to Precision Obsidian'}
            aria-label="Toggle color theme"
            className="w-8 h-8 rounded-lg flex items-center justify-center text-stone-600 dark:text-zinc-400 hover:text-stone-950 dark:hover:text-white hover:bg-stone-900/5 dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/');
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-stone-900/12 dark:border-white/[0.12] text-xs font-medium text-stone-700 dark:text-zinc-200 hover:border-stone-900/25 dark:hover:border-white/25 transition-colors whitespace-nowrap shrink-0"
          >
            <Grid className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Learn Space</span>
          </a>
        </div>
      </header>

      {/* Spatial Whiteboard Stage */}
      <div
        ref={stageRef}
        onPointerDown={handleStagePointerDown}
        onPointerMove={handleStagePointerMove}
        onPointerUp={handleStagePointerUp}
        onPointerCancel={handleStagePointerUp}
        onWheel={handleWheel}
        className={`relative flex-1 min-h-0 overflow-hidden select-none ${
          panning ? 'cursor-grabbing' : 'cursor-default'
        }`}
        style={{
          backgroundImage:
            theme === 'dark'
              ? 'radial-gradient(rgba(255,255,255,0.08) 1px, transparent 1px)'
              : 'radial-gradient(rgba(24,23,21,0.11) 1px, transparent 1px)',
          backgroundSize: `${Math.round(24 * zoom)}px ${Math.round(24 * zoom)}px`,
          backgroundPosition: `${pan.x}px ${pan.y}px`,
        }}
      >
        {/* Top-Left Scenario Context Strip on the Whiteboard */}
        <div
          data-no-pan="true"
          className="absolute top-4 left-5 z-30 flex flex-wrap items-center gap-3 max-w-[calc(100vw-40px)] pointer-events-auto"
        >
          <div className="liquid-glass-surface rounded-2xl px-4 py-2 flex items-center gap-3 text-xs">
            <span className="inline-flex items-center gap-1.5 font-display font-semibold text-stone-900 dark:text-[#F3F2EE]">
              <Compass className="w-3.5 h-3.5 text-[#B85435] dark:text-[#E28564]" />
              <span>{scenario.title}</span>
            </span>
            <span className="text-stone-400 dark:text-zinc-600" aria-hidden="true">
              ·
            </span>
            <span className="text-stone-600 dark:text-zinc-300 hidden sm:inline">
              {scenario.rhythmLabel}
            </span>
            <span className="text-stone-400 dark:text-zinc-600 hidden md:inline" aria-hidden="true">
              ·
            </span>
            <span className="font-mono-tabular text-[11px] text-stone-500 dark:text-zinc-400 hidden md:inline">
              {scenario.compositionModel}
            </span>
          </div>

          {canvasToolbar}
        </div>

        {/* Transformable Infinite Canvas Coordinate Plane */}
        <div
          style={{
            transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
            transformOrigin: '0 0',
          }}
          className="absolute top-0 left-0 will-change-transform"
        >
          {/* Dynamic SVG Connectors Layer */}
          <svg
            width="2800"
            height="1800"
            className="pointer-events-none absolute top-0 left-0 overflow-visible"
            aria-hidden="true"
          >
            {computedEdges.map((edge) => {
              const strokeCls = CONNECTOR_STROKE_CLASS[edge.tone || 'neutral'];
              return (
                <g key={edge.id}>
                  <path
                    d={edge.path}
                    fill="none"
                    strokeWidth={1.6}
                    strokeDasharray={edge.dashed ? '5 4' : undefined}
                    className={strokeCls}
                  />
                  {edge.label && (
                    <g transform={`translate(${edge.midX}, ${edge.midY})`}>
                      <rect
                        x={-edge.label.length * 3.3 - 8}
                        y={-10}
                        width={edge.label.length * 6.6 + 16}
                        height={20}
                        rx={6}
                        className="fill-[#FAF8F4]/92 dark:fill-[#111116]/94 stroke-stone-900/12 dark:stroke-white/[0.12]"
                      />
                      <text
                        textAnchor="middle"
                        dominantBaseline="central"
                        className="fill-stone-600 dark:fill-zinc-300 text-[10px] font-mono-tabular"
                      >
                        {edge.label}
                      </text>
                    </g>
                  )}
                </g>
              );
            })}
          </svg>

          {/* Scenario Objects */}
          {children({ zoom })}
        </div>

        {/* Bottom-Center Floating Liquid Glass Whiteboard Control Dock */}
        <div
          data-no-pan="true"
          className="pointer-events-none absolute bottom-5 left-1/2 -translate-x-1/2 z-30"
        >
          <div
            ref={dockJelly.ref}
            {...dockJelly.handlers}
            className="pointer-events-auto liquid-glass-surface jelly-optical-shell relative overflow-hidden rounded-full px-2.5 py-1.5 flex items-center gap-1.5 text-xs will-change-transform"
          >
            <span aria-hidden="true" className="jelly-fresnel-rim" />
            <span aria-hidden="true" className="jelly-chromatic-rim" />

            <button
              type="button"
              onClick={() =>
                setZoom((z) => Number(Math.max(0.5, z - 0.1).toFixed(2)))
              }
              title="Zoom Out"
              className="relative z-10 w-7 h-7 rounded-full flex items-center justify-center text-stone-700 dark:text-zinc-200 hover:bg-stone-900/6 dark:hover:bg-white/[0.08] cursor-pointer"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <span className="relative z-10 font-mono-tabular text-[11px] text-stone-700 dark:text-zinc-200 w-10 text-center">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() =>
                setZoom((z) => Number(Math.min(1.35, z + 0.1).toFixed(2)))
              }
              title="Zoom In"
              className="relative z-10 w-7 h-7 rounded-full flex items-center justify-center text-stone-700 dark:text-zinc-200 hover:bg-stone-900/6 dark:hover:bg-white/[0.08] cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>

            <span className="relative z-10 h-4 w-px bg-stone-900/12 dark:bg-white/[0.12] mx-0.5" />

            <button
              type="button"
              onClick={fitToBoard}
              className="relative z-10 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium text-stone-700 dark:text-zinc-200 hover:bg-stone-900/6 dark:hover:bg-white/[0.08] cursor-pointer whitespace-nowrap"
            >
              <LocateFixed className="w-3.5 h-3.5" />
              <span>Fit Board</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onResetLayout();
                window.setTimeout(() => fitToBoard(), 40);
              }}
              className="relative z-10 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium text-stone-700 dark:text-zinc-200 hover:bg-stone-900/6 dark:hover:bg-white/[0.08] cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Layout</span>
            </button>

            {onToggleLayoutMode && layoutModeLabel && (
              <>
                <span className="relative z-10 h-4 w-px bg-stone-900/12 dark:bg-white/[0.12] mx-0.5" />
                <button
                  type="button"
                  onClick={onToggleLayoutMode}
                  className="relative z-10 inline-flex items-center gap-1 px-3 py-1 rounded-full bg-stone-900 dark:bg-[#F3F2EE] text-white dark:text-[#0B0B0E] text-[11px] font-medium hover:opacity-90 cursor-pointer whitespace-nowrap"
                >
                  <span>{layoutModeLabel}</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Bottom-Right Agent Companion on the Whiteboard */}
        <div
          data-no-pan="true"
          className="absolute bottom-5 right-5 z-30 max-w-sm pointer-events-auto"
        >
          {!agentOpen ? (
            <button
              type="button"
              onClick={() => setAgentOpen(true)}
              className="liquid-glass-surface rounded-full px-3.5 py-2 inline-flex items-center gap-2 text-xs font-medium text-stone-900 dark:text-[#F3F2EE] cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#B85435] dark:text-[#E28564]" />
              <span>Agent on Board</span>
            </button>
          ) : (
            <div className="liquid-glass-surface rounded-2xl p-4 space-y-3 shadow-xl">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#B85435] dark:text-[#E28564]">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>{agentStatusLine}</span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-stone-700 dark:text-zinc-300">
                    {agentMessage}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setAgentOpen(false)}
                  aria-label="Minimize Agent note"
                  className="p-1 rounded-lg text-stone-400 hover:text-stone-900 dark:hover:text-white cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              {agentActions.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-stone-900/8 dark:border-white/[0.08]">
                  {agentActions.map((act) => (
                    <button
                      key={act.id}
                      type="button"
                      onClick={act.onClick}
                      className={`px-2.5 py-1.5 rounded-lg text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                        act.active
                          ? 'bg-stone-900 dark:bg-[#F3F2EE] text-white dark:text-[#0B0B0E]'
                          : 'border border-stone-900/12 dark:border-white/[0.12] text-stone-700 dark:text-zinc-200 hover:bg-stone-900/5 dark:hover:bg-white/[0.06]'
                      }`}
                    >
                      {act.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
