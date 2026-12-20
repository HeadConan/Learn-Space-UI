import {
  DOMAIN_TO_TRACK,
  type CanvasEdge,
  type CanvasNode,
  type CanvasThemeTrackId,
} from './canvasGraph';

export const TRAJECTORY_WORLD = {
  width: 5800,
  height: 3040,
  bleedX: 220,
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

export interface Vec2 {
  x: number;
  y: number;
}

export interface SpineSample {
  x: number;
  y: number;
  nx: number;
  ny: number;
  /** Organic relative width multiplier (0.76 .. 1.24) */
  weight: number;
}

export interface HorizontalAnchorLabel {
  id: string;
  text: string;
  subText?: string;
  x: number;
  y: number;
  tier: 'L0' | 'L1';
}

export interface TrajectoryTrackPalette {
  top: string;
  mid: string;
  bottom: string;
}

export interface TrajectoryTrackSpec {
  id: CanvasThemeTrackId;
  macroLabel: string;
  fullTitle: string;
  matteColor: string;
  matteColorDark: string;
  lightGrad: TrajectoryTrackPalette;
  darkGrad: TrajectoryTrackPalette;
  textOnBand: string;
  waypoints: Vec2[];
  spine: SpineSample[];
  macroAnchors: HorizontalAnchorLabel[];
  stageAnchors: HorizontalAnchorLabel[];
}

export interface TrajectoryBranchSpec {
  id: string;
  parentTrackId: CanvasThemeTrackId;
  targetTrackId: CanvasThemeTrackId;
  kind: 'substream' | 'fork-merge';
  label: string;
  startX: number;
  endX: number;
  /** Which shoulder of parent/target the branch peels from (+1 bottom, -1 top) */
  exitSide: 1 | -1;
  entrySide: 1 | -1;
  /** Relative width fraction vs primary ribbon half-width */
  widthShare: number;
  midColorLight: string;
  midColorDark: string;
  spine: SpineSample[];
  labelPos: Vec2;
  gradId: string;
  gradCoords: { x1: number; y1: number; x2: number; y2: number };
}

export interface TrajectoryNodePlacement {
  node: CanvasNode;
  trackId: CanvasThemeTrackId;
  branchId?: string;
  x: number;
  y: number;
  shortTitle: string;
  labelSide: 'above' | 'below';
  /** Stagger tier to prevent horizontal short-title collisions */
  labelTier: 0 | 1;
  importance: 'anchor' | 'standard';
  accentColor: string;
  accentColorDark: string;
}

export interface TrajectoryResolvedEdge {
  edge: CanvasEdge;
  sourceX: number;
  sourceY: number;
  targetX: number;
  targetY: number;
  sourceColorLight: string;
  targetColorLight: string;
  sourceColorDark: string;
  targetColorDark: string;
  pathD: string;
  gradId: string;
  isCrossTrack: boolean;
}

export interface RibbonPaths {
  fillPath: string;
  topRimPath: string;
  bottomRimPath: string;
}

// ---------------------------------------------------------------------------
// Cubic spline & spine sampling (precomputed once for 60fps polygon morphs)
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

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function sampleWaypointsAt(points: Vec2[], wx: number): { y: number; slope: number } {
  if (points.length === 0) return { y: 0, slope: 0 };
  if (wx <= points[0].x) return { y: points[0].y, slope: 0 };
  if (wx >= points[points.length - 1].x) {
    return { y: points[points.length - 1].y, slope: 0 };
  }

  for (let i = 0; i < points.length - 1; i++) {
    const a = points[i];
    const b = points[i + 1];
    if (wx >= a.x && wx <= b.x) {
      const dx = b.x - a.x;
      const cx1 = a.x + dx * 0.45;
      const cx2 = a.x + dx * 0.55;
      let lo = 0;
      let hi = 1;
      for (let iter = 0; iter < 14; iter++) {
        const mid = (lo + hi) * 0.5;
        const estX = cubic1D(a.x, cx1, cx2, b.x, mid);
        if (estX < wx) lo = mid;
        else hi = mid;
      }
      const u = (lo + hi) * 0.5;
      const y = cubic1D(a.y, a.y, b.y, b.y, u);
      const eps = 0.004;
      const u1 = Math.max(0, u - eps);
      const u2 = Math.min(1, u + eps);
      const x1 = cubic1D(a.x, cx1, cx2, b.x, u1);
      const x2 = cubic1D(a.x, cx1, cx2, b.x, u2);
      const y1 = cubic1D(a.y, a.y, b.y, b.y, u1);
      const y2 = cubic1D(a.y, a.y, b.y, b.y, u2);
      const slope = Math.abs(x2 - x1) > 1e-4 ? (y2 - y1) / (x2 - x1) : 0;
      return { y, slope };
    }
  }
  return { y: points[0].y, slope: 0 };
}

export function sampleWaypointsY(points: Vec2[], wx: number): number {
  return Math.round(sampleWaypointsAt(points, wx).y);
}

function buildPrimarySpine(
  waypoints: Vec2[],
  weightFns: Array<{ center: number; spread: number; amp: number }>,
  steps = 68
): SpineSample[] {
  const xStart = waypoints[0].x;
  const xEnd = waypoints[waypoints.length - 1].x;
  const samples: SpineSample[] = [];

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = xStart + (xEnd - xStart) * t;
    const { y, slope } = sampleWaypointsAt(waypoints, x);
    // Unit normal pointing visually upward (negative Y)
    const len = Math.hypot(1, slope) || 1;
    const nx = slope / len;
    const ny = -1 / len;

    // Gentle organic breathing swell around confluence hubs
    let weight = 0.92 + Math.sin(t * Math.PI * 2 + 0.4) * 0.06;
    for (const w of weightFns) {
      const d = (x - w.center) / w.spread;
      weight += w.amp * Math.exp(-d * d);
    }

    samples.push({
      x: Math.round(x * 10) / 10,
      y: Math.round(y * 10) / 10,
      nx,
      ny,
      weight,
    });
  }
  return samples;
}

/**
 * Generates closed variable-width Sankey ribbon SVG polygon + razor-thin top/bottom bevel rim paths.
 * Runs in ~0.015ms per ribbon — silky 60fps during continuous wheel/pinch zoom!
 */
export function buildRibbonPaths(
  spine: SpineSample[],
  baseHalfWidth: number
): RibbonPaths {
  const n = spine.length;
  if (n < 2) return { fillPath: '', topRimPath: '', bottomRimPath: '' };

  const topPts: string[] = new Array(n);
  const botPts: string[] = new Array(n);

  for (let i = 0; i < n; i++) {
    const s = spine[i];
    const hw = baseHalfWidth * s.weight;
    const tx = (s.x + s.nx * hw).toFixed(1);
    const ty = (s.y + s.ny * hw).toFixed(1);
    const bx = (s.x - s.nx * hw).toFixed(1);
    const by = (s.y - s.ny * hw).toFixed(1);
    topPts[i] = `${tx} ${ty}`;
    botPts[i] = `${bx} ${by}`;
  }

  let topRimPath = `M ${topPts[0]}`;
  let bottomRimPath = `M ${botPts[0]}`;
  let revBot = ` L ${botPts[n - 1]}`;

  for (let i = 1; i < n; i++) {
    topRimPath += ` L ${topPts[i]}`;
    bottomRimPath += ` L ${botPts[i]}`;
  }
  for (let i = n - 2; i >= 0; i--) {
    revBot += ` L ${botPts[i]}`;
  }

  return {
    fillPath: `${topRimPath}${revBot} Z`,
    topRimPath,
    bottomRimPath,
  };
}

/**
 * Generates a flush Y-shaped alluvial fork/merge ribbon whose endpoints sit directly inside
 * the parent/target ribbon shoulders — zero blunt diagonal tubes!
 */
export function buildJunctionRibbonPaths(
  branch: TrajectoryBranchSpec,
  parentSpine: SpineSample[],
  targetSpine: SpineSample[],
  primaryHalfW: number
): RibbonPaths {
  const n = branch.spine.length;
  if (n < 2) return { fillPath: '', topRimPath: '', bottomRimPath: '' };

  const startBase = interpolateSpine(parentSpine, branch.startX);
  const endBase = interpolateSpine(targetSpine, branch.endX);
  const startParentHW = primaryHalfW * startBase.weight;
  const endTargetHW = primaryHalfW * endBase.weight;

  // Shoulder anchor offset: flush against the parent/target ribbon edge
  const startOffsetCenter = branch.exitSide * startParentHW * (1 - branch.widthShare * 0.85);
  const endOffsetCenter = branch.entrySide * endTargetHW * (1 - branch.widthShare * 0.85);

  const topPts: string[] = new Array(n);
  const botPts: string[] = new Array(n);

  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const s = branch.spine[i];
    // Smooth cosine blend from parent shoulder center to free alluvial curve to target shoulder center
    const startShift = Math.pow(1 - t, 3) * startOffsetCenter;
    const endShift = Math.pow(t, 3) * endOffsetCenter;
    const cy = s.y + startShift + endShift;
    const cx = s.x;

    // Gentle mid-stream waist taper for sculpted alluvial grace (1.0 → 0.72 → 1.0)
    const waist = 1 - Math.sin(t * Math.PI) * 0.28;
    const hw = primaryHalfW * branch.widthShare * waist * s.weight;

    topPts[i] = `${(cx + s.nx * hw).toFixed(1)} ${(cy + s.ny * hw).toFixed(1)}`;
    botPts[i] = `${(cx - s.nx * hw).toFixed(1)} ${(cy - s.ny * hw).toFixed(1)}`;
  }

  let topRimPath = `M ${topPts[0]}`;
  let bottomRimPath = `M ${botPts[0]}`;
  let revBot = ` L ${botPts[n - 1]}`;
  for (let i = 1; i < n; i++) {
    topRimPath += ` L ${topPts[i]}`;
    bottomRimPath += ` L ${botPts[i]}`;
  }
  for (let i = n - 2; i >= 0; i--) {
    revBot += ` L ${botPts[i]}`;
  }

  return {
    fillPath: `${topRimPath}${revBot} Z`,
    topRimPath,
    bottomRimPath,
  };
}

function interpolateSpine(spine: SpineSample[], x: number): SpineSample {
  if (x <= spine[0].x) return spine[0];
  if (x >= spine[spine.length - 1].x) return spine[spine.length - 1];
  for (let i = 0; i < spine.length - 1; i++) {
    const a = spine[i];
    const b = spine[i + 1];
    if (x >= a.x && x <= b.x) {
      const t = (x - a.x) / (b.x - a.x || 1);
      return {
        x,
        y: a.y + (b.y - a.y) * t,
        nx: a.nx + (b.nx - a.nx) * t,
        ny: a.ny + (b.ny - a.ny) * t,
        weight: a.weight + (b.weight - a.weight) * t,
      };
    }
  }
  return spine[0];
}

// ---------------------------------------------------------------------------
// 4 Primary Organic Mineral Rivers (infinite horizontal atlas bleed)
// ---------------------------------------------------------------------------

const RAW_TRACKS: Array<
  Omit<TrajectoryTrackSpec, 'spine' | 'macroAnchors' | 'stageAnchors'> & {
    weightFns: Array<{ center: number; spread: number; amp: number }>;
    macroSpecs: Array<{ id: string; text: string; subText?: string; x: number }>;
    stageSpecs: Array<{ id: string; text: string; x: number }>;
  }
> = [
  {
    id: 'math-visual',
    macroLabel: '微积分',
    fullTitle: '微积分与视觉结构',
    matteColor: '#1D4B8F',
    matteColorDark: '#235BA8',
    lightGrad: { top: '#2A5FA8', mid: '#1D4B8F', bottom: '#163A70' },
    darkGrad: { top: '#316EC2', mid: '#235BA8', bottom: '#1A4480' },
    textOnBand: '#FAF8F4',
    waypoints: [
      { x: -220, y: 510 },
      { x: 960, y: 470 },
      { x: 1960, y: 540 },
      { x: 3040, y: 480 },
      { x: 4220, y: 440 },
      { x: 5260, y: 495 },
      { x: 6020, y: 495 },
    ],
    weightFns: [
      { center: 1180, spread: 420, amp: 0.14 },
      { center: 2880, spread: 480, amp: 0.16 },
      { center: 3960, spread: 460, amp: 0.1 },
    ],
    macroSpecs: [
      { id: 'ml-math-1', text: '微积分', subText: '数学与视觉结构', x: 760 },
      { id: 'ml-math-2', text: '不变性与张力', x: 4540 },
    ],
    stageSpecs: [
      { id: 'sl-math-1', text: '几何中心与变化率', x: 860 },
      { id: 'sl-math-2', text: '线性变换与不变轴', x: 2660 },
      { id: 'sl-math-3', text: '留白节奏与色域张力', x: 4580 },
    ],
  },
  {
    id: 'spanish-b1',
    macroLabel: '西语 B1',
    fullTitle: '西语 A1 → B1',
    matteColor: '#A35638',
    matteColorDark: '#B56343',
    lightGrad: { top: '#B96747', mid: '#A35638', bottom: '#86442A' },
    darkGrad: { top: '#C97553', mid: '#B56343', bottom: '#8F4B30' },
    textOnBand: '#FAF8F4',
    waypoints: [
      { x: -220, y: 1200 },
      { x: 1020, y: 1225 },
      { x: 2040, y: 1140 },
      { x: 3180, y: 1215 },
      { x: 4260, y: 1150 },
      { x: 5220, y: 1135 },
      { x: 6020, y: 1135 },
    ],
    weightFns: [
      { center: 1420, spread: 440, amp: 0.08 },
      { center: 2740, spread: 500, amp: 0.18 },
      { center: 4180, spread: 440, amp: 0.12 },
    ],
    macroSpecs: [
      { id: 'ml-sp-1', text: '西语 B1', subText: '语境与叙事时间', x: 860 },
      { id: 'ml-sp-2', text: '文学与循环时间', x: 4680 },
    ],
    stageSpecs: [
      { id: 'sl-sp-1', text: '破除变位表直觉', x: 1020 },
      { id: 'sl-sp-2', text: '街头场景稳固', x: 2980 },
      { id: 'sl-sp-3', text: '《百年孤独》叙事织体', x: 4720 },
    ],
  },
  {
    id: 'ai-hci',
    macroLabel: '人机交互',
    fullTitle: 'AI 与人机共思',
    matteColor: '#23655B',
    matteColorDark: '#2C7A6E',
    lightGrad: { top: '#2E786D', mid: '#23655B', bottom: '#1A4E46' },
    darkGrad: { top: '#379082', mid: '#2C7A6E', bottom: '#205D54' },
    textOnBand: '#FAF8F4',
    waypoints: [
      { x: -220, y: 1890 },
      { x: 1040, y: 1865 },
      { x: 2140, y: 1940 },
      { x: 3260, y: 1865 },
      { x: 4400, y: 1915 },
      { x: 5280, y: 1860 },
      { x: 6020, y: 1860 },
    ],
    weightFns: [
      { center: 1620, spread: 420, amp: 0.14 },
      { center: 3320, spread: 480, amp: 0.12 },
      { center: 4660, spread: 440, amp: 0.16 },
    ],
    macroSpecs: [
      { id: 'ml-ai-1', text: '人机交互', subText: '静默共享注意力', x: 820 },
      { id: 'ml-ai-2', text: '不打断心流', x: 4720 },
    ],
    stageSpecs: [
      { id: 'sl-ai-1', text: '直觉跃迁边界', x: 980 },
      { id: 'sl-ai-2', text: '边缘共享注意力', x: 2880 },
      { id: 'sl-ai-3', text: '静默共思原则', x: 4760 },
    ],
  },
  {
    id: 'metacognition',
    macroLabel: '元认知',
    fullTitle: '元认知与学习反思',
    matteColor: '#564C78',
    matteColorDark: '#685D8F',
    lightGrad: { top: '#685C8E', mid: '#564C78', bottom: '#433A60' },
    darkGrad: { top: '#786BA3', mid: '#685D8F', bottom: '#4E456D' },
    textOnBand: '#FAF8F4',
    waypoints: [
      { x: -220, y: 2560 },
      { x: 1120, y: 2590 },
      { x: 2220, y: 2520 },
      { x: 3360, y: 2580 },
      { x: 4480, y: 2530 },
      { x: 5280, y: 2545 },
      { x: 6020, y: 2545 },
    ],
    weightFns: [
      { center: 2460, spread: 440, amp: 0.1 },
      { center: 3920, spread: 480, amp: 0.15 },
    ],
    macroSpecs: [
      { id: 'ml-meta-1', text: '元认知', subText: '主动提取与反思', x: 920 },
      { id: 'ml-meta-2', text: '闭卷重写', x: 4780 },
    ],
    stageSpecs: [
      { id: 'sl-meta-1', text: '被动识别的错觉', x: 1140 },
      { id: 'sl-meta-2', text: '关书主动提取', x: 3180 },
      { id: 'sl-meta-3', text: '慢问题归档', x: 4840 },
    ],
  },
];

export const TRAJECTORY_TRACKS: TrajectoryTrackSpec[] = RAW_TRACKS.map((rt) => {
  const spine = buildPrimarySpine(rt.waypoints, rt.weightFns, 68);
  return {
    id: rt.id,
    macroLabel: rt.macroLabel,
    fullTitle: rt.fullTitle,
    matteColor: rt.matteColor,
    matteColorDark: rt.matteColorDark,
    lightGrad: rt.lightGrad,
    darkGrad: rt.darkGrad,
    textOnBand: rt.textOnBand,
    waypoints: rt.waypoints,
    spine,
    macroAnchors: rt.macroSpecs.map((ms) => ({
      id: ms.id,
      text: ms.text,
      subText: ms.subText,
      x: ms.x,
      y: sampleWaypointsY(rt.waypoints, ms.x),
      tier: 'L0',
    })),
    stageAnchors: rt.stageSpecs.map((ss) => ({
      id: ss.id,
      text: ss.text,
      x: ss.x,
      y: sampleWaypointsY(rt.waypoints, ss.x),
      tier: 'L1',
    })),
  };
});

export const TRAJECTORY_TRACK_MAP = new Map<CanvasThemeTrackId, TrajectoryTrackSpec>(
  TRAJECTORY_TRACKS.map((t) => [t.id, t])
);

// ---------------------------------------------------------------------------
// Tangent-Continuous Y-Shaped Alluvial Forks & Merges
// ---------------------------------------------------------------------------

interface BranchBlueprint {
  id: string;
  parentTrackId: CanvasThemeTrackId;
  targetTrackId: CanvasThemeTrackId;
  kind: 'substream' | 'fork-merge';
  label: string;
  startX: number;
  endX: number;
  exitSide: 1 | -1;
  entrySide: 1 | -1;
  widthShare: number;
  midColorLight: string;
  midColorDark: string;
  archY?: number;
}

const BRANCH_BLUEPRINTS: BranchBlueprint[] = [
  // Sculpted cross-track Y-junction alluvial bridges (horizontal tangent exit → S-glide → horizontal tangent merge!)
  {
    id: 'br-math-to-spanish',
    parentTrackId: 'math-visual',
    targetTrackId: 'spanish-b1',
    kind: 'fork-merge',
    label: '结构坐标迁移',
    startX: 1220,
    endX: 2560,
    exitSide: 1,
    entrySide: -1,
    widthShare: 0.42,
    midColorLight: '#605069',
    midColorDark: '#705D7B',
  },
  {
    id: 'br-ai-to-math',
    parentTrackId: 'ai-hci',
    targetTrackId: 'math-visual',
    kind: 'fork-merge',
    label: '高维语义空间',
    startX: 1620,
    endX: 3020,
    exitSide: -1,
    entrySide: 1,
    widthShare: 0.34,
    midColorLight: '#205875',
    midColorDark: '#276B8E',
  },
  {
    id: 'br-spanish-to-meta',
    parentTrackId: 'spanish-b1',
    targetTrackId: 'metacognition',
    kind: 'fork-merge',
    label: '时间叙事反思',
    startX: 2740,
    endX: 3980,
    exitSide: 1,
    entrySide: -1,
    widthShare: 0.36,
    midColorLight: '#7A5158',
    midColorDark: '#8E5E67',
  },
  {
    id: 'br-math-to-ai',
    parentTrackId: 'math-visual',
    targetTrackId: 'ai-hci',
    kind: 'fork-merge',
    label: '张力秩序 → 界面边缘',
    startX: 3340,
    endX: 4620,
    exitSide: 1,
    entrySide: -1,
    widthShare: 0.38,
    midColorLight: '#205875',
    midColorDark: '#276B8E',
  },
  {
    id: 'br-meta-to-ai',
    parentTrackId: 'metacognition',
    targetTrackId: 'ai-hci',
    kind: 'fork-merge',
    label: '主动提取反哺共思',
    startX: 3860,
    endX: 5060,
    exitSide: -1,
    entrySide: 1,
    widthShare: 0.34,
    midColorLight: '#3D5869',
    midColorDark: '#4B6B7F',
  },

  // Intra-track organic sub-streams (peel flush from river shoulder and rejoin downstream)
  {
    id: 'sub-math-linear',
    parentTrackId: 'math-visual',
    targetTrackId: 'math-visual',
    kind: 'substream',
    label: '线性代数直觉',
    startX: 1120,
    endX: 2480,
    exitSide: -1,
    entrySide: -1,
    widthShare: 0.28,
    midColorLight: '#3A74BC',
    midColorDark: '#4583CF',
    archY: -225,
  },
  {
    id: 'sub-math-abstract',
    parentTrackId: 'math-visual',
    targetTrackId: 'math-visual',
    kind: 'substream',
    label: '色域张力与构图',
    startX: 2820,
    endX: 4320,
    exitSide: -1,
    entrySide: -1,
    widthShare: 0.26,
    midColorLight: '#336AAF',
    midColorDark: '#3E79C2',
    archY: -215,
  },
  {
    id: 'sub-sp-subjunctive',
    parentTrackId: 'spanish-b1',
    targetTrackId: 'spanish-b1',
    kind: 'substream',
    label: '陈述 / 虚拟边界',
    startX: 1180,
    endX: 2680,
    exitSide: 1,
    entrySide: 1,
    widthShare: 0.26,
    midColorLight: '#C57551',
    midColorDark: '#D4835E',
    archY: 220,
  },
  {
    id: 'sub-sp-literature',
    parentTrackId: 'spanish-b1',
    targetTrackId: 'spanish-b1',
    kind: 'substream',
    label: '《百年孤独》精读',
    startX: 3320,
    endX: 5040,
    exitSide: 1,
    entrySide: 1,
    widthShare: 0.26,
    midColorLight: '#8B452D',
    midColorDark: '#A05237',
    archY: 215,
  },
  {
    id: 'sub-ai-leap',
    parentTrackId: 'ai-hci',
    targetTrackId: 'ai-hci',
    kind: 'substream',
    label: '人类顿悟与模型对齐',
    startX: 1120,
    endX: 2740,
    exitSide: -1,
    entrySide: -1,
    widthShare: 0.26,
    midColorLight: '#3B8A7C',
    midColorDark: '#479C8D',
    archY: -210,
  },
  {
    id: 'sub-ai-ream',
    parentTrackId: 'ai-hci',
    targetTrackId: 'ai-hci',
    kind: 'substream',
    label: 'Mutual Awareness',
    startX: 3340,
    endX: 5080,
    exitSide: 1,
    entrySide: 1,
    widthShare: 0.24,
    midColorLight: '#1E514A',
    midColorDark: '#26655C',
    archY: 205,
  },
  {
    id: 'sub-meta-retrieval',
    parentTrackId: 'metacognition',
    targetTrackId: 'metacognition',
    kind: 'substream',
    label: '关书重写实验',
    startX: 1520,
    endX: 3680,
    exitSide: 1,
    entrySide: 1,
    widthShare: 0.25,
    midColorLight: '#736599',
    midColorDark: '#8577AF',
    archY: 215,
  },
];

function buildBranchSpine(bp: BranchBlueprint, steps = 40): SpineSample[] {
  const parent = TRAJECTORY_TRACK_MAP.get(bp.parentTrackId)!;
  const target = TRAJECTORY_TRACK_MAP.get(bp.targetTrackId)!;
  const y0 = sampleWaypointsY(parent.waypoints, bp.startX);
  const y1 = sampleWaypointsY(target.waypoints, bp.endX);
  const samples: SpineSample[] = [];

  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = bp.startX + (bp.endX - bp.startX) * t;
    let y: number;
    let dyDt: number;

    if (bp.kind === 'substream') {
      const baseY = sampleWaypointsY(parent.waypoints, x);
      const arch = bp.archY ?? -200;
      const sinT = Math.sin(t * Math.PI);
      const shape = sinT * sinT;
      y = baseY + arch * shape;
      dyDt = arch * Math.PI * Math.sin(2 * t * Math.PI);
    } else {
      // Smooth cubic ease S-curve (zero slope at both exit & entry for flawless Y-tangency!)
      const eased = t * t * (3 - 2 * t);
      y = y0 + (y1 - y0) * eased;
      dyDt = (y1 - y0) * (6 * t * (1 - t));
    }

    const dxDt = bp.endX - bp.startX;
    const slope = dxDt !== 0 ? dyDt / dxDt : 0;
    const len = Math.hypot(1, slope) || 1;
    samples.push({
      x: Math.round(x * 10) / 10,
      y: Math.round(y * 10) / 10,
      nx: slope / len,
      ny: -1 / len,
      weight: 1,
    });
  }
  return samples;
}

export const TRAJECTORY_BRANCHES: TrajectoryBranchSpec[] = BRANCH_BLUEPRINTS.map((bp) => {
  const spine = buildBranchSpine(bp, 38);
  const midSample = spine[Math.floor(spine.length / 2)];
  const first = spine[0];
  const last = spine[spine.length - 1];

  return {
    id: bp.id,
    parentTrackId: bp.parentTrackId,
    targetTrackId: bp.targetTrackId,
    kind: bp.kind,
    label: bp.label,
    startX: bp.startX,
    endX: bp.endX,
    exitSide: bp.exitSide,
    entrySide: bp.entrySide,
    widthShare: bp.widthShare,
    midColorLight: bp.midColorLight,
    midColorDark: bp.midColorDark,
    spine,
    labelPos: {
      x: Math.round(midSample.x),
      y: Math.round(midSample.y + (bp.exitSide === 1 && bp.kind === 'substream' ? 28 : -26)),
    },
    gradId: `sankey-grad-${bp.id}`,
    gradCoords: {
      x1: Math.round(first.x),
      y1: Math.round(first.y),
      x2: Math.round(last.x),
      y2: Math.round(last.y),
    },
  };
});

// ---------------------------------------------------------------------------
// Minimalist Short Title Formatter (zero explanation copy on canvas)
// ---------------------------------------------------------------------------

export function toShortNodeTitle(raw: string): string {
  let clean = raw.trim();
  if (clean.length > 9) {
    const splitParts = clean.split(/[：·—]/).map((s) => s.trim()).filter(Boolean);
    if (splitParts.length > 1 && splitParts[0].length >= 4) {
      clean = splitParts[0];
    }
  }
  if (clean.length > 11) {
    clean = `${clean.slice(0, 10)}…`;
  }
  return clean;
}

// ---------------------------------------------------------------------------
// Collision-Avoided Horizontal Node Placement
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
    const endX = 5370;
    const count = list.length;

    let lastAboveX = -9999;
    let lastBelowX = -9999;

    list.forEach((node, idx) => {
      const frac = count <= 1 ? 0.5 : idx / (count - 1);
      const x = Math.round(startX + frac * (endX - startX));

      let y = sampleWaypointsY(track.waypoints, x);
      let branchId: string | undefined;
      let accentColor = track.matteColor;
      let accentColorDark = track.matteColorDark;

      if (idx % 3 === 1 && !node.isCoreL0) {
        const sub = trackSubs.find(
          (sb) => x >= sb.startX + 180 && x <= sb.endX - 180
        );
        if (sub) {
          const sample = interpolateSpine(sub.spine, x);
          y = Math.round(sample.y);
          branchId = sub.id;
          accentColor = sub.midColorLight;
          accentColorDark = sub.midColorDark;
        }
      }

      // Smart alternating side & vertical tier to eliminate overlapping short titles
      const labelSide: 'above' | 'below' =
        idx % 2 === 0 ? 'above' : 'below';
      let labelTier: 0 | 1 = 0;
      if (labelSide === 'above') {
        if (x - lastAboveX < 340) labelTier = 1;
        lastAboveX = x;
      } else {
        if (x - lastBelowX < 340) labelTier = 1;
        lastBelowX = x;
      }

      placements.push({
        node,
        trackId: track.id,
        branchId,
        x,
        y,
        shortTitle: toShortNodeTitle(node.title),
        labelSide,
        labelTier,
        importance: node.isCoreL0 ? 'anchor' : 'standard',
        accentColor,
        accentColorDark,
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
    const lift = isCrossTrack
      ? (dy >= 0 ? -1 : 1) * Math.min(180, Math.abs(dy) * 0.24 + 52)
      : (s.labelSide === 'above' ? -1 : 1) * Math.min(82, Math.abs(dx) * 0.08 + 28);

    const cx1 = Math.round(s.x + dx * 0.36);
    const cy1 = Math.round(s.y + dy * 0.18 + lift);
    const cx2 = Math.round(s.x + dx * 0.64);
    const cy2 = Math.round(t.y - dy * 0.18 + lift);

    out.push({
      edge,
      sourceX: s.x,
      sourceY: s.y,
      targetX: t.x,
      targetY: t.y,
      sourceColorLight: s.accentColor,
      targetColorLight: t.accentColor,
      sourceColorDark: s.accentColorDark,
      targetColorDark: t.accentColorDark,
      pathD: `M ${s.x} ${s.y} C ${cx1} ${cy1}, ${cx2} ${cy2}, ${t.x} ${t.y}`,
      gradId: `sankey-edge-grad-${edge.id}`,
      isCrossTrack,
    });
  });
  return out;
}

// ---------------------------------------------------------------------------
// Continuous semantic-zoom math (pure functions, called directly in rAF)
// ---------------------------------------------------------------------------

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

// Total screen-pixel ribbon thickness across continuous zoom (136px → 2.6px)
const RIBBON_SCREEN_PX_KNOTS: ReadonlyArray<readonly [number, number]> = [
  [0.14, 136],
  [0.23, 114],
  [0.36, 80],
  [0.58, 44],
  [0.88, 19],
  [1.28, 8.5],
  [1.82, 4.2],
  [2.4, 2.6],
];

export interface SemanticZoomVisuals {
  primaryScreenPx: number;
  primaryHalfWorldW: number;
  opL0: number;
  opL1: number;
  opL2: number;
  opSubstreams: number;
  opForkMerge: number;
  opNodeDot: number;
  opNodeAnchorTitle: number;
  opNodeStdTitle: number;
  invScale: number;
  dotScale: number;
}

export function computeSemanticZoomVisuals(zoomRaw: number): SemanticZoomVisuals {
  const z = Math.max(TRAJECTORY_ZOOM_BOUNDS.min, Math.min(TRAJECTORY_ZOOM_BOUNDS.max, zoomRaw));
  const primaryScreenPx = interpolateKnots(z, RIBBON_SCREEN_PX_KNOTS);
  const primaryHalfWorldW = Math.min(285, (primaryScreenPx * 0.5) / z);

  // Clean cross-fades for horizontal editorial semantic layers
  const opL0 = 1 - smoothstep(0.32, 0.5, z);
  const opL1 = smoothstep(0.35, 0.54, z) * (1 - smoothstep(0.95, 1.32, z));
  const opL2 = smoothstep(0.56, 0.84, z);

  // Cross-track alluvial bridges stay softly luminous even at macro; substreams unfurl smoothly
  const opForkMerge = 0.82 + smoothstep(0.28, 0.58, z) * 0.16;
  const opSubstreams = 0.24 + smoothstep(0.28, 0.58, z) * 0.72;

  // Progressive disclosure of horizontal dot+title nodes (anchor titles arrive first to stay calm)
  const opNodeDot = smoothstep(0.36, 0.62, z);
  const opNodeAnchorTitle = smoothstep(0.48, 0.74, z);
  const opNodeStdTitle = smoothstep(0.76, 1.06, z);

  const invScale = 1 / z;
  const dotScale = Math.max(0.78, Math.min(1.18, 0.84 + smoothstep(0.58, 1.4, z) * 0.3));

  return {
    primaryScreenPx,
    primaryHalfWorldW,
    opL0,
    opL1,
    opL2,
    opSubstreams,
    opForkMerge,
    opNodeDot,
    opNodeAnchorTitle,
    opNodeStdTitle,
    invScale,
    dotScale,
  };
}
