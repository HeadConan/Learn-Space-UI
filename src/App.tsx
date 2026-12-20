import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Send,
  X,
  Sparkles,
  Check,
} from 'lucide-react';
import {
  INITIAL_ONBOARDING_ITEMS,
  ANNOTATION_PALETTE,
  type OnboardingItem,
  type VisualScheme,
  type FolderChildFile,
  type PdfAnnotation,
} from './data/onboardingItems';
import { type GridOrientation } from './data/gridContent';
import {
  INITIAL_WEEKLY_TRAJECTORY,
  WANDERING_ID_TO_TRAJECTORY,
  type TrajectoryConceptRecord,
} from './data/trajectoryLog';
import { useJellyPhysics, type BodyRect } from './components/onboarding/useJellyPhysics';
import { OnboardingCard } from './components/onboarding/OnboardingCard';
import { FolderBrowserView } from './components/onboarding/FolderBrowserView';
import {
  INITIAL_FOLDER_BROWSER_NODES,
  loadUserFolderNodes,
  saveUserFolderNodes,
  type FolderBrowserNode,
} from './data/folderBrowserData';
import {
  LeftRail,
  type RailFilterMode,
  type AgentTone,
  type ThemeMode,
} from './components/onboarding/LeftRail';
import { WanderingWorkspace } from './components/wandering/WanderingWorkspace';
import type { LearnSpaceView } from './components/onboarding/ViewSwitchCapsule';
import { CanvasView } from './components/canvas/CanvasView';
import { GridView } from './components/grid/GridView';
import { GridOrientationOnboarding } from './components/grid/GridOrientationOnboarding';
import {
  inferGridOrientation,
  type GridOnboardingRecommendation,
} from './components/grid/gridOrientationRecommender';
import { NotesView, type NoteDiveSignal } from './components/notes/NotesView';
import { ArtifactWorkspace } from './components/artifact/ArtifactWorkspace';
import { CommandPaletteModal } from './components/navigation/CommandPaletteModal';
import { FloatingVoiceCapsule } from './components/voice/FloatingVoiceCapsule';
import type {
  ActiveVoiceCue,
  BoundPdfExcerpt,
  VoiceCanvasContextSnapshot,
} from './components/voice/useVoiceCompanion';
import { GlobalAgentDrawer } from './components/agent/GlobalAgentDrawer';
import { GlobalAgentPage } from './components/agent/GlobalAgentPage';
import {
  RECENT_GLOBAL_THREAD,
  RYM_PERSONAS,
  type AgentContextRef,
  type AgentCrystallizeSuggestion,
  type AgentMessage,
  type AgentPersonaMode,
  type ContextSourceView,
} from './data/globalAgent';
import { PDF_CATALOG } from './data/pdfDocuments';
import {
  CANVAS_COGNITIVE_SHIFTS,
  INITIAL_CANVAS_EDGES,
  INITIAL_CANVAS_NODES,
  computeNextCanvasPosition,
  type CanvasDomain,
  type CanvasEdge,
  type CanvasNode,
} from './data/canvasGraph';
import {
  INITIAL_SPACE_FILES,
  type SpaceFileItem,
} from './data/spaceFiles';
import {
  buildVaultIndex,
  countNoteWords,
  extractWikilinks,
  loadVaultFromStorage,
  renameNoteAndPropagateLinks,
  saveVaultToStorage,
  type NoteDocument,
} from './data/notesVault';

const SPARK_PALETTE = [
  { bg: '#F7D08A', text: '#3A2606', muted: 'rgba(58, 38, 6, 0.72)' },
  { bg: '#C6D4FF', text: '#162148', muted: 'rgba(22, 33, 72, 0.72)' },
  { bg: '#BFEAD2', text: '#113322', muted: 'rgba(17, 51, 34, 0.72)' },
  { bg: '#F6C1DA', text: '#3F1429', muted: 'rgba(63, 20, 41, 0.72)' },
];

export default function App() {
  const [theme, setTheme] = useState<ThemeMode>(() => {
    try {
      const saved = window.localStorage.getItem('learn_space_theme');
      return saved === 'light' || saved === 'dark' ? saved : 'dark';
    } catch {
      return 'dark';
    }
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    document.documentElement.style.colorScheme = theme;
    try {
      window.localStorage.setItem('learn_space_theme', theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  const [activeView, setActiveView] = useState<LearnSpaceView>('agent');
  const [gridOrientation, setGridOrientation] = useState<GridOrientation>('goal');
  const [gridOnboardingOpen, setGridOnboardingOpen] = useState(false);
  const [gridOnboardingNonce, setGridOnboardingNonce] = useState(0);
  const [gridOnboardingRec, setGridOnboardingRec] =
    useState<GridOnboardingRecommendation>({
      recommended: 'goal',
      sourceLabel: '默认起点',
      reason: '先从「目标驱动」查看本周的学习重点与节奏建议。',
    });
  const gridInferenceSnapshotRef = useRef<{
    activeView: LearnSpaceView;
    agentMessages: AgentMessage[];
    selectedCanvasNodeId: string | null;
    canvasNodes: CanvasNode[];
    spaceFiles: SpaceFileItem[];
    activeNoteTitle: string | null;
    wanderingCardTitle: string | null;
    gridOrientation: GridOrientation;
  }>({
    activeView: 'agent',
    agentMessages: [],
    selectedCanvasNodeId: null,
    canvasNodes: [],
    spaceFiles: [],
    activeNoteTitle: null,
    wanderingCardTitle: null,
    gridOrientation: 'goal',
  });
  const [items, setItems] = useState<OnboardingItem[]>(INITIAL_ONBOARDING_ITEMS);
  const [scheme, setScheme] = useState<VisualScheme>('gouache');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [expandedFolderId, setExpandedFolderId] = useState<string | null>(null);
  const [userFolderNodes, setUserFolderNodes] = useState<FolderBrowserNode[]>(() =>
    loadUserFolderNodes()
  );
  const allFolderNodes = useMemo(
    () => [...userFolderNodes, ...INITIAL_FOLDER_BROWSER_NODES],
    [userFolderNodes]
  );
  useEffect(() => {
    saveUserFolderNodes(userFolderNodes);
  }, [userFolderNodes]);
  const [filterMode, setFilterMode] = useState<RailFilterMode>('all');
  const [agentTone, setAgentTone] = useState<AgentTone>('poetic');
  const [trajectory, setTrajectory] = useState<TrajectoryConceptRecord[]>(
    INITIAL_WEEKLY_TRAJECTORY
  );

  // Unified Command Palette & Artifact Workspace states
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [artifactWorkspaceEntry, setArtifactWorkspaceEntry] = useState<{
    initialArtifactId: string;
  } | null>(null);

  // Quick thought capture ("在想些什么？")
  const [thoughtOpen, setThoughtOpen] = useState(false);
  const [thoughtText, setThoughtText] = useState('');
  const thoughtInputRef = useRef<HTMLInputElement | null>(null);

  // Double-click Workspace Entry Preview
  const [workspaceEntry, setWorkspaceEntry] = useState<{
    item: OnboardingItem;
    subfile?: FolderChildFile;
    rect: BodyRect | null;
  } | null>(null);

  // Real PDF annotations synced bi-directionally with Wandering desktop fragment cards
  const [pdfAnnotations, setPdfAnnotations] = useState<PdfAnnotation[]>([]);
  const pendingPulseIdsRef = useRef<string[]>([]);

  // Voice Companion System states (persists across desktop & workspace)
  const [voiceBoundExcerpt, setVoiceBoundExcerpt] =
    useState<BoundPdfExcerpt | null>(null);
  const [voiceWorkspaceCtx, setVoiceWorkspaceCtx] = useState<{
    topicTitle: string;
    documentExcerpt: string;
    splitMode: 'split' | 'pdf-focus' | 'agent-focus';
  }>({
    topicTitle: 'Wandering Onboarding 空间桌面',
    documentExcerpt: '',
    splitMode: 'split',
  });
  const [latestVoiceTurn, setLatestVoiceTurn] = useState<{
    id: string;
    userText: string;
    assistantText: string;
    excerpt?: BoundPdfExcerpt;
  } | null>(null);
  const [activeVoiceCue, setActiveVoiceCue] = useState<ActiveVoiceCue | null>(null);
  const [cafeStageOpen, setCafeStageOpen] = useState(false);
  const [voiceCapacityCue, setVoiceCapacityCue] = useState<string | null>(null);
  const [voiceGoalNote, setVoiceGoalNote] = useState<string | null>(null);
  const [canvasVoiceFocusSignal, setCanvasVoiceFocusSignal] = useState<{
    nodeId: string;
    edgeId?: string;
    nonce: number;
  } | null>(null);

  // Live Canvas View graph state (synced with Wandering PDF/voice/Agent actions)
  const [canvasNodes, setCanvasNodes] = useState<CanvasNode[]>(INITIAL_CANVAS_NODES);
  const [canvasEdges, setCanvasEdges] = useState<CanvasEdge[]>(INITIAL_CANVAS_EDGES);

  // User-uploaded multi-format files in Grid Library
  const [uploadedSpaceFiles, setUploadedSpaceFiles] = useState<SpaceFileItem[]>([]);
  const [activeGridFile, setActiveGridFile] = useState<SpaceFileItem | null>(null);
  const [focusGridFileId, setFocusGridFileId] = useState<string | null>(null);
  const [selectedCanvasNodeId, setSelectedCanvasNodeId] = useState<string | null>(null);

  // Obsidian-grade Note Vault state (persisted locally + synced with Grid & Canvas)
  const [noteVault, setNoteVault] = useState<NoteDocument[]>(() => loadVaultFromStorage());
  useEffect(() => {
    saveVaultToStorage(noteVault);
  }, [noteVault]);
  const vaultIndex = useMemo(() => buildVaultIndex(noteVault), [noteVault]);
  const [activeNoteId, setActiveNoteId] = useState<string>(
    () => noteVault[0]?.id || 'note-eigenvectors'
  );
  const [noteDiveSignal, setNoteDiveSignal] = useState<NoteDiveSignal | null>(null);
  const [noteReturnView, setNoteReturnView] = useState<LearnSpaceView | null>(null);

  // Unified Cross-View Global Agent Drawer & Editorial Stream State
  const [agentDrawerOpen, setAgentDrawerOpen] = useState(false);
  const [agentMessages, setAgentMessages] = useState<AgentMessage[]>([]);
  const [agentInputText, setAgentInputText] = useState('');
  const [agentLoading, setAgentLoading] = useState(false);
  const [agentError, setAgentError] = useState<string | null>(null);
  const [agentPersona, setAgentPersona] = useState<AgentPersonaMode>('rym-default');
  const [pinnedContexts, setPinnedContexts] = useState<AgentContextRef[]>([]);
  const [autoContextIncluded, setAutoContextIncluded] = useState(true);
  const [quotedExcerpt, setQuotedExcerpt] = useState<string | null>(null);
  const [globalToast, setGlobalToast] = useState<string | null>(null);
  const [provenanceHighlight, setProvenanceHighlight] = useState<{
    view: ContextSourceView;
    targetId: string;
    snippet?: string;
    nonce: number;
  } | null>(null);
  const provenanceTimerRef = useRef<number | null>(null);
  const lastFailedPromptRef = useRef<{
    prompt: string;
    excerpt?: string;
    docCtx?: { title: string; excerpt: string };
  } | null>(null);

  const stageRef = useRef<HTMLDivElement | null>(null);

  const showGlobalToast = useCallback((msg: string) => {
    setGlobalToast(msg);
    window.setTimeout(() => setGlobalToast(null), 2600);
  }, []);

  const inferCanvasDomain = useCallback((hintText: string): CanvasDomain => {
    const low = hintText.toLowerCase();
    if (low.includes('eigen') || low.includes('linalg') || low.includes('特征') || low.includes('抽象') || low.includes('数学')) {
      return '数学与视觉';
    }
    if (low.includes('spanish') || low.includes('subjunctive') || low.includes('macondo') || low.includes('西语') || low.includes('百年孤独') || low.includes('café')) {
      return '语言与文学';
    }
    if (low.includes('ream') || low.includes('llm') || low.includes('agent') || low.includes('awareness')) {
      return 'AI 与人机交互';
    }
    return '元认知反思';
  }, []);

  const openNoteInNotesView = useCallback(
    (
      noteId: string,
      opts?: {
        line?: number;
        snippet?: string;
        split?: boolean;
        returnFrom?: LearnSpaceView;
        returnLabel?: string;
      }
    ) => {
      setWorkspaceEntry(null);
      setActiveNoteId(noteId);
      setNoteReturnView(opts?.returnFrom || null);
      setNoteDiveSignal({
        noteId,
        line: opts?.line,
        snippet: opts?.snippet,
        split: opts?.split,
        returnLabel: opts?.returnLabel,
        nonce: Date.now(),
      });
      setActiveView('notes');
    },
    []
  );

  const handleUpdateNoteContent = useCallback((noteId: string, content: string) => {
    setNoteVault((prev) =>
      prev.map((n) =>
        n.id === noteId ? { ...n, content, updatedAt: '刚刚' } : n
      )
    );
  }, []);

  const handleRenameNote = useCallback(
    (noteId: string, newTitle: string) => {
      let updatedLinkCount = 0;
      let renamedMsg: string | null = null;
      setNoteVault((prev) => {
        const res = renameNoteAndPropagateLinks(prev, noteId, newTitle);
        if (res.renamedFrom && res.renamedTo) {
          updatedLinkCount = res.updatedNotes.filter(
            (n, idx) => n.id !== noteId && n.content !== prev[idx]?.content
          ).length;
          renamedMsg =
            updatedLinkCount > 0
              ? `已重命名为「${res.renamedTo}」，并同步更新 ${updatedLinkCount} 篇笔记中的 [[双链]]`
              : `已重命名为「${res.renamedTo}」`;
        }
        return res.updatedNotes;
      });
      if (renamedMsg) {
        showGlobalToast(renamedMsg);
      }
    },
    [showGlobalToast]
  );

  const handleCreateNote = useCallback(
    (input: {
      title: string;
      folder?: string;
      content?: string;
      openInPane?: 'left' | 'right';
      silent?: boolean;
    }): NoteDocument => {
      const cleanTitle = input.title.trim() || `未命名笔记 ${Date.now()}`;
      const existing = noteVault.find(
        (n) => n.title.trim().toLowerCase() === cleanTitle.toLowerCase()
      );
      if (existing) return existing;

      const created: NoteDocument = {
        id: `note-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        title: cleanTitle,
        folder: input.folder || '未归档笔记',
        content: input.content ?? `# ${cleanTitle}\n\n`,
        tags: [],
        updatedAt: '刚刚',
        syncToCanvas: false,
        linkedCanvasDomain: inferCanvasDomain(`${input.folder || ''} ${cleanTitle}`),
      };
      setNoteVault((prev) => [...prev, created]);
      if (!input.silent) {
        showGlobalToast(`已新建笔记「${cleanTitle}」`);
      }
      return created;
    },
    [noteVault, inferCanvasDomain, showGlobalToast]
  );

  const handleToggleNoteCanvasSync = useCallback(
    (noteId: string) => {
      const target = noteVault.find((n) => n.id === noteId);
      if (!target) return;
      const nextSync = !target.syncToCanvas;
      setNoteVault((prev) =>
        prev.map((n) =>
          n.id === noteId
            ? {
                ...n,
                syncToCanvas: nextSync,
                linkedCanvasDomain:
                  n.linkedCanvasDomain || inferCanvasDomain(`${n.folder} ${n.title}`),
              }
            : n
        )
      );
      showGlobalToast(
        nextSync
          ? `「${target.title}」已开启 Canvas 双链同步`
          : `「${target.title}」已取消同步新增 Canvas 节点`
      );
    },
    [noteVault, inferCanvasDomain, showGlobalToast]
  );

  const handleConvertUnlinkedMention = useCallback(
    (sourceNoteId: string, from: number, to: number, targetTitle: string) => {
      setNoteVault((prev) =>
        prev.map((n) => {
          if (n.id !== sourceNoteId) return n;
          if (from < 0 || to > n.content.length || from >= to) return n;
          const nextContent =
            n.content.slice(0, from) + `[[${targetTitle}]]` + n.content.slice(to);
          return { ...n, content: nextContent, updatedAt: '刚刚' };
        })
      );
      showGlobalToast(`已将提及转为 [[${targetTitle}]]`);
    },
    [showGlobalToast]
  );

  const handleOpenNoteInCanvas = useCallback(
    (note: NoteDocument) => {
      if (!note.syncToCanvas) {
        setNoteVault((prev) =>
          prev.map((n) =>
            n.id === note.id
              ? {
                  ...n,
                  syncToCanvas: true,
                  linkedCanvasDomain:
                    n.linkedCanvasDomain || inferCanvasDomain(`${n.folder} ${n.title}`),
                }
              : n
          )
        );
      }
      const targetCanvasId = note.linkedCanvasNodeId || `cn-note-${note.id}`;
      setSelectedCanvasNodeId(targetCanvasId);
      setActiveView('canvas');
      showGlobalToast(`已在 Canvas 定位笔记节点「${note.title}」`);
    },
    [inferCanvasDomain, showGlobalToast]
  );

  // Deterministic Note Vault <-> Canvas Graph reconciliation (nodes + [[wikilink]] edges)
  useEffect(() => {
    const syncedNotes = noteVault.filter((n) => n.syncToCanvas);
    const syncedById = new Map(syncedNotes.map((n) => [n.id, n]));
    const syncedByTitle = new Map(
      syncedNotes.map((n) => [n.title.trim().toLowerCase(), n])
    );

    const domainColorMap: Record<CanvasDomain, CanvasNode['color']> = {
      '数学与视觉': 'cobalt',
      '语言与文学': 'amber',
      'AI 与人机交互': 'mint',
      '元认知反思': 'rose',
    };

    const getNoteCanvasId = (note: NoteDocument) =>
      note.linkedCanvasNodeId || `cn-note-${note.id}`;

    const summarizeNote = (note: NoteDocument) => {
      const firstBodyLine = note.content
        .split('\n')
        .map((l) => l.trim())
        .find((l) => l && !l.startsWith('#') && !l.startsWith('```'));
      const clean = (firstBodyLine || note.folder).replace(/[\[\]*`>#]/g, '').trim();
      return clean.length > 52 ? `${clean.slice(0, 52)}…` : clean;
    };

    setCanvasNodes((prev) => {
      let changed = false;
      const next: CanvasNode[] = [];
      const presentIds = new Set<string>();

      for (const node of prev) {
        // Remove dynamic cn-note-* nodes whose note is deleted or no longer synced
        if (node.id.startsWith('cn-note-')) {
          const noteId = node.id.slice('cn-note-'.length);
          const matchedNote = syncedById.get(noteId);
          if (!matchedNote || matchedNote.linkedCanvasNodeId) {
            changed = true;
            continue;
          }
          const nextSummary = summarizeNote(matchedNote);
          if (node.title !== matchedNote.title || node.summary !== nextSummary) {
            changed = true;
            next.push({
              ...node,
              title: matchedNote.title,
              summary: nextSummary,
              sourceNoteId: matchedNote.id,
            });
          } else {
            next.push(node);
          }
          presentIds.add(node.id);
          continue;
        }

        // Attach sourceNoteId onto pre-seeded Canvas nodes linked to a Note
        const linkedNote = syncedNotes.find((n) => n.linkedCanvasNodeId === node.id);
        if (linkedNote && node.sourceNoteId !== linkedNote.id) {
          changed = true;
          next.push({ ...node, sourceNoteId: linkedNote.id });
        } else {
          next.push(node);
        }
        presentIds.add(node.id);
      }

      // Append missing cn-note-* nodes for newly synced notes
      for (const note of syncedNotes) {
        const targetId = getNoteCanvasId(note);
        if (presentIds.has(targetId)) continue;
        changed = true;
        const pos = computeNextCanvasPosition(next);
        const domain =
          note.linkedCanvasDomain || inferCanvasDomain(`${note.folder} ${note.title}`);
        next.push({
          id: targetId,
          title: note.title,
          summary: summarizeNote(note),
          domain,
          origin: 'note-vault',
          timelineStage: 3,
          timeLabel: note.updatedAt || '刚刚 · 笔记',
          x: pos.x,
          y: pos.y,
          color: domainColorMap[domain],
          sourceNoteId: note.id,
          targetWanderingId: note.linkedWanderingId,
          isNew: true,
        });
        presentIds.add(targetId);
      }

      return changed ? next : prev;
    });

    // Reconcile ce-note-* edges derived from [[wikilinks]] between synced notes
    const desiredEdges = new Map<string, { sourceId: string; targetId: string; label: string; rationale: string }>();
    for (const srcNote of syncedNotes) {
      const srcCanvasId = getNoteCanvasId(srcNote);
      const links = extractWikilinks(srcNote.content);
      for (const link of links) {
        const dstNote = syncedByTitle.get(link.targetTitle.trim().toLowerCase());
        if (!dstNote || dstNote.id === srcNote.id) continue;
        const dstCanvasId = getNoteCanvasId(dstNote);
        const edgeId = `ce-note-${srcNote.id}-${dstNote.id}`;
        if (!desiredEdges.has(edgeId)) {
          desiredEdges.set(edgeId, {
            sourceId: srcCanvasId,
            targetId: dstCanvasId,
            label: link.heading ? `双链 · ${link.heading}` : '笔记双链',
            rationale: `来自《${srcNote.title}》第 ${link.lineNumber} 行的 [[${dstNote.title}]] 双向链接。`,
          });
        }
      }
    }

    setCanvasEdges((prev) => {
      const nonNoteEdges = prev.filter((e) => !e.id.startsWith('ce-note-'));
      const existingNonNotePairs = new Set<string>();
      for (const e of nonNoteEdges) {
        existingNonNotePairs.add(`${e.sourceId}::${e.targetId}`);
        existingNonNotePairs.add(`${e.targetId}::${e.sourceId}`);
      }

      const prevNoteEdges = prev.filter((e) => e.id.startsWith('ce-note-'));
      const nextNoteEdges: CanvasEdge[] = [];
      for (const [edgeId, spec] of desiredEdges.entries()) {
        const pairKey = `${spec.sourceId}::${spec.targetId}`;
        if (existingNonNotePairs.has(pairKey)) continue;
        nextNoteEdges.push({
          id: edgeId,
          sourceId: spec.sourceId,
          targetId: spec.targetId,
          status: 'confirmed',
          bridgeKind: 'cross-domain',
          label: spec.label,
          rationale: spec.rationale,
        });
      }

      const same =
        prevNoteEdges.length === nextNoteEdges.length &&
        prevNoteEdges.every(
          (e, i) =>
            e.id === nextNoteEdges[i].id &&
            e.sourceId === nextNoteEdges[i].sourceId &&
            e.targetId === nextNoteEdges[i].targetId &&
            e.label === nextNoteEdges[i].label
        );
      if (same) return prev;
      return [...nonNoteEdges, ...nextNoteEdges];
    });
  }, [noteVault, inferCanvasDomain]);

  const triggerProvenanceHighlight = useCallback(
    (view: ContextSourceView, targetId: string, snippet?: string) => {
      if (provenanceTimerRef.current) {
        window.clearTimeout(provenanceTimerRef.current);
      }
      setProvenanceHighlight({
        view,
        targetId,
        snippet,
        nonce: Date.now(),
      });
      provenanceTimerRef.current = window.setTimeout(() => {
        setProvenanceHighlight(null);
        provenanceTimerRef.current = null;
      }, 5500);
    },
    []
  );

  const recordWanderingInteraction = useCallback((itemId: string) => {
    const trajId = WANDERING_ID_TO_TRAJECTORY[itemId];
    setTrajectory((prev) =>
      prev.map((rec) =>
        rec.id === trajId || rec.targetWanderingId === itemId
          ? { ...rec, wanderingCount: rec.wanderingCount + 1 }
          : rec
      )
    );
  }, []);

  const handleViewChange = useCallback((nextView: LearnSpaceView) => {
    setArtifactWorkspaceEntry(null);
    setWorkspaceEntry(null);
    setExpandedFolderId(null);

    const snap = gridInferenceSnapshotRef.current;
    if (nextView === 'grid' && snap.activeView !== 'grid') {
      const rec = inferGridOrientation({
        sourceView: snap.activeView,
        agentMessages: snap.agentMessages,
        selectedCanvasNodeId: snap.selectedCanvasNodeId,
        canvasNodes: snap.canvasNodes,
        spaceFiles: snap.spaceFiles,
        activeNoteTitle: snap.activeNoteTitle,
        wanderingCardTitle: snap.wanderingCardTitle,
        lastOrientation: snap.gridOrientation,
      });
      setGridOrientation(rec.recommended);
      setGridOnboardingRec(rec);
      setGridOnboardingNonce((n) => n + 1);
      setGridOnboardingOpen(true);
    } else if (nextView !== 'grid') {
      setGridOnboardingOpen(false);
    }

    setActiveView(nextView);
    if (nextView === 'canvas') {
      setTrajectory((prev) =>
        prev.map((rec, idx) =>
          idx === 1 ? { ...rec, canvasCount: rec.canvasCount + 1 } : rec
        )
      );
    }
  }, []);

  const handleSingleClick = useCallback(
    (id: string) => {
      setSelectedId(id);
      recordWanderingInteraction(id);
      const target = items.find((i) => i.id === id);
      if (target?.kind === 'glass-folder') {
        setExpandedFolderId((prev) => (prev === id ? null : id));
      } else {
        setExpandedFolderId(null);
      }
    },
    [items, recordWanderingInteraction]
  );

  const handleDoubleClick = useCallback(
    (id: string, rect: BodyRect) => {
      const target = items.find((i) => i.id === id);
      if (!target) return;
      recordWanderingInteraction(id);
      setExpandedFolderId(null);

      // Direct dive into Research Space Artifact Workspace
      if (target.id === 'item-space-distributed-cognition') {
        setWorkspaceEntry(null);
        setArtifactWorkspaceEntry({ initialArtifactId: 'art-paper-pdf' });
        return;
      }

      // Seamless Obsidian Note dive-in for notes & spark cards
      if (
        target.kind === 'externalization-note' ||
        target.kind === 'thought-spark'
      ) {
        const matched = noteVault.find(
          (n) =>
            n.linkedWanderingId === target.id ||
            n.title.trim().toLowerCase() === target.title.trim().toLowerCase()
        );
        const noteToOpen =
          matched ||
          handleCreateNote({
            title: target.title,
            folder: 'Wandering 灵感沉淀',
            content: `# ${target.title}\n\n${
              target.quote ? `> ${target.quote.replace(/^“|”$/g, '')}\n\n` : ''
            }${target.subtitle || ''}\n\n${
              target.companionPrompt ? `## 待追问方向\n- [ ] ${target.companionPrompt}\n` : ''
            }`,
            silent: true,
          });
        openNoteInNotesView(noteToOpen.id, {
          returnFrom: 'wandering',
          returnLabel: 'Wandering 桌面',
        });
        return;
      }

      setArtifactWorkspaceEntry(null);
      setWorkspaceEntry({ item: target, rect });
    },
    [items, noteVault, recordWanderingInteraction, handleCreateNote, openNoteInNotesView]
  );

  const {
    draggingId,
    registerCardRef,
    handlePointerEnter,
    handlePointerLeave,
    handlePointerDown,
    handlePointerMove,
    handlePointerUp,
    triggerTidyArrange,
    getBodyRect,
    pulseItem,
  } = useJellyPhysics({
    items,
    stageRef,
    onSingleClick: handleSingleClick,
    onDoubleClick: handleDoubleClick,
  });

  const handleNavigateToWandering = useCallback(
    (targetItemId?: string) => {
      setFilterMode('all');
      setExpandedFolderId(null);
      setActiveView('wandering');
      if (targetItemId) {
        setSelectedId(targetItemId);
        window.setTimeout(() => {
          pulseItem(targetItemId);
        }, 260);
      }
    },
    [pulseItem]
  );

  const handleOpenWorkspaceDirect = useCallback(
    (item: OnboardingItem, subfile?: FolderChildFile) => {
      const rect = getBodyRect(item.id);
      recordWanderingInteraction(item.id);
      setExpandedFolderId(null);

      if (item.id === 'item-space-distributed-cognition') {
        setWorkspaceEntry(null);
        setArtifactWorkspaceEntry({
          initialArtifactId: subfile?.id || 'art-paper-pdf',
        });
        return;
      }

      if (subfile?.kindLabel === 'MD') {
        const cleanTitle = subfile.name.replace(/\.md$/i, '').trim();
        const matched = noteVault.find(
          (n) => n.title.trim().toLowerCase() === cleanTitle.toLowerCase()
        );
        const noteToOpen =
          matched ||
          handleCreateNote({
            title: cleanTitle,
            folder: item.title,
            content: `# ${cleanTitle}\n\n> 源自桌面文件夹「${item.title}」\n\n`,
            silent: true,
          });
        openNoteInNotesView(noteToOpen.id, {
          returnFrom: 'wandering',
          returnLabel: 'Wandering 桌面',
        });
        return;
      }

      setArtifactWorkspaceEntry(null);
      setWorkspaceEntry({ item, subfile, rect });
    },
    [getBodyRect, recordWanderingInteraction, noteVault, handleCreateNote, openNoteInNotesView]
  );

  const handleCrystallizeToCanvas = useCallback(
    (itemId: string, summaryTitle: string, nodeCount: number) => {
      const trajId = WANDERING_ID_TO_TRAJECTORY[itemId];
      setTrajectory((prev) => {
        const matched = prev.some(
          (r) => r.id === trajId || r.targetWanderingId === itemId
        );
        if (matched) {
          return prev.map((rec) =>
            rec.id === trajId || rec.targetWanderingId === itemId
              ? {
                  ...rec,
                  source: 'both',
                  canvasCount: rec.canvasCount + 1,
                  recentAction: `将「${summaryTitle}」等 ${nodeCount} 个外部化节点沉淀至 Canvas`,
                }
              : rec
          );
        }
        return [
          {
            id: `traj-cryst-${Date.now()}`,
            concept: summaryTitle,
            source: 'both',
            wanderingCount: 1,
            canvasCount: 2,
            recentAction: `从 Wandering 外部化画布沉淀 ${nodeCount} 个关联节点至 Canvas`,
            targetWanderingId: itemId,
          },
          ...prev,
        ];
      });

      const sourceItem = items.find((i) => i.id === itemId);
      const domain = inferCanvasDomain(`${sourceItem?.title || ''} ${summaryTitle}`);
      setCanvasNodes((prev) => {
        const pos = computeNextCanvasPosition(prev);
        return [
          ...prev,
          {
            id: `cn-agent-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
            title: summaryTitle,
            summary: `来自 ${sourceItem?.title || 'Global Agent'} 的 ${nodeCount} 轮研讨外部化沉淀`,
            domain,
            origin: 'agent-crystallize',
            timelineStage: 3,
            timeLabel: '刚刚 · Agent',
            x: pos.x,
            y: pos.y,
            color: 'cobalt',
            targetWanderingId: itemId,
            isNew: true,
          },
        ];
      });
    },
    [items, inferCanvasDomain]
  );

  const handleOpenThoughtCapture = useCallback(() => {
    setThoughtOpen(true);
    setTimeout(() => {
      thoughtInputRef.current?.focus();
    }, 60);
  }, []);

  const handleLaunchThoughtSpark = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      const trimmed = thoughtText.trim();
      if (!trimmed) return;

      const palette = SPARK_PALETTE[items.length % SPARK_PALETTE.length];
      const newSpark: OnboardingItem = {
        id: `spark-live-${Date.now()}`,
        kind: 'thought-spark',
        materialLayer: 'topic-surface',
        title: trimmed,
        subtitle:
          agentTone === 'poetic'
            ? '刚飘进桌面的念头 · 可拖靠任意资料建立联系'
            : '即时捕获的思考碎片 · 双击展开探讨',
        metaLine: '即兴念头 · 刚刚',
        homeX: 540 + (Math.random() - 0.5) * 240,
        homeY: 260 + (Math.random() - 0.5) * 140,
        w: 224,
        h: 132,
        mass: 0.85,
        blockBg: palette.bg,
        blockText: palette.text,
        blockMuted: palette.muted,
        companionPrompt: `围绕你刚刚记下的「${trimmed}」，想从具体例子出发，还是先关联桌面上的某份材料？`,
        activities: ['延展智识对话', '关联已有文件夹资料', '沉淀为 Canvas 问题'],
      };

      setItems((prev) => [...prev, newSpark]);
      setTrajectory((prev) => [
        {
          id: `traj-${newSpark.id}`,
          concept: trimmed,
          source: 'wandering',
          wanderingCount: 2,
          canvasCount: 0,
          recentAction: `刚刚在 Wandering 桌面抛出新念头「${trimmed}」`,
          targetWanderingId: newSpark.id,
        },
        ...prev,
      ]);
      setThoughtText('');
      setThoughtOpen(false);
    },
    [thoughtText, items.length, agentTone]
  );

  const handleAddPdfAnnotation = useCallback(
    (input: Omit<PdfAnnotation, 'id' | 'createdAt'>) => {
      const id = `ann-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const created: PdfAnnotation = {
        ...input,
        id,
        createdAt: '刚刚',
      };
      setPdfAnnotations((prev) => [...prev, created]);

      const palette = ANNOTATION_PALETTE[created.color];
      const fragId = `pdf-frag-${id}`;
      const isNote = created.kind === 'sticky-note';
      const titleSource = isNote
        ? created.noteText?.trim() || created.excerpt
        : created.excerpt;
      const fragTitle =
        titleSource.length > 34 ? `${titleSource.slice(0, 34)}…` : titleSource;

      const slotIndex = pdfAnnotations.length;
      const col = slotIndex % 3;
      const row = Math.floor(slotIndex / 3) % 3;

      const fragCard: OnboardingItem = {
        id: fragId,
        kind: 'thought-spark',
        materialLayer: 'topic-surface',
        title: fragTitle,
        subtitle: isNote
          ? `PDF 便签 · ${created.docLabel} p.${created.pageNumber}`
          : `PDF 高亮摘录 · ${created.docLabel} p.${created.pageNumber}`,
        metaLine: `${isNote ? 'PDF 便签' : 'PDF 高亮'} · p.${created.pageNumber}`,
        quote: isNote && created.excerpt ? `“${created.excerpt}”` : undefined,
        homeX: 760 + col * 145,
        homeY: 46 + row * 155,
        w: 220,
        h: isNote && created.excerpt ? 156 : 134,
        mass: 0.85,
        blockBg: palette.bg,
        blockText: palette.text,
        blockMuted: palette.muted,
        sourceDocId: created.docId.startsWith('upload:') ? undefined : created.docId,
        sourcePage: created.pageNumber,
        sourceAnnotationId: id,
        companionPrompt: `围绕你在《${created.docLabel}》第 ${created.pageNumber} 页标注的片段：「${titleSource}」，想顺着哪条思路继续深挖？`,
        activities: ['回到原文献页码', '展开 Global Agent 追问', '沉淀至 Canvas'],
      };

      setItems((prev) => [...prev, fragCard]);
      pendingPulseIdsRef.current = [...pendingPulseIdsRef.current, fragId];

      setTrajectory((prev) => [
        {
          id: `traj-${fragId}`,
          concept: fragTitle,
          source: 'wandering',
          wanderingCount: 1,
          canvasCount: 0,
          recentAction: `在《${created.docLabel}》p.${created.pageNumber} 添加${
            isNote ? '便签' : '高亮'
          }并同步碎片卡片`,
          targetWanderingId: fragId,
        },
        ...prev,
      ]);

      const domain = inferCanvasDomain(`${created.docLabel} ${titleSource}`);
      setCanvasNodes((prev) => {
        const pos = computeNextCanvasPosition(prev);
        return [
          ...prev,
          {
            id: `cn-pdf-${id}`,
            title: fragTitle,
            summary: isNote
              ? `在《${created.docLabel}》p.${created.pageNumber} 贴上的阅读便签`
              : `在《${created.docLabel}》p.${created.pageNumber} 高亮的关键段落`,
            excerpt: created.excerpt || undefined,
            domain,
            origin: 'pdf-annotation',
            timelineStage: 3,
            timeLabel: `刚刚 · p.${created.pageNumber}`,
            x: pos.x,
            y: pos.y,
            color: created.color,
            targetWanderingId: fragId,
            sourceDocId: created.docId.startsWith('upload:') ? undefined : created.docId,
            sourcePage: created.pageNumber,
            sourceAnnotationId: id,
            isNew: true,
          },
        ];
      });
    },
    [pdfAnnotations.length, inferCanvasDomain]
  );

  const handleUpdatePdfAnnotation = useCallback(
    (annotationId: string, noteText: string) => {
      setPdfAnnotations((prev) =>
        prev.map((a) => (a.id === annotationId ? { ...a, noteText } : a))
      );
      const fragTitle =
        noteText.length > 34 ? `${noteText.slice(0, 34)}…` : noteText;
      setItems((prev) =>
        prev.map((card) =>
          card.sourceAnnotationId === annotationId
            ? { ...card, title: fragTitle }
            : card
        )
      );
      setCanvasNodes((prev) =>
        prev.map((node) =>
          node.sourceAnnotationId === annotationId
            ? { ...node, title: fragTitle }
            : node
        )
      );
    },
    []
  );

  const handleDeletePdfAnnotation = useCallback((annotationId: string) => {
    setPdfAnnotations((prev) => prev.filter((a) => a.id !== annotationId));
    setItems((prev) =>
      prev.filter((card) => card.sourceAnnotationId !== annotationId)
    );
    const deadNodeId = `cn-pdf-${annotationId}`;
    setCanvasNodes((prev) =>
      prev.filter((n) => n.sourceAnnotationId !== annotationId)
    );
    setCanvasEdges((prev) =>
      prev.filter((e) => e.sourceId !== deadNodeId && e.targetId !== deadNodeId)
    );
  }, []);

  const handleVoiceAutoCrystallize = useCallback(
    ({
      title,
      detail,
      color,
      excerpt,
    }: {
      title: string;
      detail: string;
      color: keyof typeof ANNOTATION_PALETTE;
      excerpt?: BoundPdfExcerpt;
    }) => {
      const palette = ANNOTATION_PALETTE[color] || ANNOTATION_PALETTE.amber;
      const cardId = `voice-frag-${Date.now()}-${Math.random()
        .toString(36)
        .slice(2, 6)}`;
      const slotIndex = items.length;
      const col = slotIndex % 3;
      const row = Math.floor(slotIndex / 3) % 3;

      const voiceCard: OnboardingItem = {
        id: cardId,
        kind: 'thought-spark',
        materialLayer: 'topic-surface',
        title,
        subtitle: detail || '来自语音对话的即时认知碎片',
        metaLine: excerpt
          ? `语音灵感 · ${excerpt.docLabel} p.${excerpt.pageNumber}`
          : '语音灵感 · 刚刚',
        quote: excerpt ? `“${excerpt.text}”` : undefined,
        homeX: 500 + col * 140,
        homeY: 110 + row * 145,
        w: 224,
        h: excerpt ? 156 : 134,
        mass: 0.85,
        blockBg: palette.bg,
        blockText: palette.text,
        blockMuted: palette.muted,
        sourceDocId:
          excerpt && !excerpt.docId.startsWith('upload:')
            ? excerpt.docId
            : undefined,
        sourcePage: excerpt?.pageNumber,
        companionPrompt: `围绕我们刚刚语音讨论出的「${title}」，想继续追问细节还是沉淀进 Canvas？`,
        activities: ['继续语音追问', '打开对应文献上下文', '沉淀至 Canvas'],
      };

      setItems((prev) => [...prev, voiceCard]);
      setTrajectory((prev) => [
        {
          id: `traj-${cardId}`,
          concept: title,
          source: 'wandering',
          wanderingCount: 1,
          canvasCount: 0,
          recentAction: excerpt
            ? `语音讨论《${excerpt.docLabel}》p.${excerpt.pageNumber} 自动沉淀「${title}」`
            : `语音对话自动沉淀桌面碎片「${title}」`,
          targetWanderingId: cardId,
        },
        ...prev,
      ]);

      const domain = inferCanvasDomain(
        `${excerpt?.docLabel || ''} ${title} ${detail}`
      );
      setCanvasNodes((prev) => {
        const pos = computeNextCanvasPosition(prev);
        return [
          ...prev,
          {
            id: `cn-voice-${cardId}`,
            title,
            summary: detail || '来自 Wandering 语音陪伴对话的即时灵感沉淀',
            excerpt: excerpt?.text,
            domain,
            origin: 'voice-fragment',
            timelineStage: 3,
            timeLabel: excerpt ? `刚刚 · 语音 p.${excerpt.pageNumber}` : '刚刚 · 语音',
            x: pos.x,
            y: pos.y,
            color,
            targetWanderingId: cardId,
            sourceDocId:
              excerpt && !excerpt.docId.startsWith('upload:')
                ? excerpt.docId
                : undefined,
            sourcePage: excerpt?.pageNumber,
            isNew: true,
          },
        ];
      });

      if (workspaceEntry) {
        pendingPulseIdsRef.current = [...pendingPulseIdsRef.current, cardId];
      } else {
        window.setTimeout(() => pulseItem(cardId), 160);
      }
      return cardId;
    },
    [items.length, workspaceEntry, pulseItem, inferCanvasDomain]
  );

  const handleUndoVoiceCrystallize = useCallback((cardId: string) => {
    setItems((prev) => prev.filter((card) => card.id !== cardId));
    setTrajectory((prev) => prev.filter((rec) => rec.targetWanderingId !== cardId));
    pendingPulseIdsRef.current = pendingPulseIdsRef.current.filter(
      (id) => id !== cardId
    );
    const deadNodeId = `cn-voice-${cardId}`;
    setCanvasNodes((prev) => prev.filter((n) => n.id !== deadNodeId));
    setCanvasEdges((prev) =>
      prev.filter((e) => e.sourceId !== deadNodeId && e.targetId !== deadNodeId)
    );
  }, []);

  const handleJumpToWanderingFromCanvas = useCallback(
    (node: CanvasNode) => {
      const targetId = node.targetWanderingId;
      if (targetId && items.some((i) => i.id === targetId)) {
        handleNavigateToWandering(targetId);
        return;
      }
      setActiveView('wandering');
    },
    [items, handleNavigateToWandering]
  );

  const handleVoiceTurnComplete = useCallback(
    (turn: {
      userText: string;
      assistantText: string;
      excerpt?: BoundPdfExcerpt;
    }) => {
      setLatestVoiceTurn({
        id: `vturn-${Date.now()}`,
        ...turn,
      });
    },
    []
  );

  const handleVoiceCreateWanderingThread = useCallback(
    (title: string, subtitle?: string) => {
      const palette = SPARK_PALETTE[items.length % SPARK_PALETTE.length];
      const newId = `voice-thread-${Date.now()}`;
      const newThread: OnboardingItem = {
        id: newId,
        kind: 'thought-spark',
        materialLayer: 'topic-surface',
        title,
        subtitle: subtitle || '语音口述创建的线程卡片 · 可拖拽关联',
        metaLine: '语音线程 · 刚刚',
        homeX: 490 + (Math.random() - 0.5) * 180,
        homeY: 220 + (Math.random() - 0.5) * 120,
        w: 238,
        h: 138,
        mass: 0.9,
        blockBg: palette.bg,
        blockText: palette.text,
        blockMuted: palette.muted,
        companionPrompt: `围绕你口述新建的线程「${title}」，想现在展开练习还是放进资料夹？`,
        activities: ['语音继续探讨', '拖靠课程卡片', '沉淀至 Canvas'],
      };
      setItems((prev) => [...prev, newThread]);
      setTrajectory((prev) => [
        {
          id: `traj-${newId}`,
          concept: title,
          source: 'wandering',
          wanderingCount: 1,
          canvasCount: 0,
          recentAction: `语音口述新建桌面线程「${title}」`,
          targetWanderingId: newId,
        },
        ...prev,
      ]);
      window.setTimeout(() => pulseItem(newId), 160);
      return newId;
    },
    [items.length, pulseItem]
  );

  const handleVoiceGridGoalOrThread = useCallback(
    (kind: 'create-goal' | 'open-cafe', userText: string) => {
      if (kind === 'create-goal') {
        setVoiceGoalNote('两周后在马德里咖啡馆自然完成 B1 点单对话？');
        showGlobalToast(`已根据语音「${userText}」更新两周目标焦距`);
      } else {
        setFilterMode('all');
        setWorkspaceEntry(null);
        setActiveView('wandering');
        setCafeStageOpen(true);
        showGlobalToast('已启动 Café español 语音点单情境线程');
      }
    },
    [showGlobalToast]
  );

  const voiceCanvasContext = useMemo<VoiceCanvasContextSnapshot>(() => {
    const selectedNode =
      (selectedCanvasNodeId &&
        canvasNodes.find((n) => n.id === selectedCanvasNodeId)) ||
      canvasNodes.find((n) => n.id === 'cn-abstract-now') ||
      canvasNodes[0] ||
      null;
    const primaryEdge =
      (selectedNode &&
        canvasEdges.find(
          (e) => e.sourceId === selectedNode.id || e.targetId === selectedNode.id
        )) ||
      canvasEdges.find((e) => e.id === 'ce-eigen-abstract') ||
      canvasEdges[0] ||
      null;
    const peerId = primaryEdge
      ? primaryEdge.sourceId === selectedNode?.id
        ? primaryEdge.targetId
        : primaryEdge.sourceId
      : undefined;
    const peerNodeTitle = peerId
      ? canvasNodes.find((n) => n.id === peerId)?.title
      : undefined;
    const shift =
      (selectedNode &&
        CANVAS_COGNITIVE_SHIFTS.find((cs) => cs.nodeId === selectedNode.id)) ||
      CANVAS_COGNITIVE_SHIFTS[0] ||
      null;

    return {
      selectedNode,
      primaryEdge,
      peerNodeTitle,
      cognitiveShift: shift
        ? {
            thenLabel: shift.thenLabel,
            thenQuote: shift.thenQuote,
            nowLabel: shift.nowLabel,
            nowQuote: shift.nowQuote,
            sourceNote: shift.sourceNote,
          }
        : null,
    };
  }, [selectedCanvasNodeId, canvasNodes, canvasEdges]);

  const dimmedIds = useMemo(() => {
    const set = new Set<string>();
    items.forEach((item) => {
      let match = true;
      if (filterMode === 'glass-only' && item.materialLayer !== 'liquid-glass') {
        match = false;
      }
      if (
        filterMode === 'priority' &&
        item.kind !== 'course-session' &&
        item.kind !== 'glass-folder' &&
        item.kind !== 'glass-file'
      ) {
        match = false;
      }
      if (!match) set.add(item.id);
    });
    return set;
  }, [items, filterMode]);

  const allSpaceFiles = useMemo<SpaceFileItem[]>(() => {
    const vaultFileItems: SpaceFileItem[] = noteVault.map((note) => {
      const bytesKb = Math.max(
        1.1,
        Number((new Blob([note.content]).size / 1024).toFixed(1))
      );
      const firstLine = note.content
        .split('\n')
        .map((l) => l.trim())
        .find((l) => l && !l.startsWith('#') && !l.startsWith('```'));
      return {
        id: `sf-vault-${note.id}`,
        name: `${note.title}.md`,
        format: 'markdown',
        extension: 'md',
        sizeLabel: `${bytesKb} KB · ${countNoteWords(note.content)} 字`,
        updatedAt: note.updatedAt,
        folderLabel: note.folder,
        summary: (firstLine || note.folder).replace(/[\[\]*`>#]/g, '').trim(),
        targetWanderingId: note.linkedWanderingId,
        jumpToCanvas: Boolean(note.syncToCanvas),
        textContent: note.content,
      };
    });

    const vaultNamesLower = new Set(
      vaultFileItems.map((vf) => vf.name.trim().toLowerCase())
    );
    const dedupedInitialFiles = INITIAL_SPACE_FILES.filter(
      (f) => !(f.format === 'markdown' && vaultNamesLower.has(f.name.trim().toLowerCase()))
    );

    const dynamicNotes: SpaceFileItem[] = pdfAnnotations.map((ann) => ({
      id: `sf-ann-${ann.id}`,
      name: `${ann.docLabel} · p.${ann.pageNumber} ${ann.kind === 'sticky-note' ? '便签' : '高亮'}.md`,
      format: 'markdown',
      extension: 'md',
      sizeLabel: '1.2 KB',
      updatedAt: ann.createdAt,
      folderLabel: ann.docLabel,
      summary: ann.noteText || ann.excerpt,
      targetWanderingId: `pdf-frag-${ann.id}`,
      textContent: `# ${ann.docLabel} · 第 ${ann.pageNumber} 页标注\n\n> ${ann.excerpt}\n\n${
        ann.noteText ? `## 我的便签\n${ann.noteText}` : ''
      }`,
    }));

    return [
      ...uploadedSpaceFiles,
      ...vaultFileItems,
      ...dynamicNotes,
      ...dedupedInitialFiles,
    ];
  }, [uploadedSpaceFiles, noteVault, pdfAnnotations]);

  const handleAddUploadedSpaceFiles = useCallback((newFiles: SpaceFileItem[]) => {
    setUploadedSpaceFiles((prev) => [...newFiles, ...prev]);
  }, []);

  const handleOpenFileInNotes = useCallback(
    (file: SpaceFileItem) => {
      if (file.id.startsWith('sf-vault-')) {
        const noteId = file.id.slice('sf-vault-'.length);
        openNoteInNotesView(noteId, {
          returnFrom: 'grid',
          returnLabel: 'Grid 文件库',
        });
        return;
      }
      const cleanTitle = file.name.replace(/\.md$/i, '').trim();
      const matched = noteVault.find(
        (n) => n.title.trim().toLowerCase() === cleanTitle.toLowerCase()
      );
      const noteToOpen =
        matched ||
        handleCreateNote({
          title: cleanTitle,
          folder: file.folderLabel || 'Grid 导入笔记',
          content: file.textContent || `# ${cleanTitle}\n\n${file.summary || ''}\n`,
          silent: true,
        });
      openNoteInNotesView(noteToOpen.id, {
        returnFrom: 'grid',
        returnLabel: 'Grid 文件库',
      });
    },
    [noteVault, handleCreateNote, openNoteInNotesView]
  );

  const handleOpenNoteFromCanvas = useCallback(
    (node: CanvasNode) => {
      const matched =
        (node.sourceNoteId && noteVault.find((n) => n.id === node.sourceNoteId)) ||
        noteVault.find(
          (n) =>
            n.linkedCanvasNodeId === node.id ||
            n.title.trim().toLowerCase() === node.title.trim().toLowerCase()
        );
      const noteToOpen =
        matched ||
        handleCreateNote({
          title: node.title,
          folder: node.domain,
          content: `# ${node.title}\n\n> 源自 Canvas 节点（${node.domain}）\n\n${
            node.excerpt ? `> ${node.excerpt}\n\n` : ''
          }${node.summary || ''}\n`,
          silent: true,
        });
      openNoteInNotesView(noteToOpen.id, {
        returnFrom: 'canvas',
        returnLabel: 'Canvas 画布',
      });
    },
    [noteVault, handleCreateNote, openNoteInNotesView]
  );

  const handleOpenFileInWandering = useCallback(
    (file: SpaceFileItem) => {
      if (file.targetWanderingId && items.some((i) => i.id === file.targetWanderingId)) {
        const matched = items.find((i) => i.id === file.targetWanderingId)!;
        if (file.format === 'pdf') {
          setActiveView('wandering');
          window.setTimeout(() => {
            handleOpenWorkspaceDirect(matched);
          }, 180);
        } else {
          handleNavigateToWandering(matched.id);
        }
        return;
      }

      // Spawn imported Grid file directly onto Wandering desktop as a Liquid Glass or Spark card
      const newCardId = `grid-import-${file.id}`;
      const existing = items.find((i) => i.id === newCardId);
      if (existing) {
        handleNavigateToWandering(existing.id);
        return;
      }

      const newCard: OnboardingItem = {
        id: newCardId,
        kind: file.format === 'pdf' ? 'glass-file' : 'thought-spark',
        materialLayer: file.format === 'pdf' ? 'liquid-glass' : 'topic-surface',
        title: file.name,
        subtitle: file.summary,
        metaLine: `${file.extension.toUpperCase()} · ${file.sizeLabel}`,
        homeX: 520,
        homeY: 220,
        w: 248,
        h: 148,
        mass: 1.0,
        blockBg: file.format === 'pdf' ? 'rgba(255,255,255,0.62)' : '#F7D08A',
        blockText: '#1C1917',
        blockMuted: '#57534E',
        companionPrompt: `围绕你从文件库打开的《${file.name}》，想先梳理核心结构还是直接提问？`,
        activities: ['在 Wandering 中查看', '发起语音探讨', '沉淀至 Canvas'],
      };
      setItems((prev) => [...prev, newCard]);
      handleNavigateToWandering(newCardId);
    },
    [items, handleOpenWorkspaceDirect, handleNavigateToWandering]
  );

  const availableContexts = useMemo<AgentContextRef[]>(() => {
    const wanderingRefs: AgentContextRef[] = items.map((it) => ({
      id: `ctx-w-${it.id}`,
      targetId: it.id,
      sourceView: 'wandering',
      title: it.title,
      subtitle: it.subtitle || it.metaLine,
      snippet: it.quote || it.companionPrompt,
    }));
    const noteRefs: AgentContextRef[] = noteVault.map((n) => ({
      id: `ctx-n-${n.id}`,
      targetId: n.id,
      sourceView: 'notes',
      title: n.title,
      subtitle: `${n.folder} · ${countNoteWords(n.content)} 字`,
      snippet: n.content.slice(0, 140),
    }));
    const gridRefs: AgentContextRef[] = allSpaceFiles.map((f) => ({
      id: `ctx-g-${f.id}`,
      targetId: f.id,
      sourceView: 'grid',
      title: f.name,
      subtitle: `${f.extension.toUpperCase()} · ${f.folderLabel}`,
      snippet: f.summary,
    }));
    const canvasRefs: AgentContextRef[] = canvasNodes.map((n) => ({
      id: `ctx-c-${n.id}`,
      targetId: n.id,
      sourceView: 'canvas',
      title: n.title,
      subtitle: `${n.domain} · ${n.timeLabel}`,
      snippet: n.excerpt || n.summary,
    }));
    return [...noteRefs, ...wanderingRefs, ...gridRefs, ...canvasRefs];
  }, [items, noteVault, allSpaceFiles, canvasNodes]);

  const autoActiveContext = useMemo<AgentContextRef | null>(() => {
    if (workspaceEntry) {
      return {
        id: `auto-ws-${workspaceEntry.item.id}`,
        targetId: workspaceEntry.item.id,
        sourceView: 'pdf',
        title: voiceWorkspaceCtx.topicTitle || workspaceEntry.item.title,
        subtitle: '当前 PDF 阅读工作区',
        snippet: voiceWorkspaceCtx.documentExcerpt.slice(0, 180) || workspaceEntry.item.subtitle,
      };
    }
    if (activeView === 'notes') {
      const note = vaultIndex.byId.get(activeNoteId) || noteVault[0];
      if (note) {
        return {
          id: `auto-n-${note.id}`,
          targetId: note.id,
          sourceView: 'notes',
          title: note.title,
          subtitle: `${note.folder} · ${countNoteWords(note.content)} 字`,
          snippet: note.content.slice(0, 220),
        };
      }
    }
    if (activeView === 'wandering' && selectedId) {
      const card = items.find((i) => i.id === selectedId);
      if (card) {
        return {
          id: `auto-w-${card.id}`,
          targetId: card.id,
          sourceView: 'wandering',
          title: card.title,
          subtitle: card.metaLine,
          snippet: card.quote || card.subtitle,
        };
      }
    }
    if (activeView === 'grid') {
      if (activeGridFile) {
        return {
          id: `auto-g-${activeGridFile.id}`,
          targetId: activeGridFile.id,
          sourceView: 'grid',
          title: activeGridFile.name,
          subtitle: `${activeGridFile.extension.toUpperCase()} · ${activeGridFile.folderLabel}`,
          snippet: activeGridFile.summary,
        };
      }
      const modeTitle =
        gridOrientation === 'goal'
          ? 'Goal 目标推进概览'
          : gridOrientation === 'explore'
            ? 'Explore 探索激发视图'
            : gridOrientation === 'reflect'
              ? 'Reflect 认知反思视图'
              : 'Space 全部多格式文件库';
      return {
        id: `auto-grid-${gridOrientation}`,
        targetId: `grid-${gridOrientation}`,
        sourceView: 'grid',
        title: modeTitle,
        subtitle: 'Grid View 当前视角',
        snippet: `当前共管理 ${allSpaceFiles.length} 份学习文件与 ${trajectory.length} 条周轨迹。`,
      };
    }
    if (activeView === 'canvas') {
      if (selectedCanvasNodeId) {
        const node = canvasNodes.find((n) => n.id === selectedCanvasNodeId);
        if (node) {
          return {
            id: `auto-c-${node.id}`,
            targetId: node.id,
            sourceView: 'canvas',
            title: node.title,
            subtitle: `${node.domain} · ${node.timeLabel}`,
            snippet: node.excerpt || node.summary,
          };
        }
      }
      return {
        id: 'auto-canvas-overview',
        targetId: 'canvas-overview',
        sourceView: 'canvas',
        title: `Canvas 图谱（${canvasNodes.length} 节点 · ${canvasEdges.length} 连线）`,
        subtitle: '跨领域认知演化画布',
      };
    }
    return null;
  }, [
    workspaceEntry,
    voiceWorkspaceCtx.topicTitle,
    voiceWorkspaceCtx.documentExcerpt,
    activeView,
    vaultIndex.byId,
    activeNoteId,
    noteVault,
    selectedId,
    items,
    activeGridFile,
    gridOrientation,
    allSpaceFiles.length,
    trajectory.length,
    selectedCanvasNodeId,
    canvasNodes,
    canvasEdges.length,
  ]);

  const handleTogglePinContext = useCallback((ctx: AgentContextRef) => {
    setPinnedContexts((prev) =>
      prev.some((c) => c.id === ctx.id)
        ? prev.filter((c) => c.id !== ctx.id)
        : [...prev, ctx]
    );
  }, []);

  // Sync completed voice turns into unified editorial stream
  const syncedVoiceIdRef = useRef<string | null>(null);
  useEffect(() => {
    if (!latestVoiceTurn || latestVoiceTurn.id === syncedVoiceIdRef.current) {
      return;
    }
    syncedVoiceIdRef.current = latestVoiceTurn.id;
    const nowLabel = new Date().toLocaleTimeString('zh-CN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
    setAgentMessages((prev) => [
      ...prev,
      {
        id: `voice-u-${latestVoiceTurn.id}`,
        role: 'user',
        text: latestVoiceTurn.userText,
        timestamp: nowLabel,
        excerpt: latestVoiceTurn.excerpt?.text,
        isVoiceTurn: true,
      },
      {
        id: `voice-a-${latestVoiceTurn.id}`,
        role: 'companion',
        text: latestVoiceTurn.assistantText,
        timestamp: nowLabel,
        personaLabel: 'Rym · 语音',
        isVoiceTurn: true,
        crystallizeSuggestion: {
          title:
            latestVoiceTurn.assistantText.length > 16
              ? `${latestVoiceTurn.assistantText.slice(0, 16)}…`
              : latestVoiceTurn.assistantText,
          summary: '源自实时语音对话的瞬时洞察，可沉淀为桌面或画布节点。',
          domain: inferCanvasDomain(latestVoiceTurn.assistantText),
          color: 'amber',
          actionHint: '语音转写沉淀',
        },
      },
    ]);
  }, [latestVoiceTurn, inferCanvasDomain]);

  // Keyboard shortcuts: Cmd/Ctrl + K (Command Palette), Cmd/Ctrl + J (Global Agent Drawer)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandPaletteOpen((v) => !v);
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'j') {
        e.preventDefault();
        if (!workspaceEntry && !artifactWorkspaceEntry) {
          setAgentDrawerOpen((v) => !v);
        }
      } else if (
        e.key === 'Escape' &&
        agentDrawerOpen &&
        !workspaceEntry &&
        !artifactWorkspaceEntry &&
        !commandPaletteOpen
      ) {
        const tag = (document.activeElement?.tagName || '').toLowerCase();
        if (tag !== 'input' && tag !== 'textarea') {
          setAgentDrawerOpen(false);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [agentDrawerOpen, workspaceEntry, artifactWorkspaceEntry, commandPaletteOpen]);

  const handleSendAgentMessage = useCallback(
    async (
      overridePrompt?: string,
      overrideExcerpt?: string,
      overrideDocContext?: { title: string; excerpt: string }
    ) => {
      const cleanPrompt = (overridePrompt ?? agentInputText).trim();
      const excerptToSend = (overrideExcerpt ?? quotedExcerpt ?? '').trim();
      if (!cleanPrompt && !excerptToSend) return;
      if (agentLoading) return;

      const attachedContexts: AgentContextRef[] = [];
      if (autoActiveContext && autoContextIncluded) {
        attachedContexts.push(autoActiveContext);
      }
      for (const p of pinnedContexts) {
        if (!attachedContexts.some((c) => c.targetId === p.targetId)) {
          attachedContexts.push(p);
        }
      }

      const nowLabel = new Date().toLocaleTimeString('zh-CN', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      });

      const userMsg: AgentMessage = {
        id: `agent-u-${Date.now()}`,
        role: 'user',
        text: cleanPrompt || '请结合我附带的上下文进行梳理。',
        timestamp: nowLabel,
        excerpt: excerptToSend || undefined,
        attachedContexts:
          attachedContexts.length > 0 ? attachedContexts : undefined,
      };

      const nextHistory = [...agentMessages, userMsg];
      setAgentMessages(nextHistory);
      if (!overridePrompt) setAgentInputText('');
      if (!overrideExcerpt) setQuotedExcerpt(null);
      setAgentLoading(true);
      setAgentError(null);
      lastFailedPromptRef.current = {
        prompt: cleanPrompt,
        excerpt: excerptToSend,
        docCtx: overrideDocContext,
      };

      const spaceOverview = `Wandering 卡片(${items.length}): ${items
        .slice(0, 5)
        .map((i) => i.title)
        .join('、')}; Canvas 节点(${canvasNodes.length}): ${canvasNodes
        .slice(0, 5)
        .map((n) => n.title)
        .join('、')}`;

      try {
        const res = await fetch('/api/agent/converse', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            activeView,
            userPrompt: cleanPrompt,
            personaMode: agentPersona,
            agentTone,
            selectedExcerpt: excerptToSend,
            documentExcerpt:
              overrideDocContext?.excerpt || voiceWorkspaceCtx.documentExcerpt,
            topicTitle:
              overrideDocContext?.title || voiceWorkspaceCtx.topicTitle,
            attachedContexts,
            spaceOverview,
            recentMessages: nextHistory.map((m) => ({
              role: m.role,
              text: m.text,
            })),
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data?.error || `请求失败 (${res.status})`);
        }

        const personaLabel =
          RYM_PERSONAS.find((p) => p.id === agentPersona)?.label || 'Rym';
        const replyTime = new Date().toLocaleTimeString('zh-CN', {
          hour: '2-digit',
          minute: '2-digit',
          hour12: false,
        });

        setAgentMessages((prev) => [
          ...prev,
          {
            id: `agent-a-${Date.now()}`,
            role: 'companion',
            text: data.reply,
            timestamp: replyTime,
            personaLabel,
            citations: data.citations || [],
            crystallizeSuggestion: data.crystallizeSuggestion,
            followUpPrompts: data.followUpPrompts || [],
          },
        ]);
        lastFailedPromptRef.current = null;
      } catch (err: unknown) {
        setAgentError(
          err instanceof Error ? err.message : 'Global Agent 暂时不可用'
        );
      } finally {
        setAgentLoading(false);
      }
    },
    [
      agentInputText,
      quotedExcerpt,
      agentLoading,
      autoActiveContext,
      autoContextIncluded,
      pinnedContexts,
      agentMessages,
      items,
      canvasNodes,
      activeView,
      agentPersona,
      agentTone,
      voiceWorkspaceCtx.documentExcerpt,
      voiceWorkspaceCtx.topicTitle,
    ]
  );

  const handleRetryAgentMessage = useCallback(() => {
    const failed = lastFailedPromptRef.current;
    if (!failed) return;
    handleSendAgentMessage(failed.prompt, failed.excerpt, failed.docCtx);
  }, [handleSendAgentMessage]);

  const handleLoadRecentThread = useCallback((docId?: string) => {
    if (docId) {
      const doc = PDF_CATALOG.find((d) => d.id === docId);
      if (doc) {
        const mapped: AgentMessage[] = doc.recentConversation.messages.map(
          (m, idx) => ({
            id: `recent-doc-${docId}-${idx}`,
            role: m.role,
            text: m.text,
            timestamp: doc.recentConversation.timeAgo,
            personaLabel: m.role === 'companion' ? 'Rym' : undefined,
            excerpt: m.excerpt,
            crystallizeSuggestion:
              m.role === 'companion'
                ? {
                    title: doc.recentConversation.title,
                    summary: `整理自《${doc.shortLabel}》的近期研讨`,
                    domain: inferCanvasDomain(doc.title),
                    color: 'amber',
                    actionHint: '历史线程精华',
                  }
                : undefined,
          })
        );
        setAgentMessages(mapped);
        setAgentError(null);
        return;
      }
    }
    setAgentMessages(RECENT_GLOBAL_THREAD);
    setAgentError(null);
  }, [inferCanvasDomain]);

  const handleResetAgentThread = useCallback(() => {
    setAgentMessages([]);
    setAgentError(null);
  }, []);

  const handleCrystallizeMessageToWandering = useCallback(
    (messageId: string, suggestion: AgentCrystallizeSuggestion) => {
      const palette =
        ANNOTATION_PALETTE[suggestion.color] || ANNOTATION_PALETTE.amber;
      const newCardId = `agent-wand-${Date.now()}-${Math.random()
        .toString(36)
        .slice(2, 5)}`;

      const slotIndex = items.length;
      const col = slotIndex % 3;
      const row = Math.floor(slotIndex / 3) % 3;

      const card: OnboardingItem = {
        id: newCardId,
        kind: 'thought-spark',
        materialLayer: 'topic-surface',
        title: suggestion.title,
        subtitle: suggestion.summary || '来自 Global Agent 对话流的一键沉淀',
        metaLine: `Agent 沉淀 · ${suggestion.domain}`,
        homeX: 520 + col * 145,
        homeY: 96 + row * 145,
        w: 236,
        h: 146,
        mass: 0.9,
        blockBg: palette.bg,
        blockText: palette.text,
        blockMuted: palette.muted,
        companionPrompt: `围绕我们沉淀下来的「${suggestion.title}」，下一步你想拖近哪份资料展开对比？`,
        activities: ['拖近资料建立关联', '继续向 Rym 追问', '沉淀为 Canvas 节点'],
      };

      setItems((prev) => [...prev, card]);
      setAgentMessages((prev) =>
        prev.map((m) =>
          m.id === messageId ? { ...m, savedToWanderingId: newCardId } : m
        )
      );
      setTrajectory((prev) => [
        {
          id: `traj-${newCardId}`,
          concept: suggestion.title,
          source: 'wandering',
          wanderingCount: 1,
          canvasCount: 0,
          recentAction: `从 Global Agent 对话一键投放「${suggestion.title}」至 Wandering 桌面`,
          targetWanderingId: newCardId,
        },
        ...prev,
      ]);

      if (activeView === 'wandering' && !workspaceEntry) {
        window.setTimeout(() => pulseItem(newCardId), 160);
      } else {
        pendingPulseIdsRef.current = [...pendingPulseIdsRef.current, newCardId];
      }
      showGlobalToast(`已投入 Wandering 桌面：「${suggestion.title}」`);
    },
    [items.length, activeView, workspaceEntry, pulseItem, showGlobalToast]
  );

  const handleCrystallizeMessageToCanvas = useCallback(
    (messageId: string, suggestion: AgentCrystallizeSuggestion) => {
      const nodeId = `cn-agent-msg-${Date.now()}-${Math.random()
        .toString(36)
        .slice(2, 5)}`;

      setCanvasNodes((prev) => {
        const pos = computeNextCanvasPosition(prev);
        return [
          ...prev,
          {
            id: nodeId,
            title: suggestion.title,
            summary: suggestion.summary || '从 Global Agent 对话流一键沉淀的概念节点',
            domain: suggestion.domain,
            origin: 'agent-crystallize',
            timelineStage: 3,
            timeLabel: '刚刚 · Agent',
            x: pos.x,
            y: pos.y,
            color: suggestion.color,
            isNew: true,
          },
        ];
      });

      setAgentMessages((prev) =>
        prev.map((m) =>
          m.id === messageId ? { ...m, savedToCanvasNodeId: nodeId } : m
        )
      );
      setTrajectory((prev) => [
        {
          id: `traj-${nodeId}`,
          concept: suggestion.title,
          source: 'canvas',
          wanderingCount: 0,
          canvasCount: 1,
          recentAction: `从 Global Agent 对话沉淀节点「${suggestion.title}」至 Canvas`,
          targetWanderingId: items[0]?.id || 'item-file-ream',
        },
        ...prev,
      ]);
      showGlobalToast(`已收入 Canvas 画布：「${suggestion.title}」`);
    },
    [items, showGlobalToast]
  );

  const handleJumpToSource = useCallback(
    (sourceView: ContextSourceView, refId: string, snippet?: string) => {
      const wasInWorkspace = Boolean(workspaceEntry);
      const drawerVisibleAfterJump = wasInWorkspace ? true : agentDrawerOpen;

      if (sourceView === 'notes') {
        if (wasInWorkspace) setAgentDrawerOpen(true);
        const matchedNote =
          vaultIndex.byId.get(refId) ||
          noteVault.find((n) => n.title.toLowerCase() === refId.toLowerCase()) ||
          noteVault[0];
        if (matchedNote) {
          openNoteInNotesView(matchedNote.id, { snippet });
          showGlobalToast(`已在 Notes 高亮定位：「${matchedNote.title}」`);
        }
        return;
      }

      if (sourceView === 'canvas') {
        setWorkspaceEntry(null);
        if (wasInWorkspace) setAgentDrawerOpen(true);
        setSelectedCanvasNodeId(refId);
        setActiveView('canvas');
        triggerProvenanceHighlight('canvas', refId, snippet);
        const targetNode = canvasNodes.find((n) => n.id === refId);
        showGlobalToast(
          `已在 Canvas 高亮定位：「${targetNode?.title || '原始认知节点'}」`
        );
        return;
      }

      if (sourceView === 'grid') {
        setWorkspaceEntry(null);
        setGridOnboardingOpen(false);
        if (wasInWorkspace) setAgentDrawerOpen(true);
        if (allSpaceFiles.some((f) => f.id === refId)) {
          setGridOrientation('files');
          setFocusGridFileId(refId);
        }
        setActiveView('grid');
        triggerProvenanceHighlight('grid', refId, snippet);
        return;
      }

      if (sourceView === 'pdf') {
        const matchedItem =
          items.find((i) => i.sourceDocId === refId || i.id === refId) ||
          items.find((i) => i.id === 'item-file-ream');
        setActiveView('wandering');
        if (matchedItem) {
          handleOpenWorkspaceDirect(matchedItem);
        }
        return;
      }

      // wandering desktop (including child files nested inside glass folders)
      setWorkspaceEntry(null);
      if (wasInWorkspace) setAgentDrawerOpen(true);
      let targetItem = items.find((i) => i.id === refId);
      let folderToExpand: string | null = null;
      if (!targetItem) {
        const parentFolder = items.find((i) =>
          i.childrenFiles?.some((f) => f.id === refId)
        );
        if (parentFolder) {
          targetItem = parentFolder;
          folderToExpand = parentFolder.id;
        }
      }

      if (targetItem) {
        const targetId = targetItem.id;
        setFilterMode('all');
        setExpandedFolderId(folderToExpand);
        setSelectedId(targetId);
        setActiveView('wandering');
        triggerProvenanceHighlight('wandering', targetId, snippet);
        window.setTimeout(() => {
          pulseItem(targetId, drawerVisibleAfterJump ? 440 : 0);
        }, 240);
        showGlobalToast(`已在桌面高亮溯源：「${targetItem.title}」`);
      } else {
        setActiveView('wandering');
      }
    },
    [
      workspaceEntry,
      agentDrawerOpen,
      vaultIndex.byId,
      noteVault,
      openNoteInNotesView,
      canvasNodes,
      allSpaceFiles,
      items,
      handleOpenWorkspaceDirect,
      pulseItem,
      showGlobalToast,
      triggerProvenanceHighlight,
    ]
  );

  // Keep live snapshot fresh for instant zero-TDZ Grid Orientation recommendations
  gridInferenceSnapshotRef.current = {
    activeView,
    agentMessages,
    selectedCanvasNodeId,
    canvasNodes,
    spaceFiles: allSpaceFiles,
    activeNoteTitle: vaultIndex.byId.get(activeNoteId)?.title || null,
    wanderingCardTitle:
      (selectedId ? items.find((i) => i.id === selectedId)?.title : null) || null,
    gridOrientation,
  };

  return (
    <div className="h-screen w-screen flex studio-ambient-bg overflow-hidden text-stone-900 dark:text-zinc-100">
      {/* Persistent Slim Left Rail */}
      <LeftRail
        activeView={activeView}
        onChangeView={handleViewChange}
        onToggleFilter={setFilterMode}
        onOpenCommandPalette={() => setCommandPaletteOpen(true)}
        onToggleAgentDrawer={() => {
          if (workspaceEntry || artifactWorkspaceEntry) {
            setWorkspaceEntry(null);
            setArtifactWorkspaceEntry(null);
            setAgentDrawerOpen(true);
          } else {
            setAgentDrawerOpen((v) => !v);
          }
        }}
        onOpenAgentPage={() => {
          setWorkspaceEntry(null);
          setArtifactWorkspaceEntry(null);
          setAgentDrawerOpen(false);
          handleViewChange('agent');
        }}
        onOpenArtifactWorkspace={() => {
          setWorkspaceEntry(null);
          setArtifactWorkspaceEntry({ initialArtifactId: 'art-paper-pdf' });
        }}
        onTidyDesktop={() => {
          setExpandedFolderId(null);
          triggerTidyArrange();
        }}
        onQuickSwitchNote={() =>
          window.dispatchEvent(
            new KeyboardEvent('keydown', { key: 'o', metaKey: true })
          )
        }
        agentTone={agentTone}
        onChangeAgentTone={setAgentTone}
        scheme={scheme}
        onChangeScheme={setScheme}
        theme={theme}
        onChangeTheme={setTheme}
      />

      {/* Main Learn Space Column */}
      <div className="flex-1 h-full flex flex-col min-w-0 relative">
        {/* Spatial View Stage */}
        <main
          ref={stageRef}
          onClick={(e) => {
            if (e.target === stageRef.current) {
              setSelectedId(null);
              setExpandedFolderId(null);
            }
          }}
          className="relative flex-1 w-full h-full overflow-hidden"
        >

          <AnimatePresence mode="wait">
            {activeView === 'wandering' ? (
              <motion.div
                key="view-wandering"
                initial={{ opacity: 0, scale: 0.985 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.985 }}
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                className="absolute inset-0"
                onClick={(e) => {
                  if (e.target === e.currentTarget) {
                    setSelectedId(null);
                    setExpandedFolderId(null);
                  }
                }}
              >
                {/* Active filter notice if user enabled Rail filter */}
                {filterMode !== 'all' && (
                  <div className="absolute top-4 left-6 z-30 flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/88 dark:bg-[#111115]/92 backdrop-blur-md border border-stone-900/10 dark:border-white/[0.1] text-xs text-stone-700 dark:text-zinc-300 shadow-sm">
                    <span>
                      {filterMode === 'glass-only'
                        ? '已聚焦：Liquid Glass 文件与文件夹'
                        : '已聚焦：课程焦点与资料层'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setFilterMode('all')}
                      className="text-stone-900 dark:text-[#F3F2EE] font-semibold hover:underline"
                    >
                      显示全部
                    </button>
                  </div>
                )}

                {/* Physics-Driven Learning Objects (8 Types across Liquid Glass + Topic Surface) */}
                {items.map((item) => {
                  const isHighlightedCard =
                    (provenanceHighlight?.view === 'wandering' &&
                      provenanceHighlight.targetId === item.id) ||
                    activeVoiceCue?.targetId === item.id;
                  return (
                    <OnboardingCard
                      key={item.id}
                      item={item}
                      scheme={scheme}
                      theme={theme}
                      isSelected={selectedId === item.id}
                      isDragging={draggingId === item.id}
                      isDimmed={dimmedIds.has(item.id)}
                      isFolderExpanded={expandedFolderId === item.id}
                      isProvenanceHighlighted={isHighlightedCard}
                      highlightSnippet={
                        activeVoiceCue?.targetId === item.id
                          ? activeVoiceCue.label
                          : isHighlightedCard
                            ? provenanceHighlight?.snippet
                            : undefined
                      }
                      registerRef={registerCardRef}
                      onPointerEnter={handlePointerEnter}
                      onPointerLeave={handlePointerLeave}
                      onPointerDown={handlePointerDown}
                      onPointerMove={handlePointerMove}
                      onPointerUp={handlePointerUp}
                      onToggleFolder={(folderId) => {
                        setSelectedId(folderId);
                        setExpandedFolderId((prev) =>
                          prev === folderId ? null : folderId
                        );
                      }}
                      onOpenWorkspace={handleOpenWorkspaceDirect}
                    />
                  );
                })}

                {/* Spatial Anchor: Bottom-Right "在想些什么？" Quick Thought Launcher */}
                <div
                  className={`absolute bottom-6 z-30 flex items-end justify-end transition-all duration-200 ${
                    agentDrawerOpen && !workspaceEntry && !artifactWorkspaceEntry
                      ? 'right-6 md:right-[464px]'
                      : 'right-6'
                  }`}
                >
                  <AnimatePresence mode="wait">
                    {!thoughtOpen ? (
                      <motion.button
                        key="thought-capsule"
                        type="button"
                        initial={{ opacity: 0, scale: 0.92 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.92 }}
                        whileHover={{ scale: 1.03 }}
                        whileTap={{ scale: 0.96 }}
                        onClick={handleOpenThoughtCapture}
                        className="bg-stone-900 dark:bg-[#141419] text-stone-50 rounded-[20px] px-3.5 py-4 shadow-xl hover:bg-stone-800 dark:hover:bg-[#1C1C24] border border-transparent dark:border-white/[0.12] transition-colors flex flex-col items-center gap-2"
                        title="点击记下此刻的灵感，并投入物理桌面"
                      >
                        <Sparkles className="w-4 h-4 text-[#E29578]" />
                        <span
                          className="text-xs font-medium tracking-widest"
                          style={{ writingMode: 'vertical-rl' }}
                        >
                          在想些什么？
                        </span>
                      </motion.button>
                    ) : (
                      <motion.form
                        key="thought-form"
                        onSubmit={handleLaunchThoughtSpark}
                        initial={{ opacity: 0, width: 160, scale: 0.94 }}
                        animate={{ opacity: 1, width: 340, scale: 1 }}
                        exit={{ opacity: 0, width: 160, scale: 0.94 }}
                        transition={{ type: 'spring', stiffness: 380, damping: 28 }}
                        className="bg-stone-900 dark:bg-[#141419] text-white rounded-[22px] p-2.5 pl-4 shadow-2xl flex items-center gap-2 border border-white/15"
                      >
                        <input
                          ref={thoughtInputRef}
                          type="text"
                          value={thoughtText}
                          onChange={(e) => setThoughtText(e.target.value)}
                          placeholder="抛入一个念头，试试碰撞..."
                          className="flex-1 bg-transparent text-xs text-white placeholder:text-stone-400 focus:outline-none min-w-0"
                        />
                        <button
                          type="submit"
                          disabled={!thoughtText.trim()}
                          className="w-8 h-8 rounded-xl bg-[#D97757] text-white flex items-center justify-center hover:bg-[#E28567] disabled:opacity-40 transition-colors shrink-0"
                          title="投放到桌面"
                        >
                          <Send className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setThoughtOpen(false)}
                          className="w-8 h-8 rounded-xl text-stone-400 hover:text-white hover:bg-white/10 flex items-center justify-center transition-colors shrink-0"
                          title="收起"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </motion.form>
                    )}
                  </AnimatePresence>
                </div>

                {/* Full-Viewport Visual Folder Browser Overlay */}
                <AnimatePresence>
                  {expandedFolderId && (() => {
                    const activeFolder = items.find(
                      (i) => i.id === expandedFolderId && i.kind === 'glass-folder'
                    );
                    if (!activeFolder) return null;
                    return (
                      <FolderBrowserView
                        rootFolder={activeFolder}
                        nodes={allFolderNodes}
                        spaceFiles={allSpaceFiles}
                        pdfAnnotations={pdfAnnotations}
                        canvasNodes={canvasNodes}
                        canvasEdges={canvasEdges}
                        onClose={() => setExpandedFolderId(null)}
                        onAddNode={(newNode) => {
                          setUserFolderNodes((prev) => [newNode, ...prev]);
                          if (newNode.kind === 'markdown' && newNode.isUserCreated && !newNode.linkedSpaceFileId) {
                            const title = newNode.name.replace(/\.md$/i, '').trim();
                            handleCreateNote({
                              title,
                              folder: activeFolder.title,
                              content: newNode.textContent || `# ${title}\n\n`,
                              silent: true,
                            });
                          }
                        }}
                        onAddUploadedFiles={handleAddUploadedSpaceFiles}
                        onOpenNoteByNode={(node, folderTitle) => {
                          const cleanTitle = node.name.replace(/\.(md|docx)$/i, '').trim();
                          const matched = noteVault.find(
                            (n) =>
                              (node.linkedNoteId && n.id === node.linkedNoteId) ||
                              n.title.trim().toLowerCase() === cleanTitle.toLowerCase()
                          );
                          const noteToOpen =
                            matched ||
                            handleCreateNote({
                              title: cleanTitle,
                              folder: folderTitle,
                              content:
                                node.textContent ||
                                `# ${cleanTitle}\n\n> 源自资料夹「${folderTitle}」\n\n${
                                  (node.previewLines || []).map((l) => `- ${l}`).join('\n')
                                }\n`,
                              silent: true,
                            });
                          setExpandedFolderId(null);
                          openNoteInNotesView(noteToOpen.id, {
                            returnFrom: 'wandering',
                            returnLabel: activeFolder.title,
                          });
                        }}
                        onOpenPdfByNode={(node, root) => {
                          setExpandedFolderId(null);
                          setArtifactWorkspaceEntry(null);
                          setWorkspaceEntry({
                            item: root,
                            subfile: {
                              id: node.linkedPdfDocId || node.id,
                              name: node.name,
                              meta: node.metaLabel,
                              kindLabel: 'PDF',
                            },
                            rect: getBodyRect(root.id),
                          });
                        }}
                        onOpenCanvasByNode={(node) => {
                          setExpandedFolderId(null);
                          if (node.linkedCanvasNodeId) {
                            setSelectedCanvasNodeId(node.linkedCanvasNodeId);
                          }
                          handleViewChange('canvas');
                        }}
                        onOpenArtifactByNode={(artifactId) => {
                          setExpandedFolderId(null);
                          setWorkspaceEntry(null);
                          setArtifactWorkspaceEntry({ initialArtifactId: artifactId });
                        }}
                        onToast={showGlobalToast}
                      />
                    );
                  })()}
                </AnimatePresence>
              </motion.div>
            ) : activeView === 'grid' ? (
              <motion.div
                key="view-grid"
                initial={{ opacity: 0, scale: 1.015 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 1.015 }}
                transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                className="absolute inset-0"
              >
                <GridView
                  agentTone={agentTone}
                  orientation={gridOrientation}
                  trajectory={trajectory}
                  spaceFiles={allSpaceFiles}
                  pdfAnnotations={pdfAnnotations}
                  canvasNodes={canvasNodes}
                  canvasEdges={canvasEdges}
                  onChangeOrientation={(next) => {
                    setGridOrientation(next);
                    if (next !== 'files') {
                      setActiveGridFile(null);
                      setFocusGridFileId(null);
                    }
                  }}
                  onNavigateToWandering={handleNavigateToWandering}
                  onAddUploadedFiles={handleAddUploadedSpaceFiles}
                  onOpenFileInWandering={handleOpenFileInWandering}
                  onNavigateToCanvas={(focusNodeId) => {
                    if (focusNodeId) {
                      setSelectedCanvasNodeId(focusNodeId);
                    }
                    handleViewChange('canvas');
                  }}
                  onOpenFileInNotes={handleOpenFileInNotes}
                  onOpenNotes={() => {
                    setNoteReturnView('grid');
                    handleViewChange('notes');
                  }}
                  onOpenArtifactWorkspace={() => {
                    setActiveView('wandering');
                    setWorkspaceEntry(null);
                    setArtifactWorkspaceEntry({ initialArtifactId: 'art-paper-pdf' });
                  }}
                  onOpenLiquidGlassMaterials={() => {
                    setFilterMode('glass-only');
                    handleViewChange('wandering');
                  }}
                  focusFileId={focusGridFileId}
                  onActiveFileChange={setActiveGridFile}
                  voiceCueTargetId={activeVoiceCue?.targetId || null}
                  voiceCapacityCue={voiceCapacityCue}
                  voiceGoalNote={voiceGoalNote}
                />
                <GridOrientationOnboarding
                  open={gridOnboardingOpen}
                  nonce={gridOnboardingNonce}
                  recommendation={gridOnboardingRec}
                  selectedOrientation={gridOrientation}
                  onSelectOrientation={(next) => {
                    setGridOrientation(next);
                    if (next !== 'files') {
                      setActiveGridFile(null);
                      setFocusGridFileId(null);
                    }
                  }}
                  onEnter={() => setGridOnboardingOpen(false)}
                />
              </motion.div>
            ) : activeView === 'notes' ? (
              <motion.div
                key="view-notes"
                initial={{ opacity: 0, scale: 0.99 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.99 }}
                transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                className="absolute inset-0"
              >
                <NotesView
                  notes={noteVault}
                  vaultIndex={vaultIndex}
                  activeNoteId={activeNoteId}
                  diveSignal={noteDiveSignal}
                  rightDrawerOpen={agentDrawerOpen && !workspaceEntry && !artifactWorkspaceEntry}
                  onActiveNoteChange={setActiveNoteId}
                  onUpdateContent={handleUpdateNoteContent}
                  onRenameNote={handleRenameNote}
                  onCreateNote={handleCreateNote}
                  onToggleCanvasSync={handleToggleNoteCanvasSync}
                  onConvertUnlinkedMention={handleConvertUnlinkedMention}
                  onOpenInCanvas={handleOpenNoteInCanvas}
                  onReturnFromDive={
                    noteReturnView
                      ? () => {
                          setActiveView(noteReturnView);
                          setNoteReturnView(null);
                        }
                      : undefined
                  }
                />
              </motion.div>
            ) : activeView === 'agent' ? (
              <motion.div
                key="view-agent"
                initial={{ opacity: 0, scale: 0.99 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.99 }}
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                className="absolute inset-0"
              >
                <GlobalAgentPage
                  messages={agentMessages}
                  inputText={agentInputText}
                  onChangeInput={setAgentInputText}
                  onSend={(overridePrompt) => handleSendAgentMessage(overridePrompt)}
                  onRetryLast={handleRetryAgentMessage}
                  loading={agentLoading}
                  error={agentError}
                  personaMode={agentPersona}
                  onChangePersonaMode={setAgentPersona}
                  autoContext={autoActiveContext}
                  autoContextIncluded={autoContextIncluded}
                  onToggleAutoContext={() => setAutoContextIncluded((v) => !v)}
                  pinnedContexts={pinnedContexts}
                  onTogglePinContext={handleTogglePinContext}
                  availableContexts={availableContexts}
                  quotedExcerpt={quotedExcerpt}
                  onClearQuotedExcerpt={() => setQuotedExcerpt(null)}
                  onLoadRecent={() => handleLoadRecentThread()}
                  onResetThread={handleResetAgentThread}
                  onCrystallizeToWandering={handleCrystallizeMessageToWandering}
                  onCrystallizeToCanvas={handleCrystallizeMessageToCanvas}
                  onJumpToSource={handleJumpToSource}
                  spaceFiles={allSpaceFiles}
                  canvasNodes={canvasNodes}
                  notes={noteVault}
                  onBrowseGrid={() => handleViewChange('grid')}
                  onBrowseCanvas={() => handleViewChange('canvas')}
                  onOpenNote={(noteId) => {
                    setActiveNoteId(noteId);
                    handleViewChange('notes');
                  }}
                  onOpenCanvasNode={(nodeId) => {
                    setSelectedCanvasNodeId(nodeId);
                    handleViewChange('canvas');
                  }}
                />
              </motion.div>
            ) : (
              <motion.div
                key="view-canvas"
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.96 }}
                transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                className="absolute inset-0"
              >
                <CanvasView
                  nodes={canvasNodes}
                  edges={canvasEdges}
                  agentTone={agentTone}
                  theme={theme}
                  onJumpToWandering={handleJumpToWanderingFromCanvas}
                  onOpenNoteFromCanvas={handleOpenNoteFromCanvas}
                  selectedNodeId={selectedCanvasNodeId}
                  onSelectNode={setSelectedCanvasNodeId}
                  rightDrawerOpen={agentDrawerOpen && !workspaceEntry && !artifactWorkspaceEntry}
                  focusHighlight={
                    provenanceHighlight?.view === 'canvas'
                      ? {
                          nodeId: provenanceHighlight.targetId,
                          snippet: provenanceHighlight.snippet,
                          nonce: provenanceHighlight.nonce,
                        }
                      : null
                  }
                  voiceCueTargetId={activeVoiceCue?.targetId || null}
                  voiceFocusSignal={canvasVoiceFocusSignal}
                />
              </motion.div>
            )}
          </AnimatePresence>

          {/* Double-Click Zoom Dive: Full Wandering Active Workspace inside Stage */}
          <AnimatePresence>
            {activeView === 'wandering' && workspaceEntry && (
              <WanderingWorkspace
                key={`${workspaceEntry.item.id}-${workspaceEntry.subfile?.id || 'main'}`}
                item={workspaceEntry.item}
                subfile={workspaceEntry.subfile}
                originRect={workspaceEntry.rect}
                scheme={scheme}
                agentTone={agentTone}
                annotations={pdfAnnotations}
                onAddAnnotation={handleAddPdfAnnotation}
                onUpdateAnnotation={handleUpdatePdfAnnotation}
                onDeleteAnnotation={handleDeletePdfAnnotation}
                onClose={() => {
                  setWorkspaceEntry(null);
                  setVoiceBoundExcerpt(null);
                  setVoiceWorkspaceCtx({
                    topicTitle: 'Wandering Onboarding 空间桌面',
                    documentExcerpt: '',
                    splitMode: 'split',
                  });
                  const toPulse = [...pendingPulseIdsRef.current];
                  pendingPulseIdsRef.current = [];
                  if (toPulse.length > 0) {
                    window.setTimeout(() => {
                      toPulse.forEach((fid) => pulseItem(fid));
                    }, 240);
                  }
                }}
                onCrystallizeToCanvas={handleCrystallizeToCanvas}
                onVoiceContextChange={setVoiceWorkspaceCtx}
                onPdfSelectionChange={setVoiceBoundExcerpt}
                agentMessages={agentMessages}
                agentInputText={agentInputText}
                onChangeAgentInput={setAgentInputText}
                onSendAgentMessage={handleSendAgentMessage}
                onRetryAgentMessage={handleRetryAgentMessage}
                agentLoading={agentLoading}
                agentError={agentError}
                personaMode={agentPersona}
                onChangePersonaMode={setAgentPersona}
                autoContext={autoActiveContext}
                autoContextIncluded={autoContextIncluded}
                onToggleAutoContext={() => setAutoContextIncluded((v) => !v)}
                pinnedContexts={pinnedContexts}
                onTogglePinContext={handleTogglePinContext}
                availableContexts={availableContexts}
                quotedExcerpt={quotedExcerpt}
                onChangeQuotedExcerpt={setQuotedExcerpt}
                onLoadRecentThread={handleLoadRecentThread}
                onResetAgentThread={handleResetAgentThread}
                onCrystallizeMessageToWandering={
                  handleCrystallizeMessageToWandering
                }
                onCrystallizeMessageToCanvas={handleCrystallizeMessageToCanvas}
                onJumpToSource={handleJumpToSource}
              />
            )}
          </AnimatePresence>

          {/* Research Space Artifact Workspace Overlay */}
          <AnimatePresence>
            {activeView === 'wandering' && artifactWorkspaceEntry && (
              <ArtifactWorkspace
                initialArtifactId={artifactWorkspaceEntry.initialArtifactId}
                onClose={() => setArtifactWorkspaceEntry(null)}
                onOpenCommandPalette={() => setCommandPaletteOpen(true)}
                onNotify={showGlobalToast}
              />
            )}
          </AnimatePresence>

          {/* Global Cross-View Liquid Glass Right Drawer (Wandering / Grid / Canvas) */}
          <GlobalAgentDrawer
            open={
              agentDrawerOpen &&
              !workspaceEntry &&
              !artifactWorkspaceEntry &&
              activeView !== 'agent'
            }
            activeView={activeView}
            messages={agentMessages}
            inputText={agentInputText}
            onChangeInput={setAgentInputText}
            onSend={(overridePrompt) => handleSendAgentMessage(overridePrompt)}
            onRetryLast={handleRetryAgentMessage}
            loading={agentLoading}
            error={agentError}
            personaMode={agentPersona}
            onChangePersonaMode={setAgentPersona}
            autoContext={autoActiveContext}
            autoContextIncluded={autoContextIncluded}
            onToggleAutoContext={() => setAutoContextIncluded((v) => !v)}
            pinnedContexts={pinnedContexts}
            onTogglePinContext={handleTogglePinContext}
            availableContexts={availableContexts}
            quotedExcerpt={quotedExcerpt}
            onClearQuotedExcerpt={() => setQuotedExcerpt(null)}
            onLoadRecent={() => handleLoadRecentThread()}
            onResetThread={handleResetAgentThread}
            onCrystallizeToWandering={handleCrystallizeMessageToWandering}
            onCrystallizeToCanvas={handleCrystallizeMessageToCanvas}
            onJumpToSource={handleJumpToSource}
            onClose={() => setAgentDrawerOpen(false)}
          />

          {/* Persistent Morphing Liquid Glass Voice System Prototype (Grid Light / Canvas Medium / Wandering Heavy) */}
          <FloatingVoiceCapsule
            enabled={
              activeView !== 'notes' &&
              !artifactWorkspaceEntry &&
              !expandedFolderId &&
              !(activeView === 'grid' && gridOnboardingOpen)
            }
            activeView={activeView}
            gridOrientation={gridOrientation}
            isWorkspaceOpen={Boolean(workspaceEntry)}
            workspaceSplitMode={voiceWorkspaceCtx.splitMode}
            rightDrawerOpen={
              activeView === 'agent' ||
              (agentDrawerOpen && !workspaceEntry && !artifactWorkspaceEntry)
            }
            agentTone={agentTone}
            topicTitle={
              activeView === 'grid'
                ? `Grid View (${gridOrientation})`
                : activeView === 'canvas'
                  ? voiceCanvasContext.selectedNode?.title || 'Canvas 半年认知长卷'
                  : workspaceEntry
                    ? voiceWorkspaceCtx.topicTitle
                    : 'Wandering Onboarding 空间桌面（多文档自由探索）'
            }
            documentExcerpt={
              workspaceEntry
                ? voiceWorkspaceCtx.documentExcerpt
                : items
                    .slice(0, 6)
                    .map((i) => `${i.title}: ${i.subtitle}`)
                    .join(' | ')
            }
            boundExcerpt={voiceBoundExcerpt}
            canvasContext={voiceCanvasContext}
            cafeStageOpen={cafeStageOpen}
            onChangeCafeStageOpen={setCafeStageOpen}
            onActiveCueChange={setActiveVoiceCue}
            onClearBoundExcerpt={() => setVoiceBoundExcerpt(null)}
            onConsumeBoundExcerpt={(consumed) =>
              setVoiceBoundExcerpt((cur) =>
                cur?.text === consumed.text &&
                cur?.pageNumber === consumed.pageNumber
                  ? null
                  : cur
              )
            }
            onVoiceTurnComplete={handleVoiceTurnComplete}
            onAutoCrystallize={handleVoiceAutoCrystallize}
            onUndoCrystallize={handleUndoVoiceCrystallize}
            onCreateWanderingThread={handleVoiceCreateWanderingThread}
            onCreateGridGoalOrThread={handleVoiceGridGoalOrThread}
            onUpdateGridCapacityCue={setVoiceCapacityCue}
            onFocusCanvasTarget={(nodeId, edgeId) =>
              setCanvasVoiceFocusSignal({ nodeId, edgeId, nonce: Date.now() })
            }
          />

          {/* Unified Cross-View Command Palette (⌘K) */}
          <CommandPaletteModal
            open={commandPaletteOpen}
            onClose={() => setCommandPaletteOpen(false)}
            notes={noteVault}
            wanderingItems={items}
            canvasNodes={canvasNodes}
            spaceFiles={allSpaceFiles}
            onSwitchView={handleViewChange}
            onOpenArtifactWorkspace={(artifactId) => {
              setWorkspaceEntry(null);
              setActiveView('wandering');
              setArtifactWorkspaceEntry({
                initialArtifactId: artifactId || 'art-paper-pdf',
              });
            }}
            onOpenNote={(noteId) => {
              setWorkspaceEntry(null);
              setArtifactWorkspaceEntry(null);
              openNoteInNotesView(noteId);
            }}
            onFocusWanderingCard={(itemId) => {
              setWorkspaceEntry(null);
              setArtifactWorkspaceEntry(null);
              handleNavigateToWandering(itemId);
            }}
            onFocusCanvasNode={(nodeId) => {
              setWorkspaceEntry(null);
              setArtifactWorkspaceEntry(null);
              setSelectedCanvasNodeId(nodeId);
              setActiveView('canvas');
            }}
            onFocusGridFile={(fileId) => {
              setWorkspaceEntry(null);
              setArtifactWorkspaceEntry(null);
              setGridOnboardingOpen(false);
              setGridOrientation('files');
              setFocusGridFileId(fileId);
              setActiveView('grid');
            }}
          />

          {/* Global Crystallization Toast */}
          <AnimatePresence>
            {globalToast && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 10 }}
                className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-stone-900 dark:bg-[#16161B] text-white border border-transparent dark:border-white/[0.12] text-xs font-medium shadow-2xl flex items-center gap-2 whitespace-nowrap"
              >
                <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span>{globalToast}</span>
              </motion.div>
            )}
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
