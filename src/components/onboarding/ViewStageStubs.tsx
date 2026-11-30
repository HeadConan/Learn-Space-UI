import React from 'react';
import { Waypoints, ArrowRight } from 'lucide-react';

interface CanvasStageStubProps {
  onReturnToWandering: () => void;
}

export const CanvasStageStub: React.FC<CanvasStageStubProps> = ({
  onReturnToWandering,
}) => {
  return (
    <div className="w-full h-full flex items-center justify-center p-8 md:p-12">
      <div className="w-full max-w-4xl">
        <div className="mb-8 flex items-end justify-between gap-6 pr-12">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium text-stone-500">
              <Waypoints className="w-3.5 h-3.5" />
              <span>Canvas View · 认知轨迹与演变画布（待下一阶段展开）</span>
            </div>
            <h1 className="mt-2 font-display text-3xl md:text-4xl font-semibold tracking-tight text-stone-900 text-balance">
              看见认知如何连接与演变
            </h1>
          </div>

          <button
            type="button"
            onClick={onReturnToWandering}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-stone-900 text-white text-xs font-medium hover:bg-stone-800 transition-colors whitespace-nowrap shrink-0"
          >
            回到 Wandering 桌面
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="liquid-glass-surface rounded-[28px] p-8 min-h-[280px] flex flex-col justify-between relative overflow-hidden">
          <svg
            aria-hidden="true"
            viewBox="0 0 800 180"
            className="w-full h-36 text-stone-400/50"
          >
            <path
              d="M 40 130 C 160 40, 260 150, 390 85 S 610 35, 750 95"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeDasharray="5 5"
            />
            <circle cx="40" cy="130" r="7" fill="#1C1917" fillOpacity="0.7" />
            <circle cx="215" cy="94" r="6" fill="#1C1917" fillOpacity="0.45" />
            <circle cx="390" cy="85" r="8" fill="#1C1917" fillOpacity="0.8" />
            <circle cx="570" cy="58" r="6" fill="#1C1917" fillOpacity="0.5" />
            <circle cx="750" cy="95" r="7" fill="#1C1917" fillOpacity="0.75" />
          </svg>

          <div className="grid grid-cols-2 md:grid-cols-5 gap-4 pt-4 border-t border-stone-900/8 text-xs">
            <div>
              <div className="font-semibold text-stone-900">Learning Trajectory</div>
              <div className="text-stone-500 mt-0.5">主题阶段与时间脉络</div>
            </div>
            <div>
              <div className="font-semibold text-stone-900">Knowledge Connections</div>
              <div className="text-stone-500 mt-0.5">跨领域概念联结</div>
            </div>
            <div>
              <div className="font-semibold text-stone-900">Evolving Interests</div>
              <div className="text-stone-500 mt-0.5">兴趣迁移与分支生长</div>
            </div>
            <div>
              <div className="font-semibold text-stone-900">Open Questions</div>
              <div className="text-stone-500 mt-0.5">持续牵引的未解问题</div>
            </div>
            <div>
              <div className="font-semibold text-stone-900">Intellectual Growth</div>
              <div className="text-stone-500 mt-0.5">认知框架演进对比</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
