import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, Command, PanelLeft, PanelRight } from 'lucide-react';
import {
  INITIAL_ARTIFACT_RELATIONS,
  INITIAL_ARTIFACT_SPACES,
  INITIAL_ARTIFACTS,
  generateArtifactAgentResponse,
  type ArtifactAgentTurn,
  type ArtifactItem,
  type ArtifactSelectionTarget,
  type ArtifactType,
} from '../../data/artifactWorkspaceData';
import { ArtifactExplorer } from './ArtifactExplorer';
import { ArtifactStage } from './ArtifactStage';
import { ArtifactIntelligencePanel } from './ArtifactIntelligencePanel';

interface ArtifactWorkspaceProps {
  initialArtifactId?: string;
  onClose: () => void;
  onOpenCommandPalette?: () => void;
  onNotify?: (message: string) => void;
}

export const ArtifactWorkspace: React.FC<ArtifactWorkspaceProps> = ({
  initialArtifactId = 'art-paper-pdf',
  onClose,
  onOpenCommandPalette,
  onNotify,
}) => {
  const [spaces] = useState(INITIAL_ARTIFACT_SPACES);
  const [activeSpaceId, setActiveSpaceId] = useState<string>('space-research');
  const [artifacts, setArtifacts] = useState<ArtifactItem[]>(INITIAL_ARTIFACTS);
  const [relations] = useState(INITIAL_ARTIFACT_RELATIONS);

  const [activeArtifactId, setActiveArtifactId] = useState<string>(initialArtifactId);
  const [recentlyOpenedIds, setRecentlyOpenedIds] = useState<string[]>([
    initialArtifactId,
    'art-notes-md',
    'art-diagram-png',
  ]);
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<ArtifactType | 'all'>('all');

  const [explorerOpen, setExplorerOpen] = useState(true);
  const [intelligenceOpen, setIntelligenceOpen] = useState(true);

  const [selection, setSelection] = useState<ArtifactSelectionTarget | null>(null);
  const [highlightedUnitId, setHighlightedUnitId] = useState<string | null>(null);
  const [pinnedArtifactIds, setPinnedArtifactIds] = useState<string[]>([
    'art-notes-md',
    'art-diagram-png',
  ]);

  const [turns, setTurns] = useState<ArtifactAgentTurn[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [revealedOpsCount, setRevealedOpsCount] = useState(0);

  const highlightTimerRef = useRef<number | null>(null);
  const revealTimersRef = useRef<number[]>([]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        const tag = (document.activeElement?.tagName || '').toLowerCase();
        if (tag === 'input' || tag === 'textarea' || tag === 'select') {
          (document.activeElement as HTMLElement).blur();
          return;
        }
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  useEffect(() => {
    return () => {
      if (highlightTimerRef.current) window.clearTimeout(highlightTimerRef.current);
      revealTimersRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const activeArtifact = useMemo(
    () =>
      artifacts.find((a) => a.id === activeArtifactId) ||
      artifacts[0],
    [artifacts, activeArtifactId]
  );

  const spaceArtifacts = useMemo(() => {
    if (activeSpaceId === 'all') return artifacts;
    return artifacts.filter((a) => a.spaceId === activeSpaceId);
  }, [artifacts, activeSpaceId]);

  const activeSpace = useMemo(
    () => spaces.find((s) => s.id === activeSpaceId),
    [spaces, activeSpaceId]
  );

  const flashUnit = useCallback((unitId?: string) => {
    if (!unitId) return;
    if (highlightTimerRef.current) window.clearTimeout(highlightTimerRef.current);
    setHighlightedUnitId(unitId);
    highlightTimerRef.current = window.setTimeout(() => {
      setHighlightedUnitId(null);
      highlightTimerRef.current = null;
    }, 3600);
  }, []);

  const handleNavigateArtifact = useCallback(
    (artifactId: string, unitId?: string) => {
      const target = artifacts.find((a) => a.id === artifactId);
      if (!target) return;

      if (activeSpaceId !== 'all' && target.spaceId !== activeSpaceId) {
        setActiveSpaceId(target.spaceId);
      }

      setActiveArtifactId(artifactId);
      setRecentlyOpenedIds((prev) => [
        artifactId,
        ...prev.filter((id) => id !== artifactId),
      ]);

      if (unitId) {
        flashUnit(unitId);
      }
    },
    [artifacts, activeSpaceId, flashUnit]
  );

  const prevInitialRef = useRef(initialArtifactId);
  useEffect(() => {
    if (initialArtifactId && initialArtifactId !== prevInitialRef.current) {
      prevInitialRef.current = initialArtifactId;
      handleNavigateArtifact(initialArtifactId);
    }
  }, [initialArtifactId, handleNavigateArtifact]);

  const handleSelectSpace = useCallback(
    (spaceId: string) => {
      setActiveSpaceId(spaceId);
      if (spaceId !== 'all') {
        const firstInSpace = artifacts.find((a) => a.spaceId === spaceId);
        if (firstInSpace && firstInSpace.id !== activeArtifactId) {
          setActiveArtifactId(firstInSpace.id);
          setSelection(null);
        }
      }
    },
    [artifacts, activeArtifactId]
  );

  const handleTogglePinArtifact = useCallback((artifactId: string) => {
    setPinnedArtifactIds((prev) =>
      prev.includes(artifactId)
        ? prev.filter((id) => id !== artifactId)
        : [...prev, artifactId]
    );
  }, []);

  const handleSendPrompt = useCallback(
    (overridePrompt?: string) => {
      const prompt = (overridePrompt ?? inputValue).trim();
      if (!prompt || isProcessing) return;

      const nowLabel = new Date().toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      });

      const userTurn: ArtifactAgentTurn = {
        id: `turn-u-${Date.now()}`,
        role: 'user',
        text: prompt,
        timestamp: nowLabel,
        contextSnapshot: [
          activeArtifact.name,
          ...(selection ? [selection.unitLabel] : []),
          ...pinnedArtifactIds
            .map((id) => artifacts.find((a) => a.id === id)?.name)
            .filter((n): n is string => Boolean(n && n !== activeArtifact.name)),
        ],
      };

      setTurns((prev) => [...prev, userTurn]);
      if (!overridePrompt) setInputValue('');
      setIsProcessing(true);

      // Clear any previous staggered reveal timers
      revealTimersRef.current.forEach((id) => window.clearTimeout(id));
      revealTimersRef.current = [];

      const tId = window.setTimeout(() => {
        const result = generateArtifactAgentResponse({
          prompt,
          activeArtifact,
          selection,
          artifacts,
        });

        const agentTurn: ArtifactAgentTurn = {
          id: `turn-a-${Date.now()}`,
          role: 'agent',
          timestamp: nowLabel,
          ...result,
        };

        setTurns((prev) => [...prev, agentTurn]);
        setIsProcessing(false);

        const totalOps = agentTurn.operations?.length || 0;
        setRevealedOpsCount(1);
        for (let step = 2; step <= totalOps; step++) {
          const stepTimer = window.setTimeout(() => {
            setRevealedOpsCount(step);
          }, (step - 1) * 210);
          revealTimersRef.current.push(stepTimer);
        }
      }, 260);
      revealTimersRef.current.push(tId);
    },
    [
      inputValue,
      isProcessing,
      activeArtifact,
      selection,
      pinnedArtifactIds,
      artifacts,
    ]
  );

  const handleAskAboutSelection = useCallback(
    (target: ArtifactSelectionTarget) => {
      setIntelligenceOpen(true);
      handleSendPrompt(
        `Analyze ${target.unitLabel} in ${activeArtifact.name} and connect it to my other artifacts in Research Space.`
      );
    },
    [activeArtifact.name, handleSendPrompt]
  );

  const handleAcceptProposal = useCallback(
    (proposalId: string) => {
      let targetProposal: ArtifactAgentTurn['proposedEdit'] | undefined;
      for (const t of turns) {
        if (t.proposedEdit?.id === proposalId) {
          targetProposal = t.proposedEdit;
          break;
        }
      }
      if (!targetProposal || targetProposal.status !== 'pending') return;

      const nowLabel = new Date().toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      });

      setArtifacts((prev) =>
        prev.map((art) => {
          if (art.id !== targetProposal!.targetArtifactId) return art;
          const prevBlocks = art.markdownBlocks || [];
          const cleanPrev = prevBlocks.map((b) => ({ ...b, isNew: false }));
          const insertIdx = Math.max(1, cleanPrev.length - 1);
          const nextBlocks = [
            ...cleanPrev.slice(0, insertIdx),
            { ...targetProposal!.newBlock, isNew: true },
            ...cleanPrev.slice(insertIdx),
          ];
          const nextVersion =
            (art.versions[art.versions.length - 1]?.version || 1) + 1;
          return {
            ...art,
            updatedAt: `Today, ${nowLabel}`,
            sizeLabel: `4.9 KB · v${nextVersion}`,
            markdownBlocks: nextBlocks,
            versions: [
              ...art.versions,
              {
                version: nextVersion,
                timestamp: `Today · ${nowLabel}`,
                author: 'Ceaser + Global Agent',
                summary: targetProposal!.title,
                provenance: targetProposal!.provenance.map((p) => p.label),
                markdownBlocks: nextBlocks,
              },
            ],
          };
        })
      );

      setTurns((prev) =>
        prev.map((t) =>
          t.proposedEdit?.id === proposalId
            ? {
                ...t,
                proposedEdit: { ...t.proposedEdit, status: 'accepted' },
              }
            : t
        )
      );

      handleNavigateArtifact(
        targetProposal.targetArtifactId,
        targetProposal.newBlock.id
      );
      onNotify?.(
        `Applied proposed update to ${targetProposal.targetArtifactName} and saved new version`
      );
    },
    [turns, handleNavigateArtifact, onNotify]
  );

  const handleRejectProposal = useCallback(
    (proposalId: string) => {
      setTurns((prev) =>
        prev.map((t) =>
          t.proposedEdit?.id === proposalId
            ? {
                ...t,
                proposedEdit: { ...t.proposedEdit, status: 'rejected' },
              }
            : t
        )
      );
      onNotify?.('Rejected proposed edit. Artifact remained unchanged.');
    },
    [onNotify]
  );

  const handleRestoreVersion = useCallback(
    (artifactId: string, versionNumber: number) => {
      const targetArt = artifacts.find((a) => a.id === artifactId);
      const targetVer = targetArt?.versions.find((v) => v.version === versionNumber);
      if (!targetArt || !targetVer?.markdownBlocks) return;

      const nowLabel = new Date().toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      });
      const nextVersion =
        (targetArt.versions[targetArt.versions.length - 1]?.version || 1) + 1;

      setArtifacts((prev) =>
        prev.map((art) => {
          if (art.id !== artifactId) return art;
          return {
            ...art,
            updatedAt: `Today, ${nowLabel}`,
            sizeLabel: `3.8 KB · v${nextVersion}`,
            markdownBlocks: targetVer.markdownBlocks!.map((b) => ({
              ...b,
              isNew: false,
            })),
            versions: [
              ...art.versions,
              {
                version: nextVersion,
                timestamp: `Today · ${nowLabel}`,
                author: 'Ceaser',
                summary: `Restored state from v${versionNumber}`,
                markdownBlocks: targetVer.markdownBlocks,
              },
            ],
          };
        })
      );

      onNotify?.(`Restored ${targetArt.name} to v${versionNumber} snapshot`);
    },
    [artifacts, onNotify]
  );

  const pendingProposalForArtifact = useMemo(() => {
    for (let i = turns.length - 1; i >= 0; i--) {
      const prop = turns[i].proposedEdit;
      if (prop && prop.status === 'pending' && prop.targetArtifactId === activeArtifact.id) {
        return prop;
      }
    }
    return null;
  }, [turns, activeArtifact.id]);

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.985 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.985 }}
      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
      className="absolute inset-0 z-30 bg-[#FAF9F6] dark:bg-[#070709] flex flex-col overflow-hidden"
    >
      {/* Top Quiet Computationalism Bar */}
      <div className="h-11 px-4 border-b border-stone-900/8 dark:border-white/[0.08] bg-white dark:bg-[#0B0B0E] flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md hover:bg-stone-100 dark:hover:bg-white/[0.07] text-xs font-medium text-stone-700 dark:text-zinc-300 hover:text-stone-950 dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Wandering Desktop</span>
          </button>

          <span aria-hidden="true" className="text-stone-300 dark:text-zinc-700">
            /
          </span>

          <span className="text-xs font-semibold text-stone-950 dark:text-[#F3F2EE] whitespace-nowrap shrink-0">
            Artifact Workspace
          </span>

          <span aria-hidden="true" className="hidden sm:inline text-stone-300 dark:text-zinc-700">
            ·
          </span>

          <span className="hidden sm:inline text-xs text-stone-500 dark:text-zinc-400 truncate">
            {activeSpace?.name || 'All Spaces'}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {onOpenCommandPalette && (
            <button
              type="button"
              onClick={onOpenCommandPalette}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-stone-900/10 dark:border-white/[0.1] bg-[#FAF9F6] dark:bg-[#141419] hover:bg-white dark:hover:bg-[#1B1B22] text-xs text-stone-700 dark:text-zinc-200 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Command className="w-3 h-3" />
              <span>Jump</span>
              <kbd className="font-mono-tabular text-[10px] text-stone-400 dark:text-zinc-400 dark:bg-white/[0.06] dark:px-1 dark:rounded">
                ⌘K
              </kbd>
            </button>
          )}

          <button
            type="button"
            onClick={() => setExplorerOpen((v) => !v)}
            className={`p-1.5 rounded-md border transition-colors cursor-pointer ${
              explorerOpen
                ? 'bg-stone-100 dark:bg-white/[0.12] border-stone-900/15 dark:border-white/[0.16] text-stone-950 dark:text-[#F3F2EE]'
                : 'bg-white dark:bg-[#111115] border-stone-900/10 dark:border-white/[0.08] text-stone-500 dark:text-zinc-400 hover:text-stone-900 dark:hover:text-white'
            }`}
            title="Toggle Artifact Explorer"
            aria-label="Toggle Artifact Explorer"
          >
            <PanelLeft className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setIntelligenceOpen((v) => !v)}
            className={`p-1.5 rounded-md border transition-colors cursor-pointer ${
              intelligenceOpen
                ? 'bg-stone-100 dark:bg-white/[0.12] border-stone-900/15 dark:border-white/[0.16] text-stone-950 dark:text-[#F3F2EE]'
                : 'bg-white dark:bg-[#111115] border-stone-900/10 dark:border-white/[0.08] text-stone-500 dark:text-zinc-400 hover:text-stone-900 dark:hover:text-white'
            }`}
            title="Toggle Global Agent Panel"
            aria-label="Toggle Global Agent Panel"
          >
            <PanelRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Three-Area Workspace */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {explorerOpen && (
          <ArtifactExplorer
            spaces={spaces}
            activeSpaceId={activeSpaceId}
            onSelectSpace={handleSelectSpace}
            artifacts={artifacts}
            activeArtifactId={activeArtifact.id}
            recentlyOpenedIds={recentlyOpenedIds}
            relations={relations}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            typeFilter={typeFilter}
            onTypeFilterChange={setTypeFilter}
            onSelectArtifact={handleNavigateArtifact}
          />
        )}

        <ArtifactStage
          artifact={activeArtifact}
          spaceArtifacts={spaceArtifacts}
          relations={relations}
          selection={selection}
          highlightedUnitId={highlightedUnitId}
          pendingProposalForArtifact={pendingProposalForArtifact}
          onSelectUnit={setSelection}
          onNavigateArtifact={handleNavigateArtifact}
          onAskAboutSelection={handleAskAboutSelection}
          onAcceptProposal={handleAcceptProposal}
          onRejectProposal={handleRejectProposal}
          onRestoreVersion={handleRestoreVersion}
        />

        {intelligenceOpen && (
          <ArtifactIntelligencePanel
            space={activeSpace}
            activeArtifact={activeArtifact}
            spaceArtifacts={spaceArtifacts}
            pinnedArtifactIds={pinnedArtifactIds}
            onTogglePinArtifact={handleTogglePinArtifact}
            selection={selection}
            turns={turns}
            inputValue={inputValue}
            onInputChange={setInputValue}
            onSendPrompt={handleSendPrompt}
            onResetSession={() => {
              setTurns([]);
              setRevealedOpsCount(0);
            }}
            onNavigateArtifact={handleNavigateArtifact}
            onAcceptProposal={handleAcceptProposal}
            onRejectProposal={handleRejectProposal}
            isProcessing={isProcessing}
            revealedOpsCount={revealedOpsCount}
          />
        )}
      </div>
    </motion.div>
  );
};
