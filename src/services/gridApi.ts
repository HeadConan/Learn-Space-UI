import { apiPost, type ApiRequestOptions } from './apiClient';
import type { TrajectoryConceptRecord } from '../data/trajectoryLog';
import type { GridOrientation } from '../data/gridContent';
import type { AgentTone } from '../components/onboarding/LeftRail';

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

export interface KnowledgeDeltaRequest {
  trajectory: TrajectoryConceptRecord[];
  agentTone: AgentTone;
  orientation: GridOrientation;
}

export async function fetchWeeklyKnowledgeDelta(
  payload: KnowledgeDeltaRequest,
  options?: ApiRequestOptions
): Promise<KnowledgeDeltaPayload> {
  const res = await apiPost<{ delta?: KnowledgeDeltaPayload }, KnowledgeDeltaRequest>(
    '/api/knowledge-delta',
    payload,
    options
  );
  if (!res?.delta) {
    throw new Error('服务未返回有效的知识增量总结');
  }
  return res.delta;
}
