import React, { useMemo } from 'react';
import {
  ArrowUpRight,
  BookOpen,
  ChevronDown,
  Clock,
  FileCode2,
  FileSpreadsheet,
  FileText,
  FolderKanban,
  Image as ImageIcon,
  Link2,
  Presentation,
  Search,
  X,
} from 'lucide-react';
import {
  ARTIFACT_TYPE_LABELS,
  type ArtifactItem,
  type ArtifactRelation,
  type ArtifactSpace,
  type ArtifactType,
} from '../../data/artifactWorkspaceData';

interface ArtifactExplorerProps {
  spaces: ArtifactSpace[];
  activeSpaceId: string;
  onSelectSpace: (spaceId: string) => void;
  artifacts: ArtifactItem[];
  activeArtifactId: string;
  recentlyOpenedIds: string[];
  relations: ArtifactRelation[];
  searchQuery: string;
  onSearchChange: (q: string) => void;
  typeFilter: ArtifactType | 'all';
  onTypeFilterChange: (t: ArtifactType | 'all') => void;
  onSelectArtifact: (artifactId: string, unitId?: string) => void;
}

export function ArtifactTypeIcon({
  type,
  className = 'w-4 h-4',
}: {
  type: ArtifactType;
  className?: string;
}) {
  switch (type) {
    case 'pdf':
      return <BookOpen className={className} />;
    case 'markdown':
      return <FileText className={className} />;
    case 'docx':
      return <FileSpreadsheet className={className} />;
    case 'image':
      return <ImageIcon className={className} />;
    case 'code':
      return <FileCode2 className={className} />;
    case 'presentation':
      return <Presentation className={className} />;
  }
}

const FILTER_OPTIONS: { id: ArtifactType | 'all'; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'pdf', label: 'PDF' },
  { id: 'markdown', label: 'MD' },
  { id: 'docx', label: 'DOCX' },
  { id: 'image', label: 'PNG' },
  { id: 'code', label: 'Code' },
  { id: 'presentation', label: 'Deck' },
];

export const ArtifactExplorer: React.FC<ArtifactExplorerProps> = ({
  spaces,
  activeSpaceId,
  onSelectSpace,
  artifacts,
  activeArtifactId,
  recentlyOpenedIds,
  relations,
  searchQuery,
  onSearchChange,
  typeFilter,
  onTypeFilterChange,
  onSelectArtifact,
}) => {
  const spaceArtifacts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return artifacts.filter((item) => {
      if (activeSpaceId !== 'all' && item.spaceId !== activeSpaceId) return false;
      if (typeFilter !== 'all' && item.type !== typeFilter) return false;
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.displayTitle.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q)
      );
    });
  }, [artifacts, activeSpaceId, typeFilter, searchQuery]);

  const recentArtifacts = useMemo(() => {
    return recentlyOpenedIds
      .map((id) => artifacts.find((a) => a.id === id))
      .filter((a): a is ArtifactItem => Boolean(a))
      .slice(0, 3);
  }, [recentlyOpenedIds, artifacts]);

  const relatedItems = useMemo(() => {
    const list: {
      relation: ArtifactRelation;
      other: ArtifactItem;
      targetUnitId?: string;
      direction: 'outgoing' | 'incoming';
    }[] = [];

    for (const rel of relations) {
      if (rel.sourceId === activeArtifactId) {
        const other = artifacts.find((a) => a.id === rel.targetId);
        if (other) {
          list.push({
            relation: rel,
            other,
            targetUnitId: rel.targetUnitId,
            direction: 'outgoing',
          });
        }
      } else if (rel.targetId === activeArtifactId) {
        const other = artifacts.find((a) => a.id === rel.sourceId);
        if (other) {
          list.push({
            relation: rel,
            other,
            targetUnitId: rel.sourceUnitId,
            direction: 'incoming',
          });
        }
      }
    }
    return list;
  }, [relations, activeArtifactId, artifacts]);

  const currentSpace = spaces.find((s) => s.id === activeSpaceId);

  return (
    <aside
      aria-label="Artifact Explorer"
      className="w-[264px] shrink-0 border-r border-stone-900/8 dark:border-white/[0.08] bg-[#F6F5F1] dark:bg-[#0B0B0E] flex flex-col min-h-0 select-none"
    >
      {/* Space / Collection Selector */}
      <div className="px-3.5 pt-3.5 pb-3 border-b border-stone-900/8 dark:border-white/[0.08]">
        <div className="flex items-center justify-between gap-2 text-[11px] font-medium text-stone-500 dark:text-zinc-400 mb-1.5">
          <span className="inline-flex items-center gap-1.5">
            <FolderKanban className="w-3.5 h-3.5 text-stone-500 dark:text-zinc-400" />
            <span>Collection</span>
          </span>
          <span className="font-mono-tabular text-[10.5px] text-stone-400 dark:text-zinc-500">
            {spaceArtifacts.length} items
          </span>
        </div>

        <div className="relative">
          <select
            aria-label="Select research space"
            value={activeSpaceId}
            onChange={(e) => onSelectSpace(e.target.value)}
            className="w-full appearance-none bg-white dark:bg-[#141419] border border-stone-900/12 dark:border-white/[0.11] rounded-lg pl-2.5 pr-7 py-1.5 text-xs font-semibold text-stone-900 dark:text-[#F3F2EE] focus:outline-none focus:border-stone-900/35 dark:focus:border-white/30 cursor-pointer"
          >
            {spaces.map((space) => (
              <option key={space.id} value={space.id}>
                {space.name}
              </option>
            ))}
            <option value="all">All Spaces</option>
          </select>
          <ChevronDown className="w-3.5 h-3.5 text-stone-500 dark:text-zinc-400 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>

        {currentSpace && (
          <p className="mt-1.5 text-[11px] text-stone-500 dark:text-zinc-400 leading-snug truncate">
            {currentSpace.subtitle}
          </p>
        )}
      </div>

      {/* Search & Format Filter */}
      <div className="px-3 py-2.5 border-b border-stone-900/8 dark:border-white/[0.08] space-y-2">
        <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#141419] border border-stone-900/10 dark:border-white/[0.09]">
          <Search className="w-3.5 h-3.5 text-stone-400 dark:text-zinc-500 shrink-0" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Filter artifacts..."
            className="w-full bg-transparent text-xs text-stone-900 dark:text-zinc-100 placeholder:text-stone-400 dark:placeholder:text-zinc-500 focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="text-stone-400 hover:text-stone-700 dark:hover:text-white cursor-pointer"
              aria-label="Clear filter"
            >
              <X className="w-3 h-3" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1" role="tablist" aria-label="Filter by file type">
          {FILTER_OPTIONS.map((opt) => {
            const active = typeFilter === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => onTypeFilterChange(opt.id)}
                className={`px-2 py-1 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-stone-900 dark:bg-[#F3F2EE] text-white dark:text-[#0B0B0E]'
                    : 'text-stone-600 dark:text-zinc-400 hover:text-stone-900 dark:hover:text-white hover:bg-stone-900/6 dark:hover:bg-white/[0.07]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Scrollable File Tree + Recent + Related */}
      <div className="flex-1 min-h-0 overflow-y-auto px-2.5 py-3 space-y-5">
        {/* Artifacts List */}
        <div>
          <div className="px-1.5 mb-1.5 text-[11px] font-medium text-stone-500 dark:text-zinc-400">
            Artifacts
          </div>
          <div className="space-y-0.5">
            {spaceArtifacts.map((item) => {
              const active = item.id === activeArtifactId;
              const latestVersion = item.versions[item.versions.length - 1]?.version || 1;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectArtifact(item.id)}
                  className={`w-full text-left px-2.5 py-2 rounded-lg transition-colors flex items-start gap-2.5 cursor-pointer ${
                    active
                      ? 'bg-white dark:bg-[#16161C] border border-stone-900/12 dark:border-white/[0.14] shadow-[0_1px_2px_rgba(28,25,23,0.05)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]'
                      : 'border border-transparent hover:bg-stone-900/5 dark:hover:bg-white/[0.05]'
                  }`}
                >
                  <span
                    className={`mt-0.5 shrink-0 ${
                      active ? 'text-stone-900 dark:text-[#E28564]' : 'text-stone-500 dark:text-zinc-500'
                    }`}
                  >
                    <ArtifactTypeIcon type={item.type} className="w-4 h-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1.5">
                      <span
                        className={`text-xs truncate ${
                          active ? 'font-semibold text-stone-950 dark:text-[#F3F2EE]' : 'font-medium text-stone-800 dark:text-zinc-300'
                        }`}
                      >
                        {item.name}
                      </span>
                      <span className="font-mono-tabular text-[10px] text-stone-400 dark:text-zinc-500 shrink-0">
                        v{latestVersion}
                      </span>
                    </div>
                    <div className="mt-0.5 text-[11px] text-stone-500 dark:text-zinc-500 truncate">
                      {ARTIFACT_TYPE_LABELS[item.type]} · {item.extension}
                    </div>
                  </div>
                </button>
              );
            })}

            {spaceArtifacts.length === 0 && (
              <div className="px-2 py-4 text-center text-xs text-stone-400 dark:text-zinc-500">
                No matching artifacts
              </div>
            )}
          </div>
        </div>

        {/* Recently Opened */}
        {recentArtifacts.length > 0 && (
          <div className="pt-3 border-t border-stone-900/8 dark:border-white/[0.08]">
            <div className="px-1.5 mb-1.5 flex items-center gap-1.5 text-[11px] font-medium text-stone-500 dark:text-zinc-400">
              <Clock className="w-3 h-3" />
              <span>Recently Opened</span>
            </div>
            <div className="space-y-0.5">
              {recentArtifacts.map((item) => (
                <button
                  key={`recent-${item.id}`}
                  type="button"
                  onClick={() => onSelectArtifact(item.id)}
                  className={`w-full text-left px-2.5 py-1.5 rounded-md text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                    item.id === activeArtifactId
                      ? 'text-stone-950 dark:text-[#F3F2EE] font-medium bg-stone-900/6 dark:bg-white/[0.08]'
                      : 'text-stone-600 dark:text-zinc-400 hover:text-stone-900 dark:hover:text-white hover:bg-stone-900/4 dark:hover:bg-white/[0.05]'
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <ArtifactTypeIcon type={item.type} className="w-3.5 h-3.5 shrink-0 text-stone-400 dark:text-zinc-500" />
                    <span className="truncate">{item.name}</span>
                  </span>
                  <span className="font-mono-tabular text-[10px] text-stone-400 dark:text-zinc-500 shrink-0">
                    {item.extension}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Related Artifact Navigation */}
        <div className="pt-3 border-t border-stone-900/8 dark:border-white/[0.08]">
          <div className="px-1.5 mb-1.5 flex items-center gap-1.5 text-[11px] font-medium text-stone-500 dark:text-zinc-400">
            <Link2 className="w-3 h-3" />
            <span>Related Artifacts</span>
          </div>

          {relatedItems.length === 0 ? (
            <div className="px-2 py-2 text-[11px] text-stone-400 dark:text-zinc-500">
              No direct artifact links recorded.
            </div>
          ) : (
            <div className="space-y-1">
              {relatedItems.map(({ relation, other, targetUnitId, direction }) => (
                <button
                  key={relation.id}
                  type="button"
                  onClick={() => onSelectArtifact(other.id, targetUnitId)}
                  className="w-full text-left px-2.5 py-2 rounded-lg border border-stone-900/8 dark:border-white/[0.08] bg-white/75 dark:bg-[#111115] hover:bg-white dark:hover:bg-[#16161C] hover:border-stone-900/20 dark:hover:border-white/[0.16] transition-colors group cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="text-[10.5px] font-medium text-stone-500 dark:text-[#E28564]">
                      {direction === 'outgoing' ? `${relation.verb} →` : `← ${relation.verb}`}
                    </span>
                    <ArrowUpRight className="w-3 h-3 text-stone-400 dark:text-zinc-500 group-hover:text-stone-900 dark:group-hover:text-white transition-colors shrink-0" />
                  </div>
                  <div className="mt-0.5 flex items-center gap-1.5 text-xs font-medium text-stone-900 dark:text-[#F3F2EE] truncate">
                    <ArtifactTypeIcon type={other.type} className="w-3.5 h-3.5 text-stone-500 dark:text-zinc-400 shrink-0" />
                    <span className="truncate">{other.name}</span>
                  </div>
                  <div className="mt-0.5 text-[11px] text-stone-500 dark:text-zinc-400 line-clamp-2 leading-snug">
                    {relation.detail}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </aside>
  );
};
