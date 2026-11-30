import React, { useEffect } from 'react';
import { motion } from 'motion/react';
import { LayoutGrid, Compass, Waypoints, X } from 'lucide-react';

interface PerspectivePreviewModalProps {
  target: 'grid' | 'canvas';
  onClose: () => void;
}

export const PerspectivePreviewModal: React.FC<PerspectivePreviewModalProps> = ({
  target,
  onClose,
}) => {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const isGrid = target === 'grid';

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18 }}
      className="fixed inset-0 z-50 bg-stone-950/20 backdrop-blur-sm flex items-center justify-center p-6"
      onClick={onClose}
    >
      <motion.div
        onClick={(e) => e.stopPropagation()}
        initial={{ opacity: 0, scale: 0.94, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.94, y: 10 }}
        transition={{ type: 'spring', stiffness: 360, damping: 28 }}
        className="liquid-glass-surface w-full max-w-xl rounded-[28px] p-6 bg-white/88 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-stone-900 text-white flex items-center justify-center shrink-0">
              {isGrid ? <LayoutGrid className="w-5 h-5" /> : <Waypoints className="w-5 h-5" />}
            </div>
            <div>
              <div className="text-xs font-medium text-stone-500">切换视角的地方 · 空间透视锚点</div>
              <h3 className="text-lg font-semibold text-stone-900">
                {isGrid ? 'Grid View（网格视角）' : 'Canvas View（认知轨迹画布）'}
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭"
            className="w-8 h-8 rounded-full flex items-center justify-center text-stone-500 hover:text-stone-900 hover:bg-stone-900/6 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="mt-4 text-sm text-stone-700 leading-relaxed">
          {isGrid
            ? 'Grid View 负责回答「我现在在哪里」——通过 Goal-oriented、Exploration-oriented 与 Reflection-oriented 三种动态布局，整合你当前的目标进度、好奇心线索与认知反思。'
            : 'Canvas View 负责回答「我如何走到现在」——以克制的轨迹长卷呈现在 Wandering 中沉淀出的主题脉络、跨领域联系、开放问题与观点演进。'}
        </p>

        <div className="mt-5 grid grid-cols-3 gap-2.5 text-xs">
          <div
            className={`rounded-2xl p-3 border ${
              isGrid ? 'bg-stone-900 text-white border-stone-900' : 'bg-white/60 border-stone-900/8 text-stone-600'
            }`}
          >
            <LayoutGrid className="w-4 h-4 mb-1.5" />
            <div className="font-semibold">Grid View</div>
            <div className="opacity-75 mt-0.5">下一阶段接入</div>
          </div>
          <div className="rounded-2xl p-3 border bg-amber-50/90 border-amber-900/15 text-stone-900">
            <Compass className="w-4 h-4 mb-1.5 text-amber-700" />
            <div className="font-semibold">Wandering 桌面</div>
            <div className="text-amber-800 mt-0.5">当前精细打磨中</div>
          </div>
          <div
            className={`rounded-2xl p-3 border ${
              !isGrid ? 'bg-stone-900 text-white border-stone-900' : 'bg-white/60 border-stone-900/8 text-stone-600'
            }`}
          >
            <Waypoints className="w-4 h-4 mb-1.5" />
            <div className="font-semibold">Canvas View</div>
            <div className="opacity-75 mt-0.5">后续阶段接入</div>
          </div>
        </div>

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-stone-900 text-white text-xs font-medium hover:bg-stone-800 transition-colors"
          >
            回到 Onboarding 桌面
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
};
