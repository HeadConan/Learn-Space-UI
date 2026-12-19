import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowLeft,
  BookMarked,
  Check,
  Clock,
  Columns2,
  MoreVertical,
  PanelLeft,
  Plus,
  SquarePen,
  X,
} from 'lucide-react';
import type {
  OnboardingItem,
  FolderChildFile,
  VisualScheme,
  PdfAnnotation,
} from '../../data/onboardingItems';
import type { BodyRect } from '../onboarding/useJellyPhysics';
import type { AgentTone } from '../onboarding/LeftRail';
import {
  INITIAL_PROTOTYPE_TABS,
  PDF_CATALOG,
  resolvePdfForItem,
  type PrototypeTabItem,
} from '../../data/pdfDocuments';
import type {
  AgentContextRef,
  AgentCrystallizeSuggestion,
  AgentMessage,
  AgentPersonaMode,
  ContextSourceView,
} from '../../data/globalAgent';
import { RealPdfViewer } from './RealPdfViewer';
import { EditorialAgentStream } from '../agent/EditorialAgentStream';
import { GlobalAgentComposer } from '../agent/GlobalAgentComposer';
import type { BoundPdfExcerpt } from '../voice/useVoiceCompanion';

type SplitLayoutMode = 'split' | 'pdf-focus' | 'agent-focus';

interface WanderingWorkspaceProps {
  item: OnboardingItem;
  subfile?: FolderChildFile;
  originRect: BodyRect | null;
  scheme: VisualScheme;
  agentTone: AgentTone;
  annotations: PdfAnnotation[];
  onAddAnnotation: (
    annotation: Omit<PdfAnnotation, 'id' | 'createdAt'>
  ) => void;
  onUpdateAnnotation: (id: string, noteText: string) => void;
  onDeleteAnnotation: (id: string) => void;
  onClose: () => void;
  onCrystallizeToCanvas: (
    itemId: string,
    summaryTitle: string,
    nodeCount: number
  ) => void;
  onVoiceContextChange?: (ctx: {
    topicTitle: string;
    documentExcerpt: string;
    splitMode: SplitLayoutMode;
  }) => void;
  onPdfSelectionChange?: (selection: BoundPdfExcerpt | null) => void;
  // Shared unified Global Agent props
  agentMessages: AgentMessage[];
  agentInputText: string;
  onChangeAgentInput: (val: string) => void;
  onSendAgentMessage: (
    overridePrompt?: string,
    overrideExcerpt?: string,
    overrideDocContext?: { title: string; excerpt: string }
  ) => void;
  onRetryAgentMessage: () => void;
  agentLoading: boolean;
  agentError: string | null;
  personaMode: AgentPersonaMode;
  onChangePersonaMode: (mode: AgentPersonaMode) => void;
  autoContext: AgentContextRef | null;
  autoContextIncluded: boolean;
  onToggleAutoContext: () => void;
  pinnedContexts: AgentContextRef[];
  onTogglePinContext: (ctx: AgentContextRef) => void;
  availableContexts: AgentContextRef[];
  quotedExcerpt: string | null;
  onChangeQuotedExcerpt: (excerpt: string | null) => void;
  onLoadRecentThread: (docId?: string) => void;
  onResetAgentThread: () => void;
  onCrystallizeMessageToWandering: (
    messageId: string,
    suggestion: AgentCrystallizeSuggestion
  ) => void;
  onCrystallizeMessageToCanvas: (
    messageId: string,
    suggestion: AgentCrystallizeSuggestion
  ) => void;
  onJumpToSource: (
    sourceView: ContextSourceView,
    refId: string,
    snippet?: string
  ) => void;
}

export const WanderingWorkspace: React.FC<WanderingWorkspaceProps> = ({
  item,
  subfile,
  originRect,
  annotations,
  onAddAnnotation,
  onUpdateAnnotation,
  onDeleteAnnotation,
  onClose,
  onCrystallizeToCanvas,
  onVoiceContextChange,
  onPdfSelectionChange,
  agentMessages,
  agentInputText,
  onChangeAgentInput,
  onSendAgentMessage,
  onRetryAgentMessage,
  agentLoading,
  agentError,
  personaMode,
  onChangePersonaMode,
  autoContext,
  autoContextIncluded,
  onToggleAutoContext,
  pinnedContexts,
  onTogglePinContext,
  availableContexts,
  quotedExcerpt,
  onChangeQuotedExcerpt,
  onLoadRecentThread,
  onResetAgentThread,
  onCrystallizeMessageToWandering,
  onCrystallizeMessageToCanvas,
  onJumpToSource,
}) => {
  const defaultDoc = useMemo(
    () => resolvePdfForItem(item, subfile),
    [item, subfile]
  );

  const [tabs, setTabs] = useState<PrototypeTabItem[]>(() => {
    const firstTab: PrototypeTabItem = {
      id: `tab-entry-${item.id}`,
      label: subfile
        ? subfile.name
        : item.id === 'item-file-ream'
          ? '2026-11-23'
          : item.title,
      docId: defaultDoc.id,
      closable: true,
    };
    const rest = INITIAL_PROTOTYPE_TABS.filter((t) => t.id !== 'tab-1123');
    return [firstTab, ...rest];
  });
  const [activeTabId, setActiveTabId] = useState<string>(`tab-entry-${item.id}`);
  const [activeDocId, setActiveDocId] = useState<string>(defaultDoc.id);
  const [uploadedPdf, setUploadedPdf] = useState<{
    name: string;
    data: Uint8Array;
  } | null>(null);
  const [extractedPdfText, setExtractedPdfText] = useState<string>('');

  const [splitMode, setSplitMode] = useState<SplitLayoutMode>('split');
  const [menuOpen, setMenuOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const activeDoc = useMemo(
    () => PDF_CATALOG.find((d) => d.id === activeDocId) || PDF_CATALOG[0],
    [activeDocId]
  );

  const activeTab = useMemo(
    () => tabs.find((t) => t.id === activeTabId) || tabs[0],
    [tabs, activeTabId]
  );

  const activeDisplayLabel = uploadedPdf
    ? uploadedPdf.name
    : activeTab?.label || activeDoc.shortLabel;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      const tag = (document.activeElement?.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea') {
        (document.activeElement as HTMLElement).blur();
        return;
      }
      onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  useEffect(() => {
    onVoiceContextChange?.({
      topicTitle: uploadedPdf ? uploadedPdf.name : activeDoc.title,
      documentExcerpt: extractedPdfText,
      splitMode,
    });
  }, [
    onVoiceContextChange,
    uploadedPdf,
    activeDoc.title,
    extractedPdfText,
    splitMode,
  ]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2400);
  }, []);

  const handleSelectTab = useCallback((tab: PrototypeTabItem) => {
    setActiveTabId(tab.id);
    if (tab.docId) {
      setUploadedPdf(null);
      setActiveDocId(tab.docId);
    }
  }, []);

  const handleAddTab = useCallback(() => {
    const nextDoc = PDF_CATALOG[tabs.length % PDF_CATALOG.length];
    const newTab: PrototypeTabItem = {
      id: `tab-new-${Date.now()}`,
      label: nextDoc.shortLabel,
      docId: nextDoc.id,
      closable: true,
    };
    setTabs((prev) => [...prev, newTab]);
    setActiveTabId(newTab.id);
    setUploadedPdf(null);
    setActiveDocId(nextDoc.id);
  }, [tabs.length]);

  const handleCloseTab = useCallback(
    (tabId: string, e: React.MouseEvent) => {
      e.stopPropagation();
      setTabs((prev) => {
        if (prev.length <= 1) return prev;
        const filtered = prev.filter((t) => t.id !== tabId);
        if (activeTabId === tabId && filtered[0]) {
          setActiveTabId(filtered[0].id);
          if (filtered[0].docId) {
            setUploadedPdf(null);
            setActiveDocId(filtered[0].docId);
          }
        }
        return filtered;
      });
    },
    [activeTabId]
  );

  const handleSaveToCanvas = () => {
    const lastCompanion = [...agentMessages]
      .reverse()
      .find((m) => m.role === 'companion');
    const summaryTitle =
      lastCompanion?.crystallizeSuggestion?.title ||
      (uploadedPdf ? uploadedPdf.name.replace(/\.pdf$/i, '') : activeDoc.shortLabel);
    onCrystallizeToCanvas(
      item.id,
      summaryTitle,
      Math.max(2, agentMessages.length)
    );
    showToast(`已沉淀至 Canvas：「${summaryTitle}」`);
  };

  const docContextPayload = useMemo(
    () => ({
      title: uploadedPdf ? uploadedPdf.name : activeDoc.title,
      excerpt: extractedPdfText,
    }),
    [uploadedPdf, activeDoc.title, extractedPdfText]
  );

  return (
    <motion.div
      initial={
        originRect
          ? {
              opacity: 0.75,
              scale: 0.52,
              x: originRect.x - 240,
              y: originRect.y - 160,
              borderRadius: 24,
            }
          : { opacity: 0, scale: 0.97 }
      }
      animate={{ opacity: 1, scale: 1, x: 0, y: 0, borderRadius: 0 }}
      exit={{ opacity: 0, scale: 0.95, transition: { duration: 0.18 } }}
      transition={{ type: 'spring', stiffness: 320, damping: 30 }}
      className="absolute inset-0 z-30 bg-[#FAF9F7] dark:bg-[#070709] flex flex-col overflow-hidden"
    >
      {/* Top Prototype Context Tab Bar */}
      <div className="relative z-20 h-11 px-3 border-b border-stone-900/10 dark:border-white/[0.08] bg-[#F4F3EF] dark:bg-[#0B0B0E] flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg hover:bg-stone-900/6 dark:hover:bg-white/[0.07] text-xs font-medium text-stone-700 dark:text-zinc-300 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          title="返回 Wandering 空间桌面"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          桌面
        </button>

        <span aria-hidden="true" className="w-px h-3.5 bg-stone-900/12 dark:bg-white/[0.1] mx-0.5 shrink-0" />

        {/* Scrollable Tab Strip with subtle edge fade */}
        <div className="relative flex-1 min-w-0 flex items-center gap-1">
          <div className="flex-1 flex items-center gap-1 overflow-x-auto no-scrollbar min-w-0 pr-5">
            {tabs.map((tab) => {
              const active = tab.id === activeTabId;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleSelectTab(tab)}
                  className={`group inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] transition-colors whitespace-nowrap shrink-0 max-w-[168px] cursor-pointer ${
                    active
                      ? 'bg-white dark:bg-[#16161B] text-stone-900 dark:text-[#F3F2EE] font-medium shadow-[0_1px_2px_rgba(0,0,0,0.06)] border border-stone-900/8 dark:border-white/[0.12]'
                      : 'text-stone-500 dark:text-zinc-400 hover:text-stone-800 dark:hover:text-zinc-200 hover:bg-stone-900/5 dark:hover:bg-white/[0.05]'
                  }`}
                >
                  <span className="truncate">{tab.label}</span>
                  {tab.closable && (
                    <span
                      role="button"
                      aria-label="关闭标签"
                      onClick={(e) => handleCloseTab(tab.id, e)}
                      className="opacity-55 group-hover:opacity-100 hover:text-stone-900 dark:hover:text-white p-0.5 rounded"
                    >
                      <X className="w-2.5 h-2.5" />
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div
            aria-hidden="true"
            className="pointer-events-none absolute right-7 top-0 bottom-0 w-7 bg-gradient-to-l from-[#F4F3EF] dark:from-[#0B0B0E] to-transparent"
          />

          <button
            type="button"
            onClick={handleAddTab}
            className="relative z-10 p-1.5 rounded-lg text-stone-500 dark:text-zinc-400 hover:text-stone-900 dark:hover:text-white hover:bg-stone-900/6 dark:hover:bg-white/[0.07] shrink-0 transition-colors cursor-pointer"
            title="新建文献标签页"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Layout Mode Toggle */}
        <button
          type="button"
          onClick={() =>
            setSplitMode((m) =>
              m === 'split'
                ? 'pdf-focus'
                : m === 'pdf-focus'
                  ? 'agent-focus'
                  : 'split'
            )
          }
          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium text-stone-600 dark:text-zinc-300 hover:text-stone-900 dark:hover:text-white hover:bg-stone-900/6 dark:hover:bg-white/[0.07] whitespace-nowrap shrink-0"
          title="切换分栏模式（双栏 / 仅看 PDF / 仅看 Agent）"
        >
          {splitMode === 'split' ? (
            <Columns2 className="w-3.5 h-3.5" />
          ) : (
            <PanelLeft className="w-3.5 h-3.5" />
          )}
          <span className="hidden md:inline">
            {splitMode === 'split'
              ? '双栏'
              : splitMode === 'pdf-focus'
                ? '专注阅读'
                : '专注对话'}
          </span>
        </button>
      </div>

      {/* Main Split Stage (Left Real PDF + Right Unified Global Agent) */}
      <div className="relative flex-1 min-h-0 flex overflow-hidden">
        {splitMode !== 'agent-focus' && (
          <div
            className={`min-h-0 transition-all duration-200 ${
              splitMode === 'pdf-focus' ? 'w-full' : 'w-1/2'
            }`}
          >
            <RealPdfViewer
              activeDoc={activeDoc}
              catalog={PDF_CATALOG}
              uploadedFile={uploadedPdf}
              displayLabel={activeDisplayLabel}
              annotations={annotations}
              onAddAnnotation={(ann) => {
                onAddAnnotation(ann);
                showToast(
                  ann.kind === 'sticky-note'
                    ? '已贴上便签，并同步碎片卡片至 Wandering 桌面'
                    : '已高亮文本，并同步碎片卡片至 Wandering 桌面'
                );
              }}
              onUpdateAnnotation={(id, noteText) => {
                onUpdateAnnotation(id, noteText);
                showToast('便签已更新，桌面碎片卡片同步完成');
              }}
              onDeleteAnnotation={(id) => {
                onDeleteAnnotation(id);
                showToast('已移除标注及对应桌面碎片卡片');
              }}
              onSelectCatalogDoc={(docId) => {
                setUploadedPdf(null);
                setActiveDocId(docId);
                const nextDoc = PDF_CATALOG.find((d) => d.id === docId);
                if (nextDoc) {
                  setTabs((prev) =>
                    prev.map((t) =>
                      t.id === activeTabId
                        ? { ...t, docId, label: nextDoc.shortLabel }
                        : t
                    )
                  );
                }
              }}
              onUploadPdf={(name, data) => {
                setUploadedPdf({ name, data });
                setTabs((prev) =>
                  prev.map((t) =>
                    t.id === activeTabId ? { ...t, label: name } : t
                  )
                );
                showToast(`已载入本地 PDF：${name}`);
              }}
              onQuoteText={(excerpt) => {
                onChangeQuotedExcerpt(excerpt);
                if (splitMode === 'pdf-focus') setSplitMode('split');
                window.setTimeout(() => textareaRef.current?.focus(), 60);
              }}
              onQuickAskText={(excerpt, prompt) => {
                if (splitMode === 'pdf-focus') setSplitMode('split');
                onSendAgentMessage(prompt, excerpt, docContextPayload);
              }}
              onTriggerFloatingInsight={(prompt) => {
                if (splitMode === 'pdf-focus') setSplitMode('split');
                onSendAgentMessage(prompt, undefined, docContextPayload);
              }}
              onExtractedText={setExtractedPdfText}
              onActiveSelectionChange={onPdfSelectionChange}
            />
          </div>
        )}

        {splitMode !== 'pdf-focus' && (
          <div
            className={`min-h-0 flex flex-col bg-white/95 dark:bg-[#0D0D11] border-l border-stone-900/8 dark:border-white/[0.08] transition-all duration-200 ${
              splitMode === 'agent-focus' ? 'w-full' : 'w-1/2'
            }`}
          >
            {/* Unified Global Agent Header */}
            <div className="h-11 px-5 border-b border-stone-900/8 dark:border-white/[0.08] flex items-center justify-between shrink-0 relative">
              <div className="flex items-baseline gap-2 min-w-0">
                <span className="font-display text-[15px] font-semibold text-stone-900 dark:text-[#F3F2EE] shrink-0">
                  Global Agent
                </span>
                {splitMode === 'agent-focus' && (
                  <span className="text-[11px] text-stone-500 dark:text-zinc-400 truncate">
                    · {activeDisplayLabel}
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => onLoadRecentThread(activeDoc.id)}
                  className="p-1.5 rounded-lg text-stone-500 dark:text-white/52 hover:text-stone-900 dark:hover:text-white hover:bg-stone-900/6 dark:hover:bg-white/[0.07] transition-colors cursor-pointer"
                  title="查看最近对话"
                >
                  <Clock className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={onResetAgentThread}
                  className="p-1.5 rounded-lg text-stone-500 dark:text-white/52 hover:text-stone-900 dark:hover:text-white hover:bg-stone-900/6 dark:hover:bg-white/[0.07] transition-colors cursor-pointer"
                  title="开启新探索对话"
                >
                  <SquarePen className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={handleSaveToCanvas}
                  className="p-1.5 rounded-lg text-stone-500 dark:text-white/52 hover:text-[#D97757] dark:hover:text-[#E89373] hover:bg-stone-900/6 dark:hover:bg-white/[0.07] transition-colors cursor-pointer"
                  title="将当前文献发现沉淀至 Canvas"
                >
                  <BookMarked className="w-3.5 h-3.5" />
                </button>
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setMenuOpen((v) => !v)}
                    className="p-1.5 rounded-lg text-stone-500 dark:text-white/52 hover:text-stone-900 dark:hover:text-white hover:bg-stone-900/6 dark:hover:bg-white/[0.07] transition-colors cursor-pointer"
                    title="更多选项"
                  >
                    <MoreVertical className="w-4 h-4" />
                  </button>
                  {menuOpen && (
                    <div className="absolute right-0 top-9 z-40 w-44 rounded-xl bg-white dark:bg-[#141419] border border-stone-900/10 dark:border-white/[0.12] shadow-2xl py-1.5 text-xs">
                      <button
                        type="button"
                        onClick={() => {
                          onResetAgentThread();
                          setMenuOpen(false);
                        }}
                        className="w-full text-left px-3 py-2 hover:bg-stone-100 dark:hover:bg-white/[0.07] text-stone-700 dark:text-zinc-200"
                      >
                        回到起始建议卡片
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          handleSaveToCanvas();
                          setMenuOpen(false);
                        }}
                        className="w-full text-left px-3 py-2 hover:bg-stone-100 dark:hover:bg-white/[0.07] text-stone-700 dark:text-zinc-200"
                      >
                        沉淀当前发现至 Canvas
                      </button>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  className="p-1.5 rounded-lg text-stone-500 dark:text-zinc-400 hover:text-stone-900 dark:hover:text-white hover:bg-stone-900/6 dark:hover:bg-white/[0.07]"
                  title="关闭工作区回到桌面"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Unified Editorial Bubble-Free Stream */}
            <EditorialAgentStream
              messages={agentMessages}
              starterPrompts={activeDoc.starterPrompts}
              recentTitle={activeDoc.recentConversation.title}
              recentTimeAgo={activeDoc.recentConversation.timeAgo}
              loading={agentLoading}
              error={agentError}
              activeContextLabel={activeDisplayLabel}
              onSendPrompt={(prompt) =>
                onSendAgentMessage(prompt, undefined, docContextPayload)
              }
              onRetryLast={onRetryAgentMessage}
              onLoadRecent={() => onLoadRecentThread(activeDoc.id)}
              onResetThread={onResetAgentThread}
              onCrystallizeToWandering={onCrystallizeMessageToWandering}
              onCrystallizeToCanvas={onCrystallizeMessageToCanvas}
              onJumpToSource={onJumpToSource}
            />

            {/* Unified Cross-View Context Composer + Far-Right Mini Rail */}
            <GlobalAgentComposer
              textareaRef={textareaRef}
              inputText={agentInputText}
              onChangeInput={onChangeAgentInput}
              onSend={() =>
                onSendAgentMessage(undefined, undefined, docContextPayload)
              }
              loading={agentLoading}
              personaMode={personaMode}
              onChangePersonaMode={onChangePersonaMode}
              autoContext={autoContext}
              autoContextIncluded={autoContextIncluded}
              onToggleAutoContext={onToggleAutoContext}
              pinnedContexts={pinnedContexts}
              onTogglePinContext={onTogglePinContext}
              availableContexts={availableContexts}
              quotedExcerpt={quotedExcerpt}
              onClearQuotedExcerpt={() => onChangeQuotedExcerpt(null)}
              placeholder='询问关于这篇论文的问题，或键入 @ 引用跨空间卡片、文件与节点…'
            />
          </div>
        )}
      </div>

      {/* Confirmation Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-stone-900 dark:bg-[#16161B] text-white border border-transparent dark:border-white/[0.12] text-xs font-medium shadow-2xl flex items-center gap-2"
          >
            <Check className="w-3.5 h-3.5 text-emerald-400" />
            <span>{toast}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};
