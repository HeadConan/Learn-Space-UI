import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import type { PDFDocumentProxy, PDFPageProxy } from 'pdfjs-dist';
import {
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
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { PdfCatalogDoc } from '../../data/pdfDocuments';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

interface RealPdfViewerProps {
  activeDoc: PdfCatalogDoc;
  catalog: PdfCatalogDoc[];
  uploadedFile: { name: string; data: Uint8Array } | null;
  onSelectCatalogDoc: (docId: string) => void;
  onUploadPdf: (name: string, data: Uint8Array) => void;
  onQuoteText: (excerpt: string) => void;
  onQuickAskText: (excerpt: string, prompt: string) => void;
  onTriggerFloatingInsight: (prompt: string) => void;
  onExtractedText: (summaryText: string) => void;
}

interface PdfPageCanvasProps {
  pdf: PDFDocumentProxy;
  pageNumber: number;
  targetWidth: number;
  zoomMultiplier: number;
  setPageRef: (pageNum: number, el: HTMLDivElement | null) => void;
  onVisible: (pageNum: number) => void;
}

const PdfPageCanvas: React.FC<PdfPageCanvasProps> = ({
  pdf,
  pageNumber,
  targetWidth,
  zoomMultiplier,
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

  return (
    <div
      ref={(el) => {
        wrapperRef.current = el;
        setPageRef(pageNumber, el);
      }}
      style={{ width: dimensions.w, height: dimensions.h }}
      className="pdf-page-wrapper relative mx-auto bg-white shadow-[0_2px_12px_rgba(28,25,23,0.1)] border border-stone-900/10 select-text overflow-hidden shrink-0"
    >
      <canvas ref={canvasRef} className="block" />
      <div ref={textLayerRef} className="textLayer" />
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
  onSelectCatalogDoc,
  onUploadPdf,
  onQuoteText,
  onQuickAskText,
  onTriggerFloatingInsight,
  onExtractedText,
}) => {
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const pageRefs = useRef<Map<number, HTMLDivElement>>(new Map());
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [pdfDoc, setPdfDoc] = useState<PDFDocumentProxy | null>(null);
  const [numPages, setNumPages] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [zoomMultiplier, setZoomMultiplier] = useState(1);
  const [containerWidth, setContainerWidth] = useState(560);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);

  const [selectionPopup, setSelectionPopup] = useState<{
    text: string;
    x: number;
    y: number;
  } | null>(null);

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

  const handleMouseUp = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const sel = window.getSelection();
    const raw = sel?.toString().replace(/\s+/g, ' ').trim() || '';
    const container = scrollContainerRef.current;
    if (raw.length < 4 || !container) {
      return;
    }
    const cRect = container.getBoundingClientRect();
    const range = sel?.rangeCount ? sel.getRangeAt(0) : null;
    const rRect = range?.getBoundingClientRect();
    const x = rRect
      ? Math.max(16, Math.min(cRect.width - 250, rRect.left - cRect.left))
      : e.clientX - cRect.left;
    const y = rRect
      ? Math.max(12, rRect.top - cRect.top + container.scrollTop - 44)
      : e.clientY - cRect.top + container.scrollTop - 40;

    setSelectionPopup({
      text: raw.slice(0, 260),
      x,
      y,
    });
  }, []);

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
      className="relative flex flex-col h-full bg-[#F4F3EF] border-r border-stone-900/10 min-w-0"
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
      <div className="h-11 px-3.5 bg-white/85 backdrop-blur-sm border-b border-stone-900/8 flex items-center justify-between gap-2 shrink-0">
        {/* Document Picker + Upload */}
        <div className="flex items-center gap-2 min-w-0">
          <FileText className="w-3.5 h-3.5 text-stone-500 shrink-0" />
          <select
            aria-label="切换 PDF 文献"
            value={uploadedFile ? '__uploaded__' : activeDoc.id}
            onChange={(e) => {
              if (e.target.value !== '__uploaded__') {
                onSelectCatalogDoc(e.target.value);
              }
            }}
            className="text-xs font-medium text-stone-800 bg-stone-100/80 hover:bg-stone-100 border border-stone-900/8 rounded-lg px-2 py-1 max-w-[210px] truncate focus:outline-none"
          >
            {uploadedFile && (
              <option value="__uploaded__">已上传：{uploadedFile.name}</option>
            )}
            {catalog.map((doc) => (
              <option key={doc.id} value={doc.id}>
                {doc.shortLabel}
              </option>
            ))}
          </select>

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
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium text-stone-600 hover:text-stone-900 hover:bg-stone-900/6 transition-colors whitespace-nowrap shrink-0"
            title="上传本地 PDF 进行实时预览与对话"
          >
            <Upload className="w-3 h-3" />
            打开本地 PDF
          </button>
        </div>

        {/* Page & Zoom Controls */}
        <div className="flex items-center gap-1.5 shrink-0">
          <div className="flex items-center gap-0.5 text-[11px] font-mono-tabular text-stone-600">
            <button
              type="button"
              onClick={() => jumpToPage(currentPage - 1)}
              disabled={currentPage <= 1}
              className="p-1 rounded hover:bg-stone-900/6 disabled:opacity-35"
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
              className="p-1 rounded hover:bg-stone-900/6 disabled:opacity-35"
              title="下一页"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <span aria-hidden="true" className="text-stone-300 text-xs">
            |
          </span>

          <div className="flex items-center gap-0.5 text-[11px] font-mono-tabular text-stone-600">
            <button
              type="button"
              onClick={() => setZoomMultiplier((z) => Math.max(0.65, Number((z - 0.15).toFixed(2))))}
              className="p-1 rounded hover:bg-stone-900/6"
              title="缩小"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setZoomMultiplier(1)}
              className="px-1.5 py-0.5 rounded hover:bg-stone-900/6 whitespace-nowrap"
              title="重置为自适应宽度"
            >
              {Math.round(zoomMultiplier * 100)}%
            </button>
            <button
              type="button"
              onClick={() => setZoomMultiplier((z) => Math.min(1.8, Number((z + 0.15).toFixed(2))))}
              className="p-1 rounded hover:bg-stone-900/6"
              title="放大"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Scrollable Real PDF Pages Viewport */}
      <div
        ref={scrollContainerRef}
        onMouseUp={handleMouseUp}
        className="relative flex-1 overflow-y-auto overflow-x-auto px-4 py-4 pb-24 space-y-4"
      >
        {/* Selection Floating Action Toolbar */}
        <AnimatePresence>
          {selectionPopup && (
            <motion.div
              initial={{ opacity: 0, y: 6, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 4, scale: 0.96 }}
              transition={{ duration: 0.14 }}
              style={{ left: selectionPopup.x, top: selectionPopup.y }}
              className="absolute z-30 bg-stone-900 text-white rounded-full px-2 py-1 shadow-xl flex items-center gap-1 text-[11px] border border-white/15"
            >
              <button
                type="button"
                onClick={() => {
                  onQuoteText(selectionPopup.text);
                  setSelectionPopup(null);
                  window.getSelection()?.removeAllRanges();
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full hover:bg-white/15 transition-colors whitespace-nowrap"
              >
                <Quote className="w-3 h-3 text-amber-300" />
                引用到对话
              </button>
              <button
                type="button"
                onClick={() => {
                  onQuickAskText(
                    selectionPopup.text,
                    '请围绕我刚刚划选的这段 PDF 原文，解读核心含义并给出一个关键追问'
                  );
                  setSelectionPopup(null);
                  window.getSelection()?.removeAllRanges();
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full hover:bg-white/15 transition-colors whitespace-nowrap"
              >
                <Sparkles className="w-3 h-3 text-sky-300" />
                直接提问
              </button>
              <button
                type="button"
                onClick={() => setSelectionPopup(null)}
                className="p-1 rounded-full text-stone-400 hover:text-white"
              >
                <X className="w-3 h-3" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {loading && (
          <div className="h-64 flex flex-col items-center justify-center gap-2 text-xs text-stone-500">
            <Loader2 className="w-5 h-5 animate-spin text-stone-700" />
            <span>正在渲染真实 PDF 页面与可选中文本层...</span>
          </div>
        )}

        {error && (
          <div className="rounded-xl bg-red-50 border border-red-900/12 p-4 flex items-center gap-2 text-xs text-red-900">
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
              setPageRef={setPageRef}
              onVisible={setCurrentPage}
            />
          ))}
      </div>

      {/* Drag & Drop PDF overlay */}
      {isDragOver && (
        <div className="absolute inset-0 z-40 bg-stone-900/20 backdrop-blur-xs flex items-center justify-center p-6 pointer-events-none">
          <div className="rounded-2xl bg-white px-6 py-4 shadow-xl border border-stone-900/12 text-sm font-medium text-stone-900">
            松开即可载入本地 PDF 文档
          </div>
        </div>
      )}

      {/* Floating Bottom-Left Insight Chip matching Page 11 Prototype Screenshot */}
      <div className="absolute bottom-4 left-4 z-20 max-w-[230px]">
        <button
          type="button"
          onClick={() => onTriggerFloatingInsight(activeDoc.floatingInsight)}
          className="text-left rounded-xl bg-[#FAF4EA]/95 hover:bg-[#FAF4EA] backdrop-blur-md border border-amber-900/15 shadow-md px-3 py-2.5 transition-all hover:shadow-lg group"
        >
          <div className="inline-flex items-center gap-1.5 mb-1">
            <span className="inline-flex items-center justify-center w-4 h-4 rounded bg-amber-600/15 text-[10px] font-bold text-amber-900">
              In
            </span>
            <span className="text-[10px] font-medium text-amber-900/70 group-hover:text-amber-900">
              点击发起漫游路径
            </span>
          </div>
          <div className="text-[11px] font-medium leading-snug text-stone-800">
            {activeDoc.floatingInsight}
          </div>
        </button>
      </div>
    </div>
  );
};
