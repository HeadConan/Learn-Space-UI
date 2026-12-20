import { apiPost, type ApiRequestOptions } from './apiClient';

export interface CanvasBridgeNodePayload {
  id: string;
  title: string;
  summary: string;
  domain: string;
  origin: string;
  excerpt?: string;
}

export interface DiscoverBridgesRequest {
  nodes: CanvasBridgeNodePayload[];
  existingPairs?: [string, string][];
  agentTone?: 'poetic' | 'crisp';
}

export interface DiscoveredBridge {
  sourceId: string;
  targetId: string;
  bridgeKind: 'cross-domain' | 'evolution' | 'tension';
  label: string;
  rationale: string;
  followUpQuestion: string;
}

export function discoverCanvasBridges(
  payload: DiscoverBridgesRequest,
  options?: ApiRequestOptions
): Promise<{ bridges: DiscoveredBridge[] }> {
  return apiPost<{ bridges: DiscoveredBridge[] }, DiscoverBridgesRequest>(
    '/api/canvas/discover-bridges',
    payload,
    options
  );
}
