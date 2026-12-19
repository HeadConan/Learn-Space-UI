export type CalculusSceneId =
  | 'explore'
  | 'explain'
  | 'derive'
  | 'lab'
  | 'practice'
  | 'review';

export interface CalculusSceneMeta {
  id: CalculusSceneId;
  code: string;
  route: `/calculus/${CalculusSceneId}`;
  name: string;
  shortLabel: string;
  environmentType: string;
  cognitiveMode: string;
  description: string;
}

export const CALCULUS_CATALOG: CalculusSceneMeta[] = [
  {
    id: 'explore',
    code: 'P01',
    route: '/calculus/explore',
    name: 'Concept Exploration',
    shortLabel: 'Explore',
    environmentType: 'Interactive Canvas',
    cognitiveMode: 'Observe & Manipulate',
    description:
      'Drag points along a curve and shrink h toward zero to watch a secant line converge into a tangent.',
  },
  {
    id: 'explain',
    code: 'P02',
    route: '/calculus/explain',
    name: 'Mathematical Explanation',
    shortLabel: 'Explain',
    environmentType: 'Editorial Math Reader',
    cognitiveMode: 'Inspect & Comprehend',
    description:
      'Read annotated equations as interactive visual objects with clickable symbol breakdowns and expandable proofs.',
  },
  {
    id: 'derive',
    code: 'P03',
    route: '/calculus/derive',
    name: 'Derivation Workspace',
    shortLabel: 'Derive',
    environmentType: 'Structured Math IDE',
    cognitiveMode: 'Construct & Verify',
    description:
      'Build step-by-step polynomial derivations across distinct read-only, editable, interactive, agent, and shared regions.',
  },
  {
    id: 'lab',
    code: 'P04',
    route: '/calculus/lab',
    name: 'Interactive Laboratory',
    shortLabel: 'Lab',
    environmentType: 'Scientific Experiment Bench',
    cognitiveMode: 'Hypothesize & Vary',
    description:
      'Tune coefficients of ax² + bx + c and watch synchronized function and derivative plots respond in real time.',
  },
  {
    id: 'practice',
    code: 'P05',
    route: '/calculus/practice',
    name: 'Problem Solving',
    shortLabel: 'Practice',
    environmentType: 'Focused Assessment',
    cognitiveMode: 'Solve & Validate',
    description:
      'Tackle six authentic differentiation formats—from symbolic input and step assembly to proof error spotting.',
  },
  {
    id: 'review',
    code: 'P06',
    route: '/calculus/review',
    name: 'Mathematical Review',
    shortLabel: 'Review',
    environmentType: 'Diagnostic Dossier',
    cognitiveMode: 'Diagnose & Repair',
    description:
      'Compare flawed student transformations line by line against valid rules to isolate exact conceptual slips.',
  },
];

/* ============================================================================
   P01 — CONCEPT EXPLORATION DATA
   ============================================================================ */

export interface ExploreCurvePreset {
  id: string;
  label: string;
  tex: string;
  derivTex: string;
  fn: (x: number) => number;
  df: (x: number) => number;
  defaultX0: number;
  defaultH: number;
}

export const EXPLORE_CURVES: ExploreCurvePreset[] = [
  {
    id: 'quad',
    label: 'f(x) = x²',
    tex: 'f(x) = x^2',
    derivTex: "f'(x) = 2x",
    fn: (x) => x * x,
    df: (x) => 2 * x,
    defaultX0: 1.0,
    defaultH: 1.4,
  },
  {
    id: 'cubic',
    label: 'f(x) = 0.4x³ - x',
    tex: 'f(x) = 0.4x^3 - x',
    derivTex: "f'(x) = 1.2x^2 - 1",
    fn: (x) => 0.4 * x * x * x - x,
    df: (x) => 1.2 * x * x - 1,
    defaultX0: 0.8,
    defaultH: 1.3,
  },
  {
    id: 'shifted',
    label: 'f(x) = 0.5x² + 1',
    tex: 'f(x) = 0.5x^2 + 1',
    derivTex: "f'(x) = x",
    fn: (x) => 0.5 * x * x + 1,
    df: (x) => x,
    defaultX0: 1.2,
    defaultH: 1.5,
  },
];

export interface ExploreAnnotationItem {
  id: string;
  anchor: 'P' | 'Q' | 'secant' | 'tangent' | 'triangle' | 'limit';
  title: string;
  mathTeX: string;
  explanation: string;
}

export const INITIAL_EXPLORE_ANNOTATIONS: ExploreAnnotationItem[] = [
  {
    id: 'ann-secant',
    anchor: 'secant',
    title: 'Secant Slope (Average Rate)',
    mathTeX: '\\frac{f(x_0+h)-f(x_0)}{h}',
    explanation:
      'Measures the average tilt between anchor P and movable point Q over interval h. When h is large, the secant cuts across the curve.',
  },
  {
    id: 'ann-triangle',
    anchor: 'triangle',
    title: 'Rise & Run Micro-Triangle',
    mathTeX: '\\Delta y = f(x_0+h) - f(x_0)',
    explanation:
      'Both legs shrink together as Q slides toward P. Even though Δy and h both approach zero, their ratio converges to a finite slope.',
  },
  {
    id: 'ann-tangent',
    anchor: 'tangent',
    title: 'Tangent Limit (Instantaneous)',
    mathTeX: "\\lim_{h\\to 0}\\frac{f(x_0+h)-f(x_0)}{h} = f'(x_0)",
    explanation:
      'At the limit h → 0, the secant stops cutting two distinct points and kisses the curve with exact local direction.',
  },
];

/* ============================================================================
   P02 — MATHEMATICAL EXPLANATION DATA
   ============================================================================ */

export interface EquationHotspot {
  id: string;
  label: string;
  subTex: string;
  role: string;
  explanation: string;
  agentExample: string;
}

export interface ExplainSection {
  id: string;
  index: string;
  title: string;
  summary: string;
  paragraphs: string[];
  equationNumber: string;
  equationTex: string;
  hotspots: EquationHotspot[];
  workedTitle: string;
  workedSteps: { label: string; tex: string; note: string }[];
}

export const EXPLAIN_SECTIONS: ExplainSection[] = [
  {
    id: 'sec-quotient',
    index: '01',
    title: 'From Average Change to the Difference Quotient',
    summary:
      'Why dividing vertical displacement by horizontal step h captures slope across an interval.',
    paragraphs: [
      'A straight line has one constant slope everywhere, so any two points recover it. A smooth curve bends continuously: its steepness changes from one coordinate to the next.',
      'To measure steepness near a fixed point x, we step a small horizontal distance h away to x + h and form a secant line connecting (x, f(x)) to (x + h, f(x + h)). The ratio of vertical rise to horizontal run gives the difference quotient:',
    ],
    equationNumber: '(1.1)',
    equationTex: '\\frac{f(x+h) - f(x)}{h}',
    hotspots: [
      {
        id: 'hs-fxh',
        label: 'f(x+h) - f(x)',
        subTex: 'f(x+h) - f(x)',
        role: 'Vertical Change (Δy)',
        explanation:
          'Measures how much the output rises or falls across the tiny interval from x to x + h.',
        agentExample:
          'For f(x) = x², Δy = (x+h)² - x² = 2xh + h². Notice every term contains a factor of h.',
      },
      {
        id: 'hs-denom',
        label: 'Denominator h',
        subTex: 'h',
        role: 'Step Width (Δx)',
        explanation:
          'Represents the horizontal gap between the two points. We cannot simply plug in h = 0 initially because 0/0 is indeterminate.',
        agentExample:
          'Factoring h out of the numerator cancels the problematic denominator before taking the limit.',
      },
    ],
    workedTitle: 'Example: Difference Quotient of f(x) = x²',
    workedSteps: [
      {
        label: 'Substitute x + h',
        tex: '\\frac{(x+h)^2 - x^2}{h}',
        note: 'Evaluate the function at both endpoints of the interval.',
      },
      {
        label: 'Expand square',
        tex: '\\frac{x^2 + 2xh + h^2 - x^2}{h}',
        note: 'Original x² terms cancel cleanly.',
      },
      {
        label: 'Cancel h (h ≠ 0)',
        tex: '2x + h',
        note: 'Secant slope for any non-zero step size h.',
      },
    ],
  },
  {
    id: 'sec-limit',
    index: '02',
    title: 'The Limit Definition of the Derivative',
    summary:
      'Taking h → 0 transforms an interval average into an exact instantaneous rate.',
    paragraphs: [
      'Once algebraic cancellation removes h from the denominator, the expression behaves smoothly near zero. Letting h approach 0 from both positive and negative sides yields the derivative function f′(x):',
    ],
    equationNumber: '(1.2)',
    equationTex: "f'(x) = \\lim_{h \\to 0} \\frac{f(x+h) - f(x)}{h}",
    hotspots: [
      {
        id: 'hs-prime',
        label: "f'(x)",
        subTex: "f'(x)",
        role: 'Derivative Function',
        explanation:
          "Read 'f prime of x'. Rather than a single number, f'(x) is a new function outputting the exact tangent slope at every input x.",
        agentExample:
          'At x = 3 for f(x) = x², f′(3) = 2(3) = 6, meaning the curve rises 6 units per unit x.',
      },
      {
        id: 'hs-lim',
        label: 'lim h→0',
        subTex: '\\lim_{h \\to 0}',
        role: 'Limit Operator',
        explanation:
          'Asks what value the quotient approaches as h gets arbitrarily close to 0—without requiring h to equal 0 during division.',
        agentExample:
          'For 2x + h, as h → 0 the remaining h vanishes, leaving the clean tangent slope 2x.',
      },
      {
        id: 'hs-quot',
        label: 'Difference Quotient',
        subTex: '\\frac{f(x+h)-f(x)}{h}',
        role: 'Secant Slope Kernel',
        explanation:
          'Inside the limit sits the exact same secant formula from (1.1), tying geometry directly to algebra.',
        agentExample:
          'Switch to Concept Exploration (/calculus/explore) to drag h → 0 visually.',
      },
    ],
    workedTitle: 'Evaluating the Limit at x = 2 for f(x) = x² + 3x',
    workedSteps: [
      {
        label: 'Set up limit',
        tex: "f'(2) = \\lim_{h\\to 0} \\frac{((2+h)^2 + 3(2+h)) - (4 + 6)}{h}",
        note: 'Compare value near x = 2 against f(2) = 10.',
      },
      {
        label: 'Simplify numerator',
        tex: "f'(2) = \\lim_{h\\to 0} \\frac{7h + h^2}{h}",
        note: 'Constant 10 cancels out completely.',
      },
      {
        label: 'Evaluate limit',
        tex: "f'(2) = \\lim_{h\\to 0} (7 + h) = 7",
        note: 'Matches the Power Rule derivative 2(2) + 3 = 7.',
      },
    ],
  },
  {
    id: 'sec-linearity',
    index: '03',
    title: 'Why Constants Vanish & Terms Differentiate Separately',
    summary:
      'Connecting the limit definition to the Sum Rule, Constant Rule, and Power Rule.',
    paragraphs: [
      'A constant function f(x) = c sits flat at height c everywhere, so f(x+h) - f(x) = c - c = 0 for every h. Vertical change is strictly zero before dividing, giving a derivative of 0.',
      'Similarly, limits distribute cleanly across addition and constant multipliers, explaining why differentiating a polynomial term by term works without redoing the limit each time:',
    ],
    equationNumber: '(1.3)',
    equationTex: '\\frac{d}{dx}\\big[a\\,x^n + c\\big] = a\\cdot n\\,x^{n-1}',
    hotspots: [
      {
        id: 'hs-ddx',
        label: 'd/dx',
        subTex: '\\frac{d}{dx}',
        role: 'Differential Operator',
        explanation:
          'Leibniz notation indicating we are differentiating the bracketed expression with respect to variable x.',
        agentExample:
          'Useful when a function does not have a single letter name like f or g.',
      },
      {
        id: 'hs-power',
        label: 'n x^(n-1)',
        subTex: 'n\\,x^{n-1}',
        role: 'Power Rule Reduction',
        explanation:
          'The exponent steps down in front as a multiplier while the remaining power drops by exactly 1. When n = 1, x¹ becomes x⁰ = 1.',
        agentExample:
          'Notice 2x = 2x¹ differentiates to 2·1·x⁰ = 2, NOT 2x. Always decrement exponent 1 → 0!',
      },
    ],
    workedTitle: 'Term-by-Term Breakdown: f(x) = x³ + 2x - 7',
    workedSteps: [
      {
        label: 'Cubic term',
        tex: '\\frac{d}{dx}(x^3) = 3x^{3-1} = 3x^2',
        note: 'Bring down 3, reduce power 3 → 2.',
      },
      {
        label: 'Linear term',
        tex: '\\frac{d}{dx}(2x^1) = 2 \\cdot 1x^{1-1} = 2',
        note: 'Slope of line 2x is simply 2.',
      },
      {
        label: 'Constant term',
        tex: '\\frac{d}{dx}(-7) = 0',
        note: 'Vertical shift never tilts a curve.',
      },
    ],
  },
];

/* ============================================================================
   P03 — DERIVATION WORKSPACE DATA
   ============================================================================ */

export interface DeriveChallenge {
  id: string;
  title: string;
  functionExpr: string;
  functionTex: string;
  targetDerivExpr: string;
  targetDerivTex: string;
  goalLabel: string;
  readOnlyNotes: string[];
  initialSteps: {
    id: string;
    expr: string;
    rule: string;
  }[];
  suggestedTransforms: {
    label: string;
    expr: string;
    rule: string;
  }[];
  agentHints: string[];
  sharedDefaultExpr: string;
  fn: (x: number) => number;
  df: (x: number) => number;
}

export const DERIVE_CHALLENGES: DeriveChallenge[] = [
  {
    id: 'drv-poly-1',
    title: 'First-Principles Derivative of x² + 3x',
    functionExpr: 'x^2 + 3x',
    functionTex: 'f(x) = x^2 + 3x',
    targetDerivExpr: '2x + 3',
    targetDerivTex: "f'(x) = 2x + 3",
    goalLabel: "Construct a step-by-step derivation from the limit definition to f'(x) = 2x + 3.",
    readOnlyNotes: [
      "Definition: f'(x) = lim(h→0) [f(x+h) - f(x)] / h",
      'Domain: Defined for all real x ∈ ℝ',
    ],
    initialSteps: [
      {
        id: 'st-1',
        expr: '((x+h)^2 + 3(x+h) - (x^2 + 3x)) / h',
        rule: 'Substitute f(x+h) and f(x)',
      },
      {
        id: 'st-2',
        expr: '(x^2 + 2xh + h^2 + 3x + 3h - x^2 - 3x) / h',
        rule: 'Expand binomial and distribute 3',
      },
    ],
    suggestedTransforms: [
      {
        label: 'Cancel x² + 3x',
        expr: '(2xh + h^2 + 3h) / h',
        rule: 'Combine and cancel original f(x) terms',
      },
      {
        label: 'Factor & cancel h',
        expr: '2x + h + 3',
        rule: 'Divide each numerator term by h (h ≠ 0)',
      },
      {
        label: 'Evaluate h → 0',
        expr: '2x + 3',
        rule: 'Take limit as h → 0',
      },
    ],
    agentHints: [
      'After expanding (x+h)² = x² + 2xh + h², check that x² and 3x cancel completely with -(x² + 3x).',
      'Every surviving term in the numerator (2xh, h², 3h) has at least one factor of h—factor it out to cancel the denominator.',
      'Once the denominator is gone, substitute h = 0 into 2x + h + 3 to isolate f′(x) = 2x + 3.',
    ],
    sharedDefaultExpr: '(2xh + h^2 + 3h) / h',
    fn: (x) => x * x + 3 * x,
    df: (x) => 2 * x + 3,
  },
  {
    id: 'drv-poly-2',
    title: 'Power Rule Derivation of 2x² - 4x + 5',
    functionExpr: '2x^2 - 4x + 5',
    functionTex: 'f(x) = 2x^2 - 4x + 5',
    targetDerivExpr: '4x - 4',
    targetDerivTex: "f'(x) = 4x - 4",
    goalLabel: "Apply difference quotient or linearity rules to derive f'(x) = 4x - 4.",
    readOnlyNotes: [
      'Linearity: d/dx[af(x) + bg(x)] = a·f′(x) + b·g′(x)',
      'Constant Rule: d/dx[5] = 0',
    ],
    initialSteps: [
      {
        id: 'st-p2-1',
        expr: '(2(x+h)^2 - 4(x+h) + 5 - (2x^2 - 4x + 5)) / h',
        rule: 'Difference quotient setup',
      },
    ],
    suggestedTransforms: [
      {
        label: 'Expand & cancel constants',
        expr: '(4xh + 2h^2 - 4h) / h',
        rule: 'Expand 2(x+h)² and cancel 2x² - 4x + 5',
      },
      {
        label: 'Divide by h',
        expr: '4x + 2h - 4',
        rule: 'Cancel factor h from numerator',
      },
      {
        label: 'Apply h → 0',
        expr: '4x - 4',
        rule: 'Evaluate limit as h → 0',
      },
    ],
    agentHints: [
      'Watch the negative sign when distributing -(2x² - 4x + 5): +5 and -5 cancel immediately.',
      'Remember 2(x+h)² expands to 2x² + 4xh + 2h².',
      'After dividing by h, let h → 0 so 2h vanishes, leaving 4x - 4.',
    ],
    sharedDefaultExpr: '4x + 2h - 4',
    fn: (x) => 2 * x * x - 4 * x + 5,
    df: (x) => 4 * x - 4,
  },
];

/* ============================================================================
   P05 — PROBLEM SOLVING DATA (6 Distinct Exercise Types)
   ============================================================================ */

export type PracticeProblemKind =
  | 'single-choice'
  | 'multi-select'
  | 'expression-input'
  | 'short-answer'
  | 'step-derivation'
  | 'error-identification';

export interface PracticeProblem {
  id: string;
  number: number;
  kind: PracticeProblemKind;
  kindLabel: string;
  title: string;
  prompt: string;
  promptTex?: string;
  options?: { id: string; tex: string; label?: string }[];
  correctIds?: string[];
  expectedExpr?: string;
  expectedNumeric?: number;
  expectedSteps?: string[];
  derivationLines?: { id: string; stepNum: number; tex: string; note: string }[];
  errorLineId?: string;
  hint: string;
  explanation: string;
}

export const PRACTICE_PROBLEMS: PracticeProblem[] = [
  {
    id: 'pr-1',
    number: 1,
    kind: 'expression-input',
    kindLabel: 'Symbolic Expression',
    title: 'Differentiate a Quadratic Polynomial',
    prompt: 'Compute the derivative f′(x) of the following quadratic function:',
    promptTex: 'f(x) = 3x^2 - 2x + 5',
    expectedExpr: '6x - 2',
    hint: 'Apply the Power Rule to each term: 3x² → 6x, -2x → -2, and constant 5 → 0.',
    explanation:
      'Using linearity and the Power Rule: d/dx(3x²) = 6x, d/dx(-2x) = -2, and d/dx(5) = 0, giving f′(x) = 6x - 2.',
  },
  {
    id: 'pr-2',
    number: 2,
    kind: 'single-choice',
    kindLabel: 'Single Choice',
    title: 'Derivative of a Cubic Polynomial',
    prompt: 'Find the derivative f′(x) of:',
    promptTex: 'f(x) = x^3 + 4x',
    options: [
      { id: 'a', tex: '3x^2 + 4x' },
      { id: 'b', tex: '3x^2 + 4' },
      { id: 'c', tex: 'x^2 + 4' },
      { id: 'd', tex: '3x^3 + 4' },
    ],
    correctIds: ['b'],
    hint: 'Be careful with 4x = 4x¹: reducing the exponent from 1 to 0 turns x¹ into 1.',
    explanation:
      'd/dx(x³) = 3x² and d/dx(4x) = 4, so f′(x) = 3x² + 4. Leaving x on the linear term (3x² + 4x) is a classic oversight.',
  },
  {
    id: 'pr-3',
    number: 3,
    kind: 'multi-select',
    kindLabel: 'Multiple Selection',
    title: 'Equivalent Representations & Tangent Conditions',
    prompt: 'Select ALL statements that are mathematically true for f(x) = x² + 3x:',
    promptTex: 'f(x) = x^2 + 3x',
    options: [
      { id: 'm1', tex: "f'(x) = \\lim_{h\\to 0}(2x + h + 3)", label: 'Limit form after canceling h' },
      { id: 'm2', tex: "f'(0) = 3", label: 'Slope at the origin' },
      { id: 'm3', tex: "f'(-1.5) = 0", label: 'Vertex horizontal tangent' },
      { id: 'm4', tex: "f'(1) = 4", label: 'Test value at x = 1' },
    ],
    correctIds: ['m1', 'm2', 'm3'],
    hint: 'Compute f′(x) = 2x + 3 first, then test x = 0, x = -1.5, and x = 1.',
    explanation:
      'Since f′(x) = 2x + 3, we have f′(0) = 3 and f′(-1.5) = 0 (minimum vertex). However, f′(1) = 2(1) + 3 = 5 ≠ 4.',
  },
  {
    id: 'pr-4',
    number: 4,
    kind: 'short-answer',
    kindLabel: 'Numerical Calculation',
    title: 'Instantaneous Tangent Slope',
    prompt: 'Calculate the exact slope of the tangent line to g(x) = x³ - 2x + 1 at x = 2.',
    promptTex: 'g(x) = x^3 - 2x + 1, \\quad \\text{find } g\'(2)',
    expectedNumeric: 10,
    hint: 'Find g′(x) = 3x² - 2 first, then substitute x = 2.',
    explanation:
      'Differentiating gives g′(x) = 3x² - 2. Evaluating at x = 2 yields g′(2) = 3(4) - 2 = 10.',
  },
  {
    id: 'pr-5',
    number: 5,
    kind: 'step-derivation',
    kindLabel: 'Step Construction',
    title: 'Why the Derivative of a Constant Is Zero',
    prompt: 'Construct the 2 intermediate steps proving that d/dx[c] = 0 directly from the limit definition for f(x) = 7:',
    promptTex: 'f(x) = 7 \\implies f\'(x) = \\lim_{h\\to 0} \\frac{f(x+h)-f(x)}{h}',
    expectedSteps: ['(7-7)/h', '0'],
    hint: 'Step 1: Plug f(x+h) = 7 and f(x) = 7 into (f(x+h)-f(x))/h. Step 2: Simplify 0/h before taking h → 0.',
    explanation:
      'Because f(x+h) = 7 and f(x) = 7, the numerator is identically 0 for every h ≠ 0. Thus 0/h = 0 everywhere, and lim(h→0) 0 = 0.',
  },
  {
    id: 'pr-6',
    number: 6,
    kind: 'error-identification',
    kindLabel: 'Error Identification',
    title: 'Pinpoint the Flawed Transformation Step',
    prompt: 'Click the exact line where this student differentiation of f(x) = 2x³ + 5x - 1 first goes wrong:',
    promptTex: 'f(x) = 2x^3 + 5x - 1',
    derivationLines: [
      {
        id: 'err-1',
        stepNum: 1,
        tex: "f'(x) = \\frac{d}{dx}(2x^3) + \\frac{d}{dx}(5x) - \\frac{d}{dx}(1)",
        note: 'Split derivative by Sum/Difference Rule',
      },
      {
        id: 'err-2',
        stepNum: 2,
        tex: "f'(x) = 2\\cdot 3x^2 + 5x - 0",
        note: 'Apply Power Rule & Constant Rule',
      },
      {
        id: 'err-3',
        stepNum: 3,
        tex: "f'(x) = 6x^2 + 5x",
        note: 'Combine coefficients',
      },
    ],
    errorLineId: 'err-2',
    hint: 'Inspect the linear term 5x in Step 2: what happens to x¹ under the Power Rule?',
    explanation:
      'Line 2 correctly computed d/dx(2x³) = 6x² and d/dx(1) = 0, but left 5x unchanged instead of reducing 5x¹ to 5·1x⁰ = 5.',
  },
];

/* ============================================================================
   P06 — MATHEMATICAL REVIEW DATA (Error Diagnosis)
   ============================================================================ */

export interface ReviewStepPair {
  stepIndex: number;
  label: string;
  learnerTex: string;
  correctTex: string;
  isErrorOrigin: boolean;
  ruleApplied: string;
  diagnosticNote: string;
}

export interface ReviewCase {
  id: string;
  title: string;
  problemTex: string;
  learnerAnswerTex: string;
  correctAnswerTex: string;
  misconceptionTag: string;
  headlineDiagnosis: string;
  steps: ReviewStepPair[];
  conceptLinks: { name: string; summary: string; route: CalculusSceneId }[];
  followUpDrills: { title: string; detail: string; route: CalculusSceneId; cta: string }[];
}

export const REVIEW_CASES: ReviewCase[] = [
  {
    id: 'rev-linear-term',
    title: 'Linear Term Exponent Slip in Polynomial Differentiation',
    problemTex: 'f(x) = x^3 + 2x',
    learnerAnswerTex: "f'(x) = 3x^2 + 2x",
    correctAnswerTex: "f'(x) = 3x^2 + 2",
    misconceptionTag: 'Power Rule Boundary (n = 1)',
    headlineDiagnosis:
      'You differentiated the cubic term x³ → 3x² cleanly, but carried 2x forward unchanged instead of reducing x¹ to x⁰ = 1.',
    steps: [
      {
        stepIndex: 1,
        label: 'Apply Linearity',
        learnerTex: "\\frac{d}{dx}(x^3) + \\frac{d}{dx}(2x)",
        correctTex: "\\frac{d}{dx}(x^3) + \\frac{d}{dx}(2x)",
        isErrorOrigin: false,
        ruleApplied: 'Sum Rule',
        diagnosticNote: 'Valid decomposition into separate terms.',
      },
      {
        stepIndex: 2,
        label: 'Power Rule on x³',
        learnerTex: '3x^{3-1} + 2x = 3x^2 + 2x',
        correctTex: '3x^{3-1} + 2\\cdot 1\\,x^{1-1} = 3x^2 + 2x^0',
        isErrorOrigin: true,
        ruleApplied: 'Power Rule: d/dx(xⁿ) = n·xⁿ⁻¹',
        diagnosticNote:
          'Here x = x¹ has exponent n = 1. Dropping n by 1 produces x⁰ = 1, so 2x transforms into 2(1) = 2. Geometrically, y = 2x is a straight line with constant slope 2.',
      },
      {
        stepIndex: 3,
        label: 'Final Simplified Derivative',
        learnerTex: "f'(x) = 3x^2 + 2x",
        correctTex: "f'(x) = 3x^2 + 2",
        isErrorOrigin: false,
        ruleApplied: 'Zero-Power Identity (x⁰ = 1)',
        diagnosticNote:
          'Because Step 2 kept x, the final expression incorrectly evaluates f′(0) = 0 instead of the true slope 2 at the origin.',
      },
    ],
    conceptLinks: [
      {
        name: 'Power Rule at n = 1',
        summary: 'Why linear terms ax collapse to their constant slope a.',
        route: 'explain',
      },
      {
        name: 'Slope of y = 2x at Origin',
        summary: 'Visualize why x³ + 2x has tangent slope 2 (not 0) at x = 0.',
        route: 'lab',
      },
    ],
    followUpDrills: [
      {
        title: 'Inspect f(x) = x³ + 2x Slope at x = 0 in the Lab',
        detail: 'Tune b = 2 in the Lab to see how the linear term shifts the derivative curve vertically by +2.',
        route: 'lab',
        cta: 'Open Lab',
      },
      {
        title: 'Re-derive 2x² - 4x + 5 Step by Step',
        detail: 'Practice handling linear and constant terms directly inside the Derivation IDE.',
        route: 'derive',
        cta: 'Open Derive IDE',
      },
      {
        title: 'Verify Term-by-Term Exercises',
        detail: 'Complete Problem 1 & 2 in Practice to lock in linear-term accuracy.',
        route: 'practice',
        cta: 'Go to Practice',
      },
    ],
  },
  {
    id: 'rev-binomial-cancel',
    title: 'Incomplete Binomial Expansion in Difference Quotient',
    problemTex: 'f(x) = x^2 + 3x',
    learnerAnswerTex: "f'(x) = x + 3",
    correctAnswerTex: "f'(x) = 2x + 3",
    misconceptionTag: 'Algebraic Expansion of (x + h)²',
    headlineDiagnosis:
      'Expanded (x+h)² as x² + h² instead of x² + 2xh + h², dropping the middle cross-term 2xh that generates 2x.',
    steps: [
      {
        stepIndex: 1,
        label: 'Substitute Difference Quotient',
        learnerTex: '\\frac{(x+h)^2 + 3(x+h) - (x^2 + 3x)}{h}',
        correctTex: '\\frac{(x+h)^2 + 3(x+h) - (x^2 + 3x)}{h}',
        isErrorOrigin: false,
        ruleApplied: 'Limit Definition',
        diagnosticNote: 'Correct initial setup.',
      },
      {
        stepIndex: 2,
        label: 'Expand (x+h)²',
        learnerTex: '\\frac{x^2 + h^2 + 3x + 3h - x^2 - 3x}{h}',
        correctTex: '\\frac{x^2 + 2xh + h^2 + 3x + 3h - x^2 - 3x}{h}',
        isErrorOrigin: true,
        ruleApplied: 'Binomial Square: (a+b)² = a² + 2ab + b²',
        diagnosticNote:
          'Missing the 2xh cross-term causes the numerator to lose 2xh, collapsing the derivative of x² to 0 instead of 2x.',
      },
      {
        stepIndex: 3,
        label: 'Cancel h and Evaluate Limit',
        learnerTex: '\\lim_{h\\to 0}(h + 3) = 3',
        correctTex: '\\lim_{h\\to 0}(2x + h + 3) = 2x + 3',
        isErrorOrigin: false,
        ruleApplied: 'Factor h & Take h → 0',
        diagnosticNote: 'Notice how every surviving term in a correct expansion carries the true slope 2x.',
      },
    ],
    conceptLinks: [
      {
        name: 'Difference Quotient Worked Example',
        summary: 'Inspect why the 2xh cross-term survives h → 0 while h² vanishes.',
        route: 'explain',
      },
      {
        name: 'Secant-to-Tangent Geometry',
        summary: 'Observe why f(x)=x² must have slope 2x rather than constant slope.',
        route: 'explore',
      },
    ],
    followUpDrills: [
      {
        title: 'Complete First-Principles Derivation of x² + 3x',
        detail: 'Step through the full expansion and cancellation inside the Derivation IDE.',
        route: 'derive',
        cta: 'Open Derive IDE',
      },
      {
        title: 'Observe Secant Convergence on x²',
        detail: 'Drag h toward 0 at x₀ = 1 and watch the slope lock onto 2.00.',
        route: 'explore',
        cta: 'Open Explore',
      },
    ],
  },
];
