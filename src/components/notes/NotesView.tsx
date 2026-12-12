import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  CalendarDays,
  ChevronDown,
  ChevronRight,
  Command,
  FileText,
  Folder,
  FolderPlus,
  Hash,
  PanelLeft,
  Plus,
  Search,
  Waypoints,
  X,
} from 'lucide-react';
import {
  extractHeadings,
  type NoteDocument,
  type VaultIndex,
} from '../../data/notesVault';
import {
  ObsidianEditorPane,
  type NotePaneState,
  type NoteScrollJumpSignal,
} from './ObsidianEditorPane';
import { NotesInspectorPanel } from './NotesInspectorPanel';
import type { NoteEditorViewMode } from './obsidianLivePreview';

export interface NoteDiveSignal {
  noteId: string;
  paneId?: 'left' | 'right';
  line?: number;
  snippet?: string;
  split?: boolean;
  returnLabel?: string;
  nonce: number;
}

interface NotesViewProps {
  notes: NoteDocument[];
  vaultIndex: VaultIndex;
  activeNoteId: string;
  diveSignal: NoteDiveSignal | null;
  rightDrawerOpen: boolean;
  onActiveNoteChange: (noteId: string) => void;
  onUpdateContent: (noteId: string, content: string) => void;
  onRenameNote: (noteId: string, newTitle: string) => void;
  onCreateNote: (input: {
    title: string;
    folder?: string;
    content?: string;
    openInPane?: 'left' | 'right';
    silent?: boolean;
  }) => NoteDocument;
  onToggleCanvasSync: (noteId: string) => void;
  onConvertUnlinkedMention: (
    sourceNoteId: string,
    from: number,
    to: number,
    targetTitle: string
  ) => void;
  onOpenInCanvas: (note: NoteDocument) => void;
  onReturnFromDive?: () => void;
}

export const NotesView: React.FC<NotesViewProps> = ({
  notes,
  vaultIndex,
  activeNoteId,
  diveSignal,
  rightDrawerOpen,
  onActiveNoteChange,
  onUpdateContent,
  onRenameNote,
  onCreateNote,
  onToggleCanvasSync,
  onConvertUnlinkedMention,
  onOpenInCanvas,
  onReturnFromDive,
}) => {
  const [explorerOpen, setExplorerOpen] = useState(true);
  const [inspectorOpen, setInspectorOpen] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [collapsedFolders, setCollapsedFolders] = useState<Set<string>>(
    () => new Set()
  );

  // Split-pane workspace state (left primary + optional right split)
  const [leftPane, setLeftPane] = useState<NotePaneState>(() => ({
    id: 'left',
    tabIds: [activeNoteId || notes[0]?.id || 'note-eigenvectors'],
    activeNoteId: activeNoteId || notes[0]?.id || 'note-eigenvectors',
    viewMode: 'live',
  }));
  const [rightPane, setRightPane] = useState<NotePaneState | null>(null);
  const [focusedPaneId, setFocusedPaneId] = useState<'left' | 'right'>('left');
  const [splitRatio, setSplitRatio] = useState(0.5);
  const splitContainerRef = useRef<HTMLDivElement | null>(null);
  const draggingSplitRef = useRef(false);

  const [scrollSignal, setScrollSignal] =
    useState<NoteScrollJumpSignal | null>(null);

  // Quick Switcher (⌘O)
  const [quickOpen, setQuickOpen] = useState(false);
  const [quickQuery, setQuickQuery] = useState('');
  const [quickIndex, setQuickIndex] = useState(0);
  const quickInputRef = useRef<HTMLInputElement | null>(null);

  // Auto-yield inspector if Global Agent drawer opens on narrow screens
  useEffect(() => {
    if (rightDrawerOpen && window.innerWidth < 1360) {
      setInspectorOpen(false);
    }
  }, [rightDrawerOpen]);

  // Report current focused pane's note upward to App (for Global Agent context & Grid)
  const focusedNoteId =
    (focusedPaneId === 'right' && rightPane?.activeNoteId) ||
    leftPane.activeNoteId ||
    notes[0]?.id ||
    '';

  useEffect(() => {
    if (focusedNoteId && focusedNoteId !== activeNoteId) {
      onActiveNoteChange(focusedNoteId);
    }
  }, [focusedNoteId, activeNoteId, onActiveNoteChange]);

  const openNoteInPane = useCallback(
    (
      noteId: string,
      opts?: {
        paneId?: 'left' | 'right';
        split?: boolean;
        line?: number;
        snippet?: string;
      }
    ) => {
      if (!vaultIndex.byId.has(noteId)) return;
      const targetPaneId: 'left' | 'right' = opts?.split
        ? 'right'
        : opts?.paneId || focusedPaneId;

      if (targetPaneId === 'right') {
        setRightPane((prev) => {
          if (!prev) {
            return {
              id: 'right',
              tabIds: [noteId],
              activeNoteId: noteId,
              viewMode: 'live',
            };
          }
          const nextTabs = prev.tabIds.includes(noteId)
            ? prev.tabIds
            : [...prev.tabIds, noteId];
          return {
            ...prev,
            tabIds: nextTabs,
            activeNoteId: noteId,
          };
        });
        setFocusedPaneId('right');
      } else {
        setLeftPane((prev) => ({
          ...prev,
          tabIds: prev.tabIds.includes(noteId)
            ? prev.tabIds
            : [...prev.tabIds, noteId],
          activeNoteId: noteId,
        }));
        setFocusedPaneId('left');
      }

      onActiveNoteChange(noteId);

      if (opts?.line || opts?.snippet) {
        window.setTimeout(() => {
          setScrollSignal({
            paneId: targetPaneId,
            noteId,
            line: opts.line,
            snippet: opts.snippet,
            nonce: Date.now(),
          });
        }, 60);
      }
    },
    [focusedPaneId, onActiveNoteChange, vaultIndex.byId]
  );

  // Respond to external diveSignal (from Wandering double-click, Grid, Canvas, or Global Agent provenance)
  const lastHandledDiveNonce = useRef<number>(0);
  useEffect(() => {
    if (!diveSignal || diveSignal.nonce === lastHandledDiveNonce.current) return;
    lastHandledDiveNonce.current = diveSignal.nonce;
    openNoteInPane(diveSignal.noteId, {
      paneId: diveSignal.paneId || 'left',
      split: diveSignal.split,
      line: diveSignal.line,
      snippet: diveSignal.snippet,
    });
  }, [diveSignal, openNoteInPane]);

  // Keyboard shortcuts: Cmd+O Quick Switcher, Cmd+\ Split Pane
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'o') {
        e.preventDefault();
        setQuickOpen(true);
        setQuickQuery('');
        setQuickIndex(0);
        window.setTimeout(() => quickInputRef.current?.focus(), 40);
      } else if ((e.metaKey || e.ctrlKey) && e.key === '\\') {
        e.preventDefault();
        if (rightPane) {
          setRightPane(null);
          setFocusedPaneId('left');
        } else if (focusedNoteId) {
          openNoteInPane(focusedNoteId, { split: true });
        }
      } else if (e.key === 'Escape' && quickOpen) {
        setQuickOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [quickOpen, rightPane, focusedNoteId, openNoteInPane]);

  // Split divider drag handlers
  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      if (!draggingSplitRef.current || !splitContainerRef.current) return;
      const rect = splitContainerRef.current.getBoundingClientRect();
      const raw = (e.clientX - rect.left) / rect.width;
      setSplitRatio(Math.max(0.28, Math.min(0.72, raw)));
    };
    const onUp = () => {
      draggingSplitRef.current = false;
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  }, []);

  const handleOpenWikilink = useCallback(
    (
      fromPaneId: 'left' | 'right',
      targetTitle: string,
      heading?: string,
      opts?: { split?: boolean }
    ) => {
      let target = vaultIndex.byTitleLower.get(
        targetTitle.trim().toLowerCase()
      );
      if (!target) {
        target = onCreateNote({
          title: targetTitle.trim(),
          folder:
            vaultIndex.byId.get(focusedNoteId)?.folder || '未归档笔记',
          silent: true,
        });
      }

      let targetLine: number | undefined;
      if (heading) {
        const headings = extractHeadings(target.content);
        const hMatch = headings.find((h) =>
          h.text.toLowerCase().includes(heading.toLowerCase())
        );
        if (hMatch) targetLine = hMatch.lineNumber;
      }

      openNoteInPane(target.id, {
        paneId: opts?.split ? 'right' : fromPaneId,
        split: opts?.split,
        line: targetLine,
        snippet: heading,
      });
    },
    [
      vaultIndex.byTitleLower,
      vaultIndex.byId,
      focusedNoteId,
      onCreateNote,
      openNoteInPane,
    ]
  );

  const handleNewNoteInPane = useCallback(
    (paneId: 'left' | 'right') => {
      const currentFolder =
        vaultIndex.byId.get(focusedNoteId)?.folder || '每日手记';
      const created = onCreateNote({
        title: `未命名笔记 ${notes.length + 1}`,
        folder: currentFolder,
      });
      openNoteInPane(created.id, { paneId });
    },
    [vaultIndex.byId, focusedNoteId, onCreateNote, notes.length, openNoteInPane]
  );

  const handleOpenDailyNote = useCallback(() => {
    const todayTitle = '2026-11-30 今日学习手记';
    let daily = vaultIndex.byTitleLower.get(todayTitle.toLowerCase());
    if (!daily) {
      daily = onCreateNote({
        title: todayTitle,
        folder: '每日手记',
        content: `# ${todayTitle}\n\n## 今日焦点\n- [ ] \n\n#Daily`,
      });
    }
    openNoteInPane(daily.id);
  }, [vaultIndex.byTitleLower, onCreateNote, openNoteInPane]);

  const handleSwitchTab = useCallback(
    (paneId: 'left' | 'right', noteId: string) => {
      if (paneId === 'right') {
        setRightPane((prev) =>
          prev ? { ...prev, activeNoteId: noteId } : prev
        );
        setFocusedPaneId('right');
      } else {
        setLeftPane((prev) => ({ ...prev, activeNoteId: noteId }));
        setFocusedPaneId('left');
      }
      onActiveNoteChange(noteId);
    },
    [onActiveNoteChange]
  );

  const handleCloseTab = useCallback(
    (paneId: 'left' | 'right', noteId: string) => {
      if (paneId === 'right') {
        setRightPane((prev) => {
          if (!prev) return null;
          const nextTabs = prev.tabIds.filter((id) => id !== noteId);
          if (nextTabs.length === 0) {
            setFocusedPaneId('left');
            return null;
          }
          const nextActive =
            prev.activeNoteId === noteId ? nextTabs[0] : prev.activeNoteId;
          return { ...prev, tabIds: nextTabs, activeNoteId: nextActive };
        });
      } else {
        setLeftPane((prev) => {
          if (prev.tabIds.length <= 1) return prev;
          const nextTabs = prev.tabIds.filter((id) => id !== noteId);
          const nextActive =
            prev.activeNoteId === noteId ? nextTabs[0] : prev.activeNoteId;
          return { ...prev, tabIds: nextTabs, activeNoteId: nextActive };
        });
      }
    },
    []
  );

  const handleChangeViewMode = useCallback(
    (paneId: 'left' | 'right', mode: NoteEditorViewMode) => {
      if (paneId === 'right') {
        setRightPane((prev) => (prev ? { ...prev, viewMode: mode } : prev));
      } else {
        setLeftPane((prev) => ({ ...prev, viewMode: mode }));
      }
    },
    []
  );

  const filteredNotes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return notes.filter((n) => {
      if (selectedTag) {
        const tags = vaultIndex.tagsByNoteId.get(n.id) || [];
        if (!tags.includes(selectedTag)) return false;
      }
      if (!q) return true;
      return (
        n.title.toLowerCase().includes(q) ||
        n.folder.toLowerCase().includes(q) ||
        n.content.toLowerCase().includes(q)
      );
    });
  }, [notes, searchQuery, selectedTag, vaultIndex.tagsByNoteId]);

  const notesByFolder = useMemo(() => {
    const groups = new Map<string, NoteDocument[]>();
    for (const n of filteredNotes) {
      const folder = n.folder || '未归档笔记';
      if (!groups.has(folder)) groups.set(folder, []);
      groups.get(folder)!.push(n);
    }
    return Array.from(groups.entries());
  }, [filteredNotes]);

  const quickFiltered = useMemo(() => {
    const q = quickQuery.trim().toLowerCase();
    if (!q) return notes;
    return notes.filter(
      (n) =>
        n.title.toLowerCase().includes(q) ||
        n.folder.toLowerCase().includes(q) ||
        (vaultIndex.tagsByNoteId.get(n.id) || []).some((t) =>
          t.toLowerCase().includes(q)
        )
    );
  }, [notes, quickQuery, vaultIndex.tagsByNoteId]);

  const focusedNote = focusedNoteId
    ? vaultIndex.byId.get(focusedNoteId) || null
    : null;

  return (
    <div
      className={`h-full w-full flex bg-[#FAF9F6] dark:bg-[#070709] text-stone-900 dark:text-[#F3F2EE] overflow-hidden transition-[padding,background-color] duration-200 ${
        rightDrawerOpen ? 'md:pr-[440px]' : ''
      }`}
    >
      {/* Left Collapsible Vault Explorer */}
      {explorerOpen ? (
        <aside
          aria-label="笔记库目录导航"
          className="w-[244px] shrink-0 border-r border-stone-900/8 dark:border-white/[0.08] bg-[#F4F2EC]/80 dark:bg-[#0B0B0E] flex flex-col min-h-0 select-none transition-colors"
        >
          {/* Explorer Top Actions */}
          <div className="h-11 px-3 border-b border-stone-900/8 dark:border-white/[0.08] flex items-center justify-between gap-1.5 shrink-0">
            <div className="flex items-center gap-1">
              {onReturnFromDive && diveSignal?.returnLabel && (
                <button
                  type="button"
                  onClick={onReturnFromDive}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white dark:bg-[#17171D] border border-stone-900/10 dark:border-white/[0.1] text-[11px] font-medium text-stone-700 dark:text-zinc-200 hover:text-stone-950 dark:hover:text-white transition-colors whitespace-nowrap"
                  title={`返回 ${diveSignal.returnLabel}`}
                >
                  <ArrowLeft className="w-3 h-3" />
                  <span>返回</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => handleNewNoteInPane(focusedPaneId)}
                className="p-1.5 rounded-lg text-stone-600 dark:text-zinc-400 hover:text-stone-950 dark:hover:text-white hover:bg-stone-900/6 dark:hover:bg-white/[0.06]"
                title="新建笔记"
              >
                <Plus className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleOpenDailyNote}
                className="p-1.5 rounded-lg text-stone-600 dark:text-zinc-400 hover:text-stone-950 dark:hover:text-white hover:bg-stone-900/6 dark:hover:bg-white/[0.06]"
                title="打开今日学习手记"
              >
                <CalendarDays className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setQuickOpen(true);
                  setQuickQuery('');
                  window.setTimeout(() => quickInputRef.current?.focus(), 40);
                }}
                className="p-1.5 rounded-lg text-stone-600 dark:text-zinc-400 hover:text-stone-950 dark:hover:text-white hover:bg-stone-900/6 dark:hover:bg-white/[0.06]"
                title="快速切换笔记 (⌘O)"
              >
                <Command className="w-3.5 h-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => setExplorerOpen(false)}
              className="p-1.5 rounded-lg text-stone-500 dark:text-zinc-400 hover:text-stone-900 dark:hover:text-white hover:bg-stone-900/6 dark:hover:bg-white/[0.06]"
              title="收起左侧目录"
            >
              <PanelLeft className="w-4 h-4" />
            </button>
          </div>

          {/* Search Input */}
          <div className="p-2.5 border-b border-stone-900/6 dark:border-white/[0.06] shrink-0">
            <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white/85 dark:bg-[#141419] border border-stone-900/10 dark:border-white/[0.08]">
              <Search className="w-3.5 h-3.5 text-stone-400 dark:text-zinc-500 shrink-0" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="检索标题、标签或正文…"
                className="w-full bg-transparent text-xs text-stone-800 dark:text-[#F3F2EE] placeholder:text-stone-400 dark:placeholder:text-zinc-500 focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="text-stone-400 dark:text-zinc-500 hover:text-stone-700 dark:hover:text-zinc-200"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>

            {selectedTag && (
              <div className="mt-2 flex items-center justify-between px-2 py-1 rounded-lg bg-sky-700/10 dark:bg-sky-500/15 text-[11px] text-sky-900 dark:text-sky-300">
                <span className="truncate font-medium">#{selectedTag}</span>
                <button
                  type="button"
                  onClick={() => setSelectedTag(null)}
                  className="hover:underline shrink-0"
                >
                  清除
                </button>
              </div>
            )}
          </div>

          {/* Folder Tree + Tag Index */}
          <div className="flex-1 min-h-0 overflow-y-auto px-2 py-2.5 space-y-4">
            <div className="space-y-1">
              {notesByFolder.map(([folder, folderNotes]) => {
                const isCollapsed = collapsedFolders.has(folder);
                return (
                  <div key={folder}>
                    <button
                      type="button"
                      onClick={() =>
                        setCollapsedFolders((prev) => {
                          const next = new Set(prev);
                          if (next.has(folder)) next.delete(folder);
                          else next.add(folder);
                          return next;
                        })
                      }
                      className="w-full flex items-center justify-between gap-1.5 px-2 py-1.5 rounded-lg text-[11.5px] font-semibold text-stone-600 dark:text-zinc-400 hover:text-stone-900 dark:hover:text-zinc-100 hover:bg-stone-900/5 dark:hover:bg-white/[0.04] transition-colors"
                    >
                      <span className="flex items-center gap-1.5 min-w-0">
                        {isCollapsed ? (
                          <ChevronRight className="w-3.5 h-3.5 shrink-0" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5 shrink-0" />
                        )}
                        <Folder className="w-3.5 h-3.5 text-amber-700/80 dark:text-[#E28564] shrink-0" />
                        <span className="truncate">{folder}</span>
                      </span>
                      <span className="font-mono-tabular text-[10.5px] text-stone-400 dark:text-zinc-500 shrink-0">
                        {folderNotes.length}
                      </span>
                    </button>

                    {!isCollapsed && (
                      <div className="mt-0.5 space-y-0.5 pl-4">
                        {folderNotes.map((n) => {
                          const active = n.id === focusedNoteId;
                          const backlinksLen =
                            (vaultIndex.backlinksByNoteId.get(n.id) || [])
                              .length;
                          return (
                            <button
                              key={n.id}
                              type="button"
                              onClick={(e) =>
                                openNoteInPane(n.id, {
                                  split: e.metaKey || e.ctrlKey,
                                })
                              }
                              className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs flex items-center justify-between gap-2 transition-colors ${
                                active
                                  ? 'bg-stone-900 dark:bg-[#181820] text-white dark:text-[#F3F2EE] font-medium shadow-sm dark:shadow-none dark:border dark:border-white/[0.12]'
                                  : 'text-stone-700 dark:text-zinc-300 hover:text-stone-950 dark:hover:text-white hover:bg-stone-900/5 dark:hover:bg-white/[0.04]'
                              }`}
                              title="点击打开 · ⌘/Ctrl+点击在右侧分栏对照"
                            >
                              <span className="flex items-center gap-1.5 min-w-0">
                                <FileText
                                  className={`w-3.5 h-3.5 shrink-0 ${
                                    active ? 'text-amber-300 dark:text-[#E28564]' : 'text-stone-400 dark:text-zinc-500'
                                  }`}
                                />
                                <span className="truncate">{n.title}</span>
                              </span>
                              <span className="flex items-center gap-1 shrink-0">
                                {n.syncToCanvas && (
                                  <Waypoints
                                    className={`w-3 h-3 ${
                                      active
                                        ? 'text-amber-300 dark:text-[#E28564]'
                                        : 'text-amber-700/75 dark:text-[#E28564]/80'
                                    }`}
                                  />
                                )}
                                {backlinksLen > 0 && (
                                  <span
                                    className={`font-mono-tabular text-[10px] ${
                                      active
                                        ? 'text-stone-300 dark:text-zinc-300'
                                        : 'text-stone-400 dark:text-zinc-500'
                                    }`}
                                  >
                                    {backlinksLen}
                                  </span>
                                )}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}

              {notesByFolder.length === 0 && (
                <div className="px-2 py-4 text-center text-xs text-stone-400 dark:text-zinc-500">
                  没有匹配的笔记
                </div>
              )}
            </div>

            {/* Clean Unboxed Tag Index */}
            <div className="pt-3 border-t border-stone-900/8 dark:border-white/[0.08] px-2">
              <div className="flex items-center justify-between text-[11px] font-medium text-stone-500 dark:text-zinc-400 mb-2">
                <span>标签索引</span>
                <span className="font-mono-tabular">
                  {vaultIndex.allTags.length}
                </span>
              </div>
              <div className="space-y-0.5">
                {vaultIndex.allTags.map((item) => {
                  const isSel = selectedTag === item.tag;
                  return (
                    <button
                      key={item.tag}
                      type="button"
                      onClick={() =>
                        setSelectedTag(isSel ? null : item.tag)
                      }
                      className={`w-full flex items-center justify-between px-2 py-1 rounded-lg text-xs transition-colors ${
                        isSel
                          ? 'bg-sky-700/12 dark:bg-sky-500/15 text-sky-900 dark:text-sky-300 font-medium'
                          : 'text-stone-600 dark:text-zinc-400 hover:text-stone-950 dark:hover:text-white hover:bg-stone-900/5 dark:hover:bg-white/[0.04]'
                      }`}
                    >
                      <span className="inline-flex items-center gap-1 truncate">
                        <Hash className="w-3 h-3 text-sky-700 dark:text-sky-400 shrink-0" />
                        <span className="truncate">{item.tag}</span>
                      </span>
                      <span className="font-mono-tabular text-[10.5px] text-stone-400 dark:text-zinc-500">
                        {item.count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="px-3 py-2 border-t border-stone-900/8 dark:border-white/[0.08] text-[10.5px] text-stone-400 dark:text-zinc-500 flex items-center justify-between shrink-0">
            <span>⌘O 快切 · ⌘E 模式</span>
            <button
              type="button"
              onClick={() => {
                const name = `新主题 ${notes.length + 1}`;
                const created = onCreateNote({
                  title: `${name} 概览`,
                  folder: name,
                });
                openNoteInPane(created.id);
              }}
              className="inline-flex items-center gap-1 text-stone-600 dark:text-zinc-400 hover:text-stone-950 dark:hover:text-white"
              title="新建文件夹并创建笔记"
            >
              <FolderPlus className="w-3 h-3" />
              <span>新目录</span>
            </button>
          </div>
        </aside>
      ) : (
        <div className="w-11 shrink-0 border-r border-stone-900/8 dark:border-white/[0.08] bg-[#F4F2EC]/80 dark:bg-[#0B0B0E] flex flex-col items-center py-2.5 gap-2">
          <button
            type="button"
            onClick={() => setExplorerOpen(true)}
            className="p-2 rounded-lg text-stone-600 dark:text-zinc-400 hover:text-stone-950 dark:hover:text-white hover:bg-stone-900/6 dark:hover:bg-white/[0.06]"
            title="展开笔记库目录"
          >
            <PanelLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => handleNewNoteInPane(focusedPaneId)}
            className="p-2 rounded-lg text-stone-600 dark:text-zinc-400 hover:text-stone-950 dark:hover:text-white hover:bg-stone-900/6 dark:hover:bg-white/[0.06]"
            title="新建笔记"
          >
            <Plus className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Center Dual-Pane Split Workspace */}
      <div
        ref={splitContainerRef}
        className={`flex-1 min-w-0 min-h-0 flex relative ${
          !rightDrawerOpen && !inspectorOpen ? 'pr-12' : ''
        }`}
      >
        <div
          style={rightPane ? { width: `${splitRatio * 100}%` } : undefined}
          className={`${rightPane ? 'shrink-0' : 'flex-1'} min-w-0 min-h-0 flex`}
        >
          <ObsidianEditorPane
            pane={leftPane}
            isFocused={focusedPaneId === 'left'}
            isSplitOpen={Boolean(rightPane)}
            inspectorOpen={inspectorOpen}
            vaultNotes={notes}
            vaultIndex={vaultIndex}
            scrollSignal={scrollSignal}
            onFocusPane={setFocusedPaneId}
            onSwitchTab={handleSwitchTab}
            onCloseTab={handleCloseTab}
            onNewNoteInPane={handleNewNoteInPane}
            onChangeViewMode={handleChangeViewMode}
            onSplitRight={() => {
              const idToSplit =
                leftPane.activeNoteId || notes[0]?.id || 'note-eigenvectors';
              openNoteInPane(idToSplit, { split: true });
            }}
            onCloseSplitPane={() => setRightPane(null)}
            onToggleInspector={() => setInspectorOpen((v) => !v)}
            onUpdateContent={onUpdateContent}
            onRenameNote={onRenameNote}
            onToggleCanvasSync={onToggleCanvasSync}
            onCreateAndLinkNote={(title) =>
              onCreateNote({
                title,
                folder: focusedNote?.folder || '未归档笔记',
                silent: true,
              })
            }
            onOpenWikilink={handleOpenWikilink}
            onClickTag={(tag) => {
              setExplorerOpen(true);
              setSelectedTag(tag);
            }}
          />
        </div>

        {rightPane && (
          <>
            {/* Drag-Resizable Split Divider */}
            <div
              role="separator"
              aria-orientation="vertical"
              onMouseDown={() => {
                draggingSplitRef.current = true;
              }}
              className="w-1.5 shrink-0 bg-stone-900/6 dark:bg-white/[0.06] hover:bg-amber-700/35 dark:hover:bg-[#E28564]/45 cursor-col-resize transition-colors"
              title="左右拖动调整分栏比例"
            />
            <div className="flex-1 min-w-0 min-h-0 flex">
              <ObsidianEditorPane
                pane={rightPane}
                isFocused={focusedPaneId === 'right'}
                isSplitOpen={true}
                inspectorOpen={inspectorOpen}
                vaultNotes={notes}
                vaultIndex={vaultIndex}
                scrollSignal={scrollSignal}
                onFocusPane={setFocusedPaneId}
                onSwitchTab={handleSwitchTab}
                onCloseTab={handleCloseTab}
                onNewNoteInPane={handleNewNoteInPane}
                onChangeViewMode={handleChangeViewMode}
                onSplitRight={() => {}}
                onCloseSplitPane={() => {
                  setRightPane(null);
                  setFocusedPaneId('left');
                }}
                onToggleInspector={() => setInspectorOpen((v) => !v)}
                onUpdateContent={onUpdateContent}
                onRenameNote={onRenameNote}
                onToggleCanvasSync={onToggleCanvasSync}
                onCreateAndLinkNote={(title) =>
                  onCreateNote({
                    title,
                    folder: focusedNote?.folder || '未归档笔记',
                    silent: true,
                  })
                }
                onOpenWikilink={handleOpenWikilink}
                onClickTag={(tag) => {
                  setExplorerOpen(true);
                  setSelectedTag(tag);
                }}
              />
            </div>
          </>
        )}
      </div>

      {/* Right Collapsible Local Graph + Backlinks + Outline Inspector */}
      {inspectorOpen && (
        <div className={!rightDrawerOpen ? 'pr-12 flex min-h-0' : 'flex min-h-0'}>
          <NotesInspectorPanel
            activeNote={focusedNote}
            vaultIndex={vaultIndex}
            onSelectNote={(noteId, opts) =>
              openNoteInPane(noteId, {
                split: opts?.split,
                line: opts?.line,
              })
            }
            onConvertUnlinkedMention={onConvertUnlinkedMention}
            onJumpToHeading={(_pos, lineNumber) => {
              if (!focusedNote) return;
              setScrollSignal({
                paneId: focusedPaneId,
                noteId: focusedNote.id,
                line: lineNumber,
                nonce: Date.now(),
              });
            }}
            onOpenInCanvas={onOpenInCanvas}
          />
        </div>
      )}

      {/* ⌘O Quick Switcher Modal */}
      <AnimatePresence>
        {quickOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.14 }}
            onClick={() => setQuickOpen(false)}
            className="fixed inset-0 z-50 bg-stone-950/25 dark:bg-black/65 backdrop-blur-sm flex items-start justify-center pt-20 px-4"
          >
            <motion.div
              initial={{ opacity: 0, y: -8, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.98 }}
              transition={{ duration: 0.15 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg rounded-2xl bg-[#FCFAF7]/96 dark:bg-[#111115]/96 backdrop-blur-2xl border border-stone-900/12 dark:border-white/[0.14] shadow-2xl overflow-hidden"
            >
              <div className="px-4 py-3 border-b border-stone-900/8 dark:border-white/[0.08] flex items-center gap-2.5">
                <Search className="w-4 h-4 text-stone-400 dark:text-zinc-500 shrink-0" />
                <input
                  ref={quickInputRef}
                  type="text"
                  value={quickQuery}
                  onChange={(e) => {
                    setQuickQuery(e.target.value);
                    setQuickIndex(0);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'ArrowDown') {
                      e.preventDefault();
                      setQuickIndex((i) =>
                        Math.min(Math.max(0, quickFiltered.length - 1), i + 1)
                      );
                    } else if (e.key === 'ArrowUp') {
                      e.preventDefault();
                      setQuickIndex((i) => Math.max(0, i - 1));
                    } else if (e.key === 'Enter') {
                      e.preventDefault();
                      const chosen = quickFiltered[quickIndex];
                      if (chosen) {
                        openNoteInPane(chosen.id, {
                          split: e.metaKey || e.ctrlKey,
                        });
                        setQuickOpen(false);
                      } else if (quickQuery.trim()) {
                        const created = onCreateNote({
                          title: quickQuery.trim(),
                          folder: focusedNote?.folder || '每日手记',
                        });
                        openNoteInPane(created.id);
                        setQuickOpen(false);
                      }
                    }
                  }}
                  placeholder="快速跳转笔记或键入新标题回车新建…（⌘+Enter 右侧分栏打开）"
                  className="flex-1 bg-transparent text-sm text-stone-900 dark:text-[#F3F2EE] placeholder:text-stone-400 dark:placeholder:text-zinc-500 focus:outline-none"
                />
                <span className="font-mono-tabular text-[11px] text-stone-400 dark:text-zinc-500">
                  ESC
                </span>
              </div>

              <div className="max-h-72 overflow-y-auto p-1.5">
                {quickFiltered.map((n, idx) => (
                  <button
                    key={n.id}
                    type="button"
                    onClick={(e) => {
                      openNoteInPane(n.id, {
                        split: e.metaKey || e.ctrlKey,
                      });
                      setQuickOpen(false);
                    }}
                    className={`w-full text-left px-3 py-2 rounded-xl flex items-center justify-between gap-3 text-xs transition-colors ${
                      idx === quickIndex
                        ? 'bg-stone-900 dark:bg-[#F3F2EE] text-white dark:text-[#0B0B0E]'
                        : 'text-stone-800 dark:text-zinc-200 hover:bg-stone-900/6 dark:hover:bg-white/[0.06]'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="font-medium truncate">{n.title}</div>
                      <div
                        className={`text-[11px] truncate ${
                          idx === quickIndex
                            ? 'text-stone-300 dark:text-zinc-600'
                            : 'text-stone-500 dark:text-zinc-400'
                        }`}
                      >
                        {n.folder}
                      </div>
                    </div>
                    <span
                      className={`font-mono-tabular text-[10.5px] shrink-0 ${
                        idx === quickIndex
                          ? 'text-stone-300 dark:text-zinc-600'
                          : 'text-stone-400 dark:text-zinc-500'
                      }`}
                    >
                      {n.updatedAt}
                    </span>
                  </button>
                ))}

                {quickFiltered.length === 0 && quickQuery.trim() && (
                  <button
                    type="button"
                    onClick={() => {
                      const created = onCreateNote({
                        title: quickQuery.trim(),
                        folder: focusedNote?.folder || '每日手记',
                      });
                      openNoteInPane(created.id);
                      setQuickOpen(false);
                    }}
                    className="w-full text-left px-3 py-2.5 rounded-xl bg-amber-700/10 dark:bg-[#E28564]/15 hover:bg-amber-700/15 dark:hover:bg-[#E28564]/25 text-amber-950 dark:text-[#F2A98E] text-xs font-medium flex items-center gap-2"
                  >
                    <Plus className="w-4 h-4" />
                    <span>新建笔记「{quickQuery.trim()}」</span>
                  </button>
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
