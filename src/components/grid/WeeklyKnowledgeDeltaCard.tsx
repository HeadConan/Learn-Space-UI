import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUpRight, RefreshCw, Sparkles, AlertCircle } from 'lucide-react';
import type { TrajectoryConceptRecord } from '../../data/trajectoryLog';
import type { GridOrientation } from '../../data/gridContent';
import type { AgentTone } from '../onboarding/LeftRail';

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
    <section
      aria-label="本周知识增量智能卡片"
      className="liquid-glass-surface rounded-[24px] p-6 md:p-7 border border-stone-900/8 dark:border-white/[0.09] shadow-[0_14px_34px_-16px_rgba(28,25,23,0.12)]"
    >
      {/* Header strip */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs text-stone-500 dark:text-zinc-400 font-medium">
            <Sparkles className="w-3.5 h-3.5 text-[#D97757] shrink-0" />
            <span>认知轨迹 · 本周知识增量</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono-tabular">
              Wandering {totals.wandering} 次交互 / Canvas {totals.canvas} 次联结
            </span>
          </div>

          {loading && !delta ? (
            <div className="mt-2.5 h-7 w-72 max-w-full rounded-lg bg-stone-900/8 dark:bg-white/[0.08] animate-pulse" />
          ) : (
            <h3 className="mt-1.5 font-display text-xl md:text-2xl font-semibold tracking-tight text-stone-900 dark:text-[#F3F2EE] text-balance">
              {delta?.headline || '本周认知轨迹总结'}
            </h3>
          )}
        </div>

        <button
          type="button"
          onClick={fetchKnowledgeDelta}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/80 dark:bg-[#16161B] hover:bg-white dark:hover:bg-[#1E1E25] border border-stone-900/10 dark:border-white/[0.1] text-xs font-medium text-stone-800 dark:text-zinc-200 transition-colors disabled:opacity-50 whitespace-nowrap shrink-0"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          {loading ? '正在提炼...' : 'AI 重新提炼'}
        </button>
      </div>

      {/* Body states: Error / Loading / Populated */}
      {errorMsg ? (
        <div className="mt-4 rounded-2xl bg-red-50/80 dark:bg-red-950/30 border border-red-900/12 dark:border-red-500/25 p-4 flex flex-wrap items-center justify-between gap-4">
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
            className="px-3.5 py-1.5 rounded-full bg-stone-900 dark:bg-[#F3F2EE] text-white dark:text-[#0B0B0E] text-xs font-medium hover:bg-stone-800 dark:hover:bg-white transition-colors whitespace-nowrap shrink-0"
          >
            重试提炼
          </button>
        </div>
      ) : loading && !delta ? (
        <div className="mt-4 space-y-4">
          <div className="h-4 w-5/6 rounded bg-stone-900/6 dark:bg-white/[0.06] animate-pulse" />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-4 border-t border-stone-900/8 dark:border-white/[0.08]">
            {[0, 1, 2].map((idx) => (
              <div key={idx} className="space-y-2">
                <div className="h-3 w-28 rounded bg-stone-900/6 dark:bg-white/[0.06] animate-pulse" />
                <div className="h-4 w-44 rounded bg-stone-900/8 dark:bg-white/[0.08] animate-pulse" />
                <div className="h-3 w-full rounded bg-stone-900/6 dark:bg-white/[0.06] animate-pulse" />
              </div>
            ))}
          </div>
        </div>
      ) : delta ? (
        <div className={`mt-3 transition-opacity duration-200 ${loading ? 'opacity-60' : 'opacity-100'}`}>
          <p className="text-sm text-stone-700 dark:text-zinc-300 leading-relaxed max-w-4xl">
            {delta.synthesis}
          </p>

          {/* Top 3 Most-Interacted Concepts — hairline divided strip */}
          <div className="mt-5 pt-5 border-t border-stone-900/8 dark:border-white/[0.08] grid grid-cols-1 md:grid-cols-3 gap-6 md:gap-0 md:divide-x md:divide-stone-900/8 dark:md:divide-white/[0.08]">
            {delta.topConcepts.slice(0, 3).map((concept, idx) => (
              <div
                key={`${concept.name}-${idx}`}
                className="md:px-6 first:md:pl-0 last:md:pr-0 flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono-tabular text-stone-500 dark:text-zinc-400">
                    <span className="text-[#B85435] dark:text-[#D97757]">0{idx + 1}. 核心增量概念</span>
                    <span className="truncate">{concept.sourceTag}</span>
                  </div>
                  <h4 className="mt-1.5 text-[15px] font-semibold text-stone-900 dark:text-[#F3F2EE] leading-snug">
                    {concept.name}
                  </h4>
                  <p className="mt-1.5 text-xs text-stone-600 dark:text-zinc-400 leading-relaxed">
                    {concept.deltaInsight}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onNavigateToWandering(concept.targetWanderingId)}
                  className="self-start inline-flex items-center gap-1 text-xs font-semibold text-stone-900 dark:text-[#F3F2EE] hover:underline"
                >
                  <span>带入 Wandering 继续</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>

          {/* Next Spark Footer */}
          <div className="mt-5 pt-4 border-t border-stone-900/8 dark:border-white/[0.08] flex flex-wrap items-center justify-between gap-4 text-xs">
            <div className="text-stone-600 dark:text-zinc-400">
              <span className="font-semibold text-stone-800 dark:text-zinc-200">下一步思考火花：</span>
              <span>{delta.nextSpark}</span>
            </div>
            <button
              type="button"
              onClick={() =>
                onNavigateToWandering(delta.topConcepts[0]?.targetWanderingId)
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-stone-900 dark:bg-[#F3F2EE] text-white dark:text-[#0B0B0E] font-medium hover:bg-stone-800 dark:hover:bg-white transition-colors whitespace-nowrap shrink-0"
            >
              前往 Wandering 推进
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      ) : null}
    </section>
  );
};
