import React, { useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowUp,
  AtSign,
  Check,
  ChevronDown,
  Compass,
  FolderOpen,
  Layers,
  Quote,
  Search,
  Waypoints,
  X,
} from 'lucide-react';
import {
  RYM_PERSONAS,
  VIEW_SOURCE_LABELS,
  type AgentContextRef,
  type AgentPersonaMode,
  type ContextSourceView,
} from '../../data/globalAgent';

interface GlobalAgentComposerProps {
  inputText: string;
  onChangeInput: (next: string) => void;
  onSend: () => void;
  loading: boolean;
  personaMode: AgentPersonaMode;
  onChangePersonaMode: (mode: AgentPersonaMode) => void;
  autoContext: AgentContextRef | null;
  autoContextIncluded: boolean;
  onToggleAutoContext: () => void;
  pinnedContexts: AgentContextRef[];
  onTogglePinContext: (ctx: AgentContextRef) => void;
  availableContexts: AgentContextRef[];
  quotedExcerpt: string | null;
  onClearQuotedExcerpt: () => void;
  placeholder?: string;
  rightSlot?: React.ReactNode;
  textareaRef?: React.RefObject<HTMLTextAreaElement | null>;
}

const SOURCE_TABS: {
  id: 'all' | ContextSourceView;
  label: string;
}[] = [
  { id: 'all', label: '全部空间' },
  { id: 'wandering', label: 'Wandering' },
  { id: 'grid', label: 'Grid 文件' },
  { id: 'canvas', label: 'Canvas' },
];

export const GlobalAgentComposer: React.FC<GlobalAgentComposerProps> = ({
  inputText,
  onChangeInput,
  onSend,
  loading,
  personaMode,
  onChangePersonaMode,
  autoContext,
  autoContextIncluded,
  onToggleAutoContext,
  pinnedContexts,
  onTogglePinContext,
  availableContexts,
  quotedExcerpt,
  onClearQuotedExcerpt,
  placeholder = '输入问题，或键入 @ 引用 Wandering 卡片、Grid 文件与 Canvas 节点…',
  rightSlot,
  textareaRef: externalRef,
}) => {
  const internalRef = useRef<HTMLTextAreaElement | null>(null);
  const textareaRef = externalRef || internalRef;

  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerTab, setPickerTab] = useState<'all' | ContextSourceView>('all');
  const [pickerSearch, setPickerSearch] = useState('');
  const [personaMenuOpen, setPersonaMenuOpen] = useState(false);

  const pinnedIdSet = useMemo(
    () => new Set(pinnedContexts.map((c) => c.id)),
    [pinnedContexts]
  );

  const filteredContexts = useMemo(() => {
    const q = pickerSearch.trim().toLowerCase();
    return availableContexts.filter((item) => {
      if (pickerTab !== 'all') {
        if (pickerTab === 'wandering') {
          if (item.sourceView !== 'wandering' && item.sourceView !== 'pdf') {
            return false;
          }
        } else if (item.sourceView !== pickerTab) {
          return false;
        }
      }
      if (!q) return true;
      return `${item.title} ${item.subtitle}`.toLowerCase().includes(q);
    });
  }, [availableContexts, pickerTab, pickerSearch]);

  const handleTextChange = (val: string) => {
    onChangeInput(val);
    if (val.endsWith('@') || val.endsWith('^@')) {
      setPickerOpen(true);
    }
  };

  const handlePickContext = (ctx: AgentContextRef) => {
    onTogglePinContext(ctx);
    if (inputText.endsWith('^@') || inputText.endsWith('@')) {
      onChangeInput(inputText.replace(/\^?@$/, ''));
    }
    textareaRef.current?.focus();
  };

  const currentPersonaLabel =
    RYM_PERSONAS.find((p) => p.id === personaMode)?.label || 'Rym';

  const getSourceIcon = (view: ContextSourceView) => {
    if (view === 'canvas') return Waypoints;
    if (view === 'grid') return FolderOpen;
    return Compass;
  };

  return (
    <div className="px-4 sm:px-5 pb-4 pt-2 shrink-0">
      <div className="max-w-xl mx-auto flex items-stretch gap-2.5 relative">
        {/* Cross-View @ Reference Picker Popover */}
        <AnimatePresence>
          {pickerOpen && (
            <motion.div
              initial={{ opacity: 0, y: 8, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.98 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
              className="absolute bottom-full left-0 right-0 mb-2 rounded-2xl bg-white/95 backdrop-blur-xl border border-stone-900/12 shadow-2xl p-2.5 z-40"
            >
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-stone-900/8">
                <div className="flex items-center gap-1.5 text-[11px] font-semibold text-stone-800">
                  <AtSign className="w-3.5 h-3.5 text-amber-700" />
                  <span>跨视图引用上下文（可多选）</span>
                </div>
                <button
                  type="button"
                  onClick={() => setPickerOpen(false)}
                  className="p-1 rounded-lg text-stone-400 hover:text-stone-800 hover:bg-stone-100"
                  title="收起选择器"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Filter Tabs + Search */}
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1 bg-stone-900/5 p-0.5 rounded-lg">
                  {SOURCE_TABS.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setPickerTab(t.id)}
                      className={`px-2 py-1 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                        pickerTab === t.id
                          ? 'bg-white text-stone-900 shadow-sm'
                          : 'text-stone-500 hover:text-stone-900'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-stone-900/5 flex-1 min-w-[120px]">
                  <Search className="w-3 h-3 text-stone-400 shrink-0" />
                  <input
                    type="text"
                    value={pickerSearch}
                    onChange={(e) => setPickerSearch(e.target.value)}
                    placeholder="过滤标题…"
                    className="w-full bg-transparent text-[11px] text-stone-800 placeholder:text-stone-400 focus:outline-none"
                  />
                </div>
              </div>

              {/* Scrollable Items */}
              <div className="mt-2 max-h-48 overflow-y-auto divide-y divide-stone-900/6">
                {filteredContexts.length === 0 ? (
                  <div className="py-5 text-center text-xs text-stone-400">
                    未找到匹配的卡片、文件或节点
                  </div>
                ) : (
                  filteredContexts.map((ctx) => {
                    const isPinned = pinnedIdSet.has(ctx.id);
                    const SourceIcon = getSourceIcon(ctx.sourceView);
                    return (
                      <button
                        key={ctx.id}
                        type="button"
                        onClick={() => handlePickContext(ctx)}
                        className={`w-full text-left px-2.5 py-2 flex items-center justify-between gap-2.5 hover:bg-stone-900/4 transition-colors rounded-lg ${
                          isPinned ? 'bg-amber-50/70' : ''
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <SourceIcon className="w-3.5 h-3.5 text-stone-500 shrink-0" />
                          <div className="min-w-0">
                            <div className="text-xs font-medium text-stone-900 truncate">
                              {ctx.title}
                            </div>
                            <div className="text-[10.5px] text-stone-500 truncate">
                              {VIEW_SOURCE_LABELS[ctx.sourceView]} · {ctx.subtitle}
                            </div>
                          </div>
                        </div>

                        <span
                          className={`w-4 h-4 rounded-md border flex items-center justify-center shrink-0 ${
                            isPinned
                              ? 'bg-stone-900 border-stone-900 text-white'
                              : 'border-stone-900/20 text-transparent'
                          }`}
                        >
                          <Check className="w-3 h-3" />
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Main Editorial Composer Box */}
        <div className="flex-1 rounded-2xl border border-stone-900/12 bg-white/95 shadow-[0_4px_18px_rgba(28,25,23,0.06)] p-3 flex flex-col gap-2 min-w-0">
          {/* Context Capsule Bar */}
          {(autoContext || pinnedContexts.length > 0 || quotedExcerpt) && (
            <div className="flex flex-wrap items-center gap-1.5 pb-1.5 border-b border-stone-900/6">
              {autoContext && (
                <button
                  type="button"
                  onClick={onToggleAutoContext}
                  title={
                    autoContextIncluded
                      ? '当前视角上下文已自动附带 · 点击暂不附带'
                      : '点击重新附带当前视角上下文'
                  }
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] transition-colors max-w-full ${
                    autoContextIncluded
                      ? 'bg-stone-900 text-white'
                      : 'bg-stone-100 text-stone-500 line-through'
                  }`}
                >
                  <Layers className="w-3 h-3 shrink-0 text-amber-300" />
                  <span className="truncate max-w-[200px]">
                    当前：{autoContext.title}
                  </span>
                </button>
              )}

              {pinnedContexts.map((ctx) => (
                <span
                  key={ctx.id}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#F5F1E8] border border-stone-900/10 text-[11px] text-stone-800 max-w-full"
                >
                  <span className="truncate max-w-[160px]">@{ctx.title}</span>
                  <button
                    type="button"
                    onClick={() => onTogglePinContext(ctx)}
                    aria-label={`移除引用 ${ctx.title}`}
                    className="text-stone-400 hover:text-stone-900"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}

              {quotedExcerpt && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-900/12 text-[11px] text-amber-950 max-w-full">
                  <Quote className="w-3 h-3 shrink-0 text-amber-700" />
                  <span className="truncate max-w-[220px]">{quotedExcerpt}</span>
                  <button
                    type="button"
                    onClick={onClearQuotedExcerpt}
                    aria-label="移除摘录引用"
                    className="text-amber-700 hover:text-amber-950"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              )}
            </div>
          )}

          <textarea
            ref={textareaRef}
            rows={2}
            value={inputText}
            onChange={(e) => handleTextChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                onSend();
              }
            }}
            placeholder={placeholder}
            className="w-full resize-none bg-transparent text-[13px] leading-relaxed text-stone-900 placeholder:text-stone-400 focus:outline-none"
          />

          {/* Composer Footer */}
          <div className="flex items-center justify-between gap-2 pt-0.5">
            <div className="flex items-center gap-1.5 min-w-0">
              {/* Persona Selector */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setPersonaMenuOpen((v) => !v)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-stone-900/5 hover:bg-stone-900/10 text-[11px] font-medium text-stone-800 transition-colors whitespace-nowrap shrink-0"
                >
                  <span className="text-amber-700">✦</span>
                  <span>{currentPersonaLabel}</span>
                  <ChevronDown className="w-3 h-3 text-stone-400" />
                </button>

                {personaMenuOpen && (
                  <div className="absolute bottom-8 left-0 z-40 w-48 rounded-xl bg-white border border-stone-900/12 shadow-xl py-1 text-xs">
                    {RYM_PERSONAS.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          onChangePersonaMode(m.id);
                          setPersonaMenuOpen(false);
                        }}
                        className={`w-full text-left px-3 py-1.5 hover:bg-stone-100 ${
                          personaMode === m.id
                            ? 'font-semibold text-stone-900'
                            : 'text-stone-600'
                        }`}
                      >
                        <div>{m.label}</div>
                        <div className="text-[10px] text-stone-400">{m.hint}</div>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Cross-View Reference Trigger */}
              <button
                type="button"
                onClick={() => setPickerOpen((v) => !v)}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                  pickerOpen
                    ? 'bg-stone-900 text-white'
                    : 'bg-stone-900/5 hover:bg-stone-900/10 text-stone-700'
                }`}
                title="引用 Wandering 卡片、Grid 文件或 Canvas 节点"
              >
                <AtSign className="w-3 h-3" />
                <span>引用</span>
                {pinnedContexts.length > 0 && (
                  <span className="font-mono-tabular text-[10px] opacity-75">
                    {pinnedContexts.length}
                  </span>
                )}
              </button>
            </div>

            <button
              type="button"
              disabled={(!inputText.trim() && !quotedExcerpt) || loading}
              onClick={onSend}
              className="w-7 h-7 rounded-full bg-stone-900 hover:bg-stone-800 disabled:bg-stone-300 text-white flex items-center justify-center transition-colors shrink-0"
              title="发送给 Global Agent"
            >
              <ArrowUp className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {rightSlot}
      </div>
    </div>
  );
};
