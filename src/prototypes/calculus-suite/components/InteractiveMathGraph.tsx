import React, { useMemo, useRef, useState } from 'react';
import { LocateFixed, Minus, Plus } from 'lucide-react';
import type { ExploreAnnotationItem } from '../calculusData';

export interface GraphViewportState {
  centerX: number;
  centerY: number;
  pixelsPerUnit: number;
}

interface InteractiveMathGraphProps {
  fn: (x: number) => number;
  df?: (x: number) => number;
  /** Optional secondary plot (e.g. f'(x) overlay or derivative curve) */
  secondaryFn?: (x: number) => number;
  secondaryLabel?: string;
  primaryLabel?: string;
  x0: number;
  onChangeX0?: (nextX0: number) => void;
  h?: number;
  onChangeH?: (nextH: number) => void;
  showSecant?: boolean;
  showTangent?: boolean;
  showTriangle?: boolean;
  viewport: GraphViewportState;
  onChangeViewport: (next: GraphViewportState) => void;
  annotations?: ExploreAnnotationItem[];
  selectedAnnotationId?: string | null;
  onSelectAnnotation?: (id: string) => void;
  height?: number;
  compact?: boolean;
  /** Optional external crosshair sync */
  hoverX?: number | null;
  onHoverXChange?: (x: number | null) => void;
}

function chooseTickStep(pixelsPerUnit: number): number {
  const approxUnitsPer70px = 68 / pixelsPerUnit;
  const candidates = [0.25, 0.5, 1, 2, 5, 10];
  for (const c of candidates) {
    if (c >= approxUnitsPer70px) return c;
  }
  return 10;
}

export const InteractiveMathGraph: React.FC<InteractiveMathGraphProps> = ({
  fn,
  df,
  secondaryFn,
  secondaryLabel,
  primaryLabel = 'f(x)',
  x0,
  onChangeX0,
  h = 0,
  onChangeH,
  showSecant = false,
  showTangent = true,
  showTriangle = false,
  viewport,
  onChangeViewport,
  annotations = [],
  selectedAnnotationId,
  onSelectAnnotation,
  height = 460,
  compact = false,
  hoverX = null,
  onHoverXChange,
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const width = 760;

  const dragModeRef = useRef<
    | { kind: 'pan'; startClientX: number; startClientY: number; origCenterX: number; origCenterY: number }
    | { kind: 'pointP' }
    | { kind: 'pointQ' }
    | null
  >(null);

  const [activeDrag, setActiveDrag] = useState<'pan' | 'pointP' | 'pointQ' | null>(null);

  const toSvgX = (wx: number) =>
    width / 2 + (wx - viewport.centerX) * viewport.pixelsPerUnit;
  const toSvgY = (wy: number) =>
    height / 2 - (wy - viewport.centerY) * viewport.pixelsPerUnit;

  const toWorldX = (sx: number) =>
    viewport.centerX + (sx - width / 2) / viewport.pixelsPerUnit;

  const getSvgCoords = (e: React.PointerEvent<SVGElement>) => {
    const svg = svgRef.current;
    if (!svg) return { sx: width / 2, sy: height / 2 };
    const rect = svg.getBoundingClientRect();
    return {
      sx: ((e.clientX - rect.left) / rect.width) * width,
      sy: ((e.clientY - rect.top) / rect.height) * height,
    };
  };

  // Build adaptive gridlines & labels
  const grid = useMemo(() => {
    const step = chooseTickStep(viewport.pixelsPerUnit);
    const minX = viewport.centerX - width / (2 * viewport.pixelsPerUnit);
    const maxX = viewport.centerX + width / (2 * viewport.pixelsPerUnit);
    const minY = viewport.centerY - height / (2 * viewport.pixelsPerUnit);
    const maxY = viewport.centerY + height / (2 * viewport.pixelsPerUnit);

    const xTicks: number[] = [];
    const startX = Math.floor(minX / step) * step;
    for (let x = startX; x <= maxX + step * 0.5; x += step) {
      xTicks.push(Number(x.toFixed(4)));
    }

    const yTicks: number[] = [];
    const startY = Math.floor(minY / step) * step;
    for (let y = startY; y <= maxY + step * 0.5; y += step) {
      yTicks.push(Number(y.toFixed(4)));
    }

    return { xTicks, yTicks, minX, maxX, minY, maxY };
  }, [viewport, height]);

  // Sample primary and optional secondary curves smoothly
  const sampleCurvePath = (targetFn: (x: number) => number) => {
    const steps = 240;
    const dx = (grid.maxX - grid.minX) / steps;
    let d = '';
    let drawing = false;
    for (let i = 0; i <= steps; i++) {
      const wx = grid.minX + i * dx;
      const wy = targetFn(wx);
      if (!Number.isFinite(wy) || Math.abs(wy - viewport.centerY) > 120) {
        drawing = false;
        continue;
      }
      const sx = toSvgX(wx);
      const sy = toSvgY(wy);
      d += `${drawing ? 'L' : 'M'}${sx.toFixed(2)} ${sy.toFixed(2)} `;
      drawing = true;
    }
    return d;
  };

  const primaryPath = useMemo(
    () => sampleCurvePath(fn),
    [fn, grid.minX, grid.maxX, viewport]
  );
  const secondaryPath = useMemo(
    () => (secondaryFn ? sampleCurvePath(secondaryFn) : ''),
    [secondaryFn, grid.minX, grid.maxX, viewport]
  );

  // Anchor P & Movable Q geometry
  const y0 = fn(x0);
  const qX = x0 + h;
  const qY = fn(qX);
  const secantSlope = Math.abs(h) > 1e-4 ? (qY - y0) / h : df ? df(x0) : 0;
  const tangentSlope = df ? df(x0) : (fn(x0 + 1e-4) - fn(x0 - 1e-4)) / 2e-4;

  const lineSegment = (anchorX: number, anchorY: number, slope: number) => {
    const xA = grid.minX - 2;
    const xB = grid.maxX + 2;
    return {
      x1: toSvgX(xA),
      y1: toSvgY(anchorY + slope * (xA - anchorX)),
      x2: toSvgX(xB),
      y2: toSvgY(anchorY + slope * (xB - anchorX)),
    };
  };

  const tangentSeg = lineSegment(x0, y0, tangentSlope);
  const secantSeg = lineSegment(x0, y0, secantSlope);

  const pSvgX = toSvgX(x0);
  const pSvgY = toSvgY(y0);
  const qSvgX = toSvgX(qX);
  const qSvgY = toSvgY(qY);

  const handleBackgroundPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if ((e.target as HTMLElement).dataset.handle) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragModeRef.current = {
      kind: 'pan',
      startClientX: e.clientX,
      startClientY: e.clientY,
      origCenterX: viewport.centerX,
      origCenterY: viewport.centerY,
    };
    setActiveDrag('pan');
  };

  const handleSvgPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const { sx } = getSvgCoords(e);
    const wx = toWorldX(sx);
    onHoverXChange?.(wx);

    const drag = dragModeRef.current;
    if (!drag) return;

    if (drag.kind === 'pan') {
      const svg = svgRef.current;
      if (!svg) return;
      const rect = svg.getBoundingClientRect();
      const scaleX = width / rect.width;
      const scaleY = height / rect.height;
      const dxWorld = ((e.clientX - drag.startClientX) * scaleX) / viewport.pixelsPerUnit;
      const dyWorld = ((e.clientY - drag.startClientY) * scaleY) / viewport.pixelsPerUnit;
      onChangeViewport({
        ...viewport,
        centerX: drag.origCenterX - dxWorld,
        centerY: drag.origCenterY + dyWorld,
      });
      return;
    }

    if (drag.kind === 'pointP' && onChangeX0) {
      const clamped = Math.max(-5, Math.min(5, Number(wx.toFixed(2))));
      onChangeX0(clamped);
      return;
    }

    if (drag.kind === 'pointQ' && onChangeH) {
      let nextH = Number((wx - x0).toFixed(2));
      // Magnetic snap near zero while allowing smooth pass-through
      if (Math.abs(nextH) < 0.04) nextH = 0;
      nextH = Math.max(-3.5, Math.min(3.5, nextH));
      onChangeH(nextH);
    }
  };

  const handleSvgPointerUp = () => {
    dragModeRef.current = null;
    setActiveDrag(null);
  };

  const handleWheel = (e: React.WheelEvent<SVGSVGElement>) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.1 : 0.9;
    onChangeViewport({
      ...viewport,
      pixelsPerUnit: Math.max(28, Math.min(180, viewport.pixelsPerUnit * factor)),
    });
  };

  // Annotation pin positions on the graph
  const getAnnotationCoords = (anchor: ExploreAnnotationItem['anchor']) => {
    switch (anchor) {
      case 'secant':
        return { x: toSvgX(x0 + h * 0.55), y: toSvgY(y0 + secantSlope * h * 0.55) - 24 };
      case 'triangle':
        return { x: qSvgX + 18, y: (pSvgY + qSvgY) / 2 };
      case 'tangent':
        return { x: pSvgX - 38, y: pSvgY - 28 };
      case 'P':
        return { x: pSvgX, y: pSvgY - 22 };
      case 'Q':
        return { x: qSvgX, y: qSvgY - 22 };
      default:
        return { x: pSvgX + 36, y: pSvgY + 28 };
    }
  };

  return (
    <div className="relative rounded-2xl border border-stone-900/10 dark:border-white/[0.1] bg-[#FAF8F4]/90 dark:bg-[#0D0D12]/90 overflow-hidden select-none">
      {/* Minimal Graph Header Legend + Zoom Controls */}
      <div className="px-4 py-2.5 border-b border-stone-900/8 dark:border-white/[0.08] flex items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5 text-stone-800 dark:text-zinc-200 font-medium">
            <span className="w-3 h-0.5 bg-[#B85435] dark:bg-[#E28564]" />
            <span>{primaryLabel}</span>
          </span>
          {showSecant && Math.abs(h) > 1e-4 && (
            <span className="inline-flex items-center gap-1.5 text-sky-800 dark:text-sky-300 font-medium">
              <span className="w-3 h-0.5 bg-[#0284C7] dark:bg-[#60A5FA]" />
              <span>Secant</span>
            </span>
          )}
          {showTangent && (
            <span className="inline-flex items-center gap-1.5 text-emerald-800 dark:text-emerald-300 font-medium">
              <span className="w-3 h-0.5 border-t-2 border-dashed border-emerald-700 dark:border-emerald-400" />
              <span>Tangent</span>
            </span>
          )}
          {secondaryFn && secondaryLabel && (
            <span className="inline-flex items-center gap-1.5 text-sky-800 dark:text-sky-300 font-medium">
              <span className="w-3 h-0.5 bg-[#0284C7] dark:bg-[#60A5FA]" />
              <span>{secondaryLabel}</span>
            </span>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() =>
              onChangeViewport({
                ...viewport,
                pixelsPerUnit: Math.min(180, viewport.pixelsPerUnit * 1.18),
              })
            }
            title="Zoom in"
            aria-label="Zoom in"
            className="w-7 h-7 rounded-lg flex items-center justify-center text-stone-600 dark:text-zinc-400 hover:bg-stone-900/6 dark:hover:bg-white/[0.08] cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() =>
              onChangeViewport({
                ...viewport,
                pixelsPerUnit: Math.max(28, viewport.pixelsPerUnit * 0.85),
              })
            }
            title="Zoom out"
            aria-label="Zoom out"
            className="w-7 h-7 rounded-lg flex items-center justify-center text-stone-600 dark:text-zinc-400 hover:bg-stone-900/6 dark:hover:bg-white/[0.08] cursor-pointer"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() =>
              onChangeViewport({
                centerX: 0.6,
                centerY: 1.4,
                pixelsPerUnit: compact ? 52 : 68,
              })
            }
            title="Reset viewport"
            aria-label="Reset viewport"
            className="w-7 h-7 rounded-lg flex items-center justify-center text-stone-600 dark:text-zinc-400 hover:bg-stone-900/6 dark:hover:bg-white/[0.08] cursor-pointer"
          >
            <LocateFixed className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <svg
        ref={svgRef}
        viewBox={`0 0 ${width} ${height}`}
        onPointerDown={handleBackgroundPointerDown}
        onPointerMove={handleSvgPointerMove}
        onPointerUp={handleSvgPointerUp}
        onPointerCancel={handleSvgPointerUp}
        onPointerLeave={() => {
          onHoverXChange?.(null);
        }}
        onWheel={handleWheel}
        className={`w-full block touch-none ${
          activeDrag === 'pan'
            ? 'cursor-grabbing'
            : activeDrag
              ? 'cursor-ew-resize'
              : 'cursor-grab'
        }`}
        style={{ height }}
      >
        {/* Gridlines */}
        {grid.xTicks.map((x) => {
          const sx = toSvgX(x);
          const isAxis = Math.abs(x) < 1e-6;
          return (
            <g key={`vx-${x}`}>
              <line
                x1={sx}
                y1={0}
                x2={sx}
                y2={height}
                stroke="currentColor"
                className={
                  isAxis
                    ? 'text-stone-900/32 dark:text-white/30'
                    : 'text-stone-900/[0.06] dark:text-white/[0.06]'
                }
                strokeWidth={isAxis ? 1.2 : 1}
              />
              {!isAxis && (
                <text
                  x={sx + 3}
                  y={Math.min(height - 8, Math.max(14, toSvgY(0) + 13))}
                  className="fill-stone-400 dark:fill-zinc-500 text-[10px] font-mono-tabular pointer-events-none"
                >
                  {x}
                </text>
              )}
            </g>
          );
        })}

        {grid.yTicks.map((y) => {
          const sy = toSvgY(y);
          const isAxis = Math.abs(y) < 1e-6;
          return (
            <g key={`hy-${y}`}>
              <line
                x1={0}
                y1={sy}
                x2={width}
                y2={sy}
                stroke="currentColor"
                className={
                  isAxis
                    ? 'text-stone-900/32 dark:text-white/30'
                    : 'text-stone-900/[0.06] dark:text-white/[0.06]'
                }
                strokeWidth={isAxis ? 1.2 : 1}
              />
              {!isAxis && (
                <text
                  x={Math.min(width - 28, Math.max(6, toSvgX(0) + 6))}
                  y={sy - 4}
                  className="fill-stone-400 dark:fill-zinc-500 text-[10px] font-mono-tabular pointer-events-none"
                >
                  {y}
                </text>
              )}
            </g>
          );
        })}

        {/* Hover Crosshair Sync */}
        {hoverX !== null && Number.isFinite(hoverX) && (
          <line
            x1={toSvgX(hoverX)}
            y1={0}
            x2={toSvgX(hoverX)}
            y2={height}
            stroke="currentColor"
            className="text-stone-900/15 dark:text-white/15 pointer-events-none"
            strokeDasharray="3 3"
          />
        )}

        {/* Secondary Plot (e.g. Derivative curve) */}
        {secondaryPath && (
          <path
            d={secondaryPath}
            fill="none"
            stroke="currentColor"
            className="text-[#0284C7] dark:text-[#60A5FA]"
            strokeWidth={2}
            strokeLinecap="round"
          />
        )}

        {/* Primary Function Curve */}
        <path
          d={primaryPath}
          fill="none"
          stroke="currentColor"
          className="text-[#B85435] dark:text-[#E28564]"
          strokeWidth={2.5}
          strokeLinecap="round"
        />

        {/* Slope Triangle (Rise Δy / Run h) */}
        {showTriangle && Math.abs(h) > 0.04 && (
          <g className="pointer-events-none">
            <line
              x1={pSvgX}
              y1={pSvgY}
              x2={qSvgX}
              y2={pSvgY}
              stroke="currentColor"
              className="text-sky-600/65 dark:text-sky-400/65"
              strokeWidth={1.5}
              strokeDasharray="4 3"
            />
            <line
              x1={qSvgX}
              y1={pSvgY}
              x2={qSvgX}
              y2={qSvgY}
              stroke="currentColor"
              className="text-sky-600/65 dark:text-sky-400/65"
              strokeWidth={1.5}
              strokeDasharray="4 3"
            />
            <text
              x={(pSvgX + qSvgX) / 2}
              y={pSvgY + (qY >= y0 ? 15 : -7)}
              textAnchor="middle"
              className="fill-sky-700 dark:fill-sky-300 text-[10.5px] font-mono-tabular"
            >
              h = {h.toFixed(2)}
            </text>
            <text
              x={qSvgX + (h >= 0 ? 8 : -8)}
              y={(pSvgY + qSvgY) / 2 + 3}
              textAnchor={h >= 0 ? 'start' : 'end'}
              className="fill-sky-700 dark:fill-sky-300 text-[10.5px] font-mono-tabular"
            >
              Δy = {(qY - y0).toFixed(2)}
            </text>
          </g>
        )}

        {/* Tangent Line at Anchor P */}
        {showTangent && (
          <line
            x1={tangentSeg.x1}
            y1={tangentSeg.y1}
            x2={tangentSeg.x2}
            y2={tangentSeg.y2}
            stroke="currentColor"
            className="text-emerald-700 dark:text-emerald-400"
            strokeWidth={Math.abs(h) < 0.05 ? 2.4 : 1.7}
            strokeDasharray={Math.abs(h) < 0.05 ? undefined : '6 4'}
          />
        )}

        {/* Secant Line connecting P and Q */}
        {showSecant && Math.abs(h) > 1e-4 && (
          <line
            x1={secantSeg.x1}
            y1={secantSeg.y1}
            x2={secantSeg.x2}
            y2={secantSeg.y2}
            stroke="currentColor"
            className="text-[#0284C7] dark:text-[#60A5FA]"
            strokeWidth={2}
          />
        )}

        {/* Movable Q Handle */}
        {onChangeH && Math.abs(h) > 1e-4 && (
          <g
            data-handle="Q"
            onPointerDown={(e) => {
              e.stopPropagation();
              svgRef.current?.setPointerCapture(e.pointerId);
              dragModeRef.current = { kind: 'pointQ' };
              setActiveDrag('pointQ');
            }}
            className="cursor-ew-resize"
          >
            <circle cx={qSvgX} cy={qSvgY} r={14} fill="transparent" data-handle="Q" />
            <circle
              cx={qSvgX}
              cy={qSvgY}
              r={5.5}
              data-handle="Q"
              className="fill-[#0284C7] dark:fill-[#60A5FA] stroke-white dark:stroke-[#09090C]"
              strokeWidth={2}
            />
            <text
              x={qSvgX + 10}
              y={qSvgY - 10}
              data-handle="Q"
              className="fill-[#0369A1] dark:fill-[#7DD3FC] text-[11px] font-mono-tabular font-semibold"
            >
              Q({qX.toFixed(2)}, {qY.toFixed(2)})
            </text>
          </g>
        )}

        {/* Anchor P Handle */}
        <g
          data-handle="P"
          onPointerDown={(e) => {
            if (!onChangeX0) return;
            e.stopPropagation();
            svgRef.current?.setPointerCapture(e.pointerId);
            dragModeRef.current = { kind: 'pointP' };
            setActiveDrag('pointP');
          }}
          className={onChangeX0 ? 'cursor-ew-resize' : 'pointer-events-none'}
        >
          <circle cx={pSvgX} cy={pSvgY} r={15} fill="transparent" data-handle="P" />
          <circle
            cx={pSvgX}
            cy={pSvgY}
            r={6}
            data-handle="P"
            className="fill-[#B85435] dark:fill-[#E28564] stroke-white dark:stroke-[#09090C]"
            strokeWidth={2}
          />
          <text
            x={pSvgX + 10}
            y={pSvgY + 16}
            data-handle="P"
            className="fill-stone-900 dark:fill-zinc-100 text-[11px] font-mono-tabular font-semibold"
          >
            P({x0.toFixed(2)}, {y0.toFixed(2)})
          </text>
        </g>

        {/* Interactive Canvas Annotations */}
        {annotations.map((ann, idx) => {
          const pos = getAnnotationCoords(ann.anchor);
          const isSelected = selectedAnnotationId === ann.id;
          return (
            <g
              key={ann.id}
              data-handle="ann"
              onClick={(e) => {
                e.stopPropagation();
                onSelectAnnotation?.(ann.id);
              }}
              className="cursor-pointer"
            >
              <circle
                cx={pos.x}
                cy={pos.y}
                r={11}
                data-handle="ann"
                className={
                  isSelected
                    ? 'fill-stone-950 dark:fill-white stroke-white dark:stroke-stone-950'
                    : 'fill-[#FAF8F4] dark:fill-[#15151B] stroke-stone-900/35 dark:stroke-white/35'
                }
                strokeWidth={1.5}
              />
              <text
                x={pos.x}
                y={pos.y + 3.5}
                textAnchor="middle"
                data-handle="ann"
                className={`text-[10px] font-mono-tabular font-semibold ${
                  isSelected
                    ? 'fill-white dark:fill-stone-950'
                    : 'fill-stone-800 dark:fill-zinc-200'
                }`}
              >
                {idx + 1}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
};
