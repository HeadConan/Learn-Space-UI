import { apiPost, type ApiRequestOptions } from './apiClient';
import { buildWsUrl } from './config';

export type VoiceCardColor = 'amber' | 'rose' | 'mint' | 'cobalt';

export interface VoiceCrystallizeRequest {
  userTranscript: string;
  assistantTranscript: string;
  topicTitle?: string;
  boundExcerpt?: string;
  agentTone: 'poetic' | 'crisp';
}

export interface VoiceCrystallizeResponse {
  shouldCrystallize?: boolean;
  title?: string;
  detail?: string;
  color?: VoiceCardColor;
}

export function crystallizeVoiceTurn(
  payload: VoiceCrystallizeRequest,
  options?: ApiRequestOptions
): Promise<VoiceCrystallizeResponse> {
  return apiPost<VoiceCrystallizeResponse, VoiceCrystallizeRequest>(
    '/api/voice/crystallize',
    payload,
    options
  );
}

export function getVoiceLiveWsUrl(): string {
  return buildWsUrl('/api/voice/live');
}
