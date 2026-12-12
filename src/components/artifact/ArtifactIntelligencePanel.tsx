import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  CheckCircle2,
  CornerDownLeft,
  FileDiff,
  GitCommitHorizontal,
  Loader2,
  RotateCcw,
  X,
} from 'lucide-react';
import {
  DEMO_STEP_PROMPTS,
  type AgentOperationStep,
  type ArtifactAgentTurn,
  type ArtifactItem,
  type ArtifactSelectionTarget,
  type ArtifactSpace,
} from '../../data/artifactWorkspaceData';

interface ArtifactIntelligencePanelProps {
  space: ArtifactSpace | undefined;
  activeArtifact: ArtifactItem;
  spaceArtifacts: ArtifactItem[];
  pinnedArtifactIds: string[];
  onTogglePinArtifact: (artifactId: string) => void;
  selection: ArtifactSelectionTarget | null;
  turns: ArtifactAgentTurn[];
  inputValue: string;
  onInputChange: (val: string) => void;
  onSendPrompt: (overridePrompt?: string) => void;
  onResetSession: () => void;
  onNavigateArtifact: (artifactId: string, unitId?: string) => void;
  onAcceptProposal: (proposalId: string) => void;
  onRejectProposal: (proposalId: string) => void;
  isProcessing: boolean;
  revealedOpsCount: number;
}

const PHASE_ORDER: AgentOperationStep['phase'][] = [
  'Locate',
  'Extract',
  'Navigate',
  'Compare',
  'Compose',
];

export const ArtifactIntelligencePanel: React.FC<
  ArtifactIntelligencePanelProps
> = ({
  space,
  activeArtifact,
  spaceArtifacts,
  pinnedArtifactIds,
  onTogglePinArtifact,
  selection,
  turns,
  inputValue,
  onInputChange,
  onSendPrompt,
  onResetSession,
  onNavigateArtifact,
  onAcceptProposal,
  onRejectProposal,
  isProcessing,
  revealedOpsCount,
}) => {
  const [diffMode, setDiffMode] = useState<'unified' | 'split'>('unified');
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
  }, [turns.length, isProcessing, revealedOpsCount]);

  return (
    <aside
      aria-label="Global Agent Intelligence Panel"
      className="w-[410px] xl:w-[440px] shrink-0 border-l border-stone-900/8 dark:border-white/[0.08] bg-white dark:bg-[#0B0B0E] flex flex-col min-h-0 transition-colors"
    >
      {/* Header */}
      <div className="px-5 py-3.5 border-b border-stone-900/8 dark:border-white/[0.08] flex items-center justify-between gap-3 shrink-0">
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-sm font-semibold text-stone-950 dark:text-[#F3F2EE]">
            <span>Global Agent</span>
          </div>
          <div className="text-[11.5px] text-stone-500 dark:text-zinc-400 truncate">
            Cross-artifact reasoning & reviewable edits
          </div>
        </div>

        <button
          type="button"
          onClick={onResetSession}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-stone-900/10 dark:border-white/[0.1] bg-transparent dark:bg-[#141419] text-[11px] font-medium text-stone-600 dark:text-zinc-300 hover:text-stone-950 dark:hover:text-white hover:bg-stone-50 dark:hover:bg-white/[0.06] transition-colors"
          title="Reset Intelligence Session"
        >
          <RotateCcw className="w-3 h-3" />
          <span>Reset</span>
        </button>
      </div>

      {/* Visible Working Context Strip */}
      <div className="px-5 py-3 border-b border-stone-900/8 dark:border-white/[0.08] bg-[#FAF9F6] dark:bg-[#09090C] space-y-2 shrink-0 transition-colors">
        <div className="flex items-center justify-between gap-2 text-[11px]">
          <span className="font-medium text-stone-500 dark:text-zinc-400">Working Context</span>
          <span className="font-mono-tabular text-stone-500 dark:text-zinc-400 truncate">
            {space?.name || 'All Spaces'} · {activeArtifact.name}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {spaceArtifacts.slice(0, 4).map((art) => {
            const isPrimary = art.id === activeArtifact.id;
            const isPinned = isPrimary || pinnedArtifactIds.includes(art.id);
            return (
              <button
                key={art.id}
                type="button"
                onClick={() => {
                  if (!isPrimary) onTogglePinArtifact(art.id);
                }}
                className={`px-2 py-1 rounded-md text-[11px] font-medium border transition-colors whitespace-nowrap ${
                  isPrimary
                    ? 'bg-stone-900 dark:bg-[#F3F2EE] text-white dark:text-[#0B0B0E] border-stone-900 dark:border-[#F3F2EE]'
                    : isPinned
                      ? 'bg-white dark:bg-[#16161C] text-stone-900 dark:text-zinc-100 border-stone-900/20 dark:border-white/[0.16]'
                      : 'bg-transparent text-stone-500 dark:text-zinc-400 border-stone-900/8 dark:border-white/[0.08] hover:text-stone-900 dark:hover:text-zinc-200'
                }`}
                title={
                  isPrimary
                    ? 'Currently open in workspace'
                    : isPinned
                      ? 'Included in Agent scope (click to remove)'
                      : 'Click to include in Agent scope'
                }
              >
                {art.name}
              </button>
            );
          })}
        </div>

        {selection && (
          <div className="pt-1 flex items-center justify-between gap-2 text-[11px] text-stone-700 dark:text-zinc-300">
            <span className="truncate">
              Focused: <strong className="font-medium text-stone-950 dark:text-[#F3F2EE]">{selection.unitLabel}</strong>
            </span>
            <span className="font-mono-tabular text-stone-400 dark:text-zinc-500 shrink-0">
              {selection.unitKind}
            </span>
          </div>
        )}
      </div>

      {/* Scrollable Intelligence Stream */}
      <div
        ref={scrollRef}
        className="flex-1 min-h-0 overflow-y-auto px-5 py-5 space-y-6"
      >
        {turns.length === 0 && (
          <div className="space-y-4">
            <div>
              <h2 className="font-display text-base font-semibold text-stone-950 dark:text-[#F3F2EE]">
                Ready to trace, compare, and transform
              </h2>
              <p className="mt-1 text-xs text-stone-600 dark:text-zinc-400 leading-relaxed">
                Select any passage, diagram region, or code symbol—or run the walkthrough prompts below to watch how Global Agent navigates across Research Space.
              </p>
            </div>

            <div className="space-y-2">
              <div className="text-[11px] font-medium text-stone-500 dark:text-zinc-400">
                Guided Research Workflow
              </div>
              {DEMO_STEP_PROMPTS.map((step) => (
                <button
                  key={step.id}
                  type="button"
                  onClick={() => onSendPrompt(step.prompt)}
                  className="w-full text-left p-3 rounded-xl border border-stone-900/10 dark:border-white/[0.08] bg-[#FAF9F6] dark:bg-[#111115] hover:bg-white dark:hover:bg-[#17171D] hover:border-stone-900/25 dark:hover:border-white/[0.18] transition-colors group"
                >
                  <div className="flex items-center justify-between text-[11px] font-mono-tabular text-stone-500 dark:text-zinc-400">
                    <span>Step {step.stepNumber}</span>
                    <ArrowRight className="w-3.5 h-3.5 text-stone-400 dark:text-zinc-500 group-hover:text-stone-900 dark:group-hover:text-[#E28564] transition-colors" />
                  </div>
                  <div className="mt-1 text-xs font-medium text-stone-900 dark:text-zinc-100 leading-snug">
                    “{step.prompt}”
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {turns.map((turn, turnIdx) => {
          if (turn.role === 'user') {
            return (
              <div
                key={turn.id}
                className="pt-2 border-t border-stone-900/6 dark:border-white/[0.06] first:border-t-0 first:pt-0"
              >
                <div className="flex items-center justify-between text-[11px] text-stone-400 dark:text-zinc-500 mb-1">
                  <span className="font-medium text-stone-600 dark:text-zinc-300">You</span>
                  <span className="font-mono-tabular">{turn.timestamp}</span>
                </div>
                <p className="text-[13.5px] font-medium text-stone-950 dark:text-[#F3F2EE] leading-relaxed">
                  {turn.text}
                </p>
                {turn.contextSnapshot && turn.contextSnapshot.length > 0 && (
                  <div className="mt-1 text-[11px] text-stone-500 dark:text-zinc-400">
                    Scope: {turn.contextSnapshot.join(' · ')}
                  </div>
                )}
              </div>
            );
          }

          const isLastTurn = turnIdx === turns.length - 1;
          const visibleOps =
            isLastTurn && turn.operations
              ? turn.operations.slice(0, revealedOpsCount)
              : turn.operations || [];

          const showBody =
            !isLastTurn ||
            !turn.operations ||
            revealedOpsCount >= turn.operations.length;

          return (
            <div key={turn.id} className="space-y-4">
              {/* 1. Visible Operation Sequence */}
              {turn.operations && turn.operations.length > 0 && (
                <div className="rounded-xl border border-stone-900/10 dark:border-white/[0.08] bg-[#FAF9F6] dark:bg-[#111115] p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-medium text-stone-700 dark:text-zinc-200">
                      Operation Sequence
                    </span>
                    <span className="font-mono-tabular text-stone-500 dark:text-zinc-400">
                      {visibleOps.length}/{turn.operations.length} steps
                    </span>
                  </div>

                  {/* Phase Ribbon */}
                  <div className="flex items-center gap-1 overflow-x-auto no-scrollbar pb-1">
                    {PHASE_ORDER.map((phase, idx) => {
                      const reached = visibleOps.some((op) => op.phase === phase);
                      const isCurrent =
                        isLastTurn &&
                        visibleOps[visibleOps.length - 1]?.phase === phase &&
                        !showBody;
                      return (
                        <React.Fragment key={phase}>
                          <span
                            className={`font-mono-tabular text-[10.5px] px-1.5 py-0.5 rounded whitespace-nowrap ${
                              isCurrent
                                ? 'bg-stone-900 dark:bg-[#E28564] text-white dark:text-[#0B0B0E] font-medium'
                                : reached
                                  ? 'bg-stone-200/80 dark:bg-white/[0.1] text-stone-900 dark:text-zinc-100 font-medium'
                                  : 'text-stone-400 dark:text-zinc-600'
                            }`}
                          >
                            {phase}
                          </span>
                          {idx < PHASE_ORDER.length - 1 && (
                            <span className="text-stone-300 dark:text-zinc-600 text-[10px]">→</span>
                          )}
                        </React.Fragment>
                      );
                    })}
                  </div>

                  {/* Step Details (clickable to inspect source) */}
                  <div className="space-y-1.5">
                    {visibleOps.map((op) => (
                      <button
                        key={op.id}
                        type="button"
                        onClick={() => {
                          if (op.artifactId) {
                            onNavigateArtifact(op.artifactId, op.unitId);
                          }
                        }}
                        className="w-full text-left flex items-start gap-2.5 px-2 py-1.5 rounded-lg hover:bg-white dark:hover:bg-white/[0.04] transition-colors group"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400 mt-0.5 shrink-0" />
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-medium text-stone-900 dark:text-zinc-100 flex items-center justify-between gap-2">
                            <span className="truncate">
                              <span className="font-mono-tabular text-[10.5px] text-stone-500 dark:text-zinc-400 mr-1.5">
                                {op.phase}
                              </span>
                              {op.label}
                            </span>
                            {op.artifactId && (
                              <ArrowUpRight className="w-3 h-3 text-stone-400 dark:text-zinc-500 opacity-0 group-hover:opacity-100 shrink-0" />
                            )}
                          </div>
                          <div className="text-[11px] text-stone-500 dark:text-zinc-400 leading-snug">
                            {op.detail}
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* 2. Observations & Findings */}
              {showBody && (
                <>
                  <p className="text-[13.5px] leading-[1.68] text-stone-800 dark:text-zinc-200">
                    {turn.text}
                  </p>

                  {turn.findings && turn.findings.length > 0 && (
                    <div className="space-y-3">
                      {turn.findings.map((finding) => (
                        <div
                          key={finding.id}
                          className="rounded-xl border border-stone-900/10 dark:border-white/[0.08] bg-[#FAF9F6] dark:bg-[#111115] p-3.5 space-y-2"
                        >
                          <div className="flex items-center justify-between gap-2 text-[11px]">
                            <span className="font-mono-tabular font-medium text-stone-600 dark:text-[#E28564]">
                              {finding.category}
                            </span>
                          </div>
                          <h3 className="text-xs font-semibold text-stone-950 dark:text-[#F3F2EE] leading-snug">
                            {finding.title}
                          </h3>
                          <p className="text-xs text-stone-600 dark:text-zinc-400 leading-relaxed">
                            {finding.detail}
                          </p>

                          {finding.citations.length > 0 && (
                            <div className="pt-1.5 border-t border-stone-900/6 dark:border-white/[0.06] flex flex-wrap gap-1.5">
                              {finding.citations.map((cit, cIdx) => (
                                <button
                                  key={`${finding.id}-cit-${cIdx}`}
                                  type="button"
                                  onClick={() =>
                                    onNavigateArtifact(cit.artifactId, cit.unitId)
                                  }
                                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white dark:bg-[#18181F] border border-stone-900/10 dark:border-white/[0.1] hover:border-stone-900/30 dark:hover:border-white/[0.22] text-[11px] font-medium text-stone-800 dark:text-zinc-200 transition-colors"
                                  title={cit.excerpt}
                                >
                                  <ArrowUpRight className="w-3 h-3 text-stone-500 dark:text-[#E28564]" />
                                  <span>{cit.label}</span>
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {/* 3. Proposed Artifact Edit & Explicit Review Controls */}
                  {turn.proposedEdit && (
                    <div className="rounded-xl border border-stone-900/15 dark:border-white/[0.12] bg-white dark:bg-[#121217] shadow-[0_1px_3px_rgba(28,25,23,0.05)] dark:shadow-[0_16px_38px_-18px_rgba(0,0,0,0.85)] p-4 space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 text-[11px] font-medium text-stone-500 dark:text-zinc-400">
                            <FileDiff className="w-3.5 h-3.5 text-stone-700 dark:text-[#E28564]" />
                            <span>Proposed Transform</span>
                            <span aria-hidden="true">·</span>
                            <button
                              type="button"
                              onClick={() =>
                                onNavigateArtifact(
                                  turn.proposedEdit!.targetArtifactId
                                )
                              }
                              className="font-mono-tabular text-stone-900 dark:text-zinc-100 hover:underline"
                            >
                              {turn.proposedEdit.targetArtifactName}
                            </button>
                          </div>
                          <h3 className="mt-1 text-xs font-semibold text-stone-950 dark:text-[#F3F2EE]">
                            {turn.proposedEdit.title}
                          </h3>
                        </div>

                        <div className="flex items-center gap-0.5 p-0.5 rounded-md bg-stone-100 dark:bg-white/[0.05] shrink-0">
                          <button
                            type="button"
                            onClick={() => setDiffMode('unified')}
                            className={`px-2 py-0.5 rounded text-[10.5px] font-medium ${
                              diffMode === 'unified'
                                ? 'bg-white dark:bg-[#1E1E26] text-stone-900 dark:text-[#F3F2EE] shadow-sm dark:shadow-none'
                                : 'text-stone-500 dark:text-zinc-400'
                            }`}
                          >
                            Diff
                          </button>
                          <button
                            type="button"
                            onClick={() => setDiffMode('split')}
                            className={`px-2 py-0.5 rounded text-[10.5px] font-medium ${
                              diffMode === 'split'
                                ? 'bg-white dark:bg-[#1E1E26] text-stone-900 dark:text-[#F3F2EE] shadow-sm dark:shadow-none'
                                : 'text-stone-500 dark:text-zinc-400'
                            }`}
                          >
                            Before/After
                          </button>
                        </div>
                      </div>

                      <p className="text-[11.5px] text-stone-600 dark:text-zinc-400 leading-relaxed">
                        {turn.proposedEdit.rationale}
                      </p>

                      {diffMode === 'unified' ? (
                        <div className="rounded-lg border border-stone-900/10 dark:border-white/[0.08] bg-[#FAF9F6] dark:bg-[#0B0B0E] p-2.5 font-mono-tabular text-[11px] leading-relaxed overflow-x-auto space-y-2">
                          <div className="text-stone-500 dark:text-zinc-400 whitespace-pre-wrap">
                            {turn.proposedEdit.beforeExcerpt}
                          </div>
                          <div className="rounded bg-emerald-50 dark:bg-emerald-950/35 border border-emerald-900/15 dark:border-emerald-500/25 p-2 text-emerald-950 dark:text-emerald-200 whitespace-pre-wrap">
                            + ## {turn.proposedEdit.newBlock.heading}
                            {'\n'}
                            {turn.proposedEdit.newBlock.body
                              .split('\n')
                              .map((l) => `+ ${l}`)
                              .join('\n')}
                          </div>
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 gap-2 font-mono-tabular text-[11px]">
                          <div className="rounded-lg border border-stone-900/10 dark:border-white/[0.08] bg-[#FAF9F6] dark:bg-[#0B0B0E] p-2.5">
                            <div className="text-[10px] font-semibold text-stone-500 dark:text-zinc-400 mb-1">
                              Before
                            </div>
                            <div className="text-stone-600 dark:text-zinc-300 whitespace-pre-wrap">
                              {turn.proposedEdit.beforeExcerpt}
                            </div>
                          </div>
                          <div className="rounded-lg border border-emerald-900/20 dark:border-emerald-500/25 bg-emerald-50/70 dark:bg-emerald-950/35 p-2.5">
                            <div className="text-[10px] font-semibold text-emerald-800 dark:text-emerald-400 mb-1">
                              After (Proposed Addition)
                            </div>
                            <div className="text-emerald-950 dark:text-emerald-200 whitespace-pre-wrap">
                              {turn.proposedEdit.afterExcerpt}
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Provenance Links */}
                      <div className="space-y-1">
                        <div className="text-[10.5px] font-medium text-stone-500 dark:text-zinc-400">
                          Source Provenance
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {turn.proposedEdit.provenance.map((prov, pIdx) => (
                            <button
                              key={`prov-${pIdx}`}
                              type="button"
                              onClick={() =>
                                onNavigateArtifact(prov.artifactId, prov.unitId)
                              }
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#FAF9F6] dark:bg-[#17171D] border border-stone-900/10 dark:border-white/[0.1] hover:border-stone-900/30 dark:hover:border-white/[0.22] text-[11px] text-stone-700 dark:text-zinc-300"
                            >
                              <ArrowUpRight className="w-3 h-3" />
                              <span>{prov.label}</span>
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Accept / Reject Review Controls */}
                      {turn.proposedEdit.status === 'pending' ? (
                        <div className="pt-2 border-t border-stone-900/8 dark:border-white/[0.08] flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => onRejectProposal(turn.proposedEdit!.id)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-stone-900/12 dark:border-white/[0.12] bg-transparent dark:bg-[#16161C] text-xs font-medium text-stone-700 dark:text-zinc-300 hover:bg-stone-50 dark:hover:bg-white/[0.06] transition-colors"
                          >
                            <X className="w-3.5 h-3.5" />
                            <span>Reject</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onAcceptProposal(turn.proposedEdit!.id)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-stone-900 dark:bg-[#F3F2EE] text-white dark:text-[#0B0B0E] text-xs font-medium hover:bg-stone-800 dark:hover:bg-white transition-colors"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Accept Change</span>
                          </button>
                        </div>
                      ) : turn.proposedEdit.status === 'accepted' ? (
                        <div className="pt-2 border-t border-stone-900/8 dark:border-white/[0.08] flex items-center justify-between gap-2 text-xs">
                          <span className="inline-flex items-center gap-1.5 font-medium text-emerald-800 dark:text-emerald-400">
                            <GitCommitHorizontal className="w-3.5 h-3.5" />
                            <span>Applied & recorded in Version History</span>
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              onNavigateArtifact(
                                turn.proposedEdit!.targetArtifactId,
                                turn.proposedEdit!.newBlock.id
                              )
                            }
                            className="text-stone-900 dark:text-[#F3F2EE] font-medium hover:underline"
                          >
                            Open {turn.proposedEdit.targetArtifactName}
                          </button>
                        </div>
                      ) : (
                        <div className="pt-2 border-t border-stone-900/8 dark:border-white/[0.08] text-xs text-stone-500 dark:text-zinc-400">
                          Proposal rejected. Original artifact left untouched.
                        </div>
                      )}
                    </div>
                  )}

                  {/* Follow-Up Actions */}
                  {turn.followUpSuggestions &&
                    turn.followUpSuggestions.length > 0 &&
                    isLastTurn && (
                      <div className="pt-1 space-y-1.5">
                        <div className="text-[11px] text-stone-400 dark:text-zinc-500">
                          Suggested next step
                        </div>
                        <div className="flex flex-col gap-1.5">
                          {turn.followUpSuggestions.map((sug, sIdx) => (
                            <button
                              key={sIdx}
                              type="button"
                              onClick={() => onSendPrompt(sug)}
                              className="text-left px-3 py-2 rounded-lg border border-stone-900/10 dark:border-white/[0.08] bg-[#FAF9F6] dark:bg-[#111115] hover:bg-white dark:hover:bg-[#17171D] hover:border-stone-900/25 dark:hover:border-white/[0.18] text-xs text-stone-800 dark:text-zinc-200 flex items-center justify-between gap-2 transition-colors"
                            >
                              <span>{sug}</span>
                              <ArrowRight className="w-3.5 h-3.5 text-stone-400 dark:text-zinc-500 shrink-0" />
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                </>
              )}
            </div>
          );
        })}

        {isProcessing && (
          <div className="flex items-center gap-2 text-xs text-stone-500 dark:text-zinc-400 py-2">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-stone-700 dark:text-[#E28564]" />
            <span>Working across Research Space artifacts...</span>
          </div>
        )}
      </div>

      {/* Composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSendPrompt();
        }}
        className="p-4 border-t border-stone-900/8 dark:border-white/[0.08] bg-[#FAF9F6] dark:bg-[#09090C] shrink-0 transition-colors"
      >
        <div className="rounded-xl border border-stone-900/12 dark:border-white/[0.1] bg-white dark:bg-[#141419] px-3 py-2.5 focus-within:border-stone-900/35 dark:focus-within:border-white/[0.25] transition-colors">
          <textarea
            rows={2}
            value={inputValue}
            onChange={(e) => onInputChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                onSendPrompt();
              }
            }}
            placeholder="Ask Global Agent to compare, trace, or propose edits..."
            className="w-full resize-none bg-transparent text-xs text-stone-900 dark:text-[#F3F2EE] placeholder:text-stone-400 dark:placeholder:text-zinc-500 focus:outline-none leading-relaxed"
          />

          <div className="mt-2 pt-2 border-t border-stone-900/6 dark:border-white/[0.06] flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              {DEMO_STEP_PROMPTS.map((demo) => (
                <button
                  key={demo.id}
                  type="button"
                  onClick={() => onSendPrompt(demo.prompt)}
                  className="px-2 py-1 rounded bg-stone-100 dark:bg-white/[0.06] hover:bg-stone-200/80 dark:hover:bg-white/[0.12] text-[10.5px] font-medium text-stone-700 dark:text-zinc-300 whitespace-nowrap shrink-0 transition-colors"
                >
                  {demo.stepNumber}. {demo.shortLabel}
                </button>
              ))}
            </div>

            <button
              type="submit"
              disabled={!inputValue.trim() || isProcessing}
              className="inline-flex items-center gap-1 px-3 py-1 rounded-md bg-stone-900 dark:bg-[#F3F2EE] text-white dark:text-[#0B0B0E] text-xs font-medium hover:bg-stone-800 dark:hover:bg-white disabled:opacity-35 transition-colors shrink-0"
            >
              <span>Run</span>
              <CornerDownLeft className="w-3 h-3" />
            </button>
          </div>
        </div>
      </form>
    </aside>
  );
};
