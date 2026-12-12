import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { EditorView } from '@codemirror/view';
import {
  ArrowUpRight,
  BookOpen,
  Code2,
  Columns2,
  Eye,
  FilePlus2,
  PanelRight,
  Plus,
  Waypoints,
  X,
} from 'lucide-react';
import {
  countNoteWords,
  type NoteDocument,
  type VaultIndex,
} from '../../data/notesVault';
import {
  createObsidianEditorState,
  flashHighlightEffect,
  type NoteEditorViewMode,
  type ObsidianEditorCallbacks,
} from './obsidianLivePreview';
import { MarkdownReadingView } from './MarkdownReadingView';

export interface NotePaneState {
  id: 'left' | 'right';
  tabIds: string[];
  activeNoteId: string | null;
  viewMode: NoteEditorViewMode;
}

export interface NoteScrollJumpSignal {
  paneId?: 'left' | 'right';
  noteId: string;
  line?: number;
  snippet?: string;
  nonce: number;
}

interface ObsidianEditorPaneProps {
  pane: NotePaneState;
  isFocused: boolean;
  isSplitOpen: boolean;
  inspectorOpen: boolean;
  vaultNotes: NoteDocument[];
  vaultIndex: VaultIndex;
  scrollSignal: NoteScrollJumpSignal | null;
  onFocusPane: (paneId: 'left' | 'right') => void;
  onSwitchTab: (paneId: 'left' | 'right', noteId: string) => void;
  onCloseTab: (paneId: 'left' | 'right', noteId: string) => void;
  onNewNoteInPane: (paneId: 'left' | 'right') => void;
  onChangeViewMode: (
    paneId: 'left' | 'right',
    mode: NoteEditorViewMode
  ) => void;
  onSplitRight: () => void;
  onCloseSplitPane: () => void;
  onToggleInspector: () => void;
  onUpdateContent: (noteId: string, content: string) => void;
  onRenameNote: (noteId: string, newTitle: string) => void;
  onToggleCanvasSync: (noteId: string) => void;
  onCreateAndLinkNote: (title: string) => void;
  onOpenWikilink: (
    fromPaneId: 'left' | 'right',
    targetTitle: string,
    heading?: string,
    opts?: { split?: boolean }
  ) => void;
  onClickTag: (tag: string) => void;
}

interface HoveredPreviewState {
  targetTitle: string;
  heading?: string;
  rect: DOMRect;
}

export const ObsidianEditorPane: React.FC<ObsidianEditorPaneProps> = ({
  pane,
  isFocused,
  isSplitOpen,
  inspectorOpen,
  vaultNotes,
  vaultIndex,
  scrollSignal,
  onFocusPane,
  onSwitchTab,
  onCloseTab,
  onNewNoteInPane,
  onChangeViewMode,
  onSplitRight,
  onCloseSplitPane,
  onToggleInspector,
  onUpdateContent,
  onRenameNote,
  onToggleCanvasSync,
  onCreateAndLinkNote,
  onOpenWikilink,
  onClickTag,
}) => {
  const activeNote = pane.activeNoteId
    ? vaultIndex.byId.get(pane.activeNoteId) || null
    : null;

  const editorHostRef = useRef<HTMLDivElement | null>(null);
  const editorViewRef = useRef<EditorView | null>(null);
  const closeHoverTimerRef = useRef<number | null>(null);

  const [draftTitle, setDraftTitle] = useState(activeNote?.title || '');
  const [hoveredPreview, setHoveredPreview] =
    useState<HoveredPreviewState | null>(null);
  const [readingHighlightSnippet, setReadingHighlightSnippet] = useState<
    string | undefined
  >(undefined);

  useEffect(() => {
    setDraftTitle(activeNote?.title || '');
  }, [activeNote?.id, activeNote?.title]);

  // Keep latest callbacks in refs so CodeMirror doesn't remount on every keystroke
  const latestRef = useRef({
    vaultNotes,
    allTags: vaultIndex.allTags.map((t) => t.tag),
    paneId: pane.id,
    viewMode: pane.viewMode,
    onUpdateContent,
    onCreateAndLinkNote,
    onOpenWikilink,
    onChangeViewMode,
  });
  latestRef.current = {
    vaultNotes,
    allTags: vaultIndex.allTags.map((t) => t.tag),
    paneId: pane.id,
    viewMode: pane.viewMode,
    onUpdateContent,
    onCreateAndLinkNote,
    onOpenWikilink,
    onChangeViewMode,
  };

  const cancelCloseHover = () => {
    if (closeHoverTimerRef.current) {
      window.clearTimeout(closeHoverTimerRef.current);
      closeHoverTimerRef.current = null;
    }
  };

  const scheduleCloseHover = () => {
    cancelCloseHover();
    closeHoverTimerRef.current = window.setTimeout(() => {
      setHoveredPreview(null);
    }, 150);
  };

  useEffect(() => {
    return () => cancelCloseHover();
  }, []);

  const resolvedTitlesLower = useMemo(
    () => new Set(vaultNotes.map((n) => n.title.trim().toLowerCase())),
    [vaultNotes]
  );

  // Mount / remount CodeMirror instance when activeNote.id or viewMode switches
  useEffect(() => {
    const host = editorHostRef.current;
    if (!host || !activeNote || pane.viewMode === 'reading') {
      if (editorViewRef.current) {
        editorViewRef.current.destroy();
        editorViewRef.current = null;
      }
      return;
    }

    const callbacks: ObsidianEditorCallbacks = {
      getVaultNotes: () => latestRef.current.vaultNotes,
      getAllTags: () => latestRef.current.allTags,
      onCreateAndLinkNote: (title) =>
        latestRef.current.onCreateAndLinkNote(title),
      onOpenWikilink: (targetTitle, heading, opts) =>
        latestRef.current.onOpenWikilink(
          latestRef.current.paneId,
          targetTitle,
          heading,
          opts
        ),
      onHoverWikilink: (targetTitle, heading, rect) => {
        cancelCloseHover();
        setHoveredPreview({ targetTitle, heading, rect });
      },
      onLeaveWikilink: scheduleCloseHover,
      onToggleModeShortcut: () => {
        const cur = latestRef.current.viewMode;
        const next: NoteEditorViewMode =
          cur === 'live' ? 'source' : cur === 'source' ? 'reading' : 'live';
        latestRef.current.onChangeViewMode(latestRef.current.paneId, next);
      },
    };

    const noteId = activeNote.id;
    const state = createObsidianEditorState(
      activeNote.content,
      pane.viewMode,
      callbacks,
      (nextDoc) => {
        latestRef.current.onUpdateContent(noteId, nextDoc);
      }
    );

    const view = new EditorView({
      state,
      parent: host,
    });
    editorViewRef.current = view;

    return () => {
      view.destroy();
      editorViewRef.current = null;
    };
    // Intentionally re-create only on note switch or mode switch
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeNote?.id, pane.viewMode]);

  // Mirror external content mutations (split-pane live editing or "转为双链") into CodeMirror
  useEffect(() => {
    const view = editorViewRef.current;
    if (!view || !activeNote || pane.viewMode === 'reading') return;
    const current = view.state.doc.toString();
    if (current !== activeNote.content) {
      const sel = view.state.selection.main;
      const nextLen = activeNote.content.length;
      view.dispatch({
        changes: { from: 0, to: current.length, insert: activeNote.content },
        selection: {
          anchor: Math.min(sel.anchor, nextLen),
          head: Math.min(sel.head, nextLen),
        },
      });
    }
  }, [activeNote?.content, activeNote, pane.viewMode]);

  // Handle jump-to-line / heading / snippet flash highlight
  useEffect(() => {
    if (!scrollSignal || !activeNote) return;
    if (scrollSignal.noteId !== activeNote.id) return;
    if (scrollSignal.paneId && scrollSignal.paneId !== pane.id) return;

    if (pane.viewMode === 'reading') {
      setReadingHighlightSnippet(scrollSignal.snippet);
      if (scrollSignal.line) {
        const el = document.querySelector(
          `[data-reading-line="${scrollSignal.line}"]`
        );
        el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      const timer = window.setTimeout(
        () => setReadingHighlightSnippet(undefined),
        4200
      );
      return () => window.clearTimeout(timer);
    }

    const view = editorViewRef.current;
    if (!view) return;
    const doc = view.state.doc;
    let from = 0;
    let to = 0;

    if (scrollSignal.snippet && scrollSignal.snippet.trim().length >= 2) {
      const needle = scrollSignal.snippet.trim().slice(0, 28).toLowerCase();
      const idx = doc.toString().toLowerCase().indexOf(needle);
      if (idx !== -1) {
        from = idx;
        to = Math.min(doc.length, idx + scrollSignal.snippet.trim().length);
      }
    }

    if (to === 0 && scrollSignal.line) {
      const safeLine = Math.max(1, Math.min(doc.lines, scrollSignal.line));
      const lineObj = doc.line(safeLine);
      from = lineObj.from;
      to = lineObj.to;
    }

    view.dispatch({
      selection: { anchor: from },
      effects: [
        EditorView.scrollIntoView(from, { y: 'center' }),
        flashHighlightEffect.of({ from, to }),
      ],
    });

    const timer = window.setTimeout(() => {
      if (editorViewRef.current === view) {
        view.dispatch({ effects: flashHighlightEffect.of(null) });
      }
    }, 3400);
    return () => window.clearTimeout(timer);
  }, [scrollSignal, activeNote, pane.id, pane.viewMode]);

  const wordCount = activeNote ? countNoteWords(activeNote.content) : 0;
  const backlinkCount = activeNote
    ? (vaultIndex.backlinksByNoteId.get(activeNote.id) || []).length
    : 0;
  const noteTags = activeNote
    ? vaultIndex.tagsByNoteId.get(activeNote.id) || []
    : [];

  const previewTargetNote = useMemo(() => {
    if (!hoveredPreview) return null;
    return (
      vaultIndex.byTitleLower.get(
        hoveredPreview.targetTitle.trim().toLowerCase()
      ) || null
    );
  }, [hoveredPreview, vaultIndex.byTitleLower]);

  return (
    <section
      onMouseDown={() => onFocusPane(pane.id)}
      className={`flex-1 min-w-0 min-h-0 flex flex-col bg-[#FAF9F6] dark:bg-[#070709] relative transition-colors ${
        isSplitOpen && isFocused
          ? 'ring-1 ring-inset ring-amber-700/20 dark:ring-[#E28564]/35'
          : ''
      }`}
    >
      {/* Pane Tab Strip + Mode & Split Controls */}
      <div className="h-11 px-3 border-b border-stone-900/8 dark:border-white/[0.08] bg-[#F4F2EC]/85 dark:bg-[#0B0B0E] flex items-center justify-between gap-2 shrink-0 transition-colors">
        <div className="flex items-center gap-1 overflow-x-auto no-scrollbar min-w-0 flex-1">
          {pane.tabIds.map((tabId) => {
            const tabNote = vaultIndex.byId.get(tabId);
            if (!tabNote) return null;
            const active = tabId === pane.activeNoteId;
            return (
              <div
                key={tabId}
                className={`group inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs transition-colors max-w-[175px] shrink-0 cursor-pointer ${
                  active
                    ? 'bg-white dark:bg-[#17171D] text-stone-950 dark:text-[#F3F2EE] font-medium shadow-[0_1px_2px_rgba(28,25,23,0.08)] dark:shadow-none dark:border dark:border-white/[0.1]'
                    : 'text-stone-500 dark:text-zinc-400 hover:text-stone-900 dark:hover:text-zinc-200 hover:bg-stone-900/5 dark:hover:bg-white/[0.05]'
                }`}
                onClick={() => onSwitchTab(pane.id, tabId)}
              >
                <span className="truncate">{tabNote.title}</span>
                {pane.tabIds.length > 1 && (
                  <button
                    type="button"
                    aria-label={`关闭 ${tabNote.title}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      onCloseTab(pane.id, tabId);
                    }}
                    className="opacity-50 group-hover:opacity-100 hover:text-stone-950 dark:hover:text-white p-0.5 rounded"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            );
          })}

          <button
            type="button"
            onClick={() => onNewNoteInPane(pane.id)}
            className="p-1.5 rounded-lg text-stone-500 dark:text-zinc-400 hover:text-stone-900 dark:hover:text-white hover:bg-stone-900/6 dark:hover:bg-white/[0.06] shrink-0"
            title="新建空白笔记"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Pane Controls */}
        <div className="flex items-center gap-1.5 shrink-0">
          {/* Live Preview / Source / Reading Switcher */}
          <div
            className="flex items-center bg-stone-900/[0.055] dark:bg-white/[0.04] dark:border dark:border-white/[0.07] p-0.5 rounded-lg"
            title="切换编辑模式 (⌘E)"
          >
            <button
              type="button"
              onClick={() => onChangeViewMode(pane.id, 'live')}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap ${
                pane.viewMode === 'live'
                  ? 'bg-white dark:bg-[#1A1A21] text-stone-900 dark:text-[#F3F2EE] shadow-sm dark:shadow-none'
                  : 'text-stone-500 dark:text-zinc-400 hover:text-stone-900 dark:hover:text-zinc-200'
              }`}
            >
              <Eye className="w-3 h-3" />
              <span className="hidden xl:inline">实时预览</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeViewMode(pane.id, 'source')}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap ${
                pane.viewMode === 'source'
                  ? 'bg-white dark:bg-[#1A1A21] text-stone-900 dark:text-[#F3F2EE] shadow-sm dark:shadow-none'
                  : 'text-stone-500 dark:text-zinc-400 hover:text-stone-900 dark:hover:text-zinc-200'
              }`}
            >
              <Code2 className="w-3 h-3" />
              <span className="hidden xl:inline">源码</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeViewMode(pane.id, 'reading')}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap ${
                pane.viewMode === 'reading'
                  ? 'bg-white dark:bg-[#1A1A21] text-stone-900 dark:text-[#F3F2EE] shadow-sm dark:shadow-none'
                  : 'text-stone-500 dark:text-zinc-400 hover:text-stone-900 dark:hover:text-zinc-200'
              }`}
            >
              <BookOpen className="w-3 h-3" />
              <span className="hidden xl:inline">阅读</span>
            </button>
          </div>

          {activeNote && (
            <button
              type="button"
              onClick={() => onToggleCanvasSync(activeNote.id)}
              className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                activeNote.syncToCanvas
                  ? 'bg-amber-700/12 dark:bg-[#E28564]/15 text-amber-900 dark:text-[#E89373] hover:bg-amber-700/18 dark:hover:bg-[#E28564]/25'
                  : 'text-stone-500 dark:text-zinc-400 hover:text-stone-900 dark:hover:text-zinc-200 hover:bg-stone-900/6 dark:hover:bg-white/[0.06]'
              }`}
              title={
                activeNote.syncToCanvas
                  ? '该笔记的双链与节点正实时同步至 Canvas（点击取消）'
                  : '将该笔记同步到 Canvas 认知画布'
              }
            >
              <Waypoints className="w-3.5 h-3.5" />
              <span className="hidden lg:inline">
                {activeNote.syncToCanvas ? 'Canvas 已同步' : '同步 Canvas'}
              </span>
            </button>
          )}

          {!isSplitOpen ? (
            <button
              type="button"
              onClick={onSplitRight}
              className="p-1.5 rounded-lg text-stone-500 dark:text-zinc-400 hover:text-stone-900 dark:hover:text-white hover:bg-stone-900/6 dark:hover:bg-white/[0.06]"
              title="左右分栏对照 (Split Pane)"
            >
              <Columns2 className="w-3.5 h-3.5" />
            </button>
          ) : pane.id === 'right' ? (
            <button
              type="button"
              onClick={onCloseSplitPane}
              className="p-1.5 rounded-lg text-stone-500 dark:text-zinc-400 hover:text-stone-900 dark:hover:text-white hover:bg-stone-900/6 dark:hover:bg-white/[0.06]"
              title="关闭右侧分栏"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          ) : null}

          {(!isSplitOpen || pane.id === 'right') && (
            <button
              type="button"
              onClick={onToggleInspector}
              className={`p-1.5 rounded-lg transition-colors ${
                inspectorOpen
                  ? 'bg-stone-900 dark:bg-[#F3F2EE] text-white dark:text-[#0B0B0E]'
                  : 'text-stone-500 dark:text-zinc-400 hover:text-stone-900 dark:hover:text-white hover:bg-stone-900/6 dark:hover:bg-white/[0.06]'
              }`}
              title="展开或收起局部图谱与反链"
            >
              <PanelRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Main Writing / Reading Canvas */}
      {!activeNote ? (
        <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-stone-500 dark:text-zinc-400">
          <FilePlus2 className="w-8 h-8 text-stone-300 dark:text-zinc-700 mb-3" />
          <p className="text-sm font-medium text-stone-700 dark:text-zinc-300">当前分栏为空</p>
          <p className="text-xs text-stone-400 dark:text-zinc-500 mt-1">
            从左侧目录选择一篇笔记，或按 ⌘O 快速切换
          </p>
          <button
            type="button"
            onClick={() => onNewNoteInPane(pane.id)}
            className="mt-4 px-3.5 py-1.5 rounded-xl bg-stone-900 dark:bg-[#F3F2EE] text-white dark:text-[#0B0B0E] text-xs font-medium hover:bg-stone-800 dark:hover:bg-white transition-colors"
          >
            新建笔记
          </button>
        </div>
      ) : (
        <div className="flex-1 min-h-0 overflow-y-auto px-6 sm:px-10 py-6">
          <div className="max-w-[72ch] mx-auto">
            {/* Inline Editable Note Title + Unboxed Metadata Strip */}
            <div className="pb-4 mb-5 border-b border-stone-900/8 dark:border-white/[0.08]">
              <input
                type="text"
                value={draftTitle}
                onChange={(e) => setDraftTitle(e.target.value)}
                onBlur={() => {
                  if (draftTitle.trim() && draftTitle.trim() !== activeNote.title) {
                    onRenameNote(activeNote.id, draftTitle.trim());
                  } else {
                    setDraftTitle(activeNote.title);
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    (e.currentTarget as HTMLInputElement).blur();
                    editorViewRef.current?.focus();
                  }
                }}
                placeholder="无标题笔记"
                className="w-full bg-transparent font-display text-[26px] sm:text-[30px] font-semibold tracking-tight text-stone-950 dark:text-[#F3F2EE] placeholder:text-stone-300 dark:placeholder:text-zinc-700 focus:outline-none text-balance"
              />

              <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-stone-500 dark:text-zinc-400">
                <span>{activeNote.folder}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-tabular">{activeNote.updatedAt}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-tabular">{wordCount} 字</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-tabular">
                  {backlinkCount} 条反向链接
                </span>
                {noteTags.length > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="flex flex-wrap items-center gap-2">
                      {noteTags.map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => onClickTag(t)}
                          className="text-sky-800 dark:text-sky-400 hover:underline font-medium"
                        >
                          #{t}
                        </button>
                      ))}
                    </span>
                  </>
                )}
              </div>
            </div>

            {pane.viewMode === 'reading' ? (
              <MarkdownReadingView
                content={activeNote.content}
                resolvedTitlesLower={resolvedTitlesLower}
                highlightSnippet={readingHighlightSnippet}
                onToggleCheckbox={(lineIdx, nextChecked) => {
                  const lines = activeNote.content.split('\n');
                  if (!lines[lineIdx]) return;
                  lines[lineIdx] = lines[lineIdx].replace(
                    /^(\s*[-*]\s)\[[ xX]\]/,
                    `$1[${nextChecked ? 'x' : ' '}]`
                  );
                  onUpdateContent(activeNote.id, lines.join('\n'));
                }}
                onOpenWikilink={(targetTitle, heading, opts) =>
                  onOpenWikilink(pane.id, targetTitle, heading, opts)
                }
                onHoverWikilink={(targetTitle, heading, rect) => {
                  cancelCloseHover();
                  setHoveredPreview({ targetTitle, heading, rect });
                }}
                onLeaveWikilink={scheduleCloseHover}
                onClickTag={onClickTag}
              />
            ) : (
              <div ref={editorHostRef} className="min-h-[420px]" />
            )}
          </div>
        </div>
      )}

      {/* Floating Obsidian Page Preview Popover on [[Wikilink]] Hover */}
      {hoveredPreview &&
        typeof document !== 'undefined' &&
        createPortal(
          (() => {
            const { targetTitle, heading, rect } = hoveredPreview;
            const popoverW = Math.min(340, window.innerWidth - 32);
            const left = Math.min(
              Math.max(16, rect.left - 16),
              window.innerWidth - popoverW - 16
            );
            const openAbove = rect.top > 210;
            const excerpt = previewTargetNote
              ? previewTargetNote.content
                  .replace(/^#+\s.+$/gm, '')
                  .trim()
                  .slice(0, 220)
              : null;

            return (
              <div
                role="dialog"
                aria-label="双链笔记快速预览"
                onMouseEnter={cancelCloseHover}
                onMouseLeave={scheduleCloseHover}
                style={{
                  position: 'fixed',
                  left,
                  width: popoverW,
                  ...(openAbove
                    ? { bottom: window.innerHeight - rect.top + 8 }
                    : { top: rect.bottom + 8 }),
                  zIndex: 90,
                }}
                className="rounded-2xl bg-[#FCFAF7]/96 dark:bg-[#131318]/96 backdrop-blur-2xl border border-stone-900/12 dark:border-white/[0.14] shadow-[0_20px_44px_-14px_rgba(28,25,23,0.28)] dark:shadow-[0_24px_60px_-14px_rgba(0,0,0,0.85)] p-3.5 text-stone-900 dark:text-[#F3F2EE]"
              >
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-semibold text-stone-950 dark:text-[#F3F2EE] truncate">
                    {targetTitle}
                    {heading ? ` › ${heading}` : ''}
                  </span>
                  <span className="text-stone-500 dark:text-zinc-400 whitespace-nowrap shrink-0">
                    {previewTargetNote
                      ? previewTargetNote.folder
                      : '尚未创建'}
                  </span>
                </div>

                {excerpt ? (
                  <p className="mt-2 text-[12px] leading-relaxed text-stone-600 dark:text-zinc-300 line-clamp-4">
                    {excerpt}
                  </p>
                ) : (
                  <p className="mt-2 text-[12px] text-stone-500 dark:text-zinc-400">
                    该双链尚未对应已有笔记，点击即可直接新建并开始撰写。
                  </p>
                )}

                <div className="mt-3 pt-2 border-t border-stone-900/8 dark:border-white/[0.08] flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setHoveredPreview(null);
                      onOpenWikilink(pane.id, targetTitle, heading, {
                        split: true,
                      });
                    }}
                    className="text-[11px] font-medium text-stone-600 dark:text-zinc-400 hover:text-stone-950 dark:hover:text-white transition-colors cursor-pointer"
                  >
                    右侧分栏对照
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setHoveredPreview(null);
                      onOpenWikilink(pane.id, targetTitle, heading, {
                        split: false,
                      });
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-stone-900 dark:bg-[#F3F2EE] hover:bg-stone-800 dark:hover:bg-white text-white dark:text-[#0B0B0E] text-[11px] font-medium transition-colors cursor-pointer"
                  >
                    <span>{previewTargetNote ? '打开笔记' : '新建并打开'}</span>
                    <ArrowUpRight className="w-3 h-3 text-amber-300 dark:text-[#B45309]" />
                  </button>
                </div>
              </div>
            );
          })(),
          document.body
        )}
    </section>
  );
};
