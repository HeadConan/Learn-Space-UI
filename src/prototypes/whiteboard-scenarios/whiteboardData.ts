export type WhiteboardScenarioId =
  | 'explore'
  | 'derive'
  | 'practice'
  | 'experiment'
  | 'review';

export interface WhiteboardScenarioMeta {
  id: WhiteboardScenarioId;
  code: string;
  route: `/whiteboard/${WhiteboardScenarioId}`;
  title: string;
  shortLabel: string;
  compositionModel: string;
  rhythmLabel: string;
  agentRole: string;
  questionFocus: string;
  description: string;
}

export const WHITEBOARD_SCENARIOS: WhiteboardScenarioMeta[] = [
  {
    id: 'explore',
    code: 'S01',
    route: '/whiteboard/explore',
    title: 'Concept Exploration',
    shortLabel: 'Explore',
    compositionModel: 'Radial Constellation + Progressive Layer Reveal',
    rhythmLabel: 'Gradual & Exploratory',
    agentRole: 'Co-Explorer pinning visual intuition around your active graph',
    questionFocus: 'How does an average slope collapse into an instantaneous tangent?',
    description:
      'Starts spacious around a live secant/tangent graph and reveals conceptual explanations, geometric rise-run triangles, and Agent intuition slips as h approaches zero.',
  },
  {
    id: 'derive',
    code: 'S02',
    route: '/whiteboard/derive',
    title: 'Mathematical Derivation',
    shortLabel: 'Derive',
    compositionModel: 'Connected Proof Chain + Scratchpad Slips',
    rhythmLabel: 'Deliberate & Constructive',
    agentRole: 'Socratic Collaborator checking equivalence and pinning hints beside steps',
    questionFocus: 'How do you transform a difference quotient step by step into f′(x)?',
    description:
      'Arranges editable KaTeX equation slips into a wired left-to-right derivation chain, backed by real algebraic equivalence verification and contextual Agent hint slips.',
  },
  {
    id: 'practice',
    code: 'S03',
    route: '/whiteboard/practice',
    title: 'Focused Practice',
    shortLabel: 'Practice',
    compositionModel: 'Aligned Task Corridor + Peripheral Dimming',
    rhythmLabel: 'Focused & Intensive',
    agentRole: 'Quiet Proctor intervening only on submission or explicit hint request',
    questionFocus: 'Can the same whiteboard tighten into a calm, distraction-free drill lane?',
    description:
      'Snaps the active problem, symbolic workspace, and verification target into an aligned central lane while dimming peripheral notes—toggleable back to freeform anytime.',
  },
  {
    id: 'experiment',
    code: 'S04',
    route: '/whiteboard/experiment',
    title: 'Interactive Experiment',
    shortLabel: 'Experiment',
    compositionModel: 'Linked Dual-Plot Bench + Snapshot Pinning',
    rhythmLabel: 'Playful & Hypothesize-Verify',
    agentRole: 'Lab Partner annotating critical points and regime flips in real time',
    questionFocus: 'What happens to f′(x) when you reshape parameters a, b, and c?',
    description:
      'Pairs a live f(x) curve with a synchronized f′(x) plot and parameter console on the whiteboard, letting learners pin experimental snapshots directly onto the canvas.',
  },
  {
    id: 'review',
    code: 'S05',
    route: '/whiteboard/review',
    title: 'Reflection & Review',
    shortLabel: 'Review',
    compositionModel: 'Forensic Comparison Map + Concept Web',
    rhythmLabel: 'Reflective & Retrospective',
    agentRole: 'Diagnostic Synthesizer wiring an exact error origin to underlying rules',
    questionFocus: 'How does one algebraic slip connect to deeper geometric meaning?',
    description:
      'Clusters a learner’s completed trace against validated steps, highlights the exact Error Origin, wires it to underlying principles, and lets you repair the step inline.',
  },
];

export interface BoardNodeFrame {
  id: string;
  x: number;
  y: number;
  width: number;
}

export interface BoardConnector {
  id: string;
  from: string;
  to: string;
  label?: string;
  tone?: 'neutral' | 'terracotta' | 'cobalt' | 'emerald' | 'crimson';
  dashed?: boolean;
}

export interface BoardStickyNote {
  id: string;
  author: 'Agent' | 'Learner';
  title: string;
  body: string;
  tex?: string;
  x: number;
  y: number;
  width: number;
  attachedTo?: string;
}

/* ============================================================================
   S02 — DERIVATION CHAIN DATA
   ============================================================================ */

export interface DerivationCardSeed {
  id: string;
  stepNumber: string;
  title: string;
  ruleHint: string;
  initialExpr: string;
  expectedExpr: string;
  placeholder: string;
  quickTransforms: { label: string; expr: string; rule: string }[];
}

export const DERIVATION_CHALLENGE = {
  title: 'First-Principles Derivative of f(x) = x² + 3x',
  givenTex: 'f(x) = x^2 + 3x',
  targetExpr: '2x + 3',
  targetTex: "f'(x) = 2x + 3",
  steps: [
    {
      id: 'step-sub',
      stepNumber: 'Step 01',
      title: 'Substitute f(x + h) into Difference Quotient',
      ruleHint: 'Replace every x with (x + h), then subtract f(x) in brackets.',
      initialExpr: '((x+h)^2 + 3(x+h) - (x^2 + 3x)) / h',
      expectedExpr: '((x+h)^2 + 3*(x+h) - (x^2 + 3*x)) / h',
      placeholder: '((x+h)^2 + 3(x+h) - (x^2 + 3x)) / h',
      quickTransforms: [
        {
          label: 'Insert Quotient',
          expr: '((x+h)^2 + 3(x+h) - (x^2 + 3x)) / h',
          rule: 'Definition',
        },
      ],
    },
    {
      id: 'step-expand',
      stepNumber: 'Step 02',
      title: 'Expand Binomial & Cancel f(x) Terms',
      ruleHint: 'Remember (x + h)² = x² + 2xh + h². Both x² and 3x subtract out cleanly.',
      initialExpr: '(x^2 + 2xh + h^2 + 3x + 3h - x^2 - 3x) / h',
      expectedExpr: '(2*x*h + h^2 + 3*h) / h',
      placeholder: '(2xh + h^2 + 3h) / h',
      quickTransforms: [
        {
          label: 'Combine Numerator',
          expr: '(2xh + h^2 + 3h) / h',
          rule: 'Like-term cancellation',
        },
      ],
    },
    {
      id: 'step-cancel',
      stepNumber: 'Step 03',
      title: 'Factor & Divide Out h (h ≠ 0)',
      ruleHint: 'Every remaining term in the numerator carries a factor of h.',
      initialExpr: '(2xh + h^2 + 3h) / h',
      expectedExpr: '2*x + h + 3',
      placeholder: '2x + h + 3',
      quickTransforms: [
        {
          label: 'Factor & Cancel h',
          expr: '2x + h + 3',
          rule: 'Divide by h ≠ 0',
        },
      ],
    },
    {
      id: 'step-limit',
      stepNumber: 'Step 04',
      title: 'Evaluate Limit as h → 0',
      ruleHint: 'As h vanishes, only terms independent of h survive to form f′(x).',
      initialExpr: '',
      expectedExpr: '2*x + 3',
      placeholder: '2x + 3',
      quickTransforms: [
        {
          label: 'Set h → 0',
          expr: '2x + 3',
          rule: 'Limit evaluation',
        },
      ],
    },
  ] satisfies DerivationCardSeed[],
};

/* ============================================================================
   S03 — FOCUSED PRACTICE TASKS
   ============================================================================ */

export type PracticeTaskKind = 'symbolic' | 'slope-point' | 'spot-flaw';

export interface PracticeBoardTask {
  id: string;
  code: string;
  kind: PracticeTaskKind;
  title: string;
  promptTex: string;
  instructions: string;
  referenceFormula?: string;
  expectedExpr?: string;
  targetPointX?: number;
  expectedSlope?: number;
  graphFn?: (x: number) => number;
  graphDf?: (x: number) => number;
  graphPlaceholder?: string;
  choices?: { id: string; label: string; tex: string; explanation: string }[];
  correctChoiceId?: string;
  hint: string;
}

export const PRACTICE_BOARD_TASKS: PracticeBoardTask[] = [
  {
    id: 'wb-p1',
    code: '01',
    kind: 'symbolic',
    title: 'Polynomial Power Rule',
    promptTex: '\\text{Find } f\'(x) \\text{ for } f(x) = 3x^2 - 4x + 7',
    instructions: 'Differentiate term by term and enter the simplified derivative.',
    referenceFormula: 'd/dx (a·xⁿ) = a·n·xⁿ⁻¹',
    expectedExpr: '6*x - 4',
    graphPlaceholder: '6x - 4',
    hint: 'The constant +7 has zero rate of change, and −4x has constant slope −4.',
  },
  {
    id: 'wb-p2',
    code: '02',
    kind: 'slope-point',
    title: 'Tangent Slope at x₀ = −1',
    promptTex: '\\text{Evaluate } f\'(-1) \\text{ for } f(x) = x^3 - 2x',
    instructions:
      'Use the tangent probe on the right or differentiate first, then enter the numeric slope at x₀ = −1.',
    referenceFormula: "f'(x) = 3x² − 2",
    expectedExpr: '1',
    targetPointX: -1,
    expectedSlope: 1,
    graphFn: (x) => x * x * x - 2 * x,
    graphDf: (x) => 3 * x * x - 2,
    graphPlaceholder: '1',
    hint: "Compute f'(-1) = 3(-1)² - 2 = 3 - 2.",
  },
  {
    id: 'wb-p3',
    code: '03',
    kind: 'spot-flaw',
    title: 'Isolate the Flawed Step',
    promptTex: '\\text{Claim: } \\frac{d}{dx}(x^4 + 5x) = 4x^3 + 5x',
    instructions: 'Select the exact step where the differentiation rule is broken.',
    choices: [
      {
        id: 'c1',
        label: 'Step 1 · Power Rule on x⁴',
        tex: '\\frac{d}{dx}(x^4) = 4x^3',
        explanation: 'Valid power rule application (exponent 4 drops to 3).',
      },
      {
        id: 'c2',
        label: 'Step 2 · Linear Term 5x',
        tex: '\\frac{d}{dx}(5x) = 5x',
        explanation: 'Caught it. Because x = x¹, dropping the exponent gives 5x⁰ = 5, not 5x.',
      },
      {
        id: 'c3',
        label: 'Step 3 · Sum Decomposition',
        tex: '\\frac{d}{dx}(x^4+5x) = \\frac{d}{dx}(x^4) + \\frac{d}{dx}(5x)',
        explanation: 'Linearity holds for any sum of differentiable functions.',
      },
    ],
    correctChoiceId: 'c2',
    hint: 'Check the exponent on 5x = 5x¹ before applying the power rule.',
  },
  {
    id: 'wb-p4',
    code: '04',
    kind: 'slope-point',
    title: 'Slope of a Cubic Turning Curve',
    promptTex: '\\text{Find } f\'(x) \\text{ for } f(x) = x^3 - 3x^2 + 2',
    instructions:
      'Enter f′(x), then drag x₀ on the graph to verify where the tangent flattens to slope 0.',
    referenceFormula: 'Horizontal tangent ⇔ f′(x) = 0',
    expectedExpr: '3*x^2 - 6*x',
    targetPointX: 2,
    expectedSlope: 0,
    graphFn: (x) => x * x * x - 3 * x * x + 2,
    graphDf: (x) => 3 * x * x - 6 * x,
    graphPlaceholder: '3x^2 - 6x',
    hint: 'Apply the power rule to x³ and −3x² separately: 3x² − 6x.',
  },
  {
    id: 'wb-p5',
    code: '05',
    kind: 'symbolic',
    title: 'Shifted Square Expansion',
    promptTex: '\\text{Find } f\'(x) \\text{ for } f(x) = (x + 2)^2',
    instructions:
      'Expand (x + 2)² in your scratchpad on the right (or apply the chain pattern) and enter f′(x).',
    referenceFormula: '(x + 2)² = x² + 4x + 4',
    expectedExpr: '2*x + 4',
    graphPlaceholder: '2x + 4',
    hint: 'Expanding (x + 2)² gives x² + 4x + 4, whose derivative is 2x + 4.',
  },
];

/* ============================================================================
   S05 — REFLECTION & REVIEW CASE
   ============================================================================ */

export const REVIEW_BOARD_CASE = {
  problemTex: 'f(x) = x^3 + 2x',
  learnerFinalTex: "f'(x) = 3x^2 + 2x",
  expectedFinalExpr: '3*x^2 + 2',
  expectedFinalTex: "f'(x) = 3x^2 + 2",
  steps: [
    {
      id: 'rev-1',
      step: 'Step 01 · Linearity',
      learnerTex: '\\frac{d}{dx}(x^3) + \\frac{d}{dx}(2x)',
      validTex: '\\frac{d}{dx}(x^3) + \\frac{d}{dx}(2x)',
      isErrorOrigin: false,
      note: 'Decomposing the sum term by term is completely valid.',
      linkedConceptId: 'concept-sum',
    },
    {
      id: 'rev-2',
      step: 'Step 02 · Power Rule (Error Origin)',
      learnerTex: '3x^2 + 2x',
      validTex: '3x^2 + 2 \\cdot 1\\,x^{1-1} = 3x^2 + 2',
      isErrorOrigin: true,
      note: 'You reduced x³ → 3x² accurately, but left 2x¹ unchanged instead of reducing the exponent to x⁰ = 1.',
      linkedConceptId: 'concept-linear',
    },
    {
      id: 'rev-3',
      step: 'Step 03 · Consequence at Origin',
      learnerTex: "f'_{\\text{student}}(0) = 0",
      validTex: "f'(0) = 2",
      isErrorOrigin: false,
      note: 'Because x survived in 2x, your slope at x = 0 predicts a flat tangent (0) instead of the true slope +2.',
      linkedConceptId: 'concept-geo',
    },
  ],
  concepts: [
    {
      id: 'concept-linear',
      title: 'Power Rule Boundary (n = 1)',
      tex: '\\frac{d}{dx}(ax^1) = a \\cdot 1 \\cdot x^0 = a',
      summary: 'A linear term ax grows at a constant rate a per unit x; differentiating removes x completely.',
    },
    {
      id: 'concept-geo',
      title: 'Geometric Sanity Check at x = 0',
      tex: 'y = x^3 + 2x \\approx 2x \\text{ near } x = 0',
      summary: 'Zooming in near the origin, x³ flattens out faster than 2x, leaving slope +2.',
    },
    {
      id: 'concept-sum',
      title: 'Sum & Linearity Rule',
      tex: '(u + v)\' = u\' + v\'',
      summary: 'Each additive term contributes independently to the total instantaneous slope.',
    },
  ],
};
