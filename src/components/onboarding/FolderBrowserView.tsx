import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ChevronRight,
  FilePlus,
  Folder,
  FolderPlus,
  Search,
  Upload,
  X,
} from 'lucide-react';
import type { OnboardingItem, PdfAnnotation } from '../../data/onboardingItems';
import type { SpaceFileItem } from '../../data/spaceFiles';
import type { CanvasEdge, CanvasNode } from '../../data/canvasGraph';
import {
  buildNodeFromUploadedFile,
  buildPreviewSpaceFile,
  type FolderBrowserNode,
} from '../../data/folderBrowserData';
import { FolderThumbnail } from './FolderThumbnail';
import { GridFilePreviewDrawer } from '../grid/GridFilePreviewDrawer';

interface FolderBrowserViewProps {
  rootFolder: OnboardingItem;
  nodes: FolderBrowserNode[];
  spaceFiles: SpaceFileItem[];
  pdfAnnotations: PdfAnnotation[];
  canvasNodes: CanvasNode[];
  canvasEdges: CanvasEdge[];
  onClose: () => void;
  onAddNode: (node: FolderBrowserNode) => void;
  onAddUploadedFiles: (files: SpaceFileItem[]) => void;
  onOpenNoteByNode: (node: FolderBrowserNode, folderTitle: string) => void;
  onOpenPdfByNode: (node: FolderBrowserNode, rootFolder: OnboardingItem) => void;
  onOpenCanvasByNode: (node: FolderBrowserNode) => void;
  onOpenArtifactByNode: (artifactId: string) => void;
  onToast: (message: string) => void;
}

type CreateDialogMode = 'file' | 'folder' | null;

export const FolderBrowserView: React.FC<FolderBrowserViewProps> = ({
  rootFolder,
  nodes,
  spaceFiles,
  pdfAnnotations,
  canvasNodes,
  canvasEdges,
  onClose,
  onAddNode,
  onAddUploadedFiles,
  onOpenNoteByNode,
  onOpenPdfByNode,
  onOpenCanvasByNode,
  onOpenArtifactByNode,
  onToast,
}) => {
  const [pathStack, setPathStack] = useState<{ id: string; name: string }[]>([
    { id: rootFolder.id, name: rootFolder.title },
  ]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [previewFile, setPreviewFile] = useState<SpaceFileItem | null>(null);
  const [createMode, setCreateMode] = useState<CreateDialogMode>(null);
  const [createName, setCreateName] = useState('');
  const [isDraggingUpload, setIsDraggingUpload] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const createInputRef = useRef<HTMLInputElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  // Reset navigation stack when switching to a different root folder
  useEffect(() => {
    setPathStack([{ id: rootFolder.id, name: rootFolder.title }]);
    setSearchQuery('');
    setSelectedNodeId(null);
    setPreviewFile(null);
  }, [rootFolder.id, rootFolder.title]);

  useEffect(() => {
    if (createMode) {
      window.setTimeout(() => createInputRef.current?.focus(), 40);
    }
  }, [createMode]);

  const currentFolder = pathStack[pathStack.length - 1];

  const folderItems = useMemo(() => {
    return nodes.filter(
      (n) => n.rootFolderId === rootFolder.id && n.parentId === currentFolder.id
    );
  }, [nodes, rootFolder.id, currentFolder.id]);

  const visibleItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return folderItems;
    return folderItems.filter(
      (n) =>
        n.name.toLowerCase().includes(q) ||
        n.metaLabel.toLowerCase().includes(q) ||
        n.kind.toLowerCase().includes(q) ||
        (n.previewHeadline || '').toLowerCase().includes(q)
    );
  }, [folderItems, searchQuery]);

  const openNode = (node: FolderBrowserNode) => {
    if (node.kind === 'folder') {
      setPathStack((prev) => [...prev, { id: node.id, name: node.name }]);
      setSearchQuery('');
      setSelectedNodeId(null);
      return;
    }

    if (node.linkedArtifactId) {
      onOpenArtifactByNode(node.linkedArtifactId);
      return;
    }

    if (node.kind === 'markdown' || node.kind === 'docx') {
      onOpenNoteByNode(node, currentFolder.name);
      return;
    }

    if (node.kind === 'canvas') {
      onOpenCanvasByNode(node);
      return;
    }

    if (node.kind === 'pdf' && node.linkedPdfDocId) {
      onOpenPdfByNode(node, rootFolder);
      return;
    }

    // Audio, CSV, JSON, Image, Slides, or uploaded PDF -> live preview drawer
    const existingFile = node.linkedSpaceFileId
      ? spaceFiles.find((f) => f.id === node.linkedSpaceFileId)
      : undefined;
    setPreviewFile(existingFile || buildPreviewSpaceFile(node, currentFolder.name));
  };

  // Keyboard navigation across the 4-column grid
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA';

      if (e.key === 'Escape') {
        if (createMode) {
          e.preventDefault();
          setCreateMode(null);
          return;
        }
        if (previewFile) {
          e.preventDefault();
          setPreviewFile(null);
          return;
        }
        if (isTyping && searchQuery) {
          e.preventDefault();
          setSearchQuery('');
          return;
        }
        e.preventDefault();
        onClose();
        return;
      }

      if (isTyping || createMode || previewFile) return;

      if (e.key === 'Backspace' && pathStack.length > 1) {
        e.preventDefault();
        setPathStack((prev) => prev.slice(0, -1));
        setSelectedNodeId(null);
        return;
      }

      if (visibleItems.length === 0) return;
      const currentIdx = visibleItems.findIndex((i) => i.id === selectedNodeId);
      const cols = window.innerWidth >= 1024 ? 4 : window.innerWidth >= 640 ? 3 : 2;

      if (e.key === 'ArrowRight') {
        e.preventDefault();
        const nextIdx = currentIdx < 0 ? 0 : Math.min(visibleItems.length - 1, currentIdx + 1);
        setSelectedNodeId(visibleItems[nextIdx].id);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        const nextIdx = currentIdx < 0 ? 0 : Math.max(0, currentIdx - 1);
        setSelectedNodeId(visibleItems[nextIdx].id);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        const nextIdx = currentIdx < 0 ? 0 : Math.min(visibleItems.length - 1, currentIdx + cols);
        setSelectedNodeId(visibleItems[nextIdx].id);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        const nextIdx = currentIdx < 0 ? 0 : Math.max(0, currentIdx - cols);
        setSelectedNodeId(visibleItems[nextIdx].id);
      } else if (e.key === 'Enter' && currentIdx >= 0) {
        e.preventDefault();
        openNode(visibleItems[currentIdx]);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const handleConfirmCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = createName.trim();
    if (!trimmed || !createMode) return;

    if (createMode === 'folder') {
      const newFolder: FolderBrowserNode = {
        id: `fb-dir-${Date.now()}`,
        rootFolderId: rootFolder.id,
        parentId: currentFolder.id,
        kind: 'folder',
        name: trimmed,
        metaLabel: '文件夹',
        updatedAt: '刚刚',
        thumbnailVariant: 'folder-warm',
        isUserCreated: true,
      };
      onAddNode(newFolder);
      setSelectedNodeId(newFolder.id);
      onToast(`已新建子资料夹「${trimmed}」`);
    } else {
      const fileName = /\.md$/i.test(trimmed) ? trimmed : `${trimmed}.md`;
      const baseTitle = fileName.replace(/\.md$/i, '');
      const newDoc: FolderBrowserNode = {
        id: `fb-doc-${Date.now()}`,
        rootFolderId: rootFolder.id,
        parentId: currentFolder.id,
        kind: 'markdown',
        name: fileName,
        metaLabel: '新建笔记',
        updatedAt: '刚刚',
        thumbnailVariant: 'doc-rose',
        previewHeadline: baseTitle,
        previewLines: [`创建于「${currentFolder.name}」`, '双击进入 Notes 工作室继续编辑'],
        textContent: `# ${baseTitle}\n\n> 创建于资料夹「${currentFolder.name}」\n\n`,
        isUserCreated: true,
      };
      onAddNode(newDoc);
      setSelectedNodeId(newDoc.id);
      onToast(`已新建文档「${fileName}」`);
    }

    setCreateName('');
    setCreateMode(null);
  };

  const processUploadFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList);
    const createdSpaceFiles: SpaceFileItem[] = [];

    for (const file of files) {
      const { node, spaceFile } = await buildNodeFromUploadedFile(
        file,
        rootFolder.id,
        currentFolder.id,
        currentFolder.name
      );
      onAddNode(node);
      createdSpaceFiles.push(spaceFile);
      setSelectedNodeId(node.id);
    }

    if (createdSpaceFiles.length > 0) {
      onAddUploadedFiles(createdSpaceFiles);
      onToast(`已上传 ${createdSpaceFiles.length} 份文件至「${currentFolder.name}」`);
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <motion.div
      key={`folder-browser-${rootFolder.id}`}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 6 }}
      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
      onDragOver={(e) => {
        e.preventDefault();
        setIsDraggingUpload(true);
      }}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target) setIsDraggingUpload(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setIsDraggingUpload(false);
        void processUploadFiles(e.dataTransfer.files);
      }}
      onClick={() => setSelectedNodeId(null)}
      className="absolute inset-0 z-40 flex flex-col bg-[#FFFFFF] dark:bg-[#0E0E10] text-stone-900 dark:text-[#F3F2EE] overflow-hidden transition-colors"
    >
      {/* Hidden native file input for real local uploads */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        onChange={(e) => void processUploadFiles(e.target.files)}
        className="hidden"
      />

      {/* Top Breadcrumb + Pill Search Row */}
      <div className="w-full max-w-[1160px] mx-auto px-6 sm:px-10 pt-6 pb-3 flex items-center justify-between gap-6 shrink-0">
        <nav
          aria-label="资料夹路径"
          className="flex items-center gap-2 text-[14px] min-w-0 overflow-x-auto no-scrollbar"
        >
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onClose();
            }}
            className="inline-flex items-center gap-2 text-stone-500 hover:text-stone-900 dark:text-white/50 dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            <Folder className="w-4 h-4 stroke-[1.75]" />
            <span>Learn Space</span>
          </button>

          {pathStack.map((segment, idx) => {
            const isLast = idx === pathStack.length - 1;
            return (
              <React.Fragment key={segment.id}>
                <ChevronRight
                  aria-hidden="true"
                  className="w-3.5 h-3.5 text-stone-300 dark:text-white/25 shrink-0"
                />
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (!isLast) {
                      setPathStack((prev) => prev.slice(0, idx + 1));
                      setSearchQuery('');
                      setSelectedNodeId(null);
                    }
                  }}
                  className={`truncate whitespace-nowrap transition-colors ${
                    isLast
                      ? 'font-semibold text-stone-900 dark:text-[#F5F5F7] cursor-default'
                      : 'text-stone-500 hover:text-stone-900 dark:text-white/50 dark:hover:text-white'
                  }`}
                >
                  {segment.name}
                </button>
              </React.Fragment>
            );
          })}
        </nav>

        {/* Soft rounded pill search input matching reference */}
        <div
          onClick={(e) => e.stopPropagation()}
          className="relative w-52 sm:w-64 shrink-0"
        >
          <Search className="w-4 h-4 text-stone-400 dark:text-white/40 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            ref={searchInputRef}
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="搜索"
            aria-label="搜索当前资料夹"
            className="w-full h-9 pl-10 pr-8 rounded-full bg-stone-100/95 dark:bg-white/[0.07] hover:bg-stone-200/75 dark:hover:bg-white/[0.095] focus:bg-white dark:focus:bg-[#17171B] ring-1 ring-transparent focus:ring-stone-900/12 dark:focus:ring-white/15 text-[13.5px] text-stone-900 dark:text-[#F5F5F7] placeholder:text-stone-400 dark:placeholder:text-white/38 focus:outline-none transition-all"
          />
          {searchQuery && (
            <button
              type="button"
              aria-label="清除搜索"
              onClick={() => {
                setSearchQuery('');
                searchInputRef.current?.focus();
              }}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 rounded-full text-stone-400 hover:text-stone-700 dark:text-white/40 dark:hover:text-white transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Folder Title + Unboxed Item Count + Compact Action Toolbar */}
      <div className="w-full max-w-[1160px] mx-auto px-6 sm:px-10 pt-3 pb-7 flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-baseline gap-2.5 min-w-0">
          <h1 className="text-[20px] sm:text-[22px] font-semibold tracking-tight text-stone-950 dark:text-[#F5F5F7] truncate">
            {currentFolder.name}
          </h1>
          <span className="text-[14px] text-stone-400 dark:text-white/40 tabular-nums whitespace-nowrap shrink-0">
            {visibleItems.length} 项
          </span>
        </div>

        {/* Grouped 3-icon toolbar matching reference */}
        <div
          onClick={(e) => e.stopPropagation()}
          className="inline-flex items-center p-1 rounded-full bg-stone-100/95 dark:bg-white/[0.065] shrink-0"
        >
          <button
            type="button"
            title="新建文档 (.md)"
            aria-label="新建文档"
            onClick={() => {
              setCreateName('');
              setCreateMode('file');
            }}
            className="w-9 h-8 rounded-full flex items-center justify-center text-stone-600 dark:text-white/70 hover:text-stone-950 dark:hover:text-white hover:bg-white/90 dark:hover:bg-white/[0.09] transition-colors"
          >
            <FilePlus className="w-4 h-4 stroke-[1.75]" />
          </button>
          <button
            type="button"
            title="新建子资料夹"
            aria-label="新建子资料夹"
            onClick={() => {
              setCreateName('');
              setCreateMode('folder');
            }}
            className="w-9 h-8 rounded-full flex items-center justify-center text-stone-600 dark:text-white/70 hover:text-stone-950 dark:hover:text-white hover:bg-white/90 dark:hover:bg-white/[0.09] transition-colors"
          >
            <FolderPlus className="w-4 h-4 stroke-[1.75]" />
          </button>
          <button
            type="button"
            title="上传本地文件"
            aria-label="上传本地文件"
            onClick={() => fileInputRef.current?.click()}
            className="w-9 h-8 rounded-full flex items-center justify-center text-stone-600 dark:text-white/70 hover:text-stone-950 dark:hover:text-white hover:bg-white/90 dark:hover:bg-white/[0.09] transition-colors"
          >
            <Upload className="w-4 h-4 stroke-[1.75]" />
          </button>
        </div>
      </div>

      {/* Scrollable 4-Column Borderless Thumbnail Gallery */}
      <div className="flex-1 overflow-y-auto px-6 sm:px-10 pb-14">
        <div className="w-full max-w-[1160px] mx-auto">
          {visibleItems.length > 0 ? (
            <motion.div
              key={`${currentFolder.id}-${searchQuery}`}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-5 sm:gap-x-7 gap-y-8 sm:gap-y-10"
            >
              {visibleItems.map((node) => {
                const isSelected = selectedNodeId === node.id;
                return (
                  <button
                    key={node.id}
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (node.kind === 'folder' && isSelected) {
                        openNode(node);
                      } else {
                        setSelectedNodeId(node.id);
                      }
                    }}
                    onDoubleClick={(e) => {
                      e.stopPropagation();
                      openNode(node);
                    }}
                    className={`group flex flex-col items-center text-center rounded-[18px] px-4 pt-5 pb-4 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stone-900/25 dark:focus-visible:ring-white/30 ${
                      isSelected
                        ? 'bg-stone-100/95 dark:bg-white/[0.075]'
                        : 'bg-transparent hover:bg-stone-100/55 dark:hover:bg-white/[0.035]'
                    }`}
                  >
                    {/* Thumbnail frame with consistent optical height */}
                    <div className="w-full h-[132px] flex items-center justify-center">
                      <FolderThumbnail node={node} />
                    </div>

                    {/* Clean centered caption & unboxed metadata */}
                    <span className="mt-4 text-[13.5px] font-medium leading-[1.35] text-stone-900 dark:text-[#F2F2F4] line-clamp-2 max-w-[190px]">
                      {node.name}
                    </span>
                    <span className="mt-1 text-[12px] text-stone-400 dark:text-white/40 tabular-nums whitespace-nowrap">
                      {node.metaLabel}
                    </span>
                  </button>
                );
              })}
            </motion.div>
          ) : searchQuery.trim() ? (
            <div className="py-24 flex flex-col items-center justify-center text-center">
              <p className="text-[14px] text-stone-500 dark:text-white/50">
                在「{currentFolder.name}」中未找到与“{searchQuery.trim()}”匹配的项目
              </p>
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="mt-4 px-4 py-2 rounded-full text-[13px] font-medium bg-stone-900 text-white dark:bg-[#F3F2EE] dark:text-[#0B0B0E] hover:opacity-90 transition-opacity"
              >
                清除搜索
              </button>
            </div>
          ) : (
            <div className="py-24 flex flex-col items-center justify-center text-center">
              <p className="text-[14px] text-stone-500 dark:text-white/50">
                当前资料夹为空，可以新建笔记或拖入本地文件
              </p>
              <div className="mt-5 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setCreateName('');
                    setCreateMode('file');
                  }}
                  className="px-4 py-2 rounded-full text-[13px] font-medium bg-stone-900 text-white dark:bg-[#F3F2EE] dark:text-[#0B0B0E] hover:opacity-90 transition-opacity"
                >
                  新建文档
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-4 py-2 rounded-full text-[13px] font-medium bg-stone-100 text-stone-800 dark:bg-white/[0.08] dark:text-white/85 hover:bg-stone-200/80 dark:hover:bg-white/[0.12] transition-colors"
                >
                  上传文件
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Subtle Drag-and-Drop Upload Overlay */}
      <AnimatePresence>
        {isDraggingUpload && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-6 z-40 rounded-[28px] border-2 border-dashed border-stone-900/25 dark:border-white/25 bg-white/85 dark:bg-[#0E0E10]/88 backdrop-blur-md flex flex-col items-center justify-center pointer-events-none"
          >
            <Upload className="w-7 h-7 text-stone-700 dark:text-white/80 mb-2" />
            <p className="text-[15px] font-medium text-stone-900 dark:text-white">
              松开以上传至「{currentFolder.name}」
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Clean Inline Create Dialog (no window.prompt) */}
      <AnimatePresence>
        {createMode && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.14 }}
            onClick={() => setCreateMode(null)}
            className="fixed inset-0 z-50 bg-stone-950/24 dark:bg-black/62 backdrop-blur-[5px] flex items-center justify-center px-4"
          >
            <motion.form
              onSubmit={handleConfirmCreate}
              initial={{ opacity: 0, scale: 0.96, y: 6 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 6 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm rounded-[22px] p-5 bg-white dark:bg-[#151518] border border-stone-900/10 dark:border-white/[0.09] shadow-2xl"
            >
              <h2 className="text-[15.5px] font-semibold text-stone-900 dark:text-[#F5F5F7]">
                {createMode === 'folder' ? '新建子资料夹' : '新建文档'}
              </h2>
              <p className="mt-1 text-[12.5px] text-stone-500 dark:text-white/45">
                添加至「{currentFolder.name}」
              </p>
              <input
                ref={createInputRef}
                type="text"
                value={createName}
                onChange={(e) => setCreateName(e.target.value)}
                placeholder={createMode === 'folder' ? '例如：口语练习素材' : '例如：02. 条件式对照笔记'}
                className="mt-4 w-full h-10 px-3.5 rounded-xl bg-stone-100/90 dark:bg-white/[0.07] text-[13.5px] text-stone-900 dark:text-white placeholder:text-stone-400 dark:placeholder:text-white/35 focus:outline-none focus:ring-2 focus:ring-stone-900/15 dark:focus:ring-white/20"
              />
              <div className="mt-5 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setCreateMode(null)}
                  className="px-4 py-2 rounded-full text-[13px] font-medium text-stone-600 dark:text-white/65 hover:bg-stone-100 dark:hover:bg-white/[0.06] transition-colors"
                >
                  取消
                </button>
                <button
                  type="submit"
                  disabled={!createName.trim()}
                  className="px-4 py-2 rounded-full text-[13px] font-medium bg-stone-900 text-white dark:bg-[#F3F2EE] dark:text-[#0B0B0E] disabled:opacity-40 hover:opacity-90 transition-opacity"
                >
                  创建
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* In-place preview drawer for audio, CSV, JSON, image, slides & uploaded files */}
      <AnimatePresence>
        {previewFile && (
          <GridFilePreviewDrawer
            file={previewFile}
            pdfAnnotations={pdfAnnotations}
            canvasNodes={canvasNodes}
            canvasEdges={canvasEdges}
            onClose={() => setPreviewFile(null)}
            onOpenInWandering={() => {
              setPreviewFile(null);
              onClose();
            }}
            onOpenInCanvas={() => {
              setPreviewFile(null);
              onOpenCanvasByNode({
                id: previewFile.id,
                rootFolderId: rootFolder.id,
                parentId: currentFolder.id,
                kind: 'canvas',
                name: previewFile.name,
                metaLabel: previewFile.sizeLabel,
                updatedAt: previewFile.updatedAt,
                thumbnailVariant: 'canvas-graph',
              });
            }}
            onOpenInNotes={() => {
              const targetNode = folderItems.find((n) => n.linkedSpaceFileId === previewFile.id);
              setPreviewFile(null);
              if (targetNode) {
                onOpenNoteByNode(targetNode, currentFolder.name);
              }
            }}
          />
        )}
      </AnimatePresence>
    </motion.div>
  );
};
