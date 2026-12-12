import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import {
  X,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Download,
  Copy,
  Check,
  Play,
  Square,
  Volume2,
  Loader2,
  AlertCircle,
  Search,
  Waypoints,
} from 'lucide-react';
import {
  FORMAT_META,
  type SpaceFileItem,
} from '../../data/spaceFiles';
import type { PdfAnnotation } from '../../data/onboardingItems';
import type { CanvasEdge, CanvasNode } from '../../data/canvasGraph';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

interface GridFilePreviewDrawerProps {
  file: SpaceFileItem;
  pdfAnnotations: PdfAnnotation[];
  canvasNodes: CanvasNode[];
  canvasEdges: CanvasEdge[];
  onClose: () => void;
  onOpenInWandering: (file: SpaceFileItem) => void;
  onOpenInCanvas: () => void;
  onOpenInNotes?: (file: SpaceFileItem) => void;
}

const MiniPdfPreview: React.FC<{
  pdfUrl?: string;
  pdfData?: Uint8Array;
}> = ({ pdfUrl, pdfData }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [pdfDoc, setPdfDoc] = useState<PDFDocumentProxy | null>(null);
  const [pageNum, setPageNum] = useState(1);
  const [numPages, setNumPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    let loadingTask: pdfjsLib.PDFDocumentLoadingTask | null = null;

    async function load() {
      setLoading(true);
      setError(null);
      setPageNum(1);
      try {
        const src = pdfData
          ? { data: pdfData.slice() }
          : pdfUrl
            ? { url: pdfUrl }
            : null;
        if (!src) {
          throw new Error('未找到 PDF 数据源');
        }
        loadingTask = pdfjsLib.getDocument(src);
        const doc = await loadingTask.promise;
        if (cancelled) {
          await loadingTask.destroy();
          return;
        }
        setPdfDoc(doc);
        setNumPages(doc.numPages);
      } catch (err: unknown) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'PDF 加载失败');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => {
      cancelled = true;
      loadingTask?.destroy().catch(() => {});
    };
  }, [pdfUrl, pdfData]);

  useEffect(() => {
    if (!pdfDoc) return;
    let cancelled = false;
    let renderTask: { cancel: () => void; promise: Promise<void> } | null = null;

    async function render() {
      const canvas = canvasRef.current;
      if (!canvas || !pdfDoc) return;
      const page = await pdfDoc.getPage(pageNum);
      if (cancelled) return;
      const baseVp = page.getViewport({ scale: 1 });
      const targetW = 540;
      const scale = targetW / baseVp.width;
      const vp = page.getViewport({ scale });
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.floor(vp.width * dpr);
      canvas.height = Math.floor(vp.height * dpr);
      canvas.style.width = `${Math.floor(vp.width)}px`;
      canvas.style.height = `${Math.floor(vp.height)}px`;

      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      renderTask = page.render({
        canvasContext: ctx,
        canvas,
        viewport: vp,
        transform: dpr !== 1 ? [dpr, 0, 0, dpr, 0, 0] : undefined,
      });
      await renderTask.promise.catch(() => {});
    }

    render();
    return () => {
      cancelled = true;
      try {
        renderTask?.cancel();
      } catch {
        // ignore
      }
    };
  }, [pdfDoc, pageNum]);

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between px-4 py-2 border-b border-stone-900/8 dark:border-white/[0.08] bg-white/70 dark:bg-[#0B0B0E] text-xs">
        <span className="text-stone-500 dark:text-zinc-400">真实 PDF 页面预览</span>
        <div className="flex items-center gap-1 font-mono-tabular text-stone-700 dark:text-zinc-300">
          <button
            type="button"
            disabled={pageNum <= 1}
            onClick={() => setPageNum((p) => Math.max(1, p - 1))}
            className="p-1 rounded hover:bg-stone-900/8 dark:hover:bg-white/[0.08] disabled:opacity-35"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <span className="px-1.5">
            {numPages ? `${pageNum} / ${numPages}` : '- / -'}
          </span>
          <button
            type="button"
            disabled={pageNum >= numPages}
            onClick={() => setPageNum((p) => Math.min(numPages, p + 1))}
            className="p-1 rounded hover:bg-stone-900/8 dark:hover:bg-white/[0.08] disabled:opacity-35"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-auto p-5 bg-[#EFECE5] dark:bg-[#08080A] flex justify-center items-start">
        {loading ? (
          <div className="h-64 flex items-center gap-2 text-xs text-stone-500 dark:text-zinc-400">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>正在渲染 PDF 页面...</span>
          </div>
        ) : error ? (
          <div className="rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-900/12 dark:border-red-500/25 p-4 flex items-center gap-2 text-xs text-red-900 dark:text-red-200">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        ) : (
          <canvas
            ref={canvasRef}
            className="bg-white shadow-md dark:shadow-[0_24px_60px_-14px_rgba(0,0,0,0.85)] border border-stone-900/10 dark:border-white/15 rounded-xs max-w-full h-auto"
          />
        )}
      </div>
    </div>
  );
};

export const GridFilePreviewDrawer: React.FC<GridFilePreviewDrawerProps> = ({
  file,
  pdfAnnotations,
  canvasNodes,
  canvasEdges,
  onClose,
  onOpenInWandering,
  onOpenInCanvas,
  onOpenInNotes,
}) => {
  const [copied, setCopied] = useState(false);
  const [csvQuery, setCsvQuery] = useState('');
  const [darkMat, setDarkMat] = useState(false);
  const [speakingIdx, setSpeakingIdx] = useState<number | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [onClose]);

  const relatedAnnotations = useMemo(() => {
    if (!file.targetPdfDocId && file.format !== 'pdf') return [];
    return pdfAnnotations.filter(
      (a) =>
        a.docId === file.targetPdfDocId ||
        a.docId === `upload:${file.name}`
    );
  }, [pdfAnnotations, file]);

  const filteredCsvRows = useMemo(() => {
    if (!file.csvRows || file.csvRows.length === 0) return [];
    const header = file.csvRows[0];
    const body = file.csvRows.slice(1);
    const q = csvQuery.trim().toLowerCase();
    if (!q) return [header, ...body];
    return [
      header,
      ...body.filter((row) =>
        row.some((cell) => cell.toLowerCase().includes(q))
      ),
    ];
  }, [file.csvRows, csvQuery]);

  const handlePlayTranscriptLine = (idx: number, text: string) => {
    if (!('speechSynthesis' in window)) return;
    if (speakingIdx === idx) {
      window.speechSynthesis.cancel();
      setSpeakingIdx(null);
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'es-ES';
    utter.rate = 0.94;
    utter.onend = () => setSpeakingIdx(null);
    utter.onerror = () => setSpeakingIdx(null);
    setSpeakingIdx(idx);
    window.speechSynthesis.speak(utter);
  };

  const handleDownload = () => {
    if (file.pdfUrl) {
      const a = document.createElement('a');
      a.href = file.pdfUrl;
      a.download = file.name;
      a.click();
      return;
    }
    if (file.imageUrl) {
      const a = document.createElement('a');
      a.href = file.imageUrl;
      a.download = file.name;
      a.click();
      return;
    }
    if (file.audioUrl) {
      const a = document.createElement('a');
      a.href = file.audioUrl;
      a.download = file.name;
      a.click();
      return;
    }
    const textPayload =
      file.textContent ||
      (file.csvRows
        ? file.csvRows.map((r) => r.join(',')).join('\n')
        : `${file.name}\n\n${file.summary}`);
    const blob = new Blob([textPayload], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = file.name;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const fmtMeta = FORMAT_META[file.format];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 bg-stone-950/35 dark:bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 md:p-8"
    >
      <motion.div
        initial={{ opacity: 0, y: 14, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 10, scale: 0.98 }}
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        className="w-full max-w-5xl h-[82vh] rounded-[24px] bg-[#FAF9F7] dark:bg-[#0D0D11] border border-stone-900/12 dark:border-white/[0.12] shadow-2xl overflow-hidden flex flex-col"
      >
        {/* Top Drawer Bar */}
        <div className="h-14 px-6 border-b border-stone-900/8 dark:border-white/[0.08] bg-white/80 dark:bg-[#0B0B0E] flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <span
              className="text-[11px] font-mono-tabular font-semibold tracking-wide shrink-0"
              style={{ color: fmtMeta.accent }}
            >
              {fmtMeta.short}
            </span>
            <span aria-hidden="true" className="text-stone-300 dark:text-zinc-700">
              /
            </span>
            <h2 className="text-sm font-semibold text-stone-900 dark:text-[#F3F2EE] truncate">
              {file.name}
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium text-stone-700 dark:text-zinc-300 hover:bg-stone-900/6 dark:hover:bg-white/[0.07] transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              导出
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="关闭文件预览"
              className="p-1.5 rounded-xl text-stone-500 dark:text-zinc-400 hover:text-stone-900 dark:hover:text-white hover:bg-stone-900/6 dark:hover:bg-white/[0.07]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Main 2-Column Preview + Inspector */}
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12">
          {/* Left Format-Aware Renderer */}
          <div className="lg:col-span-8 min-h-0 flex flex-col border-b lg:border-b-0 lg:border-r border-stone-900/8 dark:border-white/[0.08] bg-white dark:bg-[#09090C] overflow-hidden">
            {file.format === 'pdf' && (
              <MiniPdfPreview pdfUrl={file.pdfUrl} pdfData={file.pdfData} />
            )}

            {file.format === 'markdown' && (
              <div className="flex-1 overflow-y-auto p-6 md:p-8 space-y-3 text-stone-800 dark:text-zinc-200">
                {(file.textContent || file.summary).split('\n').map((line, idx) => {
                  const trimmed = line.trim();
                  if (!trimmed) return <div key={idx} className="h-1.5" />;
                  if (trimmed.startsWith('# ')) {
                    return (
                      <h3
                        key={idx}
                        className="font-display text-2xl font-semibold text-stone-950 dark:text-[#F3F2EE] pb-2 border-b border-stone-900/8 dark:border-white/[0.08]"
                      >
                        {trimmed.slice(2)}
                      </h3>
                    );
                  }
                  if (trimmed.startsWith('## ')) {
                    return (
                      <h4
                        key={idx}
                        className="pt-2 text-base font-semibold text-stone-900 dark:text-zinc-100"
                      >
                        {trimmed.slice(3)}
                      </h4>
                    );
                  }
                  if (trimmed.startsWith('> ')) {
                    return (
                      <blockquote
                        key={idx}
                        className="rounded-xl bg-[#FAF6EE] dark:bg-[#141419] border border-amber-900/12 dark:border-white/[0.08] px-4 py-3 text-xs text-stone-700 dark:text-zinc-300 leading-relaxed italic"
                      >
                        {trimmed.slice(2)}
                      </blockquote>
                    );
                  }
                  if (trimmed.startsWith('- ')) {
                    return (
                      <div key={idx} className="flex items-start gap-2 text-sm leading-relaxed">
                        <span className="text-stone-400 dark:text-zinc-500 mt-0.5">·</span>
                        <span>{trimmed.slice(2).replace(/\*\*/g, '')}</span>
                      </div>
                    );
                  }
                  return (
                    <p key={idx} className="text-sm leading-relaxed text-stone-700 dark:text-zinc-300">
                      {trimmed}
                    </p>
                  );
                })}
              </div>
            )}

            {file.format === 'json' && (
              <div className="flex-1 flex flex-col min-h-0">
                <div className="px-5 py-2.5 border-b border-stone-900/8 dark:border-white/[0.08] flex items-center justify-between text-xs bg-stone-50 dark:bg-[#0D0D11]">
                  <span className="text-stone-500 dark:text-zinc-400">结构化 JSON 数据视图</span>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(file.textContent || '');
                      setCopied(true);
                      window.setTimeout(() => setCopied(false), 1800);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg hover:bg-stone-900/8 dark:hover:bg-white/[0.08] text-stone-700 dark:text-zinc-300 font-medium"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                    {copied ? '已复制' : '复制 JSON'}
                  </button>
                </div>
                <pre className="flex-1 overflow-auto p-5 text-xs font-mono-tabular leading-relaxed text-stone-800 dark:text-zinc-200 bg-[#FAF9F7] dark:bg-[#09090C]">
                  {file.textContent}
                </pre>
              </div>
            )}

            {file.format === 'csv' && (
              <div className="flex-1 flex flex-col min-h-0">
                <div className="px-5 py-2.5 border-b border-stone-900/8 dark:border-white/[0.08] flex items-center justify-between gap-3 bg-stone-50 dark:bg-[#0D0D11]">
                  <span className="text-xs text-stone-500 dark:text-zinc-400 font-mono-tabular">
                    {Math.max(0, (file.csvRows?.length || 1) - 1)} 条数据记录
                  </span>
                  <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white dark:bg-[#16161B] border border-stone-900/10 dark:border-white/[0.1] w-56">
                    <Search className="w-3.5 h-3.5 text-stone-400 dark:text-zinc-500" />
                    <input
                      type="text"
                      value={csvQuery}
                      onChange={(e) => setCsvQuery(e.target.value)}
                      placeholder="筛选表格行..."
                      className="w-full text-xs bg-transparent text-stone-900 dark:text-zinc-100 placeholder:text-stone-400 dark:placeholder:text-zinc-500 focus:outline-none"
                    />
                  </div>
                </div>
                <div className="flex-1 overflow-auto p-4">
                  {filteredCsvRows.length > 0 && (
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-stone-900/12 dark:border-white/[0.1] text-stone-500 dark:text-zinc-400">
                          {filteredCsvRows[0].map((col, idx) => (
                            <th key={idx} className="py-2 px-3 font-semibold whitespace-nowrap">
                              {col}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-stone-900/6 dark:divide-white/[0.06] font-mono-tabular">
                        {filteredCsvRows.slice(1).map((row, rIdx) => (
                          <tr key={rIdx} className="hover:bg-stone-50 dark:hover:bg-white/[0.04]">
                            {row.map((cell, cIdx) => (
                              <td key={cIdx} className="py-2.5 px-3 text-stone-800 dark:text-zinc-200">
                                {cell}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>
            )}

            {file.format === 'image' && (
              <div
                className={`flex-1 flex flex-col min-h-0 transition-colors ${
                  darkMat ? 'bg-stone-950 text-white' : 'bg-[#EFECE5] dark:bg-[#08080A] text-stone-800 dark:text-zinc-200'
                }`}
              >
                <div className="px-5 py-2.5 flex items-center justify-between text-xs border-b border-stone-900/10 dark:border-white/[0.08]">
                  <span>视觉原图预览</span>
                  <button
                    type="button"
                    onClick={() => setDarkMat((v) => !v)}
                    className="px-2.5 py-1 rounded-lg bg-stone-900/10 dark:bg-white/[0.08] hover:bg-stone-900/20 dark:hover:bg-white/[0.15] font-medium"
                  >
                    {darkMat ? '切换亮色衬底' : '切换暗色衬底'}
                  </button>
                </div>
                <div className="flex-1 overflow-auto p-6 flex items-center justify-center">
                  {file.imageUrl && (
                    <img
                      src={file.imageUrl}
                      alt={file.name}
                      referrerPolicy="no-referrer"
                      className="max-h-full max-w-full rounded-xl shadow-lg object-contain"
                    />
                  )}
                </div>
              </div>
            )}

            {file.format === 'audio' && (
              <div className="flex-1 overflow-y-auto p-6 md:p-8 space-y-6 bg-[#FAF9F7] dark:bg-[#09090C]">
                <div className="liquid-glass-surface rounded-2xl p-5 space-y-3">
                  <div className="flex items-center justify-between text-xs text-stone-500 dark:text-zinc-400">
                    <span className="inline-flex items-center gap-1.5 font-medium text-stone-800 dark:text-zinc-200">
                      <Volume2 className="w-4 h-4 text-[#D97757]" />
                      {file.audioUrl ? '本地音频播放器' : '语音情境逐句带听'}
                    </span>
                    <span className="font-mono-tabular">{file.audioDuration || '音频流'}</span>
                  </div>

                  {file.audioUrl ? (
                    <audio controls src={file.audioUrl} className="w-full" />
                  ) : (
                    <p className="text-xs text-stone-600 dark:text-zinc-400 leading-relaxed">
                      点击下方任意西语对话行，可直接调用系统语音朗读并对照中文语义。
                    </p>
                  )}
                </div>

                {file.audioTranscript && (
                  <div className="space-y-2.5">
                    <div className="text-xs font-semibold text-stone-700 dark:text-zinc-300">
                      时间轴双语转录
                    </div>
                    {file.audioTranscript.map((row, idx) => {
                      const active = speakingIdx === idx;
                      return (
                        <button
                          key={row.time}
                          type="button"
                          onClick={() => handlePlayTranscriptLine(idx, row.line)}
                          className={`w-full text-left rounded-2xl p-4 border transition-colors flex items-start justify-between gap-4 ${
                            active
                              ? 'bg-[#FFF9ED] dark:bg-[#D97757]/15 border-amber-700/35 dark:border-[#D97757]/45'
                              : 'bg-white dark:bg-[#111115] border-stone-900/8 dark:border-white/[0.08] hover:border-stone-900/18 dark:hover:border-white/[0.16]'
                          }`}
                        >
                          <div className="space-y-1">
                            <div className="text-[11px] font-mono-tabular text-stone-500 dark:text-zinc-400">
                              {row.time} · {row.speaker}
                            </div>
                            <div className="text-sm font-medium text-stone-900 dark:text-[#F3F2EE]">
                              {row.line}
                            </div>
                            <div className="text-xs text-stone-500 dark:text-zinc-400">
                              {row.translation}
                            </div>
                          </div>
                          <span className="w-8 h-8 rounded-full bg-stone-900 dark:bg-[#F3F2EE] text-white dark:text-[#0B0B0E] flex items-center justify-center shrink-0 mt-1">
                            {active ? <Square className="w-3 h-3" /> : <Play className="w-3.5 h-3.5 ml-0.5" />}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {file.format === 'canvas' && (
              <div className="flex-1 flex flex-col justify-between p-6 md:p-8 bg-[#F7F6F2] dark:bg-[#09090C]">
                <div className="flex items-center justify-between text-xs text-stone-500 dark:text-zinc-400">
                  <span className="inline-flex items-center gap-1.5 font-medium text-stone-800 dark:text-zinc-200">
                    <Waypoints className="w-4 h-4" />
                    关联 Canvas 拓扑结构预览
                  </span>
                  <span className="font-mono-tabular">
                    当前图谱：{canvasNodes.length} 节点 · {canvasEdges.length} 连线
                  </span>
                </div>

                <div className="my-4 flex-1 rounded-2xl bg-white/85 dark:bg-[#111115] border border-stone-900/8 dark:border-white/[0.08] p-4 flex items-center justify-center">
                  <svg viewBox="0 0 640 280" className="w-full h-full max-h-64">
                    {canvasEdges.slice(0, 6).map((e, i) => {
                      const x1 = 90 + (i % 3) * 165;
                      const y1 = 75 + (i % 2) * 110;
                      const x2 = x1 + 145;
                      const y2 = y1 + (i % 2 === 0 ? 55 : -45);
                      return (
                        <path
                          key={e.id}
                          d={`M ${x1} ${y1} C ${x1 + 70} ${y1}, ${x2 - 70} ${y2}, ${x2} ${y2}`}
                          fill="none"
                          stroke={e.status === 'suggested' ? '#D97757' : '#71717A'}
                          strokeWidth={2}
                          strokeDasharray={e.status === 'suggested' ? '6 4' : undefined}
                          strokeOpacity={0.75}
                        />
                      );
                    })}
                    {canvasNodes.slice(0, 7).map((n, i) => {
                      const cx = 80 + (i % 4) * 155;
                      const cy = 70 + Math.floor(i / 4) * 125;
                      return (
                        <g key={n.id}>
                          <rect
                            x={cx - 56}
                            y={cy - 22}
                            width={112}
                            height={44}
                            rx={12}
                            className="fill-white dark:fill-[#16161B] stroke-stone-900/20 dark:stroke-white/20"
                          />
                          <text
                            x={cx}
                            y={cy + 4}
                            textAnchor="middle"
                            fontSize={10.5}
                            className="fill-stone-900 dark:fill-zinc-100"
                            fontWeight={600}
                          >
                            {n.title.slice(0, 9)}
                          </text>
                        </g>
                      );
                    })}
                  </svg>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenInCanvas();
                  }}
                  className="self-start inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-stone-900 dark:bg-[#F3F2EE] text-white dark:text-[#0B0B0E] text-xs font-medium hover:bg-stone-800 dark:hover:bg-white transition-colors"
                >
                  进入 Canvas 全览画布编辑
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>

          {/* Right Inspector & Cross-Space Navigation */}
          <div className="lg:col-span-4 p-6 flex flex-col justify-between gap-6 bg-[#FAF9F7] dark:bg-[#0D0D11] overflow-y-auto">
            <div className="space-y-5">
              <div>
                <div className="text-[11px] font-medium text-stone-500 dark:text-zinc-400">
                  {fmtMeta.label} · {file.folderLabel}
                </div>
                <h3 className="mt-1.5 font-display text-lg font-semibold text-stone-900 dark:text-[#F3F2EE] leading-snug">
                  {file.name}
                </h3>
                <p className="mt-2 text-xs text-stone-600 dark:text-zinc-400 leading-relaxed">
                  {file.summary}
                </p>
              </div>

              <div className="pt-4 border-t border-stone-900/8 dark:border-white/[0.08] space-y-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-stone-500 dark:text-zinc-400">格式与后缀</span>
                  <span className="font-mono-tabular font-medium text-stone-900 dark:text-zinc-200">
                    .{file.extension}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-stone-500 dark:text-zinc-400">体量信息</span>
                  <span className="font-mono-tabular font-medium text-stone-900 dark:text-zinc-200">
                    {file.sizeLabel}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-stone-500 dark:text-zinc-400">最近改动</span>
                  <span className="font-mono-tabular font-medium text-stone-900 dark:text-zinc-200">
                    {file.updatedAt}
                  </span>
                </div>
                {file.format === 'pdf' && (
                  <div className="flex items-center justify-between">
                    <span className="text-stone-500 dark:text-zinc-400">PDF 高亮与便签</span>
                    <span className="font-mono-tabular font-medium text-amber-800 dark:text-[#D97757]">
                      {relatedAnnotations.length} 条已同步桌面
                    </span>
                  </div>
                )}
              </div>
            </div>

            <div className="space-y-2.5 pt-4 border-t border-stone-900/8 dark:border-white/[0.08]">
              {file.format === 'markdown' && onOpenInNotes && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenInNotes(file);
                  }}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#B85435] dark:bg-[#D97757] hover:bg-[#A3472B] dark:hover:bg-[#E28567] text-white text-xs font-medium transition-colors"
                >
                  <span>在 Obsidian Notes 中编辑</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenInWandering(file);
                }}
                className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-stone-900 dark:bg-[#F3F2EE] hover:bg-stone-800 dark:hover:bg-white text-white dark:text-[#0B0B0E] text-xs font-medium transition-colors"
              >
                <span>在 Wandering 模式中打开</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenInCanvas();
                }}
                className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-white dark:bg-[#16161B] hover:bg-stone-100 dark:hover:bg-[#1E1E25] border border-stone-900/12 dark:border-white/[0.1] text-stone-800 dark:text-zinc-200 text-xs font-medium transition-colors"
              >
                <span>查看在 Canvas 中的知识连线</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
};
