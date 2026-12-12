import type { GridOrientation } from './gridContent';

export type VoiceWeightTier = 'grid-light' | 'canvas-medium' | 'wandering-heavy';

export type VoiceCueTargetType = 'grid-block' | 'canvas-node' | 'canvas-edge' | 'cafe-menu' | 'wandering-card' | 'pdf-line';

export interface VoiceCanvasCue {
  id: string;
  targetType: VoiceCueTargetType;
  targetId: string;
  /** Token index inside utteranceSegments[] when this cue fires */
  segmentIndex: number;
  label: string;
}

export interface VoiceUtteranceSegment {
  text: string;
  lang?: 'zh-CN' | 'es-ES';
  durationMs: number;
  isSentenceEnd?: boolean;
  cueTargetId?: string;
}

export interface VoiceRuntimeTrace {
  perception: string;
  decisionNode: string;
  reason: string;
  dataMutation: string;
}

export interface VoicePhonemeCheck {
  word: string;
  ipa: string;
  targetPhoneme: string;
  score: number;
  status: 'pass' | 'drift' | 'skipped-mixed';
  tipDirect: string;
  tipSocratic: string;
  tipReframed: string;
}

export interface CafeMenuItem {
  id: string;
  esName: string;
  zhName: string;
  price: string;
  note: string;
}

export const CAFE_MENU_ITEMS: CafeMenuItem[] = [
  {
    id: 'menu-cortado',
    esName: 'Cortado',
    zhName: '意式浓缩加少许热奶',
    price: '2,20 €',
    note: '马德里下午最常见的经典点单',
  },
  {
    id: 'menu-cafe-solo',
    esName: 'Café solo',
    zhName: '单份浓缩黑咖啡',
    price: '1,90 €',
    note: '尾音 /e/ 需保持舌位靠前轻亮',
  },
  {
    id: 'menu-cafe-con-leche',
    esName: 'Café con leche',
    zhName: '经典热拿铁咖啡',
    price: '2,40 €',
    note: '可搭配「para llevar」外带',
  },
  {
    id: 'menu-tostada',
    esName: 'Tostada con tomate',
    zhName: '番茄橄榄油烤面包',
    price: '3,10 €',
    note: '常与虚拟式礼貌请求连用',
  },
];

export interface VoiceQuickAction {
  id: string;
  label: string;
  userUtterance: string;
  description: string;
  orientations?: GridOrientation[];
  requiresCafeStage?: boolean;
  /** Whether this action tests read-only refusal in Canvas */
  isReadOnlyGuardrailTest?: boolean;
}

export const GRID_QUICK_ACTIONS: VoiceQuickAction[] = [
  {
    id: 'grid-read-suggestion',
    label: '朗读今日建议',
    userUtterance: '今天建议先做什么？',
    description: '只读播报今日推进与注意力诊断，不展开多轮闲聊',
    orientations: ['goal'],
  },
  {
    id: 'grid-voice-15min',
    label: '今天只有 15 分钟',
    userUtterance: '今天只有 15 分钟',
    description: '语音微调当日容量，聚焦单点切片',
    orientations: ['goal'],
  },
  {
    id: 'grid-create-cafe-goal',
    label: '两周后要在咖啡馆点单',
    userUtterance: '两周后要在咖啡馆点单',
    description: '语音创建或锚定 Goal / 线程（含 Top-2 低置信度确认）',
    orientations: ['goal'],
  },
  {
    id: 'grid-explore-excerpt',
    label: '朗读一段摘录',
    userUtterance: '朗读《百年孤独》与直觉跃迁摘录',
    description: '朗读 Explore 推荐切片，附带同步卡片高亮',
    orientations: ['explore'],
  },
  {
    id: 'grid-explore-question',
    label: '语音提一个新问题',
    userUtterance: '为什么特征向量方向和抽象画的留白让我想到同一件事？',
    description: '记录一条开放追问，存入探索线程',
    orientations: ['explore'],
  },
  {
    id: 'grid-reflect-change',
    label: '我相比六个月前变了什么',
    userUtterance: '相比六个月前我变了什么？',
    description: '朗读半年认知对照，记录一句反思回应',
    orientations: ['reflect'],
  },
];

export const CANVAS_QUICK_ACTIONS: VoiceQuickAction[] = [
  {
    id: 'canvas-ask-edge',
    label: '这条连线是什么？',
    userUtterance: '这条连线是什么？',
    description: '只读解释当前选中节点/跨界连线的演化理由',
  },
  {
    id: 'canvas-ask-six-months',
    label: '六个月前我怎么想？',
    userUtterance: '六个月前我怎么想？',
    description: '调取半年对照快照（thenQuote → nowQuote）',
  },
  {
    id: 'canvas-readonly-guard',
    label: '试着语音改图（验证只读）',
    userUtterance: '帮我把这个节点删掉',
    description: '验证 Canvas 中权重原则：只读不写回结构',
    isReadOnlyGuardrailTest: true,
  },
];

export const WANDERING_QUICK_ACTIONS: VoiceQuickAction[] = [
  {
    id: 'wandering-open-cafe',
    label: 'Café español 点单演练',
    userUtterance: '开始 Café español 咖啡馆点单角色扮演',
    description: '多音色切换 + 词级画布高亮 + 回合末音素纠音闭环',
    requiresCafeStage: true,
  },
  {
    id: 'wandering-new-thread',
    label: '口述新建桌面线程',
    userUtterance: '帮我记一下：练习虚拟式礼貌点单时总是忘记用 quisiera',
    description: '直接在 Wandering 桌面生成一张可拖拽线索卡片',
  },
  {
    id: 'wandering-read-card',
    label: '朗读当前焦点摘要',
    userUtterance: '帮我读一下这个线程的核心线索',
    description: '伴随卡片高亮，只播报当前上下文重点',
  },
];

export interface CafeTurnScript {
  id: string;
  stepTitle: string;
  persona: 'waiter' | 'companion';
  personaLabel: string;
  userPromptLabel?: string;
  userUtterance?: string;
  segmentsDirect: VoiceUtteranceSegment[];
  segmentsSocratic: VoiceUtteranceSegment[];
  segmentsReframed: VoiceUtteranceSegment[];
  phonemeCheck?: VoicePhonemeCheck;
  runtimeTrace: VoiceRuntimeTrace;
  autoCrystallizeArtifact?: {
    title: string;
    detail: string;
  };
}

export const CAFE_ROLEPLAY_TURNS: Record<
  'opening' | 'attempt-gop' | 'attempt-mixed' | 'attempt-pass',
  CafeTurnScript
> = {
  opening: {
    id: 'cafe-turn-opening',
    stepTitle: 'Turn 1 · 侍者音色切入与菜单同步高亮',
    persona: 'waiter',
    personaLabel: '侍者 · Madrid',
    segmentsDirect: [
      {
        text: '¡Hola, buenas tardes! ',
        lang: 'es-ES',
        durationMs: 1450,
        isSentenceEnd: true,
      },
      {
        text: '¿Qué te pongo hoy? ',
        lang: 'es-ES',
        durationMs: 1300,
        isSentenceEnd: true,
      },
      {
        text: 'Tenemos cortado, ',
        lang: 'es-ES',
        durationMs: 1150,
        cueTargetId: 'menu-cortado',
      },
      {
        text: 'café solo ',
        lang: 'es-ES',
        durationMs: 950,
        cueTargetId: 'menu-cafe-solo',
      },
      {
        text: 'y tostada con tomate.',
        lang: 'es-ES',
        durationMs: 1350,
        isSentenceEnd: true,
        cueTargetId: 'menu-tostada',
      },
    ],
    segmentsSocratic: [
      {
        text: '¡Buenas tardes! ',
        lang: 'es-ES',
        durationMs: 1200,
        isSentenceEnd: true,
      },
      {
        text: '¿Qué vas a tomar? ',
        lang: 'es-ES',
        durationMs: 1250,
        isSentenceEnd: true,
      },
      {
        text: '你可以先看看 cortado 或 café solo，试着用西语点单。',
        lang: 'zh-CN',
        durationMs: 2400,
        isSentenceEnd: true,
        cueTargetId: 'menu-cortado',
      },
    ],
    segmentsReframed: [
      {
        text: '换个轻松问法：¡Hola! ¿Te apetece un café con leche ',
        lang: 'es-ES',
        durationMs: 2100,
        cueTargetId: 'menu-cafe-con-leche',
      },
      {
        text: 'o una tostada con tomate?',
        lang: 'es-ES',
        durationMs: 1650,
        isSentenceEnd: true,
        cueTargetId: 'menu-tostada',
      },
    ],
    runtimeTrace: {
      perception: 'S1 Wandering·重 + S3 角色切换提示音 + S5 canvas_cues 词级绑定',
      decisionNode: 'C2 导演引擎切入侍者音色，播报词同步点亮菜单卡片',
      reason: '处于 Café español 角色扮演片段且未开启「别打扰」',
      dataMutation: 'L1 Event(roleplay_started) · 原始音频不留存',
    },
  },
  'attempt-gop': {
    id: 'cafe-turn-gop',
    stepTitle: 'Turn 2 · 回合末单音素 GOP 纠音（最多 1-2 个）',
    persona: 'companion',
    personaLabel: 'Rym · 语音同伴',
    userPromptLabel: '试说「Quiero un café」（含 /e/ 偏后）',
    userUtterance: 'Quiero un café',
    segmentsDirect: [
      {
        text: '整句语序很自然。',
        lang: 'zh-CN',
        durationMs: 1250,
        isSentenceEnd: true,
        cueTargetId: 'menu-cafe-solo',
      },
      {
        text: '只微调一个音素：café 尾音 /e/ 略偏后，',
        lang: 'zh-CN',
        durationMs: 2100,
        cueTargetId: 'gop-phoneme-e',
      },
      {
        text: '舌尖轻抵下齿，再带礼貌尾词试一次：Quiero un café, por favor.',
        lang: 'zh-CN',
        durationMs: 2600,
        isSentenceEnd: true,
        cueTargetId: 'menu-cafe-solo',
      },
    ],
    segmentsSocratic: [
      {
        text: '我听懂了你要点黑咖啡。',
        lang: 'zh-CN',
        durationMs: 1400,
        isSentenceEnd: true,
        cueTargetId: 'menu-cafe-solo',
      },
      {
        text: '你感觉 café 最后一个音 /e/ 口腔位置是不是稍微靠后了？自己轻抵下齿再试一遍看看。',
        lang: 'zh-CN',
        durationMs: 2800,
        isSentenceEnd: true,
        cueTargetId: 'gop-phoneme-e',
      },
    ],
    segmentsReframed: [
      {
        text: '换个直观比喻：把 café 的尾音想成短促明快的“欸”，别拖成浑厚的“鹅”。',
        lang: 'zh-CN',
        durationMs: 2600,
        isSentenceEnd: true,
        cueTargetId: 'gop-phoneme-e',
      },
    ],
    phonemeCheck: {
      word: 'café',
      ipa: '/kaˈfe/',
      targetPhoneme: '/e/',
      score: 58,
      status: 'drift',
      tipDirect: '仅标注 1 个音素：café 尾音 /e/（GOP 58）略偏后，舌尖轻抵下齿即清亮。',
      tipSocratic: '重点听尾音 /e/：试着先发短促前元音再把重音落在第二个音节。',
      tipReframed: '用日常节拍记：ca-FÉ 像轻点桌面一下，第二拍干脆收住。',
    },
    runtimeTrace: {
      perception: 'S4 回合结束触发对齐 + GOP（未在说话中打断）',
      decisionNode: 'C2 切回同伴音色（提示音 1 拍）· 限制最多 1 个音素反馈',
      reason: '遵守「回合结束才评估」与「每回合最多纠 1–2 个音素」护栏',
      dataMutation: 'L2 Evidence(phoneme_e_drift: 58) → 不覆写长期 Belief',
    },
  },
  'attempt-mixed': {
    id: 'cafe-turn-mixed',
    stepTitle: 'Turn 2B · 中西混说句降级护栏（不做音素评分）',
    persona: 'companion',
    personaLabel: 'Rym · 语音同伴',
    userPromptLabel: '试说混说句「我想要 un café」',
    userUtterance: '我想要 un café',
    segmentsDirect: [
      {
        text: '收到你的点单意图：一杯黑咖啡。',
        lang: 'zh-CN',
        durationMs: 1550,
        isSentenceEnd: true,
        cueTargetId: 'menu-cafe-solo',
      },
      {
        text: '这句是中西混说，系统自动跳过音素级评分，已按语义确认；整句可以试试 Quiero un café.',
        lang: 'zh-CN',
        durationMs: 2700,
        isSentenceEnd: true,
        cueTargetId: 'menu-cortado',
      },
    ],
    segmentsSocratic: [
      {
        text: '语义已经确认。混说句我们不做音素打分，',
        lang: 'zh-CN',
        durationMs: 1800,
        cueTargetId: 'menu-cafe-solo',
      },
      {
        text: '要不要试着把前半句“我想要”也换成西语 Quiero 串成一句？',
        lang: 'zh-CN',
        durationMs: 2200,
        isSentenceEnd: true,
      },
    ],
    segmentsReframed: [
      {
        text: '先说意思再补音：混用中英文/西语非常正常，只需把核心动词替换成 Quiero 就顺畅了。',
        lang: 'zh-CN',
        durationMs: 2500,
        isSentenceEnd: true,
      },
    ],
    phonemeCheck: {
      word: '我想要 un café',
      ipa: 'Mixed-Language Utterance',
      targetPhoneme: '跳过音素评分',
      score: 100,
      status: 'skipped-mixed',
      tipDirect: '检测到中/西混说句：遵守「混说句不做音素级评分」规则，退回语义确认。',
      tipSocratic: '语义已准确理解，混说句不扣分；可直接尝试纯西语整句。',
      tipReframed: '已安全退回文本语义确认，避免跨语种声学模型误判。',
    },
    runtimeTrace: {
      perception: 'S4 语种边界检测：zh-CN + es-ES Code-Switching',
      decisionNode: 'C2 跳过 GOP 声学打分 · 退回语义文本确认',
      reason: 'Master Plan 硬规则：混说句不做音素级评分，避免误报错',
      dataMutation: 'L1 Event(code_switch_confirmed) · L2 跳过音素证据写入',
    },
  },
  'attempt-pass': {
    id: 'cafe-turn-pass',
    stepTitle: 'Turn 3 · 重试通过 + 工件「点单三句」沉淀 + 朗读下一步',
    persona: 'waiter',
    personaLabel: '侍者 → 同伴联动',
    userPromptLabel: '重试通过「Quiero un café, por favor」',
    userUtterance: 'Quiero un café, por favor',
    segmentsDirect: [
      {
        text: '¡Perfecto, enseguida te lo traigo! ',
        lang: 'es-ES',
        durationMs: 1650,
        isSentenceEnd: true,
        cueTargetId: 'menu-cafe-solo',
      },
      {
        text: '尾音 /e/ 非常清晰（GOP 94）。已为你沉淀工件「点单三句」，',
        lang: 'zh-CN',
        durationMs: 2300,
        cueTargetId: 'artifact-order-3',
      },
      {
        text: '下一步任务：试着用虚拟式礼貌改单，询问能否换成燕麦奶。',
        lang: 'zh-CN',
        durationMs: 2400,
        isSentenceEnd: true,
      },
    ],
    segmentsSocratic: [
      {
        text: '¡Muy bien, ahora mismo sale! ',
        lang: 'es-ES',
        durationMs: 1500,
        isSentenceEnd: true,
        cueTargetId: 'menu-cafe-solo',
      },
      {
        text: '刚才这句很地道，已存入「点单三句」。下一步你想先练改单还是结账？',
        lang: 'zh-CN',
        durationMs: 2400,
        isSentenceEnd: true,
        cueTargetId: 'artifact-order-3',
      },
    ],
    segmentsReframed: [
      {
        text: '¡Genial! 这次重音和尾音都在点上了。工件「点单三句」已存好，继续挑战下一句礼貌请求。',
        lang: 'zh-CN',
        durationMs: 2500,
        isSentenceEnd: true,
        cueTargetId: 'artifact-order-3',
      },
    ],
    phonemeCheck: {
      word: 'café, por favor',
      ipa: '/kaˈfe poɾ faˈβoɾ/',
      targetPhoneme: '/e/ · GOP 94',
      score: 94,
      status: 'pass',
      tipDirect: '/e/ 发音清亮稳定，侍者已接单并沉淀「点单三句」卡片至桌面与画布。',
      tipSocratic: '节奏与元音准确度达标（94 分），已自动保存本次三句模板。',
      tipReframed: '发音自然度通过，B1 口语信心值提升至 0.71。',
    },
    runtimeTrace: {
      perception: 'S4 GOP=/e/ 94 通过 + S5 工件写入确认',
      decisionNode: 'C2 生成工件「点单三句」并更新 Mastery Belief (0.64 → 0.71)',
      reason: '用户完成自修正闭环，触发 L3 Artifact 与 L4 Belief 更新',
      dataMutation: 'L3 Artifact「点单三句」+ L4 Belief(b1_ordering: 0.71)',
    },
    autoCrystallizeArtifact: {
      title: '点单三句 · Café español',
      detail: 'Quiero un café, por favor / ¿Me pone un cortado? / Para llevar, gracias.',
    },
  },
};

export interface VoiceTop2Disambiguation {
  id: string;
  question: string;
  userText: string;
  optionA: { label: string; actionType: 'create-goal' | 'open-cafe' };
  optionB: { label: string; actionType: 'create-goal' | 'open-cafe' };
}
