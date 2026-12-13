export type ToeflQuestionType =
  | 'vocabulary-in-context'
  | 'negative-factual'
  | 'rhetorical-purpose'
  | 'insert-text'
  | 'prose-summary';

export type AgentPresenceLevel = 'quiet' | 'subtle' | 'active';

export interface ToeflSentence {
  id: string;
  text: string;
  /** Optional insertion slot tag rendered right BEFORE this sentence for Insert-Text questions */
  insertSlotBefore?: 'A' | 'B' | 'C' | 'D';
  /** Optional target vocabulary highlight inside the sentence */
  highlightWord?: string;
}

export interface ToeflParagraph {
  id: string;
  number: string;
  heading?: string;
  sentences: ToeflSentence[];
}

export interface ToeflQuestion {
  id: string;
  number: number;
  type: ToeflQuestionType;
  typeLabel: string;
  skillFocus: string;
  prompt: string;
  targetParagraph: string;
  targetWord?: string;
  insertSentenceText?: string;
  correctSlot?: 'A' | 'B' | 'C' | 'D';
  options?: { id: string; text: string }[];
  correctOptionIds: string[];
  evidenceSentenceId: string;
  agentHint: string;
  explanation: string;
}

export interface ToeflReadingPassageSet {
  id: string;
  generationTag: string;
  discipline: string;
  title: string;
  subtitle: string;
  wordCount: number;
  estimatedMinutes: number;
  agentRationale: string;
  paragraphs: ToeflParagraph[];
  questions: ToeflQuestion[];
}

export const TOEFL_READING_SETS: ToeflReadingPassageSet[] = [
  {
    id: 'bioluminescence',
    generationTag: 'Generated for Inference & Negative Factual Bottleneck',
    discipline: 'Marine Ecology · Photobiology',
    title: 'Bioluminescence and Vertical Migration in Mesopelagic Zones',
    subtitle:
      'How midwater organisms balance visual predation, counterillumination, and metabolic cost between 200 and 1,000 meters below the ocean surface.',
    wordCount: 468,
    estimatedMinutes: 7,
    agentRationale:
      'Assembled because your last review flagged subtle spatial caveats and Negative Factual traps. Includes [■] sentence insertion and a 3-of-6 Prose Summary.',
    paragraphs: [
      {
        id: 'tp-1',
        number: '01',
        heading: 'The Dimming Twilight Column',
        sentences: [
          {
            id: 'tp1-s1',
            text: 'Between 200 and 1,000 meters beneath the ocean surface lies the mesopelagic twilight zone, a vast stratum where downwelling sunlight fades too rapidly to sustain photosynthesis yet remains bright enough for specialized predators to detect silhouettes from below.',
          },
          {
            id: 'tp1-s2',
            text: 'In this optical limbo, upward-gazing fish and squid possess tubular eyes tuned specifically to spot dark shadows breaking the faint blue ceiling overhead.',
          },
          {
            id: 'tp1-s3',
            text: 'Consequently, midwater survival hinges less on raw swimming speed than on an organism’s ability to erase its own shadow across shifting depths.',
          },
        ],
      },
      {
        id: 'tp-2',
        number: '02',
        heading: 'Counterillumination as Active Camouflage',
        sentences: [
          {
            id: 'tp2-s1',
            text: 'Many lanternfish, hatchetfish, and krill solve this dilemma through counterillumination—emitting downward-directed bioluminescence from ventral photophores to match the exact intensity and wavelength of residual sunlight above.',
          },
          {
            id: 'tp2-s2',
            text: 'Because sunlight dims exponentially with depth and fluctuates under passing cloud cover, static light emission would betray the animal as either a glowing beacon or a dark silhouette.',
            highlightWord: 'betray',
          },
          {
            id: 'tp2-s3',
            text: 'Instead, silver hatchetfish regulate photophore brightness continuously using ocular sensors that compare overhead radiance against their own ventral output in real time.',
          },
        ],
      },
      {
        id: 'tp-3',
        number: '03',
        heading: 'Metabolic Budgets and Nocturnal Ascent',
        sentences: [
          {
            id: 'tp3-s1',
            insertSlotBefore: 'A',
            text: 'Producing luciferin-driven light is not metabolically trivial, particularly in cold, nutrient-scarce waters below the thermocline.',
          },
          {
            id: 'tp3-s2',
            insertSlotBefore: 'B',
            text: 'To offset this energetic expense, vast swarms of mesopelagic fauna execute the largest daily migration on Earth, ascending toward food-rich surface waters only after sunset.',
          },
          {
            id: 'tp3-s3',
            insertSlotBefore: 'C',
            text: 'Under cover of darkness, lanternfish feed intensively on copepods without activating their ventral photophores, reserving chemical luminescence for emergency predator distraction.',
          },
          {
            id: 'tp3-s4',
            insertSlotBefore: 'D',
            text: 'Before first light returns, these populations descend hundreds of meters back into the twilight column, effectively pumping surface carbon downward through respiration and fecal pellets.',
          },
        ],
      },
      {
        id: 'tp-4',
        number: '04',
        heading: 'Red-Light Eavesdropping Beyond Blue Vision',
        sentences: [
          {
            id: 'tp4-s1',
            text: 'While over 95 percent of marine bioluminescence peaks in blue-green wavelengths that travel farthest through seawater, a handful of deep-sea dragonfish have evolved a rare optical advantage.',
          },
          {
            id: 'tp4-s2',
            text: 'Suborbital organs beneath their eyes project narrow beams of far-red light that most prey species—whose photoreceptors detect only blue hues—cannot perceive at all.',
          },
          {
            id: 'tp4-s3',
            text: 'This private spotlight allows dragonfish to illuminate dark-bodied crustaceans at close range while remaining optically invisible to competitors and predators alike.',
          },
        ],
      },
    ],
    questions: [
      {
        id: 'tq-1',
        number: 1,
        type: 'vocabulary-in-context',
        typeLabel: 'Vocabulary in Context',
        skillFocus: 'Contextual Meaning',
        prompt: 'The word “betray” in Paragraph 02 is closest in meaning to:',
        targetParagraph: '02',
        targetWord: 'betray',
        options: [
          { id: 'A', text: 'unintentionally reveal' },
          { id: 'B', text: 'deliberately abandon' },
          { id: 'C', text: 'permanently blind' },
          { id: 'D', text: 'mechanically stabilize' },
        ],
        correctOptionIds: ['A'],
        evidenceSentenceId: 'tp2-s2',
        agentHint:
          'Notice the contrast right after: “as either a glowing beacon or a dark silhouette”—the signal gives away the animal’s position.',
        explanation:
          'In optical camouflage contexts, “betray” means to expose or reveal something hidden—here, fixed light emission reveals the fish against changing ambient light.',
      },
      {
        id: 'tq-2',
        number: 2,
        type: 'negative-factual',
        typeLabel: 'Negative Factual',
        skillFocus: 'Detail Elimination',
        prompt:
          'According to Paragraphs 01 and 02, all of the following are true about mesopelagic counterillumination EXCEPT:',
        targetParagraph: '02',
        options: [
          {
            id: 'A',
            text: 'Predators below often hunt by looking upward for dark silhouettes.',
          },
          {
            id: 'B',
            text: 'Photophores must adjust continuously as overhead sunlight fluctuates.',
          },
          {
            id: 'C',
            text: 'Hatchetfish maintain a single constant brightness throughout the afternoon.',
          },
          {
            id: 'D',
            text: 'Ocular sensors compare overhead radiance with downward ventral emission.',
          },
        ],
        correctOptionIds: ['C'],
        evidenceSentenceId: 'tp2-s3',
        agentHint:
          'Use the Strike-through button beside options you confirm directly in Paragraphs 01–02; one choice directly contradicts “continuously”.',
        explanation:
          'Paragraph 02 explicitly states that static brightness would fail under shifting depth and clouds; hatchetfish regulate photophores continuously, contradicting C.',
      },
      {
        id: 'tq-3',
        number: 3,
        type: 'rhetorical-purpose',
        typeLabel: 'Rhetorical Purpose',
        skillFocus: 'Evidence Pinpointing',
        prompt:
          'Why does the author mention “far-red light” in Paragraph 04? Click the exact sentence in the passage that explains its tactical advantage, then choose the best summary.',
        targetParagraph: '04',
        options: [
          {
            id: 'A',
            text: 'To explain how dragonfish travel farther signals across turbid coastal waters',
          },
          {
            id: 'B',
            text: 'To show how certain predators exploit a wavelength invisible to blue-sensitive prey',
          },
          {
            id: 'C',
            text: 'To demonstrate why photosynthesis resumes below 1,000 meters',
          },
          {
            id: 'D',
            text: 'To contrast juvenile lanternfish coloration with adult dragonfish scales',
          },
        ],
        correctOptionIds: ['B'],
        evidenceSentenceId: 'tp4-s2',
        agentHint:
          'Look at Paragraph 04 Sentence 2: most marine photoreceptors detect only blue hues, creating an unmonitored spectral channel.',
        explanation:
          'Far-red bioluminescence acts as a private sniper scope: dragonfish illuminate prey without alerting creatures whose vision is tuned exclusively to blue light.',
      },
      {
        id: 'tq-4',
        number: 4,
        type: 'insert-text',
        typeLabel: 'Insert Text [■]',
        skillFocus: 'Discourse Cohesion',
        prompt:
          'Click one of the four square slots ([A], [B], [C], [D]) inside Paragraph 03 to preview and place the following sentence:',
        targetParagraph: '03',
        insertSentenceText:
          'Many species simply cannot afford to keep ventral emitters glowing when alternative darkness is available.',
        correctSlot: 'B',
        options: [
          { id: 'A', text: 'Slot [A] — Before Sentence 1' },
          { id: 'B', text: 'Slot [B] — Between Sentence 1 & Sentence 2' },
          { id: 'C', text: 'Slot [C] — Between Sentence 2 & Sentence 3' },
          { id: 'D', text: 'Slot [D] — Between Sentence 3 & Sentence 4' },
        ],
        correctOptionIds: ['B'],
        evidenceSentenceId: 'tp3-s2',
        agentHint:
          'Look for the bridge between “not metabolically trivial” (cost) and “To offset this energetic expense…” (nocturnal ascent).',
        explanation:
          'Sentence 1 introduces metabolic cost; inserting at [B] deepens that cost constraint (“cannot afford to keep… glowing”), which “To offset this energetic expense” in Sentence 2 immediately picks up.',
      },
      {
        id: 'tq-5',
        number: 5,
        type: 'prose-summary',
        typeLabel: 'Prose Summary (3 of 6)',
        skillFocus: 'Macro Synthesis',
        prompt:
          'Select THREE answer choices that express the most important ideas in the passage (omit minor details or false statements).',
        targetParagraph: '01–04',
        options: [
          {
            id: 'S1',
            text: 'Midwater animals use real-time counterillumination to erase downward silhouettes from upward-looking predators.',
          },
          {
            id: 'S2',
            text: 'Because photosynthesis thrives at 800 meters, copepods remain permanently near the ocean floor.',
          },
          {
            id: 'S3',
            text: 'Daily nocturnal migrations allow mesopelagic species to feed near the surface without sustaining costly daylight camouflage.',
          },
          {
            id: 'S4',
            text: 'A small group of dragonfish uses far-red bioluminescence invisible to most prey as a private hunting beam.',
          },
          {
            id: 'S5',
            text: 'Passing cloud cover forces hatchetfish to shut off all ocular sensors before dawn.',
          },
          {
            id: 'S6',
            text: 'Lanternfish emit brighter blue-green beams than coastal lighthouses.',
          },
        ],
        correctOptionIds: ['S1', 'S3', 'S4'],
        evidenceSentenceId: 'tp3-s4',
        agentHint:
          'One major idea per mechanism: Paragraph 02 (counterillumination), Paragraph 03 (nocturnal migration), Paragraph 04 (far-red private channel).',
        explanation:
          'S1, S3, and S4 capture the three structural pillars of the passage; S2 contradicts P01, S5 contradicts P02, and S6 is fabricated.',
      },
    ],
  },
  {
    id: 'dendrochronology',
    generationTag: 'Alternative Generated Passage · Paleoclimate',
    discipline: 'Earth History · Dendrochronology',
    title: 'Tree-Ring Isotopes and the Calibration of Bronze Age Droughts',
    subtitle:
      'Why oxygen isotopes preserved inside ancient timbers reveal subtle seasonal aridity even when ring widths appear uniform.',
    wordCount: 392,
    estimatedMinutes: 6,
    agentRationale:
      'Alternative Agent-generated reading pass focused on methodological contrasts and multi-paragraph inference.',
    paragraphs: [
      {
        id: 'dp-1',
        number: '01',
        heading: 'Limits of Ring-Width Counting Alone',
        sentences: [
          {
            id: 'dp1-s1',
            text: 'For nearly a century, archaeologists reconstructed ancient Mediterranean droughts by measuring the physical width of concentric growth rings in preserved juniper and cedar timbers.',
          },
          {
            id: 'dp1-s2',
            text: 'While narrow rings reliably record severe multi-year frosts or catastrophic rain failures, trees growing along deep limestone aquifers often maintain steady ring thickness even during acute atmospheric droughts.',
          },
        ],
      },
      {
        id: 'dp-2',
        number: '02',
        heading: 'Stomatal Closure and Oxygen-18 Signatures',
        sentences: [
          {
            id: 'dp2-s1',
            insertSlotBefore: 'A',
            text: 'To bypass this groundwater buffer, paleoclimatologists now extract cellulose from individual rings and measure ratios of heavy oxygen-18 to lighter oxygen-16.',
          },
          {
            id: 'dp2-s2',
            insertSlotBefore: 'B',
            text: 'During dry summers, leaves partially close microscopic stomatal pores to conserve moisture, causing lighter water isotopes to evaporate faster while enriching leaf cellulose in heavier oxygen-18.',
          },
          {
            id: 'dp2-s3',
            insertSlotBefore: 'C',
            text: 'Consequently, even an apparently healthy wide growth ring preserves a distinct chemical fever chart of seasonal vapor stress.',
            highlightWord: 'distinct',
          },
          {
            id: 'dp2-s4',
            insertSlotBefore: 'D',
            text: 'Cross-dating these isotopic spikes across Anatolian palace beams uncovered three consecutive years of extreme aridity coinciding with late Bronze Age grain shortages.',
          },
        ],
      },
    ],
    questions: [
      {
        id: 'dq-1',
        number: 1,
        type: 'vocabulary-in-context',
        typeLabel: 'Vocabulary in Context',
        skillFocus: 'Contextual Meaning',
        prompt: 'The word “distinct” in Paragraph 02 is closest in meaning to:',
        targetParagraph: '02',
        targetWord: 'distinct',
        options: [
          { id: 'A', text: 'unmistakable' },
          { id: 'B', text: 'fragile' },
          { id: 'C', text: 'arbitrary' },
          { id: 'D', text: 'delayed' },
        ],
        correctOptionIds: ['A'],
        evidenceSentenceId: 'dp2-s3',
        agentHint: 'Check how isotope signatures contrast with “apparently healthy wide” rings.',
        explanation:
          'Even when ring widths look normal, the oxygen-18 enrichment leaves an unmistakable, clearly readable chemical signature.',
      },
      {
        id: 'dq-2',
        number: 2,
        type: 'negative-factual',
        typeLabel: 'Negative Factual',
        skillFocus: 'Causal Precision',
        prompt:
          'According to the passage, all of the following explain why isotope analysis improves upon ring-width measurement EXCEPT:',
        targetParagraph: '01–02',
        options: [
          {
            id: 'A',
            text: 'Deep limestone groundwater can mask drought stress in physical ring width.',
          },
          {
            id: 'B',
            text: 'Partial stomatal closure enriches leaf cellulose in heavier oxygen-18.',
          },
          {
            id: 'C',
            text: 'Isotopic analysis eliminates the need for preserved ancient timbers altogether.',
          },
          {
            id: 'D',
            text: 'Chemical spikes in palace beams align with historical grain shortages.',
          },
        ],
        correctOptionIds: ['C'],
        evidenceSentenceId: 'dp2-s1',
        agentHint: 'Look at what researchers physically extract cellulose from in Paragraph 02.',
        explanation:
          'Paleoclimatologists extract cellulose directly from individual preserved timber rings—they still depend on ancient timbers.',
      },
      {
        id: 'dq-3',
        number: 3,
        type: 'insert-text',
        typeLabel: 'Insert Text [■]',
        skillFocus: 'Discourse Cohesion',
        prompt:
          'Click one of the four slots ([A]–[D]) in Paragraph 02 to place this sentence:',
        targetParagraph: '02',
        insertSentenceText:
          'This isotopic fingerprint arises directly from how leaf pores respond to dry air.',
        correctSlot: 'B',
        options: [
          { id: 'A', text: 'Slot [A] — Before Sentence 1' },
          { id: 'B', text: 'Slot [B] — Between Sentence 1 & Sentence 2' },
          { id: 'C', text: 'Slot [C] — Between Sentence 2 & Sentence 3' },
          { id: 'D', text: 'Slot [D] — Between Sentence 3 & Sentence 4' },
        ],
        correctOptionIds: ['B'],
        evidenceSentenceId: 'dp2-s2',
        agentHint: 'Sentence 1 mentions measuring oxygen-18/16 ratios; Sentence 2 explains stomatal pores.',
        explanation:
          'Inserting at [B] links the measurement of isotopes in Sentence 1 directly to the stomatal mechanism explained in Sentence 2.',
      },
    ],
  },
];
