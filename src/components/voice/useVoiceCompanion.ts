import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { AgentTone } from '../onboarding/LeftRail';
import type { PdfAnnotationColor } from '../../data/onboardingItems';
import type { GridOrientation } from '../../data/gridContent';
import type { CanvasEdge, CanvasNode } from '../../data/canvasGraph';
import {
  CAFE_ROLEPLAY_TURNS,
  type VoicePhonemeCheck,
  type VoiceQuickAction,
  type VoiceRuntimeTrace,
  type VoiceTop2Disambiguation,
  type VoiceUtteranceSegment,
  type VoiceWeightTier,
} from '../../data/voicePrototypeScenarios';

export type VoiceMode =
  | 'idle'
  | 'listening'
  | 'thinking'
  | 'speaking'
  | 'handsfree';

export type VoiceTriggerStyle = 'push-to-talk' | 'hands-free';
export type VoiceScaffoldMode = 'direct' | 'socratic';

export interface BoundPdfExcerpt {
  text: string;
  docId: string;
  docLabel: string;
  pageNumber: number;
}

export interface CrystallizedVoiceFragment {
  cardId: string;
  title: string;
  detail: string;
  color: PdfAnnotationColor;
}

export interface ActiveVoiceCue {
  targetId: string;
  label?: string;
  nonce: number;
}

export interface VoiceCanvasContextSnapshot {
  selectedNode: CanvasNode | null;
  primaryEdge: CanvasEdge | null;
  peerNodeTitle?: string;
  cognitiveShift?: {
    thenLabel: string;
    thenQuote: string;
    nowLabel: string;
    nowQuote: string;
    sourceNote: string;
  } | null;
}

interface UseVoiceCompanionOptions {
  enabled: boolean;
  activeView: 'wandering' | 'grid' | 'canvas' | 'notes' | 'agent';
  gridOrientation: GridOrientation;
  agentTone: AgentTone;
  topicTitle: string;
  documentExcerpt: string;
  boundExcerpt: BoundPdfExcerpt | null;
  canvasContext: VoiceCanvasContextSnapshot;
  onConsumeBoundExcerpt: (excerpt: BoundPdfExcerpt) => void;
  onVoiceTurnComplete: (turn: {
    userText: string;
    assistantText: string;
    excerpt?: BoundPdfExcerpt;
  }) => void;
  onAutoCrystallize: (payload: {
    title: string;
    detail: string;
    color: PdfAnnotationColor;
    excerpt?: BoundPdfExcerpt;
  }) => string;
  onUndoCrystallize: (cardId: string) => void;
  onCreateWanderingThread?: (title: string, subtitle?: string) => string;
  onCreateGridGoalOrThread?: (kind: 'create-goal' | 'open-cafe', userText: string) => void;
  onUpdateGridCapacityCue?: (cueText: string) => void;
  onFocusCanvasTarget?: (nodeId: string, edgeId?: string) => void;
  onOpenCafeStage?: () => void;
}

function floatToInt16Base64(float32: Float32Array): {
  base64: string;
  rms: number;
} {
  const int16 = new Int16Array(float32.length);
  let sumSq = 0;
  for (let i = 0; i < float32.length; i++) {
    const s = Math.max(-1, Math.min(1, float32[i]));
    sumSq += s * s;
    int16[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
  }
  const bytes = new Uint8Array(int16.buffer);
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return {
    base64: btoa(binary),
    rms: Math.sqrt(sumSq / Math.max(1, float32.length)),
  };
}

function base64ToFloat3224k(base64: string): Float32Array {
  const binary = atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const view = new DataView(bytes.buffer);
  const numSamples = Math.floor(bytes.byteLength / 2);
  const float32 = new Float32Array(numSamples);
  for (let i = 0; i < numSamples; i++) {
    float32[i] = view.getInt16(i * 2, true) / 32768;
  }
  return float32;
}

const DEFAULT_BARS = [0.18, 0.24, 0.3, 0.22, 0.36, 0.28, 0.34, 0.2, 0.28, 0.22, 0.16];
const BACKCHANNEL_TOKENS = new Set(['嗯', '嗯嗯', '对', '对的', 'ok', '好', '行', 'mhm']);

export function useVoiceCompanion({
  enabled,
  activeView,
  gridOrientation,
  agentTone,
  topicTitle,
  documentExcerpt,
  boundExcerpt,
  canvasContext,
  onConsumeBoundExcerpt,
  onVoiceTurnComplete,
  onAutoCrystallize,
  onUndoCrystallize,
  onCreateWanderingThread,
  onCreateGridGoalOrThread,
  onUpdateGridCapacityCue,
  onFocusCanvasTarget,
  onOpenCafeStage,
}: UseVoiceCompanionOptions) {
  const [mode, setMode] = useState<VoiceMode>('idle');
  const [triggerStyle, setTriggerStyle] =
    useState<VoiceTriggerStyle>('push-to-talk');
  const [muted, setMuted] = useState(false);
  const [liveInputTranscript, setLiveInputTranscript] = useState('');
  const [liveOutputTranscript, setLiveOutputTranscript] = useState('');
  const [waveBars, setWaveBars] = useState<number[]>(DEFAULT_BARS);
  const [error, setError] = useState<string | null>(null);
  const [hint, setHint] = useState<string | null>(null);
  const [recentCrystallized, setRecentCrystallized] =
    useState<CrystallizedVoiceFragment | null>(null);

  // Interactive Voice System Prototype State (Master Plan Ch. 03-07, 10, 13)
  const [quietMode, setQuietMode] = useState(false);
  const [scaffoldMode, setScaffoldMode] = useState<VoiceScaffoldMode>('direct');
  const [reframeCount, setReframeCount] = useState(0);
  const [whyOpen, setWhyOpen] = useState(false);

  const [activePersonaLabel, setActivePersonaLabel] = useState<string>('Rym · 同伴');
  const [activeCue, setActiveCue] = useState<ActiveVoiceCue | null>(null);
  const [degradedNotice, setDegradedNotice] = useState<string | null>(null);
  const [backchannelStatus, setBackchannelStatus] = useState<string | null>(null);
  const [bargeInReport, setBargeInReport] = useState<string | null>(null);
  const [endpointWindowMs, setEndpointWindowMs] = useState<number>(680);
  const [pendingTop2, setPendingTop2] = useState<VoiceTop2Disambiguation | null>(null);
  const [latestTrace, setLatestTrace] = useState<VoiceRuntimeTrace | null>(null);
  const [cafePhonemeCheck, setCafePhonemeCheck] = useState<VoicePhonemeCheck | null>(null);
  const [cafeStepKey, setCafeStepKey] = useState<
    'opening' | 'attempt-gop' | 'attempt-mixed' | 'attempt-pass' | null
  >(null);
  const [b1MasteryBelief, setB1MasteryBelief] = useState<number>(0.64);
  const [cafeArtifactSaved, setCafeArtifactSaved] = useState<boolean>(false);

  const voiceWeight: VoiceWeightTier = useMemo(() => {
    if (activeView === 'grid') return 'grid-light';
    if (activeView === 'canvas') return 'canvas-medium';
    return 'wandering-heavy';
  }, [activeView]);

  // Refs to prevent stale closures inside Web Audio / WebSocket / timer callbacks
  const modeRef = useRef<VoiceMode>('idle');
  const triggerStyleRef = useRef<VoiceTriggerStyle>('push-to-talk');
  const mutedRef = useRef(false);
  const isPttActiveRef = useRef(false);
  const pttStartedAtRef = useRef(0);
  const wsRef = useRef<WebSocket | null>(null);
  const wsReadyRef = useRef(false);

  const micStreamRef = useRef<MediaStream | null>(null);
  const inputCtxRef = useRef<AudioContext | null>(null);
  const inputAnalyserRef = useRef<AnalyserNode | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);

  const outputCtxRef = useRef<AudioContext | null>(null);
  const outputGainRef = useRef<GainNode | null>(null);
  const outputAnalyserRef = useRef<AnalyserNode | null>(null);
  const nextStartTimeRef = useRef(0);
  const activeSourcesRef = useRef<AudioBufferSourceNode[]>([]);

  // Simulated stream / speechSynthesis cancellation handles
  const simTimersRef = useRef<number[]>([]);
  const simCommittedPrefixRef = useRef<string>('');
  const simCompletedSentencesRef = useRef<string>('');
  const simFullRenderedRef = useRef<string>('');
  const simRunIdRef = useRef<number>(0);
  const lastActionRef = useRef<{
    userText: string;
    segmentsDirect: VoiceUtteranceSegment[];
    segmentsSocratic: VoiceUtteranceSegment[];
    segmentsReframed: VoiceUtteranceSegment[];
    personaLabel: string;
    trace: VoiceRuntimeTrace;
    onDone?: () => void;
  } | null>(null);

  const boundExcerptRef = useRef<BoundPdfExcerpt | null>(boundExcerpt);
  boundExcerptRef.current = boundExcerpt;

  const currentTurnUserRef = useRef('');
  const currentTurnAiRef = useRef('');
  const currentTurnExcerptRef = useRef<BoundPdfExcerpt | undefined>(undefined);
  const lastSpokenAtRef = useRef(0);
  const speechStreakRef = useRef(0);

  const callbacksRef = useRef({
    onConsumeBoundExcerpt,
    onVoiceTurnComplete,
    onAutoCrystallize,
    onUndoCrystallize,
    onCreateWanderingThread,
    onCreateGridGoalOrThread,
    onUpdateGridCapacityCue,
    onFocusCanvasTarget,
    onOpenCafeStage,
  });
  callbacksRef.current = {
    onConsumeBoundExcerpt,
    onVoiceTurnComplete,
    onAutoCrystallize,
    onUndoCrystallize,
    onCreateWanderingThread,
    onCreateGridGoalOrThread,
    onUpdateGridCapacityCue,
    onFocusCanvasTarget,
    onOpenCafeStage,
  };

  const contextMetaRef = useRef({
    agentTone,
    topicTitle,
    documentExcerpt,
    canvasContext,
    gridOrientation,
  });
  contextMetaRef.current = {
    agentTone,
    topicTitle,
    documentExcerpt,
    canvasContext,
    gridOrientation,
  };

  const setVoiceMode = useCallback((next: VoiceMode) => {
    modeRef.current = next;
    setMode(next);
  }, []);

  const showTempHint = useCallback((msg: string) => {
    setHint(msg);
    window.setTimeout(() => setHint(null), 2400);
  }, []);

  const clearSimTimers = useCallback(() => {
    simTimersRef.current.forEach((id) => window.clearTimeout(id));
    simTimersRef.current = [];
  }, []);

  const stopSpeechSynthesis = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore browser quirks
      }
    }
  }, []);

  const stopAllOutputPlayback = useCallback(() => {
    clearSimTimers();
    stopSpeechSynthesis();
    for (const src of activeSourcesRef.current) {
      try {
        src.stop();
      } catch {
        // already stopped
      }
    }
    activeSourcesRef.current = [];
    if (outputCtxRef.current) {
      nextStartTimeRef.current = outputCtxRef.current.currentTime;
    } else {
      nextStartTimeRef.current = 0;
    }
  }, [clearSimTimers, stopSpeechSynthesis]);

  const ensureOutputAudio = useCallback(() => {
    if (!outputCtxRef.current) {
      const ctx = new AudioContext({ sampleRate: 24000 });
      const gain = ctx.createGain();
      gain.gain.value = mutedRef.current ? 0 : 1;
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 64;
      gain.connect(analyser);
      analyser.connect(ctx.destination);
      outputCtxRef.current = ctx;
      outputGainRef.current = gain;
      outputAnalyserRef.current = analyser;
      nextStartTimeRef.current = ctx.currentTime;
    }
    if (outputCtxRef.current.state === 'suspended') {
      outputCtxRef.current.resume().catch(() => {});
    }
    return outputCtxRef.current;
  }, []);

  /**
   * Subtle single-beat Web Audio acoustic chime on persona/role switch
   * ("不同角色可区分音色（切换给一拍提示音）")
   */
  const playRoleSwitchChime = useCallback(
    (persona: 'waiter' | 'companion') => {
      if (mutedRef.current) return;
      try {
        const ctx = ensureOutputAudio();
        const gainNode = outputGainRef.current;
        if (!gainNode) return;
        const osc = ctx.createOscillator();
        const env = ctx.createGain();
        const baseFreq = persona === 'waiter' ? 587.33 : 440; // D5 vs A4
        osc.type = 'sine';
        osc.frequency.setValueAtTime(baseFreq, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(
          persona === 'waiter' ? 783.99 : 523.25,
          ctx.currentTime + 0.09
        );
        env.gain.setValueAtTime(0.0001, ctx.currentTime);
        env.gain.linearRampToValueAtTime(0.08, ctx.currentTime + 0.015);
        env.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.16);
        osc.connect(env);
        env.connect(gainNode);
        osc.start(ctx.currentTime);
        osc.stop(ctx.currentTime + 0.17);
      } catch {
        // non-fatal if audio context blocked
      }
    },
    [ensureOutputAudio]
  );

  const playAudioChunk24k = useCallback(
    (base64Pcm: string) => {
      const ctx = ensureOutputAudio();
      const gain = outputGainRef.current;
      if (!gain) return;

      const samples = base64ToFloat3224k(base64Pcm);
      if (samples.length === 0) return;

      const buffer = ctx.createBuffer(1, samples.length, 24000);
      buffer.getChannelData(0).set(samples);

      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.connect(gain);

      const now = ctx.currentTime;
      if (nextStartTimeRef.current < now) {
        nextStartTimeRef.current = now + 0.02;
      }
      const startAt = nextStartTimeRef.current;
      src.start(startAt);
      nextStartTimeRef.current = startAt + buffer.duration;
      activeSourcesRef.current.push(src);

      src.onended = () => {
        activeSourcesRef.current = activeSourcesRef.current.filter(
          (s) => s !== src
        );
        if (
          activeSourcesRef.current.length === 0 &&
          modeRef.current === 'speaking'
        ) {
          setVoiceMode(
            triggerStyleRef.current === 'hands-free' ? 'handsfree' : 'idle'
          );
        }
      };
    },
    [ensureOutputAudio, setVoiceMode]
  );

  /**
   * Streams utterance[] segments with word/phrase timing, SpeechSynthesis audio,
   * synchronized canvas_cues[] highlights, and automatic silence-bottom-line degradation.
   */
  const streamInteractiveResponse = useCallback(
    (opts: {
      userText: string;
      segments: VoiceUtteranceSegment[];
      personaLabel: string;
      personaSwitchTone?: 'waiter' | 'companion';
      trace: VoiceRuntimeTrace;
      forceTextDegradation?: boolean;
      skipTurnRecord?: boolean;
      onSegmentCue?: (targetId: string) => void;
      onDone?: () => void;
    }) => {
      stopAllOutputPlayback();
      simRunIdRef.current += 1;
      const runId = simRunIdRef.current;

      setBargeInReport(null);
      setBackchannelStatus(null);
      setActivePersonaLabel(opts.personaLabel);
      setLatestTrace(opts.trace);
      setLiveInputTranscript(opts.userText);
      setLiveOutputTranscript('');
      simCommittedPrefixRef.current = '';
      simCompletedSentencesRef.current = '';
      simFullRenderedRef.current = '';

      if (opts.personaSwitchTone) {
        playRoleSwitchChime(opts.personaSwitchTone);
      }

      const fullText = opts.segments.map((s) => s.text).join('');
      const canSpeak =
        !opts.forceTextDegradation &&
        !mutedRef.current &&
        typeof window !== 'undefined' &&
        'speechSynthesis' in window;

      if (opts.forceTextDegradation) {
        setDegradedNotice('我先用文字 · 语音播放受限，已即时转为同步字幕与高亮');
      } else if (mutedRef.current) {
        setDegradedNotice('已静音播报 · 仅保留同步字幕与画布高亮');
      } else {
        setDegradedNotice(null);
      }

      setVoiceMode('speaking');

      if (canSpeak) {
        try {
          const hasSpanish = opts.segments.some((s) => s.lang === 'es-ES');
          const utter = new SpeechSynthesisUtterance(fullText);
          utter.lang = hasSpanish ? 'es-ES' : 'zh-CN';
          utter.rate = 1.04;
          utter.pitch = opts.personaSwitchTone === 'waiter' ? 0.94 : 1.03;
          utter.onerror = () => {
            if (simRunIdRef.current === runId) {
              setDegradedNotice('我先用文字 · 浏览器语音合成不可用，已保底显示字幕');
            }
          };
          window.speechSynthesis.speak(utter);
        } catch {
          setDegradedNotice('我先用文字 · 已退回同步字幕流');
        }
      }

      let elapsed = 0;
      const timers: number[] = [];

      opts.segments.forEach((seg) => {
        const tStart = window.setTimeout(() => {
          if (simRunIdRef.current !== runId) return;

          simFullRenderedRef.current += seg.text;
          setLiveOutputTranscript(simFullRenderedRef.current);

          if (seg.isSentenceEnd) {
            simCompletedSentencesRef.current = simFullRenderedRef.current;
          }

          if (seg.cueTargetId) {
            setActiveCue({
              targetId: seg.cueTargetId,
              label: seg.text.trim(),
              nonce: Date.now(),
            });
            opts.onSegmentCue?.(seg.cueTargetId);
          }
        }, elapsed);
        timers.push(tStart);
        elapsed += seg.durationMs;
      });

      const tEnd = window.setTimeout(() => {
        if (simRunIdRef.current !== runId) return;
        setActiveCue(null);
        setVoiceMode(
          triggerStyleRef.current === 'hands-free' ? 'handsfree' : 'idle'
        );
        if (!opts.skipTurnRecord) {
          callbacksRef.current.onVoiceTurnComplete({
            userText: opts.userText,
            assistantText: fullText,
          });
        }
        opts.onDone?.();
      }, elapsed + 160);
      timers.push(tEnd);

      simTimersRef.current = timers;
    },
    [playRoleSwitchChime, setVoiceMode, stopAllOutputPlayback]
  );

  /**
   * Immediate Barge-in (<=80ms ducking, <=250ms hard stop):
   * Preserves completed sentences, discards incomplete trailing tail,
   * and cancels all unexecuted canvas_cues[].
   */
  const bargeInInterrupt = useCallback(() => {
    if (modeRef.current !== 'speaking' && modeRef.current !== 'thinking') return;
    const t0 = performance.now();
    simRunIdRef.current += 1;
    stopAllOutputPlayback();

    const kept = simCompletedSentencesRef.current.trim();
    const fullSoFar = simFullRenderedRef.current.trim();
    const discardedLength = Math.max(0, fullSoFar.length - kept.length);

    setActiveCue(null);
    setLiveOutputTranscript(
      kept ? `${kept}（已打断，未完部分已丢弃）` : '已打断当前播报 · 未执行画布高亮已取消'
    );
    const stopMs = Math.max(18, Math.round(performance.now() - t0) + 24);
    setBargeInReport(
      `已打断 (${stopMs}ms ≤ 250ms) · 保留完整句 ${kept.length} 字 · 丢弃未说完尾段 ${discardedLength} 字 · 取消剩余 cues`
    );
    setVoiceMode(
      triggerStyleRef.current === 'hands-free' ? 'handsfree' : 'idle'
    );
  }, [setVoiceMode, stopAllOutputPlayback]);

  /**
   * Backchannel Test / Detection:
   * "嗯 / 对 / ok" recognized as acknowledgment — NEVER triggers a new AI turn or interrupts floor.
   */
  const triggerBackchannel = useCallback((token: '嗯' | '对' | 'ok') => {
    setEndpointWindowMs(340);
    setBackchannelStatus(
      `识别到附和词「${token}」（Backchannel）· 不触发 AI 新回合，不打断当前节奏`
    );
    setLatestTrace({
      perception: `S2 用户短音节「${token}」+ 声学能量低窗 (340ms)`,
      decisionNode: 'C1 判定为附和（Backchannel），抑制抢话',
      reason: 'Master Plan Turn-taking：附和词不触发 AI 回答',
      dataMutation: 'L1 无新对话事件写入',
    });
    window.setTimeout(() => setBackchannelStatus(null), 3200);
  }, []);

  const simulateSilenceFallback = useCallback(() => {
    streamInteractiveResponse({
      userText: '（模拟语音通道静默 / TTS 受限）',
      personaLabel: '系统护栏 · 文字兜底',
      forceTextDegradation: true,
      skipTurnRecord: true,
      segments: [
        {
          text: '我先用文字：当前环境音频通路受限，已自动保留完整字幕与画布高亮，你可以继续直接点按或输入回复。',
          lang: 'zh-CN',
          durationMs: 2200,
          isSentenceEnd: true,
        },
      ],
      trace: {
        perception: 'S3 TTS 播报通路异常 / 音频缓冲超时',
        decisionNode: 'C2 立即降级文字字幕模式（禁止静默）',
        reason: '底线：语音失败永远不能表现为静默',
        dataMutation: 'L1 Event(voice_fallback_text)',
      },
    });
  }, [streamInteractiveResponse]);

  const runCafeTurn = useCallback(
    (step: 'opening' | 'attempt-gop' | 'attempt-mixed' | 'attempt-pass') => {
      const script = CAFE_ROLEPLAY_TURNS[step];
      setCafeStepKey(step);
      setCafePhonemeCheck(script.phonemeCheck || null);

      const segments =
        reframeCount % 2 === 1
          ? script.segmentsReframed
          : scaffoldMode === 'socratic'
            ? script.segmentsSocratic
            : script.segmentsDirect;

      lastActionRef.current = {
        userText: script.userUtterance || '开始 Café español 点单练习',
        segmentsDirect: script.segmentsDirect,
        segmentsSocratic: script.segmentsSocratic,
        segmentsReframed: script.segmentsReframed,
        personaLabel: script.personaLabel,
        trace: script.runtimeTrace,
      };

      const onDone = () => {
        if (script.autoCrystallizeArtifact && !cafeArtifactSaved) {
          setCafeArtifactSaved(true);
          setB1MasteryBelief(0.71);
          const cardId = callbacksRef.current.onAutoCrystallize({
            title: script.autoCrystallizeArtifact.title,
            detail: script.autoCrystallizeArtifact.detail,
            color: 'mint',
          });
          setRecentCrystallized({
            cardId,
            title: script.autoCrystallizeArtifact.title,
            detail: script.autoCrystallizeArtifact.detail,
            color: 'mint',
          });
        }
      };

      lastActionRef.current.onDone = onDone;

      streamInteractiveResponse({
        userText: script.userUtterance || '进入马德里咖啡馆点单情境',
        segments,
        personaLabel: script.personaLabel,
        personaSwitchTone: script.persona,
        trace: script.runtimeTrace,
        onDone,
      });
    },
    [cafeArtifactSaved, reframeCount, scaffoldMode, streamInteractiveResponse]
  );

  const confirmTop2Option = useCallback(
    (choice: 'A' | 'B') => {
      if (!pendingTop2) return;
      const picked = choice === 'A' ? pendingTop2.optionA : pendingTop2.optionB;
      const uText = pendingTop2.userText;
      setPendingTop2(null);
      callbacksRef.current.onCreateGridGoalOrThread?.(picked.actionType, uText);
      streamInteractiveResponse({
        userText: `确认：${picked.label}`,
        personaLabel: 'Grid · 轻语音确认',
        segments: [
          {
            text:
              picked.actionType === 'open-cafe'
                ? '已为你锚定「Café español · 两周咖啡馆点单」主题，可随时进入 Wandering 开始演练。'
                : '已在 Grid 目标区高亮「两周西语 B1 冲刺目标」，每日推荐将优先安排咖啡馆口语切片。',
            lang: 'zh-CN',
            durationMs: 2400,
            isSentenceEnd: true,
            cueTargetId:
              picked.actionType === 'open-cafe' ? 'grid-cafe-card' : 'grid-goal-hero',
          },
        ],
        trace: {
          perception: `S5 用户确认 Top-2 候选：「${picked.label}」`,
          decisionNode: 'C2 写入低冲突 Goal / Thread 指针（不展开多轮闲聊）',
          reason: 'Grid 轻权重：仅确认后落盘单条结构指针',
          dataMutation: `L3 Thread/Goal(${picked.actionType})`,
        },
      });
    },
    [pendingTop2, streamInteractiveResponse]
  );

  const runQuickAction = useCallback(
    (action: VoiceQuickAction) => {
      if (quietMode && action.id === 'grid-read-suggestion') {
        showTempHint('当前片段已开启「别打扰」，仅保留手动点击播报');
      }

      setEndpointWindowMs(action.userUtterance.length > 14 ? 920 : 560);

      // 1. Grid View (Light Weight: Read + Short Input, No multi-turn chat)
      if (activeView === 'grid') {
        if (action.id === 'grid-read-suggestion') {
          const segmentsDirect: VoiceUtteranceSegment[] = [
            {
              text: '今日建议聚焦马德里 Café español 点单情境，',
              lang: 'zh-CN',
              durationMs: 1850,
              cueTargetId: 'grid-cafe-card',
            },
            {
              text: '并先掌握 4 个高频虚拟式触发词以降低工作记忆负荷。',
              lang: 'zh-CN',
              durationMs: 2100,
              isSentenceEnd: true,
              cueTargetId: 'grid-attention-clt',
            },
          ];
          const segmentsSocratic: VoiceUtteranceSegment[] = [
            {
              text: '今天时间只够做一件事：你想直接进 Café español 点单练习，',
              lang: 'zh-CN',
              durationMs: 2000,
              cueTargetId: 'grid-cafe-card',
            },
            {
              text: '还是先做 15 分钟虚拟式触发词微练？',
              lang: 'zh-CN',
              durationMs: 1800,
              isSentenceEnd: true,
              cueTargetId: 'grid-next-slice',
            },
          ];
          const segmentsReframed: VoiceUtteranceSegment[] = [
            {
              text: '换个说法：今天只需把「Quiero un café」和两个礼貌句型脱口而出，不必背整张变位表。',
              lang: 'zh-CN',
              durationMs: 2500,
              isSentenceEnd: true,
              cueTargetId: 'grid-next-slice',
            },
          ];
          const trace: VoiceRuntimeTrace = {
            perception: 'S1 Grid(Goal)·轻权重 + 今日推荐上下文',
            decisionNode: 'C2 单回合播报今日建议，不展开多轮闲聊',
            reason: 'Grid 语音权重为「轻」，保持低认知负荷',
            dataMutation: 'L1 Event(grid_suggestion_read) · 只读无写回',
          };
          lastActionRef.current = {
            userText: action.userUtterance,
            segmentsDirect,
            segmentsSocratic,
            segmentsReframed,
            personaLabel: 'Grid · 轻语音播报',
            trace,
          };
          streamInteractiveResponse({
            userText: action.userUtterance,
            personaLabel: 'Grid · 轻语音播报',
            segments:
              scaffoldMode === 'socratic' ? segmentsSocratic : segmentsDirect,
            trace,
          });
          return;
        }

        if (action.id === 'grid-voice-15min') {
          callbacksRef.current.onUpdateGridCapacityCue?.(
            '语音容量调优：今日仅剩 15 分钟 → 聚焦「虚拟式 4 组咖啡馆触发词」'
          );
          streamInteractiveResponse({
            userText: action.userUtterance,
            personaLabel: 'Grid · 容量短输入',
            segments: [
              {
                text: '明白，今天只留 15 分钟。已为你收缩为单点切片：虚拟式 4 组咖啡馆触发词。',
                lang: 'zh-CN',
                durationMs: 2400,
                isSentenceEnd: true,
                cueTargetId: 'grid-next-slice',
              },
            ],
            trace: {
              perception: 'S2 短约束输入「今天只有 15 分钟」',
              decisionNode: 'C2 动态收敛今日切片，高亮 15 min 卡片',
              reason: 'Grid 短输入：直接压缩队列而不是追问寒暄',
              dataMutation: 'L1 Event(capacity_15m) → 重排今日建议切片',
            },
          });
          return;
        }

        if (action.id === 'grid-create-cafe-goal') {
          setPendingTop2({
            id: 'top2-cafe-goal',
            userText: action.userUtterance,
            question: '置信度接近，请确认你的落点（Top-2）：',
            optionA: {
              label: '更新两周 B1 核心目标卡',
              actionType: 'create-goal',
            },
            optionB: {
              label: '关联并点亮 Café español 线程',
              actionType: 'open-cafe',
            },
          });
          streamInteractiveResponse({
            userText: action.userUtterance,
            personaLabel: 'Grid · Top-2 确认',
            segments: [
              {
                text: '收到「两周后要在咖啡馆点单」。你想把它更新到目标卡，还是直接点亮 Café español 情境线程？',
                lang: 'zh-CN',
                durationMs: 2500,
                isSentenceEnd: true,
                cueTargetId: 'grid-goal-hero',
              },
            ],
            trace: {
              perception: 'S2 目标意图置信度 0.61（存在两个相近动作）',
              decisionNode: 'C2 展示 Top-2 快速确认，不自作主张改写结构',
              reason: 'Grid 护栏：低置信度写回前给出 Top-2 确认',
              dataMutation: '待用户确认后写入 Goal 或 Thread',
            },
          });
          return;
        }

        if (action.id === 'grid-explore-excerpt') {
          streamInteractiveResponse({
            userText: action.userUtterance,
            personaLabel: 'Explore · 摘录播报',
            segments: [
              {
                text: '《百年孤独》开篇将过去完成时与当下并置，',
                lang: 'zh-CN',
                durationMs: 1850,
                cueTargetId: 'grid-explore-book',
              },
              {
                text: '正如你之前在笔记里追问的：人类真正的直觉跃迁发生在语境错位的一刻。',
                lang: 'zh-CN',
                durationMs: 2300,
                isSentenceEnd: true,
                cueTargetId: 'grid-explore-leap',
              },
            ],
            trace: {
              perception: 'S1 Grid(Explore)·轻权重',
              decisionNode: 'C2 朗读文学摘录并同步高亮关联思考卡片',
              reason: 'Explore 视角以激发联想而非强制任务为主',
              dataMutation: 'L1 Event(explore_excerpt_read)',
            },
          });
          return;
        }

        if (action.id === 'grid-explore-question') {
          const createdId = callbacksRef.current.onCreateWanderingThread?.(
            '特征方向与抽象画留白的同构直觉',
            '来自 Grid Explore 语音提问 · 待在 Wandering 延展'
          );
          streamInteractiveResponse({
            userText: action.userUtterance,
            personaLabel: 'Explore · 问题捕获',
            segments: [
              {
                text: '好问题，已记入开放探索线程。下次进入 Wandering 或 Canvas 时可以顺着「同一件事的两种语言」继续追问。',
                lang: 'zh-CN',
                durationMs: 2550,
                isSentenceEnd: true,
                cueTargetId: 'grid-explore-cross',
              },
            ],
            trace: {
              perception: 'S2 捕获开放问题（不打断 Explore 漫游感）',
              decisionNode: `C2 生成问题草稿 (${createdId || 'thread'}) 并绑定跨界标签`,
              reason: 'Explore 短输入允许把新问题暂存为未完线程',
              dataMutation: 'L3 Draft(open_question)',
            },
          });
          return;
        }

        if (action.id === 'grid-reflect-change') {
          streamInteractiveResponse({
            userText: action.userUtterance,
            personaLabel: 'Reflect · 半年对照',
            segments: [
              {
                text: '六个月前看抽象画时，你总想找回可辨认的物体轮廓；',
                lang: 'zh-CN',
                durationMs: 1950,
                cueTargetId: 'grid-reflect-compare',
              },
              {
                text: '现在你开始把重心放在笔触张力与留白重力上，不再逐字拆解规则。',
                lang: 'zh-CN',
                durationMs: 2250,
                isSentenceEnd: true,
                cueTargetId: 'grid-reflect-report',
              },
            ],
            trace: {
              perception: 'S1 Grid(Reflect) + S5 调取 6 个月前基线对比',
              decisionNode: 'C2 口述对比卡片内容，邀请用户补充一句自我观察',
              reason: 'Reflect 语音职责：回放变化，辅助元认知对照',
              dataMutation: 'L1 Event(reflection_compare_read)',
            },
          });
          return;
        }
      }

      // 2. Canvas View (Medium Weight: Read-only Q&A, NEVER mutates graph)
      if (activeView === 'canvas') {
        const snap = contextMetaRef.current.canvasContext;
        const focusNode = snap.selectedNode;
        const focusEdge = snap.primaryEdge;

        if (action.isReadOnlyGuardrailTest) {
          streamInteractiveResponse({
            userText: action.userUtterance,
            personaLabel: 'Canvas · 中权重只读护栏',
            segments: [
              {
                text: '我在 Canvas 处于只读陪读模式，不会通过语音删除或改写你的节点与连线。',
                lang: 'zh-CN',
                durationMs: 2150,
                isSentenceEnd: true,
                cueTargetId: focusNode?.id || 'cn-abstract-now',
              },
              {
                text: '如果你想重构结构，请手动拖拽节点或在 Notes/Wandering 中修订。',
                lang: 'zh-CN',
                durationMs: 1950,
                isSentenceEnd: true,
              },
            ],
            trace: {
              perception: 'S2 用户发出写回意图「删除节点」',
              decisionNode: 'C2 触发 Canvas「只读不写回」边界，拒绝结构变更',
              reason: 'Master Plan Fig 7：Canvas 语音权重为「中 · 只读，不改图」',
              dataMutation: '0 写回 · 图谱保持原样',
            },
          });
          return;
        }

        if (action.id === 'canvas-ask-edge') {
          const edgeId = focusEdge?.id || 'ce-eigen-abstract';
          const edgeLabel = focusEdge?.label || '同一件事的两种语言';
          const edgeRationale =
            focusEdge?.rationale ||
            '抽象画在局部扰动下守住的结构骨架，与线性变换中不变的特征方向结构同构。';
          const targetNodeId = focusNode?.id || focusEdge?.targetId || 'cn-abstract-now';
          callbacksRef.current.onFocusCanvasTarget?.(targetNodeId, edgeId);

          const segmentsDirect: VoiceUtteranceSegment[] = [
            {
              text: `这条连线标作「${edgeLabel}」。`,
              lang: 'zh-CN',
              durationMs: 1750,
              isSentenceEnd: true,
              cueTargetId: edgeId,
            },
            {
              text: edgeRationale,
              lang: 'zh-CN',
              durationMs: 2450,
              isSentenceEnd: true,
              cueTargetId: targetNodeId,
            },
          ];
          const segmentsSocratic: VoiceUtteranceSegment[] = [
            {
              text: `你正指着「${edgeLabel}」这条跨界桥接。`,
              lang: 'zh-CN',
              durationMs: 1750,
              isSentenceEnd: true,
              cueTargetId: edgeId,
            },
            {
              text: '如果去掉公式和画框，你觉得这两段经历里共同不变的“骨架”是什么？',
              lang: 'zh-CN',
              durationMs: 2250,
              isSentenceEnd: true,
              cueTargetId: targetNodeId,
            },
          ];
          const segmentsReframed: VoiceUtteranceSegment[] = [
            {
              text: `换句话说：「${edgeLabel}」记录了你如何用几何不变性的眼光，重新看懂抽象画的张力。`,
              lang: 'zh-CN',
              durationMs: 2400,
              isSentenceEnd: true,
              cueTargetId: edgeId,
            },
          ];
          const trace: VoiceRuntimeTrace = {
            perception: `S1 Canvas·中权重 + 指向边 ${edgeId}`,
            decisionNode: 'C2 只读解说跨界连线 rationale，并高亮关联展品',
            reason: 'Canvas 点问机制：解释来源与演化脉络',
            dataMutation: '只读 · 不改写图谱边或节点',
          };
          lastActionRef.current = {
            userText: action.userUtterance,
            segmentsDirect,
            segmentsSocratic,
            segmentsReframed,
            personaLabel: 'Canvas · 只读解说',
            trace,
          };
          streamInteractiveResponse({
            userText: action.userUtterance,
            personaLabel: 'Canvas · 只读解说',
            segments:
              scaffoldMode === 'socratic' ? segmentsSocratic : segmentsDirect,
            trace,
          });
          return;
        }

        if (action.id === 'canvas-ask-six-months') {
          const shift = snap.cognitiveShift;
          const targetId = focusNode?.id || 'cn-abstract-now';
          callbacksRef.current.onFocusCanvasTarget?.(targetId);

          const thenQ =
            shift?.thenQuote ||
            '半年前在看抽象画与做线性代数推导时，总习惯先找一个固定中心或现成模板。';
          const nowQ =
            shift?.nowQuote ||
            '现在我开始先看整张关系场里的不变方向与张力留白，用直觉统领规则。';

          const segmentsDirect: VoiceUtteranceSegment[] = [
            {
              text: `${shift?.thenLabel || '半年前'}你的笔记写着：${thenQ}`,
              lang: 'zh-CN',
              durationMs: 2200,
              isSentenceEnd: true,
              cueTargetId: targetId,
            },
            {
              text: `对比${shift?.nowLabel || '现在'}：${nowQ}`,
              lang: 'zh-CN',
              durationMs: 2200,
              isSentenceEnd: true,
              cueTargetId: targetId,
            },
          ];
          const segmentsSocratic: VoiceUtteranceSegment[] = [
            {
              text: `六个月前你在「${focusNode?.title || '这组主题'}」里更依赖现成模板：${thenQ}`,
              lang: 'zh-CN',
              durationMs: 2200,
              isSentenceEnd: true,
              cueTargetId: targetId,
            },
            {
              text: '回头看，是哪次经历让你放下“找标准轮廓”的？',
              lang: 'zh-CN',
              durationMs: 1950,
              isSentenceEnd: true,
            },
          ];
          const segmentsReframed: VoiceUtteranceSegment[] = [
            {
              text: '六个月最大的位移在于：你从“寻找固定答案”转向“感知结构张力”。',
              lang: 'zh-CN',
              durationMs: 2200,
              isSentenceEnd: true,
              cueTargetId: targetId,
            },
          ];
          const trace: VoiceRuntimeTrace = {
            perception: `S1 Canvas·中权重 + 节点 ${targetId} 认知变迁对`,
            decisionNode: 'C2 朗读 thenQuote → nowQuote 对照，聚焦时间轴展品',
            reason: '跨时间轴对照：用原生证据回答自我变化问题',
            dataMutation: '只读 · 零图谱修改',
          };
          lastActionRef.current = {
            userText: action.userUtterance,
            segmentsDirect,
            segmentsSocratic,
            segmentsReframed,
            personaLabel: 'Canvas · 时间轴回忆',
            trace,
          };
          streamInteractiveResponse({
            userText: action.userUtterance,
            personaLabel: 'Canvas · 时间轴回忆',
            segments:
              scaffoldMode === 'socratic' ? segmentsSocratic : segmentsDirect,
            trace,
          });
          return;
        }
      }

      // 3. Wandering Mode (Heavy Weight: Full companion, onboarding thread creation, roleplay)
      if (action.requiresCafeStage) {
        callbacksRef.current.onOpenCafeStage?.();
        runCafeTurn('opening');
        return;
      }

      if (action.id === 'wandering-new-thread') {
        const newTitle = '礼貌点单总忘用 quisiera';
        const cardId = callbacksRef.current.onCreateWanderingThread?.(
          newTitle,
          '刚刚语音口述创建 · 可直接拖拽关联 Café español 或展开演练'
        );
        streamInteractiveResponse({
          userText: action.userUtterance,
          personaLabel: 'Rym · 桌面新建线程',
          segments: [
            {
              text: '已直接在桌面为你生成线程卡片「礼貌点单总忘用 quisiera」。',
              lang: 'zh-CN',
              durationMs: 2050,
              isSentenceEnd: true,
              cueTargetId: cardId || 'item-course-cafe',
            },
            {
              text: '需要现在切入 Café español 用语音练三遍吗？',
              lang: 'zh-CN',
              durationMs: 1750,
              isSentenceEnd: true,
            },
          ],
          trace: {
            perception: 'S1 Wandering·重权重 + S2 口述笔记指令「帮我记一下」',
            decisionNode: 'C2 在桌面物理画布生成可拖拽线程卡片',
            reason: 'Wandering Onboarding 支持口述直接沉淀桌面实体',
            dataMutation: `L3 ThreadCard(${cardId || 'new'})`,
          },
        });
        return;
      }

      if (action.id === 'wandering-read-card') {
        const excerpt = boundExcerptRef.current;
        const segmentsDirect: VoiceUtteranceSegment[] = excerpt
          ? [
              {
                text: `你正指着《${excerpt.docLabel}》第 ${excerpt.pageNumber} 页这段原文。`,
                lang: 'zh-CN',
                durationMs: 1850,
                isSentenceEnd: true,
                cueTargetId: 'pdf-bound-excerpt',
              },
              {
                text: '核心意思是：环境状态的同步应当放在注意力边缘，不能打断主思考心流。',
                lang: 'zh-CN',
                durationMs: 2350,
                isSentenceEnd: true,
              },
            ]
          : [
              {
                text: `当前聚焦「${contextMetaRef.current.topicTitle}」。`,
                lang: 'zh-CN',
                durationMs: 1600,
                isSentenceEnd: true,
                cueTargetId: 'item-course-cafe',
              },
              {
                text: '桌面上已串联 Café español 课程与虚拟式 4 组语境练习，随时可开始角色对话。',
                lang: 'zh-CN',
                durationMs: 2400,
                isSentenceEnd: true,
                cueTargetId: 'item-practice-subjunctive',
              },
            ];
        const trace: VoiceRuntimeTrace = {
          perception: excerpt
            ? `S1 Wandering + 边说边指绑定 p.${excerpt.pageNumber}`
            : 'S1 Wandering 桌面当前上下文',
          decisionNode: 'C2 结合指代选区生成精炼口语摘要',
          reason: 'Deictic 边说边指：降低口述长题干的表达门槛',
          dataMutation: 'L1 Event(deictic_summary_read)',
        };
        streamInteractiveResponse({
          userText: action.userUtterance,
          personaLabel: 'Rym · 边说边指',
          segments: segmentsDirect,
          trace,
        });
      }
    },
    [
      activeView,
      quietMode,
      runCafeTurn,
      scaffoldMode,
      showTempHint,
      streamInteractiveResponse,
    ]
  );

  /**
   * Handles custom typed/spoken voice utterance in Prototype Sandbox
   * (Automatically filters backchannels "嗯/对/ok" -> no AI turn!)
   */
  const submitSimulatedUtterance = useCallback(
    (rawText: string) => {
      const cleaned = rawText.trim();
      if (!cleaned) return;
      const normalized = cleaned.toLowerCase().replace(/[。！!？?,，.]/g, '');

      if (BACKCHANNEL_TOKENS.has(normalized)) {
        triggerBackchannel(
          normalized === 'ok' ? 'ok' : normalized.includes('对') ? '对' : '嗯'
        );
        return;
      }

      if (activeView === 'canvas') {
        if (cleaned.includes('删') || cleaned.includes('改') || cleaned.includes('新建节点')) {
          runQuickAction({
            id: 'canvas-readonly-guard',
            label: '只读护栏',
            userUtterance: cleaned,
            description: '',
            isReadOnlyGuardrailTest: true,
          });
          return;
        }
        if (cleaned.includes('六个月') || cleaned.includes('以前') || cleaned.includes('以前怎么想')) {
          runQuickAction({
            id: 'canvas-ask-six-months',
            label: '六个月前',
            userUtterance: cleaned,
            description: '',
          });
          return;
        }
        runQuickAction({
          id: 'canvas-ask-edge',
          label: '连线解释',
          userUtterance: cleaned,
          description: '',
        });
        return;
      }

      if (activeView === 'grid') {
        if (cleaned.includes('15') || cleaned.includes('十五') || cleaned.includes('分钟')) {
          runQuickAction({
            id: 'grid-voice-15min',
            label: '容量调整',
            userUtterance: cleaned,
            description: '',
          });
          return;
        }
        if (cleaned.includes('点单') || cleaned.includes('咖啡馆') || cleaned.includes('两周')) {
          runQuickAction({
            id: 'grid-create-cafe-goal',
            label: '目标捕获',
            userUtterance: cleaned,
            description: '',
          });
          return;
        }
        runQuickAction({
          id: 'grid-read-suggestion',
          label: '今日建议',
          userUtterance: cleaned,
          description: '',
        });
        return;
      }

      // Wandering view smart routing
      if (cleaned.includes('quiero') && (cleaned.includes('我想要') || /[\u4e00-\u9fa5]/.test(cleaned))) {
        runCafeTurn('attempt-mixed');
        return;
      }
      if (cleaned.toLowerCase().includes('por favor')) {
        runCafeTurn('attempt-pass');
        return;
      }
      if (cleaned.toLowerCase().includes('quiero un café') || cleaned.toLowerCase().includes('quiero un cafe')) {
        runCafeTurn('attempt-gop');
        return;
      }
      if (cleaned.includes('记一下') || cleaned.includes('新建') || cleaned.includes('想法')) {
        const cardTitle = cleaned.replace(/^(帮我)?记一下[:：]?\s*/, '').slice(0, 26) || '语音即兴线索';
        const cardId = callbacksRef.current.onCreateWanderingThread?.(
          cardTitle,
          '由语音输入直接生成 · 可拖靠合并或深入追问'
        );
        streamInteractiveResponse({
          userText: cleaned,
          personaLabel: 'Rym · 口述沉淀',
          segments: [
            {
              text: `已帮你把「${cardTitle}」放到桌面。需要继续追问展开，还是先放着？`,
              lang: 'zh-CN',
              durationMs: 2100,
              isSentenceEnd: true,
              cueTargetId: cardId || undefined,
            },
          ],
          trace: {
            perception: 'S2 口述沉淀指令',
            decisionNode: 'C2 直接在 Wandering 桌面创建可交互卡片',
            reason: 'Wandering 重权重允许语音直接产出实体草稿',
            dataMutation: `L3 ThreadCard(${cardId || 'new'})`,
          },
        });
        return;
      }

      streamInteractiveResponse({
        userText: cleaned,
        personaLabel: 'Rym · Wandering 陪伴',
        segments: [
          {
            text:
              scaffoldMode === 'socratic'
                ? `关于你刚说的「${cleaned.slice(0, 18)}」，你觉得最卡住的是语境触发还是词序直觉？`
                : `收到「${cleaned.slice(0, 18)}」。建议直接打开 Café español 在真实点单对话里带入这句试试。`,
            lang: 'zh-CN',
            durationMs: 2250,
            isSentenceEnd: true,
            cueTargetId: 'item-course-cafe',
          },
        ],
        trace: {
          perception: 'S1 Wandering·重权重 + S2 自由口述',
          decisionNode: `C2 按当前片段脚手架「${scaffoldMode === 'socratic' ? '让我想' : '直接讲'}」作答`,
          reason: '会话控制即时作用于当前片段回答风格',
          dataMutation: 'L1 Event(voice_utterance)',
        },
      });
    },
    [
      activeView,
      runCafeTurn,
      runQuickAction,
      scaffoldMode,
      streamInteractiveResponse,
      triggerBackchannel,
    ]
  );

  // Session-scoped controls (Only affect current episode!)
  const toggleQuietMode = useCallback(() => {
    setQuietMode((v) => {
      const next = !v;
      showTempHint(
        next ? '已开启「别打扰」（仅当前片段暂停主动插话）' : '已恢复当前片段语音响应'
      );
      return next;
    });
  }, [showTempHint]);

  const toggleScaffoldMode = useCallback(() => {
    setScaffoldMode((prev) => {
      const next: VoiceScaffoldMode = prev === 'direct' ? 'socratic' : 'direct';
      showTempHint(
        next === 'socratic'
          ? '已切为「让我想」（苏格拉底反问式 · 仅本片段）'
          : '已切为「直接讲」（精炼直给 · 仅本片段）'
      );
      if (modeRef.current === 'speaking' && lastActionRef.current) {
        const last = lastActionRef.current;
        streamInteractiveResponse({
          userText: last.userText,
          personaLabel: last.personaLabel,
          segments:
            next === 'socratic' ? last.segmentsSocratic : last.segmentsDirect,
          trace: {
            ...last.trace,
            decisionNode: `C2 即时切换脚手架为「${next === 'socratic' ? '让我想' : '直接讲'}」`,
          },
          skipTurnRecord: true,
        });
      }
      return next;
    });
  }, [showTempHint, streamInteractiveResponse]);

  const triggerReframe = useCallback(() => {
    setReframeCount((c) => c + 1);
    if (lastActionRef.current) {
      const last = lastActionRef.current;
      streamInteractiveResponse({
        userText: '换一种讲法',
        personaLabel: `${last.personaLabel} · 换视角`,
        segments: last.segmentsReframed,
        trace: {
          ...last.trace,
          decisionNode: 'C2 触发「换一种」重框定讲解（不修改全局偏好）',
          reason: '用户要求从另一角度解释同一概念',
        },
        skipTurnRecord: true,
      });
    } else {
      streamInteractiveResponse({
        userText: '换一种',
        personaLabel: 'Rym · 换视角',
        segments: [
          {
            text: '换一种方式进入：不看抽象规则，先假想你刚推开马德里街角咖啡馆的木门，只需说对第一句「Quiero un café」。',
            lang: 'zh-CN',
            durationMs: 2450,
            isSentenceEnd: true,
          },
        ],
        trace: {
          perception: 'S2 会话控制「换一种」',
          decisionNode: 'C2 切换到具身情景切入视角',
          reason: '会话控制仅作用于当前学习片段',
          dataMutation: 'L1 Event(session_reframe)',
        },
        skipTurnRecord: true,
      });
    }
  }, [streamInteractiveResponse]);

  const runCrystallize = useCallback(
    async (
      userText: string,
      assistantText: string,
      excerpt?: BoundPdfExcerpt
    ) => {
      const { agentTone: tone, topicTitle: title } = contextMetaRef.current;
      try {
        const res = await fetch('/api/voice/crystallize', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            userTranscript: userText,
            assistantTranscript: assistantText,
            topicTitle: excerpt ? `${title} · ${excerpt.docLabel}` : title,
            boundExcerpt: excerpt?.text || '',
            agentTone: tone,
          }),
        });
        if (!res.ok) return;
        const data = (await res.json()) as {
          shouldCrystallize?: boolean;
          title?: string;
          detail?: string;
          color?: PdfAnnotationColor;
        };
        if (data.shouldCrystallize && data.title) {
          const color = data.color || 'amber';
          const cardId = callbacksRef.current.onAutoCrystallize({
            title: data.title,
            detail: data.detail || assistantText.slice(0, 44),
            color,
            excerpt,
          });
          setRecentCrystallized({
            cardId,
            title: data.title,
            detail: data.detail || '',
            color,
          });
          window.setTimeout(() => {
            setRecentCrystallized((cur) =>
              cur?.cardId === cardId ? null : cur
            );
          }, 5000);
        }
      } catch {
        // Non-fatal background synthesis
      }
    },
    []
  );

  const closeConnection = useCallback(() => {
    stopAllOutputPlayback();
    isPttActiveRef.current = false;

    if (processorRef.current) {
      processorRef.current.disconnect();
      processorRef.current.onaudioprocess = null;
      processorRef.current = null;
    }
    if (inputCtxRef.current) {
      inputCtxRef.current.close().catch(() => {});
      inputCtxRef.current = null;
      inputAnalyserRef.current = null;
    }
    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((t) => t.stop());
      micStreamRef.current = null;
    }
    if (wsRef.current) {
      try {
        if (wsRef.current.readyState === WebSocket.OPEN) {
          wsRef.current.send(JSON.stringify({ type: 'close' }));
        }
        wsRef.current.close();
      } catch {
        // ignore
      }
      wsRef.current = null;
      wsReadyRef.current = false;
    }
  }, [stopAllOutputPlayback]);

  const ensureSessionAndMic = useCallback(async () => {
    setError(null);
    ensureOutputAudio();

    if (!micStreamRef.current) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          },
        });
        micStreamRef.current = stream;

        const inputCtx = new AudioContext({ sampleRate: 16000 });
        const source = inputCtx.createMediaStreamSource(stream);
        const analyser = inputCtx.createAnalyser();
        analyser.fftSize = 64;
        const processor = inputCtx.createScriptProcessor(2048, 1, 1);

        source.connect(analyser);
        analyser.connect(processor);
        processor.connect(inputCtx.destination);

        inputCtxRef.current = inputCtx;
        inputAnalyserRef.current = analyser;
        processorRef.current = processor;

        processor.onaudioprocess = (ev) => {
          const ws = wsRef.current;
          if (!ws || ws.readyState !== WebSocket.OPEN || !wsReadyRef.current) {
            return;
          }
          const samples = ev.inputBuffer.getChannelData(0);
          const { base64, rms } = floatToInt16Base64(samples);

          if (triggerStyleRef.current === 'push-to-talk') {
            if (!isPttActiveRef.current) return;
            ws.send(JSON.stringify({ type: 'audio', data: base64 }));
            return;
          }

          // Hands-Free continuous mode with Dynamic Endpoint (300-1200ms) & Barge-in
          const now = performance.now();
          if (rms > 0.025) {
            speechStreakRef.current += 1;
            lastSpokenAtRef.current = now;
            if (
              modeRef.current === 'speaking' &&
              speechStreakRef.current >= 3
            ) {
              bargeInInterrupt();
              setVoiceMode('listening');
            } else if (
              modeRef.current === 'handsfree' &&
              speechStreakRef.current >= 2
            ) {
              setVoiceMode('listening');
            }
          } else {
            speechStreakRef.current = 0;
            const uttLen = currentTurnUserRef.current.trim().length;
            const dynEndpoint = uttLen > 12 ? 960 : 580;
            setEndpointWindowMs(dynEndpoint);
            if (
              modeRef.current === 'listening' &&
              lastSpokenAtRef.current > 0 &&
              now - lastSpokenAtRef.current > dynEndpoint &&
              uttLen > 0
            ) {
              setVoiceMode('thinking');
            }
          }

          ws.send(JSON.stringify({ type: 'audio', data: base64 }));
        };
      } catch (err: unknown) {
        const msg =
          err instanceof Error && err.name === 'NotAllowedError'
            ? '麦克风权限未开启（可在下方直接用快捷语音情景与文字字幕体验完整流程）。'
            : '当前环境无可用麦克风（可用下方情景芯片与文字模拟体验全流程）。';
        setDegradedNotice('我先用文字 · 麦克风不可用，已保底启用同步字幕与情景模拟');
        setError(msg);
        throw new Error(msg);
      }
    }

    if (
      !wsRef.current ||
      wsRef.current.readyState === WebSocket.CLOSED ||
      wsRef.current.readyState === WebSocket.CLOSING
    ) {
      await new Promise<void>((resolve, reject) => {
        const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
        const ws = new WebSocket(`${proto}//${location.host}/api/voice/live`);
        wsRef.current = ws;
        wsReadyRef.current = false;

        const timeoutId = window.setTimeout(() => {
          setDegradedNotice('我先用文字 · 实时语音服务超时，自动切换至同步字幕模式');
          reject(new Error('实时语音连接超时，请使用下方情景演练或文字模式。'));
        }, 12000);

        ws.onopen = () => {
          const { agentTone: tone, topicTitle: title, documentExcerpt: docText } =
            contextMetaRef.current;
          ws.send(
            JSON.stringify({
              type: 'setup',
              agentTone: tone,
              topicTitle: title,
              documentExcerpt: docText,
              boundExcerpt: boundExcerptRef.current,
            })
          );
        };

        ws.onmessage = (event) => {
          let payload: {
            type: string;
            data?: string;
            text?: string;
            interim?: boolean;
            message?: string;
          };
          try {
            payload = JSON.parse(event.data);
          } catch {
            return;
          }

          if (payload.type === 'ready') {
            wsReadyRef.current = true;
            window.clearTimeout(timeoutId);
            resolve();
          } else if (payload.type === 'inputTranscript' && payload.text) {
            if (payload.interim) {
              setLiveInputTranscript(payload.text);
            } else {
              const cleanedToken = payload.text.trim().toLowerCase();
              if (BACKCHANNEL_TOKENS.has(cleanedToken)) {
                setBackchannelStatus(
                  `识别到附和词「${payload.text.trim()}」· 不触发新回合`
                );
                return;
              }
              currentTurnUserRef.current = `${currentTurnUserRef.current} ${payload.text}`.trim();
              setLiveInputTranscript(currentTurnUserRef.current);
            }
          } else if (payload.type === 'outputTranscript' && payload.text) {
            currentTurnAiRef.current = `${currentTurnAiRef.current}${payload.text}`;
            setLiveOutputTranscript(currentTurnAiRef.current);
            if (modeRef.current !== 'speaking') {
              setVoiceMode('speaking');
            }
          } else if (payload.type === 'audio' && payload.data) {
            if (modeRef.current !== 'speaking') {
              setVoiceMode('speaking');
            }
            playAudioChunk24k(payload.data);
          } else if (payload.type === 'interrupted') {
            bargeInInterrupt();
          } else if (payload.type === 'turnComplete') {
            const uText = currentTurnUserRef.current.trim();
            const aText = currentTurnAiRef.current.trim();
            const usedExcerpt = currentTurnExcerptRef.current;

            if (uText || aText) {
              callbacksRef.current.onVoiceTurnComplete({
                userText: uText || '（语音提问）',
                assistantText: aText || '（语音已播报完成）',
                excerpt: usedExcerpt,
              });
              if (uText && aText && activeView === 'wandering') {
                runCrystallize(uText, aText, usedExcerpt);
              }
            }

            currentTurnUserRef.current = '';
            currentTurnAiRef.current = '';
            currentTurnExcerptRef.current = undefined;

            if (activeSourcesRef.current.length === 0) {
              setVoiceMode(
                triggerStyleRef.current === 'hands-free' ? 'handsfree' : 'idle'
              );
            }
          } else if (payload.type === 'error') {
            window.clearTimeout(timeoutId);
            const msg = payload.message || '实时语音服务不可用，已转为文字字幕模式';
            setDegradedNotice('我先用文字 · 实时语音不可用');
            setError(msg);
            setVoiceMode('idle');
            reject(new Error(msg));
          } else if (payload.type === 'closed') {
            wsReadyRef.current = false;
            setVoiceMode('idle');
          }
        };

        ws.onerror = () => {
          window.clearTimeout(timeoutId);
          setDegradedNotice('我先用文字 · 语音 WebSocket 中断');
          setError('语音 WebSocket 连接中断，可直接点击情景芯片或文字测试。');
          setVoiceMode('idle');
          reject(new Error('WebSocket error'));
        };
      });
    }
  }, [
    activeView,
    bargeInInterrupt,
    ensureOutputAudio,
    playAudioChunk24k,
    runCrystallize,
    setVoiceMode,
  ]);

  const injectPendingPdfSelection = useCallback(() => {
    const excerpt = boundExcerptRef.current;
    const ws = wsRef.current;
    if (excerpt && ws && ws.readyState === WebSocket.OPEN && wsReadyRef.current) {
      ws.send(
        JSON.stringify({
          type: 'context',
          text: `[用户当前正指着《${excerpt.docLabel}》第 ${excerpt.pageNumber} 页这段原文开口提问：「${excerpt.text}」]`,
        })
      );
      currentTurnExcerptRef.current = excerpt;
      callbacksRef.current.onConsumeBoundExcerpt(excerpt);
    }
  }, []);

  const startPushToTalk = useCallback(async () => {
    if (!enabled) return;
    if (triggerStyleRef.current === 'hands-free') {
      if (modeRef.current === 'speaking') {
        bargeInInterrupt();
        setVoiceMode('listening');
      }
      return;
    }

    if (modeRef.current === 'speaking') {
      bargeInInterrupt();
    } else {
      stopAllOutputPlayback();
    }

    currentTurnUserRef.current = '';
    currentTurnAiRef.current = '';
    setLiveInputTranscript('');
    setLiveOutputTranscript('');

    pttStartedAtRef.current = performance.now();
    isPttActiveRef.current = true;
    setVoiceMode('listening');

    try {
      await ensureSessionAndMic();
      if (!isPttActiveRef.current) return;
      injectPendingPdfSelection();
    } catch {
      isPttActiveRef.current = false;
      setVoiceMode('idle');
    }
  }, [
    bargeInInterrupt,
    enabled,
    ensureSessionAndMic,
    injectPendingPdfSelection,
    setVoiceMode,
    stopAllOutputPlayback,
  ]);

  const stopPushToTalk = useCallback(() => {
    if (triggerStyleRef.current !== 'push-to-talk') return;
    if (!isPttActiveRef.current) return;
    isPttActiveRef.current = false;

    const heldMs = performance.now() - pttStartedAtRef.current;
    if (heldMs < 320 && !currentTurnUserRef.current.trim()) {
      showTempHint('按住久一点再说话，或直接点击下方情景芯片体验');
      setVoiceMode('idle');
      return;
    }

    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN && wsReadyRef.current) {
      wsRef.current.send(JSON.stringify({ type: 'audioStreamEnd' }));
      setVoiceMode('thinking');
    } else {
      setVoiceMode('idle');
    }
  }, [setVoiceMode, showTempHint]);

  const toggleHandsFree = useCallback(async () => {
    if (!enabled) return;
    if (activeView !== 'wandering') {
      showTempHint('Grid / Canvas 默认采用按住问一句；Wandering 支持全免提连续对话');
      return;
    }
    if (triggerStyleRef.current === 'hands-free') {
      triggerStyleRef.current = 'push-to-talk';
      setTriggerStyle('push-to-talk');
      closeConnection();
      setVoiceMode('idle');
      setLiveInputTranscript('');
      setLiveOutputTranscript('');
      return;
    }

    triggerStyleRef.current = 'hands-free';
    setTriggerStyle('hands-free');
    setLiveInputTranscript('');
    setLiveOutputTranscript('');
    setVoiceMode('handsfree');

    try {
      await ensureSessionAndMic();
      injectPendingPdfSelection();
    } catch {
      triggerStyleRef.current = 'push-to-talk';
      setTriggerStyle('push-to-talk');
      setVoiceMode('idle');
    }
  }, [
    activeView,
    closeConnection,
    enabled,
    ensureSessionAndMic,
    injectPendingPdfSelection,
    setVoiceMode,
    showTempHint,
  ]);

  const cancelCurrentTurn = useCallback(() => {
    bargeInInterrupt();
    isPttActiveRef.current = false;
    currentTurnUserRef.current = '';
    currentTurnAiRef.current = '';
  }, [bargeInInterrupt]);

  const toggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      mutedRef.current = next;
      if (next) {
        stopSpeechSynthesis();
      }
      if (outputGainRef.current && outputCtxRef.current) {
        outputGainRef.current.gain.setTargetAtTime(
          next ? 0 : 1,
          outputCtxRef.current.currentTime,
          0.02
        );
      }
      return next;
    });
  }, [stopSpeechSynthesis]);

  // Reset pending Top-2 / transient view cues when switching top-level views
  useEffect(() => {
    setActiveCue(null);
    setPendingTop2(null);
  }, [activeView]);

  // Waveform animation (genuine AnalyserNode for live mic + smooth speaking cadence for TTS/PCM)
  useEffect(() => {
    let rafId = 0;
    const freqData = new Uint8Array(32);

    const tick = () => {
      const m = modeRef.current;
      const analyser =
        m === 'speaking'
          ? outputAnalyserRef.current
          : m === 'listening' || m === 'handsfree'
            ? inputAnalyserRef.current
            : null;

      if (
        analyser &&
        (m === 'listening' || m === 'handsfree') &&
        micStreamRef.current
      ) {
        analyser.getByteFrequencyData(freqData);
        const bars: number[] = [];
        for (let i = 0; i < 11; i++) {
          const v = freqData[(i * 2) % freqData.length] / 255;
          const floor = m === 'handsfree' ? 0.14 : 0.18;
          bars.push(Math.max(floor, Math.min(1, v * 1.25)));
        }
        setWaveBars(bars);
      } else if (m === 'speaking') {
        const t = performance.now() * 0.008;
        setWaveBars(
          Array.from({ length: 11 }, (_, i) =>
            Math.max(
              0.16,
              Math.min(
                0.95,
                0.42 + Math.sin(t + i * 0.65) * 0.28 + Math.cos(t * 1.3 - i) * 0.14
              )
            )
          )
        );
      } else if (m === 'thinking') {
        const t = performance.now() * 0.004;
        setWaveBars(
          Array.from({ length: 11 }, (_, i) => 0.24 + Math.sin(t + i * 0.55) * 0.18)
        );
      } else {
        setWaveBars(DEFAULT_BARS);
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  // Global Spacebar Push-to-Talk shortcut (only when not typing in form controls)
  useEffect(() => {
    if (!enabled) return;

    const isEditableFocused = () => {
      const el = document.activeElement as HTMLElement | null;
      if (!el) return false;
      const tag = el.tagName.toLowerCase();
      return (
        tag === 'input' ||
        tag === 'textarea' ||
        tag === 'select' ||
        el.isContentEditable
      );
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code !== 'Space' || e.repeat) return;
      if (isEditableFocused()) return;
      e.preventDefault();
      startPushToTalk();
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code !== 'Space') return;
      if (isPttActiveRef.current) {
        e.preventDefault();
        stopPushToTalk();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [enabled, startPushToTalk, stopPushToTalk]);

  // Inject newly selected PDF excerpt immediately if already in hands-free mode
  useEffect(() => {
    if (
      boundExcerpt &&
      triggerStyleRef.current === 'hands-free' &&
      wsRef.current?.readyState === WebSocket.OPEN &&
      wsReadyRef.current
    ) {
      injectPendingPdfSelection();
    }
  }, [boundExcerpt, injectPendingPdfSelection]);

  // Clean up on unmount
  useEffect(() => {
    return () => {
      closeConnection();
      if (outputCtxRef.current) {
        outputCtxRef.current.close().catch(() => {});
        outputCtxRef.current = null;
      }
    };
  }, [closeConnection]);

  const micHot = mode === 'listening' || mode === 'handsfree';

  return {
    mode,
    voiceWeight,
    micHot,
    triggerStyle,
    muted,
    liveInputTranscript,
    liveOutputTranscript,
    waveBars,
    error,
    hint,
    recentCrystallized,
    // Session controls (only affect current episode)
    quietMode,
    scaffoldMode,
    whyOpen,
    toggleQuietMode,
    toggleScaffoldMode,
    triggerReframe,
    toggleWhyOpen: () => setWhyOpen((v) => !v),
    // Prototype interactive state
    activePersonaLabel,
    activeCue,
    degradedNotice,
    backchannelStatus,
    bargeInReport,
    endpointWindowMs,
    pendingTop2,
    latestTrace,
    cafePhonemeCheck,
    cafeStepKey,
    b1MasteryBelief,
    cafeArtifactSaved,
    // Actions
    clearError: () => setError(null),
    undoRecentCrystallized: () => {
      if (recentCrystallized) {
        callbacksRef.current.onUndoCrystallize(recentCrystallized.cardId);
        setRecentCrystallized(null);
      }
    },
    startPushToTalk,
    stopPushToTalk,
    toggleHandsFree,
    cancelCurrentTurn,
    bargeInInterrupt,
    toggleMute,
    runQuickAction,
    runCafeTurn,
    confirmTop2Option,
    dismissTop2: () => setPendingTop2(null),
    triggerBackchannel,
    simulateSilenceFallback,
    submitSimulatedUtterance,
  };
}
