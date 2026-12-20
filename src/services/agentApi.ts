import { apiPost, type ApiRequestOptions } from './apiClient';

export interface AgentContextAttachment {
  id: string;
  targetId: string;
  sourceView: 'wandering' | 'grid' | 'canvas' | 'pdf' | 'notes';
  title: string;
  subtitle: string;
  snippet?: string;
}

export interface AgentConverseRequest {
  activeView: 'wandering' | 'grid' | 'canvas' | 'notes' | 'agent';
  userPrompt: string;
  personaMode: 'rym-default' | 'rym-critique' | 'rym-socratic';
  agentTone: 'poetic' | 'crisp';
  selectedExcerpt?: string;
  documentExcerpt?: string;
  topicTitle?: string;
  attachedContexts?: AgentContextAttachment[];
  spaceOverview?: string;
  recentMessages?: { role: 'user' | 'companion'; text: string }[];
}

export interface AgentCitation {
  index: number;
  refId: string;
  label: string;
  sourceView: 'wandering' | 'grid' | 'canvas' | 'pdf' | 'notes';
  snippet: string;
}

export interface AgentCrystallizeSuggestion {
  title: string;
  summary: string;
  domain: '数学与视觉' | '语言与文学' | 'AI 与人机交互' | '元认知反思';
  color: 'amber' | 'rose' | 'mint' | 'cobalt';
  actionHint: string;
}

export interface AgentConverseResponse {
  reply: string;
  citations: AgentCitation[];
  crystallizeSuggestion: AgentCrystallizeSuggestion;
  followUpPrompts: string[];
}

export function converseWithAgent(
  payload: AgentConverseRequest,
  options?: ApiRequestOptions
): Promise<AgentConverseResponse> {
  return apiPost<AgentConverseResponse, AgentConverseRequest>(
    '/api/agent/converse',
    payload,
    options
  );
}
