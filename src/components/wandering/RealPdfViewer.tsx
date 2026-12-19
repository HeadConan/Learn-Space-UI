import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import type { PDFDocumentProxy, PDFPageProxy } from 'pdfjs-dist';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  Upload,
  FileText,
  Sparkles,
  Quote,
  Loader2,
  AlertCircle,
  X,
  MousePointer2,
  Highlighter,
  StickyNote,
  Layers,
  Trash2,
  Check,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { PdfCatalogDoc } from '../../data/pdfDocuments';
import {
  ANNOTATION_PALETTE,
  type PdfAnnotation,
  type PdfAnnotationColor,
  type PdfAnnotationRect,
} from '../../data/onboardingItems';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

type AnnotationToolMode = 'select' | 'highlight' | 'note';

interface PendingNoteDraft {
  pageNumber: number;
  anchorXPct: number;
  anchorYPct: number;
  excerpt: string;
  rects: PdfAnnotationRect[];
}

interface RealPdfViewerProps {
  activeDoc: PdfCatalogDoc;
  catalog: PdfCatalogDoc[];
  uploadedFile: { name: string; data: Uint8Array } | null;
  displayLabel?: string;
  annotations: PdfAnnotation[];
  onAddAnnotation: (
    annotation: Omit<PdfAnnotation, 'id' | 'createdAt'>
  ) => void;
  onUpdateAnnotation: (id: string, noteText: string) => void;
  onDeleteAnnotation: (id: string) => void;
  onSelectCatalogDoc: (docId: string) => void;
  onUploadPdf: (name: string, data: Uint8Array) => void;
  onQuoteText: (excerpt: string) => void;
  onQuickAskText: (excerpt: string, prompt: string) => void;
  onTriggerFloatingInsight: (prompt: string) => void;
  onExtractedText: (summaryText: string) => void;
  onActiveSelectionChange?: (
    selection: {
      text: string;
      docId: string;
      docLabel: string;
      pageNumber: number;
    } | null
  ) => void;
}

interface PdfPageCanvasProps {
  pdf: PDFDocumentProxy;
  pageNumber: number;
  targetWidth: number;
  zoomMultiplier: number;
  toolMode: AnnotationToolMode;
  activeColor: PdfAnnotationColor;
  pageAnnotations: PdfAnnotation[];
  activeNoteId: string | null;
  pendingNote: PendingNoteDraft | null;
  onSelectNote: (id: string | null) => void;
  onCreateHighlight: (
    pageNumber: number,
    excerpt: string,
    rects: PdfAnnotationRect[],
    anchorXPct: number,
    anchorYPct: number
  ) => void;
  onOpenNoteDraft: (draft: PendingNoteDraft) => void;
  onSubmitPendingNote: (text: string) => void;
  onCancelPendingNote: () => void;
  onUpdateAnnotation: (id: string, noteText: string) => void;
  onDeleteAnnotation: (id: string) => void;
  onQuoteText: (excerpt: string) => void;
  setPageRef: (pageNum: number, el: HTMLDivElement | null) => void;
  onVisible: (pageNum: number) => void;
}

function getSelectionRectsForPage(
  range: Range,
  pageEl: HTMLDivElement
): PdfAnnotationRect[] {
  const pageRect = pageEl.getBoundingClientRect();
  if (pageRect.width <= 0 || pageRect.height <= 0) return [];
  const rawRects = Array.from(range.getClientRects());
  const normalized: PdfAnnotationRect[] = [];

  for (const r of rawRects) {
    if (r.width < 2 || r.height < 2) continue;
    // Ensure rect intersects this page wrapper
    const left = Math.max(pageRect.left, r.left);
    const right = Math.min(pageRect.right, r.right);
    const top = Math.max(pageRect.top, r.top);
    const bottom = Math.min(pageRect.bottom, r.bottom);
    if (right - left < 2 || bottom - top < 2) continue;

    normalized.push({
      xPct: ((left - pageRect.left) / pageRect.width) * 100,
      yPct: ((top - pageRect.top) / pageRect.height) * 100,
      wPct: ((right - left) / pageRect.width) * 100,
      hPct: ((bottom - top) / pageRect.height) * 100,
    });
  }
  return normalized;
}

const PdfPageCanvas: React.FC<PdfPageCanvasProps> = ({
  pdf,
  pageNumber,
  targetWidth,
  zoomMultiplier,
  toolMode,
  activeColor,
  pageAnnotations,
  activeNoteId,
  pendingNote,
  onSelectNote,
  onCreateHighlight,
  onOpenNoteDraft,
  onSubmitPendingNote,
  onCancelPendingNote,
  onUpdateAnnotation,
  onDeleteAnnotation,
  onQuoteText,
  setPageRef,
  onVisible,
}) => {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const textLayerRef = useRef<HTMLDivElement | null>(null);

  const [dimensions, setDimensions] = useState<{ w: number; h: number }>({
    w: 560,
    h: 724,
  });

  // Area drag box state when dragging in highlight mode over non-text diagrams
  const dragBoxStartRef = useRef<{ x: number; y: number } | null>(null);
  const [dragBoxPreview, setDragBoxPreview] = useState<PdfAnnotationRect | null>(
    null
  );

  // Local editing state for pending note & existing note
  const [draftText, setDraftText] = useState('');
  const [editingNoteText, setEditingNoteText] = useState('');

  useEffect(() => {
    if (pendingNote?.pageNumber === pageNumber) {
      setDraftText('');
    }
  }, [pendingNote, pageNumber]);

  useEffect(() => {
    const active = pageAnnotations.find((a) => a.id === activeNoteId);
    if (active) {
      setEditingNoteText(active.noteText || '');
    }
  }, [activeNoteId, pageAnnotations]);

  useEffect(() => {
    const el = wrapperRef.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.35) {
            onVisible(pageNumber);
          }
        }
      },
      { threshold: [0.35] }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [pageNumber, onVisible]);

  useEffect(() => {
    let cancelled = false;
    let activeRenderTask: { cancel: () => void } | null = null;
    let activeTextLayer: { cancel: () => void } | null = null;

    async function renderPage() {
      let page: PDFPageProxy;
      try {
        page = await pdf.getPage(pageNumber);
      } catch {
        return;
      }
      if (cancelled) return;

      const baseViewport = page.getViewport({ scale: 1 });
      const fitScale = Math.max(0.4, (targetWidth / baseViewport.width) * zoomMultiplier);
      const viewport = page.getViewport({ scale: fitScale });
      const outputScale = Math.min(window.devicePixelRatio || 1, 2.5);

      const canvas = canvasRef.current;
      const textDiv = textLayerRef.current;
      if (!canvas || !textDiv) return;

      const cssW = Math.floor(viewport.width);
      const cssH = Math.floor(viewport.height);
      setDimensions({ w: cssW, h: cssH });

      canvas.width = Math.floor(viewport.width * outputScale);
      canvas.height = Math.floor(viewport.height * outputScale);
      canvas.style.width = `${cssW}px`;
      canvas.style.height = `${cssH}px`;

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const renderTask = page.render({
        canvasContext: ctx,
        canvas,
        viewport,
        transform:
          outputScale !== 1
            ? [outputScale, 0, 0, outputScale, 0, 0]
            : undefined,
      });
      activeRenderTask = renderTask;

      try {
        await renderTask.promise;
      } catch {
        return;
      }
      if (cancelled) return;

      try {
        const textContent = await page.getTextContent();
        if (cancelled) return;

        textDiv.innerHTML = '';
        textDiv.style.width = `${cssW}px`;
        textDiv.style.height = `${cssH}px`;
        textDiv.style.setProperty('--total-scale-factor', String(viewport.scale));

        const textLayer = new pdfjsLib.TextLayer({
          textContentSource: textContent,
          container: textDiv,
          viewport,
        });
        activeTextLayer = textLayer;
        await textLayer.render();
      } catch {
        // Ignore cancelled text layer render
      }
    }

    renderPage();

    return () => {
      cancelled = true;
      try {
        activeRenderTask?.cancel();
        activeTextLayer?.cancel();
      } catch {
        // no-op
      }
    };
  }, [pdf, pageNumber, targetWidth, zoomMultiplier]);

  const handlePageMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('[data-annotation-ui="true"]')) {
      return;
    }
    if (toolMode !== 'highlight') return;
    const pageEl = wrapperRef.current;
    if (!pageEl) return;
    const rect = pageEl.getBoundingClientRect();
    dragBoxStartRef.current = {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
    setDragBoxPreview(null);
  };

  const handlePageMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (toolMode !== 'highlight' || !dragBoxStartRef.current) return;
    const selText = window.getSelection()?.toString().trim() || '';
    if (selText.length >= 2) {
      setDragBoxPreview(null);
      return;
    }
    const pageEl = wrapperRef.current;
    if (!pageEl) return;
    const rect = pageEl.getBoundingClientRect();
    const curX = e.clientX - rect.left;
    const curY = e.clientY - rect.top;
    const dx = Math.abs(curX - dragBoxStartRef.current.x);
    const dy = Math.abs(curY - dragBoxStartRef.current.y);
    if (dx < 10 && dy < 10) return;

    const x = Math.min(dragBoxStartRef.current.x, curX);
    const y = Math.min(dragBoxStartRef.current.y, curY);
    setDragBoxPreview({
      xPct: (x / rect.width) * 100,
      yPct: (y / rect.height) * 100,
      wPct: (dx / rect.width) * 100,
      hPct: (dy / rect.height) * 100,
    });
  };

  const handlePageMouseUp = (e: React.MouseEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('[data-annotation-ui="true"]')) {
      dragBoxStartRef.current = null;
      setDragBoxPreview(null);
      return;
    }
    const pageEl = wrapperRef.current;
    if (!pageEl) return;
    const pageRect = pageEl.getBoundingClientRect();

    if (toolMode === 'note') {
      const sel = window.getSelection();
      const selText = sel?.toString().replace(/\s+/g, ' ').trim() || '';
      const rects =
        selText.length >= 2 && sel?.rangeCount
          ? getSelectionRectsForPage(sel.getRangeAt(0), pageEl)
          : [];
      const xPct = Math.max(
        6,
        Math.min(92, ((e.clientX - pageRect.left) / pageRect.width) * 100)
      );
      const yPct = Math.max(
        4,
        Math.min(94, ((e.clientY - pageRect.top) / pageRect.height) * 100)
      );
      sel?.removeAllRanges();
      onOpenNoteDraft({
        pageNumber,
        anchorXPct: xPct,
        anchorYPct: yPct,
        excerpt: selText.slice(0, 180),
        rects,
      });
      return;
    }

    if (toolMode === 'highlight') {
      const sel = window.getSelection();
      const selText = sel?.toString().replace(/\s+/g, ' ').trim() || '';
      if (selText.length >= 2 && sel?.rangeCount) {
        const rects = getSelectionRectsForPage(sel.getRangeAt(0), pageEl);
        if (rects.length > 0) {
          const first = rects[0];
          onCreateHighlight(
            pageNumber,
            selText.slice(0, 260),
            rects,
            Math.min(94, first.xPct + first.wPct),
            first.yPct
          );
          sel.removeAllRanges();
          dragBoxStartRef.current = null;
          setDragBoxPreview(null);
          return;
        }
      }

      if (dragBoxPreview && dragBoxPreview.wPct > 2 && dragBoxPreview.hPct > 1.2) {
        onCreateHighlight(
          pageNumber,
          `第 ${pageNumber} 页版面/图表重点标注`,
          [dragBoxPreview],
          Math.min(94, dragBoxPreview.xPct + dragBoxPreview.wPct),
          dragBoxPreview.yPct
        );
      }

      dragBoxStartRef.current = null;
      setDragBoxPreview(null);
    }
  };

  const activeNote = pageAnnotations.find((a) => a.id === activeNoteId);

  return (
    <div
      ref={(el) => {
        wrapperRef.current = el;
        setPageRef(pageNumber, el);
      }}
      onMouseDown={handlePageMouseDown}
      onMouseMove={handlePageMouseMove}
      onMouseUp={handlePageMouseUp}
      style={{ width: dimensions.w, height: dimensions.h }}
      className={`pdf-page-wrapper relative mx-auto bg-white shadow-[0_8px_28px_rgba(28,25,23,0.12)] dark:shadow-[0_24px_60px_-14px_rgba(0,0,0,0.85)] border border-stone-900/10 dark:border-white/15 select-text overflow-visible shrink-0 ${
        toolMode === 'highlight'
          ? 'cursor-crosshair'
          : toolMode === 'note'
            ? 'cursor-copy'
            : ''
      }`}
    >
      <canvas ref={canvasRef} className="block" />
      <div ref={textLayerRef} className="textLayer" />

      {/* Persisted Highlights & Sticky Note Pins Overlay */}
      <div className="pointer-events-none absolute inset-0 z-10">
        {pageAnnotations.map((ann) => {
          const palette = ANNOTATION_PALETTE[ann.color];
          return (
            <React.Fragment key={ann.id}>
              {ann.rects.map((r, idx) => (
                <div
                  key={`${ann.id}-r-${idx}`}
                  style={{
                    left: `${r.xPct}%`,
                    top: `${r.yPct}%`,
                    width: `${r.wPct}%`,
                    height: `${r.hPct}%`,
                    backgroundColor: palette.highlight,
                    borderBottom:
                      ann.kind === 'sticky-note'
                        ? `1.5px solid ${palette.ring}`
                        : undefined,
                  }}
                  className="absolute rounded-[2px] mix-blend-multiply transition-colors"
                />
              ))}

              {/* Interactive Sticky Note Pin or Highlight Marker */}
              {ann.kind === 'sticky-note' && (
                <button
                  type="button"
                  data-annotation-ui="true"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectNote(activeNoteId === ann.id ? null : ann.id);
                  }}
                  style={{
                    left: `${ann.anchorXPct}%`,
                    top: `${ann.anchorYPct}%`,
                    backgroundColor: palette.bg,
                    color: palette.text,
                    borderColor: palette.ring,
                  }}
                  className="pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 w-6 h-6 rounded-lg border shadow-md flex items-center justify-center hover:scale-110 transition-transform"
                  title={ann.noteText || '查看便签'}
                >
                  <StickyNote className="w-3.5 h-3.5" />
                </button>
              )}
            </React.Fragment>
          );
        })}

        {/* Area drag preview while highlighting figures/diagrams */}
        {dragBoxPreview && (
          <div
            style={{
              left: `${dragBoxPreview.xPct}%`,
              top: `${dragBoxPreview.yPct}%`,
              width: `${dragBoxPreview.wPct}%`,
              height: `${dragBoxPreview.hPct}%`,
              backgroundColor: ANNOTATION_PALETTE[activeColor].highlight,
              borderColor: ANNOTATION_PALETTE[activeColor].ring,
            }}
            className="absolute border border-dashed rounded-xs"
          />
        )}
      </div>

      {/* Inline Sticky Note Viewer / Editor Popover */}
      <AnimatePresence>
        {activeNote && (
          <motion.div
            data-annotation-ui="true"
            initial={{ opacity: 0, scale: 0.94, y: 4 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94 }}
            style={{
              left: `${Math.min(62, Math.max(4, activeNote.anchorXPct))}%`,
              top: `${Math.min(74, Math.max(4, activeNote.anchorYPct + 3))}%`,
            }}
            className="absolute z-30 w-64 rounded-2xl bg-[#FFFDF8] border border-stone-900/15 shadow-2xl p-3 space-y-2 text-xs"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: ANNOTATION_PALETTE[activeNote.color].ring }}
                />
                <span className="font-semibold text-stone-800">
                  便签 · 已同步桌面
                </span>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    onDeleteAnnotation(activeNote.id);
                    onSelectNote(null);
                  }}
                  className="p-1 rounded text-stone-400 hover:text-red-600"
                  title="删除便签及桌面碎片卡片"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
                <button
                  type="button"
                  onClick={() => onSelectNote(null)}
                  className="p-1 rounded text-stone-400 hover:text-stone-800"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {activeNote.excerpt && (
              <div className="text-[11px] text-stone-500 italic line-clamp-2 border-l-2 border-amber-400/60 pl-2">
                “{activeNote.excerpt}”
              </div>
            )}

            <textarea
              rows={2}
              value={editingNoteText}
              onChange={(e) => setEditingNoteText(e.target.value)}
              className="w-full rounded-xl bg-stone-50 border border-stone-900/10 p-2 text-xs text-stone-800 focus:outline-none focus:border-stone-900/25 resize-none"
            />

            <div className="flex items-center justify-between gap-2 pt-0.5">
              <button
                type="button"
                onClick={() =>
                  onQuoteText(
                    activeNote.excerpt
                      ? `${activeNote.excerpt}（笔记：${editingNoteText}）`
                      : editingNoteText
                  )
                }
                className="text-[11px] font-medium text-stone-600 hover:text-stone-950 inline-flex items-center gap-1"
              >
                <Quote className="w-3 h-3" />
                发给 Agent
              </button>
              <button
                type="button"
                onClick={() => {
                  onUpdateAnnotation(activeNote.id, editingNoteText);
                  onSelectNote(null);
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-stone-900 text-white text-[11px] font-medium hover:bg-stone-800"
              >
                <Check className="w-3 h-3" />
                保存
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Pending New Sticky Note Composer Popover */}
      <AnimatePresence>
        {pendingNote && pendingNote.pageNumber === pageNumber && (
          <motion.div
            data-annotation-ui="true"
            initial={{ opacity: 0, scale: 0.94, y: 4 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94 }}
            style={{
              left: `${Math.min(60, Math.max(4, pendingNote.anchorXPct))}%`,
              top: `${Math.min(72, Math.max(4, pendingNote.anchorYPct))}%`,
            }}
            className="absolute z-30 w-64 rounded-2xl bg-[#FFFDF8] border border-stone-900/15 shadow-2xl p-3 space-y-2 text-xs"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: ANNOTATION_PALETTE[activeColor].ring }}
                />
                <span className="font-semibold text-stone-800">新建 PDF 便签</span>
              </div>
              <button
                type="button"
                onClick={onCancelPendingNote}
                className="p-1 rounded text-stone-400 hover:text-stone-800"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            {pendingNote.excerpt && (
              <div className="text-[11px] text-stone-500 italic line-clamp-2 border-l-2 border-amber-400/60 pl-2">
                “{pendingNote.excerpt}”
              </div>
            )}

            <textarea
              autoFocus
              rows={3}
              value={draftText}
              onChange={(e) => setDraftText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  if (draftText.trim()) onSubmitPendingNote(draftText.trim());
                } else if (e.key === 'Escape') {
                  onCancelPendingNote();
                }
              }}
              placeholder="输入灵感或疑点，将同步到 Wandering 桌面..."
              className="w-full rounded-xl bg-stone-50 border border-stone-900/10 p-2 text-xs text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-stone-900/25 resize-none"
            />

            <div className="flex items-center justify-end gap-1.5">
              <button
                type="button"
                onClick={onCancelPendingNote}
                className="px-2.5 py-1 rounded-lg text-[11px] text-stone-500 hover:bg-stone-100"
              >
                取消
              </button>
              <button
                type="button"
                disabled={!draftText.trim()}
                onClick={() => onSubmitPendingNote(draftText.trim())}
                className="px-3 py-1 rounded-lg bg-stone-900 text-white text-[11px] font-medium hover:bg-stone-800 disabled:opacity-40"
              >
                贴上并同步
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="pointer-events-none absolute bottom-2 right-3 text-[10px] font-mono-tabular text-stone-400">
        {pageNumber}
      </div>
    </div>
  );
};

export const RealPdfViewer: React.FC<RealPdfViewerProps> = ({
  activeDoc,
  catalog,
  uploadedFile,
  displayLabel,
  annotations,
  onAddAnnotation,
  onUpdateAnnotation,
  onDeleteAnnotation,
  onSelectCatalogDoc,
  onUploadPdf,
  onQuoteText,
  onQuickAskText,
  onTriggerFloatingInsight,
  onExtractedText,
  onActiveSelectionChange,
}) => {
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const pageRefs = useRef<Map<number, HTMLDivElement>>(new Map());
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const docMenuRef = useRef<HTMLDivElement | null>(null);

  const [pdfDoc, setPdfDoc] = useState<PDFDocumentProxy | null>(null);
  const [numPages, setNumPages] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [zoomMultiplier, setZoomMultiplier] = useState(1);
  const [containerWidth, setContainerWidth] = useState(560);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);

  // Floating Annotation Toolbar states
  const [toolMode, setToolMode] = useState<AnnotationToolMode>('select');
  const [activeColor, setActiveColor] = useState<PdfAnnotationColor>('amber');
  const [activeNoteId, setActiveNoteId] = useState<string | null>(null);
  const [pendingNote, setPendingNote] = useState<PendingNoteDraft | null>(null);
  const [showSyncedList, setShowSyncedList] = useState(false);
  const [docMenuOpen, setDocMenuOpen] = useState(false);

  const [selectionPopup, setSelectionPopup] = useState<{
    text: string;
    pageNumber: number;
    rects: PdfAnnotationRect[];
    anchorXPct: number;
    anchorYPct: number;
    x: number;
    y: number;
  } | null>(null);

  const currentDocKey = uploadedFile ? `upload:${uploadedFile.name}` : activeDoc.id;
  const currentDocLabel =
    displayLabel || (uploadedFile ? uploadedFile.name : activeDoc.shortLabel);

  useEffect(() => {
    if (!docMenuOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (docMenuRef.current && !docMenuRef.current.contains(e.target as Node)) {
        setDocMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setDocMenuOpen(false);
      }
    };
    window.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown, true);
    return () => {
      window.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [docMenuOpen]);

  const docAnnotations = useMemo(
    () => annotations.filter((a) => a.docId === currentDocKey),
    [annotations, currentDocKey]
  );

  // Measure left pane width cleanly for crisp auto-fit PDF pages
  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(320, Math.floor(entry.contentRect.width - 36));
        setContainerWidth(w);
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Load real PDF document (from public URL or user-uploaded Uint8Array)
  useEffect(() => {
    let cancelled = false;
    let loadingTask: pdfjsLib.PDFDocumentLoadingTask | null = null;

    async function loadPdf() {
      setLoading(true);
      setError(null);
      setSelectionPopup(null);
      onActiveSelectionChange?.(null);
      setPendingNote(null);
      setActiveNoteId(null);
      setCurrentPage(1);

      try {
        const source = uploadedFile
          ? { data: uploadedFile.data.slice() }
          : { url: activeDoc.url };
        loadingTask = pdfjsLib.getDocument(source);
        const doc = await loadingTask.promise;
        if (cancelled) {
          await loadingTask.destroy();
          return;
        }
        setPdfDoc(doc);
        setNumPages(doc.numPages);

        // Extract plain text from first few pages so Global Agent understands the real PDF
        const maxSamplePages = Math.min(doc.numPages, 4);
        const snippets: string[] = [];
        for (let p = 1; p <= maxSamplePages; p++) {
          const page = await doc.getPage(p);
          const content = await page.getTextContent();
          const joined = content.items
            .map((it) => ('str' in it ? it.str : ''))
            .join(' ')
            .replace(/\s+/g, ' ')
            .trim();
          if (joined) {
            snippets.push(`[p.${p}] ${joined.slice(0, 900)}`);
          }
        }
        if (!cancelled) {
          onExtractedText(snippets.join('\n').slice(0, 3200));
        }
      } catch (err: unknown) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? `无法加载 PDF：${err.message}`
              : '无法解析该 PDF 文件'
          );
          setPdfDoc(null);
          setNumPages(0);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadPdf();

    return () => {
      cancelled = true;
      if (loadingTask) {
        loadingTask.destroy().catch(() => {});
      }
    };
  }, [activeDoc.url, uploadedFile, onExtractedText]);

  const setPageRef = useCallback((pageNum: number, el: HTMLDivElement | null) => {
    if (el) pageRefs.current.set(pageNum, el);
    else pageRefs.current.delete(pageNum);
  }, []);

  const jumpToPage = useCallback(
    (target: number) => {
      const clamped = Math.max(1, Math.min(numPages || 1, target));
      setCurrentPage(clamped);
      const node = pageRefs.current.get(clamped);
      node?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    },
    [numPages]
  );

  // In default 'select' mode, selecting text opens contextual popup with Highlight / Sticky Note / Quote / Ask
  const handleMouseUp = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (toolMode !== 'select') {
        setSelectionPopup(null);
        return;
      }
      if ((e.target as HTMLElement).closest('[data-annotation-ui="true"]')) {
        return;
      }
      const sel = window.getSelection();
      const raw = sel?.toString().replace(/\s+/g, ' ').trim() || '';
      const container = scrollContainerRef.current;
      if (raw.length < 3 || !container || !sel?.rangeCount) {
        setSelectionPopup(null);
        onActiveSelectionChange?.(null);
        return;
      }

      const range = sel.getRangeAt(0);
      const anchorNode =
        range.commonAncestorContainer instanceof Element
          ? range.commonAncestorContainer
          : range.commonAncestorContainer.parentElement;
      const pageWrapper = anchorNode?.closest('.pdf-page-wrapper') as HTMLDivElement | null;

      let matchedPage = currentPage;
      if (pageWrapper) {
        for (const [pNum, pEl] of pageRefs.current.entries()) {
          if (pEl === pageWrapper) {
            matchedPage = pNum;
            break;
          }
        }
      }

      const rects = pageWrapper ? getSelectionRectsForPage(range, pageWrapper) : [];
      const firstRect = rects[0];

      const cRect = container.getBoundingClientRect();
      const rRect = range.getBoundingClientRect();
      const x = rRect
        ? Math.max(16, Math.min(cRect.width - 330, rRect.left - cRect.left))
        : e.clientX - cRect.left;
      const y = rRect
        ? Math.max(56, rRect.top - cRect.top + container.scrollTop - 48)
        : e.clientY - cRect.top + container.scrollTop - 44;

      const cleanExcerpt = raw.slice(0, 260);
      setSelectionPopup({
        text: cleanExcerpt,
        pageNumber: matchedPage,
        rects,
        anchorXPct: firstRect ? Math.min(92, firstRect.xPct + firstRect.wPct) : 50,
        anchorYPct: firstRect ? firstRect.yPct : 30,
        x,
        y,
      });
      onActiveSelectionChange?.({
        text: cleanExcerpt,
        docId: currentDocKey,
        docLabel: currentDocLabel,
        pageNumber: matchedPage,
      });
    },
    [toolMode, currentPage, currentDocKey, currentDocLabel, onActiveSelectionChange]
  );

  const handleCreateHighlight = useCallback(
    (
      pageNumber: number,
      excerpt: string,
      rects: PdfAnnotationRect[],
      anchorXPct: number,
      anchorYPct: number
    ) => {
      onAddAnnotation({
        docId: currentDocKey,
        docLabel: currentDocLabel,
        pageNumber,
        kind: 'highlight',
        color: activeColor,
        excerpt,
        rects,
        anchorXPct,
        anchorYPct,
      });
    },
    [onAddAnnotation, currentDocKey, currentDocLabel, activeColor]
  );

  const handleSubmitPendingNote = useCallback(
    (noteText: string) => {
      if (!pendingNote) return;
      onAddAnnotation({
        docId: currentDocKey,
        docLabel: currentDocLabel,
        pageNumber: pendingNote.pageNumber,
        kind: 'sticky-note',
        color: activeColor,
        excerpt: pendingNote.excerpt,
        noteText,
        rects: pendingNote.rects,
        anchorXPct: pendingNote.anchorXPct,
        anchorYPct: pendingNote.anchorYPct,
      });
      setPendingNote(null);
    },
    [pendingNote, onAddAnnotation, currentDocKey, currentDocLabel, activeColor]
  );

  const handleFileChosen = useCallback(
    async (file: File | undefined) => {
      if (!file) return;
      if (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf') {
        setError('请选择 .pdf 格式的文档');
        return;
      }
      const buffer = await file.arrayBuffer();
      onUploadPdf(file.name, new Uint8Array(buffer));
    },
    [onUploadPdf]
  );

  return (
    <div
      className="relative flex flex-col h-full bg-[#F4F3EF] dark:bg-[#070709] border-r border-stone-900/10 dark:border-white/[0.08] min-w-0"
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragOver(true);
      }}
      onDragLeave={() => setIsDragOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragOver(false);
        const file = e.dataTransfer.files?.[0];
        handleFileChosen(file);
      }}
    >
      {/* Compact Real PDF Toolbar */}
      <div className="relative z-40 h-11 px-3.5 bg-white/88 dark:bg-[#0B0B0E]/92 backdrop-blur-sm border-b border-stone-900/8 dark:border-white/[0.08] flex items-center justify-between gap-2 shrink-0">
        {/* Document Switcher Menu + Compact Icon Upload */}
        <div className="flex items-center gap-1 flex-1 min-w-0">
          <div ref={docMenuRef} className="relative min-w-0 max-w-[260px]">
            <button
              type="button"
              onClick={() => setDocMenuOpen((v) => !v)}
              aria-haspopup="menu"
              aria-expanded={docMenuOpen}
              className="w-full inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium text-stone-800 dark:text-zinc-200 bg-stone-900/[0.04] dark:bg-white/[0.04] hover:bg-stone-900/[0.07] dark:hover:bg-white/[0.08] border border-stone-900/[0.08] dark:border-white/[0.09] transition-colors cursor-pointer min-w-0"
              title={`切换 PDF 文献（当前：${currentDocLabel}）`}
            >
              <FileText className="w-3.5 h-3.5 text-stone-500 dark:text-zinc-400 shrink-0" />
              <span className="truncate flex-1 text-left">{currentDocLabel}</span>
              <ChevronDown
                className={`w-3.5 h-3.5 text-stone-400 dark:text-zinc-500 shrink-0 transition-transform duration-150 ${
                  docMenuOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            <AnimatePresence>
              {docMenuOpen && (
                <motion.div
                  role="menu"
                  initial={{ opacity: 0, y: 4, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 4, scale: 0.98 }}
                  transition={{ duration: 0.14 }}
                  className="absolute left-0 top-9 z-50 w-72 max-w-[calc(100vw-48px)] rounded-xl bg-white/98 dark:bg-[#141419]/98 backdrop-blur-xl border border-stone-900/10 dark:border-white/[0.12] shadow-2xl py-1.5 text-xs overflow-hidden"
                >
                  {uploadedFile && (
                    <>
                      <div className="px-3 py-2 flex items-center gap-2 text-stone-900 dark:text-[#F3F2EE] bg-stone-900/[0.04] dark:bg-white/[0.05]">
                        <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                        <div className="min-w-0 flex-1">
                          <div className="truncate font-medium">{uploadedFile.name}</div>
                          <div className="text-[10px] text-stone-500 dark:text-zinc-400">
                            本地 PDF 文件
                          </div>
                        </div>
                      </div>
                      <div className="my-1 h-px bg-stone-900/[0.07] dark:bg-white/[0.08]" />
                    </>
                  )}

                  <div className="max-h-60 overflow-y-auto no-scrollbar">
                    {catalog.map((doc) => {
                      const isSelected = !uploadedFile && doc.id === activeDoc.id;
                      return (
                        <button
                          key={doc.id}
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            onSelectCatalogDoc(doc.id);
                            setDocMenuOpen(false);
                          }}
                          className={`w-full text-left px-3 py-2 flex items-center gap-2 transition-colors cursor-pointer ${
                            isSelected
                              ? 'bg-stone-900/[0.05] dark:bg-white/[0.06] text-stone-900 dark:text-[#F3F2EE]'
                              : 'text-stone-700 dark:text-zinc-300 hover:bg-stone-900/[0.04] dark:hover:bg-white/[0.05]'
                          }`}
                        >
                          <span className="w-3.5 h-3.5 flex items-center justify-center shrink-0">
                            {isSelected && (
                              <Check className="w-3.5 h-3.5 text-emerald-500" />
                            )}
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="truncate font-medium">{doc.shortLabel}</div>
                            <div className="truncate text-[10px] text-stone-500 dark:text-zinc-500">
                              {doc.meta}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <div className="my-1 h-px bg-stone-900/[0.07] dark:bg-white/[0.08]" />

                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setDocMenuOpen(false);
                      fileInputRef.current?.click();
                    }}
                    className="w-full text-left px-3 py-2 flex items-center gap-2 text-stone-700 dark:text-zinc-200 hover:bg-stone-900/[0.05] dark:hover:bg-white/[0.07] transition-colors cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5 text-stone-500 dark:text-zinc-400 shrink-0" />
                    <span className="font-medium">打开本地 PDF…</span>
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="application/pdf"
            className="hidden"
            onChange={(e) => {
              handleFileChosen(e.target.files?.[0]);
              e.target.value = '';
            }}
          />

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="p-1.5 rounded-lg text-stone-500 dark:text-zinc-400 hover:text-stone-900 dark:hover:text-white hover:bg-stone-900/6 dark:hover:bg-white/[0.07] transition-colors shrink-0 cursor-pointer"
            title="打开本地 PDF"
            aria-label="打开本地 PDF"
          >
            <Upload className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Page & Zoom Controls (Never Overlap) */}
        <div className="flex items-center gap-1.5 shrink-0">
          <div className="flex items-center gap-0.5 text-[11px] font-mono-tabular text-stone-600 dark:text-zinc-400">
            <button
              type="button"
              onClick={() => jumpToPage(currentPage - 1)}
              disabled={currentPage <= 1}
              className="p-1 rounded-md hover:bg-stone-900/6 dark:hover:bg-white/[0.08] disabled:opacity-30 transition-colors cursor-pointer disabled:cursor-default"
              title="上一页"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            <span className="px-1 whitespace-nowrap">
              {numPages ? `${currentPage} / ${numPages}` : '- / -'}
            </span>
            <button
              type="button"
              onClick={() => jumpToPage(currentPage + 1)}
              disabled={currentPage >= numPages}
              className="p-1 rounded-md hover:bg-stone-900/6 dark:hover:bg-white/[0.08] disabled:opacity-30 transition-colors cursor-pointer disabled:cursor-default"
              title="下一页"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <span aria-hidden="true" className="w-px h-3.5 bg-stone-900/12 dark:bg-white/[0.1]" />

          <div className="flex items-center gap-0.5 text-[11px] font-mono-tabular text-stone-600 dark:text-zinc-400">
            <button
              type="button"
              onClick={() => setZoomMultiplier((z) => Math.max(0.65, Number((z - 0.15).toFixed(2))))}
              className="p-1 rounded-md hover:bg-stone-900/6 dark:hover:bg-white/[0.08] transition-colors cursor-pointer"
              title="缩小"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setZoomMultiplier(1)}
              className="px-1.5 py-0.5 rounded-md hover:bg-stone-900/6 dark:hover:bg-white/[0.08] whitespace-nowrap transition-colors cursor-pointer"
              title="重置为自适应宽度"
            >
              {Math.round(zoomMultiplier * 100)}%
            </button>
            <button
              type="button"
              onClick={() => setZoomMultiplier((z) => Math.min(1.8, Number((z + 0.15).toFixed(2))))}
              className="p-1 rounded-md hover:bg-stone-900/6 dark:hover:bg-white/[0.08] transition-colors cursor-pointer"
              title="放大"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Floating Annotation Toolbar Dock inside PDF Reading Area */}
      <div className="pointer-events-none absolute top-14 left-1/2 -translate-x-1/2 z-30 flex flex-col items-center gap-2 max-w-[calc(100%-24px)]">
        <div
          data-annotation-ui="true"
          className="pointer-events-auto liquid-glass-surface rounded-full px-2 py-1.5 shadow-lg flex items-center gap-1 text-[11px]"
        >
          <button
            type="button"
            onClick={() => {
              setToolMode('select');
              setPendingNote(null);
            }}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-medium transition-colors whitespace-nowrap shrink-0 ${
              toolMode === 'select'
                ? 'bg-stone-900 text-white dark:bg-[#F3F2EE] dark:text-[#0B0B0E]'
                : 'text-stone-700 dark:text-zinc-300 hover:bg-stone-900/8 dark:hover:bg-white/[0.08]'
            }`}
            title="文本选择模式：划词后可快速高亮、贴便签或提问"
          >
            <MousePointer2 className="w-3 h-3" />
            选择
          </button>

          <button
            type="button"
            onClick={() => {
              setToolMode('highlight');
              setSelectionPopup(null);
              setPendingNote(null);
            }}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-medium transition-colors whitespace-nowrap shrink-0 ${
              toolMode === 'highlight'
                ? 'bg-stone-900 text-white dark:bg-[#F3F2EE] dark:text-[#0B0B0E]'
                : 'text-stone-700 dark:text-zinc-300 hover:bg-stone-900/8 dark:hover:bg-white/[0.08]'
            }`}
            title="拖拽高亮模式：直接拖拽文本或图表区域即高亮并同步到桌面"
          >
            <Highlighter className="w-3 h-3" />
            拖拽高亮
          </button>

          <button
            type="button"
            onClick={() => {
              setToolMode('note');
              setSelectionPopup(null);
            }}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-medium transition-colors whitespace-nowrap shrink-0 ${
              toolMode === 'note'
                ? 'bg-stone-900 text-white dark:bg-[#F3F2EE] dark:text-[#0B0B0E]'
                : 'text-stone-700 dark:text-zinc-300 hover:bg-stone-900/8 dark:hover:bg-white/[0.08]'
            }`}
            title="便签模式：点击页面任意位置贴上便签并同步到桌面"
          >
            <StickyNote className="w-3 h-3" />
            贴便签
          </button>

          <span aria-hidden="true" className="h-3.5 w-px bg-stone-900/12 dark:bg-white/[0.12] mx-1 shrink-0" />

          {/* Color Swatches */}
          <div className="flex items-center gap-1 px-0.5 shrink-0" role="group" aria-label="标注颜色">
            {(['amber', 'rose', 'mint', 'cobalt'] as PdfAnnotationColor[]).map((c) => {
              const sw = ANNOTATION_PALETTE[c];
              const active = activeColor === c;
              return (
                <button
                  key={c}
                  type="button"
                  onClick={() => setActiveColor(c)}
                  aria-label={sw.label}
                  title={sw.label}
                  style={{ backgroundColor: sw.bg }}
                  className={`w-4 h-4 rounded-full border transition-transform ${
                    active
                      ? 'scale-115 border-stone-900 dark:border-white ring-1 ring-stone-900/25 dark:ring-white/40'
                      : 'border-stone-900/15 dark:border-white/20 hover:scale-105'
                  }`}
                />
              );
            })}
          </div>

          <span aria-hidden="true" className="h-3.5 w-px bg-stone-900/12 dark:bg-white/[0.12] mx-1 shrink-0" />

          {/* Synced Annotations Counter Drawer Trigger */}
          <button
            type="button"
            onClick={() => setShowSyncedList((v) => !v)}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-medium transition-colors whitespace-nowrap shrink-0 ${
              showSyncedList
                ? 'bg-stone-900/12 dark:bg-white/15 text-stone-950 dark:text-white'
                : 'text-stone-700 dark:text-zinc-300 hover:bg-stone-900/8 dark:hover:bg-white/[0.08]'
            }`}
            title="查看已同步到 Wandering 桌面的标注碎片"
          >
            <Layers className="w-3 h-3" />
            <span className="font-mono-tabular">{docAnnotations.length}</span>
            <span>已同步</span>
          </button>
        </div>

        {/* Mode subtle cue when Highlight or Sticky Note tool is active */}
        {toolMode !== 'select' && (
          <div className="px-2.5 py-0.5 rounded-full bg-stone-900/85 dark:bg-[#16161B]/95 border border-transparent dark:border-white/[0.12] text-white text-[10px] shadow-sm">
            {toolMode === 'highlight'
              ? '拖拽划选正文或框选图表即可高亮，并自动生成桌面碎片卡片'
              : '点击 PDF 页面任意处即可添加便签，并自动同步到桌面'}
          </div>
        )}

        {/* Synced Annotations Popover Drawer */}
        <AnimatePresence>
          {showSyncedList && (
            <motion.div
              data-annotation-ui="true"
              initial={{ opacity: 0, y: -4, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -4, scale: 0.97 }}
              className="pointer-events-auto w-80 max-h-64 overflow-y-auto rounded-2xl bg-white/95 dark:bg-[#111115]/96 backdrop-blur-md border border-stone-900/12 dark:border-white/[0.12] shadow-2xl p-3 space-y-2 text-xs"
            >
              <div className="flex items-center justify-between pb-1.5 border-b border-stone-900/8 dark:border-white/[0.08]">
                <span className="font-semibold text-stone-900 dark:text-zinc-100">
                  已同步至桌面 ({docAnnotations.length})
                </span>
                <button
                  type="button"
                  onClick={() => setShowSyncedList(false)}
                  className="p-0.5 rounded text-stone-400 hover:text-stone-800 dark:hover:text-white"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              {docAnnotations.length === 0 ? (
                <p className="text-[11px] text-stone-500 dark:text-zinc-400 py-3 text-center">
                  用「拖拽高亮」或「贴便签」标注原文后，碎片卡片会自动同步到 Wandering 桌面。
                </p>
              ) : (
                <div className="space-y-1.5">
                  {docAnnotations.map((ann) => (
                    <div
                      key={ann.id}
                      className="rounded-xl p-2 bg-stone-50 dark:bg-[#16161B] hover:bg-stone-100/90 dark:hover:bg-[#1E1E25] border border-stone-900/6 dark:border-white/[0.08] flex items-start justify-between gap-2"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          jumpToPage(ann.pageNumber);
                          if (ann.kind === 'sticky-note') {
                            setActiveNoteId(ann.id);
                          }
                          setShowSyncedList(false);
                        }}
                        className="text-left min-w-0 flex-1"
                      >
                        <div className="flex items-center gap-1.5 text-[10px] text-stone-500 dark:text-zinc-400">
                          <span
                            className="w-2 h-2 rounded-full shrink-0"
                            style={{ backgroundColor: ANNOTATION_PALETTE[ann.color].ring }}
                          />
                          <span>
                            {ann.kind === 'sticky-note' ? '便签' : '高亮'} · p.{ann.pageNumber}
                          </span>
                        </div>
                        <div className="mt-0.5 text-[11px] font-medium text-stone-800 dark:text-zinc-200 line-clamp-2">
                          {ann.noteText || ann.excerpt}
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteAnnotation(ann.id)}
                        className="p-1 text-stone-400 hover:text-red-500 shrink-0"
                        title="删除标注并移除对应桌面卡片"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Scrollable Real PDF Pages Viewport */}
      <div
        ref={scrollContainerRef}
        onMouseUp={handleMouseUp}
        className="relative flex-1 overflow-y-auto overflow-x-auto px-4 pt-16 pb-24 space-y-4"
      >
        {/* Selection Floating Action Toolbar in Select Mode */}
        <AnimatePresence>
          {selectionPopup && (
            <motion.div
              data-annotation-ui="true"
              initial={{ opacity: 0, y: 6, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 4, scale: 0.96 }}
              transition={{ duration: 0.14 }}
              style={{ left: selectionPopup.x, top: selectionPopup.y }}
              className="absolute z-30 bg-stone-900 dark:bg-[#141419] text-white rounded-full px-2 py-1 shadow-2xl flex items-center gap-0.5 text-[11px] border border-white/15"
            >
              <button
                type="button"
                onClick={() => {
                  if (selectionPopup.rects.length > 0) {
                    handleCreateHighlight(
                      selectionPopup.pageNumber,
                      selectionPopup.text,
                      selectionPopup.rects,
                      selectionPopup.anchorXPct,
                      selectionPopup.anchorYPct
                    );
                  }
                  setSelectionPopup(null);
                  onActiveSelectionChange?.(null);
                  window.getSelection()?.removeAllRanges();
                }}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-full hover:bg-white/15 transition-colors whitespace-nowrap"
              >
                <Highlighter className="w-3 h-3 text-amber-300" />
                高亮同步
              </button>
              <button
                type="button"
                onClick={() => {
                  setPendingNote({
                    pageNumber: selectionPopup.pageNumber,
                    anchorXPct: selectionPopup.anchorXPct,
                    anchorYPct: selectionPopup.anchorYPct,
                    excerpt: selectionPopup.text,
                    rects: selectionPopup.rects,
                  });
                  setSelectionPopup(null);
                  onActiveSelectionChange?.(null);
                  window.getSelection()?.removeAllRanges();
                }}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-full hover:bg-white/15 transition-colors whitespace-nowrap"
              >
                <StickyNote className="w-3 h-3 text-emerald-300" />
                贴便签
              </button>
              <button
                type="button"
                onClick={() => {
                  onQuoteText(selectionPopup.text);
                  setSelectionPopup(null);
                  onActiveSelectionChange?.(null);
                  window.getSelection()?.removeAllRanges();
                }}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-full hover:bg-white/15 transition-colors whitespace-nowrap"
              >
                <Quote className="w-3 h-3 text-amber-200" />
                引用
              </button>
              <button
                type="button"
                onClick={() => {
                  onQuickAskText(
                    selectionPopup.text,
                    '请围绕我刚刚划选的这段 PDF 原文，解读核心含义并给出一个关键追问'
                  );
                  setSelectionPopup(null);
                  onActiveSelectionChange?.(null);
                  window.getSelection()?.removeAllRanges();
                }}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-full hover:bg-white/15 transition-colors whitespace-nowrap"
              >
                <Sparkles className="w-3 h-3 text-sky-300" />
                提问
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectionPopup(null);
                  onActiveSelectionChange?.(null);
                }}
                className="p-1 rounded-full text-stone-400 hover:text-white"
              >
                <X className="w-3 h-3" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {loading && (
          <div className="h-64 flex flex-col items-center justify-center gap-2 text-xs text-stone-500 dark:text-zinc-400">
            <Loader2 className="w-5 h-5 animate-spin text-stone-700 dark:text-zinc-300" />
            <span>正在渲染真实 PDF 页面与可选中文本层...</span>
          </div>
        )}

        {error && (
          <div className="rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-900/12 dark:border-red-500/25 p-4 flex items-center gap-2 text-xs text-red-900 dark:text-red-200">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {!loading &&
          !error &&
          pdfDoc &&
          Array.from({ length: numPages }, (_, idx) => idx + 1).map((pageNum) => (
            <PdfPageCanvas
              key={`${uploadedFile ? uploadedFile.name : activeDoc.id}-p${pageNum}`}
              pdf={pdfDoc}
              pageNumber={pageNum}
              targetWidth={containerWidth}
              zoomMultiplier={zoomMultiplier}
              toolMode={toolMode}
              activeColor={activeColor}
              pageAnnotations={docAnnotations.filter((a) => a.pageNumber === pageNum)}
              activeNoteId={activeNoteId}
              pendingNote={pendingNote}
              onSelectNote={setActiveNoteId}
              onCreateHighlight={handleCreateHighlight}
              onOpenNoteDraft={setPendingNote}
              onSubmitPendingNote={handleSubmitPendingNote}
              onCancelPendingNote={() => setPendingNote(null)}
              onUpdateAnnotation={onUpdateAnnotation}
              onDeleteAnnotation={onDeleteAnnotation}
              onQuoteText={onQuoteText}
              setPageRef={setPageRef}
              onVisible={setCurrentPage}
            />
          ))}
      </div>

      {/* Drag & Drop PDF overlay */}
      {isDragOver && (
        <div className="absolute inset-0 z-40 bg-stone-900/20 dark:bg-black/60 backdrop-blur-xs flex items-center justify-center p-6 pointer-events-none">
          <div className="rounded-2xl bg-white dark:bg-[#16161B] px-6 py-4 shadow-xl border border-stone-900/12 dark:border-white/15 text-sm font-medium text-stone-900 dark:text-zinc-100">
            松开即可载入本地 PDF 文档
          </div>
        </div>
      )}

      {/* Floating Bottom-Left Insight Chip */}
      <div className="absolute bottom-4 left-4 z-20 max-w-[238px]">
        <button
          type="button"
          onClick={() => onTriggerFloatingInsight(activeDoc.floatingInsight)}
          className="text-left rounded-xl bg-[#FAF4EA]/95 dark:bg-[#141419]/92 hover:bg-[#FAF4EA] dark:hover:bg-[#1A1A22] backdrop-blur-md border border-amber-900/15 dark:border-white/[0.12] shadow-md dark:shadow-2xl px-3 py-2.5 transition-all hover:shadow-lg group"
        >
          <div className="inline-flex items-center gap-1.5 mb-1">
            <span className="inline-flex items-center justify-center w-4 h-4 rounded bg-amber-600/15 dark:bg-[#D97757]/20 text-[10px] font-bold text-amber-900 dark:text-[#F2A98E]">
              In
            </span>
            <span className="text-[10px] font-medium text-amber-900/70 dark:text-zinc-400 group-hover:text-amber-900 dark:group-hover:text-zinc-200">
              点击发起漫游路径
            </span>
          </div>
          <div className="text-[11px] font-medium leading-snug text-stone-800 dark:text-zinc-200">
            {activeDoc.floatingInsight}
          </div>
        </button>
      </div>
    </div>
  );
};
