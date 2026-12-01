import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Code2,
  Eye,
  GitBranch,
  History,
  MessageSquare,
  Network,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react';
import {
  ARTIFACT_TYPE_LABELS,
  type ArtifactItem,
  type ArtifactRelation,
  type ArtifactSelectionTarget,
  type ProposedArtifactEdit,
} from '../../data/artifactWorkspaceData';
import { ArtifactTypeIcon } from './ArtifactExplorer';

interface ArtifactStageProps {
  artifact: ArtifactItem;
  spaceArtifacts: ArtifactItem[];
  relations: ArtifactRelation[];
  selection: ArtifactSelectionTarget | null;
  highlightedUnitId: string | null;
  pendingProposalForArtifact: ProposedArtifactEdit | null;
  onSelectUnit: (target: ArtifactSelectionTarget | null) => void;
  onNavigateArtifact: (artifactId: string, unitId?: string) => void;
  onAskAboutSelection: (target: ArtifactSelectionTarget) => void;
  onAcceptProposal: (proposalId: string) => void;
  onRejectProposal: (proposalId: string) => void;
  onRestoreVersion: (artifactId: string, versionNumber: number) => void;
}

export const ArtifactStage: React.FC<ArtifactStageProps> = ({
  artifact,
  spaceArtifacts,
  relations,
  selection,
  highlightedUnitId,
  pendingProposalForArtifact,
  onSelectUnit,
  onNavigateArtifact,
  onAskAboutSelection,
  onAcceptProposal,
  onRejectProposal,
  onRestoreVersion,
}) => {
  const [graphOpen, setGraphOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [mdViewMode, setMdViewMode] = useState<'rendered' | 'raw'>('rendered');
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);

  const unitRefs = useRef<Map<string, HTMLElement>>(new Map());

  const registerUnitRef = (unitId: string) => (el: HTMLElement | null) => {
    if (el) unitRefs.current.set(unitId, el);
    else unitRefs.current.delete(unitId);
  };

  // Reset slide index when switching to another presentation
  useEffect(() => {
    setActiveSlideIndex(0);
  }, [artifact.id]);

  // Auto-scroll to highlighted unit (e.g., from citation or outline jump)
  useEffect(() => {
    if (!highlightedUnitId) return;
    if (artifact.type === 'presentation' && artifact.slides) {
      const idx = artifact.slides.findIndex((s) => s.id === highlightedUnitId);
      if (idx !== -1) setActiveSlideIndex(idx);
    }
    const timer = window.setTimeout(() => {
      const el = unitRefs.current.get(highlightedUnitId);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 60);
    return () => window.clearTimeout(timer);
  }, [highlightedUnitId, artifact.id, artifact.type, artifact.slides]);

  const latestVersion = artifact.versions[artifact.versions.length - 1]?.version || 1;

  // Lightweight relationship graph layout for current space
  const relationshipLayout = useMemo(() => {
    const nodes = spaceArtifacts.slice(0, 6);
    const width = 620;
    const height = 196;
    const cx = width / 2;
    const cy = height / 2;
    const rx = 215;
    const ry = 66;

    const positioned = nodes.map((node, i) => {
      const angle = (i / Math.max(1, nodes.length)) * Math.PI * 2 - Math.PI / 2;
      return {
        node,
        x: cx + Math.cos(angle) * rx,
        y: cy + Math.sin(angle) * ry,
      };
    });

    const posMap = new Map(positioned.map((p) => [p.node.id, p]));
    const visibleEdges = relations
      .map((rel) => ({
        rel,
        from: posMap.get(rel.sourceId),
        to: posMap.get(rel.targetId),
      }))
      .filter(
        (e): e is { rel: ArtifactRelation; from: (typeof positioned)[0]; to: (typeof positioned)[0] } =>
          Boolean(e.from && e.to)
      );

    return { width, height, positioned, visibleEdges };
  }, [spaceArtifacts, relations]);

  const rawMarkdownText = useMemo(() => {
    if (!artifact.markdownBlocks) return '';
    return artifact.markdownBlocks
      .map((b) => `## ${b.heading}\n\n${b.body}`)
      .join('\n\n');
  }, [artifact.markdownBlocks]);

  const isUnitActive = (unitId: string) =>
    selection?.unitId === unitId || highlightedUnitId === unitId;

  const activeDiagramRegion = useMemo(() => {
    if (artifact.type !== 'image' || !artifact.diagramRegions) return null;
    const selectedId =
      (selection?.artifactId === artifact.id && selection.unitId) ||
      highlightedUnitId ||
      artifact.diagramRegions[1]?.id ||
      artifact.diagramRegions[0]?.id;
    return artifact.diagramRegions.find((r) => r.id === selectedId) || artifact.diagramRegions[0];
  }, [artifact, selection, highlightedUnitId]);

  return (
    <section
      aria-label="Artifact Workspace Center Stage"
      className="flex-1 min-w-0 min-h-0 flex flex-col bg-[#FAF9F6] relative overflow-hidden"
    >
      {/* Top Quiet Computationalism Artifact Header */}
      <div className="px-6 py-3.5 border-b border-stone-900/8 bg-white flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="min-w-0">
          <div className="flex items-center gap-2 min-w-0">
            <ArtifactTypeIcon type={artifact.type} className="w-4 h-4 text-stone-700 shrink-0" />
            <h1 className="font-display text-[17px] font-semibold tracking-tight text-stone-950 truncate">
              {artifact.displayTitle}
            </h1>
          </div>
          {/* Zero-pill unboxed metadata separated by typographic dots */}
          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-stone-500">
            <span className="font-mono-tabular text-stone-700">{artifact.name}</span>
            <span aria-hidden="true">·</span>
            <span>{ARTIFACT_TYPE_LABELS[artifact.type]}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular">{artifact.sizeLabel}</span>
            <span aria-hidden="true">·</span>
            <span>{artifact.metaAuthor}</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular text-stone-700">v{latestVersion}</span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {artifact.type === 'markdown' && (
            <div className="flex items-center gap-0.5 p-0.5 rounded-lg bg-stone-100 border border-stone-900/8 mr-1">
              <button
                type="button"
                onClick={() => setMdViewMode('rendered')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  mdViewMode === 'rendered'
                    ? 'bg-white text-stone-950 shadow-sm'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                <Eye className="w-3.5 h-3.5" />
                <span>Preview</span>
              </button>
              <button
                type="button"
                onClick={() => setMdViewMode('raw')}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  mdViewMode === 'raw'
                    ? 'bg-white text-stone-950 shadow-sm'
                    : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                <Code2 className="w-3.5 h-3.5" />
                <span>Markdown</span>
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => setGraphOpen((v) => !v)}
            aria-expanded={graphOpen}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
              graphOpen
                ? 'bg-stone-900 text-white border-stone-900'
                : 'bg-white text-stone-700 border-stone-900/12 hover:border-stone-900/25 hover:text-stone-950'
            }`}
          >
            <Network className="w-3.5 h-3.5" />
            <span>Connections</span>
          </button>

          <button
            type="button"
            onClick={() => setHistoryOpen((v) => !v)}
            aria-expanded={historyOpen}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 ${
              historyOpen
                ? 'bg-stone-900 text-white border-stone-900'
                : 'bg-white text-stone-700 border-stone-900/12 hover:border-stone-900/25 hover:text-stone-950'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            <span>History</span>
            <span className="font-mono-tabular opacity-75">v{latestVersion}</span>
          </button>
        </div>
      </div>

      {/* Section / Content Navigation Strip */}
      {artifact.outline.length > 0 && (
        <div className="px-6 py-2 border-b border-stone-900/6 bg-[#FAF9F6] flex items-center gap-1.5 overflow-x-auto no-scrollbar shrink-0">
          <span className="text-[11px] font-medium text-stone-400 mr-1 whitespace-nowrap shrink-0">
            Sections:
          </span>
          {artifact.outline.map((ol) => {
            const active = isUnitActive(ol.targetUnitId);
            return (
              <button
                key={ol.id}
                type="button"
                onClick={() => onNavigateArtifact(artifact.id, ol.targetUnitId)}
                className={`px-2.5 py-1 rounded-md text-[11.5px] transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-stone-900 text-white font-medium'
                    : 'text-stone-600 hover:text-stone-950 hover:bg-stone-900/6'
                }`}
              >
                {ol.label}
              </button>
            );
          })}
        </div>
      )}

      {/* Collapsible Lightweight Relationship Visualizer */}
      {graphOpen && (
        <div className="border-b border-stone-900/8 bg-white px-6 py-4 shrink-0">
          <div className="flex items-center justify-between mb-2">
            <div>
              <h2 className="text-xs font-semibold text-stone-900">
                Artifact Relationship Graph
              </h2>
              <p className="text-[11px] text-stone-500">
                Click any node or edge to navigate directly to linked artifacts and passages.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setGraphOpen(false)}
              className="p-1 rounded-md text-stone-400 hover:text-stone-800 hover:bg-stone-100"
              aria-label="Close relationship map"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="rounded-xl border border-stone-900/8 bg-[#FAF9F6] overflow-x-auto">
            <svg
              viewBox={`0 0 ${relationshipLayout.width} ${relationshipLayout.height}`}
              className="w-full max-w-[660px] h-[196px] mx-auto block"
            >
              {relationshipLayout.visibleEdges.map(({ rel, from, to }) => {
                const isIncident =
                  rel.sourceId === artifact.id || rel.targetId === artifact.id;
                const mx = (from.x + to.x) / 2;
                const my = (from.y + to.y) / 2;
                return (
                  <g
                    key={rel.id}
                    className="cursor-pointer group"
                    onClick={() =>
                      onNavigateArtifact(
                        rel.sourceId === artifact.id ? rel.targetId : rel.sourceId,
                        rel.sourceId === artifact.id ? rel.targetUnitId : rel.sourceUnitId
                      )
                    }
                  >
                    <line
                      x1={from.x}
                      y1={from.y}
                      x2={to.x}
                      y2={to.y}
                      stroke={isIncident ? '#1C1917' : '#D6D3D1'}
                      strokeWidth={isIncident ? 1.5 : 1}
                      strokeDasharray={isIncident ? undefined : '4 3'}
                    />
                    <rect
                      x={mx - 34}
                      y={my - 9}
                      width={68}
                      height={18}
                      rx={4}
                      fill="#FAF9F6"
                      stroke={isIncident ? 'rgba(28,25,23,0.18)' : 'rgba(28,25,23,0.08)'}
                    />
                    <text
                      x={mx}
                      y={my + 3}
                      textAnchor="middle"
                      fontSize="9.5"
                      fontFamily="var(--font-mono)"
                      fill={isIncident ? '#1C1917' : '#78716C'}
                    >
                      {rel.verb}
                    </text>
                  </g>
                );
              })}

              {relationshipLayout.positioned.map(({ node, x, y }) => {
                const isCurrent = node.id === artifact.id;
                return (
                  <g
                    key={node.id}
                    transform={`translate(${x}, ${y})`}
                    className="cursor-pointer"
                    onClick={() => onNavigateArtifact(node.id)}
                  >
                    <rect
                      x={-64}
                      y={-18}
                      width={128}
                      height={36}
                      rx={8}
                      fill={isCurrent ? '#1C1917' : '#FFFFFF'}
                      stroke={isCurrent ? '#1C1917' : 'rgba(28,25,23,0.16)'}
                      strokeWidth={1.2}
                    />
                    <text
                      x={0}
                      y={-1}
                      textAnchor="middle"
                      fontSize="11"
                      fontWeight={isCurrent ? '600' : '500'}
                      fill={isCurrent ? '#FFFFFF' : '#1C1917'}
                    >
                      {node.name.length > 18 ? `${node.name.slice(0, 17)}…` : node.name}
                    </text>
                    <text
                      x={0}
                      y={11}
                      textAnchor="middle"
                      fontSize="9"
                      fontFamily="var(--font-mono)"
                      fill={isCurrent ? '#D6D3D1' : '#78716C'}
                    >
                      {node.extension}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>
      )}

      {/* Collapsible Version History Panel */}
      {historyOpen && (
        <div className="border-b border-stone-900/8 bg-white px-6 py-4 shrink-0">
          <div className="flex items-center justify-between mb-2.5">
            <div className="flex items-center gap-2">
              <GitBranch className="w-3.5 h-3.5 text-stone-700" />
              <h2 className="text-xs font-semibold text-stone-900">
                Version History · {artifact.name}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setHistoryOpen(false)}
              className="p-1 rounded-md text-stone-400 hover:text-stone-800 hover:bg-stone-100"
              aria-label="Close version history"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-2 max-h-44 overflow-y-auto">
            {[...artifact.versions].reverse().map((ver) => {
              const isCurrent = ver.version === latestVersion;
              return (
                <div
                  key={ver.version}
                  className="flex items-start justify-between gap-4 px-3 py-2.5 rounded-lg border border-stone-900/8 bg-[#FAF9F6]"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-mono-tabular font-semibold text-stone-950">
                        v{ver.version}
                      </span>
                      <span aria-hidden="true" className="text-stone-300">·</span>
                      <span className="text-stone-700 font-medium">{ver.author}</span>
                      <span aria-hidden="true" className="text-stone-300">·</span>
                      <span className="font-mono-tabular text-stone-500">{ver.timestamp}</span>
                      {isCurrent && (
                        <>
                          <span aria-hidden="true" className="text-stone-300">·</span>
                          <span className="text-emerald-800 font-medium">Current</span>
                        </>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-stone-600">{ver.summary}</p>
                    {ver.provenance && ver.provenance.length > 0 && (
                      <div className="mt-1 text-[11px] text-stone-500">
                        Provenance: {ver.provenance.join(' · ')}
                      </div>
                    )}
                  </div>

                  {!isCurrent && ver.markdownBlocks && (
                    <button
                      type="button"
                      onClick={() => onRestoreVersion(artifact.id, ver.version)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-stone-900/12 bg-white text-[11px] font-medium text-stone-700 hover:text-stone-950 hover:border-stone-900/30 shrink-0"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Restore v{ver.version}</span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Main Native-Looking Document / Artifact Canvas */}
      <div className="flex-1 min-h-0 overflow-y-auto px-6 md:px-10 py-7">
        <div className="max-w-[740px] mx-auto pb-10">
          {/* Pending Transform Banner if this artifact has an unreviewed proposal */}
          {pendingProposalForArtifact && (
            <div className="mb-6 rounded-xl border border-amber-700/25 bg-amber-50/70 p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-semibold text-stone-950">
                    Proposed Change Awaiting Review · {pendingProposalForArtifact.targetArtifactName}
                  </div>
                  <p className="mt-1 text-xs text-stone-700 leading-relaxed">
                    {pendingProposalForArtifact.rationale}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onRejectProposal(pendingProposalForArtifact.id)}
                    className="px-3 py-1.5 rounded-lg border border-stone-900/15 bg-white text-xs font-medium text-stone-700 hover:text-stone-950 transition-colors"
                  >
                    Reject
                  </button>
                  <button
                    type="button"
                    onClick={() => onAcceptProposal(pendingProposalForArtifact.id)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-stone-900 text-white text-xs font-medium hover:bg-stone-800 transition-colors"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Accept & Apply (v{latestVersion + 1})</span>
                  </button>
                </div>
              </div>

              {/* Compact Before/After Diff Preview */}
              <div className="mt-3 rounded-lg border border-stone-900/10 bg-white p-3 font-mono-tabular text-[11.5px] leading-relaxed overflow-x-auto">
                <div className="text-stone-500 whitespace-pre-wrap">
                  {pendingProposalForArtifact.beforeExcerpt}
                </div>
                <div className="mt-2 pt-2 border-t border-stone-900/8 text-emerald-900 bg-emerald-50/80 rounded px-2 py-1.5 whitespace-pre-wrap">
                  + ## {pendingProposalForArtifact.newBlock.heading}
                  {'\n'}
                  {pendingProposalForArtifact.newBlock.body
                    .split('\n')
                    .map((line) => `+ ${line}`)
                    .join('\n')}
                </div>
              </div>
            </div>
          )}

          {/* 1. PDF RESEARCH PAPER PREVIEW */}
          {artifact.type === 'pdf' && artifact.pdfSections && (
            <div className="bg-white rounded-xl border border-stone-900/10 shadow-[0_1px_3px_rgba(28,25,23,0.04)] px-8 py-9 space-y-8">
              <div className="pb-5 border-b border-stone-900/8">
                <div className="text-[11px] font-mono-tabular text-stone-500">
                  {artifact.metaAuthor} · {artifact.name}
                </div>
                <h2 className="mt-2 font-display text-2xl font-semibold text-stone-950 tracking-tight leading-snug text-balance">
                  {artifact.displayTitle}
                </h2>
                <p className="mt-2 text-xs text-stone-600 leading-relaxed">
                  {artifact.summary}
                </p>
              </div>

              {artifact.pdfSections.map((sec) => (
                <div key={sec.id} className="space-y-3">
                  <div className="flex items-baseline justify-between gap-4">
                    <h3 className="text-sm font-semibold text-stone-950">
                      <span className="font-mono-tabular text-stone-500 mr-2">
                        {sec.sectionNumber}
                      </span>
                      {sec.heading}
                    </h3>
                    <span className="font-mono-tabular text-[11px] text-stone-400 shrink-0">
                      p. {sec.pageNumber}
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    {sec.paragraphs.map((p) => {
                      const active = isUnitActive(p.id);
                      return (
                        <div
                          key={p.id}
                          ref={registerUnitRef(p.id)}
                          role="button"
                          tabIndex={0}
                          onClick={() =>
                            onSelectUnit({
                              artifactId: artifact.id,
                              unitId: p.id,
                              unitLabel: `${sec.sectionNumber} · p.${sec.pageNumber}`,
                              unitKind: 'paragraph',
                              excerpt: p.text,
                              locationMeta: `Page ${sec.pageNumber}`,
                            })
                          }
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              onSelectUnit({
                                artifactId: artifact.id,
                                unitId: p.id,
                                unitLabel: `${sec.sectionNumber} · p.${sec.pageNumber}`,
                                unitKind: 'paragraph',
                                excerpt: p.text,
                                locationMeta: `Page ${sec.pageNumber}`,
                              });
                            }
                          }}
                          className={`group rounded-lg px-3.5 py-2.5 -mx-3.5 transition-colors cursor-pointer ${
                            active
                              ? 'bg-stone-100 ring-1 ring-stone-900/25'
                              : 'hover:bg-stone-50'
                          }`}
                        >
                          <p className="text-[14.5px] leading-[1.72] text-stone-800">
                            {p.text}
                          </p>
                          <div className="mt-1.5 flex items-center justify-between gap-3">
                            {p.citationTarget ? (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onNavigateArtifact(
                                    p.citationTarget!.artifactId,
                                    p.citationTarget!.unitId
                                  );
                                }}
                                className="inline-flex items-center gap-1 text-[11.5px] font-medium text-sky-800 hover:underline"
                              >
                                <ArrowUpRight className="w-3 h-3" />
                                <span>{p.citationTarget.label}</span>
                              </button>
                            ) : (
                              <span />
                            )}
                            <span
                              className={`text-[11px] transition-opacity ${
                                active
                                  ? 'text-stone-700 opacity-100 font-medium'
                                  : 'text-stone-400 opacity-0 group-hover:opacity-100'
                              }`}
                            >
                              {active ? 'Selected for Agent' : 'Click to select'}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* 2. MARKDOWN NOTE PREVIEW */}
          {artifact.type === 'markdown' && artifact.markdownBlocks && (
            <div className="bg-white rounded-xl border border-stone-900/10 shadow-[0_1px_3px_rgba(28,25,23,0.04)] px-8 py-9">
              <div className="pb-5 mb-6 border-b border-stone-900/8">
                <h2 className="font-display text-2xl font-semibold text-stone-950 tracking-tight">
                  {artifact.displayTitle}
                </h2>
                <div className="mt-1.5 text-xs text-stone-500">
                  {artifact.metaAuthor} · Updated {artifact.updatedAt} · Version {latestVersion}
                </div>
              </div>

              {mdViewMode === 'raw' ? (
                <pre className="font-mono-tabular text-[12.5px] leading-relaxed text-stone-800 whitespace-pre-wrap bg-[#FAF9F6] p-5 rounded-lg border border-stone-900/8">
                  {rawMarkdownText}
                </pre>
              ) : (
                <div className="space-y-6">
                  {artifact.markdownBlocks.map((block) => {
                    const active = isUnitActive(block.id);
                    return (
                      <div
                        key={block.id}
                        ref={registerUnitRef(block.id)}
                        role="button"
                        tabIndex={0}
                        onClick={() =>
                          onSelectUnit({
                            artifactId: artifact.id,
                            unitId: block.id,
                            unitLabel: block.heading,
                            unitKind: 'section',
                            excerpt: block.body,
                          })
                        }
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            onSelectUnit({
                              artifactId: artifact.id,
                              unitId: block.id,
                              unitLabel: block.heading,
                              unitKind: 'section',
                              excerpt: block.body,
                            });
                          }
                        }}
                        className={`rounded-lg px-4 py-3 -mx-4 transition-colors cursor-pointer ${
                          active
                            ? 'bg-stone-100 ring-1 ring-stone-900/25'
                            : block.isNew
                              ? 'bg-emerald-50/55 border border-emerald-900/15'
                              : 'hover:bg-stone-50'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-3">
                          <h3 className="text-[15px] font-semibold text-stone-950">
                            {block.heading}
                          </h3>
                          {block.isNew && (
                            <span className="font-mono-tabular text-[11px] font-medium text-emerald-800">
                              Added in v{latestVersion}
                            </span>
                          )}
                        </div>
                        <div className="mt-2 text-[14.5px] leading-[1.72] text-stone-800 whitespace-pre-line">
                          {block.body}
                        </div>
                        {block.citationTarget && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onNavigateArtifact(
                                block.citationTarget!.artifactId,
                                block.citationTarget!.unitId
                              );
                            }}
                            className="mt-2 inline-flex items-center gap-1 text-[11.5px] font-medium text-sky-800 hover:underline"
                          >
                            <ArrowUpRight className="w-3 h-3" />
                            <span>Source: {block.citationTarget.label}</span>
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* 3. WORD DOCUMENT PREVIEW */}
          {artifact.type === 'docx' && artifact.docxBlocks && (
            <div className="bg-white rounded-xl border border-stone-900/10 shadow-[0_1px_3px_rgba(28,25,23,0.04)] px-9 py-10 space-y-6">
              <div className="pb-5 border-b border-stone-900/8">
                <div className="text-[11px] font-mono-tabular text-stone-500">
                  Word Document · {artifact.name}
                </div>
                <h2 className="mt-1.5 font-display text-2xl font-semibold text-stone-950">
                  {artifact.displayTitle}
                </h2>
              </div>

              {artifact.docxBlocks.map((blk) => {
                const active = isUnitActive(blk.id);
                return (
                  <div
                    key={blk.id}
                    ref={registerUnitRef(blk.id)}
                    onClick={() =>
                      onSelectUnit({
                        artifactId: artifact.id,
                        unitId: blk.id,
                        unitLabel: blk.sectionTitle,
                        unitKind: 'section',
                        excerpt: blk.body,
                      })
                    }
                    className={`rounded-lg px-4 py-3 -mx-4 cursor-pointer transition-colors ${
                      active ? 'bg-stone-100 ring-1 ring-stone-900/25' : 'hover:bg-stone-50'
                    }`}
                  >
                    <h3 className="text-sm font-semibold text-stone-950">
                      {blk.sectionTitle}
                    </h3>
                    <p className="mt-1.5 text-[14.5px] leading-[1.7] text-stone-800">
                      {blk.body}
                    </p>
                    {blk.reviewComment && (
                      <div className="mt-2.5 rounded-lg border border-stone-900/10 bg-[#FAF9F6] px-3 py-2 text-xs text-stone-600">
                        <span className="font-semibold text-stone-900">
                          Review remark ({blk.reviewComment.author}):
                        </span>{' '}
                        {blk.reviewComment.note}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* 4. IMAGE / INTERACTIVE DIAGRAM PREVIEW */}
          {artifact.type === 'image' && artifact.diagramRegions && (
            <div className="bg-white rounded-xl border border-stone-900/10 shadow-[0_1px_3px_rgba(28,25,23,0.04)] p-6 space-y-5">
              <div>
                <h2 className="font-display text-xl font-semibold text-stone-950">
                  {artifact.displayTitle}
                </h2>
                <p className="mt-1 text-xs text-stone-500">
                  Click any region inside Diagram.png to inspect its role and jump to cited passages.
                </p>
              </div>

              <div className="rounded-xl border border-stone-900/10 bg-[#FAF9F6] p-4 overflow-x-auto">
                <svg viewBox="0 0 660 440" className="w-full h-auto block">
                  <defs>
                    <pattern
                      id="diagram-grid"
                      width="20"
                      height="20"
                      patternUnits="userSpaceOnUse"
                    >
                      <path
                        d="M 20 0 L 0 0 0 20"
                        fill="none"
                        stroke="rgba(28,25,23,0.045)"
                        strokeWidth="1"
                      />
                    </pattern>
                    <marker
                      id="diagram-arrow"
                      viewBox="0 0 10 10"
                      refX="8"
                      refY="5"
                      markerWidth="6"
                      markerHeight="6"
                      orient="auto-start-reverse"
                    >
                      <path d="M 0 1 L 8 5 L 0 9 z" fill="#57534E" />
                    </marker>
                  </defs>
                  <rect width="660" height="440" fill="url(#diagram-grid)" rx="8" />

                  {/* Directional Edges */}
                  {artifact.diagramEdges?.map((edge, idx) => {
                    const from = artifact.diagramRegions?.find((r) => r.id === edge.from);
                    const to = artifact.diagramRegions?.find((r) => r.id === edge.to);
                    if (!from || !to) return null;
                    const x1 = from.x + from.w / 2;
                    const y1 = from.y + from.h / 2;
                    const x2 = to.x + to.w / 2;
                    const y2 = to.y + to.h / 2;
                    const dx = x2 - x1;
                    const dy = y2 - y1;
                    const len = Math.hypot(dx, dy) || 1;
                    const sx = x1 + (dx / len) * 68;
                    const sy = y1 + (dy / len) * 52;
                    const ex = x2 - (dx / len) * 68;
                    const ey = y2 - (dy / len) * 52;
                    const mx = (sx + ex) / 2;
                    const my = (sy + ey) / 2;

                    return (
                      <g key={`${edge.from}-${edge.to}-${idx}`}>
                        <line
                          x1={sx}
                          y1={sy}
                          x2={ex}
                          y2={ey}
                          stroke="#78716C"
                          strokeWidth="1.4"
                          markerEnd="url(#diagram-arrow)"
                        />
                        <rect
                          x={mx - 48}
                          y={my - 10}
                          width={96}
                          height={20}
                          rx={4}
                          fill="#FAF9F6"
                          stroke="rgba(28,25,23,0.12)"
                        />
                        <text
                          x={mx}
                          y={my + 3.5}
                          textAnchor="middle"
                          fontSize="10"
                          fontFamily="var(--font-mono)"
                          fill="#44403C"
                        >
                          {edge.label}
                        </text>
                      </g>
                    );
                  })}

                  {/* Clickable Diagram Regions */}
                  {artifact.diagramRegions.map((reg) => {
                    const selected = activeDiagramRegion?.id === reg.id;
                    return (
                      <g
                        key={reg.id}
                        ref={registerUnitRef(reg.id) as React.Ref<SVGGElement>}
                        className="cursor-pointer"
                        onClick={() =>
                          onSelectUnit({
                            artifactId: artifact.id,
                            unitId: reg.id,
                            unitLabel: `Region ${reg.code} · ${reg.title}`,
                            unitKind: 'region',
                            excerpt: reg.description,
                          })
                        }
                      >
                        <rect
                          x={reg.x}
                          y={reg.y}
                          width={reg.w}
                          height={reg.h}
                          rx={10}
                          fill={selected ? '#1C1917' : '#FFFFFF'}
                          stroke={selected ? '#1C1917' : 'rgba(28,25,23,0.2)'}
                          strokeWidth={selected ? 2 : 1.2}
                        />
                        <text
                          x={reg.x + 16}
                          y={reg.y + 26}
                          fontSize="10.5"
                          fontFamily="var(--font-mono)"
                          fill={selected ? '#D6D3D1' : '#78716C'}
                        >
                          REGION {reg.code}
                        </text>
                        <text
                          x={reg.x + 16}
                          y={reg.y + 50}
                          fontSize="13.5"
                          fontWeight="600"
                          fill={selected ? '#FFFFFF' : '#1C1917'}
                        >
                          {reg.title}
                        </text>
                        <text
                          x={reg.x + 16}
                          y={reg.y + 72}
                          fontSize="11"
                          fill={selected ? '#E7E5E4' : '#57534E'}
                        >
                          {reg.subtitle}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>

              {activeDiagramRegion && (
                <div className="rounded-lg border border-stone-900/10 bg-[#FAF9F6] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-semibold text-stone-950">
                      Region {activeDiagramRegion.code} · {activeDiagramRegion.title}
                    </div>
                    <p className="mt-1 text-xs text-stone-600 leading-relaxed">
                      {activeDiagramRegion.description}
                    </p>
                  </div>
                  {activeDiagramRegion.linkedArtifactId && (
                    <button
                      type="button"
                      onClick={() =>
                        onNavigateArtifact(
                          activeDiagramRegion.linkedArtifactId!,
                          activeDiagramRegion.linkedUnitId
                        )
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-stone-900/12 bg-white text-xs font-medium text-stone-800 hover:border-stone-900/30 shrink-0"
                    >
                      <span>Open {activeDiagramRegion.linkedLabel}</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          {/* 5. CODE FILE PREVIEW */}
          {artifact.type === 'code' && artifact.codeBlocks && (
            <div className="bg-white rounded-xl border border-stone-900/10 shadow-[0_1px_3px_rgba(28,25,23,0.04)] overflow-hidden">
              <div className="px-6 py-4 border-b border-stone-900/8 flex items-center justify-between">
                <div>
                  <h2 className="font-mono-tabular text-sm font-semibold text-stone-950">
                    {artifact.name}
                  </h2>
                  <p className="mt-0.5 text-xs text-stone-500">{artifact.summary}</p>
                </div>
                <span className="font-mono-tabular text-xs text-stone-500">
                  {artifact.codeLanguage || 'typescript'}
                </span>
              </div>

              <div className="divide-y divide-stone-900/6">
                {artifact.codeBlocks.map((blk) => {
                  const active = isUnitActive(blk.id);
                  return (
                    <div
                      key={blk.id}
                      ref={registerUnitRef(blk.id)}
                      onClick={() =>
                        onSelectUnit({
                          artifactId: artifact.id,
                          unitId: blk.id,
                          unitLabel: blk.symbolName,
                          unitKind: 'code-block',
                          excerpt: blk.lines.join('\n'),
                          locationMeta: `Lines ${blk.startLine}–${blk.startLine + blk.lines.length - 1}`,
                        })
                      }
                      className={`px-5 py-4 cursor-pointer transition-colors ${
                        active ? 'bg-stone-100' : 'hover:bg-stone-50/70'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-2 text-xs">
                        <span className="font-mono-tabular font-semibold text-stone-900">
                          {blk.symbolName}
                        </span>
                        <span className="text-stone-500">{blk.annotation}</span>
                      </div>
                      <div className="rounded-lg border border-stone-900/8 bg-[#FAF9F6] px-3 py-2.5 overflow-x-auto">
                        {blk.lines.map((line, i) => (
                          <div
                            key={i}
                            className="flex items-baseline gap-4 font-mono-tabular text-[12px] leading-6"
                          >
                            <span className="w-6 text-right text-stone-400 select-none shrink-0">
                              {blk.startLine + i}
                            </span>
                            <code className="text-stone-800 whitespace-pre">{line}</code>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 6. PRESENTATION PREVIEW */}
          {artifact.type === 'presentation' && artifact.slides && (
            <div className="space-y-4">
              {(() => {
                const slide = artifact.slides[activeSlideIndex] || artifact.slides[0];
                if (!slide) return null;
                return (
                  <div
                    ref={registerUnitRef(slide.id)}
                    className="bg-white rounded-xl border border-stone-900/10 shadow-[0_1px_3px_rgba(28,25,23,0.04)] p-8 space-y-6"
                  >
                    <div className="flex items-center justify-between text-xs text-stone-500">
                      <span className="font-mono-tabular">
                        Slide {slide.slideNumber} of {artifact.slides.length}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={activeSlideIndex === 0}
                          onClick={() => setActiveSlideIndex((i) => Math.max(0, i - 1))}
                          className="p-1.5 rounded-md border border-stone-900/10 disabled:opacity-35 hover:bg-stone-50"
                          aria-label="Previous slide"
                        >
                          <ChevronLeft className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={activeSlideIndex >= artifact.slides.length - 1}
                          onClick={() =>
                            setActiveSlideIndex((i) =>
                              Math.min(artifact.slides!.length - 1, i + 1)
                            )
                          }
                          className="p-1.5 rounded-md border border-stone-900/10 disabled:opacity-35 hover:bg-stone-50"
                          aria-label="Next slide"
                        >
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div>
                      <h2 className="font-display text-2xl font-semibold text-stone-950 tracking-tight">
                        {slide.title}
                      </h2>
                      <p className="mt-1.5 text-sm text-stone-600">{slide.subtitle}</p>
                    </div>

                    <div className="space-y-2.5">
                      {slide.bullets.map((b) => {
                        const active = isUnitActive(b.id);
                        return (
                          <div
                            key={b.id}
                            onClick={() =>
                              onSelectUnit({
                                artifactId: artifact.id,
                                unitId: b.id,
                                unitLabel: `Slide ${slide.slideNumber}`,
                                unitKind: 'slide',
                                excerpt: b.text,
                              })
                            }
                            className={`flex items-start gap-3 px-3.5 py-2.5 rounded-lg cursor-pointer transition-colors ${
                              active
                                ? 'bg-stone-100 ring-1 ring-stone-900/25'
                                : 'bg-[#FAF9F6] hover:bg-stone-100/70'
                            }`}
                          >
                            <ArrowRight className="w-3.5 h-3.5 mt-1 text-stone-500 shrink-0" />
                            <span className="text-sm text-stone-800 leading-relaxed">
                              {b.text}
                            </span>
                          </div>
                        );
                      })}
                    </div>

                    <div className="pt-4 border-t border-stone-900/8 flex flex-wrap items-center justify-between gap-3 text-xs text-stone-500">
                      <span>Speaker notes: {slide.speakerNotes}</span>
                      {slide.diagramRef && (
                        <button
                          type="button"
                          onClick={() =>
                            onNavigateArtifact(
                              slide.diagramRef!.artifactId,
                              slide.diagramRef!.unitId
                            )
                          }
                          className="inline-flex items-center gap-1 font-medium text-sky-800 hover:underline"
                        >
                          <ArrowUpRight className="w-3.5 h-3.5" />
                          <span>{slide.diagramRef.label}</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })()}

              {/* Slide Thumbnail Strip */}
              <div className="grid grid-cols-3 gap-2.5">
                {artifact.slides.map((sl, idx) => (
                  <button
                    key={sl.id}
                    type="button"
                    onClick={() => setActiveSlideIndex(idx)}
                    className={`text-left p-3 rounded-lg border transition-colors ${
                      idx === activeSlideIndex
                        ? 'bg-white border-stone-900 shadow-sm'
                        : 'bg-white/70 border-stone-900/10 hover:border-stone-900/25'
                    }`}
                  >
                    <div className="font-mono-tabular text-[10.5px] text-stone-500">
                      Slide {sl.slideNumber}
                    </div>
                    <div className="mt-0.5 text-xs font-medium text-stone-900 truncate">
                      {sl.title}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Selection Context Bar */}
      {selection && selection.artifactId === artifact.id && (
        <div className="px-6 py-2.5 border-t border-stone-900/8 bg-white flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0 text-xs">
            <Sparkles className="w-3.5 h-3.5 text-stone-600 shrink-0" />
            <span className="font-medium text-stone-900 shrink-0">
              Selected: {selection.unitLabel}
            </span>
            <span className="text-stone-500 truncate">
              “{selection.excerpt}”
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onAskAboutSelection(selection)}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-stone-900 text-white text-xs font-medium hover:bg-stone-800 transition-colors whitespace-nowrap"
            >
              <MessageSquare className="w-3 h-3" />
              <span>Ask Agent about selection</span>
            </button>
            <button
              type="button"
              onClick={() => onSelectUnit(null)}
              className="p-1 rounded-md text-stone-400 hover:text-stone-800"
              aria-label="Clear selection"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
};
