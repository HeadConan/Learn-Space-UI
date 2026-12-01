export type ArtifactType =
  | 'pdf'
  | 'markdown'
  | 'docx'
  | 'image'
  | 'code'
  | 'presentation';

export interface ArtifactSpace {
  id: string;
  name: string;
  subtitle: string;
  updatedAt: string;
}

export interface ArtifactOutlineItem {
  id: string;
  label: string;
  targetUnitId: string;
}

export interface PdfParagraph {
  id: string;
  text: string;
  citationTarget?: {
    artifactId: string;
    unitId: string;
    label: string;
  };
}

export interface PdfSection {
  id: string;
  sectionNumber: string;
  heading: string;
  pageNumber: number;
  paragraphs: PdfParagraph[];
}

export interface MarkdownBlock {
  id: string;
  heading: string;
  body: string;
  isNew?: boolean;
  citationTarget?: {
    artifactId: string;
    unitId: string;
    label: string;
  };
}

export interface DocxBlock {
  id: string;
  sectionTitle: string;
  body: string;
  reviewComment?: {
    author: string;
    note: string;
  };
}

export interface DiagramRegion {
  id: string;
  code: string;
  title: string;
  subtitle: string;
  x: number;
  y: number;
  w: number;
  h: number;
  description: string;
  linkedArtifactId?: string;
  linkedUnitId?: string;
  linkedLabel?: string;
}

export interface CodeBlockSection {
  id: string;
  symbolName: string;
  startLine: number;
  lines: string[];
  annotation: string;
}

export interface PresentationSlide {
  id: string;
  slideNumber: number;
  title: string;
  subtitle: string;
  bullets: { id: string; text: string }[];
  speakerNotes: string;
  diagramRef?: {
    artifactId: string;
    unitId: string;
    label: string;
  };
}

export interface ArtifactVersionEntry {
  version: number;
  timestamp: string;
  author: string;
  summary: string;
  provenance?: string[];
  markdownBlocks?: MarkdownBlock[];
}

export interface ArtifactItem {
  id: string;
  spaceId: string;
  name: string;
  displayTitle: string;
  type: ArtifactType;
  extension: string;
  sizeLabel: string;
  updatedAt: string;
  metaAuthor: string;
  summary: string;
  outline: ArtifactOutlineItem[];
  pdfSections?: PdfSection[];
  markdownBlocks?: MarkdownBlock[];
  docxBlocks?: DocxBlock[];
  diagramRegions?: DiagramRegion[];
  diagramEdges?: { from: string; to: string; label: string }[];
  codeLanguage?: string;
  codeBlocks?: CodeBlockSection[];
  slides?: PresentationSlide[];
  versions: ArtifactVersionEntry[];
}

export interface ArtifactRelation {
  id: string;
  sourceId: string;
  targetId: string;
  verb: string;
  detail: string;
  sourceUnitId?: string;
  targetUnitId?: string;
}

export interface ArtifactSelectionTarget {
  artifactId: string;
  unitId: string;
  unitLabel: string;
  unitKind: 'section' | 'paragraph' | 'region' | 'code-block' | 'slide';
  excerpt: string;
  locationMeta?: string;
}

export interface AgentOperationStep {
  id: string;
  phase: 'Locate' | 'Extract' | 'Navigate' | 'Compare' | 'Compose';
  label: string;
  detail: string;
  artifactId?: string;
  unitId?: string;
}

export interface AgentCitationRef {
  artifactId: string;
  unitId?: string;
  label: string;
  excerpt: string;
}

export interface AgentFinding {
  id: string;
  category: 'Convergence' | 'Divergence' | 'Synthesis';
  title: string;
  detail: string;
  citations: AgentCitationRef[];
}

export interface ProposedArtifactEdit {
  id: string;
  targetArtifactId: string;
  targetArtifactName: string;
  title: string;
  rationale: string;
  beforeExcerpt: string;
  afterExcerpt: string;
  newBlock: MarkdownBlock;
  provenance: AgentCitationRef[];
  status: 'pending' | 'accepted' | 'rejected';
}

export interface ArtifactAgentTurn {
  id: string;
  role: 'user' | 'agent';
  text: string;
  timestamp: string;
  contextSnapshot?: string[];
  operations?: AgentOperationStep[];
  findings?: AgentFinding[];
  proposedEdit?: ProposedArtifactEdit;
  followUpSuggestions?: string[];
}

export const ARTIFACT_TYPE_LABELS: Record<ArtifactType, string> = {
  pdf: 'PDF Paper',
  markdown: 'Markdown Note',
  docx: 'Word Document',
  image: 'Diagram',
  code: 'Code File',
  presentation: 'Presentation',
};

export const INITIAL_ARTIFACT_SPACES: ArtifactSpace[] = [
  {
    id: 'space-research',
    name: 'Research Space',
    subtitle: 'Distributed Cognition · Socio-Technical Workspaces',
    updatedAt: 'Today, 17:35',
  },
  {
    id: 'space-linalg',
    name: 'Visual Linear Algebra',
    subtitle: 'Eigen-Structures · Geometric Transformations',
    updatedAt: 'Yesterday',
  },
];

const INITIAL_NOTES_BLOCKS: MarkdownBlock[] = [
  {
    id: 'notes-sec-core',
    heading: 'Core Definition',
    body: 'Distributed Cognition treats thinking as something that extends beyond an individual brain into external notebooks, diagrams, and tools. Right now I mostly treat external artifacts as passive memory storage—places where a learner drops thoughts so working memory stays light.',
  },
  {
    id: 'notes-sec-hypotheses',
    heading: 'Working Hypotheses',
    body: '1. Externalization reduces cognitive load during synthesis.\n2. Spatial proximity on a canvas helps learners notice structural analogies across topics.\n3. Annotations work best when anchored directly to source paragraphs.',
    citationTarget: {
      artifactId: 'art-diagram-png',
      unitId: 'reg-external',
      label: 'Diagram.png · External Representation',
    },
  },
  {
    id: 'notes-sec-implications',
    heading: 'Design Implications for Lemma',
    body: 'Wandering Mode should let learners place heterogeneous fragments side by side, while keeping provenance links clickable back to the original document.',
    citationTarget: {
      artifactId: 'art-paper-pdf',
      unitId: 'pdf-p-intro-1',
      label: 'Paper.pdf · §1',
    },
  },
  {
    id: 'notes-sec-questions',
    heading: 'Open Questions',
    body: '• What separates a passive archive from an active cognitive artifact?\n• How do representational shifts (e.g., prose -> diagram -> structured notes) actually transform understanding rather than merely copying text?',
  },
];

export const INITIAL_ARTIFACTS: ArtifactItem[] = [
  {
    id: 'art-paper-pdf',
    spaceId: 'space-research',
    name: 'Paper.pdf',
    displayTitle: 'Cognition in the Wild & Socio-Technical Artifacts',
    type: 'pdf',
    extension: 'PDF',
    sizeLabel: '2.4 MB · 14 pages',
    updatedAt: 'Nov 29',
    metaAuthor: 'E. Hutchins & Hollan · Cognitive Science',
    summary:
      'Foundational framing of Distributed Cognition: cognitive work happens through propagation of representational state across internal memory, artifacts, and social media.',
    outline: [
      { id: 'ol-pdf-1', label: '§1. Beyond the Skull', targetUnitId: 'pdf-p-intro-1' },
      { id: 'ol-pdf-2', label: '§2. Coordination Across Media', targetUnitId: 'pdf-p-coord-1' },
      { id: 'ol-pdf-3', label: '§3.2 Representational State Propagation', targetUnitId: 'pdf-p-rep-1' },
      { id: 'ol-pdf-4', label: '§4. Epistemic Friction in Tools', targetUnitId: 'pdf-p-fric-1' },
    ],
    pdfSections: [
      {
        id: 'pdf-sec-1',
        sectionNumber: '§1',
        heading: 'Beyond the Skull: Unit of Cognitive Analysis',
        pageNumber: 2,
        paragraphs: [
          {
            id: 'pdf-p-intro-1',
            text: 'Classical cognitive science bounds cognition inside individual skin and skull. Distributed Cognition instead defines the functional unit of analysis as a socio-technical system composed of human actors, physical media, and structured representational artifacts.',
          },
          {
            id: 'pdf-p-intro-2',
            text: 'Crucially, cognitive artifacts do not simply amplify individual memory capacity; they alter the computational nature of the task itself by turning invisible mental operations into inspectable spatial manipulations.',
          },
        ],
      },
      {
        id: 'pdf-sec-2',
        sectionNumber: '§2',
        heading: 'Coordination Loops Across Human & Material Media',
        pageNumber: 5,
        paragraphs: [
          {
            id: 'pdf-p-coord-1',
            text: 'In collaborative settings, coordination emerges when partial results remain publicly legible in shared artifacts—allowing an actor or partner to pick up work without reconstructing the entire prior reasoning chain.',
            citationTarget: {
              artifactId: 'art-protocol-docx',
              unitId: 'docx-sec-2',
              label: 'See Observation_Protocol.docx · Sampling',
            },
          },
        ],
      },
      {
        id: 'pdf-sec-3',
        sectionNumber: '§3.2',
        heading: 'Representational State Propagation & Transformation',
        pageNumber: 9,
        paragraphs: [
          {
            id: 'pdf-p-rep-1',
            text: 'A cognitive system performs computation through the propagation of representational state across successive media: spoken hypothesis, marginalia, schematic diagram, and structured synthesis. Each translation reorganizes what relationships become salient.',
            citationTarget: {
              artifactId: 'art-diagram-png',
              unitId: 'reg-transform',
              label: 'See Diagram.png · State Transformation',
            },
          },
          {
            id: 'pdf-p-rep-2',
            text: 'Therefore, an artifact is never merely a passive storage vessel. When an external representation exposes invariants, constraints, or structural gaps, the artifact actively participates in reasoning rather than sitting idle after capture.',
          },
        ],
      },
      {
        id: 'pdf-sec-4',
        sectionNumber: '§4',
        heading: 'Design Principle: Productive Epistemic Friction',
        pageNumber: 12,
        paragraphs: [
          {
            id: 'pdf-p-fric-1',
            text: 'Automated tools that silently rewrite user artifacts destroy shared situational awareness. Effective workspaces preserve traceable transformations—making context retrieval, comparison, and proposed edits inspectable before commitment.',
          },
        ],
      },
    ],
    versions: [
      {
        version: 1,
        timestamp: 'Nov 29 · 14:20',
        author: 'Imported PDF',
        summary: 'Indexed 14 pages and 4 structured sections.',
      },
    ],
  },
  {
    id: 'art-notes-md',
    spaceId: 'space-research',
    name: 'Notes.md',
    displayTitle: 'Personal Research Notes — Distributed Cognition',
    type: 'markdown',
    extension: 'MD',
    sizeLabel: '3.8 KB · v1',
    updatedAt: 'Today, 16:10',
    metaAuthor: 'Ceaser · Personal Synthesis',
    summary:
      'Working research notes exploring how Distributed Cognition informs spatial learning tools, currently framed around external storage and spatial proximity.',
    outline: [
      { id: 'ol-md-1', label: 'Core Definition', targetUnitId: 'notes-sec-core' },
      { id: 'ol-md-2', label: 'Working Hypotheses', targetUnitId: 'notes-sec-hypotheses' },
      { id: 'ol-md-3', label: 'Design Implications', targetUnitId: 'notes-sec-implications' },
      { id: 'ol-md-4', label: 'Open Questions', targetUnitId: 'notes-sec-questions' },
    ],
    markdownBlocks: INITIAL_NOTES_BLOCKS,
    versions: [
      {
        version: 1,
        timestamp: 'Today · 16:10',
        author: 'Ceaser',
        summary: 'Initial synthesis draft framing external artifacts as memory offloading.',
        markdownBlocks: INITIAL_NOTES_BLOCKS,
      },
    ],
  },
  {
    id: 'art-diagram-png',
    spaceId: 'space-research',
    name: 'Diagram.png',
    displayTitle: 'Representational State Loop Across Media',
    type: 'image',
    extension: 'PNG',
    sizeLabel: '1600 × 980 px',
    updatedAt: 'Nov 30',
    metaAuthor: 'Visual Architecture Schematic',
    summary:
      'Interactive system diagram mapping how internal mental models, external artifacts, representational transformations, and socio-technical feedback close the cognitive loop.',
    outline: [
      { id: 'ol-dg-1', label: 'A · Internal Cognition', targetUnitId: 'reg-internal' },
      { id: 'ol-dg-2', label: 'B · External Representations', targetUnitId: 'reg-external' },
      { id: 'ol-dg-3', label: 'C · State Transformation', targetUnitId: 'reg-transform' },
      { id: 'ol-dg-4', label: 'D · Traceable Review Loop', targetUnitId: 'reg-review' },
    ],
    diagramRegions: [
      {
        id: 'reg-internal',
        code: 'A',
        title: 'Internal Working Memory',
        subtitle: 'Intent, tacit framing, attention focus',
        x: 48,
        y: 88,
        w: 220,
        h: 112,
        description:
          'Human investigator formulates questions and recognizes salience, constrained by narrow working-memory span.',
        linkedArtifactId: 'art-notes-md',
        linkedUnitId: 'notes-sec-core',
        linkedLabel: 'Notes.md · Core Definition',
      },
      {
        id: 'reg-external',
        code: 'B',
        title: 'External Representations',
        subtitle: 'Paper.pdf · Notes.md · Code · Slides',
        x: 368,
        y: 88,
        w: 244,
        h: 112,
        description:
          'Persistent media holding inspectable structure. Not passive storage: layout and notation reshape which patterns are visible.',
        linkedArtifactId: 'art-paper-pdf',
        linkedUnitId: 'pdf-p-intro-2',
        linkedLabel: 'Paper.pdf · §1 (Computational Shift)',
      },
      {
        id: 'reg-transform',
        code: 'C',
        title: 'Representational Transformation',
        subtitle: 'Propagation across prose, graph & diff',
        x: 368,
        y: 266,
        w: 244,
        h: 112,
        description:
          'Core Hutchins §3.2 mechanism: moving insight from PDF prose into schematic diagram or Markdown diff surfaces new constraints.',
        linkedArtifactId: 'art-paper-pdf',
        linkedUnitId: 'pdf-p-rep-1',
        linkedLabel: 'Paper.pdf · §3.2',
      },
      {
        id: 'reg-review',
        code: 'D',
        title: 'Traceable Review & Commit',
        subtitle: 'Visible provenance before state update',
        x: 48,
        y: 266,
        w: 220,
        h: 112,
        description:
          'Collaborative boundary where proposed edits expose diff and provenance so human judgment remains authoritative.',
        linkedArtifactId: 'art-paper-pdf',
        linkedUnitId: 'pdf-p-fric-1',
        linkedLabel: 'Paper.pdf · §4',
      },
    ],
    diagramEdges: [
      { from: 'reg-internal', to: 'reg-external', label: 'Externalize' },
      { from: 'reg-external', to: 'reg-transform', label: 'Re-represent' },
      { from: 'reg-transform', to: 'reg-review', label: 'Propose diff' },
      { from: 'reg-review', to: 'reg-internal', label: 'Verify & assimilate' },
    ],
    versions: [
      {
        version: 1,
        timestamp: 'Nov 30 · 11:05',
        author: 'Ceaser',
        summary: 'Annotated 4 cognitive loop regions.',
      },
    ],
  },
  {
    id: 'art-protocol-docx',
    spaceId: 'space-research',
    name: 'Observation_Protocol.docx',
    displayTitle: 'Field Observation Protocol — Workspace Ethnography',
    type: 'docx',
    extension: 'DOCX',
    sizeLabel: '420 KB · 5 pages',
    updatedAt: 'Nov 28',
    metaAuthor: 'Research Methods · Draft v2',
    summary:
      'Empirical study protocol specifying how to observe transitions between reading papers, sketching diagrams, and editing research notes.',
    outline: [
      { id: 'ol-doc-1', label: '1. Study Objective', targetUnitId: 'docx-sec-1' },
      { id: 'ol-doc-2', label: '2. Artifact Transition Sampling', targetUnitId: 'docx-sec-2' },
      { id: 'ol-doc-3', label: '3. Provenance Audit Rubric', targetUnitId: 'docx-sec-3' },
    ],
    docxBlocks: [
      {
        id: 'docx-sec-1',
        sectionTitle: '1. Study Objective',
        body: 'Evaluate whether making cross-artifact links and Agent operation steps visible increases conceptual synthesis quality compared with isolated chat sidebars.',
      },
      {
        id: 'docx-sec-2',
        sectionTitle: '2. Artifact Transition Sampling',
        body: 'Log every moment a participant shifts from a primary source document (PDF) to a schematic representation (Diagram) or synthesis document (Markdown). Record whether source provenance remains intact after edits.',
        reviewComment: {
          author: 'Dr. Lin',
          note: 'Align coding categories directly with trace_analyzer.ts event taxonomy.',
        },
      },
      {
        id: 'docx-sec-3',
        sectionTitle: '3. Provenance Audit Rubric',
        body: 'Every Agent-assisted edit must be scored on three dimensions: (a) source fidelity, (b) visibility of transformation rationale, and (c) reversibility via version history.',
      },
    ],
    versions: [
      {
        version: 1,
        timestamp: 'Nov 28 · 09:30',
        author: 'Ceaser',
        summary: 'Protocol drafted with Dr. Lin review notes.',
      },
    ],
  },
  {
    id: 'art-parser-code',
    spaceId: 'space-research',
    name: 'trace_analyzer.ts',
    displayTitle: 'Cognitive Trace & Provenance Parser',
    type: 'code',
    extension: 'TS',
    sizeLabel: '6.4 KB · 42 lines',
    updatedAt: 'Nov 29',
    metaAuthor: 'TypeScript Module',
    summary:
      'Computes representational transition chains across workspace artifacts and flags silent mutations lacking source provenance.',
    outline: [
      { id: 'ol-code-1', label: 'ArtifactTransition interface', targetUnitId: 'code-blk-1' },
      { id: 'ol-code-2', label: 'traceStatePropagation()', targetUnitId: 'code-blk-2' },
      { id: 'ol-code-3', label: 'verifyProvenanceInvariant()', targetUnitId: 'code-blk-3' },
    ],
    codeLanguage: 'typescript',
    codeBlocks: [
      {
        id: 'code-blk-1',
        symbolName: 'ArtifactTransition',
        startLine: 1,
        annotation: 'Defines typed edges connecting source passages to transformed artifacts.',
        lines: [
          'export interface ArtifactTransition {',
          '  sourceArtifactId: string;',
          '  targetArtifactId: string;',
          '  mediumShift: "prose->diagram" | "prose->note" | "code->note";',
          '  provenanceSection: string;',
          '}',
        ],
      },
      {
        id: 'code-blk-2',
        symbolName: 'traceStatePropagation()',
        startLine: 8,
        annotation: 'Operationalizes Hutchins §3.2 state propagation across heterogeneous media.',
        lines: [
          'export function traceStatePropagation(events: ArtifactTransition[]) {',
          '  return events.reduce<Record<string, string[]>>((acc, ev) => {',
          '    const chain = acc[ev.targetArtifactId] ?? [];',
          '    chain.push(`${ev.sourceArtifactId}#${ev.provenanceSection}`);',
          '    acc[ev.targetArtifactId] = chain;',
          '    return acc;',
          '  }, {});',
          '}',
        ],
      },
      {
        id: 'code-blk-3',
        symbolName: 'verifyProvenanceInvariant()',
        startLine: 17,
        annotation: 'Blocks unreviewed edits that lack explicit human confirmation.',
        lines: [
          'export function verifyProvenanceInvariant(approved: boolean, refs: string[]) {',
          '  if (!approved || refs.length === 0) {',
          '    throw new Error("Persistent artifact transform requires review + provenance.");',
          '  }',
          '  return { status: "verified", refCount: refs.length };',
          '}',
        ],
      },
    ],
    versions: [
      {
        version: 1,
        timestamp: 'Nov 29 · 19:15',
        author: 'Ceaser',
        summary: 'Implemented provenance invariant guard.',
      },
    ],
  },
  {
    id: 'art-slides-pptx',
    spaceId: 'space-research',
    name: 'Colloquium_Deck.pptx',
    displayTitle: 'Lab Seminar — From Passive Files to Cognitive Workspaces',
    type: 'presentation',
    extension: 'PPTX',
    sizeLabel: '4.1 MB · 3 slides',
    updatedAt: 'Today, 10:00',
    metaAuthor: 'Weekly Lab Colloquium',
    summary:
      'Three-slide research deck framing why AI collaborators must operate on inspectable multi-artifact contexts instead of opaque chat boxes.',
    outline: [
      { id: 'ol-sl-1', label: 'Slide 1 · Problem Statement', targetUnitId: 'slide-1' },
      { id: 'ol-sl-2', label: 'Slide 2 · Representational Loop', targetUnitId: 'slide-2' },
      { id: 'ol-sl-3', label: 'Slide 3 · Reviewable Transforms', targetUnitId: 'slide-3' },
    ],
    slides: [
      {
        id: 'slide-1',
        slideNumber: 1,
        title: 'Why File Managers + Chatbots Fragment Cognition',
        subtitle: 'Separating reading, synthesis, and AI conversation breaks representational continuity.',
        bullets: [
          {
            id: 'sl-1-b1',
            text: 'File trees hide conceptual relationships across PDFs, diagrams, and code.',
          },
          {
            id: 'sl-1-b2',
            text: 'Conventional chat windows obscure which document passage an AI actually used.',
          },
        ],
        speakerNotes: 'Open with the Hutchins unit-of-analysis shift from Paper.pdf §1.',
      },
      {
        id: 'slide-2',
        slideNumber: 2,
        title: 'Representational State Propagation Across Artifacts',
        subtitle: 'Cognition lives in the transitions between media—not inside any single file.',
        bullets: [
          {
            id: 'sl-2-b1',
            text: 'PDF prose clarifies theory; Diagram.png exposes loop topology; Notes.md crystallizes personal framing.',
          },
          {
            id: 'sl-2-b2',
            text: 'Navigable provenance anchors turn every cross-reference into a single step.',
          },
        ],
        speakerNotes: 'Point directly to Region B & C in Diagram.png during live walkthrough.',
        diagramRef: {
          artifactId: 'art-diagram-png',
          unitId: 'reg-transform',
          label: 'Inspect Diagram.png · State Transformation',
        },
      },
      {
        id: 'slide-3',
        slideNumber: 3,
        title: 'Human-Governed Artifact Transformation',
        subtitle: 'Never silently overwrite personal knowledge artifacts.',
        bullets: [
          {
            id: 'sl-3-b1',
            text: 'Expose operation sequence (Locate → Extract → Navigate → Compare → Compose).',
          },
          {
            id: 'sl-3-b2',
            text: 'Require explicit diff review with source citations and version history.',
          },
        ],
        speakerNotes: 'Connect to verifyProvenanceInvariant() in trace_analyzer.ts.',
      },
    ],
    versions: [
      {
        version: 1,
        timestamp: 'Today · 10:00',
        author: 'Ceaser',
        summary: 'Prepared 3-slide seminar deck.',
      },
    ],
  },
  // Secondary space artifacts
  {
    id: 'art-linalg-pdf',
    spaceId: 'space-linalg',
    name: 'Eigen_Visual_Paper.pdf',
    displayTitle: 'Geometric Invariance Under Linear Shear',
    type: 'pdf',
    extension: 'PDF',
    sizeLabel: '1.1 MB · 6 pages',
    updatedAt: 'Nov 26',
    metaAuthor: 'Linear Algebra Visual Notes',
    summary:
      'Visual treatise explaining eigenvectors as axes that experience pure scalar stretch without rotational drift.',
    outline: [
      { id: 'ol-la-1', label: '§1. Invariant Spans', targetUnitId: 'la-pdf-1' },
    ],
    pdfSections: [
      {
        id: 'la-sec-1',
        sectionNumber: '§1',
        heading: 'Invariant Directions Under Linear Transformation',
        pageNumber: 1,
        paragraphs: [
          {
            id: 'la-pdf-1',
            text: 'When a shear matrix transforms the 2D plane, almost every vector rotates off its original span. Eigenvectors remain collinear with their starting ray, scaled solely by λ.',
          },
        ],
      },
    ],
    versions: [
      {
        version: 1,
        timestamp: 'Nov 26',
        author: 'Imported PDF',
        summary: 'Initial lecture paper.',
      },
    ],
  },
  {
    id: 'art-linalg-md',
    spaceId: 'space-linalg',
    name: 'Eigen_Notes.md',
    displayTitle: 'Personal Notes — Diagonalization Intuition',
    type: 'markdown',
    extension: 'MD',
    sizeLabel: '1.9 KB · v1',
    updatedAt: 'Nov 27',
    metaAuthor: 'Ceaser',
    summary: 'Connecting invariant vector axes to compositional skeletons in abstract painting.',
    outline: [
      { id: 'ol-lamd-1', label: 'Geometric Anchor', targetUnitId: 'la-md-1' },
    ],
    markdownBlocks: [
      {
        id: 'la-md-1',
        heading: 'Geometric Anchor',
        body: 'In an eigenbasis, complex coupled matrix transformations collapse into independent stretches along orthogonal or invariant axes.',
      },
    ],
    versions: [
      {
        version: 1,
        timestamp: 'Nov 27',
        author: 'Ceaser',
        summary: 'Drafted eigenbasis intuition.',
      },
    ],
  },
];

export const INITIAL_ARTIFACT_RELATIONS: ArtifactRelation[] = [
  {
    id: 'rel-1',
    sourceId: 'art-paper-pdf',
    targetId: 'art-diagram-png',
    verb: 'theorizes',
    detail: '§3.2 state propagation across media models Loop B→C',
    sourceUnitId: 'pdf-p-rep-1',
    targetUnitId: 'reg-transform',
  },
  {
    id: 'rel-2',
    sourceId: 'art-notes-md',
    targetId: 'art-paper-pdf',
    verb: 'synthesizes',
    detail: 'Personal synthesis grounded in §1 & §3.2',
    sourceUnitId: 'notes-sec-core',
    targetUnitId: 'pdf-p-intro-1',
  },
  {
    id: 'rel-3',
    sourceId: 'art-diagram-png',
    targetId: 'art-slides-pptx',
    verb: 'illustrates',
    detail: 'Visual anchor for Slide 2 seminar walkthrough',
    sourceUnitId: 'reg-transform',
    targetUnitId: 'slide-2',
  },
  {
    id: 'rel-4',
    sourceId: 'art-protocol-docx',
    targetId: 'art-paper-pdf',
    verb: 'operationalizes',
    detail: 'Ethnographic sampling of §2 coordination loops',
    sourceUnitId: 'docx-sec-2',
    targetUnitId: 'pdf-p-coord-1',
  },
  {
    id: 'rel-5',
    sourceId: 'art-parser-code',
    targetId: 'art-protocol-docx',
    verb: 'instruments',
    detail: 'Logs artifact transitions & enforces provenance invariant',
    sourceUnitId: 'code-blk-2',
    targetUnitId: 'docx-sec-3',
  },
  {
    id: 'rel-6',
    sourceId: 'art-linalg-md',
    targetId: 'art-linalg-pdf',
    verb: 'synthesizes',
    detail: 'Links shear invariance to eigenbasis intuition',
    sourceUnitId: 'la-md-1',
    targetUnitId: 'la-pdf-1',
  },
];

export const DEMO_STEP_PROMPTS = [
  {
    id: 'demo-compare',
    stepNumber: '01',
    shortLabel: 'Compare Paper.pdf vs Notes.md',
    prompt:
      'Compare the concept of Distributed Cognition in this paper with my personal research notes.',
  },
  {
    id: 'demo-transform',
    stepNumber: '02',
    shortLabel: 'Add insights to Notes.md',
    prompt: 'Add the new insights from this paper to my research notes.',
  },
];

export const PROPOSED_INSIGHT_BLOCK: MarkdownBlock = {
  id: 'notes-sec-propagation',
  heading: 'Representational State Propagation (from Paper.pdf §3.2 & §4)',
  body: '• Artifacts are active computational media, not just passive memory storage: transforming an idea across prose, Diagram.png, and Notes.md surfaces structural relationships that stay invisible inside a single medium.\n• Coordination depends on public legibility of partial reasoning chains across representations.\n• Any AI-proposed transformation must expose provenance and a reviewable diff before modifying personal notes.',
  isNew: true,
  citationTarget: {
    artifactId: 'art-paper-pdf',
    unitId: 'pdf-p-rep-1',
    label: 'Paper.pdf · §3.2 & §4',
  },
};

export function generateArtifactAgentResponse(params: {
  prompt: string;
  activeArtifact: ArtifactItem;
  selection: ArtifactSelectionTarget | null;
  artifacts: ArtifactItem[];
}): Omit<ArtifactAgentTurn, 'id' | 'role' | 'timestamp'> {
  const q = params.prompt.toLowerCase();
  const notesArt =
    params.artifacts.find((a) => a.id === 'art-notes-md') || params.activeArtifact;
  const paperArt =
    params.artifacts.find((a) => a.id === 'art-paper-pdf') || params.activeArtifact;

  const isTransformRequest =
    q.includes('add') ||
    q.includes('update') ||
    q.includes('insight') ||
    q.includes('propose') ||
    q.includes('edit') ||
    q.includes('写入') ||
    q.includes('加入') ||
    q.includes('更新') ||
    q.includes('整理');

  const isCompareRequest =
    q.includes('compare') ||
    q.includes('distributed cognition') ||
    q.includes('difference') ||
    q.includes('notes') ||
    q.includes('对比') ||
    q.includes('差异');

  if (isTransformRequest) {
    const existingCore = notesArt.markdownBlocks?.[0]?.body || '';
    const beforePreview = `## Core Definition\n${existingCore.slice(0, 128)}...\n\n## Open Questions\n• What separates a passive archive from an active cognitive artifact?`;
    const afterPreview = `## Core Definition\n${existingCore.slice(0, 128)}...\n\n+ ## ${PROPOSED_INSIGHT_BLOCK.heading}\n+ ${PROPOSED_INSIGHT_BLOCK.body.split('\n').join('\n+ ')}\n\n## Open Questions\n• What separates a passive archive from an active cognitive artifact?`;

    return {
      text: `I synthesized the key distinctions from Paper.pdf (§3.2 and §4) alongside Diagram.png (Region C) and prepared a non-destructive edit proposal for Notes.md. Review the diff and provenance below before committing.`,
      contextSnapshot: [paperArt.name, notesArt.name, 'Diagram.png'],
      operations: [
        {
          id: `op-1-${Date.now()}`,
          phase: 'Locate',
          label: 'Locate target synthesis section in Notes.md',
          detail: 'Matched Open Questions & Core Definition in Notes.md (v1).',
          artifactId: 'art-notes-md',
          unitId: 'notes-sec-core',
        },
        {
          id: `op-2-${Date.now()}`,
          phase: 'Extract',
          label: 'Extract representational propagation claims from Paper.pdf',
          detail: 'Retrieved §3.2 (state propagation across media) and §4 (traceable friction).',
          artifactId: 'art-paper-pdf',
          unitId: 'pdf-p-rep-1',
        },
        {
          id: `op-3-${Date.now()}`,
          phase: 'Navigate',
          label: 'Cross-check Diagram.png transformation loop',
          detail: 'Verified Region C alignment with media translation hypothesis.',
          artifactId: 'art-diagram-png',
          unitId: 'reg-transform',
        },
        {
          id: `op-4-${Date.now()}`,
          phase: 'Compare',
          label: 'Identify unaddressed gaps in Notes.md',
          detail: 'Notes.md lacked active computational transformation & coordination legibility.',
          artifactId: 'art-notes-md',
          unitId: 'notes-sec-questions',
        },
        {
          id: `op-5-${Date.now()}`,
          phase: 'Compose',
          label: 'Compose reviewable diff proposal (v1 → v2)',
          detail: 'Prepared structured Markdown block with inline source provenance.',
          artifactId: 'art-notes-md',
          unitId: 'notes-sec-implications',
        },
      ],
      proposedEdit: {
        id: `prop-${Date.now()}`,
        targetArtifactId: 'art-notes-md',
        targetArtifactName: 'Notes.md',
        title: 'Append Representational State Propagation insights from Paper.pdf',
        rationale:
          'Directly answers the two Open Questions in Notes.md by contrasting passive storage with active state propagation (§3.2) and traceable human review (§4).',
        beforeExcerpt: beforePreview,
        afterExcerpt: afterPreview,
        newBlock: PROPOSED_INSIGHT_BLOCK,
        provenance: [
          {
            artifactId: 'art-paper-pdf',
            unitId: 'pdf-p-rep-1',
            label: 'Paper.pdf · §3.2 Representational State Propagation',
            excerpt:
              'A cognitive system performs computation through the propagation of representational state across successive media.',
          },
          {
            artifactId: 'art-paper-pdf',
            unitId: 'pdf-p-fric-1',
            label: 'Paper.pdf · §4 Traceable Transformations',
            excerpt:
              'Effective workspaces preserve traceable transformations—making context retrieval, comparison, and proposed edits inspectable.',
          },
          {
            artifactId: 'art-diagram-png',
            unitId: 'reg-transform',
            label: 'Diagram.png · Region C',
            excerpt: 'Moving insight across prose, diagram, and notes surfaces new constraints.',
          },
        ],
        status: 'pending',
      },
      followUpSuggestions: [
        'Inspect Diagram.png Region C to verify the loop topology',
        'Check trace_analyzer.ts provenance invariant',
      ],
    };
  }

  if (isCompareRequest) {
    return {
      text: `Both Paper.pdf and your personal Notes.md ground cognition outside the individual mind, yet they differ sharply on what cognitive artifacts actually do: your notes currently frame artifacts as passive memory offloading, whereas Paper.pdf (§3.2) defines cognition as active propagation and transformation of representational state across media.`,
      contextSnapshot: ['Paper.pdf (§1, §3.2, §4)', 'Notes.md (v1)', 'Diagram.png'],
      operations: [
        {
          id: `op-c1-${Date.now()}`,
          phase: 'Locate',
          label: 'Locate Paper.pdf in Research Space',
          detail: 'Opened Hutchins & Hollan (14 pages), indexed §1–§4.',
          artifactId: 'art-paper-pdf',
          unitId: 'pdf-p-intro-1',
        },
        {
          id: `op-c2-${Date.now()}`,
          phase: 'Extract',
          label: 'Extract Distributed Cognition definitions',
          detail: 'Captured §1 unit-of-analysis & §3.2 state propagation passages.',
          artifactId: 'art-paper-pdf',
          unitId: 'pdf-p-rep-1',
        },
        {
          id: `op-c3-${Date.now()}`,
          phase: 'Navigate',
          label: 'Navigate to personal Notes.md & Diagram.png',
          detail: 'Retrieved Core Definition, Open Questions, and Region B/C.',
          artifactId: 'art-notes-md',
          unitId: 'notes-sec-core',
        },
        {
          id: `op-c4-${Date.now()}`,
          phase: 'Compare',
          label: 'Align claims & detect conceptual divergence',
          detail: 'Identified passive storage framing vs. active representational computation.',
          artifactId: 'art-notes-md',
          unitId: 'notes-sec-questions',
        },
        {
          id: `op-c5-${Date.now()}`,
          phase: 'Compose',
          label: 'Compose grounded comparison with citations',
          detail: 'Structured convergence, gap analysis, and source links.',
          artifactId: 'art-paper-pdf',
          unitId: 'pdf-p-rep-2',
        },
      ],
      findings: [
        {
          id: 'find-1',
          category: 'Convergence',
          title: 'Shared boundary shift: cognition extends across external artifacts',
          detail:
            'Both Paper.pdf (§1) and Notes.md (Core Definition) reject skull-bound individualism and emphasize working-memory relief through persistent external representations.',
          citations: [
            {
              artifactId: 'art-paper-pdf',
              unitId: 'pdf-p-intro-1',
              label: 'Paper.pdf · §1 Beyond the Skull',
              excerpt:
                'Distributed Cognition instead defines the functional unit of analysis as a socio-technical system.',
            },
            {
              artifactId: 'art-notes-md',
              unitId: 'notes-sec-core',
              label: 'Notes.md · Core Definition',
              excerpt:
                'Distributed Cognition treats thinking as something that extends beyond an individual brain.',
            },
          ],
        },
        {
          id: 'find-2',
          category: 'Divergence',
          title: 'Passive memory vessel (Notes.md) vs. active computation across media (Paper.pdf §3.2)',
          detail:
            'Your Notes.md currently treats artifacts primarily as places to store thoughts. Paper.pdf (§3.2) argues artifacts actively reshape the cognitive task when state propagates from prose → Diagram.png → structured synthesis.',
          citations: [
            {
              artifactId: 'art-paper-pdf',
              unitId: 'pdf-p-rep-2',
              label: 'Paper.pdf · §3.2 Active Artifact',
              excerpt:
                'Therefore, an artifact is never merely a passive storage vessel... the artifact actively participates in reasoning.',
            },
            {
              artifactId: 'art-diagram-png',
              unitId: 'reg-transform',
              label: 'Diagram.png · Region C',
              excerpt: 'Representational Transformation across prose, graph & diff.',
            },
          ],
        },
        {
          id: 'find-3',
          category: 'Synthesis',
          title: 'Public legibility & reviewable friction resolve your Open Questions',
          detail:
            'Paper.pdf §2 & §4 show that socio-technical collaboration works only when partial reasoning states and edits stay inspectable rather than hidden.',
          citations: [
            {
              artifactId: 'art-paper-pdf',
              unitId: 'pdf-p-fric-1',
              label: 'Paper.pdf · §4 Epistemic Friction',
              excerpt:
                'Automated tools that silently rewrite user artifacts destroy shared situational awareness.',
            },
          ],
        },
      ],
      followUpSuggestions: [
        'Add the new insights from this paper to my research notes.',
        'Show how Diagram.png Region C operationalizes §3.2',
      ],
    };
  }

  // Contextual general query tailored to current active artifact / selection
  const targetLabel = params.selection
    ? `${params.activeArtifact.name} (${params.selection.unitLabel})`
    : params.activeArtifact.name;

  return {
    text: `Inspecting ${targetLabel}: this unit sits inside the ${params.activeArtifact.type.toUpperCase()} layer of Research Space and connects directly to neighboring artifacts through explicit provenance links. You can ask me to compare it against another artifact or propose an inspectable update to Notes.md.`,
    contextSnapshot: [targetLabel, 'Research Space'],
    operations: [
      {
        id: `op-g1-${Date.now()}`,
        phase: 'Locate',
        label: `Locate active context in ${params.activeArtifact.name}`,
        detail: params.selection?.excerpt
          ? `Focused excerpt: "${params.selection.excerpt.slice(0, 72)}..."`
          : params.activeArtifact.summary,
        artifactId: params.activeArtifact.id,
        unitId: params.selection?.unitId,
      },
      {
        id: `op-g2-${Date.now()}`,
        phase: 'Extract',
        label: 'Extract structural anchors & cross-references',
        detail: `Mapped ${params.activeArtifact.outline.length} structural outline anchors.`,
        artifactId: params.activeArtifact.id,
        unitId: params.activeArtifact.outline[0]?.targetUnitId,
      },
      {
        id: `op-g3-${Date.now()}`,
        phase: 'Navigate',
        label: 'Traverse linked artifacts in Research Space',
        detail: 'Checked relationships with Paper.pdf, Notes.md, and Diagram.png.',
        artifactId: 'art-diagram-png',
        unitId: 'reg-external',
      },
      {
        id: `op-g4-${Date.now()}`,
        phase: 'Compare',
        label: 'Cross-check consistency across media',
        detail: 'Verified alignment between theoretical claims and workspace instrumentation.',
        artifactId: 'art-notes-md',
        unitId: 'notes-sec-implications',
      },
      {
        id: `op-g5-${Date.now()}`,
        phase: 'Compose',
        label: 'Compose contextual summary',
        detail: 'Prepared direct source links for one-click navigation.',
        artifactId: params.activeArtifact.id,
        unitId: params.selection?.unitId,
      },
    ],
    findings: [
      {
        id: `find-ctx-${Date.now()}`,
        category: 'Synthesis',
        title: `Context anchor: ${targetLabel}`,
        detail: params.selection?.excerpt || params.activeArtifact.summary,
        citations: [
          {
            artifactId: params.activeArtifact.id,
            unitId: params.selection?.unitId || params.activeArtifact.outline[0]?.targetUnitId,
            label: targetLabel,
            excerpt: params.selection?.excerpt || params.activeArtifact.summary,
          },
          {
            artifactId: 'art-notes-md',
            unitId: 'notes-sec-implications',
            label: 'Notes.md · Design Implications',
            excerpt: 'Keep provenance links clickable back to the original document.',
          },
        ],
      },
    ],
    followUpSuggestions: [
      'Compare the concept of Distributed Cognition in this paper with my personal research notes.',
      'Add the new insights from this paper to my research notes.',
    ],
  };
}
