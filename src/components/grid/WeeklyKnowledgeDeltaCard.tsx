import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUpRight, RefreshCw, AlertCircle } from 'lucide-react';
import type { TrajectoryConceptRecord } from '../../data/trajectoryLog';
import type { GridOrientation } from '../../data/gridContent';
import type { AgentTone } from '../onboarding/LeftRail';
import { EditorialPlate } from './EditorialPlate';

export interface KnowledgeDeltaConcept {
  name: string;
  sourceTag: string;
  deltaInsight: string;
  targetWanderingId: string;
}

export interface KnowledgeDeltaPayload {
  headline: string;
  synthesis: string;
  topConcepts: KnowledgeDeltaConcept[];
  nextSpark: string;
}

interface WeeklyKnowledgeDeltaCardProps {
  trajectory: TrajectoryConceptRecord[];
  agentTone: AgentTone;
  orientation: GridOrientation;
  onNavigateToWandering: (targetItemId?: string) => void;
}

export const WeeklyKnowledgeDeltaCard: React.FC<WeeklyKnowledgeDeltaCardProps> = ({
  trajectory,
  agentTone,
  orientation,
  onNavigateToWandering,
}) => {
  const [delta, setDelta] = useState<KnowledgeDeltaPayload | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const hasAutoFetchedRef = useRef(false);

  const totals = useMemo(() => {
    return trajectory.reduce(
      (acc, cur) => ({
        wandering: acc.wandering + cur.wanderingCount,
        canvas: acc.canvas + cur.canvasCount,
      }),
      { wandering: 0, canvas: 0 }
    );
  }, [trajectory]);

  const fetchKnowledgeDelta = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/knowledge-delta', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          trajectory,
          agentTone,
          orientation,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json?.error || `请求失败 (${res.status})`);
      }
      if (!json?.delta) {
        throw new Error('服务未返回有效的知识增量总结');
      }
      setDelta(json.delta as KnowledgeDeltaPayload);
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : '生成本周知识增量时遇到网络或服务异常'
      );
    } finally {
      setLoading(false);
    }
  }, [trajectory, agentTone, orientation]);

  useEffect(() => {
    if (!hasAutoFetchedRef.current) {
      hasAutoFetchedRef.current = true;
      fetchKnowledgeDelta();
    }
  }, [fetchKnowledgeDelta]);

  return (
    <section aria-label="本周知识增量智能卡片">
      <EditorialPlate tone="slate" className="p-7 md:p-8">
        {/* Header strip — clean unboxed metadata */}
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500 dark:text-zinc-400">
              <span>认知轨迹</span>
              <span aria-hidden="true">·</span>
              <span>本周知识增量</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                Wandering {totals.wandering} 次交互 / Canvas {totals.canvas} 次联结
              </span>
            </div>

            {loading && !delta ? (
              <div className="mt-2.5 h-7 w-72 max-w-full rounded-md bg-stone-900/7 dark:bg-white/[0.07] animate-pulse" />
            ) : (
              <h3 className="mt-2 font-display text-xl md:text-[26px] font-semibold tracking-tight leading-snug text-stone-900 dark:text-[#F4F3EE] text-balance">
                {delta?.headline || '本周认知轨迹总结'}
              </h3>
            )}
          </div>

          <button
            type="button"
            onClick={fetchKnowledgeDelta}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-stone-900/[0.05] dark:bg-white/[0.06] hover:bg-stone-900/[0.09] dark:hover:bg-white/[0.11] border border-stone-900/10 dark:border-white/[0.09] text-xs font-medium text-stone-800 dark:text-zinc-200 transition-colors disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>{loading ? '正在提炼...' : '重新提炼'}</span>
          </button>
        </div>

        {/* Body states: Error / Loading / Populated */}
        {errorMsg ? (
          <div className="mt-5 pt-5 border-t border-stone-900/8 dark:border-white/[0.07] flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-start gap-2.5 text-xs text-red-900 dark:text-red-200">
              <AlertCircle className="w-4 h-4 text-red-700 dark:text-red-400 shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold">暂时无法完成本周知识增量提炼</div>
                <div className="mt-0.5 text-red-800/85 dark:text-red-300/80">{errorMsg}</div>
              </div>
            </div>
            <button
              type="button"
              onClick={fetchKnowledgeDelta}
              className="px-3.5 py-1.5 rounded-lg bg-stone-900 dark:bg-[#F3F2EE] text-white dark:text-[#0B0B0E] text-xs font-medium hover:bg-stone-800 dark:hover:bg-white transition-colors whitespace-nowrap shrink-0"
            >
              重试提炼
            </button>
          </div>
        ) : loading && !delta ? (
          <div className="mt-5 space-y-4">
            <div className="h-4 w-5/6 rounded bg-stone-900/6 dark:bg-white/[0.05] animate-pulse" />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-5 border-t border-stone-900/8 dark:border-white/[0.07]">
              {[0, 1, 2].map((idx) => (
                <div key={idx} className="space-y-2.5">
                  <div className="h-3 w-28 rounded bg-stone-900/6 dark:bg-white/[0.05] animate-pulse" />
                  <div className="h-4 w-44 rounded bg-stone-900/8 dark:bg-white/[0.07] animate-pulse" />
                  <div className="h-3 w-full rounded bg-stone-900/6 dark:bg-white/[0.05] animate-pulse" />
                </div>
              ))}
            </div>
          </div>
        ) : delta ? (
          <div className={`mt-3 transition-opacity duration-200 ${loading ? 'opacity-60' : 'opacity-100'}`}>
            <p className="text-[14.5px] text-stone-700 dark:text-zinc-300 leading-[1.7] max-w-[68ch]">
              {delta.synthesis}
            </p>

            {/* Top 3 Most-Interacted Concepts — hairline divided strip */}
            <div className="mt-6 pt-6 border-t border-stone-900/8 dark:border-white/[0.08] grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-0 md:divide-x md:divide-stone-900/8 dark:md:divide-white/[0.08]">
              {delta.topConcepts.slice(0, 3).map((concept, idx) => (
                <div
                  key={`${concept.name}-${idx}`}
                  className="md:px-6 first:md:pl-0 last:md:pr-0 flex flex-col justify-between gap-3.5"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs text-stone-500 dark:text-zinc-400">
                      <span className="tabular-nums font-medium text-[#B85435] dark:text-[#E28E6B]">
                        0{idx + 1}. 核心概念
                      </span>
                      <span className="truncate tabular-nums">{concept.sourceTag}</span>
                    </div>
                    <h4 className="mt-2 text-[15.5px] font-semibold text-stone-900 dark:text-[#F4F3EE] leading-snug">
                      {concept.name}
                    </h4>
                    <p className="mt-1.5 text-xs text-stone-600 dark:text-zinc-400 leading-[1.65]">
                      {concept.deltaInsight}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onNavigateToWandering(concept.targetWanderingId)}
                    className="self-start inline-flex items-center gap-1 text-xs font-medium text-stone-800 dark:text-zinc-200 hover:text-stone-950 dark:hover:text-white border-b border-transparent hover:border-current pb-[1px] transition-colors"
                  >
                    <span>带入 Wandering 继续</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>

            {/* Next Spark Footer */}
            <div className="mt-6 pt-5 border-t border-stone-900/8 dark:border-white/[0.08] flex flex-wrap items-center justify-between gap-4 text-xs">
              <div className="text-stone-600 dark:text-zinc-300 leading-relaxed max-w-3xl">
                <span className="font-semibold text-stone-900 dark:text-[#F4F3EE]">
                  下一步思考火花：
                </span>
                <span>{delta.nextSpark}</span>
              </div>
              <button
                type="button"
                onClick={() =>
                  onNavigateToWandering(delta.topConcepts[0]?.targetWanderingId)
                }
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-stone-900 dark:bg-[#F3F2EE] text-white dark:text-[#0B0B0E] font-medium hover:bg-stone-800 dark:hover:bg-white transition-colors whitespace-nowrap shrink-0"
              >
                <span>前往 Wandering 推进</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ) : null}
      </EditorialPlate>
    </section>
  );
};
