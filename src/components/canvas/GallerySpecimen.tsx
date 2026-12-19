import React, { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowUpRight, FileText, HelpCircle } from 'lucide-react';
import {
  CANVAS_ORIGIN_LABELS,
  type CanvasCognitiveShiftPair,
  type CanvasDiagramKind,
  type CanvasNode,
  type CanvasSpecimenMeta,
  type CanvasZoomLevel,
} from '../../data/canvasGraph';
import type { ThemeMode } from '../onboarding/LeftRail';

interface GallerySpecimenProps {
  node: CanvasNode;
  specimen: CanvasSpecimenMeta;
  dateTag: string;
  accentHex: string;
  theme?: ThemeMode;
  lod: CanvasZoomLevel;
  pinX: number;
  pinY: number;
  cardX: number;
  cardY: number;
  boxW: number;
  boxH: number;
  isSelected: boolean;
  isHovered: boolean;
  isConnectedToActive: boolean;
  isFadedAtL0: boolean;
  dimmedBySpotlight: boolean;
  hasOpenQuestion: boolean;
  openQuestionText?: string;
  cognitiveShift: CanvasCognitiveShiftPair | null;
  highlightSnippet?: string;
  onHoverChange: (hovered: boolean) => void;
  onInspectNode: (nodeId: string) => void;
  onOpenQuestion: (nodeId: string) => void;
  onJumpToWandering: (node: CanvasNode) => void;
  onOpenNote?: (node: CanvasNode) => void;
  onShiftModeChange?: (nodeId: string, mode: 'now' | 'then') => void;
}

/**
 * Bespoke crisp SVG Curatorial Diagrams embedded in PDF Facsimile specimens
 * so the 90-specimen scroll maintains rich visual diversity and geometric clarity.
 */
const SpecimenDiagram: React.FC<{
  kind: CanvasDiagramKind;
  accentHex: string;
  isDark: boolean;
}> = ({ kind, accentHex, isDark }) => {
  const gridStroke = isDark ? 'rgba(255,255,255,0.11)' : 'rgba(20,20,19,0.09)';
  const axisStroke = isDark ? 'rgba(255,255,255,0.22)' : 'rgba(20,20,19,0.18)';
  const subtleInk = isDark ? 'rgba(255,255,255,0.52)' : 'rgba(20,20,19,0.48)';
  const primaryInk = isDark ? '#F3F2EE' : '#141413';
  const copperInk = isDark ? '#E28564' : '#B85435';

  return (
    <div className="relative bg-[#F5F1E6] dark:bg-[#0C0C10] border border-[#141413]/12 dark:border-white/[0.08] p-2 overflow-hidden">
      {kind === 'eigenvector' && (
        <svg
          viewBox="0 0 216 102"
          className="w-full h-[94px] block select-none"
          aria-label="线性变换特征向量不变轴线示意图"
        >
          <g stroke={gridStroke} strokeWidth="0.75">
            <line x1="16" y1="82" x2="178" y2="24" />
            <line x1="34" y1="92" x2="196" y2="34" />
            <line x1="8" y1="64" x2="160" y2="10" />
            <line x1="36" y1="16" x2="108" y2="94" />
            <line x1="76" y1="10" x2="148" y2="88" />
            <line x1="116" y1="6" x2="188" y2="84" />
          </g>
          <line x1="108" y1="8" x2="108" y2="94" stroke={axisStroke} strokeWidth="0.8" strokeDasharray="2 2" />
          <line x1="16" y1="54" x2="202" y2="54" stroke={axisStroke} strokeWidth="0.8" strokeDasharray="2 2" />
          <line
            x1="108"
            y1="54"
            x2="134"
            y2="21"
            stroke={isDark ? 'rgba(255,255,255,0.36)' : 'rgba(20,20,19,0.34)'}
            strokeWidth="1.15"
            strokeDasharray="3 2"
          />
          <circle cx="134" cy="21" r="2.2" fill={isDark ? 'rgba(255,255,255,0.42)' : 'rgba(20,20,19,0.38)'} />
          <line x1="44" y1="77" x2="176" y2="29" stroke={accentHex} strokeWidth="1.9" strokeLinecap="round" />
          <polygon points="179,28 170,27 173,34" fill={accentHex} />
          <circle cx="108" cy="54" r="2.8" fill={primaryInk} />
          <line x1="108" y1="54" x2="144" y2="78" stroke={copperInk} strokeWidth="1.6" strokeLinecap="round" />
          <polygon points="147,80 143,73 139,79" fill={copperInk} />
          <text x="181" y="24" fill={accentHex} fontSize="8.5" fontFamily="JetBrains Mono, monospace" fontWeight="600">
            Av₁ = λ₁v₁
          </text>
          <text x="151" y="86" fill={copperInk} fontSize="8" fontFamily="JetBrains Mono, monospace" fontWeight="500">
            v₂
          </text>
          <text x="14" y="16" fill={subtleInk} fontSize="7" fontFamily="JetBrains Mono, monospace" letterSpacing="0.08em">
            INVARIANT AXIS
          </text>
        </svg>
      )}

      {kind === 'svd-ellipse' && (
        <svg viewBox="0 0 216 96" className="w-full h-[88px] block select-none" aria-label="SVD 单位圆到奇异值椭圆几何分解">
          <circle cx="46" cy="48" r="24" fill="none" stroke={isDark ? 'rgba(255,255,255,0.28)' : 'rgba(20,20,19,0.28)'} strokeWidth="1.2" />
          <line x1="46" y1="48" x2="64" y2="33" stroke={accentHex} strokeWidth="1.4" />
          <line x1="46" y1="48" x2="31" y2="30" stroke={copperInk} strokeWidth="1.4" />
          <text x="32" y="86" fill={subtleInk} fontSize="7.5" fontFamily="JetBrains Mono, monospace">
            Vᵀ (ORTHO)
          </text>
          <path d="M 80 48 L 104 48" stroke={isDark ? 'rgba(255,255,255,0.35)' : 'rgba(20,20,19,0.35)'} strokeWidth="1" strokeDasharray="2 2" />
          <polygon points="107,48 101,45 101,51" fill={isDark ? 'rgba(255,255,255,0.45)' : 'rgba(20,20,19,0.45)'} />
          <g transform="translate(158, 48) rotate(-22)">
            <ellipse cx="0" cy="0" rx="38" ry="16" fill={`${accentHex}22`} stroke={accentHex} strokeWidth="1.4" />
            <line x1="0" y1="0" x2="38" y2="0" stroke={accentHex} strokeWidth="1.7" />
            <line x1="0" y1="0" x2="0" y2="-16" stroke={copperInk} strokeWidth="1.5" />
          </g>
          <text x="132" y="86" fill={accentHex} fontSize="7.5" fontFamily="JetBrains Mono, monospace" fontWeight="600">
            UΣ (σ₁ &gt; σ₂)
          </text>
        </svg>
      )}

      {kind === 'phase-portrait' && (
        <svg viewBox="0 0 216 96" className="w-full h-[88px] block select-none" aria-label="等高线椭圆与优化梯度折线">
          <g transform="translate(110, 48) rotate(-18)">
            <ellipse cx="0" cy="0" rx="68" ry="26" fill="none" stroke={gridStroke} strokeWidth="1" />
            <ellipse cx="0" cy="0" rx="46" ry="17" fill="none" stroke={axisStroke} strokeWidth="1" />
            <ellipse cx="0" cy="0" rx="22" ry="8" fill={`${accentHex}20`} stroke={accentHex} strokeWidth="1.1" />
          </g>
          <polyline points="44,66 62,34 82,58 96,42 110,48" fill="none" stroke={copperInk} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="110" cy="48" r="2.8" fill={primaryInk} />
          <text x="14" y="16" fill={subtleInk} fontSize="7" fontFamily="JetBrains Mono, monospace">
            CONTOUR · λ₁ / λ₂
          </text>
        </svg>
      )}

      {kind === 'grammar-timeline' && (
        <svg viewBox="0 0 216 92" className="w-full h-[84px] block select-none" aria-label="西语过去时态与反事实时间轴">
          <path d="M 18 50 Q 52 40, 86 50 T 154 50 T 198 50" fill="none" stroke={copperInk} strokeWidth="1.6" strokeOpacity="0.65" />
          <line x1="78" y1="24" x2="78" y2="66" stroke={primaryInk} strokeWidth="1.4" />
          <circle cx="78" cy="48" r="3" fill={copperInk} />
          <path d="M 122 48 Q 152 26, 192 24" fill="none" stroke={accentHex} strokeWidth="1.4" strokeDasharray="3 2" />
          <text x="16" y="18" fill={subtleInk} fontSize="7" fontFamily="JetBrains Mono, monospace">
            IMPERFECTO ~~~~
          </text>
          <text x="128" y="18" fill={accentHex} fontSize="7" fontFamily="JetBrains Mono, monospace">
            SI HUBIERA...
          </text>
          <text x="64" y="80" fill={copperInk} fontSize="7.5" fontFamily="JetBrains Mono, monospace">
            SONÓ (快门动作)
          </text>
        </svg>
      )}

      {kind === 'attention-horizon' && (
        <svg viewBox="0 0 216 92" className="w-full h-[84px] block select-none" aria-label="中心心流与边缘静默感知同心域">
          <circle cx="108" cy="45" r="35" fill={`${accentHex}14`} stroke={accentHex} strokeOpacity="0.35" strokeDasharray="3 3" />
          <circle cx="108" cy="45" r="18" fill={isDark ? '#141419' : '#FCF9F2'} stroke={primaryInk} strokeOpacity="0.38" strokeWidth="1.1" />
          <circle cx="108" cy="45" r="3.2" fill={primaryInk} />
          <circle cx="142" cy="33" r="2.8" fill={copperInk} />
          <text x="14" y="16" fill={subtleInk} fontSize="7" fontFamily="JetBrains Mono, monospace">
            PERIPHERY SYNC
          </text>
          <text x="148" y="35" fill={copperInk} fontSize="7" fontFamily="JetBrains Mono, monospace">
            边缘轻注
          </text>
          <text x="108" y="78" textAnchor="middle" fill={primaryInk} fontSize="7.5" fontFamily="JetBrains Mono, monospace">
            FLOW CORE
          </text>
        </svg>
      )}

      {kind === 'forgetting-curve' && (
        <svg viewBox="0 0 216 92" className="w-full h-[84px] block select-none" aria-label="间隔重复提取曲线">
          <line x1="18" y1="74" x2="200" y2="74" stroke={axisStroke} strokeWidth="0.9" />
          <line x1="18" y1="16" x2="18" y2="74" stroke={axisStroke} strokeWidth="0.9" />
          <path d="M 18 20 Q 42 56, 108 70" fill="none" stroke={isDark ? 'rgba(255,255,255,0.28)' : 'rgba(20,20,19,0.26)'} strokeDasharray="2 2" strokeWidth="1.1" />
          <path d="M 18 20 Q 34 38, 52 46 L 52 20 Q 82 32, 114 40 L 114 20 Q 158 26, 198 32" fill="none" stroke={accentHex} strokeWidth="1.6" />
          <circle cx="52" cy="20" r="2.3" fill={copperInk} />
          <circle cx="114" cy="20" r="2.3" fill={copperInk} />
          <text x="132" y="17" fill={accentHex} fontSize="7" fontFamily="JetBrains Mono, monospace">
            RETRIEVAL +2x
          </text>
        </svg>
      )}
    </div>
  );
};

export const GallerySpecimen: React.FC<GallerySpecimenProps> = React.memo(
  ({
    node,
    specimen,
    dateTag,
    accentHex,
    theme = 'dark',
    lod,
    pinX,
    pinY,
    cardX,
    cardY,
    boxW,
    boxH,
    isSelected,
    isHovered,
    isConnectedToActive,
    isFadedAtL0,
    dimmedBySpotlight,
    hasOpenQuestion,
    openQuestionText,
    cognitiveShift,
    highlightSnippet,
    onHoverChange,
    onInspectNode,
    onOpenQuestion,
    onJumpToWandering,
    onOpenNote,
    onShiftModeChange,
  }) => {
    const [shiftMode, setShiftMode] = useState<'now' | 'then'>('now');
    const [imgFailed, setImgFailed] = useState(false);

    const handleSetShiftMode = (nextMode: 'now' | 'then') => {
      setShiftMode(nextMode);
      onShiftModeChange?.(node.id, nextMode);
    };

    const isDark = theme === 'dark';
    const isHero = specimen.salience === 'hero';
    const isL0Compact = lod === 'L0' && isFadedAtL0 && !isSelected && !isHovered;
    const showImage = Boolean(specimen.imageSrc) && !imgFailed;
    const activeQuote =
      shiftMode === 'then' && cognitiveShift
        ? cognitiveShift.thenQuote
        : shiftMode === 'now' && cognitiveShift
          ? cognitiveShift.nowQuote
          : specimen.highlightQuote || specimen.pullQuote || node.summary;

    const activeDiagramKind: CanvasDiagramKind | undefined =
      specimen.diagramKind || (specimen.hasVectorDiagram ? 'eigenvector' : undefined);

    const cardIsBelow = cardY >= pinY;
    const anchorEdgeOffsetY = isL0Compact ? 20 : Math.min(boxH * 0.48, 128);
    const targetRelX = cardX - pinX;
    const targetRelY = (cardIsBelow ? cardY - anchorEdgeOffsetY : cardY + anchorEdgeOffsetY) - pinY;
    const tetherPath = `M 0 0 C 0 ${Math.round(targetRelY * 0.52)}, ${Math.round(targetRelX)} ${Math.round(targetRelY * 0.48)}, ${Math.round(targetRelX)} ${Math.round(targetRelY)}`;

    const opacityClass = dimmedBySpotlight
      ? 'opacity-[0.22] saturate-[0.55]'
      : isL0Compact
        ? 'opacity-88 hover:opacity-100'
        : isFadedAtL0 && !isSelected && !isHovered
          ? 'opacity-60'
          : 'opacity-100';

    const depthScale = dimmedBySpotlight ? 0.97 : 1;

    const tetherStroke =
      isSelected || isHovered
        ? isDark
          ? 'rgba(243,242,238,0.72)'
          : 'rgba(20,20,19,0.58)'
        : isConnectedToActive
          ? accentHex
          : isDark
            ? 'rgba(255,255,255,0.22)'
            : 'rgba(20,20,19,0.22)';

    const renderPinAndTether = () => (
      <>
        <svg
          width="2"
          height="2"
          viewBox="0 0 2 2"
          overflow="visible"
          style={{ left: pinX, top: pinY, zIndex: isSelected || isHovered ? 23 : 10 }}
          className="pointer-events-none absolute overflow-visible"
          aria-hidden="true"
        >
          <path
            d={tetherPath}
            fill="none"
            stroke={tetherStroke}
            strokeWidth={isSelected || isHovered ? 1.25 : 0.9}
            strokeDasharray={specimen.kind === 'manuscript-folio' ? '2.5 2.5' : undefined}
          />
          <circle
            cx={Math.round(targetRelX)}
            cy={Math.round(targetRelY)}
            r={1.7}
            fill={isSelected ? (isDark ? '#F3F2EE' : '#141413') : accentHex}
            fillOpacity={0.78}
          />
        </svg>

        <button
          type="button"
          data-canvas-interactive="true"
          onClick={(e) => {
            e.stopPropagation();
            onInspectNode(node.id);
          }}
          aria-label={`定位节点：${node.title}`}
          style={{
            left: pinX,
            top: pinY,
            zIndex: isSelected ? 27 : isHovered ? 25 : 14,
          }}
          className="group absolute -translate-x-1/2 -translate-y-1/2 w-5 h-5 flex items-center justify-center cursor-pointer"
        >
          <span
            className="block rounded-full transition-transform duration-150 group-hover:scale-125"
            style={{
              width: isSelected ? 12 : isHero ? 10 : 8,
              height: isSelected ? 12 : isHero ? 10 : 8,
              backgroundColor: isSelected
                ? isDark
                  ? '#F3F2EE'
                  : '#141413'
                : isDark
                  ? '#0E0E12'
                  : '#FAF6ED',
              border: `2px solid ${
                isSelected ? (isDark ? '#F3F2EE' : '#141413') : accentHex
              }`,
              boxShadow: isSelected
                ? isDark
                  ? '0 0 0 4px rgba(243,242,238,0.16)'
                  : '0 0 0 4px rgba(20,20,19,0.10)'
                : isDark
                  ? '0 1px 6px rgba(0,0,0,0.75)'
                  : '0 1px 4px rgba(20,20,19,0.16)',
            }}
          />
        </button>
      </>
    );

    if (isL0Compact) {
      return (
        <div
          data-canvas-node="true"
          data-node-id={node.id}
          className={`transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${opacityClass}`}
          onMouseEnter={() => onHoverChange(true)}
          onMouseLeave={() => onHoverChange(false)}
        >
          {renderPinAndTether()}

          <div
            style={{
              left: cardX,
              top: cardY,
              width: boxW,
              transform: `translate(-50%, -50%) scale(${depthScale})`,
              zIndex: isConnectedToActive ? 17 : 9,
            }}
            className="absolute select-none transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
          >
            <button
              type="button"
              data-canvas-interactive="true"
              onClick={(e) => {
                e.stopPropagation();
                onInspectNode(node.id);
              }}
              className="w-full px-2.5 py-1.5 rounded-2xl text-left canvas-glass-milestone hover:brightness-[1.03] transition-all cursor-pointer"
            >
              <div className="flex items-center justify-between gap-1.5">
                <div className="flex items-center gap-1.5 min-w-0 font-mono-tabular text-[8.5px] tracking-[0.06em] text-stone-500 dark:text-zinc-400">
                  <span
                    className="w-1.5 h-1.5 rounded-full shrink-0"
                    style={{
                      backgroundColor: accentHex,
                      boxShadow: `0 0 6px ${accentHex}88`,
                    }}
                  />
                  <span className="truncate font-semibold" style={{ color: accentHex }}>
                    {specimen.accessionCode}
                  </span>
                  <span className="text-stone-300 dark:text-zinc-700">·</span>
                  <span className="truncate">{dateTag}</span>
                </div>
                {cognitiveShift && (
                  <span
                    aria-label="包含认知跃迁记录"
                    className="w-1.5 h-1.5 rounded-full bg-[#D97757] dark:bg-[#E89373] shrink-0"
                  />
                )}
              </div>
              <div className="mt-0.5 font-display text-[11.5px] font-medium text-[#141413] dark:text-[#F3F2EE] truncate">
                {node.title}
              </div>
            </button>
          </div>
        </div>
      );
    }

    const isUnboxedMarginalia = specimen.kind === 'manuscript-folio';

    const archetypeFrameClass =
      specimen.kind === 'art-plate'
        ? 'canvas-glass-node p-3 pb-3.5 rounded-[16px]'
        : specimen.kind === 'pdf-facsimile'
          ? 'canvas-glass-node px-3.5 py-3 rounded-[16px]'
          : specimen.kind === 'manuscript-folio'
            ? `px-2.5 py-2.5 rounded-[14px] transition-all duration-200 ${
                isSelected || isHovered || isConnectedToActive
                  ? 'canvas-glass-node'
                  : 'bg-transparent border border-transparent'
              }`
            : 'canvas-glass-node-slip px-3.5 py-3 rounded-[15px]';

    const frameShadow = isUnboxedMarginalia
      ? isSelected
        ? isDark
          ? 'inset 0 1px 0 rgba(255,255,255,0.2), 0 20px 44px -16px rgba(0,0,0,0.86), 0 0 0 1px rgba(243,242,238,0.45)'
          : 'inset 0 1px 0 rgba(255,255,255,0.95), 0 18px 40px -18px rgba(20,20,19,0.22), 0 0 0 1px rgba(20,20,19,0.3)'
        : isHovered || isConnectedToActive
          ? isDark
            ? 'inset 0 1px 0 rgba(255,255,255,0.14), 0 14px 32px -14px rgba(0,0,0,0.72)'
            : 'inset 0 1px 0 rgba(255,255,255,0.9), 0 12px 28px -16px rgba(20,20,19,0.16)'
          : 'none'
      : isSelected
        ? isDark
          ? `inset 0 1px 0 rgba(255,255,255,0.24), 0 26px 56px -16px rgba(0,0,0,0.92), 0 0 0 1.25px ${shiftMode === 'then' && cognitiveShift ? 'rgba(148,163,184,0.65)' : 'rgba(243,242,238,0.62)'}`
          : `inset 0 1px 0 rgba(255,255,255,1), 0 24px 48px -18px rgba(20,20,19,0.26), 0 0 0 1.25px ${shiftMode === 'then' && cognitiveShift ? 'rgba(100,116,139,0.55)' : 'rgba(20,20,19,0.55)'}`
        : isHovered || isConnectedToActive
          ? isDark
            ? `inset 0 1px 0 rgba(255,255,255,0.2), 0 20px 42px -14px rgba(0,0,0,0.86), 0 0 0 1px ${accentHex}55`
            : `inset 0 1px 0 rgba(255,255,255,0.98), 0 18px 36px -16px rgba(20,20,19,0.2), 0 0 0 1px ${accentHex}44`
          : isDark
            ? 'inset 0 1px 0 rgba(255,255,255,0.12), 0 14px 32px -16px rgba(0,0,0,0.78)'
            : 'inset 0 1px 0 rgba(255,255,255,0.92), 0 12px 28px -16px rgba(20,20,19,0.14), 0 2px 6px -2px rgba(20,20,19,0.05)';

    return (
      <div
        data-canvas-node="true"
        data-node-id={node.id}
        className={`transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${opacityClass}`}
        onMouseEnter={() => onHoverChange(true)}
        onMouseLeave={() => onHoverChange(false)}
      >
        {renderPinAndTether()}

        <div
          style={{
            left: cardX,
            top: cardY,
            width: boxW,
            transform: `translate(-50%, -50%) scale(${depthScale})`,
            zIndex: isSelected ? 26 : isHovered ? 24 : isConnectedToActive ? 18 : 12,
          }}
          className="absolute select-none transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
        >
          <motion.article
            data-canvas-interactive="true"
            onClick={(e) => {
              e.stopPropagation();
              onInspectNode(node.id);
            }}
            whileHover={{ y: -2.5 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            style={{ boxShadow: frameShadow }}
            className={`relative w-full cursor-pointer overflow-hidden ${archetypeFrameClass}`}
          >
            {/* Subtle top hairline accent for PDF facsimiles */}
            {specimen.kind === 'pdf-facsimile' && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute left-3.5 right-3.5 top-0 h-[1.5px] rounded-full opacity-75"
                style={{
                  background: `linear-gradient(90deg, ${accentHex} 0%, ${accentHex}33 65%, transparent 100%)`,
                }}
              />
            )}
            {/* Top Accession Header */}
            <div
              className={`flex items-center justify-between gap-2 text-[9.5px] font-mono-tabular tracking-[0.07em] text-stone-500 dark:text-zinc-400 ${
                isUnboxedMarginalia ? 'pt-1.5 border-t border-[#141413]/22 dark:border-white/[0.16]' : ''
              }`}
            >
              <span className="truncate uppercase">
                <span style={{ color: accentHex }} className="font-semibold">
                  {specimen.accessionCode}
                </span>
                <span className="mx-1 text-stone-300 dark:text-zinc-700">·</span>
                <span>{dateTag}</span>
              </span>

              <div className="flex items-center gap-1.5 shrink-0">
                {node.isNew && (
                  <span className="font-medium text-[#B85435] dark:text-[#E28564]">新汇入</span>
                )}
                {hasOpenQuestion && (
                  <button
                    type="button"
                    data-canvas-interactive="true"
                    title={openQuestionText || '查看开放追问'}
                    aria-label="查看关联开放问题"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenQuestion(node.id);
                    }}
                    className="inline-flex items-center gap-0.5 text-[#B85435] dark:text-[#E28564] hover:text-[#141413] dark:hover:text-white transition-colors cursor-pointer"
                  >
                    <HelpCircle className="w-3 h-3" />
                    <span>追问</span>
                  </button>
                )}
              </div>
            </div>

            {/* ARCHETYPE 1: ART PLATE */}
            {specimen.kind === 'art-plate' && (
              <div className="mt-2">
                <div className="rounded-[10px] overflow-hidden border border-[#141413]/10 dark:border-white/[0.08] bg-[#EFE8DA]/70 dark:bg-[#0B0B0F]">
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#EAE2D2] dark:bg-[#070709]">
                    {showImage ? (
                      <img
                        src={specimen.imageSrc}
                        alt={specimen.imageAlt || node.title}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        onError={() => setImgFailed(true)}
                        className="w-full h-full object-cover transition-transform duration-500 ease-out"
                      />
                    ) : (
                      <div
                        className="w-full h-full flex flex-col items-center justify-center p-3 text-center"
                        style={{
                          background: isDark
                            ? `radial-gradient(circle at 30% 25%, ${accentHex}30, rgba(11,11,15,0.96))`
                            : `radial-gradient(circle at 30% 25%, ${accentHex}24, rgba(239,234,224,0.95))`,
                        }}
                      >
                        <span className="font-mono-tabular text-[9px] tracking-[0.14em] text-stone-500 dark:text-zinc-400 uppercase">
                          {specimen.accessionCode}
                        </span>
                        <span className="mt-1 font-display text-xs text-stone-700 dark:text-zinc-200">
                          {node.domain}
                        </span>
                      </div>
                    )}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 ring-1 ring-inset ring-black/8 dark:ring-white/10"
                    />
                  </div>
                </div>

                <div className="mt-2.5 px-0.5">
                  <h3
                    className={`font-display font-semibold text-[#141413] dark:text-[#F3F2EE] leading-snug ${
                      isHero ? 'text-[16px]' : 'text-[14.5px]'
                    }`}
                  >
                    {node.title}
                  </h3>

                  {lod !== 'L0' && (
                    <AnimatePresence mode="wait" initial={false}>
                      <motion.div
                        key={`${node.id}-${shiftMode}`}
                        initial={{ opacity: 0, y: 2 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -2 }}
                        transition={{ duration: 0.14 }}
                        className="mt-1.5"
                      >
                        {cognitiveShift ? (
                          <p className="text-[11.5px] leading-relaxed text-stone-700 dark:text-zinc-300">
                            <span className="font-mono-tabular text-[10px] text-[#B85435] dark:text-[#E28564] mr-1">
                              {shiftMode === 'then'
                                ? cognitiveShift.thenLabel
                                : cognitiveShift.nowLabel}
                            </span>
                            {activeQuote}
                          </p>
                        ) : (
                          <p className="text-[11.5px] text-stone-600 dark:text-zinc-400 leading-relaxed line-clamp-2">
                            {specimen.pullQuote || node.summary}
                          </p>
                        )}
                      </motion.div>
                    </AnimatePresence>
                  )}
                </div>
              </div>
            )}

            {/* ARCHETYPE 2: PDF FACSIMILE */}
            {specimen.kind === 'pdf-facsimile' && (
              <div className="mt-2">
                <div className="text-[10px] font-mono-tabular text-stone-500 dark:text-zinc-400 truncate mb-1.5">
                  {specimen.docRef || CANVAS_ORIGIN_LABELS[node.origin]}
                </div>

                {activeDiagramKind ? (
                  <SpecimenDiagram kind={activeDiagramKind} accentHex={accentHex} isDark={isDark} />
                ) : (
                  <div className="bg-[#F5F1E6] dark:bg-[#0C0C10] border border-[#141413]/10 dark:border-white/[0.08] px-2.5 py-2 space-y-1.5">
                    <div className="flex items-center gap-2 opacity-40">
                      <span className="h-[2.5px] w-14 bg-stone-400 dark:bg-zinc-600" />
                      <span className="h-[2.5px] flex-1 bg-stone-300 dark:bg-zinc-700" />
                    </div>
                    <AnimatePresence mode="wait" initial={false}>
                      <motion.p
                        key={`${node.id}-${shiftMode}`}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.14 }}
                        className="text-[11.5px] leading-relaxed text-[#141413] dark:text-zinc-100"
                      >
                        <mark
                          className="px-1 py-0.5 rounded-[4px] text-[#141413] dark:text-[#F3F2EE] transition-colors duration-200"
                          style={{
                            backgroundColor:
                              shiftMode === 'then' && cognitiveShift
                                ? isDark
                                  ? 'rgba(148, 163, 184, 0.24)'
                                  : 'rgba(100, 116, 139, 0.16)'
                                : isDark
                                  ? 'rgba(217, 119, 87, 0.28)'
                                  : 'rgba(217, 119, 87, 0.20)',
                          }}
                        >
                          {activeQuote}
                        </mark>
                      </motion.p>
                    </AnimatePresence>
                    <div className="flex items-center gap-2 opacity-35">
                      <span className="h-[2.5px] w-20 bg-stone-400 dark:bg-zinc-600" />
                      <span className="h-[2.5px] w-10 bg-stone-300 dark:bg-zinc-700" />
                    </div>
                  </div>
                )}

                <h3
                  className={`mt-2.5 font-display font-semibold text-[#141413] dark:text-[#F3F2EE] leading-snug ${
                    isHero ? 'text-[15.5px]' : 'text-[14.5px]'
                  }`}
                >
                  {node.title}
                </h3>

                {lod !== 'L0' && activeDiagramKind && (
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.p
                      key={`${node.id}-diag-${shiftMode}`}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.14 }}
                      className="mt-1 text-[11.5px] text-stone-700 dark:text-zinc-300 leading-relaxed"
                    >
                      {cognitiveShift && shiftMode === 'then'
                        ? cognitiveShift.thenQuote
                        : specimen.highlightQuote || node.summary}
                    </motion.p>
                  </AnimatePresence>
                )}
              </div>
            )}

            {/* ARCHETYPE 3: MANUSCRIPT FOLIO */}
            {specimen.kind === 'manuscript-folio' && (
              <div className="mt-2 pb-1.5 border-b border-[#141413]/14 dark:border-white/[0.12]">
                <div className="flex items-start gap-2.5">
                  {showImage && (
                    <div className="w-[46px] h-[62px] overflow-hidden border border-[#141413]/18 dark:border-white/[0.14] bg-[#EAE2D2] dark:bg-[#0D0D11] shrink-0 shadow-[0_3px_8px_rgba(20,20,19,0.12)] dark:shadow-[0_6px_14px_rgba(0,0,0,0.6)]">
                      <img
                        src={specimen.imageSrc}
                        alt={specimen.imageAlt || node.title}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        onError={() => setImgFailed(true)}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <h3
                      className={`font-display font-semibold text-[#141413] dark:text-[#F3F2EE] leading-snug ${
                        isHero ? 'text-[15.5px]' : 'text-[14.5px]'
                      }`}
                    >
                      {node.title}
                    </h3>
                    {specimen.docRef && (
                      <div className="mt-0.5 text-[10.5px] text-stone-500 dark:text-zinc-400 truncate">
                        {specimen.docRef}
                      </div>
                    )}
                  </div>
                </div>

                {lod !== 'L0' && (specimen.pullQuote || node.summary) && (
                  <p className="mt-2 pt-1.5 border-t border-[#141413]/10 dark:border-white/[0.08] font-display italic text-[12px] text-[#2B2925] dark:text-zinc-300 leading-relaxed">
                    {specimen.pullQuote || node.summary}
                  </p>
                )}

                {lod !== 'L0' && specimen.wikilink && (
                  <div className="mt-1.5 font-mono-tabular text-[10px] text-stone-500 dark:text-zinc-500 truncate">
                    {specimen.wikilink}
                  </div>
                )}
              </div>
            )}

            {/* ARCHETYPE 4: DIALOGUE SLIP */}
            {specimen.kind === 'dialogue-slip' && (
              <div className="mt-2">
                <div className="flex items-start gap-2.5">
                  {showImage && (
                    <div className="w-11 h-11 overflow-hidden border border-[#141413]/14 dark:border-white/[0.12] bg-[#E4DAC7] dark:bg-[#0C0C10] shrink-0">
                      <img
                        src={specimen.imageSrc}
                        alt={specimen.imageAlt || node.title}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        onError={() => setImgFailed(true)}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <h3 className="font-display text-[14.5px] font-semibold text-[#141413] dark:text-[#F3F2EE] leading-snug">
                      {node.title}
                    </h3>
                    <div className="mt-0.5 text-[10px] font-mono-tabular text-stone-500 dark:text-zinc-400 truncate">
                      {specimen.docRef || CANVAS_ORIGIN_LABELS[node.origin]}
                    </div>
                  </div>
                </div>

                {lod !== 'L0' && (
                  <p className="mt-2 pt-2 border-t border-[#141413]/10 dark:border-white/[0.08] text-[11.5px] text-stone-700 dark:text-zinc-300 leading-relaxed">
                    {specimen.pullQuote || node.summary}
                  </p>
                )}
              </div>
            )}

            {/* Provenance Focus Highlight */}
            {highlightSnippet && (
              <div className="mt-2 pt-1.5 border-t border-[#B85435]/20 dark:border-[#D97757]/25 text-[10.5px] text-[#8A452A] dark:text-[#E89373] leading-snug">
                定位片段：{highlightSnippet}
              </div>
            )}

            {/* Playable Inline Micro-Interaction: Optical Segmented Past ⇄ Now Cognitive Shift */}
            {lod !== 'L0' && cognitiveShift && (
              <div className="mt-2.5 pt-2 border-t border-[#141413]/8 dark:border-white/[0.08] flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span
                    className={`w-1.5 h-1.5 rounded-full shrink-0 transition-colors duration-200 ${
                      shiftMode === 'then'
                        ? 'bg-slate-400 dark:bg-slate-400'
                        : 'bg-[#D97757] dark:bg-[#E89373] shadow-[0_0_6px_rgba(232,147,115,0.65)]'
                    }`}
                  />
                  <span
                    className={`font-mono-tabular text-[9.5px] truncate transition-colors duration-200 ${
                      shiftMode === 'then'
                        ? 'text-slate-500 dark:text-slate-400'
                        : 'text-[#9E462A] dark:text-[#E89373]'
                    }`}
                  >
                    {shiftMode === 'then' ? cognitiveShift.thenLabel : cognitiveShift.nowLabel}
                  </span>
                </div>

                <div
                  role="tablist"
                  aria-label="切换过去与现在理解"
                  data-canvas-interactive="true"
                  onPointerDown={(e) => e.stopPropagation()}
                  className="relative inline-flex items-center p-0.5 rounded-full bg-stone-900/[0.06] dark:bg-white/[0.06] border border-stone-900/[0.06] dark:border-white/[0.08] shrink-0"
                >
                  {(['then', 'now'] as const).map((mode) => {
                    const active = shiftMode === mode;
                    return (
                      <button
                        key={mode}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        data-canvas-interactive="true"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSetShiftMode(mode);
                        }}
                        className={`relative z-10 px-2 py-0.5 rounded-full text-[9.5px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                          active
                            ? mode === 'then'
                              ? 'text-slate-900 dark:text-slate-100'
                              : 'text-[#8A3B22] dark:text-[#FFD8C8]'
                            : 'text-stone-500 dark:text-zinc-400 hover:text-stone-800 dark:hover:text-zinc-200'
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId={`shift-pill-${node.id}`}
                            transition={{
                              type: 'spring',
                              stiffness: 460,
                              damping: 32,
                            }}
                            className={`absolute inset-0 rounded-full -z-10 ${
                              mode === 'then'
                                ? 'bg-white/95 dark:bg-slate-500/35 shadow-xs'
                                : 'bg-[#FDECE4] dark:bg-[#D97757]/32 shadow-xs'
                            }`}
                          />
                        )}
                        {mode === 'then' ? '过去' : '现在'}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Deep Reading (L2) Footer Strip */}
            {lod === 'L2' && (
              <div className="mt-2.5 pt-2 border-t border-[#141413]/10 dark:border-white/[0.08] space-y-2">
                {specimen.kind !== 'manuscript-folio' && (
                  <p className="text-[11px] text-stone-600 dark:text-zinc-400 leading-relaxed">
                    {node.summary}
                  </p>
                )}
                <div className="flex items-center justify-between gap-2 text-[10.5px]">
                  <button
                    type="button"
                    data-canvas-interactive="true"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => {
                      e.stopPropagation();
                      onJumpToWandering(node);
                    }}
                    className="inline-flex items-center gap-1 font-medium text-[#141413] dark:text-zinc-200 hover:text-[#B85435] dark:hover:text-[#E28564] transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <span>回 Wandering</span>
                    <ArrowUpRight className="w-3 h-3" />
                  </button>

                  {node.sourceNoteId && onOpenNote && (
                    <button
                      type="button"
                      data-canvas-interactive="true"
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenNote(node);
                      }}
                      className="inline-flex items-center gap-1 text-stone-500 dark:text-zinc-400 hover:text-[#141413] dark:hover:text-white transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <FileText className="w-3 h-3" />
                      <span>Notes 原文</span>
                    </button>
                  )}
                </div>
              </div>
            )}
          </motion.article>
        </div>
      </div>
    );
  }
);

GallerySpecimen.displayName = 'GallerySpecimen';
