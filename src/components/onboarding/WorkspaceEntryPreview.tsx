import React, { useEffect } from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, MessageSquare, BookOpen, PenTool, CheckCircle2, Sparkles } from 'lucide-react';
import type { OnboardingItem, FolderChildFile, VisualScheme } from '../../data/onboardingItems';
import type { BodyRect } from './useJellyPhysics';
import type { AgentTone } from './LeftRail';

interface WorkspaceEntryPreviewProps {
  item: OnboardingItem;
  subfile?: FolderChildFile;
  originRect: BodyRect | null;
  scheme: VisualScheme;
  agentTone: AgentTone;
  onClose: () => void;
}

export const WorkspaceEntryPreview: React.FC<WorkspaceEntryPreviewProps> = ({
  item,
  subfile,
  originRect,
  scheme,
  agentTone,
  onClose,
}) => {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const isGouache = scheme === 'gouache' && item.coverImage;
  const activeTitle = subfile ? subfile.name : item.title;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.22 }}
      className="fixed inset-0 z-50 bg-stone-950/20 backdrop-blur-md flex items-center justify-center p-6 md:p-10"
      onClick={onClose}
    >
      <motion.div
        onClick={(e) => e.stopPropagation()}
        initial={
          originRect
            ? {
                opacity: 0.65,
                scale: 0.42,
                x: originRect.x - 320,
                y: originRect.y - 200,
                borderRadius: 28,
              }
            : { opacity: 0, scale: 0.92 }
        }
        animate={{ opacity: 1, scale: 1, x: 0, y: 0, borderRadius: 28 }}
        exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.2 } }}
        transition={{ type: 'spring', stiffness: 300, damping: 28 }}
        className="relative w-full max-w-4xl bg-[#FAF9F5] border border-stone-900/10 shadow-2xl overflow-hidden flex flex-col"
      >
        {/* Header banner */}
        <div
          className="relative px-7 py-6 flex items-start justify-between gap-6 border-b border-stone-900/8 overflow-hidden"
          style={
            !isGouache && item.materialLayer === 'topic-surface'
              ? { backgroundColor: item.blockBg, color: item.blockText }
              : undefined
          }
        >
          {isGouache && (
            <>
              <img
                src={item.coverImage}
                alt={item.title}
                referrerPolicy="no-referrer"
                className="absolute inset-0 w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-stone-950/85 via-stone-950/60 to-stone-950/40" />
            </>
          )}

          <div className={`relative z-10 max-w-2xl ${isGouache ? 'text-white' : ''}`}>
            <button
              type="button"
              onClick={onClose}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium mb-4 transition-colors ${
                isGouache
                  ? 'bg-white/15 hover:bg-white/25 text-white backdrop-blur-md'
                  : 'bg-black/8 hover:bg-black/14 text-current'
              }`}
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              收拢回 Onboarding 桌面
            </button>

            <div className="text-xs opacity-80 font-medium">
              {subfile ? `${item.title} · ${subfile.meta}` : item.metaLine}
              {item.timeRange ? ` · ${item.timeRange}` : ''}
            </div>
            <h2 className="mt-1.5 font-display text-3xl font-semibold tracking-tight text-balance">
              {activeTitle}
            </h2>
            <p className="mt-2 text-sm opacity-85 leading-relaxed">{item.subtitle}</p>
          </div>
        </div>

        {/* Preview of the Living Workspace transition target */}
        <div className="p-7 grid grid-cols-1 md:grid-cols-5 gap-6">
          <div className="md:col-span-3 space-y-4">
            <div className="text-xs font-medium text-stone-500">
              Wandering Active Workspace · 潜入转场预览（下一阶段展开完整工作区）
            </div>
            <div className="rounded-2xl bg-white border border-stone-900/8 p-5">
              <div className="flex items-center gap-2 text-xs font-medium text-stone-600 mb-2">
                <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                <span>
                  Intellectual Companion（{agentTone === 'poetic' ? '诗意漫游模式' : '克制聚焦模式'}）
                </span>
              </div>
              <p className="text-[15px] leading-relaxed text-stone-800">
                {agentTone === 'crisp'
                  ? `已就位「${activeTitle}」上下文：${item.companionPrompt}`
                  : item.companionPrompt}
              </p>
            </div>

            {item.childrenFiles && item.childrenFiles.length > 0 && (
              <div className="rounded-2xl bg-stone-100/70 border border-stone-900/6 p-4">
                <div className="text-xs font-medium text-stone-500 mb-2.5">
                  已载入的 Liquid Glass 资料夹上下文
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {item.childrenFiles.map((f) => (
                    <div
                      key={f.id}
                      className={`px-3 py-2 rounded-xl text-xs border ${
                        subfile?.id === f.id
                          ? 'bg-white border-stone-900/20 font-semibold text-stone-900'
                          : 'bg-white/60 border-stone-900/6 text-stone-700'
                      }`}
                    >
                      <div className="truncate">{f.name}</div>
                      <div className="text-[11px] font-mono-tabular text-stone-500 mt-0.5">
                        {f.meta}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="md:col-span-2 flex flex-col justify-between rounded-2xl bg-stone-100/65 border border-stone-900/6 p-5">
            <div>
              <div className="text-xs font-medium text-stone-500 mb-3">
                该空间内将连续共生的学习活动
              </div>
              <ul className="space-y-2.5">
                {item.activities.map((act, idx) => (
                  <li key={act} className="flex items-start gap-2.5 text-sm text-stone-800">
                    <span className="mt-0.5 text-stone-500 shrink-0">
                      {idx === 0 ? (
                        <MessageSquare className="w-4 h-4" />
                      ) : idx === 1 ? (
                        <BookOpen className="w-4 h-4" />
                      ) : idx === 2 ? (
                        <PenTool className="w-4 h-4" />
                      ) : (
                        <CheckCircle2 className="w-4 h-4" />
                      )}
                    </span>
                    <span>{act}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-6 pt-4 border-t border-stone-900/8 flex items-center justify-between text-xs text-stone-500">
              <span>按 Esc 或点击外部返回桌面</span>
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-1.5 rounded-lg bg-stone-900 text-white font-medium hover:bg-stone-800 transition-colors whitespace-nowrap shrink-0"
              >
                返回桌面
              </button>
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
};
