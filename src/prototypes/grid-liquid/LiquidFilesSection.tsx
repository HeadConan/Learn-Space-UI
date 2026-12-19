import React, { useMemo, useRef, useState } from 'react';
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
import { GridFilePreviewDrawer } from '../../components/grid/GridFilePreviewDrawer';
import { LiquidGlassSurface } from './LiquidGlassSurface';

interface LiquidFilesSectionProps {
  files: SpaceFileItem[];
  pdfAnnotations: PdfAnnotation[];
  canvasNodes: CanvasNode[];
  canvasEdges: CanvasEdge[];
  onAddUploadedFiles: (items: SpaceFileItem[]) => void;
  onInspectTarget: (wanderingId?: string, title?: string) => void;
  onNavigateLearnSpace: () => void;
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

export const LiquidFilesSection: React.FC<LiquidFilesSectionProps> = ({
  files,
  pdfAnnotations,
  canvasNodes,
  canvasEdges,
  onAddUploadedFiles,
  onInspectTarget,
  onNavigateLearnSpace,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [formatFilter, setFormatFilter] = useState<FormatFilter>('all');
  const [query, setQuery] = useState('');
  const [layoutMode, setLayoutMode] = useState<'list' | 'grid'>('list');
  const [sortBy, setSortBy] = useState<SortKey>('recent');
  const [previewFile, setPreviewFile] = useState<SpaceFileItem | null>(null);
  const [isDraggingOver, setIsDraggingOver] = useState(false);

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
        summary: `用户导入的 .${ext} 本地文件，可在 Liquid Glass 视图即时预览或带入空间。`,
        isUserUploaded: true,
      };

      if (ext === 'pdf' || f.type === 'application/pdf') {
        const buf = new Uint8Array(await f.arrayBuffer());
        created.push({ ...baseItem, format: 'pdf', pdfData: buf });
      } else if (['png', 'jpg', 'jpeg', 'webp', 'gif', 'svg'].includes(ext) || f.type.startsWith('image/')) {
        created.push({ ...baseItem, format: 'image', imageUrl: URL.createObjectURL(f) });
      } else if (['mp3', 'wav', 'm4a', 'ogg', 'aac'].includes(ext) || f.type.startsWith('audio/')) {
        created.push({
          ...baseItem,
          format: 'audio',
          audioUrl: URL.createObjectURL(f),
          audioDuration: '本地音频',
        });
      } else if (ext === 'csv') {
        const text = await f.text();
        created.push({ ...baseItem, format: 'csv', textContent: text, csvRows: parseCsvSimple(text) });
      } else if (ext === 'json') {
        const text = await f.text();
        let pretty = text;
        try {
          pretty = JSON.stringify(JSON.parse(text), null, 2);
        } catch {
          // preserve raw text
        }
        created.push({ ...baseItem, format: 'json', textContent: pretty });
      } else {
        const text = await f.text();
        created.push({ ...baseItem, format: 'markdown', textContent: text });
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
      className="space-y-6"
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
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl md:text-4xl font-semibold tracking-tight text-stone-900 dark:text-[#F3F2EE] text-balance">
            Learn Space 全部文件库
          </h1>
          <p className="mt-1.5 text-xs text-stone-600 dark:text-zinc-400">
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
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-stone-950 dark:bg-[#F3F2EE] hover:bg-stone-800 dark:hover:bg-white text-white dark:text-[#0B0B0E] text-xs font-medium transition-colors whitespace-nowrap shrink-0 shadow-sm"
          >
            <Upload className="w-3.5 h-3.5 text-[#D97757]" />
            导入多格式文件
          </button>
        </div>
      </div>

      {/* Liquid Glass Filter & Search Control Bar */}
      <LiquidGlassSurface className="p-3" showChromaticRim={false}>
        <div className="flex flex-wrap items-center justify-between gap-3">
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
                  className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-all whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-stone-950 text-white dark:bg-[#F3F2EE] dark:text-[#0B0B0E] shadow-xs'
                      : 'text-stone-700 dark:text-zinc-300 hover:bg-white/60 dark:hover:bg-white/[0.08]'
                  }`}
                >
                  {tab.label}
                  <span
                    className={`ml-1.5 font-mono-tabular text-[11px] ${
                      active ? 'text-stone-300 dark:text-stone-600' : 'text-stone-500 dark:text-zinc-400'
                    }`}
                  >
                    {formatCounts[tab.id] ?? 0}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 ml-auto">
            <div className="lg-glass-well flex items-center gap-1.5 px-3 py-1.5 rounded-xl w-52">
              <Search className="w-3.5 h-3.5 text-stone-500 dark:text-zinc-400 shrink-0" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="筛选文件名或主题..."
                className="w-full bg-transparent text-xs text-stone-900 dark:text-zinc-100 placeholder:text-stone-500 dark:placeholder:text-zinc-400 focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="清空筛选"
                  className="text-stone-500 hover:text-stone-800 dark:hover:text-zinc-200"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>

            <select
              aria-label="排序方式"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortKey)}
              className="lg-glass-well px-2.5 py-1.5 rounded-xl text-xs text-stone-800 dark:text-zinc-200 focus:outline-none"
            >
              <option value="recent">最近更新</option>
              <option value="name">名称 A-Z</option>
              <option value="format">格式分类</option>
            </select>

            <div className="lg-glass-well flex items-center gap-0.5 p-0.5 rounded-xl">
              <button
                type="button"
                onClick={() => setLayoutMode('list')}
                aria-label="列表视图"
                className={`p-1.5 rounded-lg transition-colors ${
                  layoutMode === 'list'
                    ? 'bg-white/90 dark:bg-white/15 text-stone-950 dark:text-white shadow-xs'
                    : 'text-stone-600 dark:text-zinc-400 hover:text-stone-900 dark:hover:text-zinc-100'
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
                    ? 'bg-white/90 dark:bg-white/15 text-stone-950 dark:text-white shadow-xs'
                    : 'text-stone-600 dark:text-zinc-400 hover:text-stone-900 dark:hover:text-zinc-100'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </LiquidGlassSurface>

      {isDraggingOver && (
        <LiquidGlassSurface tint="sky" className="p-8 text-center">
          <div className="text-sm font-medium text-stone-900 dark:text-zinc-100">
            松开即可导入 PDF、Markdown、CSV、JSON、图片或音频到空间文件库
          </div>
        </LiquidGlassSurface>
      )}

      {filteredFiles.length === 0 ? (
        <LiquidGlassSurface className="p-12 text-center space-y-3">
          <div className="text-sm font-semibold text-stone-900 dark:text-zinc-100">
            没有匹配当前筛选条件的文件
          </div>
          <p className="text-xs text-stone-600 dark:text-zinc-400">
            试试清空关键词、切换文件格式，或直接拖入本地文件即时预览。
          </p>
          <div className="pt-1">
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setFormatFilter('all');
              }}
              className="px-4 py-1.5 rounded-full bg-stone-950 dark:bg-[#F3F2EE] text-white dark:text-[#0B0B0E] text-xs font-medium whitespace-nowrap"
            >
              重置筛选条件
            </button>
          </div>
        </LiquidGlassSurface>
      ) : layoutMode === 'list' ? (
        <LiquidGlassSurface className="overflow-hidden">
          <div className="divide-y divide-stone-900/8 dark:divide-white/[0.08]">
            {filteredFiles.map((file) => {
              const meta = FORMAT_META[file.format];
              return (
                <div
                  key={file.id}
                  onClick={() => setPreviewFile(file)}
                  className="group px-5 py-3.5 hover:bg-white/45 dark:hover:bg-white/[0.05] transition-colors cursor-pointer flex flex-wrap md:flex-nowrap items-center justify-between gap-4"
                >
                  <div className="flex items-start gap-3.5 min-w-0 flex-1">
                    <span
                      className="lg-glass-well w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5"
                      style={{ color: meta.accent }}
                    >
                      <FormatIcon format={file.format} className="w-4 h-4" />
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-semibold text-stone-900 dark:text-[#F3F2EE] truncate group-hover:underline">
                        {file.name}
                      </div>
                      <div className="mt-0.5 text-xs text-stone-600 dark:text-zinc-400 truncate">
                        {file.summary}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 text-xs text-stone-600 dark:text-zinc-400 shrink-0">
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
                        className="lg-glass-well inline-flex items-center gap-1 px-2.5 py-1 rounded-lg hover:bg-white/80 dark:hover:bg-white/[0.14] text-stone-800 dark:text-zinc-100 text-[11px] font-medium whitespace-nowrap"
                      >
                        <Eye className="w-3 h-3" />
                        预览
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (file.jumpToCanvas) onNavigateLearnSpace();
                          else onInspectTarget(file.targetWanderingId, file.name);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-stone-700 dark:text-zinc-300 hover:bg-white/60 dark:hover:bg-white/[0.08] text-[11px] font-medium whitespace-nowrap"
                      >
                        <span>{file.jumpToCanvas ? 'Canvas' : '详情'}</span>
                        <ArrowUpRight className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </LiquidGlassSurface>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 items-stretch">
          {filteredFiles.map((file) => {
            const meta = FORMAT_META[file.format];
            return (
              <LiquidGlassSurface
                key={file.id}
                interactive
                onClick={() => setPreviewFile(file)}
                className="p-5 justify-between gap-4 group"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono-tabular text-stone-600 dark:text-zinc-400">
                    <span className="font-semibold" style={{ color: meta.accent }}>
                      {meta.short} · {file.folderLabel}
                    </span>
                    <span>{file.updatedAt}</span>
                  </div>

                  {file.format === 'image' && file.imageUrl && (
                    <div className="mt-3 h-32 rounded-xl overflow-hidden bg-stone-900/5 dark:bg-white/5">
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

                <div className="mt-4 pt-3 border-t border-stone-900/10 dark:border-white/[0.08] flex items-center justify-between text-xs">
                  <span className="font-mono-tabular text-stone-600 dark:text-zinc-400">
                    {file.sizeLabel}
                  </span>
                  <span className="inline-flex items-center gap-1 font-semibold text-stone-900 dark:text-[#F3F2EE] group-hover:translate-x-0.5 transition-transform">
                    预览详情
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </LiquidGlassSurface>
            );
          })}
        </div>
      )}

      <AnimatePresence>
        {previewFile && (
          <GridFilePreviewDrawer
            file={previewFile}
            pdfAnnotations={pdfAnnotations}
            canvasNodes={canvasNodes}
            canvasEdges={canvasEdges}
            onClose={() => setPreviewFile(null)}
            onOpenInWandering={(f) => onInspectTarget(f.targetWanderingId, f.name)}
            onOpenInCanvas={onNavigateLearnSpace}
          />
        )}
      </AnimatePresence>
    </div>
  );
};
