export type ToeflWritingTaskType = 'integrated' | 'academic-discussion';

export interface IntegratedReadingPoint {
  id: string;
  label: string;
  readingClaim: string;
  lectureRebuttalTitle: string;
  lectureRebuttal: string;
  cueSecond: number;
  keywords: string[];
}

export interface IntegratedWritingTask {
  id: string;
  type: 'integrated';
  taskCode: string;
  title: string;
  discipline: string;
  timeSeconds: number;
  targetWords: { min: number; max: number };
  instruction: string;
  readingTitle: string;
  readingIntro: string;
  lectureDurationSeconds: number;
  lectureSpeaker: string;
  lectureThesis: string;
  points: IntegratedReadingPoint[];
  sampleEssay: string;
}

export interface DiscussionPeerPost {
  id: string;
  author: string;
  initial: string;
  stanceLabel: string;
  body: string;
}

export interface AcademicDiscussionTask {
  id: string;
  type: 'academic-discussion';
  taskCode: string;
  title: string;
  courseLabel: string;
  timeSeconds: number;
  targetWords: { min: number };
  instruction: string;
  professorName: string;
  professorPrompt: string;
  peers: DiscussionPeerPost[];
  rubricChecks: { id: string; label: string; keywords: string[] }[];
  sampleEssay: string;
}

export const TOEFL_INTEGRATED_WRITING_TASK: IntegratedWritingTask = {
  id: 'tw-integrated-1',
  type: 'integrated',
  taskCode: 'Writing Task 1 · Integrated',
  title: 'Pre-Columbian Trans-Pacific Sweet Potato Dispersal',
  discipline: 'Historical Botany & Maritime Archaeology',
  timeSeconds: 20 * 60,
  targetWords: { min: 150, max: 225 },
  instruction:
    'Summarize the points made in the lecture, being sure to explain how they cast doubt on specific claims made in the reading passage.',
  readingTitle: 'Evidence for Intentional Polynesian Voyages to South America',
  readingIntro:
    'The sweet potato (Ipomoea batatas), native to the tropical Americas, was widely cultivated across Polynesia centuries before European contact. Several researchers argue that ancient Polynesian navigators deliberately sailed across the eastern Pacific to South America and brought the crop westward.',
  lectureDurationSeconds: 72,
  lectureSpeaker: 'Prof. H. Sato · Pacific Ethnobotany Seminar',
  lectureThesis:
    'Although sweet potatoes clearly reached Polynesia long before European ships arrived, the archaeological, linguistic, and wind-drift evidence presented in the reading does not prove intentional two-way human voyaging.',
  points: [
    {
      id: 'pt-1',
      label: 'Point 1 · Carbonized Tuber Dating',
      readingClaim:
        'Charred sweet potato remains excavated on Mangaia in the Cook Islands date back to roughly 1000 CE, aligning neatly with the era of peak Polynesian long-distance canoe expansion.',
      lectureRebuttalTitle: 'Radiocarbon contamination in volcanic soils',
      lectureRebuttal:
        'Re-analysis of the Mangaia samples shows porous root fragments absorbed ancient carbon from surrounding volcanic ash and rootlets, artificially skewing dates centuries older; cleaner seeds place cultivation closer to 1300 CE.',
      cueSecond: 14,
      keywords: ['mangaia', 'carbon', 'volcanic', '1300', 'contamination', 'dating'],
    },
    {
      id: 'pt-2',
      label: 'Point 2 · Shared Linguistic Root (“Kumara”)',
      readingClaim:
        'Polynesian languages use the word “kumara” for sweet potato, closely mirroring “kumal” spoken among coastal Andean communities in Ecuador and Peru, indicating direct cultural exchange.',
      lectureRebuttalTitle: 'Independent phonetic convergence or Spanish loanword',
      lectureRebuttal:
        'Historical linguists note that Andean “kumal” is poorly attested prior to Spanish colonial records and may itself derive from post-contact trade jargon or coincidental syllable overlap across unrelated roots.',
      cueSecond: 36,
      keywords: ['kumara', 'kumal', 'linguistic', 'language', 'spanish', 'word'],
    },
    {
      id: 'pt-3',
      label: 'Point 3 · Prevailing Trade-Wind Barriers',
      readingClaim:
        'Computer drift models show passive rafts could not sail eastward against steady equatorial winds and currents, proving only skilled outrigger navigators could have completed the crossing.',
      lectureRebuttalTitle: 'El Niño wind reversals & natural seed-pod rafting',
      lectureRebuttal:
        'During strong El Niño oscillations, equatorial trade winds reverse for weeks at a time; dried sweet potato seed capsules also remain viable after weeks in saltwater and could have drifted westward on uprooted vegetation without human crews.',
      cueSecond: 54,
      keywords: ['el niño', 'nino', 'wind', 'drift', 'seed', 'saltwater', 'reversal'],
    },
  ],
  sampleEssay:
    'The reading passage contends that ancient Polynesian voyagers intentionally sailed to South America and returned with sweet potatoes, whereas the lecturer casts doubt on all three lines of evidence.\n\nFirst, while the passage cites carbonized sweet potato tubers from Mangaia dated to 1000 CE as proof of early Polynesian expansion, the professor points out that porous roots absorbed older carbon from volcanic soil. Cleaner accelerator measurements indicate cultivation likely began centuries later, around 1300 CE.\n\nSecond, the reading highlights the similarity between the Polynesian term “kumara” and the Andean word “kumal.” However, the lecturer counters that “kumal” lacks solid pre-colonial documentation and may instead reflect colonial-era contact or coincidental phonetic similarity rather than direct pre-Columbian exchange.\n\nFinally, although computer simulations in the reading suggest prevailing winds blocked passive drifting, the professor explains that periodic El Niño events temporarily reverse Pacific winds. Moreover, resilient sweet potato seed pods can survive extended exposure to seawater on floating debris, allowing natural dispersal without deliberate human expeditions.',
};

export const TOEFL_DISCUSSION_WRITING_TASK: AcademicDiscussionTask = {
  id: 'tw-discussion-1',
  type: 'academic-discussion',
  taskCode: 'Writing Task 2 · Academic Discussion',
  title: 'Mandatory Quantitative & Data Literacy in Humanities Degrees',
  courseLabel: 'Higher Education Policy · Weekly Seminar',
  timeSeconds: 10 * 60,
  targetWords: { min: 100 },
  instruction:
    'Write a post responding to the professor’s question. Express and support your opinion, and make a clear contribution to the discussion.',
  professorName: 'Dr. Elena Vance',
  professorPrompt:
    'Many universities are considering requiring every undergraduate—including humanities majors such as history, literature, and philosophy—to complete at least two quantitative data-analysis courses before graduation. Supporters say empirical literacy is essential in a data-driven civic sphere, while critics worry it crowds out deep interpretive study. Should universities mandate data-analysis coursework for humanities students? Why or why not?',
  peers: [
    {
      id: 'peer-claire',
      author: 'Claire',
      initial: 'C',
      stanceLabel: 'Supports Mandate',
      body: 'I think a requirement makes sense because modern civic debates—from climate policy to media bias—rely heavily on statistical claims. Without basic training in sampling error or correlation versus causation, humanities graduates risk accepting misleading charts at face value even when their writing skills are strong.',
    },
    {
      id: 'peer-marcus',
      author: 'Marcus',
      initial: 'M',
      stanceLabel: 'Opposes Mandate',
      body: 'Requiring two standalone math or statistics courses takes away valuable seminar hours needed for archival reading and foreign languages. Instead of imposing a rigid universal requirement, departments should weave small data modules directly into history or literature seminars where context actually matters.',
    },
  ],
  rubricChecks: [
    {
      id: 'rc-engage',
      label: 'Engages peer viewpoints (Claire or Marcus)',
      keywords: ['claire', 'marcus'],
    },
    {
      id: 'rc-stance',
      label: 'Establishes explicit thesis / position',
      keywords: ['should', 'agree', 'believe', 'however', 'whereas', 'require', 'mandate'],
    },
    {
      id: 'rc-concrete',
      label: 'Supplies concrete academic or civic rationale',
      keywords: ['seminar', 'archival', 'statistical', 'research', 'context', 'literacy', 'courses'],
    },
  ],
  sampleEssay:
    'While Claire rightly highlights how frequently statistical claims shape public debate, I agree more closely with Marcus that mandating two standalone quantitative courses for all humanities majors is overly rigid. Force-fitting generic statistics classes onto a literature or philosophy curriculum often sacrifices irreplaceable hours for foreign languages and close archival analysis.\n\nA far stronger alternative is embedded methodological literacy within the major itself. For example, an urban history seminar can teach students how to audit nineteenth-century census tables alongside primary letters, or a linguistics course can introduce corpus frequency analysis directly through literary texts. When quantitative tools are anchored in genuine humanist questions rather than isolated problem sets, students learn to interrogate data critically without diluting the depth of their core discipline.',
};
