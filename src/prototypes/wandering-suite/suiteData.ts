export type PrototypeGroupId = 'knowledge' | 'practice' | 'evaluation';

export type WanderingSceneId =
  | 'vocabulary'
  | 'reading'
  | 'writing'
  | 'speaking'
  | 'mock-exam'
  | 'report'
  | 'concept-map';

export interface PrototypeEntryMeta {
  id: WanderingSceneId;
  code: string;
  route: `/toefl/${WanderingSceneId}`;
  name: string;
  sceneType: string;
  group: PrototypeGroupId;
  shortDescription: string;
  surfacePrimitive: string;
  accentHex: string;
}

export const PROTOTYPE_GROUPS: { id: PrototypeGroupId; label: string; subtitle: string }[] = [
  {
    id: 'knowledge',
    label: 'Knowledge',
    subtitle: 'Spatial memory & agent-structured conceptual synthesis',
  },
  {
    id: 'practice',
    label: 'Practice',
    subtitle: 'Active reading, academic writing, and timed speaking studios',
  },
  {
    id: 'evaluation',
    label: 'Evaluation',
    subtitle: 'Proctored mock exam discipline and diagnostic score reporting',
  },
];

export const PROTOTYPE_CATALOG: PrototypeEntryMeta[] = [
  {
    id: 'vocabulary',
    code: 'P01',
    route: '/toefl/vocabulary',
    name: 'Vocabulary Canvas',
    sceneType: 'Spatial Word Table',
    group: 'knowledge',
    shortDescription:
      'A freeform vocabulary table where cards can be grouped, revealed, staged for review, and reorganized by the agent by meaning or mastery.',
    surfacePrimitive: 'Draggable Spatial Cards + Staging Tray',
    accentHex: '#D97757',
  },
  {
    id: 'concept-map',
    code: 'P06',
    route: '/toefl/concept-map',
    name: 'Concept Map Canvas',
    sceneType: 'Agent-Steered Graph',
    group: 'knowledge',
    shortDescription:
      'An interactive argument and concept map with live topic direction, editable nodes, semantic links, and agent synthesis blocks.',
    surfacePrimitive: 'Connected Node Graph + Region Frames',
    accentHex: '#60A5FA',
  },
  {
    id: 'reading',
    code: 'P02',
    route: '/toefl/reading',
    name: 'TOEFL Reading Workspace',
    sceneType: 'Editorial Source & Question Lab',
    group: 'practice',
    shortDescription:
      'An Agent-generated academic reading workspace supporting ink highlights, margin notes, [■] sentence insertion, and strike-through elimination.',
    surfacePrimitive: 'Dual-Pane Document + Adaptive Engine',
    accentHex: '#34D399',
  },
  {
    id: 'writing',
    code: 'P07',
    route: '/toefl/writing',
    name: 'TOEFL Writing Studio',
    sceneType: 'Monochrome Liquid Glass Composer',
    group: 'practice',
    shortDescription:
      'Integrated Writing (reading + simulated lecture audio) and Academic Discussion studio rendered in monochrome Liquid Glass with Inter / Anthropic Serif toggle.',
    surfacePrimitive: 'Audio/Thread Deck + CBT Essay Editor',
    accentHex: '#18181B',
  },
  {
    id: 'speaking',
    code: 'P03',
    route: '/toefl/speaking',
    name: 'TOEFL Speaking Studio',
    sceneType: 'Timed Oral Production Booth',
    group: 'practice',
    shortDescription:
      'A focused speaking studio managing preparation countdowns, simulated recording waveforms, live transcript capture, playback, and take history.',
    surfacePrimitive: 'Acoustic Stage + Dual-Phase Timer',
    accentHex: '#F59E0B',
  },
  {
    id: 'mock-exam',
    code: 'P04',
    route: '/toefl/mock-exam',
    name: 'Mock Exam (CBT)',
    sceneType: 'Proctored Monochrome Exam Runner',
    group: 'evaluation',
    shortDescription:
      'A distraction-free black-and-white Liquid Glass computer-based exam environment uniting Reading CBT and TOEFL Writing with customizable typography.',
    surfacePrimitive: 'Strict Split CBT Runner',
    accentHex: '#94A3B8',
  },
  {
    id: 'report',
    code: 'P05',
    route: '/toefl/report',
    name: 'Diagnostic Score Report',
    sceneType: 'Actionable Skill Brief',
    group: 'evaluation',
    shortDescription:
      'Turns test outcomes into concrete skill diagnostics, answer explanations, and direct launches back into targeted study workspaces.',
    surfacePrimitive: 'Analytical Brief + Drill Router',
    accentHex: '#E879F9',
  },
];

/* ============================================================================
   P01 — VOCABULARY RECALL CANVAS DATA
   ============================================================================ */

export type RecallMasteryStatus = 'unrated' | 'known' | 'uncertain' | 'practice';
export type RecallGroupId = 'ecology' | 'evidence' | 'nuance';

export interface RecallWordCard {
  id: string;
  word: string;
  phonetic: string;
  partOfSpeech: string;
  definition: string;
  example: string;
  collocations: string[];
  agentNote: string;
  relatedWords: string[];
  group: RecallGroupId;
  status: RecallMasteryStatus;
  x: number;
  y: number;
}

export const RECALL_GROUPS: {
  id: RecallGroupId;
  title: string;
  subtitle: string;
  x: number;
  y: number;
  w: number;
  h: number;
  tint: string;
}[] = [
  {
    id: 'ecology',
    title: 'Ecological & Urban Systems',
    subtitle: 'Frequent in Earth Science & Urban Planning passages',
    x: 40,
    y: 44,
    w: 390,
    h: 530,
    tint: 'rgba(52, 211, 153, 0.08)',
  },
  {
    id: 'evidence',
    title: 'Empirical Reasoning',
    subtitle: 'Verbs describing data support, anomalies & shifts',
    x: 460,
    y: 44,
    w: 390,
    h: 530,
    tint: 'rgba(96, 165, 250, 0.08)',
  },
  {
    id: 'nuance',
    title: 'Argumentative Nuance',
    subtitle: 'Precision modifiers for Speaking Task 1 & Reading inference',
    x: 880,
    y: 44,
    w: 390,
    h: 530,
    tint: 'rgba(217, 119, 87, 0.09)',
  },
];

export const INITIAL_RECALL_WORDS: RecallWordCard[] = [
  {
    id: 'w-mitigate',
    word: 'mitigate',
    phonetic: '/ˈmɪt.ɪ.ɡeɪt/',
    partOfSpeech: 'verb',
    definition: 'To make something less severe, harmful, or painful in intensity.',
    example: 'Permeable pavements significantly mitigate nocturnal urban heat retention.',
    collocations: ['mitigate thermal stress', 'mitigation strategy'],
    agentNote: 'Often paired with environmental risk in TOEFL Reading Q3–Q5.',
    relatedWords: ['alleviate', 'attenuate', 'ameliorate'],
    group: 'ecology',
    status: 'known',
    x: 62,
    y: 118,
  },
  {
    id: 'w-proliferate',
    word: 'proliferate',
    phonetic: '/prəˈlɪf.ər.eɪt/',
    partOfSpeech: 'verb',
    definition: 'To increase rapidly in numbers or multiply across an environment.',
    example: 'Impervious asphalt surfaces proliferated rapidly after postwar suburbanization.',
    collocations: ['proliferate unchecked', 'rapid proliferation'],
    agentNote: 'Distinguish from “propagate” (spread) vs. rapid multiplication.',
    relatedWords: ['multiply', 'burgeon', 'escalate'],
    group: 'ecology',
    status: 'uncertain',
    x: 62,
    y: 266,
  },
  {
    id: 'w-resilient',
    word: 'resilient',
    phonetic: '/rɪˈzɪl.jənt/',
    partOfSpeech: 'adj.',
    definition: 'Able to withstand or recover quickly from difficult conditions or shocks.',
    example: 'Coastal wetlands provide resilient buffers against storm surges.',
    collocations: ['climate-resilient canopy', 'ecological resilience'],
    agentNote: 'Strong Speaking Task 1 anchor when defending adaptive policies.',
    relatedWords: ['adaptable', 'durable', 'buoyant'],
    group: 'ecology',
    status: 'known',
    x: 62,
    y: 414,
  },
  {
    id: 'w-ubiquitous',
    word: 'ubiquitous',
    phonetic: '/juːˈbɪk.wɪ.təs/',
    partOfSpeech: 'adj.',
    definition: 'Present, appearing, or found everywhere simultaneously.',
    example: 'Dark roofing remains ubiquitous across mid-century industrial districts.',
    collocations: ['ubiquitous presence', 'become ubiquitous'],
    agentNote: 'Watch pronunciation stress on the second syllable: yoo-BIK-wi-tus.',
    relatedWords: ['pervasive', 'omnipresent', 'prevalent'],
    group: 'ecology',
    status: 'practice',
    x: 248,
    y: 192,
  },
  {
    id: 'w-corroborate',
    word: 'corroborate',
    phonetic: '/kəˈrɒb.ə.reɪt/',
    partOfSpeech: 'verb',
    definition: 'To confirm or give independent support to a statement, theory, or finding.',
    example: 'Satellite radiometry corroborated ground-level thermistor readings.',
    collocations: ['corroborate a hypothesis', 'corroborating evidence'],
    agentNote: 'High-frequency verb in TOEFL Rhetorical Purpose questions.',
    relatedWords: ['substantiate', 'validate', 'bolster'],
    group: 'evidence',
    status: 'uncertain',
    x: 482,
    y: 118,
  },
  {
    id: 'w-anomalous',
    word: 'anomalous',
    phonetic: '/əˈnɒm.ə.ləs/',
    partOfSpeech: 'adj.',
    definition: 'Deviating from what is standard, normal, or expected in a dataset.',
    example: 'Researchers isolated three anomalous temperature spikes during the dry spell.',
    collocations: ['anomalous reading', 'statistical anomaly'],
    agentNote: 'Signals a counter-pattern—expect a “however” or “nevertheless” nearby.',
    relatedWords: ['aberrant', 'atypical', 'divergent'],
    group: 'evidence',
    status: 'practice',
    x: 482,
    y: 266,
  },
  {
    id: 'w-disparity',
    word: 'disparity',
    phonetic: '/dɪˈspær.ə.ti/',
    partOfSpeech: 'noun',
    definition: 'A great or noticeable difference, especially one perceived as unfair or systematic.',
    example: 'A 4.2°C daytime disparity separated shaded parks from arterial roads.',
    collocations: ['stark disparity', 'thermal disparity'],
    agentNote: 'Stronger and more analytical than “difference” in oral summaries.',
    relatedWords: ['divergence', 'inequity', 'asymmetry'],
    group: 'evidence',
    status: 'known',
    x: 482,
    y: 414,
  },
  {
    id: 'w-coalesce',
    word: 'coalesce',
    phonetic: '/ˌkəʊ.əˈles/',
    partOfSpeech: 'verb',
    definition: 'To come together to form one unified mass, consensus, or system.',
    example: 'Scattered microclimate studies coalesced into a single municipal cooling framework.',
    collocations: ['coalesce into', 'coalesce around'],
    agentNote: 'Useful for synthesis sentences in Performance & Exploration threads.',
    relatedWords: ['converge', 'amalgamate', 'consolidate'],
    group: 'evidence',
    status: 'practice',
    x: 668,
    y: 192,
  },
  {
    id: 'w-ephemeral',
    word: 'ephemeral',
    phonetic: '/ɪˈfem.ər.əl/',
    partOfSpeech: 'adj.',
    definition: 'Lasting for only a very short duration; transitory.',
    example: 'Evaporative misting offered only ephemeral relief once humidity peaked.',
    collocations: ['ephemeral benefit', 'ephemeral phenomenon'],
    agentNote: 'Great contrast anchor against “persistent” or “enduring”.',
    relatedWords: ['fleeting', 'transient', 'momentary'],
    group: 'nuance',
    status: 'uncertain',
    x: 902,
    y: 118,
  },
  {
    id: 'w-ambiguous',
    word: 'ambiguous',
    phonetic: '/æmˈbɪɡ.ju.əs/',
    partOfSpeech: 'adj.',
    definition: 'Open to more than one interpretation; lacking a single clear determination.',
    example: 'Early wind-corridor simulations yielded ambiguous cooling estimates.',
    collocations: ['remain ambiguous', 'ambiguous causality'],
    agentNote: 'Frequently tested as an attitude clue in author-stance questions.',
    relatedWords: ['equivocal', 'inconclusive', 'ambivalent'],
    group: 'nuance',
    status: 'known',
    x: 902,
    y: 266,
  },
  {
    id: 'w-pragmatic',
    word: 'pragmatic',
    phonetic: '/præɡˈmæt.ɪk/',
    partOfSpeech: 'adj.',
    definition: 'Dealing with matters sensibly and realistically rather than theoretically.',
    example: 'Phased tree-pit retrofits proved a pragmatic compromise for tight budgets.',
    collocations: ['pragmatic trade-off', 'pragmatic approach'],
    agentNote: 'Ideal Speaking Task 1 framing word when weighing cost vs. benefit.',
    relatedWords: ['expedient', 'utilitarian', 'realistic'],
    group: 'nuance',
    status: 'known',
    x: 902,
    y: 414,
  },
  {
    id: 'w-catalyst',
    word: 'catalyst',
    phonetic: '/ˈkæt.əl.ɪst/',
    partOfSpeech: 'noun',
    definition: 'A person or event that precipitates rapid transformation or reaction.',
    example: 'The 2022 heatwave acted as a catalyst for revising building albedo codes.',
    collocations: ['act as a catalyst', 'catalyze reform'],
    agentNote: 'Bridges cause-and-effect chains across Science & Policy topics.',
    relatedWords: ['impetus', 'spark', 'precipitant'],
    group: 'nuance',
    status: 'uncertain',
    x: 1088,
    y: 192,
  },
];

/* ============================================================================
   P02 — REUSABLE READING ASSESSMENT DATA (Exam-Agnostic Engine)
   ============================================================================ */

export type AssessmentQuestionKind =
  | 'single-choice'
  | 'evidence-highlight'
  | 'multi-select'
  | 'matching'
  | 'short-answer'
  | 'long-response';

export interface PassageSentence {
  id: string;
  text: string;
}

export interface PassageParagraph {
  id: string;
  number: string;
  heading?: string;
  sentences: PassageSentence[];
}

export interface AssessmentQuestion {
  id: string;
  number: number;
  kind: AssessmentQuestionKind;
  skillTag: string;
  prompt: string;
  helperInstruction: string;
  options?: { id: string; label: string; detail?: string }[];
  correctOptionIds?: string[];
  targetSentenceId?: string;
  matchingPairs?: {
    leftId: string;
    leftLabel: string;
    rightOptions: string[];
    correctRight: string;
  }[];
  rubricKeywords?: string[];
  modelAnswer?: string;
  explanation: string;
  evidenceParagraph: string;
  evidenceSentenceId: string;
}

export const ASSESSMENT_SOURCE_META = {
  frameworkLabel: 'Adaptive Reading & Reasoning Engine',
  discipline: 'Urban Climatology · Environmental Physics',
  title: 'Urban Heat Islands and the Architecture of Nocturnal Cooling',
  readingMinutes: 6,
  wordCount: 412,
};

export const ASSESSMENT_PASSAGE: PassageParagraph[] = [
  {
    id: 'p1',
    number: '01',
    heading: 'The Asymmetry of Daytime vs. Nighttime Heat',
    sentences: [
      {
        id: 'p1-s1',
        text: 'Conventional discussions of urban heat islands emphasize afternoon glare above sun-baked plazas, yet meteorological logs show that the sharpest temperature disparity between cities and surrounding rural pastures actually occurs hours after sunset.',
      },
      {
        id: 'p1-s2',
        text: 'Dense masonry, dark asphalt, and tightly packed street canyons absorb shortwave solar radiation throughout the afternoon and release it slowly as longwave infrared energy after dusk.',
      },
      {
        id: 'p1-s3',
        text: 'While open meadows cool swiftly once solar input ceases, narrow urban corridors trap outgoing radiation between building facades, sustaining elevated air temperatures well past midnight.',
      },
    ],
  },
  {
    id: 'p2',
    number: '02',
    heading: 'Why Albedo Alone Can Mislead Planners',
    sentences: [
      {
        id: 'p2-s1',
        text: 'To counteract thermal buildup, municipal engineers initially favored high-albedo “cool pavements” coated with pale reflective binders.',
      },
      {
        id: 'p2-s2',
        text: 'However, field radiometry in Phoenix and Madrid revealed an unintended geometric paradox: street-level coatings reflected sunlight upward onto adjacent glass facades and pedestrians, raising daytime thermal stress even as surface pavement cooled.',
      },
      {
        id: 'p2-s3',
        text: 'Reflective roofs on unshaded upper stories performed far better because outgoing energy escaped directly toward the open sky rather than rebounding inside a canyon.',
      },
    ],
  },
  {
    id: 'p3',
    number: '03',
    heading: 'Evaporative Buffers and Permeable Subgrades',
    sentences: [
      {
        id: 'p3-s1',
        text: 'Subsequent trials shifted emphasis from pure reflection toward latent heat dissipation via permeable substrates and continuous tree canopies.',
      },
      {
        id: 'p3-s2',
        text: 'Porous pavers store brief rain pulses beneath the surface; as retained moisture evaporates during warm afternoons, it absorbs thermal energy that would otherwise warm the surrounding air.',
      },
      {
        id: 'p3-s3',
        text: 'Yet evaporative systems exhibit ephemeral effectiveness during prolonged droughts unless paired with shade trees capable of intercepting radiation before it ever reaches stone or soil.',
      },
    ],
  },
  {
    id: 'p4',
    number: '04',
    heading: 'Ventilation Corridors as Coupled Infrastructure',
    sentences: [
      {
        id: 'p4-s1',
        text: 'Consequently, recent climate-resilient zoning treats surface materials, vegetation, and wind geometry as a single coupled system rather than isolated fixes.',
      },
      {
        id: 'p4-s2',
        text: 'By stepping down building heights along prevailing valley-breeze axes, cities create low-friction ventilation corridors that flush trapped nocturnal heat outward while anchored canopy parks cool incoming air.',
      },
    ],
  },
];

export const ASSESSMENT_QUESTIONS: AssessmentQuestion[] = [
  {
    id: 'aq-1',
    number: 1,
    kind: 'single-choice',
    skillTag: 'Causal Inference',
    prompt:
      'Why does the urban-rural temperature gap peak hours after sunset rather than at midday?',
    helperInstruction: 'Select the single best explanation supported by Paragraph 01.',
    options: [
      {
        id: 'a',
        label: 'Rural pastures continue absorbing solar radiation longer than city centers.',
      },
      {
        id: 'b',
        label: 'Dense urban materials store daytime heat and release trapped longwave energy slowly inside street canyons.',
      },
      {
        id: 'c',
        label: 'Afternoon winds intensify after midnight and blow warm suburban air downtown.',
      },
      {
        id: 'd',
        label: 'High-albedo coatings reflect nocturnal moonlight back into building interiors.',
      },
    ],
    correctOptionIds: ['b'],
    explanation:
      'Paragraph 01 explains that masonry and asphalt release stored daytime heat slowly after dusk while narrow street canyons trap outgoing longwave radiation.',
    evidenceParagraph: '01',
    evidenceSentenceId: 'p1-s3',
  },
  {
    id: 'aq-2',
    number: 2,
    kind: 'evidence-highlight',
    skillTag: 'Evidence Grounding',
    prompt:
      'Click the exact sentence in the passage that proves reflective street coatings can backfire on pedestrians.',
    helperInstruction:
      'Turn on Evidence Selection or click any sentence directly inside the reading pane to bind it as your answer.',
    targetSentenceId: 'p2-s2',
    explanation:
      'Sentence 2 of Paragraph 02 documents the Phoenix and Madrid radiometry finding: pale street coatings bounced solar radiation onto nearby facades and pedestrians.',
    evidenceParagraph: '02',
    evidenceSentenceId: 'p2-s2',
  },
  {
    id: 'aq-3',
    number: 3,
    kind: 'multi-select',
    skillTag: 'Mechanism Synthesis',
    prompt:
      'Which TWO conditions are necessary for porous pavements to deliver reliable urban cooling?',
    helperInstruction: 'Select exactly 2 valid conditions from Paragraph 03.',
    options: [
      {
        id: 'm1',
        label: 'Sufficient retained subsurface moisture to support evaporation.',
      },
      {
        id: 'm2',
        label: 'Mirror-grade glass facades lining narrow street canyons.',
      },
      {
        id: 'm3',
        label: 'Pairing with tree canopies that intercept incoming solar radiation.',
      },
      {
        id: 'm4',
        label: 'Complete elimination of prevailing valley-breeze corridors.',
      },
    ],
    correctOptionIds: ['m1', 'm3'],
    explanation:
      'Paragraph 03 specifies that porous pavers rely on stored moisture evaporation and lose potency during droughts unless paired with shade canopies.',
    evidenceParagraph: '03',
    evidenceSentenceId: 'p3-s3',
  },
  {
    id: 'aq-4',
    number: 4,
    kind: 'matching',
    skillTag: 'Structural Mapping',
    prompt:
      'Match each urban intervention to its primary physical behavior or constraint described in the text.',
    helperInstruction: 'Assign the matching mechanism to each row.',
    matchingPairs: [
      {
        leftId: 'pair-roof',
        leftLabel: 'High-albedo upper roofs',
        rightOptions: [
          'Redirects energy directly to open sky',
          'Rebounds glare onto street pedestrians',
          'Flushes trapped nocturnal canyon heat',
          'Requires retained water to dissipate latent heat',
        ],
        correctRight: 'Redirects energy directly to open sky',
      },
      {
        leftId: 'pair-paver',
        leftLabel: 'Permeable porous pavers',
        rightOptions: [
          'Redirects energy directly to open sky',
          'Rebounds glare onto street pedestrians',
          'Flushes trapped nocturnal canyon heat',
          'Requires retained water to dissipate latent heat',
        ],
        correctRight: 'Requires retained water to dissipate latent heat',
      },
      {
        leftId: 'pair-corridor',
        leftLabel: 'Stepped wind corridors',
        rightOptions: [
          'Redirects energy directly to open sky',
          'Rebounds glare onto street pedestrians',
          'Flushes trapped nocturnal canyon heat',
          'Requires retained water to dissipate latent heat',
        ],
        correctRight: 'Flushes trapped nocturnal canyon heat',
      },
    ],
    explanation:
      'Upper roofs vent straight skyward (P02), porous pavers use latent evaporation (P03), and stepped heights preserve valley breezes to flush nocturnal heat (P04).',
    evidenceParagraph: '04',
    evidenceSentenceId: 'p4-s2',
  },
  {
    id: 'aq-5',
    number: 5,
    kind: 'short-answer',
    skillTag: 'Concise Reasoning',
    prompt:
      'In 1–2 sentences, explain why reflective roofs succeed where reflective street pavements struggle.',
    helperInstruction:
      'Write a concise causal explanation citing geometry or skyward escape.',
    rubricKeywords: ['sky', 'canyon', 'facade', 'pedestrian', 'escape', 'rebound'],
    modelAnswer:
      'Unshaded upper roofs reflect solar radiation directly upward into the open sky, whereas street-level reflective pavements sit inside narrow canyons and bounce sunlight onto nearby facades and pedestrians.',
    explanation:
      'Strong responses contrast unobstructed skyward radiation escape on roofs against multi-surface rebounding inside street canyons.',
    evidenceParagraph: '02',
    evidenceSentenceId: 'p2-s3',
  },
  {
    id: 'aq-6',
    number: 6,
    kind: 'long-response',
    skillTag: 'Applied Policy Synthesis',
    prompt:
      'A dense, drought-prone city wants to lower summer nighttime temperatures on a tight budget. Using evidence from Paragraphs 02–04, propose a prioritized two-step strategy.',
    helperInstruction:
      'Structured analytical response (aim for 45–120 words). Evaluates evidence grounding and trade-off awareness.',
    rubricKeywords: ['roof', 'canopy', 'shade', 'drought', 'wind', 'corridor', 'canyon'],
    modelAnswer:
      'Because prolonged droughts limit evaporative pavers (P03), the city should prioritize high-albedo treatments on unshaded upper roofs—where energy escapes straight skyward rather than rebounding onto street canyons (P02)—while establishing targeted shade canopies and stepped ventilation corridors along prevailing wind axes (P04) to flush trapped nocturnal heat.',
    explanation:
      'High-scoring syntheses connect the drought constraint against standalone permeable pavers with the geometric advantage of upper roofs and coupled wind corridors.',
    evidenceParagraph: '04',
    evidenceSentenceId: 'p4-s1',
  },
];

/* ============================================================================
   P03 — SPEAKING STUDIO DATA
   ============================================================================ */

export interface SpeakingTakeRecord {
  id: string;
  taskId: string;
  timestampLabel: string;
  durationSec: number;
  transcript: string;
  pacingWpm: number;
  selfNote: string;
  waveformPeaks: number[];
}

export interface SpeakingPromptItem {
  id: string;
  category: string;
  title: string;
  prompt: string;
  prepSeconds: number;
  speakSeconds: number;
  framingHints: string[];
  simulatedTranscriptChunks: string[];
}

export const SPEAKING_PROMPTS: SpeakingPromptItem[] = [
  {
    id: 'sp-1',
    category: 'TOEFL Independent · Task 1',
    title: 'Urban Cooling Policy Trade-off',
    prompt:
      'Some municipal planners prioritize rapid physical retrofits such as reflective cool roofs, while others invest primarily in long-term urban tree canopies. Which strategy do you think cities should prioritize first, and why?',
    prepSeconds: 15,
    speakSeconds: 45,
    framingHints: [
      'State stance directly in the first 6 seconds',
      'Anchor one concrete mechanism (albedo sky-escape vs. drought resilience)',
      'Contrast with a brief concession clause (“Admittedly…”)',
    ],
    simulatedTranscriptChunks: [
      'I believe cities facing acute summer heatwaves should prioritize cool roof retrofits first, while phasing in tree canopies along key pedestrian corridors.',
      'The main reason is speed and geometry: upper-story reflective roofs immediately redirect solar energy skyward without bouncing glare back onto street-level pedestrians.',
      'Admittedly, trees deliver stronger long-term shade and evaporative cooling, yet saplings require years to mature and struggle during severe droughts.',
      'Therefore, combining immediate roof cooling with targeted canopy planting offers the most pragmatic buffer for vulnerable neighborhoods.',
    ],
  },
  {
    id: 'sp-2',
    category: 'TOEFL Integrated · Reading-to-Speech',
    title: 'Synthesizing the Albedo Paradox',
    prompt:
      'Using the reading passage on nocturnal heat islands, explain why street-level reflective pavements sometimes worsen pedestrian thermal comfort despite lowering asphalt surface temperatures.',
    prepSeconds: 20,
    speakSeconds: 60,
    framingHints: [
      'Define the counterintuitive outcome in one crisp sentence',
      'Explain the street-canyon reflection geometry',
      'Contrast street level against open upper roofs',
    ],
    simulatedTranscriptChunks: [
      'The passage highlights an unexpected geometric paradox regarding reflective cool pavements in dense urban canyons.',
      'Although pale coatings reduce the temperature of the asphalt itself, field measurements showed they bounce incoming sunlight horizontally onto glass facades and nearby walkers.',
      'As a result, pedestrians absorb both direct sunlight and reflected radiation simultaneously, increasing daytime thermal stress.',
      'By contrast, reflective materials succeed on unshaded upper roofs because redirected energy can escape directly into the open sky.',
    ],
  },
];

export const INITIAL_SPEAKING_TAKES: SpeakingTakeRecord[] = [
  {
    id: 'take-prev-2',
    taskId: 'sp-1',
    timestampLabel: 'Today · 14:18',
    durationSec: 41,
    pacingWpm: 134,
    selfNote: 'Clearer opening stance; tripped slightly before “evaporative cooling”.',
    transcript:
      'In my view, cities ought to roll out high-albedo roofs first because the cooling effect is immediate once applied. Unlike newly planted trees, which take a decade to form a continuous canopy, reflective roofs redirect radiation skyward right away. Still, planting resilient shade trees remains essential where pedestrians wait outdoors.',
    waveformPeaks: [
      0.34, 0.58, 0.72, 0.45, 0.64, 0.86, 0.78, 0.42, 0.25, 0.52, 0.68, 0.81,
      0.62, 0.48, 0.74, 0.91, 0.66, 0.39, 0.55, 0.71, 0.64, 0.44, 0.68, 0.52,
    ],
  },
  {
    id: 'take-prev-1',
    taskId: 'sp-1',
    timestampLabel: 'Yesterday · 20:40',
    durationSec: 36,
    pacingWpm: 118,
    selfNote: 'Hesitated 2.5s mid-way searching for “disparity”.',
    transcript:
      'I think tree canopies are better overall, even though they cost more to maintain. Trees make streets cooler for walking and also absorb rainwater during storms. Roofs only help the top floor.',
    waveformPeaks: [
      0.28, 0.42, 0.51, 0.33, 0.22, 0.14, 0.48, 0.62, 0.54, 0.37, 0.19, 0.16,
      0.44, 0.59, 0.46, 0.31, 0.52, 0.48, 0.35, 0.29, 0.41, 0.38, 0.26, 0.22,
    ],
  },
];

/* ============================================================================
   P04 — EXAM SIMULATION DATA (Strict Proctored Mode)
   ============================================================================ */

export interface ExamQuestionItem {
  id: string;
  sectionIndex: 1 | 2;
  sectionTitle: string;
  number: number;
  passageTitle: string;
  passageExcerpt: string[];
  questionPrompt: string;
  options: { id: string; text: string }[];
  correctOptionId: string;
}

export const EXAM_SIMULATION_INFO = {
  testCode: 'TOEFL iBT · Diagnostic Mock 04',
  totalTimeSeconds: 18 * 60,
  sections: [
    { index: 1 as const, title: 'Section 1 · Academic Reading' },
    { index: 2 as const, title: 'Section 2 · Rhetorical & Quantitative Inference' },
  ],
};

export const EXAM_QUESTIONS: ExamQuestionItem[] = [
  {
    id: 'ex-1',
    sectionIndex: 1,
    sectionTitle: 'Section 1 · Academic Reading',
    number: 1,
    passageTitle: 'Tidal Estuaries and Sediment Equilibrium',
    passageExcerpt: [
      'Estuarine salt marshes maintain elevation against rising sea levels through a tight feedback loop between tidal inundation and halophytic cordgrass.',
      'As high water floods the marsh platform, dense stems decelerate currents, forcing suspended mineral silt to settle around root mats while organic peat accumulates below the anoxic waterline.',
    ],
    questionPrompt:
      'According to the excerpt, how does cordgrass directly contribute to vertical marsh growth?',
    options: [
      { id: 'A', text: 'By pumping fresh groundwater upward into intertidal sandbars' },
      { id: 'B', text: 'By slowing floodwaters so suspended mineral particles settle out of suspension' },
      { id: 'C', text: 'By dissolving bedrock limestone along coastal estuaries' },
      { id: 'D', text: 'By eliminating anoxic conditions beneath the marsh surface' },
    ],
    correctOptionId: 'B',
  },
  {
    id: 'ex-2',
    sectionIndex: 1,
    sectionTitle: 'Section 1 · Academic Reading',
    number: 2,
    passageTitle: 'Tidal Estuaries and Sediment Equilibrium',
    passageExcerpt: [
      'However, upstream hydroelectric dams alter this balance by intercepting coarse riverine sediment long before it reaches the delta.',
      'Even vigorous vegetation cannot accrete vertically if tidal waters carry insufficient mineral load, leaving older marshes vulnerable to interior ponding and lateral wave erosion.',
    ],
    questionPrompt:
      'The author introduces “upstream hydroelectric dams” primarily in order to:',
    options: [
      { id: 'A', text: 'Illustrate an external bottleneck that disables the marsh accretion feedback loop' },
      { id: 'B', text: 'Argue that tidal power plants generate cleaner electricity than river dams' },
      { id: 'C', text: 'Prove that halophytic plants cannot survive near freshwater reservoirs' },
      { id: 'D', text: 'Explain why coastal erosion accelerates exclusively during winter storms' },
    ],
    correctOptionId: 'A',
  },
  {
    id: 'ex-3',
    sectionIndex: 1,
    sectionTitle: 'Section 1 · Academic Reading',
    number: 3,
    passageTitle: 'Tidal Estuaries and Sediment Equilibrium',
    passageExcerpt: [
      'Field cores from the Chesapeake basin demonstrate that marshes adjacent to undammed tributaries kept pace with 4.1 mm/yr of relative sea-level rise, whereas sediment-starved basins lost 28% of vegetated cover over four decades.',
    ],
    questionPrompt:
      'Which conclusion is best supported by the Chesapeake basin field cores?',
    options: [
      { id: 'A', text: 'Sediment supply is a decisive variable governing whether marshes outpace sea-level rise.' },
      { id: 'B', text: 'Marshes near undammed rivers always expand seaward regardless of wave action.' },
      { id: 'C', text: 'Sea-level rise in the Chesapeake basin exceeded 28% over forty years.' },
      { id: 'D', text: 'Cordgrass root mats dissolve rapidly when exposed to riverine silt.' },
    ],
    correctOptionId: 'A',
  },
  {
    id: 'ex-4',
    sectionIndex: 2,
    sectionTitle: 'Section 2 · Rhetorical & Quantitative Inference',
    number: 4,
    passageTitle: 'Early Printing Guilds and Vernacular Standardization',
    passageExcerpt: [
      'Sixteenth-century Antwerp print shops operated across overlapping linguistic borders, selling devotional pamphlets, maritime charts, and Latin legal commentaries from the same presses.',
      'To maximize regional distribution without resetting type for every dialect, master compositors quietly regularized spelling conventions, producing a written standard decades before state academies codified grammar.',
    ],
    questionPrompt:
      'What does the passage imply drove the early standardization of vernacular spelling in Antwerp?',
    options: [
      { id: 'A', text: 'Royal decrees banning regional dialects from maritime ports' },
      { id: 'B', text: 'Commercial incentives of printers seeking wider cross-regional sales' },
      { id: 'C', text: 'Strict enforcement by university Latin grammarians' },
      { id: 'D', text: 'Shortages of movable metal type for non-Latin alphabets' },
    ],
    correctOptionId: 'B',
  },
  {
    id: 'ex-5',
    sectionIndex: 2,
    sectionTitle: 'Section 2 · Rhetorical & Quantitative Inference',
    number: 5,
    passageTitle: 'Early Printing Guilds and Vernacular Standardization',
    passageExcerpt: [
      'Consequently, dialect variation persisted longest in spoken balladry and household ledgers, while commercial broadsheets converged rapidly toward shared orthography.',
    ],
    questionPrompt:
      'Why does the author mention “spoken balladry and household ledgers”?',
    options: [
      { id: 'A', text: 'To show genres insulated from commercial print pressures retained local variation longer' },
      { id: 'B', text: 'To prove household ledgers were printed in larger runs than devotional pamphlets' },
      { id: 'C', text: 'To argue that oral culture declined immediately after printing arrived' },
      { id: 'D', text: 'To criticize Antwerp compositors for ignoring domestic literacy' },
    ],
    correctOptionId: 'A',
  },
  {
    id: 'ex-6',
    sectionIndex: 2,
    sectionTitle: 'Section 2 · Rhetorical & Quantitative Inference',
    number: 6,
    passageTitle: 'Early Printing Guilds and Vernacular Standardization',
    passageExcerpt: [
      'In contrast to manuscript scriptoria—where scribes tailored orthography to a single patron—mechanized print economics rewarded intelligible uniformity across anonymous buyers.',
    ],
    questionPrompt:
      'The word “tailored” in the excerpt is closest in meaning to:',
    options: [
      { id: 'A', text: 'restricted' },
      { id: 'B', text: 'customized' },
      { id: 'C', text: 'abandoned' },
      { id: 'D', text: 'duplicated' },
    ],
    correctOptionId: 'B',
  },
];

/* ============================================================================
   P05 — PERFORMANCE REVIEW DATA (Actionable Direction)
   ============================================================================ */

export interface SkillMetric {
  id: string;
  label: string;
  scorePct: number;
  statusText: string;
  deltaLabel: string;
  summary: string;
  targetRoute: `/toefl/${WanderingSceneId}`;
  targetActionLabel: string;
}

export interface MissedQuestionBrief {
  id: string;
  questionLabel: string;
  sourceLabel: string;
  skill: string;
  yourChoice: string;
  correctChoice: string;
  diagnosis: string;
  actionRoute: `/toefl/${WanderingSceneId}`;
  actionLabel: string;
}

export const PERFORMANCE_REVIEW_DATA = {
  threadTitle: 'TOEFL iBT · 92 → 108 Sprint',
  evaluatedSession: 'Urban Microclimates & Estuarine Feedbacks',
  overallBand: '25 / 30',
  projectedReadiness: '103 / 120',
  headlineVerdict:
    'Strong literal comprehension, with recurring hesitation on geometric counter-examples and mid-turn lexical recall.',
  skills: [
    {
      id: 'sk-inference',
      label: 'Causal & Rhetorical Inference',
      scorePct: 86,
      statusText: 'Solid Anchor',
      deltaLabel: '+6% vs last week',
      summary: 'Accurately tracks primary feedback loops and authorial function.',
      targetRoute: '/toefl/concept-map' as const,
      targetActionLabel: 'Map Contrast Signals',
    },
    {
      id: 'sk-evidence',
      label: 'Direct Evidence Grounding',
      scorePct: 72,
      statusText: 'Needs Precision',
      deltaLabel: '2 misses on caveats',
      summary: 'Occasionally picks general topic sentences instead of the exact empirical proof sentence.',
      targetRoute: '/toefl/reading' as const,
      targetActionLabel: 'Drill Evidence Selection',
    },
    {
      id: 'sk-lexical',
      label: 'Academic Lexical Recall',
      scorePct: 68,
      statusText: 'Priority Gap',
      deltaLabel: '3 words flagged',
      summary: 'Slow retrieval on precision modifiers (“ephemeral”, “anomalous”, “ubiquitous”).',
      targetRoute: '/toefl/vocabulary' as const,
      targetActionLabel: 'Open Vocabulary Canvas',
    },
    {
      id: 'sk-speaking',
      label: 'Oral Cohesion & Pacing',
      scorePct: 79,
      statusText: 'Improving',
      deltaLabel: '134 WPM steady',
      summary: 'Strong stance openings; concession transitions soften under time pressure.',
      targetRoute: '/toefl/speaking' as const,
      targetActionLabel: 'Record Task 1 Take',
    },
  ] satisfies SkillMetric[],
  strengths: [
    'Consistent grasp of multi-sentence physical mechanisms (nocturnal radiation trapping, cordgrass silt deposition).',
    'Steady speaking cadence (134 WPM) with clean upfront thesis framing inside the first 6 seconds.',
  ],
  weaknesses: [
    'Tends to overlook spatial/geometric qualifiers (“inside street canyons” vs. “open sky”) under timed pressure.',
    'Hesitates 1.5–2.5 seconds when retrieving contrastive academic modifiers mid-sentence.',
  ],
  missedItems: [
    {
      id: 'mi-1',
      questionLabel: 'Reading Q2 · Evidence Grounding',
      sourceLabel: 'Urban Heat Islands (P02)',
      skill: 'Empirical Proof Pinpointing',
      yourChoice: 'Selected P02 Sentence 1 (policy background)',
      correctChoice: 'P02 Sentence 2 (Phoenix & Madrid radiometry paradox)',
      diagnosis:
        'Sentence 1 introduces the reflective pavement idea, whereas Sentence 2 supplies the actual field evidence showing pedestrian heat stress rose.',
      actionRoute: '/toefl/reading',
      actionLabel: 'Revisit Passage in Reading Workspace',
    },
    {
      id: 'mi-2',
      questionLabel: 'Mock Exam · Q2 Rhetorical Purpose',
      sourceLabel: 'Estuarine Sediment Equilibrium',
      skill: 'Counter-Factor Function',
      yourChoice: 'Dams prove halophytic plants fail near freshwater',
      correctChoice: 'Illustrate an external bottleneck disabling accretion',
      diagnosis:
        'Notice the “However” transition: the example introduces an upstream constraint on sediment supply rather than biological intolerance to freshwater.',
      actionRoute: '/toefl/concept-map',
      actionLabel: 'Inspect Causal Loop on Concept Map',
    },
  ] satisfies MissedQuestionBrief[],
  recommendedNextDrills: [
    {
      step: '01',
      title: 'Clear 3 flagged words in Vocabulary Canvas',
      detail: 'Focus on “ubiquitous”, “anomalous”, and “ephemeral” inside the review tray.',
      route: '/toefl/vocabulary' as const,
      cta: 'Launch Vocabulary Canvas',
    },
    {
      step: '02',
      title: 'Re-run Evidence Highlighting on Urban Heat Islands',
      detail: 'Practice separating background claims from measured radiometry evidence.',
      route: '/toefl/reading' as const,
      cta: 'Open Reading Workspace',
    },
    {
      step: '03',
      title: 'Record a 45s Concession Drill in Speaking Studio',
      detail: 'Use “Admittedly…” + one precision modifier without mid-turn pauses.',
      route: '/toefl/speaking' as const,
      cta: 'Enter Speaking Studio',
    },
  ],
};

/* ============================================================================
   P06 — KNOWLEDGE EXPLORATION CANVAS DATA
   ============================================================================ */

export type ExplorationNodeKind = 'concept' | 'evidence' | 'rhetoric' | 'agent-synthesis';

export interface ExplorationSectionFrame {
  id: string;
  label: string;
  subtitle: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface ExplorationNode {
  id: string;
  kind: ExplorationNodeKind;
  title: string;
  summary: string;
  details: string;
  annotation: string;
  x: number;
  y: number;
  expanded?: boolean;
}

export interface ExplorationEdge {
  id: string;
  from: string;
  to: string;
  label: string;
  relation: 'drives' | 'contrasts' | 'exemplifies';
}

export const EXPLORATION_DIRECTIONS = [
  {
    id: 'causal-chains',
    label: 'Physical Feedback Loops',
    focusPrompt: 'Tracing how geometry & bottlenecks invert naive interventions across TOEFL science passages.',
  },
  {
    id: 'rhetorical-pivots',
    label: 'Rhetorical Contrast Pivots',
    focusPrompt: 'Mapping how “However / Paradoxically” turns physical exceptions into high-yield exam questions.',
  },
  {
    id: 'speaking-transfer',
    label: 'Reading-to-Speaking Transfer',
    focusPrompt: 'Converting reading mechanisms into 45-second Task 1 & Task 3 causal explanations.',
  },
];

export const EXPLORATION_SECTIONS: ExplorationSectionFrame[] = [
  {
    id: 'sec-phenomena',
    label: 'Empirical Phenomena',
    subtitle: 'Observed physical systems across TOEFL passages',
    x: 42,
    y: 40,
    w: 410,
    h: 530,
  },
  {
    id: 'sec-rhetoric',
    label: 'Argument & Inversion',
    subtitle: 'Where naive intuition fails due to hidden geometry or bottlenecks',
    x: 486,
    y: 40,
    w: 420,
    h: 530,
  },
  {
    id: 'sec-synthesis',
    label: 'Active Synthesis & Transfer',
    subtitle: 'Agent-crafted takeaways ready for exam & speaking responses',
    x: 940,
    y: 40,
    w: 360,
    h: 530,
  },
];

export const INITIAL_EXPLORATION_NODES: ExplorationNode[] = [
  {
    id: 'en-1',
    kind: 'concept',
    title: 'Nocturnal Longwave Trapping',
    summary: 'Street canyons trap infrared release after dusk, driving peak urban-rural disparity at night.',
    details: 'Masonry absorbs shortwave solar energy all afternoon; narrow facade aspect ratios prevent skyward cooling after sunset.',
    annotation: 'Source: Reading P01',
    x: 68,
    y: 122,
  },
  {
    id: 'en-2',
    kind: 'evidence',
    title: 'Estuarine Silt Feedback',
    summary: 'Cordgrass slows tidal currents so mineral silt settles and marshes keep pace with sea-level rise.',
    details: 'Chesapeake cores: +4.1 mm/yr equilibrium near undammed rivers vs. 28% cover loss when upstream sediment is blocked.',
    annotation: 'Source: Mock 04 · Q1–Q3',
    x: 68,
    y: 334,
  },
  {
    id: 'en-3',
    kind: 'rhetoric',
    title: 'The Geometric Inversion Pattern',
    summary: 'Interventions that work in open space (albedo) rebound horizontally inside enclosed canyons.',
    details: 'Look for “However, field radiometry revealed…” — whenever a passage shifts scale from roof to street canyon, an exam inference question follows.',
    annotation: 'High-yield TOEFL pattern',
    x: 514,
    y: 122,
  },
  {
    id: 'en-4',
    kind: 'rhetoric',
    title: 'External Bottleneck Clause',
    summary: 'Healthy local biology still collapses if an upstream input (moisture or river silt) is cut off.',
    details: 'Parallel structure across both passages: permeable pavers fail in drought; cordgrass marshes erode downstream of dams.',
    annotation: 'Shared structural rule',
    x: 514,
    y: 334,
  },
  {
    id: 'en-5',
    kind: 'agent-synthesis',
    title: 'Coupled-System Thesis Template',
    summary: '“While X solves surface symptoms locally, durable equilibrium depends on Y upstream geometry.”',
    details: 'Reusable 12-second oral thesis frame for Speaking Task 1 & Reading Summary items. Tested with “mitigate”, “disparity”, and “ephemeral”.',
    annotation: 'Agent Synthesis · Ready for P03',
    x: 966,
    y: 218,
  },
];

export const INITIAL_EXPLORATION_EDGES: ExplorationEdge[] = [
  {
    id: 'ee-1',
    from: 'en-1',
    to: 'en-3',
    label: 'canyon geometry',
    relation: 'drives',
  },
  {
    id: 'ee-2',
    from: 'en-2',
    to: 'en-4',
    label: 'dam bottleneck',
    relation: 'exemplifies',
  },
  {
    id: 'ee-3',
    from: 'en-3',
    to: 'en-5',
    label: 'contrasts into',
    relation: 'contrasts',
  },
  {
    id: 'ee-4',
    from: 'en-4',
    to: 'en-5',
    label: 'generalizes to',
    relation: 'drives',
  },
];
