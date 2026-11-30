import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowUp,
  BookMarked,
  BookOpen,
  ChevronDown,
  ChevronRight,
  Clock,
  Columns2,
  GitBranch,
  LineChart,
  MessageSquare,
  MoreVertical,
  PanelLeft,
  Plus,
  Search,
  SquarePen,
  X,
  Loader2,
  AlertCircle,
  Check,
  Quote,
  AtSign,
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
import { RealPdfViewer } from './RealPdfViewer';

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
}

interface AgentChatMessage {
  id: string;
  role: 'user' | 'companion';
  text: string;
  excerpt?: string;
  referencedDocs?: string[];
  externalizeTitle?: string;
}

type SplitLayoutMode = 'split' | 'pdf-focus' | 'agent-focus';

const RYM_MODES = [
  { id: 'rym-default', label: 'Rym', hint: '默认研究同伴' },
  { id: 'rym-critique', label: 'Rym · 批判审视', hint: '追问假设与反例' },
  { id: 'rym-socratic', label: 'Rym · 苏格拉底', hint: '引导式反问' },
] as const;

const STARTER_CARD_STYLES = [
  { icon: BookOpen, bg: 'bg-[#F5EBE3]', color: 'text-[#9C6147]' },
  { icon: Search, bg: 'bg-[#F5E6EA]', color: 'text-[#9E5A6E]' },
  { icon: LineChart, bg: 'bg-[#F7EBE6]', color: 'text-[#AD6757]' },
  { icon: GitBranch, bg: 'bg-[#EEEAF4]', color: 'text-[#736494]' },
];

export const WanderingWorkspace: React.FC<WanderingWorkspaceProps> = ({
  item,
  subfile,
  originRect,
  agentTone,
  annotations,
  onAddAnnotation,
  onUpdateAnnotation,
  onDeleteAnnotation,
  onClose,
  onCrystallizeToCanvas,
}) => {
  const defaultDoc = useMemo(
    () => resolvePdfForItem(item, subfile),
    [item, subfile]
  );

  // Top Tab Strip matching Page 11 screenshot
  const [tabs, setTabs] = useState<PrototypeTabItem[]>(() => {
    const firstTab: PrototypeTabItem = {
      id: `tab-entry-${item.id}`,
      label: subfile ? subfile.name : item.id === 'item-file-ream' ? '2026-11-23' : item.title,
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

  // Right Pane Global Agent state
  const [messages, setMessages] = useState<AgentChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [quotedExcerpt, setQuotedExcerpt] = useState<string | null>(null);
  const [referencedDocIds, setReferencedDocIds] = useState<string[]>([]);
  const [showRefPicker, setShowRefPicker] = useState(false);
  const [rymMode, setRymMode] = useState<(typeof RYM_MODES)[number]['id']>('rym-default');
  const [rymMenuOpen, setRymMenuOpen] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const chatEndRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const activeDoc = useMemo(
    () => PDF_CATALOG.find((d) => d.id === activeDocId) || PDF_CATALOG[0],
    [activeDocId]
  );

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
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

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
    const nextDoc = PDF_CATALOG[(tabs.length) % PDF_CATALOG.length];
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

  const sendToGlobalAgent = useCallback(
    async (promptText: string, overrideExcerpt?: string) => {
      const cleanPrompt = promptText.trim();
      const excerptToSend = overrideExcerpt ?? quotedExcerpt ?? '';
      if (!cleanPrompt && !excerptToSend) return;
      if (loading) return;

      const refLabels = referencedDocIds
        .map((id) => PDF_CATALOG.find((d) => d.id === id)?.shortLabel)
        .filter((x): x is string => Boolean(x));

      const userMsg: AgentChatMessage = {
        id: `u-${Date.now()}`,
        role: 'user',
        text: cleanPrompt || '请解读我引用的这段原文。',
        excerpt: excerptToSend || undefined,
        referencedDocs: refLabels.length > 0 ? refLabels : undefined,
      };

      const nextHistory = [...messages, userMsg];
      setMessages(nextHistory);
      setInputText('');
      setQuotedExcerpt(null);
      setShowRefPicker(false);
      setLoading(true);
      setError(null);

      const modePrefix =
        rymMode === 'rym-critique'
          ? '【请用批判审视视角，挑出可能存在的假设局限或反例】'
          : rymMode === 'rym-socratic'
            ? '【请以苏格拉底追问为主，不要直接给完所有结论，引导我进一步思考】'
            : '';

      try {
        const res = await fetch('/api/wandering/companion', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            topicTitle: uploadedPdf ? uploadedPdf.name : activeDoc.title,
            topicContext: `${activeDoc.meta} · Global Agent (${rymMode})`,
            actionMode: 'dialogue',
            selectedExcerpt: excerptToSend,
            documentExcerpt: extractedPdfText,
            referencedDocs: refLabels,
            userPrompt: `${modePrefix}${cleanPrompt || '解读引用内容'}`,
            recentMessages: nextHistory.map((m) => ({ role: m.role, text: m.text })),
            agentTone,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data?.error || `请求失败 (${res.status})`);
        }
        const companion = data.companion as {
          reply: string;
          externalizeTitle: string;
        };
        setMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            role: 'companion',
            text: companion.reply,
            externalizeTitle: companion.externalizeTitle,
          },
        ]);
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Global Agent 暂时不可用');
      } finally {
        setLoading(false);
      }
    },
    [
      quotedExcerpt,
      loading,
      referencedDocIds,
      messages,
      rymMode,
      uploadedPdf,
      activeDoc.title,
      activeDoc.meta,
      extractedPdfText,
      agentTone,
    ]
  );

  const handleInputChange = (val: string) => {
    setInputText(val);
    if (val.endsWith('^@') || val.endsWith('@')) {
      setShowRefPicker(true);
    } else if (showRefPicker && !val.includes('@')) {
      setShowRefPicker(false);
    }
  };

  const handleAttachReferencedDoc = (docId: string) => {
    setReferencedDocIds((prev) =>
      prev.includes(docId) ? prev : [...prev, docId]
    );
    setInputText((prev) => prev.replace(/\^?@$/, ''));
    setShowRefPicker(false);
    textareaRef.current?.focus();
  };

  const handleLoadRecentConversation = () => {
    const preloaded: AgentChatMessage[] = activeDoc.recentConversation.messages.map(
      (m, idx) => ({
        id: `recent-${idx}`,
        role: m.role,
        text: m.text,
        excerpt: m.excerpt,
        externalizeTitle: m.role === 'companion' ? activeDoc.recentConversation.title : undefined,
      })
    );
    setMessages(preloaded);
    setError(null);
  };

  const handleSaveToCanvas = () => {
    const lastCompanion = [...messages]
      .reverse()
      .find((m) => m.role === 'companion');
    const summaryTitle =
      lastCompanion?.externalizeTitle ||
      (uploadedPdf ? uploadedPdf.name.replace(/\.pdf$/i, '') : activeDoc.shortLabel);
    onCrystallizeToCanvas(item.id, summaryTitle, Math.max(2, messages.length));
    showToast(`已沉淀至 Canvas：「${summaryTitle}」`);
  };

  const currentRymLabel =
    RYM_MODES.find((r) => r.id === rymMode)?.label || 'Rym';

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
      className="absolute inset-0 z-30 bg-[#FAF9F7] flex flex-col overflow-hidden"
    >
      {/* Top Prototype Context Tab Bar (pr-16 clears the floating ViewSwitchCapsule dot) */}
      <div className="relative z-20 h-11 px-3 pr-16 border-b border-stone-900/10 bg-[#F4F3EF] flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg hover:bg-stone-900/6 text-xs font-medium text-stone-700 whitespace-nowrap shrink-0 transition-colors"
          title="返回 Wandering 空间桌面"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          桌面
        </button>

        <span aria-hidden="true" className="text-stone-300 text-xs mx-0.5">
          |
        </span>

        {/* Scrollable Tab Strip matching Page 11 screenshot */}
        <div className="flex-1 flex items-center gap-1 overflow-x-auto no-scrollbar min-w-0">
          {tabs.map((tab) => {
            const active = tab.id === activeTabId;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleSelectTab(tab)}
                className={`group inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] transition-colors whitespace-nowrap shrink-0 max-w-[160px] ${
                  active
                    ? 'bg-white text-stone-900 font-medium shadow-[0_1px_2px_rgba(0,0,0,0.06)] border border-stone-900/8'
                    : 'text-stone-500 hover:text-stone-800 hover:bg-stone-900/5'
                }`}
              >
                <span className="truncate">{tab.label}</span>
                {tab.closable && (
                  <span
                    role="button"
                    aria-label="关闭标签"
                    onClick={(e) => handleCloseTab(tab.id, e)}
                    className="opacity-60 group-hover:opacity-100 hover:text-stone-900 p-0.5 rounded"
                  >
                    <X className="w-2.5 h-2.5" />
                  </span>
                )}
              </button>
            );
          })}

          <button
            type="button"
            onClick={handleAddTab}
            className="p-1.5 rounded-lg text-stone-500 hover:text-stone-900 hover:bg-stone-900/6 shrink-0"
            title="新建文献标签页"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Layout Mode Toggle (Split / PDF Focus / Agent Focus) */}
        <button
          type="button"
          onClick={() =>
            setSplitMode((m) =>
              m === 'split' ? 'pdf-focus' : m === 'pdf-focus' ? 'agent-focus' : 'split'
            )
          }
          className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium text-stone-600 hover:text-stone-900 hover:bg-stone-900/6 whitespace-nowrap shrink-0"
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

      {/* Main Split Prototype Stage (Left Real PDF + Right Global Agent) */}
      <div className="relative flex-1 min-h-0 flex overflow-hidden">
        {/* Left Half: Real PDF Viewer */}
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
              }}
              onUploadPdf={(name, data) => {
                setUploadedPdf({ name, data });
                setMessages([]);
                showToast(`已载入本地 PDF：${name}`);
              }}
              onQuoteText={(excerpt) => {
                setQuotedExcerpt(excerpt);
                if (splitMode === 'pdf-focus') setSplitMode('split');
                window.setTimeout(() => textareaRef.current?.focus(), 60);
              }}
              onQuickAskText={(excerpt, prompt) => {
                if (splitMode === 'pdf-focus') setSplitMode('split');
                sendToGlobalAgent(prompt, excerpt);
              }}
              onTriggerFloatingInsight={(prompt) => {
                if (splitMode === 'pdf-focus') setSplitMode('split');
                sendToGlobalAgent(prompt);
              }}
              onExtractedText={setExtractedPdfText}
            />
          </div>
        )}

        {/* Right Half: Global Agent Panel matching Page 11 Screenshot */}
        {splitMode !== 'pdf-focus' && (
          <div
            className={`min-h-0 flex flex-col bg-white transition-all duration-200 ${
              splitMode === 'agent-focus' ? 'w-full' : 'w-1/2'
            }`}
          >
            {/* Global Agent Header */}
            <div className="h-11 px-5 border-b border-stone-900/6 flex items-center justify-between shrink-0 relative">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-sm font-semibold text-stone-900">
                  Global Agent
                </span>
                <span className="text-[11px] text-stone-400 truncate hidden sm:inline">
                  · {uploadedPdf ? uploadedPdf.name : activeDoc.shortLabel}
                </span>
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setMenuOpen((v) => !v)}
                    className="p-1.5 rounded-lg text-stone-500 hover:text-stone-900 hover:bg-stone-900/6"
                    title="更多选项"
                  >
                    <MoreVertical className="w-4 h-4" />
                  </button>
                  {menuOpen && (
                    <div className="absolute right-0 top-9 z-40 w-44 rounded-xl bg-white border border-stone-900/10 shadow-xl py-1.5 text-xs">
                      <button
                        type="button"
                        onClick={() => {
                          setMessages([]);
                          setMenuOpen(false);
                        }}
                        className="w-full text-left px-3 py-2 hover:bg-stone-100 text-stone-700"
                      >
                        回到起始建议卡片
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          handleSaveToCanvas();
                          setMenuOpen(false);
                        }}
                        className="w-full text-left px-3 py-2 hover:bg-stone-100 text-stone-700"
                      >
                        沉淀当前发现至 Canvas
                      </button>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  className="p-1.5 rounded-lg text-stone-500 hover:text-stone-900 hover:bg-stone-900/6"
                  title="关闭工作区回到桌面"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Scrollable Agent Body */}
            <div className="flex-1 min-h-0 overflow-y-auto px-6 py-5">
              {messages.length === 0 ? (
                <div className="max-w-xl mx-auto space-y-7 pt-2">
                  {/* Section 1: Starter 2x2 Grid */}
                  <div>
                    <h2 className="text-sm font-semibold text-stone-900 mb-3.5">
                      我们接下来从哪里开始？
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {activeDoc.starterPrompts.map((prompt, idx) => {
                        const style = STARTER_CARD_STYLES[idx % STARTER_CARD_STYLES.length];
                        const Icon = style.icon;
                        return (
                          <button
                            key={prompt}
                            type="button"
                            onClick={() => sendToGlobalAgent(prompt)}
                            className="group text-left rounded-2xl bg-[#FAF9F7] hover:bg-[#F4F1EB] border border-stone-900/8 hover:border-stone-900/16 p-3.5 transition-all flex flex-col justify-between min-h-[104px]"
                          >
                            <div className="flex items-start justify-between w-full mb-3">
                              <span
                                className={`w-7 h-7 rounded-lg ${style.bg} ${style.color} flex items-center justify-center shrink-0`}
                              >
                                <Icon className="w-3.5 h-3.5" />
                              </span>
                              <ChevronRight className="w-3.5 h-3.5 text-stone-400 group-hover:text-stone-700 group-hover:translate-x-0.5 transition-all" />
                            </div>
                            <span className="text-[12.5px] font-medium text-stone-800 leading-snug">
                              {prompt}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Section 2: Continue Recent Conversation */}
                  <div>
                    <h3 className="text-sm font-semibold text-stone-900 mb-3">
                      继续最近的对话
                    </h3>
                    <button
                      type="button"
                      onClick={handleLoadRecentConversation}
                      className="w-full text-left rounded-2xl bg-[#FAF9F7] hover:bg-[#F4F1EB] border border-stone-900/8 hover:border-stone-900/16 px-4 py-3.5 transition-all flex items-center justify-between gap-3 group"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-8 h-8 rounded-lg bg-stone-900/5 text-stone-500 flex items-center justify-center shrink-0">
                          <MessageSquare className="w-4 h-4" />
                        </span>
                        <div className="min-w-0">
                          <div className="text-[13px] font-medium text-stone-800 truncate">
                            {activeDoc.recentConversation.title}
                          </div>
                          <div className="text-[11px] text-stone-400 mt-0.5">
                            {activeDoc.recentConversation.timeAgo}
                          </div>
                        </div>
                      </div>
                      <ChevronRight className="w-4 h-4 text-stone-400 group-hover:text-stone-700 group-hover:translate-x-0.5 transition-all shrink-0" />
                    </button>
                  </div>
                </div>
              ) : (
                <div className="max-w-xl mx-auto space-y-4">
                  <div className="flex items-center justify-between text-[11px] text-stone-400 pb-1">
                    <span>当前对话 · {currentRymLabel}</span>
                    <button
                      type="button"
                      onClick={() => setMessages([])}
                      className="hover:text-stone-700 font-medium"
                    >
                      返回起始提问卡片
                    </button>
                  </div>

                  {messages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`rounded-2xl p-4 border ${
                        msg.role === 'user'
                          ? 'bg-[#F5F2EB] border-stone-900/8 text-stone-900 ml-8'
                          : 'bg-white border-stone-900/10 text-stone-800'
                      }`}
                    >
                      <div className="text-[11px] font-medium text-stone-400 mb-1.5 flex items-center justify-between">
                        <span>{msg.role === 'user' ? 'Ceaser' : currentRymLabel}</span>
                        {msg.referencedDocs && msg.referencedDocs.length > 0 && (
                          <span className="text-[10px] text-amber-800">
                            关联：{msg.referencedDocs.join(' · ')}
                          </span>
                        )}
                      </div>

                      {msg.excerpt && (
                        <blockquote className="mb-2 pl-2.5 border-l-2 border-amber-500/50 text-xs text-stone-500 italic line-clamp-3">
                          “{msg.excerpt}”
                        </blockquote>
                      )}

                      <p className="text-[13.5px] leading-relaxed whitespace-pre-wrap">
                        {msg.text}
                      </p>

                      {msg.role === 'companion' && msg.externalizeTitle && (
                        <div className="mt-3 pt-2.5 border-t border-stone-900/6 flex items-center justify-between">
                          <span className="text-[11px] text-stone-400">
                            {msg.externalizeTitle}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              onCrystallizeToCanvas(
                                item.id,
                                msg.externalizeTitle!,
                                2
                              );
                              showToast(`已沉淀至 Canvas：「${msg.externalizeTitle}」`);
                            }}
                            className="text-[11px] font-medium text-stone-700 hover:text-stone-950 hover:underline"
                          >
                            收入 Canvas →
                          </button>
                        </div>
                      )}
                    </div>
                  ))}

                  {loading && (
                    <div className="rounded-2xl p-4 bg-white border border-stone-900/10 flex items-center gap-2 text-xs text-stone-600">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Global Agent 正在结合左侧 PDF 原文思考...</span>
                    </div>
                  )}

                  {error && (
                    <div className="rounded-2xl p-3.5 bg-red-50 border border-red-900/12 flex items-center gap-2 text-xs text-red-900">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{error}</span>
                    </div>
                  )}

                  <div ref={chatEndRef} />
                </div>
              )}
            </div>

            {/* Bottom Composer + Far-Right Vertical Mini Action Rail (Exact Page 11 Prototype) */}
            <div className="px-5 pb-4 pt-2 bg-white shrink-0">
              <div className="max-w-xl mx-auto flex items-stretch gap-2.5 relative">
                {/* ^@ Reference Picker Popover */}
                <AnimatePresence>
                  {showRefPicker && (
                    <motion.div
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 6 }}
                      className="absolute bottom-full left-0 mb-2 w-72 rounded-xl bg-white border border-stone-900/12 shadow-xl p-1.5 z-30"
                    >
                      <div className="px-2.5 py-1 text-[10px] font-medium text-stone-400 flex items-center gap-1">
                        <AtSign className="w-3 h-3" />
                        选择要加入上下文的其他文献
                      </div>
                      {PDF_CATALOG.filter((d) => d.id !== activeDoc.id).map((doc) => (
                        <button
                          key={doc.id}
                          type="button"
                          onClick={() => handleAttachReferencedDoc(doc.id)}
                          className="w-full text-left px-2.5 py-1.5 rounded-lg hover:bg-stone-100 text-xs text-stone-800 truncate"
                        >
                          {doc.shortLabel}
                        </button>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Main Composer Box */}
                <div className="flex-1 rounded-2xl border border-stone-900/12 bg-white shadow-[0_2px_10px_rgba(28,25,23,0.04)] p-3 flex flex-col gap-2 min-w-0">
                  {(quotedExcerpt || referencedDocIds.length > 0) && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      {quotedExcerpt && (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-900/12 text-[11px] text-amber-950 max-w-full">
                          <Quote className="w-3 h-3 shrink-0 text-amber-700" />
                          <span className="truncate max-w-[260px]">{quotedExcerpt}</span>
                          <button
                            type="button"
                            onClick={() => setQuotedExcerpt(null)}
                            className="text-amber-700 hover:text-amber-950"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      )}
                      {referencedDocIds.map((id) => {
                        const doc = PDF_CATALOG.find((d) => d.id === id);
                        if (!doc) return null;
                        return (
                          <span
                            key={id}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-stone-100 text-[11px] text-stone-700"
                          >
                            <span>@{doc.shortLabel}</span>
                            <button
                              type="button"
                              onClick={() =>
                                setReferencedDocIds((prev) =>
                                  prev.filter((x) => x !== id)
                                )
                              }
                              className="text-stone-400 hover:text-stone-700"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </span>
                        );
                      })}
                    </div>
                  )}

                  <textarea
                    ref={textareaRef}
                    rows={2}
                    value={inputText}
                    onChange={(e) => handleInputChange(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        sendToGlobalAgent(inputText);
                      }
                    }}
                    placeholder='询问关于这篇论文的问题，或选中文字引用... 输入"^@"可将其他论文加入上下文'
                    className="w-full resize-none bg-transparent text-xs leading-relaxed text-stone-900 placeholder:text-stone-400 focus:outline-none"
                  />

                  <div className="flex items-center justify-between pt-0.5">
                    {/* Left: Rym Persona Selector */}
                    <div className="relative">
                      <button
                        type="button"
                        onClick={() => setRymMenuOpen((v) => !v)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#F5F2EE] hover:bg-[#ECE7E0] text-[11px] font-medium text-stone-700 transition-colors"
                      >
                        <span className="text-[11px] text-stone-500">✦</span>
                        <span>{currentRymLabel}</span>
                        <ChevronDown className="w-3 h-3 text-stone-400" />
                      </button>
                      {rymMenuOpen && (
                        <div className="absolute bottom-8 left-0 z-30 w-48 rounded-xl bg-white border border-stone-900/10 shadow-xl py-1 text-xs">
                          {RYM_MODES.map((m) => (
                            <button
                              key={m.id}
                              type="button"
                              onClick={() => {
                                setRymMode(m.id);
                                setRymMenuOpen(false);
                              }}
                              className={`w-full text-left px-3 py-1.5 hover:bg-stone-100 ${
                                rymMode === m.id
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

                    {/* Right: Circular Send Button */}
                    <button
                      type="button"
                      disabled={(!inputText.trim() && !quotedExcerpt) || loading}
                      onClick={() => sendToGlobalAgent(inputText)}
                      className="w-7 h-7 rounded-full bg-[#B57B7B] hover:bg-[#9C6161] disabled:bg-[#DFD2D2] text-white flex items-center justify-center transition-colors shrink-0"
                      title="发送给 Global Agent"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Far-Right Vertical 3-Icon Mini Rail matching Page 11 Screenshot */}
                <div className="flex flex-col items-center justify-between py-0.5 shrink-0">
                  <button
                    type="button"
                    onClick={handleLoadRecentConversation}
                    className="w-8 h-8 rounded-full border border-stone-900/10 bg-white hover:bg-stone-50 text-stone-600 flex items-center justify-center transition-colors"
                    title="查看最近对话"
                  >
                    <Clock className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMessages([]);
                      setError(null);
                    }}
                    className="w-8 h-8 rounded-full border border-stone-900/10 bg-white hover:bg-stone-50 text-stone-600 flex items-center justify-center transition-colors"
                    title="开启新探索对话"
                  >
                    <SquarePen className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveToCanvas}
                    className="w-8 h-8 rounded-lg bg-[#9F3D43] hover:bg-[#873035] text-white flex items-center justify-center shadow-sm transition-colors"
                    title="将当前文献发现沉淀至 Canvas"
                  >
                    <BookMarked className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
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
            className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-stone-900 text-white text-xs font-medium shadow-xl flex items-center gap-2"
          >
            <Check className="w-3.5 h-3.5 text-emerald-400" />
            <span>{toast}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};
