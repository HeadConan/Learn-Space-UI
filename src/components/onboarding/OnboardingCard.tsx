import React, { useState } from 'react';
import {
  FileText,
  FolderOpen,
  Headphones,
  MessageCircle,
  Sparkles,
  PenTool,
  CheckCircle2,
  Compass,
  ArrowUpRight,
  ChevronDown,
} from 'lucide-react';
import type { OnboardingItem, VisualScheme, FolderChildFile } from '../../data/onboardingItems';
import { KIND_LABELS } from '../../data/onboardingItems';
import type { ThemeMode } from './LeftRail';

interface OnboardingCardProps {
  item: OnboardingItem;
  scheme: VisualScheme;
  theme?: ThemeMode;
  isSelected: boolean;
  isDragging: boolean;
  isDimmed: boolean;
  isFolderExpanded: boolean;
  registerRef: (id: string, el: HTMLDivElement | null) => void;
  onPointerEnter: (id: string, e: React.PointerEvent<HTMLDivElement>) => void;
  onPointerLeave: (id: string) => void;
  onPointerDown: (id: string, e: React.PointerEvent<HTMLDivElement>) => void;
  onPointerMove: (e: React.PointerEvent<HTMLDivElement>, id?: string) => void;
  onPointerUp: (id: string, e: React.PointerEvent<HTMLDivElement>) => void;
  onToggleFolder: (id: string) => void;
  onOpenWorkspace: (item: OnboardingItem, subfile?: FolderChildFile) => void;
  isProvenanceHighlighted?: boolean;
  highlightSnippet?: string;
}

function renderHighlightedSnippet(text: string, snippet?: string) {
  if (!snippet || !snippet.trim()) return text;
  const clean = snippet.trim();
  const idx = text.toLowerCase().indexOf(clean.slice(0, 12).toLowerCase());
  if (idx === -1) {
    return (
      <mark className="bg-amber-300/75 text-stone-950 rounded px-1 py-0.5 not-italic">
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

function FileIcon({ kind }: { kind: FolderChildFile['kindLabel'] }) {
  switch (kind) {
    case 'AUDIO':
      return <Headphones className="w-3.5 h-3.5 text-stone-600 dark:text-zinc-400 shrink-0" />;
    case 'CANVAS':
      return <PenTool className="w-3.5 h-3.5 text-stone-600 dark:text-zinc-400 shrink-0" />;
    default:
      return <FileText className="w-3.5 h-3.5 text-stone-600 dark:text-zinc-400 shrink-0" />;
  }
}

export const OnboardingCard: React.FC<OnboardingCardProps> = ({
  item,
  scheme,
  theme = 'dark',
  isSelected,
  isDragging,
  isDimmed,
  isFolderExpanded,
  registerRef,
  onPointerEnter,
  onPointerLeave,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onToggleFolder,
  onOpenWorkspace,
  isProvenanceHighlighted = false,
  highlightSnippet,
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  const isDark = theme === 'dark';
  const isLiquidGlass = item.materialLayer === 'liquid-glass';
  const showGouacheCover = scheme === 'gouache' && Boolean(item.coverImage) && !imgFailed && !isLiquidGlass;

  // Liquid Glass Folder & Liquid Glass File
  if (isLiquidGlass) {
    const isFolder = item.kind === 'glass-folder';

    return (
      <div
        ref={(el) => registerRef(item.id, el)}
        onPointerEnter={(e) => onPointerEnter(item.id, e)}
        onPointerLeave={() => onPointerLeave(item.id)}
        onPointerDown={(e) => onPointerDown(item.id, e)}
        onPointerMove={(e) => onPointerMove(e, item.id)}
        onPointerUp={(e) => onPointerUp(item.id, e)}
        onPointerCancel={(e) => onPointerUp(item.id, e)}
        className={`jelly-optical-shell group absolute top-0 left-0 select-none touch-none will-change-transform ${
          isDragging ? 'cursor-grabbing' : 'cursor-grab'
        } ${isDimmed ? 'opacity-30' : 'opacity-100'} transition-opacity duration-200`}
        style={{ transformOrigin: 'center center' }}
      >
        {/* Folder top glass tab */}
        {isFolder && (
          <div
            className="liquid-glass-surface absolute -top-3 left-4 h-4 w-24 rounded-t-xl border-b-0 flex items-center px-2.5 pointer-events-none"
            style={{ zIndex: -1 }}
          >
            <span className="text-[10px] font-medium tracking-tight text-stone-600 dark:text-zinc-400 truncate">
              {item.childrenFiles?.length || 0} 份材料
            </span>
          </div>
        )}

        <div
          className={`liquid-glass-surface relative w-full h-full rounded-[24px] p-4 flex flex-col justify-between overflow-hidden transition-shadow duration-200 ${
            isProvenanceHighlighted
              ? 'ring-2 ring-[#D97757]/90 shadow-[0_0_0_7px_rgba(217,119,87,0.22)]'
              : isSelected
                ? 'ring-2 ring-stone-900/25 dark:ring-white/30'
                : ''
          }`}
        >
          {/* Real-time cursor Fresnel specular rim, chromatic dispersion & caustic sheen */}
          <span aria-hidden="true" className="jelly-fresnel-rim" />
          <span aria-hidden="true" className="jelly-chromatic-rim" />
          <span aria-hidden="true" className="jelly-caustic-sheen" />

          {/* Optional subtle tinted gouache whisper inside folder corner in gouache mode */}
          {scheme === 'gouache' && item.coverImage && !imgFailed && (
            <img
              src={item.coverImage}
              alt=""
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="jelly-parallax-slow absolute inset-0 w-full h-full object-cover opacity-[0.16] dark:opacity-[0.12] pointer-events-none mix-blend-multiply dark:mix-blend-screen"
            />
          )}

          {/* Diagonal specular glass highlight sweep */}
          <div
            aria-hidden="true"
            className="jelly-parallax-deep pointer-events-none absolute -inset-x-10 -top-12 h-24 rotate-[-12deg] bg-gradient-to-b from-white/55 via-white/15 to-transparent dark:from-white/10 dark:via-white/[0.03] dark:to-transparent opacity-70 group-hover:opacity-95 transition-opacity duration-300"
          />

          {/* Layered translucent document sheets peeking inside Liquid Glass Folder */}
          {isFolder && (
            <div aria-hidden="true" className="relative h-7 mb-1 pointer-events-none">
              <div className="liquid-glass-inner-sheet jelly-parallax-slow absolute left-1 top-1.5 right-6 h-5 rounded-md -rotate-1 opacity-85" />
              <div className="liquid-glass-inner-sheet jelly-parallax-deep absolute left-3 top-0.5 right-2 h-5 rounded-md rotate-1 opacity-95 flex items-center px-2">
                <div className="h-1 w-10 rounded-full bg-stone-400/40 dark:bg-zinc-500/40" />
              </div>
            </div>
          )}

          {/* Header */}
          <div className="jelly-parallax-slow relative z-10 flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-stone-500 dark:text-zinc-400">
                {isFolder ? (
                  <FolderOpen className="w-3.5 h-3.5 text-stone-700 dark:text-zinc-300 shrink-0" />
                ) : (
                  <FileText className="w-3.5 h-3.5 text-stone-700 dark:text-zinc-300 shrink-0" />
                )}
                <span className="truncate">{item.metaLine}</span>
              </div>
              <h3 className="mt-1 text-[15px] font-semibold leading-snug text-stone-900 dark:text-[#F3F2EE] tracking-tight line-clamp-2">
                {item.title}
              </h3>
            </div>

            {isFolder ? (
              <button
                type="button"
                aria-label="展开文件夹"
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleFolder(item.id);
                }}
                className="liquid-glass-subpill w-7 h-7 rounded-full flex items-center justify-center text-stone-700 dark:text-zinc-200 hover:bg-white/80 dark:hover:bg-white/15 transition-colors shrink-0"
              >
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform duration-200 ${
                    isFolderExpanded ? 'rotate-180' : ''
                  }`}
                />
              </button>
            ) : (
              <button
                type="button"
                aria-label="打开文件工作区"
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenWorkspace(item);
                }}
                className="liquid-glass-subpill w-7 h-7 rounded-full flex items-center justify-center text-stone-700 dark:text-zinc-200 hover:bg-white/80 dark:hover:bg-white/15 transition-colors shrink-0"
              >
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Body / Progress for file or Subtitle for folder */}
          <div className="relative z-10 mt-auto pt-2">
            {!isFolder && typeof item.progress === 'number' ? (
              <div>
                <p className="text-xs text-stone-600 dark:text-zinc-400 line-clamp-1 mb-2">{item.subtitle}</p>
                <div className="h-1.5 w-full rounded-full bg-stone-900/10 dark:bg-white/[0.08] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-stone-800/80 dark:bg-[#D97757]"
                    style={{ width: `${item.progress}%` }}
                  />
                </div>
              </div>
            ) : (
              <p className="text-xs text-stone-600 dark:text-zinc-400 line-clamp-2 leading-relaxed">
                {item.subtitle}
              </p>
            )}
          </div>
        </div>

        {/* Inline Liquid Glass Drawer when Folder is single-clicked */}
        {isFolder && isFolderExpanded && item.childrenFiles && (
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="liquid-glass-surface absolute left-0 right-0 top-[calc(100%+10px)] rounded-[20px] p-2.5 z-40 shadow-2xl overflow-hidden"
          >
            <span aria-hidden="true" className="jelly-fresnel-rim" />
            <span aria-hidden="true" className="jelly-chromatic-rim" />
            <div className="flex items-center justify-between px-2 pb-1.5 mb-1 border-b border-stone-900/8 dark:border-white/[0.08]">
              <span className="text-[11px] font-medium text-stone-600 dark:text-zinc-400">
                文件夹内容 · 点击直达工作区
              </span>
              <button
                type="button"
                onClick={() => onOpenWorkspace(item)}
                className="text-[11px] font-semibold text-stone-800 dark:text-[#F3F2EE] hover:underline whitespace-nowrap shrink-0"
              >
                整包进入
              </button>
            </div>
            <div className="space-y-1">
              {item.childrenFiles.map((file) => (
                <button
                  key={file.id}
                  type="button"
                  onClick={() => onOpenWorkspace(item, file)}
                  className="w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl hover:bg-white/75 dark:hover:bg-white/[0.08] text-left transition-colors group/file"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <FileIcon kind={file.kindLabel} />
                    <span className="text-xs font-medium text-stone-800 dark:text-zinc-200 truncate">
                      {file.name}
                    </span>
                  </div>
                  <span className="text-[11px] font-mono-tabular text-stone-500 dark:text-zinc-500 whitespace-nowrap shrink-0">
                    {file.meta}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  // Cognitive & Activity Layer (Scheme 1: Mineral Blocks / Scheme 2: Wax Pastel & Gouache)
  const isCourse = item.kind === 'course-session';
  const isNote = item.kind === 'externalization-note';
  const isSpark = item.kind === 'thought-spark';

  const useObsidianMineralPlate = isDark && !showGouacheCover;
  const textColor = showGouacheCover
    ? 'text-white'
    : useObsidianMineralPlate
      ? 'text-[#F3F2EE]'
      : undefined;

  return (
    <div
      ref={(el) => registerRef(item.id, el)}
      onPointerEnter={(e) => onPointerEnter(item.id, e)}
      onPointerLeave={() => onPointerLeave(item.id)}
      onPointerDown={(e) => onPointerDown(item.id, e)}
      onPointerMove={(e) => onPointerMove(e, item.id)}
      onPointerUp={(e) => onPointerUp(item.id, e)}
      onPointerCancel={(e) => onPointerUp(item.id, e)}
      className={`jelly-optical-shell group absolute top-0 left-0 select-none touch-none will-change-transform ${
        isDragging ? 'cursor-grabbing' : 'cursor-grab'
      } ${isDimmed ? 'opacity-30' : 'opacity-100'} transition-opacity duration-200`}
      style={{ transformOrigin: 'center center' }}
    >
      <div
        className={`relative w-full h-full rounded-[24px] p-5 flex flex-col justify-between overflow-hidden transition-shadow duration-200 border ${
          isProvenanceHighlighted
            ? 'border-[#D97757]/80 ring-2 ring-[#D97757]/90 shadow-[0_0_0_7px_rgba(217,119,87,0.22)]'
            : isSelected
              ? 'border-stone-900/25 dark:border-white/25 ring-2 ring-stone-900/20 dark:ring-white/20 shadow-lg'
              : 'border-stone-900/8 dark:border-white/[0.1] shadow-[0_14px_34px_-14px_rgba(28,25,23,0.18)] dark:shadow-[0_22px_48px_-14px_rgba(0,0,0,0.82)]'
        }`}
        style={
          showGouacheCover
            ? { backgroundColor: '#111115', color: '#FFFFFF' }
            : useObsidianMineralPlate
              ? {
                  background: `radial-gradient(circle at 86% 14%, ${item.blockBg}24 0%, transparent 56%), linear-gradient(160deg, #15151A 0%, #0E0E12 100%)`,
                  color: '#F3F2EE',
                  boxShadow:
                    'inset 0 1px 0 rgba(255,255,255,0.08), 0 22px 48px -14px rgba(0,0,0,0.8)',
                }
              : {
                  backgroundColor: item.blockBg,
                  color: item.blockText,
                }
        }
      >
        {/* Cursor-tracking Fresnel specular edge & restrained chromatic dispersion */}
        <span aria-hidden="true" className="jelly-fresnel-rim" />
        <span aria-hidden="true" className="jelly-chromatic-rim" />
        <span aria-hidden="true" className="jelly-caustic-sheen" />

        {/* Scheme 2: Wax Pastel & Gouache Cover + Contrast Scrim */}
        {showGouacheCover && item.coverImage && (
          <>
            <img
              src={item.coverImage}
              alt={item.title}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="jelly-parallax-slow absolute inset-0 w-full h-full object-cover pointer-events-none transition-transform duration-500 group-hover:scale-[1.03]"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 pointer-events-none bg-gradient-to-t from-black/88 via-black/38 to-black/18"
            />
          </>
        )}

        {/* Scheme 1 subtle visual motif for Knowledge Externalization Note */}
        {!showGouacheCover && isNote && (
          <svg
            aria-hidden="true"
            viewBox="0 0 180 70"
            className="jelly-parallax-deep absolute right-3 bottom-3 w-32 h-14 opacity-25 pointer-events-none"
          >
            <path
              d="M16 48 Q 54 12, 92 34 T 164 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeDasharray="4 4"
            />
            <circle cx="16" cy="48" r="5" fill="currentColor" />
            <circle cx="92" cy="34" r="6" fill="currentColor" />
            <circle cx="164" cy="20" r="4.5" fill="currentColor" />
          </svg>
        )}

        {/* Top metadata line (Zero-pill clean typography) */}
        <div className="jelly-parallax-slow relative z-10 flex items-center justify-between gap-2">
          <div
            className={`flex items-center gap-1.5 text-[11px] font-medium tracking-tight ${textColor || ''}`}
            style={
              showGouacheCover
                ? { color: 'rgba(255,255,255,0.88)' }
                : useObsidianMineralPlate
                  ? { color: '#A1A1AA' }
                  : { color: item.blockMuted }
            }
          >
            {useObsidianMineralPlate && (
              <span
                aria-hidden="true"
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: item.blockBg }}
              />
            )}
            {item.kind === 'dialogue-thread' && <MessageCircle className="w-3.5 h-3.5 shrink-0" />}
            {item.kind === 'practice-drill' && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
            {item.kind === 'open-exploration' && <Compass className="w-3.5 h-3.5 shrink-0" />}
            {item.kind === 'externalization-note' && <PenTool className="w-3.5 h-3.5 shrink-0" />}
            {item.kind === 'thought-spark' && <Sparkles className="w-3.5 h-3.5 shrink-0" />}
            <span className="truncate">{item.metaLine || KIND_LABELS[item.kind]}</span>
          </div>

          <button
            type="button"
            aria-label={`进入 ${item.title}`}
            onClick={(e) => {
              e.stopPropagation();
              onOpenWorkspace(item);
            }}
            className={`w-7 h-7 rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity shrink-0 ${
              showGouacheCover || useObsidianMineralPlate
                ? 'bg-black/45 text-white hover:bg-black/65 border border-white/15 backdrop-blur-sm'
                : 'bg-black/8 hover:bg-black/15'
            }`}
          >
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Main title & content */}
        <div className={`jelly-parallax-slow relative z-10 ${isCourse ? 'my-auto py-2' : 'mt-auto pt-2'}`}>
          {isCourse ? (
            <>
              <h3 className="font-display text-[28px] leading-[1.08] font-semibold tracking-tight text-balance">
                {item.title}
              </h3>
              {item.timeRange && (
                <p
                  className="mt-2.5 font-mono-tabular text-[15px] font-medium tracking-tight"
                  style={
                    showGouacheCover
                      ? { color: 'rgba(255,255,255,0.92)' }
                      : useObsidianMineralPlate
                        ? { color: '#D97757' }
                        : { color: item.blockMuted }
                  }
                >
                  {item.timeRange}
                </p>
              )}
              <p
                className="mt-2 text-xs leading-relaxed line-clamp-2"
                style={
                  showGouacheCover
                    ? { color: 'rgba(255,255,255,0.82)' }
                    : useObsidianMineralPlate
                      ? { color: '#A1A1AA' }
                      : { color: item.blockMuted }
                }
              >
                {item.subtitle}
              </p>
            </>
          ) : (
            <>
              <h3
                className={`${
                  isSpark ? 'text-[14px]' : 'text-[17px]'
                } font-semibold leading-snug tracking-tight text-balance`}
              >
                {isProvenanceHighlighted && !item.quote
                  ? renderHighlightedSnippet(item.title, highlightSnippet)
                  : item.title}
              </h3>
              {item.quote ? (
                <p
                  className="mt-1.5 text-xs leading-relaxed line-clamp-2 italic"
                  style={
                    showGouacheCover
                      ? { color: 'rgba(255,255,255,0.84)' }
                      : useObsidianMineralPlate
                        ? { color: '#A1A1AA' }
                        : { color: item.blockMuted }
                  }
                >
                  {isProvenanceHighlighted
                    ? renderHighlightedSnippet(item.quote, highlightSnippet)
                    : item.quote}
                </p>
              ) : (
                <p
                  className="mt-1 text-xs leading-relaxed line-clamp-2"
                  style={
                    showGouacheCover
                      ? { color: 'rgba(255,255,255,0.82)' }
                      : useObsidianMineralPlate
                        ? { color: '#A1A1AA' }
                        : { color: item.blockMuted }
                  }
                >
                  {isProvenanceHighlighted
                    ? renderHighlightedSnippet(item.subtitle, highlightSnippet)
                    : item.subtitle}
                </p>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};
