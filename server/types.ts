export type AgentTone = 'poetic' | 'crisp';
export type GridOrientation = 'goal' | 'explore' | 'reflect';
export type AgentPersonaMode = 'rym-default' | 'rym-critique' | 'rym-socratic';
export type WorkspaceView = 'wandering' | 'grid' | 'canvas' | 'notes' | 'agent';

export interface TrajectoryEntryInput {
  id: string;
  concept: string;
  source: 'wandering' | 'canvas' | 'both';
  wanderingCount: number;
  canvasCount: number;
  recentAction: string;
  targetWanderingId?: string;
}

export interface AttachedContextInput {
  id: string;
  targetId: string;
  sourceView: 'wandering' | 'grid' | 'canvas' | 'pdf' | 'notes';
  title: string;
  subtitle: string;
  snippet?: string;
}

export interface CanvasBridgeNodeInput {
  id: string;
  title: string;
  summary: string;
  domain: string;
  origin: string;
  excerpt?: string;
}
