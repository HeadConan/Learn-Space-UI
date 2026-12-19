import React, { useState } from 'react';
import { FileText, Play } from 'lucide-react';
import type { FolderBrowserNode } from '../../data/folderBrowserData';

interface FolderThumbnailProps {
  node: FolderBrowserNode;
}

/**
 * Hand-crafted miniature Finder-style document/folder/media previews
 * adapting cleanly between Vellum (light) and Obsidian (dark) themes.
 */
export const FolderThumbnail: React.FC<FolderThumbnailProps> = ({ node }) => {
  const [imgFailed, setImgFailed] = useState(false);

  // 1. Layered warm manila folder with peeking paper sheet
  if (node.kind === 'folder' || node.thumbnailVariant === 'folder-warm') {
    return (
      <div className="relative w-[132px] h-[106px] flex items-end justify-center select-none transition-transform duration-200 group-hover:-translate-y-0.5">
        {/* Back folder tab */}
        <div
          aria-hidden="true"
          className="absolute top-1 left-2 w-[56px] h-[22px] rounded-t-[10px] bg-[#F5D396] dark:bg-[#8E744B]"
        />
        {/* Back folder body */}
        <div
          aria-hidden="true"
          className="absolute top-[16px] inset-x-1.5 bottom-1 rounded-[12px] bg-[#F5D396] dark:bg-[#7A623E] shadow-[0_8px_20px_-10px_rgba(120,82,24,0.35)] dark:shadow-[0_10px_24px_-10px_rgba(0,0,0,0.6)]"
        />
        {/* Peeking inner white document sheets */}
        <div
          aria-hidden="true"
          className="absolute top-[10px] left-5 right-5 h-[56px] rounded-[6px] bg-white dark:bg-[#E7E4DC] -rotate-[4deg] shadow-sm border border-stone-900/[0.06] px-2 pt-2"
        >
          <div className="h-[2.5px] w-10 rounded-full bg-stone-300/80 mb-1.5" />
          <div className="h-[2px] w-14 rounded-full bg-stone-200/90 mb-1" />
          <div className="h-[2px] w-9 rounded-full bg-stone-200/70" />
        </div>
        <div
          aria-hidden="true"
          className="absolute top-[14px] left-6 right-4 h-[54px] rounded-[6px] bg-[#FFFEFC] dark:bg-[#F3F1EA] rotate-[3deg] shadow-sm border border-stone-900/[0.05] px-2 pt-2"
        >
          <div className="text-[7px] font-semibold tracking-tight text-stone-500 leading-none">
            01.0
          </div>
          <div className="mt-1.5 h-[2px] w-12 rounded-full bg-stone-200" />
        </div>
        {/* Front translucent cream folder flap */}
        <div
          aria-hidden="true"
          className="relative z-10 w-[122px] h-[74px] mb-1 rounded-[12px] bg-gradient-to-b from-[#FCE8BE] via-[#F9DCA1] to-[#F3CA82] dark:from-[#C7A977] dark:via-[#B39360] dark:to-[#9B7D4E] shadow-[inset_0_1px_0_rgba(255,255,255,0.65),0_10px_22px_-12px_rgba(92,62,18,0.4)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_14px_28px_-12px_rgba(0,0,0,0.72)]"
        />
      </div>
    );
  }

  // 2. Real image / artwork thumbnail (with CSS fallback)
  if (node.kind === 'image') {
    if (node.imageUrl && !imgFailed) {
      return (
        <div className="relative w-full max-w-[188px] aspect-[16/10.5] rounded-[12px] overflow-hidden shadow-[0_10px_26px_-10px_rgba(0,0,0,0.18)] dark:shadow-[0_12px_30px_-10px_rgba(0,0,0,0.7)] ring-1 ring-stone-900/[0.06] dark:ring-white/[0.08] bg-stone-100 dark:bg-[#1C1C20] transition-transform duration-200 group-hover:-translate-y-0.5">
          <img
            src={node.imageUrl}
            alt={node.name}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover"
          />
        </div>
      );
    }
    return (
      <div className="relative w-full max-w-[188px] aspect-[16/10.5] rounded-[12px] overflow-hidden bg-gradient-to-br from-[#F28C5C]/85 via-[#EFE7DC] to-[#7CA7E3]/85 dark:from-[#4C342B] dark:via-[#222228] dark:to-[#243248] flex items-center justify-center p-3 shadow-[0_10px_24px_-12px_rgba(0,0,0,0.2)]">
        <div className="bg-white/90 dark:bg-[#141418]/90 px-2.5 py-1 rounded text-[10px] font-medium text-stone-800 dark:text-zinc-200 text-center line-clamp-2 shadow-sm">
          {node.previewHeadline || node.name}
        </div>
      </div>
    );
  }

  // 3. Portrait PDF Report (Sage infographic cover like reference "Quarterly report.pdf")
  if (node.thumbnailVariant === 'pdf-report-sage') {
    return (
      <div className="relative w-[96px] h-[122px] rounded-[9px] bg-[#CFE0C3] dark:bg-[#232F25] shadow-[0_10px_24px_-10px_rgba(0,0,0,0.2)] dark:shadow-[0_12px_28px_-10px_rgba(0,0,0,0.72)] ring-1 ring-stone-900/[0.07] dark:ring-white/[0.09] p-2.5 flex flex-col justify-between overflow-hidden transition-transform duration-200 group-hover:-translate-y-0.5">
        <div>
          <div className="text-[6.5px] font-medium text-stone-700/80 dark:text-emerald-100/70 truncate">
            {node.previewHeadline || 'Report'}
          </div>
          <div className="mt-1.5 flex items-start justify-between gap-1">
            <div>
              <div className="text-[12px] font-semibold tracking-tight text-stone-900 dark:text-emerald-50 tabular-nums leading-none">
                {node.previewStat || '84.2%'}
              </div>
              <div className="mt-1.5 space-y-0.5">
                <div className="h-[2px] w-9 rounded-full bg-stone-700/20 dark:bg-emerald-100/20" />
                <div className="h-[2px] w-7 rounded-full bg-stone-700/15 dark:bg-emerald-100/15" />
                <div className="h-[2px] w-8 rounded-full bg-stone-700/15 dark:bg-emerald-100/15" />
              </div>
            </div>
            {/* Mini bar chart */}
            <div className="flex items-end gap-[2.5px] h-8 pt-1 shrink-0">
              <div className="w-[4.5px] h-3 rounded-t-[1px] bg-stone-800/75 dark:bg-emerald-200/75" />
              <div className="w-[4.5px] h-4.5 rounded-t-[1px] bg-stone-800/80 dark:bg-emerald-200/80" />
              <div className="w-[4.5px] h-5.5 rounded-t-[1px] bg-stone-800/85 dark:bg-emerald-200/85" />
              <div className="w-[4.5px] h-7 rounded-t-[1px] bg-stone-900 dark:bg-emerald-100" />
            </div>
          </div>
        </div>
        <div className="flex items-end justify-between gap-1 pt-2 border-t border-stone-900/10 dark:border-white/10">
          <div>
            <div className="text-[9.5px] font-semibold text-stone-900 dark:text-emerald-50 tabular-nums leading-none">
              38.6%
            </div>
            <div className="mt-1 h-[2px] w-8 rounded-full bg-stone-700/20 dark:bg-emerald-100/20" />
          </div>
          {/* Mini pie */}
          <div
            aria-hidden="true"
            className="w-7 h-7 rounded-full shrink-0"
            style={{
              background:
                'conic-gradient(#1f2922 0deg 140deg, #5e7e61 140deg 260deg, rgba(31,41,34,0.18) 260deg 360deg)',
            }}
          />
        </div>
      </div>
    );
  }

  // 4. Portrait PDF Table / Schedule sheet ("Financial tables.pdf" style)
  if (node.thumbnailVariant === 'pdf-table' || node.thumbnailVariant === 'pdf-notes') {
    return (
      <div className="relative w-[96px] h-[122px] rounded-[9px] bg-[#FFFFFF] dark:bg-[#19191D] shadow-[0_10px_24px_-10px_rgba(0,0,0,0.16)] dark:shadow-[0_12px_28px_-10px_rgba(0,0,0,0.72)] ring-1 ring-stone-900/[0.08] dark:ring-white/[0.1] p-2.5 flex flex-col overflow-hidden transition-transform duration-200 group-hover:-translate-y-0.5">
        <div className="text-[6.5px] font-semibold text-stone-800 dark:text-zinc-200 truncate pb-1.5 border-b border-stone-900/12 dark:border-white/12">
          {node.previewHeadline || node.name}
        </div>
        <div className="mt-1.5 h-[5px] w-full rounded-[1px] bg-[#2D3E33] dark:bg-[#415948]" />
        <div className="mt-1.5 space-y-[5px] flex-1">
          {[0.88, 0.72, 0.94, 0.65, 0.82, 0.76, 0.9, 0.58].map((ratio, idx) => (
            <div key={idx} className="flex items-center justify-between gap-1.5">
              <div
                className="h-[2.2px] rounded-full bg-stone-300/90 dark:bg-zinc-600"
                style={{ width: `${Math.round(ratio * 56)}%` }}
              />
              <div className="h-[2.2px] w-3.5 rounded-full bg-stone-200/90 dark:bg-zinc-700" />
            </div>
          ))}
        </div>
        <div className="pt-1 border-t border-stone-900/8 dark:border-white/8 flex items-center justify-between text-[6px] text-stone-400 dark:text-zinc-500">
          <span>{node.kind.toUpperCase()}</span>
          <span className="tabular-nums">{node.metaLabel}</span>
        </div>
      </div>
    );
  }

  // 5. Widescreen Slides — Lime/Sage dual-panel ("Quarterly presentation.pptx" style)
  if (node.thumbnailVariant === 'slides-lime' || node.thumbnailVariant === 'slides-obsidian') {
    return (
      <div className="relative w-full max-w-[188px] aspect-[16/10.5] rounded-[12px] overflow-hidden shadow-[0_10px_26px_-10px_rgba(0,0,0,0.16)] dark:shadow-[0_12px_30px_-10px_rgba(0,0,0,0.72)] ring-1 ring-stone-900/[0.07] dark:ring-white/[0.1] grid grid-cols-12 transition-transform duration-200 group-hover:-translate-y-0.5">
        <div className="col-span-5 bg-[#CFE878] dark:bg-[#3A4A27] p-2.5 flex flex-col justify-between">
          <div className="text-[7px] font-medium leading-tight text-stone-900/85 dark:text-lime-100/85 line-clamp-2">
            {node.previewHeadline || node.name}
          </div>
          <div className="text-[15px] font-semibold tracking-tight text-stone-950 dark:text-lime-50 tabular-nums leading-none">
            {node.previewStat || 'B1+'}
          </div>
          <div className="text-[6px] text-stone-700/80 dark:text-lime-200/70">Learn Space</div>
        </div>
        <div className="col-span-7 bg-[#F4F6EE] dark:bg-[#1B1F1B] p-2.5 flex flex-col justify-between">
          <div className="text-[6.5px] font-medium text-stone-600 dark:text-zinc-300 truncate">
            核心要点概览
          </div>
          <div className="flex items-center justify-around gap-1.5">
            {[
              { pct: 88, label: node.previewLines?.[0] || '理解' },
              { pct: 64, label: node.previewLines?.[1] || '应用' },
            ].map((ring) => (
              <div key={ring.label} className="flex flex-col items-center">
                <div
                  className="w-9 h-9 rounded-full flex items-center justify-center"
                  style={{
                    background: `conic-gradient(#26392c ${ring.pct * 3.6}deg, rgba(38,57,44,0.16) 0deg)`,
                  }}
                >
                  <div className="w-[27px] h-[27px] rounded-full bg-[#F4F6EE] dark:bg-[#1B1F1B] flex items-center justify-center text-[7px] font-semibold text-stone-800 dark:text-zinc-100 tabular-nums">
                    {ring.pct}%
                  </div>
                </div>
                <span className="mt-0.5 text-[5.5px] text-stone-500 dark:text-zinc-400 truncate max-w-[44px]">
                  {ring.label}
                </span>
              </div>
            ))}
          </div>
          <div className="h-[2px] w-full rounded-full bg-stone-900/8 dark:bg-white/10" />
        </div>
      </div>
    );
  }

  // 6. Widescreen Slides — Minimal Lavender/Stone editorial ("Business outlook.pptx" style)
  if (node.thumbnailVariant === 'slides-lavender') {
    return (
      <div className="relative w-full max-w-[188px] aspect-[16/10.5] rounded-[12px] overflow-hidden bg-[#F5F5F2] dark:bg-[#19191E] shadow-[0_10px_26px_-10px_rgba(0,0,0,0.14)] dark:shadow-[0_12px_30px_-10px_rgba(0,0,0,0.72)] ring-1 ring-stone-900/[0.07] dark:ring-white/[0.09] p-3 flex flex-col justify-between transition-transform duration-200 group-hover:-translate-y-0.5">
        <div className="text-[7.5px] font-semibold text-stone-800 dark:text-zinc-100 truncate">
          {node.previewHeadline || node.name}
        </div>
        <div className="grid grid-cols-4 gap-1.5 items-end flex-1 pt-2">
          <div className="h-9 rounded-[4px] bg-[#E5E6DC] dark:bg-[#2C2F29] p-1">
            <div className="h-[2px] w-5 rounded-full bg-stone-500/40" />
          </div>
          <div className="h-12 rounded-[4px] bg-[#DDE4D9] dark:bg-[#27332A] p-1">
            <div className="h-[2px] w-6 rounded-full bg-stone-500/40" />
          </div>
          <div className="h-14 rounded-[4px] bg-[#E3DEEC] dark:bg-[#312A3C] p-1">
            <div className="h-[2px] w-5 rounded-full bg-stone-500/40" />
          </div>
          <div className="h-16 rounded-[4px] bg-[#D8D3E4] dark:bg-[#282433] p-1">
            <div className="h-[2px] w-6 rounded-full bg-stone-500/40" />
          </div>
        </div>
      </div>
    );
  }

  // 7. Widescreen Canvas / Diagram / Dashboard ("Quarterly dashboard.html" style)
  if (node.kind === 'canvas' || node.thumbnailVariant === 'canvas-graph') {
    return (
      <div className="relative w-full max-w-[188px] aspect-[16/10.5] rounded-[12px] overflow-hidden bg-white dark:bg-[#16161B] shadow-[0_10px_26px_-10px_rgba(0,0,0,0.14)] dark:shadow-[0_12px_30px_-10px_rgba(0,0,0,0.72)] ring-1 ring-stone-900/[0.08] dark:ring-white/[0.1] p-2.5 flex flex-col justify-between transition-transform duration-200 group-hover:-translate-y-0.5">
        <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-stone-900/[0.07] dark:border-white/[0.08]">
          <div className="text-[7px] font-semibold text-stone-800 dark:text-zinc-200 truncate">
            {node.previewHeadline || node.name}
          </div>
          <div className="text-[6.5px] tabular-nums text-stone-400 dark:text-zinc-500 shrink-0">
            {node.previewStat || '9'} nodes
          </div>
        </div>
        <svg
          viewBox="0 0 160 66"
          aria-hidden="true"
          className="w-full flex-1 mt-1 overflow-visible"
        >
          <path
            d="M28 42 C 56 40, 56 18, 86 18 S 118 46, 138 30"
            fill="none"
            className="stroke-stone-300 dark:stroke-zinc-600"
            strokeWidth="1.5"
          />
          <path
            d="M28 42 C 52 54, 72 52, 102 48"
            fill="none"
            className="stroke-[#D97757]/60"
            strokeWidth="1.5"
            strokeDasharray="3 2"
          />
          <rect x="10" y="34" width="32" height="16" rx="4" className="fill-[#CFE0C3] dark:fill-[#2B3B2E]" />
          <rect x="68" y="10" width="36" height="16" rx="4" className="fill-[#FCE4B3] dark:fill-[#493D28]" />
          <rect x="86" y="40" width="32" height="16" rx="4" className="fill-[#D7E6F5] dark:fill-[#263445]" />
          <circle cx="138" cy="30" r="8" className="fill-[#D97757]/85" />
        </svg>
      </div>
    );
  }

  // 8. Spreadsheet / CSV — Dark analytics variant ("Business analysis.xlsx" style)
  if (node.thumbnailVariant === 'csv-dark') {
    return (
      <div className="relative w-full max-w-[188px] aspect-[16/10.5] rounded-[12px] overflow-hidden bg-[#171C19] dark:bg-[#161B18] shadow-[0_10px_26px_-10px_rgba(0,0,0,0.28)] dark:shadow-[0_12px_30px_-10px_rgba(0,0,0,0.78)] ring-1 ring-black/15 dark:ring-white/[0.1] p-2.5 flex flex-col justify-between transition-transform duration-200 group-hover:-translate-y-0.5">
        <div className="flex items-center justify-between">
          <div className="text-[7px] font-medium text-emerald-100/80 truncate max-w-[115px]">
            {node.previewHeadline || node.name}
          </div>
          <div className="text-[9px] font-semibold text-lime-200 tabular-nums">
            {node.previewStat || '84%'}
          </div>
        </div>
        <div className="grid grid-cols-12 gap-2 items-end flex-1 pt-2">
          <div className="col-span-8 h-full rounded-[5px] bg-white/[0.04] p-1 flex items-end">
            <svg viewBox="0 0 100 40" className="w-full h-full" aria-hidden="true">
              <path
                d="M0 32 L18 26 L38 28 L58 18 L78 21 L100 8 L100 40 L0 40 Z"
                fill="rgba(163, 217, 119, 0.22)"
              />
              <path
                d="M0 32 L18 26 L38 28 L58 18 L78 21 L100 8"
                fill="none"
                stroke="#A3D977"
                strokeWidth="1.8"
              />
            </svg>
          </div>
          <div className="col-span-4 flex items-center justify-center h-full">
            <div
              className="w-10 h-10 rounded-full"
              style={{
                background:
                  'conic-gradient(#D98A4E 0deg 145deg, #6EA37A 145deg 260deg, rgba(255,255,255,0.16) 260deg 360deg)',
              }}
            />
          </div>
        </div>
      </div>
    );
  }

  // 9. Spreadsheet / CSV — Light grid variant ("Operating data.xlsx" style)
  if (node.kind === 'csv' || node.thumbnailVariant === 'csv-light') {
    return (
      <div className="relative w-full max-w-[188px] aspect-[16/10.5] rounded-[12px] overflow-hidden bg-white dark:bg-[#19191E] shadow-[0_10px_26px_-10px_rgba(0,0,0,0.14)] dark:shadow-[0_12px_30px_-10px_rgba(0,0,0,0.72)] ring-1 ring-stone-900/[0.08] dark:ring-white/[0.1] flex flex-col transition-transform duration-200 group-hover:-translate-y-0.5">
        <div className="h-4 bg-[#26382C] dark:bg-[#2F4336] px-2 flex items-center justify-between">
          <span className="text-[6.2px] font-medium text-white/90 truncate">
            {node.previewHeadline || node.name}
          </span>
        </div>
        <div className="flex-1 p-2 grid grid-rows-5 gap-y-1">
          {[0, 1, 2, 3, 4].map((r) => (
            <div
              key={r}
              className={`grid grid-cols-4 gap-1.5 items-center border-b border-stone-900/[0.05] dark:border-white/[0.06] pb-0.5 ${
                r === 0 ? 'opacity-90' : 'opacity-65'
              }`}
            >
              <div className="h-[3px] rounded-full bg-stone-500/45 dark:bg-zinc-500" />
              <div className="h-[3px] rounded-full bg-stone-300 dark:bg-zinc-700" />
              <div className="h-[3px] rounded-full bg-stone-300 dark:bg-zinc-700" />
              <div className="h-[3px] rounded-full bg-stone-400/50 dark:bg-zinc-600" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  // 10. Audio / Video Media Frame ("Quarterly highlights.mp4" style)
  if (node.kind === 'audio' || node.thumbnailVariant === 'media-sage' || node.thumbnailVariant === 'media-warm') {
    return (
      <div className="relative w-full max-w-[188px] aspect-[16/10.5] rounded-[12px] overflow-hidden bg-[#C7D9BB] dark:bg-[#243025] shadow-[0_10px_26px_-10px_rgba(0,0,0,0.2)] dark:shadow-[0_12px_30px_-10px_rgba(0,0,0,0.75)] ring-1 ring-stone-900/[0.08] dark:ring-white/[0.1] p-2.5 flex flex-col justify-between transition-transform duration-200 group-hover:-translate-y-0.5">
        <div className="text-[6.5px] font-medium text-stone-800/80 dark:text-emerald-100/75 truncate">
          {node.previewHeadline || node.name}
        </div>
        <div className="relative flex items-center justify-between px-1">
          <span className="text-[12px] font-semibold tracking-tight text-stone-900/85 dark:text-emerald-50 tabular-nums">
            {node.previewStat || '06:42'}
          </span>
          {/* Center translucent play button */}
          <div className="w-8 h-8 rounded-full bg-stone-900/55 dark:bg-black/55 backdrop-blur-sm flex items-center justify-center text-white shadow-md">
            <Play className="w-3.5 h-3.5 fill-white ml-0.5" />
          </div>
          <div
            className="w-8 h-8 rounded-full flex items-center justify-center"
            style={{
              background: 'conic-gradient(#243929 0deg 290deg, rgba(36,57,41,0.16) 290deg 360deg)',
            }}
          >
            <div className="w-6 h-6 rounded-full bg-[#C7D9BB] dark:bg-[#243025]" />
          </div>
        </div>
        {/* Scrubber bar */}
        <div className="flex items-center gap-1.5">
          <div className="h-[2.5px] flex-1 rounded-full bg-stone-900/20 dark:bg-white/20 overflow-hidden">
            <div className="h-full w-2/5 rounded-full bg-stone-900/80 dark:bg-emerald-200" />
          </div>
        </div>
      </div>
    );
  }

  // 11. Portrait Markdown / DOCX Brief ("Research brief revised.docx" style)
  const accentColor =
    node.thumbnailVariant === 'doc-rose'
      ? '#C26D53'
      : node.thumbnailVariant === 'doc-sand'
        ? '#A68A5B'
        : '#556B7D';

  return (
    <div className="relative w-[96px] h-[122px] rounded-[9px] bg-[#FFFFFF] dark:bg-[#19191E] shadow-[0_10px_24px_-10px_rgba(0,0,0,0.16)] dark:shadow-[0_12px_28px_-10px_rgba(0,0,0,0.72)] ring-1 ring-stone-900/[0.08] dark:ring-white/[0.1] p-2.5 flex flex-col overflow-hidden transition-transform duration-200 group-hover:-translate-y-0.5">
      <div
        className="text-[7px] font-semibold leading-snug text-stone-900 dark:text-zinc-100 line-clamp-2 pb-1"
        style={{ borderBottom: `1.5px solid ${accentColor}` }}
      >
        {node.previewHeadline || node.name.replace(/\.[^.]+$/, '')}
      </div>
      <div className="mt-2 space-y-1 flex-1 overflow-hidden">
        {(node.previewLines && node.previewLines.length > 0
          ? node.previewLines
          : ['核心摘要与要点记录', '已关联学习上下文', '点击打开编辑全文']
        ).map((line, i) => (
          <p
            key={i}
            className="text-[5.5px] leading-[1.35] text-stone-500 dark:text-zinc-400 line-clamp-2"
          >
            {line}
          </p>
        ))}
        <div className="pt-1 space-y-[3.5px]">
          <div className="h-[2px] w-full rounded-full bg-stone-200/90 dark:bg-zinc-700" />
          <div className="h-[2px] w-4/5 rounded-full bg-stone-200/75 dark:bg-zinc-700/80" />
          <div className="h-[2px] w-3/5 rounded-full bg-stone-200/60 dark:bg-zinc-700/60" />
        </div>
      </div>
      <div className="pt-1 flex items-center gap-1 text-[5.5px] text-stone-400 dark:text-zinc-500">
        <FileText className="w-2.5 h-2.5 shrink-0" />
        <span className="uppercase tracking-wider">{node.kind}</span>
      </div>
    </div>
  );
};
