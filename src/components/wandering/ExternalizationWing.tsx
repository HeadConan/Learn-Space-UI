import React, { useRef, useState } from 'react';
import { Plus, Link2, Sparkles, Check, Trash2, ArrowUpRight } from 'lucide-react';
import type { ExternalEdge, ExternalNode } from '../../data/wanderingWorkspaces';

interface ExternalizationWingProps {
  nodes: ExternalNode[];
  edges: ExternalEdge[];
  onChangeNodes: React.Dispatch<React.SetStateAction<ExternalNode[]>>;
  onChangeEdges: React.Dispatch<React.SetStateAction<ExternalEdge[]>>;
  onCrystallizeToCanvas: (summaryTitle: string, nodeCount: number) => void;
  compact?: boolean;
}

const NODE_TONES: Record<ExternalNode['tone'], string> = {
  amber: 'bg-[#FBE4C2] border-[#E7BA78] text-[#3B2608]',
  cobalt: 'bg-[#DCE6FF] border-[#A3B9FA] text-[#15224B]',
  sage: 'bg-[#D6F3DF] border-[#96D5AB] text-[#113520]',
  plum: 'bg-[#EED9EA] border-[#D0A1C8] text-[#3B1634]',
  paper: 'bg-white border-stone-900/12 text-stone-900',
};

export const ExternalizationWing: React.FC<ExternalizationWingProps> = ({
  nodes,
  edges,
  onChangeNodes,
  onChangeEdges,
  onCrystallizeToCanvas,
  compact = false,
}) => {
  const boardRef = useRef<HTMLDivElement | null>(null);
  const [connectMode, setConnectMode] = useState(false);
  const [connectFromId, setConnectFromId] = useState<string | null>(null);
  const [newNodeOpen, setNewNodeOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [crystallizedDone, setCrystallizedDone] = useState(false);
  const dragInfoRef = useRef<{
    id: string;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);

  const handleNodePointerDown = (
    node: ExternalNode,
    e: React.PointerEvent<HTMLDivElement>
  ) => {
    if ((e.target as HTMLElement).closest('button')) return;

    if (connectMode) {
      e.stopPropagation();
      if (!connectFromId) {
        setConnectFromId(node.id);
      } else if (connectFromId === node.id) {
        setConnectFromId(null);
      } else {
        const exists = edges.some(
          (ed) =>
            (ed.from === connectFromId && ed.to === node.id) ||
            (ed.from === node.id && ed.to === connectFromId)
        );
        if (!exists) {
          onChangeEdges((prev) => [
            ...prev,
            { id: `edge-${Date.now()}`, from: connectFromId, to: node.id },
          ]);
        }
        setConnectFromId(null);
      }
      return;
    }

    e.currentTarget.setPointerCapture(e.pointerId);
    dragInfoRef.current = {
      id: node.id,
      startX: e.clientX,
      startY: e.clientY,
      origX: node.x,
      origY: node.y,
    };
  };

  const handleNodePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragInfoRef.current;
    const board = boardRef.current;
    if (!drag || !board) return;

    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    const maxW = Math.max(120, board.clientWidth - 190);
    const maxH = Math.max(120, board.clientHeight - 86);

    const nextX = Math.max(12, Math.min(maxW, drag.origX + dx));
    const nextY = Math.max(12, Math.min(maxH, drag.origY + dy));

    onChangeNodes((prev) =>
      prev.map((n) => (n.id === drag.id ? { ...n, x: nextX, y: nextY } : n))
    );
  };

  const handleNodePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragInfoRef.current && e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    dragInfoRef.current = null;
  };

  const handleAddNode = (e: React.FormEvent) => {
    e.preventDefault();
    const title = newTitle.trim();
    if (!title) return;
    const tones: ExternalNode['tone'][] = ['amber', 'cobalt', 'sage', 'plum', 'paper'];
    onChangeNodes((prev) => [
      ...prev,
      {
        id: `node-${Date.now()}`,
        title,
        detail: '手动摘记的想法碎片',
        x: 40 + ((prev.length * 46) % 240),
        y: 44 + ((prev.length * 38) % 180),
        tone: tones[prev.length % tones.length],
      },
    ]);
    setNewTitle('');
    setNewNodeOpen(false);
  };

  const handleCrystallize = () => {
    const headline = nodes.map((n) => n.title).slice(0, 2).join(' × ') || '思想画布沉淀';
    onCrystallizeToCanvas(headline, nodes.length);
    setCrystallizedDone(true);
    window.setTimeout(() => setCrystallizedDone(false), 2600);
  };

  return (
    <div className="flex flex-col h-full bg-[#F4F2EC]/85 rounded-[24px] border border-stone-900/8 overflow-hidden">
      {/* Toolbar */}
      <div className="px-4 py-3 border-b border-stone-900/8 bg-white/60 flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="text-xs font-semibold text-stone-900">
            思想外部化画布 · Knowledge Externalization
          </div>
          <div className="text-[11px] text-stone-500">
            {connectMode
              ? connectFromId
                ? '点击第二个节点建立连线'
                : '点击任意节点作为连线起点'
              : '拖拽整理概念 · 可与左方阅读/对话并行'}
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => setNewNodeOpen((v) => !v)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white hover:bg-stone-100 border border-stone-900/10 text-xs font-medium text-stone-800 transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            新节点
          </button>

          <button
            type="button"
            onClick={() => {
              setConnectMode((v) => !v);
              setConnectFromId(null);
            }}
            className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-medium border transition-colors whitespace-nowrap ${
              connectMode
                ? 'bg-stone-900 text-white border-stone-900'
                : 'bg-white hover:bg-stone-100 text-stone-800 border-stone-900/10'
            }`}
          >
            <Link2 className="w-3.5 h-3.5" />
            {connectMode ? '退出连线' : '连线'}
          </button>

          <button
            type="button"
            onClick={handleCrystallize}
            className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-medium transition-colors whitespace-nowrap ${
              crystallizedDone
                ? 'bg-emerald-700 text-white'
                : 'bg-stone-900 hover:bg-stone-800 text-white'
            }`}
          >
            {crystallizedDone ? (
              <>
                <Check className="w-3.5 h-3.5" />
                已沉淀至 Canvas
              </>
            ) : (
              <>
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                沉淀至 Canvas
                <ArrowUpRight className="w-3 h-3" />
              </>
            )}
          </button>
        </div>
      </div>

      {/* Inline quick-add bar */}
      {newNodeOpen && (
        <form
          onSubmit={handleAddNode}
          className="px-4 py-2.5 bg-white/90 border-b border-stone-900/8 flex items-center gap-2"
        >
          <input
            type="text"
            autoFocus
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="输入一个核心概念或短命题..."
            className="flex-1 bg-transparent text-xs text-stone-900 placeholder:text-stone-400 focus:outline-none"
          />
          <button
            type="submit"
            disabled={!newTitle.trim()}
            className="px-3 py-1 rounded-lg bg-stone-900 text-white text-xs font-medium disabled:opacity-40"
          >
            放入画布
          </button>
        </form>
      )}

      {/* Draggable Canvas Area */}
      <div
        ref={boardRef}
        onClick={() => setConnectFromId(null)}
        className={`relative flex-1 w-full overflow-hidden select-none ${
          compact ? 'min-h-[340px]' : 'min-h-[420px]'
        }`}
        style={{
          backgroundImage:
            'radial-gradient(rgba(28, 25, 23, 0.09) 1px, transparent 1px)',
          backgroundSize: '20px 20px',
        }}
      >
        {/* Curved Bezier SVG Edges */}
        <svg
          aria-hidden="true"
          className="absolute inset-0 w-full h-full pointer-events-none"
        >
          {edges.map((edge) => {
            const fromNode = nodes.find((n) => n.id === edge.from);
            const toNode = nodes.find((n) => n.id === edge.to);
            if (!fromNode || !toNode) return null;
            const x1 = fromNode.x + 88;
            const y1 = fromNode.y + 34;
            const x2 = toNode.x + 88;
            const y2 = toNode.y + 34;
            const cx = (x1 + x2) / 2;
            const cy = Math.min(y1, y2) - 24;
            return (
              <path
                key={edge.id}
                d={`M ${x1} ${y1} Q ${cx} ${cy}, ${x2} ${y2}`}
                fill="none"
                stroke="rgba(28, 25, 23, 0.28)"
                strokeWidth="1.75"
                strokeDasharray="4 3"
              />
            );
          })}
        </svg>

        {/* Concept Nodes */}
        {nodes.map((node) => {
          const isConnectOrigin = connectFromId === node.id;
          return (
            <div
              key={node.id}
              onPointerDown={(e) => handleNodePointerDown(node, e)}
              onPointerMove={handleNodePointerMove}
              onPointerUp={handleNodePointerUp}
              style={{
                transform: `translate3d(${node.x}px, ${node.y}px, 0)`,
              }}
              className={`group absolute top-0 left-0 w-44 rounded-2xl border p-3 shadow-sm transition-shadow touch-none ${
                NODE_TONES[node.tone]
              } ${connectMode ? 'cursor-crosshair' : 'cursor-grab active:cursor-grabbing'} ${
                isConnectOrigin ? 'ring-2 ring-stone-900 shadow-md' : 'hover:shadow-md'
              }`}
            >
              <div className="flex items-start justify-between gap-1.5">
                <div className="text-xs font-semibold leading-snug">{node.title}</div>
                {nodes.length > 1 && (
                  <button
                    type="button"
                    aria-label="移除节点"
                    onClick={(e) => {
                      e.stopPropagation();
                      onChangeNodes((prev) => prev.filter((n) => n.id !== node.id));
                      onChangeEdges((prev) =>
                        prev.filter((ed) => ed.from !== node.id && ed.to !== node.id)
                      );
                    }}
                    className="opacity-0 group-hover:opacity-75 hover:!opacity-100 text-current p-0.5 rounded transition-opacity"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                )}
              </div>
              <p className="mt-1 text-[11px] opacity-75 leading-relaxed line-clamp-2">
                {node.detail}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
};
