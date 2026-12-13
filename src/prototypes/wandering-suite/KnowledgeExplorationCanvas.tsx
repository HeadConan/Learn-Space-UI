import React, { useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Edit3,
  GitBranch,
  Link2,
  Plus,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react';
import {
  EXPLORATION_DIRECTIONS,
  EXPLORATION_SECTIONS,
  INITIAL_EXPLORATION_EDGES,
  INITIAL_EXPLORATION_NODES,
  type ExplorationEdge,
  type ExplorationNode,
  type ExplorationNodeKind,
} from './suiteData';
import { WanderingSceneChrome } from './WanderingSceneChrome';
import type { ThemeMode } from '../../components/onboarding/LeftRail';

interface KnowledgeExplorationCanvasProps {
  onNavigate: (path: string) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
}

const NODE_W = 286;
const NODE_H = 148;

const KIND_LABELS: Record<ExplorationNodeKind, string> = {
  concept: 'Physical Concept',
  evidence: 'Empirical Case',
  rhetoric: 'Rhetorical Pattern',
  'agent-synthesis': 'Agent Synthesis',
};

export const KnowledgeExplorationCanvas: React.FC<
  KnowledgeExplorationCanvasProps
> = ({ onNavigate, theme, onToggleTheme }) => {
  const [nodes, setNodes] = useState<ExplorationNode[]>(INITIAL_EXPLORATION_NODES);
  const [edges, setEdges] = useState<ExplorationEdge[]>(INITIAL_EXPLORATION_EDGES);
  const [directionId, setDirectionId] = useState(EXPLORATION_DIRECTIONS[0].id);
  const [expandedNodeIds, setExpandedNodeIds] = useState<Record<string, boolean>>({
    'en-5': true,
  });
  const [editingNodeId, setEditingNodeId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editSummary, setEditSummary] = useState('');
  const [connectSourceId, setConnectSourceId] = useState<string | null>(null);
  const [connectMode, setConnectMode] = useState(false);
  const [agentAddedCounterExample, setAgentAddedCounterExample] = useState(false);

  const dragRef = useRef<{
    id: string;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);

  const activeDirection = useMemo(
    () =>
      EXPLORATION_DIRECTIONS.find((d) => d.id === directionId) ||
      EXPLORATION_DIRECTIONS[0],
    [directionId]
  );

  const nodeMap = useMemo(() => {
    const map = new Map<string, ExplorationNode>();
    nodes.forEach((n) => map.set(n.id, n));
    return map;
  }, [nodes]);

  const handlePointerDownNode = (
    e: React.PointerEvent<HTMLDivElement>,
    node: ExplorationNode
  ) => {
    if ((e.target as HTMLElement).closest('button, input, textarea')) return;
    if (connectMode) {
      if (!connectSourceId) {
        setConnectSourceId(node.id);
      } else if (connectSourceId !== node.id) {
        const exists = edges.some(
          (ed) =>
            (ed.from === connectSourceId && ed.to === node.id) ||
            (ed.from === node.id && ed.to === connectSourceId)
        );
        if (!exists) {
          setEdges((prev) => [
            ...prev,
            {
              id: `ee-${Date.now()}`,
              from: connectSourceId,
              to: node.id,
              label: 'relates to',
              relation: 'drives',
            },
          ]);
        }
        setConnectSourceId(null);
        setConnectMode(false);
      }
      return;
    }

    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      id: node.id,
      startX: e.clientX,
      startY: e.clientY,
      origX: node.x,
      origY: node.y,
    };
  };

  const handlePointerMoveNode = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d) return;
    const dx = e.clientX - d.startX;
    const dy = e.clientY - d.startY;
    setNodes((prev) =>
      prev.map((n) =>
        n.id === d.id
          ? {
              ...n,
              x: Math.max(24, Math.min(1040, d.origX + dx)),
              y: Math.max(36, Math.min(440, d.origY + dy)),
            }
          : n
      )
    );
  };

  const handlePointerUpNode = () => {
    dragRef.current = null;
  };

  const handleAddNoteBlock = () => {
    const id = `en-user-${Date.now()}`;
    const newNode: ExplorationNode = {
      id,
      kind: 'concept',
      title: 'New Learner Hypothesis',
      summary: 'Double-click edit to capture how this mechanism links to your speaking examples.',
      details: 'Draft your own synthesis or connect this node to an empirical case on the left.',
      annotation: 'Learner note',
      x: 966,
      y: 382,
    };
    setNodes((prev) => [...prev, newNode]);
    setEditingNodeId(id);
    setEditTitle(newNode.title);
    setEditSummary(newNode.summary);
  };

  const handleAgentGenerateBridgeBlock = () => {
    if (agentAddedCounterExample) return;
    const id = 'en-agent-bridge';
    const newNode: ExplorationNode = {
      id,
      kind: 'agent-synthesis',
      title: 'Drought-Canopy Coupled Rule',
      summary:
        'Evaporative pavers require retained moisture; canopy shade prevents heat from hitting stone in the first place.',
      details:
        'Generated from your Reading Assessment Q3 & Q6 synthesis. Bridges P03 empirical mechanism directly into Speaking Task 1 concession clauses.',
      annotation: 'Agent Synthesis · Linked to P02 & P03',
      x: 966,
      y: 78,
    };
    setNodes((prev) => [...prev, newNode]);
    setEdges((prev) => [
      ...prev,
      {
        id: 'ee-agent-1',
        from: 'en-4',
        to: id,
        label: 'resolves bottleneck',
        relation: 'exemplifies',
      },
    ]);
    setExpandedNodeIds((prev) => ({ ...prev, [id]: true }));
    setAgentAddedCounterExample(true);
  };

  const startEditing = (node: ExplorationNode) => {
    setEditingNodeId(node.id);
    setEditTitle(node.title);
    setEditSummary(node.summary);
  };

  const saveEdit = () => {
    if (!editingNodeId) return;
    setNodes((prev) =>
      prev.map((n) =>
        n.id === editingNodeId
          ? {
              ...n,
              title: editTitle.trim() || n.title,
              summary: editSummary.trim() || n.summary,
            }
          : n
      )
    );
    setEditingNodeId(null);
  };

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden studio-ambient-bg text-stone-900 dark:text-[#F3F2EE]">
      <WanderingSceneChrome
        currentScene="exploration"
        onNavigate={onNavigate}
        theme={theme}
        onToggleTheme={onToggleTheme}
      />

      {/* Topic & Agent Direction Control Strip */}
      <div className="px-4 sm:px-6 py-3 border-b border-stone-900/8 dark:border-white/[0.08] bg-[#FAF8F4]/78 dark:bg-[#0D0D12]/82 backdrop-blur-md flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="space-y-0.5 min-w-0">
          <div className="flex items-center gap-2 text-xs text-stone-500 dark:text-zinc-400">
            <GitBranch className="w-3.5 h-3.5 text-[#B85435] dark:text-[#E28564]" />
            <span>Active Exploration Direction:</span>
            <span className="font-medium text-stone-900 dark:text-zinc-100">
              {activeDirection.label}
            </span>
          </div>
          <p className="text-xs text-stone-500 dark:text-zinc-400 truncate max-w-2xl">
            {activeDirection.focusPrompt}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Direction Switcher */}
          <div className="flex items-center gap-1 p-1 rounded-lg bg-stone-900/5 dark:bg-white/[0.05] border border-stone-900/8 dark:border-white/[0.08]">
            {EXPLORATION_DIRECTIONS.map((dir) => (
              <button
                key={dir.id}
                type="button"
                onClick={() => setDirectionId(dir.id)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  directionId === dir.id
                    ? 'bg-stone-900 dark:bg-[#F3F2EE] text-white dark:text-[#0B0B0E]'
                    : 'text-stone-600 dark:text-zinc-400 hover:text-stone-950 dark:hover:text-white'
                }`}
              >
                {dir.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => {
              setConnectMode((v) => !v);
              setConnectSourceId(null);
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              connectMode
                ? 'border-[#B85435] dark:border-[#E28564] bg-[#B85435]/12 dark:bg-[#E28564]/18 text-[#B85435] dark:text-[#E89373]'
                : 'border-stone-900/12 dark:border-white/[0.12] bg-white/80 dark:bg-white/[0.04] text-stone-700 dark:text-zinc-200'
            }`}
          >
            <Link2 className="w-3.5 h-3.5" />
            <span>
              {connectMode
                ? connectSourceId
                  ? 'Click Target Node...'
                  : 'Click Source Node...'
                : 'Connect Nodes'}
            </span>
          </button>

          <button
            type="button"
            onClick={handleAddNoteBlock}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-stone-900/12 dark:border-white/[0.12] bg-white/80 dark:bg-white/[0.04] text-xs font-medium text-stone-700 dark:text-zinc-200 hover:border-stone-900/25 dark:hover:border-white/25 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Note</span>
          </button>

          <button
            type="button"
            disabled={agentAddedCounterExample}
            onClick={handleAgentGenerateBridgeBlock}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#B85435] dark:bg-[#D97757] text-white text-xs font-medium hover:opacity-90 disabled:opacity-45 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>
              {agentAddedCounterExample ? 'Synthesis Added' : 'Agent: Synthesize Bridge'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setNodes(INITIAL_EXPLORATION_NODES);
              setEdges(INITIAL_EXPLORATION_EDGES);
              setAgentAddedCounterExample(false);
              setConnectMode(false);
              setConnectSourceId(null);
            }}
            title="Reset workspace"
            className="p-1.5 rounded-lg border border-stone-900/12 dark:border-white/[0.12] text-stone-600 dark:text-zinc-400 hover:text-stone-900 dark:hover:text-white cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Main Spatial Knowledge Canvas */}
      <div className="relative flex-1 overflow-auto">
        <div className="relative min-w-[1340px] min-h-[610px] w-full h-full">
          {/* Section Frames */}
          {EXPLORATION_SECTIONS.map((sec) => (
            <div
              key={sec.id}
              style={{ left: sec.x, top: sec.y, width: sec.w, height: sec.h }}
              className="absolute rounded-2xl border border-stone-900/8 dark:border-white/[0.08] bg-stone-900/[0.02] dark:bg-white/[0.015] p-4 pointer-events-none"
            >
              <div className="font-display text-sm font-semibold text-stone-800 dark:text-zinc-200">
                {sec.label}
              </div>
              <div className="text-[11px] text-stone-500 dark:text-zinc-400 mt-0.5">
                {sec.subtitle}
              </div>
            </div>
          ))}

          {/* SVG Semantic Connectors */}
          <svg
            className="absolute inset-0 w-full h-full pointer-events-none"
            aria-hidden="true"
          >
            {edges.map((edge) => {
              const fromNode = nodeMap.get(edge.from);
              const toNode = nodeMap.get(edge.to);
              if (!fromNode || !toNode) return null;

              const x1 = fromNode.x + NODE_W;
              const y1 = fromNode.y + NODE_H * 0.45;
              const x2 = toNode.x;
              const y2 = toNode.y + NODE_H * 0.45;
              const cx1 = x1 + (x2 - x1) * 0.5;
              const cx2 = x2 - (x2 - x1) * 0.5;
              const midX = (x1 + x2) * 0.5;
              const midY = (y1 + y2) * 0.5;

              const isContrast = edge.relation === 'contrasts';
              return (
                <g key={edge.id}>
                  <path
                    d={`M ${x1} ${y1} C ${cx1} ${y1}, ${cx2} ${y2}, ${x2} ${y2}`}
                    fill="none"
                    stroke="currentColor"
                    className={
                      isContrast
                        ? 'text-[#B85435]/55 dark:text-[#E28564]/55'
                        : 'text-sky-700/45 dark:text-sky-400/45'
                    }
                    strokeWidth={2}
                    strokeDasharray={isContrast ? '5 4' : undefined}
                  />
                  <rect
                    x={midX - 50}
                    y={midY - 10}
                    width={100}
                    height={20}
                    rx={6}
                    className="fill-[#FAF8F4] dark:fill-[#14141A] stroke-stone-900/10 dark:stroke-white/10"
                  />
                  <text
                    x={midX}
                    y={midY + 3.5}
                    textAnchor="middle"
                    className="fill-stone-600 dark:fill-zinc-300 text-[10px] font-medium"
                  >
                    {edge.label}
                  </text>
                </g>
              );
            })}
          </svg>

          {/* Draggable, Editable Knowledge Nodes */}
          {nodes.map((node) => {
            const isExpanded = Boolean(expandedNodeIds[node.id]);
            const isEditing = editingNodeId === node.id;
            const isConnectOrigin = connectSourceId === node.id;
            const isAgentNode = node.kind === 'agent-synthesis';

            return (
              <div
                key={node.id}
                onPointerDown={(e) => handlePointerDownNode(e, node)}
                onPointerMove={handlePointerMoveNode}
                onPointerUp={handlePointerUpNode}
                style={{
                  left: node.x,
                  top: node.y,
                  width: NODE_W,
                  zIndex: isEditing || isExpanded ? 24 : 12,
                }}
                className={`absolute rounded-xl border p-4 select-none transition-shadow ${
                  connectMode ? 'cursor-crosshair' : 'cursor-grab active:cursor-grabbing'
                } ${
                  isConnectOrigin
                    ? 'border-[#B85435] dark:border-[#E28564] ring-2 ring-[#B85435]/30 bg-[#FAF8F4] dark:bg-[#16161E]'
                    : isAgentNode
                      ? 'border-[#B85435]/35 dark:border-[#E28564]/35 bg-[#FAF8F4] dark:bg-[#15141A] shadow-md'
                      : 'border-stone-900/12 dark:border-white/[0.11] bg-[#FAF8F4]/95 dark:bg-[#121217]/95 shadow-sm hover:border-stone-900/24 dark:hover:border-white/24'
                }`}
              >
                {/* Kind + Actions */}
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span
                    className={`text-[10.5px] font-mono-tabular ${
                      isAgentNode
                        ? 'text-[#B85435] dark:text-[#E89373] font-medium'
                        : 'text-stone-500 dark:text-zinc-400'
                    }`}
                  >
                    {KIND_LABELS[node.kind]}
                  </span>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => startEditing(node)}
                      title="Edit node"
                      className="p-1 rounded text-stone-400 hover:text-stone-900 dark:hover:text-white cursor-pointer"
                    >
                      <Edit3 className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedNodeIds((prev) => ({
                          ...prev,
                          [node.id]: !prev[node.id],
                        }))
                      }
                      title={isExpanded ? 'Collapse details' : 'Expand details'}
                      className="p-1 rounded text-stone-400 hover:text-stone-900 dark:hover:text-white cursor-pointer"
                    >
                      {isExpanded ? (
                        <ChevronUp className="w-3.5 h-3.5" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>

                {isEditing ? (
                  <div className="space-y-2">
                    <input
                      type="text"
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-stone-900/15 dark:border-white/15 bg-white dark:bg-[#0D0D11] text-xs font-semibold"
                    />
                    <textarea
                      rows={3}
                      value={editSummary}
                      onChange={(e) => setEditSummary(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-stone-900/15 dark:border-white/15 bg-white dark:bg-[#0D0D11] text-xs leading-relaxed"
                    />
                    <div className="flex justify-end gap-1.5">
                      <button
                        type="button"
                        onClick={() => setEditingNodeId(null)}
                        className="p-1 rounded text-stone-500 hover:text-stone-900 dark:hover:text-white cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={saveEdit}
                        className="px-2.5 py-1 rounded bg-stone-900 dark:bg-[#F3F2EE] text-white dark:text-[#0B0B0E] text-[11px] font-medium cursor-pointer"
                      >
                        Save
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <h3 className="font-display text-sm font-semibold text-stone-900 dark:text-[#F3F2EE] leading-snug">
                      {node.title}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-stone-600 dark:text-zinc-300">
                      {node.summary}
                    </p>

                    {isExpanded && (
                      <div className="mt-3 pt-2.5 border-t border-stone-900/8 dark:border-white/[0.08] space-y-2">
                        <p className="text-[11.5px] leading-relaxed text-stone-600 dark:text-zinc-400">
                          {node.details}
                        </p>
                      </div>
                    )}

                    <div className="mt-2.5 pt-2 border-t border-stone-900/6 dark:border-white/[0.06] flex items-center justify-between text-[10.5px] font-mono-tabular text-stone-500 dark:text-zinc-400">
                      <span>{node.annotation}</span>
                      {node.id === 'en-5' && (
                        <button
                          type="button"
                          onClick={() => onNavigate('/wandering/production')}
                          className="text-[#B85435] dark:text-[#E89373] hover:underline cursor-pointer"
                        >
                          Practice Oral Thesis →
                        </button>
                      )}
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
