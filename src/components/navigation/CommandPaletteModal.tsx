import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  BookText,
  Compass,
  FileText,
  FolderOpen,
  Layers,
  LayoutGrid,
  Search,
  Waypoints,
} from 'lucide-react';
import {
  INITIAL_ARTIFACTS,
  ARTIFACT_TYPE_LABELS,
} from '../../data/artifactWorkspaceData';
import type { NoteDocument } from '../../data/notesVault';
import type { OnboardingItem } from '../../data/onboardingItems';
import type { CanvasNode } from '../../data/canvasGraph';
import type { SpaceFileItem } from '../../data/spaceFiles';
import type { LearnSpaceView } from '../onboarding/ViewSwitchCapsule';

export interface CommandPaletteItem {
  id: string;
  group: 'Workspace' | 'Artifact Workspace' | 'Notes' | 'Wandering' | 'Canvas' | 'Files';
  title: string;
  subtitle: string;
  action: () => void;
}

interface CommandPaletteModalProps {
  open: boolean;
  onClose: () => void;
  notes: NoteDocument[];
  wanderingItems: OnboardingItem[];
  canvasNodes: CanvasNode[];
  spaceFiles: SpaceFileItem[];
  onSwitchView: (view: LearnSpaceView) => void;
  onOpenArtifactWorkspace: (artifactId?: string) => void;
  onOpenNote: (noteId: string) => void;
  onFocusWanderingCard: (itemId: string) => void;
  onFocusCanvasNode: (nodeId: string) => void;
  onFocusGridFile: (fileId: string) => void;
}

export const CommandPaletteModal: React.FC<CommandPaletteModalProps> = ({
  open,
  onClose,
  notes,
  wanderingItems,
  canvasNodes,
  spaceFiles,
  onSwitchView,
  onOpenArtifactWorkspace,
  onOpenNote,
  onFocusWanderingCard,
  onFocusCanvasNode,
  onFocusGridFile,
}) => {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIndex(0);
      window.setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [open]);

  const allEntries = useMemo<CommandPaletteItem[]>(() => {
    const viewCommands: CommandPaletteItem[] = [
      {
        id: 'cmd-open-artifact-ws',
        group: 'Workspace',
        title: 'Open Artifact Workspace · Research Space',
        subtitle: 'Paper.pdf, Notes.md, Diagram.png & Global Agent Intelligence',
        action: () => onOpenArtifactWorkspace('art-paper-pdf'),
      },
      {
        id: 'cmd-view-wandering',
        group: 'Workspace',
        title: 'Switch to Wandering Mode',
        subtitle: 'Spatial exploration desktop',
        action: () => onSwitchView('wandering'),
      },
      {
        id: 'cmd-view-notes',
        group: 'Workspace',
        title: 'Switch to Notes Studio',
        subtitle: 'Obsidian-style bidirectional Markdown notes',
        action: () => onSwitchView('notes'),
      },
      {
        id: 'cmd-view-canvas',
        group: 'Workspace',
        title: 'Switch to Canvas View',
        subtitle: 'Cross-domain knowledge evolution graph',
        action: () => onSwitchView('canvas'),
      },
      {
        id: 'cmd-view-grid',
        group: 'Workspace',
        title: 'Switch to Grid View',
        subtitle: 'Goal, Explore, Reflect & File Library',
        action: () => onSwitchView('grid'),
      },
    ];

    const artifactEntries: CommandPaletteItem[] = INITIAL_ARTIFACTS.map((art) => ({
      id: `cmd-art-${art.id}`,
      group: 'Artifact Workspace',
      title: `${art.name} — ${art.displayTitle}`,
      subtitle: `${ARTIFACT_TYPE_LABELS[art.type]} · ${art.sizeLabel}`,
      action: () => onOpenArtifactWorkspace(art.id),
    }));

    const noteEntries: CommandPaletteItem[] = notes.map((n) => ({
      id: `cmd-note-${n.id}`,
      group: 'Notes',
      title: n.title,
      subtitle: `${n.folder} · ${n.updatedAt}`,
      action: () => onOpenNote(n.id),
    }));

    const wanderingEntries: CommandPaletteItem[] = wanderingItems.map((it) => ({
      id: `cmd-wand-${it.id}`,
      group: 'Wandering',
      title: it.title,
      subtitle: it.subtitle || it.metaLine,
      action: () => onFocusWanderingCard(it.id),
    }));

    const canvasEntries: CommandPaletteItem[] = canvasNodes.map((n) => ({
      id: `cmd-canvas-${n.id}`,
      group: 'Canvas',
      title: n.title,
      subtitle: `${n.domain} · ${n.timeLabel}`,
      action: () => onFocusCanvasNode(n.id),
    }));

    const fileEntries: CommandPaletteItem[] = spaceFiles.slice(0, 12).map((f) => ({
      id: `cmd-file-${f.id}`,
      group: 'Files',
      title: f.name,
      subtitle: `${f.extension.toUpperCase()} · ${f.folderLabel}`,
      action: () => onFocusGridFile(f.id),
    }));

    return [
      ...viewCommands,
      ...artifactEntries,
      ...noteEntries,
      ...wanderingEntries,
      ...canvasEntries,
      ...fileEntries,
    ];
  }, [
    notes,
    wanderingItems,
    canvasNodes,
    spaceFiles,
    onSwitchView,
    onOpenArtifactWorkspace,
    onOpenNote,
    onFocusWanderingCard,
    onFocusCanvasNode,
    onFocusGridFile,
  ]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allEntries.slice(0, 14);
    return allEntries
      .filter(
        (item) =>
          item.title.toLowerCase().includes(q) ||
          item.subtitle.toLowerCase().includes(q) ||
          item.group.toLowerCase().includes(q)
      )
      .slice(0, 18);
  }, [allEntries, query]);

  const renderGroupIcon = (group: CommandPaletteItem['group']) => {
    switch (group) {
      case 'Artifact Workspace':
        return <Layers className="w-3.5 h-3.5 text-stone-700 dark:text-[#D97757] shrink-0" />;
      case 'Notes':
        return <BookText className="w-3.5 h-3.5 text-stone-600 dark:text-zinc-400 shrink-0" />;
      case 'Wandering':
        return <Compass className="w-3.5 h-3.5 text-stone-600 dark:text-zinc-400 shrink-0" />;
      case 'Canvas':
        return <Waypoints className="w-3.5 h-3.5 text-stone-600 dark:text-zinc-400 shrink-0" />;
      case 'Files':
        return <FolderOpen className="w-3.5 h-3.5 text-stone-600 dark:text-zinc-400 shrink-0" />;
      default:
        return <LayoutGrid className="w-3.5 h-3.5 text-stone-600 dark:text-zinc-400 shrink-0" />;
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.14 }}
          onClick={onClose}
          className="fixed inset-0 z-50 bg-stone-950/28 dark:bg-black/65 backdrop-blur-[4px] flex items-start justify-center pt-20 px-4"
        >
          <motion.div
            initial={{ opacity: 0, y: -6, scale: 0.99 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.99 }}
            transition={{ duration: 0.14 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl rounded-2xl bg-white dark:bg-[#111115] border border-stone-900/15 dark:border-white/[0.12] shadow-2xl overflow-hidden"
          >
            <div className="px-4 py-3 border-b border-stone-900/8 dark:border-white/[0.08] flex items-center gap-2.5">
              <Search className="w-4 h-4 text-stone-400 dark:text-zinc-500 shrink-0" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActiveIndex(0);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowDown') {
                    e.preventDefault();
                    setActiveIndex((i) =>
                      Math.min(Math.max(0, filtered.length - 1), i + 1)
                    );
                  } else if (e.key === 'ArrowUp') {
                    e.preventDefault();
                    setActiveIndex((i) => Math.max(0, i - 1));
                  } else if (e.key === 'Enter') {
                    e.preventDefault();
                    const chosen = filtered[activeIndex];
                    if (chosen) {
                      chosen.action();
                      onClose();
                    }
                  } else if (e.key === 'Escape') {
                    e.preventDefault();
                    onClose();
                  }
                }}
                placeholder="Jump to artifact, note, card, canvas node, or view..."
                className="flex-1 bg-transparent text-sm text-stone-950 dark:text-zinc-100 placeholder:text-stone-400 dark:placeholder:text-zinc-500 focus:outline-none"
              />
              <kbd className="font-mono-tabular text-[10.5px] px-1.5 py-0.5 rounded bg-stone-100 dark:bg-white/[0.07] border border-stone-900/10 dark:border-white/[0.09] text-stone-500 dark:text-zinc-400">
                ESC
              </kbd>
            </div>

            <div className="max-h-80 overflow-y-auto p-1.5">
              {filtered.map((item, idx) => {
                const selected = idx === activeIndex;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      item.action();
                      onClose();
                    }}
                    className={`w-full text-left px-3 py-2 rounded-lg flex items-center justify-between gap-3 text-xs transition-colors ${
                      selected
                        ? 'bg-stone-900 text-white dark:bg-[#F3F2EE] dark:text-[#0B0B0E]'
                        : 'text-stone-800 dark:text-zinc-200 hover:bg-stone-100 dark:hover:bg-white/[0.06]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      {renderGroupIcon(item.group)}
                      <div className="min-w-0">
                        <div className="font-medium truncate">{item.title}</div>
                        <div
                          className={`text-[11px] truncate ${
                            selected
                              ? 'text-stone-300 dark:text-stone-600'
                              : 'text-stone-500 dark:text-zinc-400'
                          }`}
                        >
                          {item.group} · {item.subtitle}
                        </div>
                      </div>
                    </div>
                    <ArrowRight
                      className={`w-3.5 h-3.5 shrink-0 ${
                        selected
                          ? 'text-stone-300 dark:text-stone-600'
                          : 'text-stone-400 dark:text-zinc-500'
                      }`}
                    />
                  </button>
                );
              })}

              {filtered.length === 0 && (
                <div className="px-3 py-6 text-center text-xs text-stone-400 dark:text-zinc-500">
                  No matching items across Learn Space.
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
