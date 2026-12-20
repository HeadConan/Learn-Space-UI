import { apiPost, type ApiRequestOptions } from './apiClient';

export interface WanderingCompanionRequest {
  topicTitle?: string;
  topicContext?: string;
  actionMode?: 'margin-spark' | 'dialogue' | 'practice-eval' | 'branch-explore';
  selectedExcerpt?: string;
  documentExcerpt?: string;
  referencedDocs?: string[];
  userPrompt?: string;
  recentMessages?: { role: string; text: string }[];
  agentTone?: 'poetic' | 'crisp';
}

export interface WanderingCompanionResponse {
  companion: {
    reply: string;
    externalizeTitle: string;
    suggestedBranchTitle: string;
    suggestedBranchQuestion: string;
    practiceTip: string;
  };
}

export function askWanderingCompanion(
  payload: WanderingCompanionRequest,
  options?: ApiRequestOptions
): Promise<WanderingCompanionResponse> {
  return apiPost<WanderingCompanionResponse, WanderingCompanionRequest>(
    '/api/wandering/companion',
    payload,
    options
  );
}
