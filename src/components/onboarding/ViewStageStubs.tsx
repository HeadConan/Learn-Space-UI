import React from 'react';
import { LayoutGrid, Waypoints, ArrowRight } from 'lucide-react';
import type { LearnSpaceView } from './ViewSwitchCapsule';

interface ViewStageStubProps {
  view: Exclude<LearnSpaceView, 'wandering'>;
  onReturnToWandering: () => void;
}

export const ViewStageStub: React.FC<ViewStageStubProps> = ({
  view,
  onReturnToWandering,
}) => {
  const isGrid = view === 'grid';

  return (
    <div className="w-full h-full flex items-center justify-center p-8 md:p-12">
      <div className="w-full max-w-4xl">
        {/* Header context */}
        <div className="mb-8 flex items-end justify-between gap-6">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium text-stone-500">
              {isGrid ? (
                <LayoutGrid className="w-3.5 h-3.5" />
              ) : (
                <Waypoints className="w-3.5 h-3.5" />
              )}
              <span>
                {isGrid
                  ? 'Grid View · 空间概览与入口（待下一阶段展开）'
                  : 'Canvas View · 认知轨迹与演变画布（待后续阶段展开）'}
              </span>
            </div>
            <h1 className="mt-2 font-display text-3xl md:text-4xl font-semibold tracking-tight text-stone-900 text-balance">
              {isGrid ? '了解我现在在哪里' : '看见认知如何连接与演变'}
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

        {/* Conceptual spatial blueprint preview */}
        {isGrid ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="liquid-glass-surface rounded-[26px] p-6 flex flex-col justify-between min-h-[210px]">
              <span className="text-xs font-medium text-stone-500">导向一 · Goal-oriented</span>
              <div>
                <h2 className="text-lg font-semibold text-stone-900">目标驱动型</h2>
                <p className="mt-1.5 text-xs text-stone-600 leading-relaxed">
                  聚焦未来目标推进、进度节奏、认知薄弱点提醒与下一步具体练习切片。
                </p>
              </div>
            </div>

            <div className="liquid-glass-surface rounded-[26px] p-6 flex flex-col justify-between min-h-[210px]">
              <span className="text-xs font-medium text-stone-500">导向二 · Exploration-oriented</span>
              <div>
                <h2 className="text-lg font-semibold text-stone-900">探索驱动型</h2>
                <p className="mt-1.5 text-xs text-stone-600 leading-relaxed">
                  由好奇心线索、跨媒介灵感与 Global Agent 性格化提问组成开放入口。
                </p>
              </div>
            </div>

            <div className="liquid-glass-surface rounded-[26px] p-6 flex flex-col justify-between min-h-[210px]">
              <span className="text-xs font-medium text-stone-500">导向三 · Reflection-oriented</span>
              <div>
                <h2 className="text-lg font-semibold text-stone-900">反思驱动型</h2>
                <p className="mt-1.5 text-xs text-stone-600 leading-relaxed">
                  呈现月度思维报告、半年前后观点对照与长期认知变化沉淀。
                </p>
              </div>
            </div>
          </div>
        ) : (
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
        )}
      </div>
    </div>
  );
};
