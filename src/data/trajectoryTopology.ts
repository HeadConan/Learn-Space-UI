import {
  DOMAIN_TO_TRACK,
  type CanvasEdge,
  type CanvasNode,
  type CanvasThemeTrackId,
} from './canvasGraph';

export const TRAJECTORY_WORLD = {
  width: 5800,
  height: 3040,
  marginX: 220,
} as const;

export const TRAJECTORY_ZOOM_BOUNDS = {
  min: 0.14,
  max: 2.4,
} as const;

export interface TrajectoryMonthTick {
  code: string;
  label: string;
  x: number;
}

export const TRAJECTORY_MONTH_TICKS: TrajectoryMonthTick[] = [
  { code: 'JUL', label: '2026 · 07', x: 520 },
  { code: 'AUG', label: '2026 · 08', x: 1420 },
  { code: 'SEP', label: '2026 · 09', x: 2320 },
  { code: 'OCT', label: '2026 · 10', x: 3220 },
  { code: 'NOV', label: '2026 · 11', x: 4120 },
  { code: 'DEC', label: '2026 · 12', x: 5020 },
];

export interface TrajectoryWaypoint {
  x: number;
  y: number;
}

export interface TrajectoryTrackLabel {
  id: string;
  text: string;
  offsetPct: string;
  tier: 'L0' | 'L1' | 'L2';
}

export interface TrajectoryTrackSpec {
  id: CanvasThemeTrackId;
  macroLabel: string;
  fullTitle: string;
  matteColor: string;
  matteColorDark: string;
  textOnBand: string;
  waypoints: TrajectoryWaypoint[];
  pathD: string;
  macroLabels: TrajectoryTrackLabel[];
  stageLabels: TrajectoryTrackLabel[];
}

export interface TrajectoryBranchSpec {
  id: string;
  parentTrackId: CanvasThemeTrackId;
  targetTrackId: CanvasThemeTrackId;
  kind: 'substream' | 'fork-merge';
  label: string;
  labelOffsetPct: string;
  startColor: string;
  midColor: string;
  endColor: string;
  startPoint: TrajectoryWaypoint;
  endPoint: TrajectoryWaypoint;
  waypoints: TrajectoryWaypoint[];
  pathD: string;
  gradId: string;
  gradCoords: { x1: number; y1: number; x2: number; y2: number };
  /** 0..1 relative thickness compared to primary ribbon */
  widthRatio: number;
}

export interface TrajectoryNodePlacement {
  node: CanvasNode;
  trackId: CanvasThemeTrackId;
  branchId?: string;
  x: number;
  y: number;
  shortTitle: string;
  labelSide: 'above' | 'below';
  labelOffsetY: number;
  importance: 'anchor' | 'standard';
  accentColor: string;
}

export interface TrajectoryResolvedEdge {
  edge: CanvasEdge;
  sourceX: number;
  sourceY: number;
  targetX: number;
  targetY: number;
  sourceColor: string;
  targetColor: string;
  pathD: string;
  gradId: string;
  isCrossTrack: boolean;
}

// ---------------------------------------------------------------------------
// Cubic spline helpers
// ---------------------------------------------------------------------------

function cubic1D(p0: number, p1: number, p2: number, p3: number, t: number): number {
  const mt = 1 - t;
  return (
    mt * mt * mt * p0 +
    3 * mt * mt * t * p1 +
    3 * mt * t * t * p2 +
    t * t * t * p3
  );
}

function buildSmoothPath(points: TrajectoryWaypoint[]): string {
  if (points.length === 0) return '';
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i];
    const b = points[i + 1];
    const dx = b.x - a.x;
    const cx1 = Math.round(a.x + dx * 0.45);
    const cx2 = Math.round(a.x + dx * 0.55);
    d += ` C ${cx1} ${a.y}, ${cx2} ${b.y}, ${b.x} ${b.y}`;
  }
  return d;
}

export function sampleWaypointsY(points: TrajectoryWaypoint[], wx: number): number {
  if (points.length === 0) return 0;
  if (wx <= points[0].x) return points[0].y;
  if (wx >= points[points.length - 1].x) return points[points.length - 1].y;

  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i];
    const b = points[i + 1];
    if (wx >= a.x && wx <= b.x) {
      const dx = b.x - a.x;
      const cx1 = Math.round(a.x + dx * 0.45);
      const cx2 = Math.round(a.x + dx * 0.55);
      let lo = 0;
      let hi = 1;
      for (let iter = 0; iter < 14; iter++) {
        const mid = (lo + hi) * 0.5;
        const estX = cubic1D(a.x, cx1, cx2, b.x, mid);
        if (estX < wx) lo = mid;
        else hi = mid;
      }
      return Math.round(cubic1D(a.y, a.y, b.y, b.y, (lo + hi) * 0.5));
    }
  }
  return points[0].y;
}

// ---------------------------------------------------------------------------
// 4 Primary Macro Ribbons (matte solid pigments, crisp inverted serif labels)
// ---------------------------------------------------------------------------

const RAW_TRACKS: Omit<TrajectoryTrackSpec, 'pathD'>[] = [
  {
    id: 'math-visual',
    macroLabel: '微积分',
    fullTitle: '微积分与视觉结构',
    matteColor: '#1E4B87',
    matteColorDark: '#235699',
    textOnBand: '#FAF8F4',
    waypoints: [
      { x: 220, y: 490 },
      { x: 1180, y: 440 },
      { x: 2150, y: 540 },
      { x: 3180, y: 470 },
      { x: 4280, y: 430 },
      { x: 5580, y: 480 },
    ],
    macroLabels: [
      { id: 'ml-math-1', text: '微积分', offsetPct: '19%', tier: 'L0' },
      { id: 'ml-math-2', text: '数学与结构', offsetPct: '74%', tier: 'L0' },
    ],
    stageLabels: [
      { id: 'sl-math-1', text: '几何中心与变化率', offsetPct: '14%', tier: 'L1' },
      { id: 'sl-math-2', text: '线性变换与不变轴', offsetPct: '45%', tier: 'L1' },
      { id: 'sl-math-3', text: '留白节奏与色域张力', offsetPct: '77%', tier: 'L1' },
    ],
  },
  {
    id: 'spanish-b1',
    macroLabel: '西语 B1',
    fullTitle: '西语 A1 → B1',
    matteColor: '#A6583A',
    matteColorDark: '#B36243',
    textOnBand: '#FAF8F4',
    waypoints: [
      { x: 220, y: 1180 },
      { x: 1120, y: 1240 },
      { x: 2120, y: 1120 },
      { x: 3200, y: 1210 },
      { x: 4320, y: 1140 },
      { x: 5580, y: 1110 },
    ],
    macroLabels: [
      { id: 'ml-sp-1', text: '西语 B1', offsetPct: '23%', tier: 'L0' },
      { id: 'ml-sp-2', text: '语境与叙事', offsetPct: '79%', tier: 'L0' },
    ],
    stageLabels: [
      { id: 'sl-sp-1', text: '破除变位表直觉', offsetPct: '17%', tier: 'L1' },
      { id: 'sl-sp-2', text: '街头场景稳固', offsetPct: '50%', tier: 'L1' },
      { id: 'sl-sp-3', text: '循环时间织体', offsetPct: '82%', tier: 'L1' },
    ],
  },
  {
    id: 'ai-hci',
    macroLabel: '人机交互',
    fullTitle: 'AI 与人机共思',
    matteColor: '#28665B',
    matteColorDark: '#2F7569',
    textOnBand: '#FAF8F4',
    waypoints: [
      { x: 220, y: 1870 },
      { x: 1180, y: 1820 },
      { x: 2240, y: 1930 },
      { x: 3320, y: 1850 },
      { x: 4380, y: 1910 },
      { x: 5580, y: 1830 },
    ],
    macroLabels: [
      { id: 'ml-ai-1', text: '人机交互', offsetPct: '22%', tier: 'L0' },
      { id: 'ml-ai-2', text: '静默共思', offsetPct: '76%', tier: 'L0' },
    ],
    stageLabels: [
      { id: 'sl-ai-1', text: '直觉跃迁边界', offsetPct: '17%', tier: 'L1' },
      { id: 'sl-ai-2', text: '边缘共享注意力', offsetPct: '49%', tier: 'L1' },
      { id: 'sl-ai-3', text: '不打断心流原则', offsetPct: '81%', tier: 'L1' },
    ],
  },
  {
    id: 'metacognition',
    macroLabel: '元认知',
    fullTitle: '元认知与学习反思',
    matteColor: '#584E78',
    matteColorDark: '#655A88',
    textOnBand: '#FAF8F4',
    waypoints: [
      { x: 220, y: 2560 },
      { x: 1240, y: 2600 },
      { x: 2280, y: 2510 },
      { x: 3380, y: 2580 },
      { x: 4460, y: 2520 },
      { x: 5580, y: 2550 },
    ],
    macroLabels: [
      { id: 'ml-meta-1', text: '元认知', offsetPct: '26%', tier: 'L0' },
      { id: 'ml-meta-2', text: '提取与反思', offsetPct: '78%', tier: 'L0' },
    ],
    stageLabels: [
      { id: 'sl-meta-1', text: '被动识别的错觉', offsetPct: '20%', tier: 'L1' },
      { id: 'sl-meta-2', text: '闭卷主动提取', offsetPct: '56%', tier: 'L1' },
      { id: 'sl-meta-3', text: '慢问题归档', offsetPct: '84%', tier: 'L1' },
    ],
  },
];

export const TRAJECTORY_TRACKS: TrajectoryTrackSpec[] = RAW_TRACKS.map((t) => ({
  ...t,
  pathD: buildSmoothPath(t.waypoints),
}));

export const TRAJECTORY_TRACK_MAP = new Map<CanvasThemeTrackId, TrajectoryTrackSpec>(
  TRAJECTORY_TRACKS.map((t) => [t.id, t])
);

// ---------------------------------------------------------------------------
// Fork & Merge Branches (every split & confluence smoothly blends hue!)
// ---------------------------------------------------------------------------

interface BranchBlueprint {
  id: string;
  parentTrackId: CanvasThemeTrackId;
  targetTrackId: CanvasThemeTrackId;
  kind: 'substream' | 'fork-merge';
  label: string;
  labelOffsetPct: string;
  startX: number;
  endX: number;
  midOffsetY: number;
  midColor: string;
  widthRatio: number;
  /** optional multi-point shape override for smooth cross-track sweeps */
  extraMidX?: number;
  extraMidY?: number;
}

const BRANCH_BLUEPRINTS: BranchBlueprint[] = [
  // Cross-track Gradient Forks & Merges (macro-visible & unmistakably braided!)
  {
    id: 'br-math-to-spanish',
    parentTrackId: 'math-visual',
    targetTrackId: 'spanish-b1',
    kind: 'fork-merge',
    label: '结构坐标迁移',
    labelOffsetPct: '50%',
    startX: 1180,
    endX: 2560,
    midOffsetY: 0,
    midColor: '#6C5467',
    widthRatio: 0.44,
  },
  {
    id: 'br-ai-to-math',
    parentTrackId: 'ai-hci',
    targetTrackId: 'math-visual',
    kind: 'fork-merge',
    label: '高维语义空间',
    labelOffsetPct: '52%',
    startX: 1620,
    endX: 3020,
    midOffsetY: 0,
    midColor: '#225973',
    widthRatio: 0.36,
  },
  {
    id: 'br-spanish-to-meta',
    parentTrackId: 'spanish-b1',
    targetTrackId: 'metacognition',
    kind: 'fork-merge',
    label: '时间叙事反思',
    labelOffsetPct: '50%',
    startX: 2660,
    endX: 3980,
    midOffsetY: 0,
    midColor: '#7C535A',
    widthRatio: 0.38,
  },
  {
    id: 'br-math-to-ai',
    parentTrackId: 'math-visual',
    targetTrackId: 'ai-hci',
    kind: 'fork-merge',
    label: '张力秩序 → 界面边缘',
    labelOffsetPct: '48%',
    startX: 3420,
    endX: 4680,
    midOffsetY: 0,
    midColor: '#245B73',
    widthRatio: 0.4,
  },
  {
    id: 'br-meta-to-ai',
    parentTrackId: 'metacognition',
    targetTrackId: 'ai-hci',
    kind: 'fork-merge',
    label: '主动提取反哺协作',
    labelOffsetPct: '52%',
    startX: 3820,
    endX: 5080,
    midOffsetY: 0,
    midColor: '#405B6A',
    widthRatio: 0.38,
  },
  {
    id: 'br-spanish-to-math',
    parentTrackId: 'spanish-b1',
    targetTrackId: 'math-visual',
    kind: 'fork-merge',
    label: '隐喻与直觉',
    labelOffsetPct: '50%',
    startX: 4160,
    endX: 5260,
    midOffsetY: 0,
    midColor: '#6B5263',
    widthRatio: 0.34,
  },

  // Intra-track Sub-Streams (peel off main matte ribbon and rejoin downstream!)
  {
    id: 'sub-math-linear',
    parentTrackId: 'math-visual',
    targetTrackId: 'math-visual',
    kind: 'substream',
    label: '线性代数直觉',
    labelOffsetPct: '50%',
    startX: 740,
    endX: 2140,
    midOffsetY: -220,
    midColor: '#3A74B4',
    widthRatio: 0.3,
  },
  {
    id: 'sub-math-abstract',
    parentTrackId: 'math-visual',
    targetTrackId: 'math-visual',
    kind: 'substream',
    label: '色域张力与构图',
    labelOffsetPct: '50%',
    startX: 2480,
    endX: 4220,
    midOffsetY: -235,
    midColor: '#346BA8',
    widthRatio: 0.28,
  },
  {
    id: 'sub-math-analysis',
    parentTrackId: 'math-visual',
    targetTrackId: 'math-visual',
    kind: 'substream',
    label: '局部逼近与极限',
    labelOffsetPct: '50%',
    startX: 3960,
    endX: 5340,
    midOffsetY: 205,
    midColor: '#3165A0',
    widthRatio: 0.26,
  },
  {
    id: 'sub-sp-subjunctive',
    parentTrackId: 'spanish-b1',
    targetTrackId: 'spanish-b1',
    kind: 'substream',
    label: '陈述 / 虚拟边界',
    labelOffsetPct: '50%',
    startX: 980,
    endX: 2740,
    midOffsetY: 225,
    midColor: '#CA7A52',
    widthRatio: 0.28,
  },
  {
    id: 'sub-sp-literature',
    parentTrackId: 'spanish-b1',
    targetTrackId: 'spanish-b1',
    kind: 'substream',
    label: '《百年孤独》精读',
    labelOffsetPct: '50%',
    startX: 3320,
    endX: 5160,
    midOffsetY: 215,
    midColor: '#8B462E',
    widthRatio: 0.28,
  },
  {
    id: 'sub-ai-leap',
    parentTrackId: 'ai-hci',
    targetTrackId: 'ai-hci',
    kind: 'substream',
    label: '人类顿悟与模型对齐',
    labelOffsetPct: '50%',
    startX: 900,
    endX: 2660,
    midOffsetY: -205,
    midColor: '#3E8A7C',
    widthRatio: 0.28,
  },
  {
    id: 'sub-ai-ream',
    parentTrackId: 'ai-hci',
    targetTrackId: 'ai-hci',
    kind: 'substream',
    label: 'Mutual Awareness',
    labelOffsetPct: '50%',
    startX: 3260,
    endX: 5180,
    midOffsetY: 200,
    midColor: '#21544D',
    widthRatio: 0.26,
  },
  {
    id: 'sub-meta-retrieval',
    parentTrackId: 'metacognition',
    targetTrackId: 'metacognition',
    kind: 'substream',
    label: '关书重写实验',
    labelOffsetPct: '50%',
    startX: 1460,
    endX: 3680,
    midOffsetY: 210,
    midColor: '#76699C',
    widthRatio: 0.26,
  },
];

export const TRAJECTORY_BRANCHES: TrajectoryBranchSpec[] = BRANCH_BLUEPRINTS.map((bp) => {
  const parent = TRAJECTORY_TRACK_MAP.get(bp.parentTrackId)!;
  const target = TRAJECTORY_TRACK_MAP.get(bp.targetTrackId)!;

  const startY = sampleWaypointsY(parent.waypoints, bp.startX);
  const endY = sampleWaypointsY(target.waypoints, bp.endX);
  const startPoint = { x: bp.startX, y: startY };
  const endPoint = { x: bp.endX, y: endY };

  let waypoints: TrajectoryWaypoint[];
  if (bp.kind === 'substream') {
    const span = bp.endX - bp.startX;
    const midX1 = Math.round(bp.startX + span * 0.32);
    const midX2 = Math.round(bp.startX + span * 0.68);
    const peakY1 = Math.round(sampleWaypointsY(parent.waypoints, midX1) + bp.midOffsetY);
    const peakY2 = Math.round(sampleWaypointsY(parent.waypoints, midX2) + bp.midOffsetY);
    waypoints = [
      startPoint,
      { x: midX1, y: peakY1 },
      { x: midX2, y: peakY2 },
      endPoint,
    ];
  } else {
    waypoints = [startPoint, endPoint];
  }
  const pathD = buildSmoothPath(waypoints);

  return {
    id: bp.id,
    parentTrackId: bp.parentTrackId,
    targetTrackId: bp.targetTrackId,
    kind: bp.kind,
    label: bp.label,
    labelOffsetPct: bp.labelOffsetPct,
    startColor: parent.matteColor,
    midColor: bp.midColor,
    endColor: target.matteColor,
    startPoint,
    endPoint,
    waypoints,
    pathD,
    gradId: `traj-branch-grad-${bp.id}`,
    gradCoords: {
      x1: startPoint.x,
      y1: startPoint.y,
      x2: endPoint.x,
      y2: endPoint.y,
    },
    widthRatio: bp.widthRatio,
  };
});

// ---------------------------------------------------------------------------
// Minimalist Short Title Formatter (zero explanation copy on canvas)
// ---------------------------------------------------------------------------

export function toShortNodeTitle(raw: string): string {
  let clean = raw.trim();
  // Trim secondary subtitle after colon/middle-dot/em-dash if title is long
  if (clean.length > 10) {
    const splitParts = clean.split(/[：·—]/).map((s) => s.trim()).filter(Boolean);
    if (splitParts.length > 1 && splitParts[0].length >= 4) {
      clean = splitParts[0];
    }
  }
  clean = clean.replace(/^[《「]+|[》」]+$/g, (m) => m);
  if (clean.length > 13) {
    clean = `${clean.slice(0, 12)}…`;
  }
  return clean;
}

// ---------------------------------------------------------------------------
// Deterministic node placement onto primary tracks & sub-streams
// Guarantees clean spacing so short labels stay calm and scannable
// ---------------------------------------------------------------------------

export function buildTrajectoryNodePlacements(
  nodes: CanvasNode[]
): TrajectoryNodePlacement[] {
  const byTrack = new Map<CanvasThemeTrackId, CanvasNode[]>();
  TRAJECTORY_TRACKS.forEach((t) => byTrack.set(t.id, []));

  nodes.forEach((n) => {
    const tid = n.themeTrackId || DOMAIN_TO_TRACK[n.domain] || 'math-visual';
    if (!byTrack.has(tid)) byTrack.set(tid, []);
    byTrack.get(tid)!.push(n);
  });

  const placements: TrajectoryNodePlacement[] = [];

  for (const track of TRAJECTORY_TRACKS) {
    const list = (byTrack.get(track.id) ?? []).slice().sort((a, b) => {
      const ma = a.monthIndex ?? a.timelineStage ?? 0;
      const mb = b.monthIndex ?? b.timelineStage ?? 0;
      if (ma !== mb) return ma - mb;
      return (a.x ?? 0) - (b.x ?? 0);
    });

    const trackSubs = TRAJECTORY_BRANCHES.filter(
      (b) => b.kind === 'substream' && b.parentTrackId === track.id
    );

    const startX = 430;
    const endX = 5390;
    const count = list.length;

    // Collect candidate X slots to avoid placing two titles on top of each other
    list.forEach((node, idx) => {
      const frac = count <= 1 ? 0.5 : idx / (count - 1);
      const x = Math.round(startX + frac * (endX - startX));

      // Place roughly every 3rd node (when inside a sub-stream span) onto that sub-stream!
      let y = sampleWaypointsY(track.waypoints, x);
      let branchId: string | undefined;
      let accentColor = track.matteColor;

      if (idx % 3 === 1 && !node.isCoreL0) {
        const sub = trackSubs.find(
          (sb) => x >= sb.startPoint.x + 150 && x <= sb.endPoint.x - 150
        );
        if (sub) {
          y = sampleWaypointsY(sub.waypoints, x);
          branchId = sub.id;
          accentColor = sub.midColor;
        }
      }

      const labelSide: 'above' | 'below' = idx % 2 === 0 ? 'above' : 'below';
      const labelOffsetY = (idx % 4 < 2 ? 14 : 26) * (labelSide === 'above' ? -1 : 1);

      placements.push({
        node,
        trackId: track.id,
        branchId,
        x,
        y,
        shortTitle: toShortNodeTitle(node.title),
        labelSide,
        labelOffsetY,
        importance: node.isCoreL0 ? 'anchor' : 'standard',
        accentColor,
      });
    });
  }

  return placements;
}

export function buildTrajectoryEdges(
  edges: CanvasEdge[],
  placementMap: Map<string, TrajectoryNodePlacement>
): TrajectoryResolvedEdge[] {
  const out: TrajectoryResolvedEdge[] = [];
  edges.forEach((edge) => {
    const s = placementMap.get(edge.sourceId);
    const t = placementMap.get(edge.targetId);
    if (!s || !t) return;

    const dx = t.x - s.x;
    const dy = t.y - s.y;
    const isCrossTrack = s.trackId !== t.trackId;
    const curveLift = isCrossTrack
      ? (dy >= 0 ? -1 : 1) * Math.min(180, Math.abs(dy) * 0.25 + 60)
      : (s.labelSide === 'above' ? -1 : 1) * Math.min(84, Math.abs(dx) * 0.08 + 26);

    const cx1 = Math.round(s.x + dx * 0.36);
    const cy1 = Math.round(s.y + dy * 0.2 + curveLift);
    const cx2 = Math.round(s.x + dx * 0.64);
    const cy2 = Math.round(t.y - dy * 0.2 + curveLift);

    out.push({
      edge,
      sourceX: s.x,
      sourceY: s.y,
      targetX: t.x,
      targetY: t.y,
      sourceColor: s.accentColor,
      targetColor: t.accentColor,
      pathD: `M ${s.x} ${s.y} C ${cx1} ${cy1}, ${cx2} ${cy2}, ${t.x} ${t.y}`,
      gradId: `traj-edge-grad-${edge.id}`,
      isCrossTrack,
    });
  });
  return out;
}

// ---------------------------------------------------------------------------
// Continuous semantic-zoom math (pure functions, called directly in rAF)
// ---------------------------------------------------------------------------

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function interpolateKnots(
  z: number,
  knots: ReadonlyArray<readonly [number, number]>
): number {
  if (z <= knots[0][0]) return knots[0][1];
  for (let i = 0; i < knots.length - 1; i++) {
    const [z0, v0] = knots[i];
    const [z1, v1] = knots[i + 1];
    if (z <= z1) {
      const t = (Math.log(z) - Math.log(z0)) / (Math.log(z1) - Math.log(z0));
      const eased = t * t * (3 - 2 * t);
      return v0 + (v1 - v0) * eased;
    }
  }
  return knots[knots.length - 1][1];
}

const RIBBON_SCREEN_PX_KNOTS: ReadonlyArray<readonly [number, number]> = [
  [0.14, 134],
  [0.23, 110],
  [0.36, 78],
  [0.58, 44],
  [0.88, 20],
  [1.28, 9],
  [1.82, 4.4],
  [2.4, 2.8],
];

export interface SemanticZoomVisuals {
  /** Primary ribbon width in screen pixels (134px macro → 2.8px micro) */
  primaryScreenPx: number;
  /** Primary ribbon strokeWidth in SVG world coordinates */
  primaryWorldW: number;
  /** Sub-branch width in SVG world coordinates */
  branchWorldW: number;
  /** L0 inverted giant serif label opacity */
  opL0Label: number;
  /** L0 font size in world coordinates */
  fontL0World: number;
  /** L1 stage label opacity along primary bands */
  opL1Label: number;
  /** L1 font size in world coordinates */
  fontL1World: number;
  /** L2 branch label opacity along fork/merge & substream paths */
  opL2Label: number;
  /** L2 font size in world coordinates */
  fontL2World: number;
  /** Cross-track fork/merge gradient bridge visibility (always legible at macro!) */
  opForkMerge: number;
  /** Intra-track sub-stream visibility (gently unfurls from thick ribbon as you zoom in) */
  opSubstreams: number;
  /** Node dot opacity */
  opNodeDot: number;
  /** Node short title opacity */
  opNodeTitle: number;
  /** Inverse zoom factor for razor-sharp HTML dot/title labels */
  invScale: number;
  /** Scale factor for crisp dot size */
  dotScale: number;
}

export function computeSemanticZoomVisuals(zoomRaw: number): SemanticZoomVisuals {
  const z = Math.max(TRAJECTORY_ZOOM_BOUNDS.min, Math.min(TRAJECTORY_ZOOM_BOUNDS.max, zoomRaw));

  const primaryScreenPx = interpolateKnots(z, RIBBON_SCREEN_PX_KNOTS);
  const primaryWorldW = Math.min(540, primaryScreenPx / z);
  const branchWorldW = primaryWorldW * 0.42;

  // Cross-faded typography opacities across continuous zoom
  const opL0Label = 1 - smoothstep(0.32, 0.52, z);
  const opL1Label = smoothstep(0.34, 0.56, z) * (1 - smoothstep(0.95, 1.38, z));
  const opL2Label = smoothstep(0.54, 0.84, z);

  // Screen-consistent font sizes converted to world units
  const fontL0World = Math.min(240, 38 / z);
  const fontL1World = Math.min(92, 14.5 / z);
  const fontL2World = Math.min(52, 11.5 / z);

  // Cross-track gradient forks/merges always read clearly; intra-track substreams unfurl smoothly
  const opForkMerge = 0.86 + smoothstep(0.28, 0.6, z) * 0.14;
  const opSubstreams = smoothstep(0.28, 0.58, z);

  // Minimal nodes appear progressively (dots first, short titles right as ribbons thin out)
  const opNodeDot = smoothstep(0.34, 0.62, z);
  const opNodeTitle = smoothstep(0.58, 0.9, z);

  const invScale = 1 / z;
  const dotScale = Math.max(0.75, Math.min(1.2, 0.85 + smoothstep(0.58, 1.4, z) * 0.3));

  return {
    primaryScreenPx,
    primaryWorldW,
    branchWorldW,
    opL0Label,
    fontL0World,
    opL1Label,
    fontL1World,
    opL2Label,
    fontL2World,
    opForkMerge,
    opSubstreams,
    opNodeDot,
    opNodeTitle,
    invScale,
    dotScale,
  };
}
