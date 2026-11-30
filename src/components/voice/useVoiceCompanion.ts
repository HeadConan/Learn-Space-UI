import { useCallback, useEffect, useRef, useState } from 'react';
import type { AgentTone } from '../onboarding/LeftRail';
import type { PdfAnnotationColor } from '../../data/onboardingItems';

export type VoiceMode =
  | 'idle'
  | 'listening'
  | 'thinking'
  | 'speaking'
  | 'handsfree';

export type VoiceTriggerStyle = 'push-to-talk' | 'hands-free';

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

interface UseVoiceCompanionOptions {
  enabled: boolean;
  agentTone: AgentTone;
  topicTitle: string;
  documentExcerpt: string;
  boundExcerpt: BoundPdfExcerpt | null;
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

export function useVoiceCompanion({
  enabled,
  agentTone,
  topicTitle,
  documentExcerpt,
  boundExcerpt,
  onConsumeBoundExcerpt,
  onVoiceTurnComplete,
  onAutoCrystallize,
  onUndoCrystallize,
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

  // Refs to prevent stale closures inside Web Audio / WebSocket callbacks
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
  });
  callbacksRef.current = {
    onConsumeBoundExcerpt,
    onVoiceTurnComplete,
    onAutoCrystallize,
    onUndoCrystallize,
  };

  const contextMetaRef = useRef({
    agentTone,
    topicTitle,
    documentExcerpt,
  });
  contextMetaRef.current = { agentTone, topicTitle, documentExcerpt };

  const setVoiceMode = useCallback((next: VoiceMode) => {
    modeRef.current = next;
    setMode(next);
  }, []);

  const showTempHint = useCallback((msg: string) => {
    setHint(msg);
    window.setTimeout(() => setHint(null), 2200);
  }, []);

  const stopAllOutputPlayback = useCallback(() => {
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
  }, []);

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

          // Hands-Free continuous mode with VAD & Barge-in
          const now = performance.now();
          if (rms > 0.025) {
            speechStreakRef.current += 1;
            lastSpokenAtRef.current = now;
            if (
              modeRef.current === 'speaking' &&
              speechStreakRef.current >= 3
            ) {
              // Barge-in: immediately halt AI speech and hand floor back to user
              stopAllOutputPlayback();
              currentTurnAiRef.current = '';
              setLiveOutputTranscript('');
              setVoiceMode('listening');
            } else if (
              modeRef.current === 'handsfree' &&
              speechStreakRef.current >= 2
            ) {
              setVoiceMode('listening');
            }
          } else {
            speechStreakRef.current = 0;
            if (
              modeRef.current === 'listening' &&
              lastSpokenAtRef.current > 0 &&
              now - lastSpokenAtRef.current > 1050 &&
              currentTurnUserRef.current.trim().length > 0
            ) {
              setVoiceMode('thinking');
            }
          }

          ws.send(JSON.stringify({ type: 'audio', data: base64 }));
        };
      } catch (err: unknown) {
        const msg =
          err instanceof Error && err.name === 'NotAllowedError'
            ? '麦克风权限被拒绝，请在浏览器地址栏允许麦克风访问后重试。'
            : '无法启动麦克风采集，请检查设备输入权限。';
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
          reject(new Error('实时语音连接超时，请检查网络或 API Key 配置。'));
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
            stopAllOutputPlayback();
            currentTurnAiRef.current = '';
            setLiveOutputTranscript('');
            setVoiceMode(
              triggerStyleRef.current === 'hands-free' ? 'handsfree' : 'idle'
            );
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
              if (uText && aText) {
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
            const msg = payload.message || '实时语音服务出错';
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
          setError('语音 WebSocket 连接中断，请点击重试。');
          setVoiceMode('idle');
          reject(new Error('WebSocket error'));
        };
      });
    }
  }, [
    ensureOutputAudio,
    playAudioChunk24k,
    runCrystallize,
    setVoiceMode,
    stopAllOutputPlayback,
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
      // In hands-free, pressing interrupts AI if speaking
      if (modeRef.current === 'speaking') {
        stopAllOutputPlayback();
        setVoiceMode('listening');
      }
      return;
    }

    stopAllOutputPlayback();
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
      showTempHint('按住久一点再说话');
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
    closeConnection,
    enabled,
    ensureSessionAndMic,
    injectPendingPdfSelection,
    setVoiceMode,
  ]);

  const cancelCurrentTurn = useCallback(() => {
    stopAllOutputPlayback();
    isPttActiveRef.current = false;
    currentTurnUserRef.current = '';
    currentTurnAiRef.current = '';
    setLiveInputTranscript('');
    setLiveOutputTranscript('');
    setVoiceMode(
      triggerStyleRef.current === 'hands-free' ? 'handsfree' : 'idle'
    );
  }, [setVoiceMode, stopAllOutputPlayback]);

  const toggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      mutedRef.current = next;
      if (outputGainRef.current && outputCtxRef.current) {
        outputGainRef.current.gain.setTargetAtTime(
          next ? 0 : 1,
          outputCtxRef.current.currentTime,
          0.02
        );
      }
      return next;
    });
  }, []);

  // Live Web Audio AnalyserNode waveform bars animation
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

      if (analyser && (m === 'listening' || m === 'speaking' || m === 'handsfree')) {
        analyser.getByteFrequencyData(freqData);
        const bars: number[] = [];
        for (let i = 0; i < 11; i++) {
          const v = freqData[(i * 2) % freqData.length] / 255;
          const floor = m === 'handsfree' ? 0.14 : 0.18;
          bars.push(Math.max(floor, Math.min(1, v * 1.25)));
        }
        setWaveBars(bars);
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

  return {
    mode,
    triggerStyle,
    muted,
    liveInputTranscript,
    liveOutputTranscript,
    waveBars,
    error,
    hint,
    recentCrystallized,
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
    toggleMute,
  };
}
