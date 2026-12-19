import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence } from 'motion/react';
import {
  FileText,
  FileCode2,
  Headphones,
  Image as ImageIcon,
  Table2,
  Braces,
  Waypoints,
  Search,
  Upload,
  LayoutGrid,
  List,
  ArrowUpRight,
  Eye,
  X,
} from 'lucide-react';
import {
  FORMAT_META,
  formatBytesLabel,
  parseCsvSimple,
  type SpaceFileFormat,
  type SpaceFileItem,
} from '../../data/spaceFiles';
import type { PdfAnnotation } from '../../data/onboardingItems';
import type { CanvasEdge, CanvasNode } from '../../data/canvasGraph';
import { GridFilePreviewDrawer } from './GridFilePreviewDrawer';

interface SpaceFilesLibraryProps {
  files: SpaceFileItem[];
  pdfAnnotations: PdfAnnotation[];
  canvasNodes: CanvasNode[];
  canvasEdges: CanvasEdge[];
  onAddUploadedFiles: (items: SpaceFileItem[]) => void;
  onOpenInWandering: (file: SpaceFileItem) => void;
  onOpenInCanvas: () => void;
  onOpenInNotes?: (file: SpaceFileItem) => void;
  focusFileId?: string | null;
  onActiveFileChange?: (file: SpaceFileItem | null) => void;
}

type FormatFilter = 'all' | SpaceFileFormat | 'structured';
type SortKey = 'recent' | 'name' | 'format';

function FormatIcon({ format, className }: { format: SpaceFileFormat; className?: string }) {
  switch (format) {
    case 'pdf':
      return <FileText className={className} />;
    case 'markdown':
      return <FileCode2 className={className} />;
    case 'audio':
      return <Headphones className={className} />;
    case 'image':
      return <ImageIcon className={className} />;
    case 'csv':
      return <Table2 className={className} />;
    case 'json':
      return <Braces className={className} />;
    case 'canvas':
      return <Waypoints className={className} />;
  }
}

export const SpaceFilesLibrary: React.FC<SpaceFilesLibraryProps> = ({
  files,
  pdfAnnotations,
  canvasNodes,
  canvasEdges,
  onAddUploadedFiles,
  onOpenInWandering,
  onOpenInCanvas,
  onOpenInNotes,
  focusFileId,
  onActiveFileChange,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [formatFilter, setFormatFilter] = useState<FormatFilter>('all');
  const [query, setQuery] = useState('');
  const [layoutMode, setLayoutMode] = useState<'list' | 'grid'>('list');
  const [sortBy, setSortBy] = useState<SortKey>('recent');
  const [previewFile, setPreviewFile] = useState<SpaceFileItem | null>(null);
  const [isDraggingOver, setIsDraggingOver] = useState(false);

  useEffect(() => {
    onActiveFileChange?.(previewFile);
  }, [previewFile, onActiveFileChange]);

  useEffect(() => {
    if (!focusFileId) return;
    const matched = files.find((f) => f.id === focusFileId);
    if (matched) setPreviewFile(matched);
  }, [focusFileId, files]);

  const handleFilesSelected = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const created: SpaceFileItem[] = [];

    for (const f of Array.from(fileList)) {
      const lower = f.name.toLowerCase();
      const ext = lower.includes('.') ? lower.split('.').pop() || 'txt' : 'txt';
      const baseItem: Omit<SpaceFileItem, 'format'> = {
        id: `sf-up-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: f.name,
        extension: ext,
        sizeLabel: formatBytesLabel(f.size),
        updatedAt: '刚刚导入',
        folderLabel: '本地导入空间',
        summary: `用户导入的 .${ext} 本地文件，可在 Grid 预览或带入 Wandering 讨论。`,
        isUserUploaded: true,
      };

      if (ext === 'pdf' || f.type === 'application/pdf') {
        const buf = new Uint8Array(await f.arrayBuffer());
        created.push({
          ...baseItem,
          format: 'pdf',
          pdfData: buf,
        });
      } else if (['png', 'jpg', 'jpeg', 'webp', 'gif', 'svg'].includes(ext) || f.type.startsWith('image/')) {
        const url = URL.createObjectURL(f);
        created.push({
          ...baseItem,
          format: 'image',
          imageUrl: url,
        });
      } else if (['mp3', 'wav', 'm4a', 'ogg', 'aac'].includes(ext) || f.type.startsWith('audio/')) {
        const url = URL.createObjectURL(f);
        created.push({
          ...baseItem,
          format: 'audio',
          audioUrl: url,
          audioDuration: '本地音频',
        });
      } else if (ext === 'csv') {
        const text = await f.text();
        created.push({
          ...baseItem,
          format: 'csv',
          textContent: text,
          csvRows: parseCsvSimple(text),
        });
      } else if (ext === 'json') {
        const text = await f.text();
        let pretty = text;
        try {
          pretty = JSON.stringify(JSON.parse(text), null, 2);
        } catch {
          // keep raw text
        }
        created.push({
          ...baseItem,
          format: 'json',
          textContent: pretty,
        });
      } else {
        const text = await f.text();
        created.push({
          ...baseItem,
          format: 'markdown',
          textContent: text,
        });
      }
    }

    if (created.length > 0) {
      onAddUploadedFiles(created);
      setPreviewFile(created[0]);
    }
  };

  const formatCounts = useMemo(() => {
    const map: Record<string, number> = {
      all: files.length,
      pdf: 0,
      markdown: 0,
      audio: 0,
      image: 0,
      structured: 0,
      canvas: 0,
    };
    for (const f of files) {
      if (f.format === 'csv' || f.format === 'json') {
        map.structured += 1;
      } else {
        map[f.format] = (map[f.format] || 0) + 1;
      }
    }
    return map;
  }, [files]);

  const filteredFiles = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = files.filter((f) => {
      if (formatFilter === 'structured') {
        if (f.format !== 'csv' && f.format !== 'json') return false;
      } else if (formatFilter !== 'all' && f.format !== formatFilter) {
        return false;
      }
      if (q) {
        const hay = `${f.name} ${f.folderLabel} ${f.summary} ${f.extension}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === 'name') {
      list = [...list].sort((a, b) => a.name.localeCompare(b.name));
    } else if (sortBy === 'format') {
      list = [...list].sort((a, b) => a.format.localeCompare(b.format));
    }
    return list;
  }, [files, formatFilter, query, sortBy]);

  return (
    <div
      className="space-y-5"
      onDragOver={(e) => {
        e.preventDefault();
        setIsDraggingOver(true);
      }}
      onDragLeave={() => setIsDraggingOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setIsDraggingOver(false);
        handleFilesSelected(e.dataTransfer.files);
      }}
    >
      {/* Hero Header + Upload Action */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl md:text-4xl font-semibold tracking-tight text-stone-900 dark:text-[#F3F2EE]">
            Learn Space 全部文件库
          </h1>
          <p className="mt-1.5 text-xs text-stone-500 dark:text-zinc-400">
            统一检索与原生预览空间内的 PDF 文献、Markdown 手记、录音、图像、CSV/JSON 数据表与 Canvas 图谱
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept=".pdf,.md,.txt,.csv,.json,.png,.jpg,.jpeg,.webp,.svg,.mp3,.wav,.m4a,.ogg"
            className="hidden"
            onChange={(e) => {
              handleFilesSelected(e.target.files);
              e.target.value = '';
            }}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-stone-950 dark:bg-[#F3F2EE] hover:bg-stone-800 dark:hover:bg-white text-white dark:text-[#0B0B0E] text-xs font-medium transition-colors whitespace-nowrap shrink-0 shadow-sm"
          >
            <Upload className="w-3.5 h-3.5 text-[#D97757]" />
            导入多格式文件
          </button>
        </div>
      </div>

      {/* Filter Bar + Search + View Switch */}
      <div className="rounded-[18px] bg-[#FAF8F4] dark:bg-[#13151B] border border-stone-900/10 dark:border-white/[0.085] shadow-[inset_0_1px_0_rgba(255,255,255,0.82)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.09)] p-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1" role="tablist" aria-label="按文件格式筛选">
          {(
            [
              { id: 'all', label: '全部' },
              { id: 'pdf', label: 'PDF' },
              { id: 'markdown', label: '笔记/文本' },
              { id: 'audio', label: '音频' },
              { id: 'image', label: '图像' },
              { id: 'structured', label: 'CSV / JSON' },
              { id: 'canvas', label: 'Canvas' },
            ] as const
          ).map((tab) => {
            const active = formatFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setFormatFilter(tab.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-stone-900 text-white dark:bg-[#F3F2EE] dark:text-[#0B0B0E]'
                    : 'text-stone-600 dark:text-zinc-400 hover:text-stone-900 dark:hover:text-zinc-200 hover:bg-stone-900/6 dark:hover:bg-white/[0.06]'
                }`}
              >
                {tab.label}
                <span
                  className={`ml-1.5 font-mono-tabular text-[11px] ${
                    active ? 'text-stone-300 dark:text-stone-600' : 'text-stone-400 dark:text-zinc-500'
                  }`}
                >
                  {formatCounts[tab.id] ?? 0}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 ml-auto">
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/85 dark:bg-[#16161B] border border-stone-900/10 dark:border-white/[0.1] w-52">
            <Search className="w-3.5 h-3.5 text-stone-400 dark:text-zinc-500 shrink-0" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="筛选文件名或主题..."
              className="w-full bg-transparent text-xs text-stone-900 dark:text-zinc-100 placeholder:text-stone-400 dark:placeholder:text-zinc-500 focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="text-stone-400 hover:text-stone-700 dark:hover:text-zinc-200"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          <select
            aria-label="排序方式"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortKey)}
            className="px-2.5 py-1.5 rounded-xl bg-white/85 dark:bg-[#16161B] border border-stone-900/10 dark:border-white/[0.1] text-xs text-stone-700 dark:text-zinc-300 focus:outline-none"
          >
            <option value="recent">最近更新</option>
            <option value="name">名称 A-Z</option>
            <option value="format">格式分类</option>
          </select>

          <div className="flex items-center gap-0.5 p-0.5 rounded-xl bg-stone-900/6 dark:bg-[#16161B] border border-transparent dark:border-white/[0.08]">
            <button
              type="button"
              onClick={() => setLayoutMode('list')}
              aria-label="列表视图"
              className={`p-1.5 rounded-lg transition-colors ${
                layoutMode === 'list'
                  ? 'bg-white dark:bg-[#23232C] text-stone-900 dark:text-white shadow-xs'
                  : 'text-stone-500 dark:text-zinc-400 hover:text-stone-800 dark:hover:text-zinc-200'
              }`}
            >
              <List className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setLayoutMode('grid')}
              aria-label="卡片网格视图"
              className={`p-1.5 rounded-lg transition-colors ${
                layoutMode === 'grid'
                  ? 'bg-white dark:bg-[#23232C] text-stone-900 dark:text-white shadow-xs'
                  : 'text-stone-500 dark:text-zinc-400 hover:text-stone-800 dark:hover:text-zinc-200'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Drag & Drop Subtle Zone Hint */}
      {isDraggingOver && (
        <div className="rounded-2xl border-2 border-dashed border-stone-900/35 dark:border-white/30 bg-white/80 dark:bg-[#16161B]/90 py-8 text-center text-sm font-medium text-stone-900 dark:text-zinc-100">
          松开即可导入 PDF、Markdown、CSV、JSON、图片或音频到空间文件库
        </div>
      )}

      {/* Empty State */}
      {filteredFiles.length === 0 ? (
        <div className="rounded-[22px] bg-[#FAF8F4] dark:bg-[#13151B] border border-stone-900/10 dark:border-white/[0.085] shadow-[inset_0_1px_0_rgba(255,255,255,0.82),0_12px_30px_-16px_rgba(28,25,23,0.1)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.1),0_20px_44px_-20px_rgba(0,0,0,0.85)] p-12 text-center space-y-2">
          <div className="text-sm font-semibold text-stone-900 dark:text-zinc-100">
            没有匹配当前筛选条件的文件
          </div>
          <p className="text-xs text-stone-500 dark:text-zinc-400">
            试试清空关键词、切换文件格式，或直接拖入本地文件即时预览。
          </p>
        </div>
      ) : layoutMode === 'list' ? (
        /* Editorial List Table */
        <div className="rounded-[22px] bg-[#FAF8F4] dark:bg-[#13151B] border border-stone-900/10 dark:border-white/[0.085] shadow-[inset_0_1px_0_rgba(255,255,255,0.82),0_12px_30px_-16px_rgba(28,25,23,0.1)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.1),0_20px_44px_-20px_rgba(0,0,0,0.85)] overflow-hidden">
          <div className="divide-y divide-stone-900/7 dark:divide-white/[0.06]">
            {filteredFiles.map((file) => {
              const meta = FORMAT_META[file.format];
              return (
                <div
                  key={file.id}
                  onClick={() => setPreviewFile(file)}
                  className="group px-5 py-3.5 hover:bg-stone-900/[0.03] dark:hover:bg-white/[0.03] transition-colors cursor-pointer flex flex-wrap md:flex-nowrap items-center justify-between gap-4"
                >
                  <div className="flex items-start gap-3.5 min-w-0 flex-1">
                    <span
                      className="w-9 h-9 rounded-xl bg-stone-900/5 dark:bg-white/[0.06] border border-transparent dark:border-white/[0.06] flex items-center justify-center shrink-0 mt-0.5"
                      style={{ color: meta.accent }}
                    >
                      <FormatIcon format={file.format} className="w-4 h-4" />
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-sm font-semibold text-stone-900 dark:text-[#F3F2EE] truncate group-hover:underline">
                          {file.name}
                        </span>
                      </div>
                      <div className="mt-0.5 text-xs text-stone-500 dark:text-zinc-400 truncate">
                        {file.summary}
                      </div>
                    </div>
                  </div>

                  {/* Clean Unboxed Metadata (Zero-Pill Rule) */}
                  <div className="flex items-center gap-4 text-xs text-stone-500 dark:text-zinc-400 shrink-0">
                    <span className="hidden sm:inline font-mono-tabular">
                      {meta.short} · {file.folderLabel} · {file.sizeLabel} · {file.updatedAt}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setPreviewFile(file);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-stone-900/6 dark:bg-white/[0.07] hover:bg-stone-900/12 dark:hover:bg-white/[0.12] text-stone-800 dark:text-zinc-200 text-[11px] font-medium whitespace-nowrap"
                      >
                        <Eye className="w-3 h-3" />
                        预览
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (file.jumpToCanvas) onOpenInCanvas();
                          else onOpenInWandering(file);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-stone-700 dark:text-zinc-300 hover:bg-stone-900/8 dark:hover:bg-white/[0.08] text-[11px] font-medium whitespace-nowrap"
                      >
                        <span>{file.jumpToCanvas ? 'Canvas' : '打开'}</span>
                        <ArrowUpRight className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        /* Bento File Cards View */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredFiles.map((file) => {
            const meta = FORMAT_META[file.format];
            return (
              <div
                key={file.id}
                onClick={() => setPreviewFile(file)}
                className="group cursor-pointer rounded-[22px] bg-[#FAF8F4] dark:bg-[#13151B] hover:bg-white dark:hover:bg-[#171922] border border-stone-900/10 dark:border-white/[0.085] hover:border-stone-900/20 dark:hover:border-white/[0.18] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.82),0_12px_28px_-16px_rgba(28,25,23,0.1)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.1),0_18px_40px_-20px_rgba(0,0,0,0.85)] transition-all flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs tabular-nums text-stone-500 dark:text-zinc-400">
                    <span className="font-semibold" style={{ color: meta.accent }}>
                      {meta.short} · {file.folderLabel}
                    </span>
                    <span>{file.updatedAt}</span>
                  </div>

                  {file.format === 'image' && file.imageUrl && (
                    <div className="mt-3 h-32 rounded-xl overflow-hidden bg-stone-100 dark:bg-[#1A1A20]">
                      <img
                        src={file.imageUrl}
                        alt={file.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    </div>
                  )}

                  <h3 className="mt-2.5 text-[15px] font-semibold text-stone-900 dark:text-[#F3F2EE] leading-snug line-clamp-2">
                    {file.name}
                  </h3>
                  <p className="mt-1.5 text-xs text-stone-600 dark:text-zinc-400 leading-relaxed line-clamp-2">
                    {file.summary}
                  </p>
                </div>

                <div className="pt-3 border-t border-stone-900/8 dark:border-white/[0.07] flex items-center justify-between text-xs">
                  <span className="tabular-nums text-stone-500 dark:text-zinc-400">
                    {file.sizeLabel}
                  </span>
                  <span className="inline-flex items-center gap-1 font-semibold text-stone-900 dark:text-[#F3F2EE] group-hover:translate-x-0.5 transition-transform">
                    预览详情
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Multi-Format File Preview Drawer */}
      <AnimatePresence>
        {previewFile && (
          <GridFilePreviewDrawer
            file={previewFile}
            pdfAnnotations={pdfAnnotations}
            canvasNodes={canvasNodes}
            canvasEdges={canvasEdges}
            onClose={() => setPreviewFile(null)}
            onOpenInWandering={onOpenInWandering}
            onOpenInCanvas={onOpenInCanvas}
            onOpenInNotes={onOpenInNotes}
          />
        )}
      </AnimatePresence>
    </div>
  );
};
