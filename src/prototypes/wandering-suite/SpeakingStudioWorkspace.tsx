import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  FastForward,
  Mic,
  Pause,
  Play,
  RotateCcw,
  Square,
  Volume2,
} from 'lucide-react';
import {
  INITIAL_SPEAKING_TAKES,
  SPEAKING_PROMPTS,
  type SpeakingTakeRecord,
} from './suiteData';
import { WanderingSceneChrome } from './WanderingSceneChrome';
import type { ThemeMode } from '../../components/onboarding/LeftRail';

interface SpeakingStudioWorkspaceProps {
  onNavigate: (path: string) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
}

type StudioPhase = 'ready' | 'prep' | 'recording' | 'review';

function formatTimer(sec: number) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const SpeakingStudioWorkspace: React.FC<
  SpeakingStudioWorkspaceProps
> = ({ onNavigate, theme, onToggleTheme }) => {
  const [promptIdx, setPromptIdx] = useState(0);
  const [phase, setPhase] = useState<StudioPhase>('ready');
  const [secondsLeft, setSecondsLeft] = useState(SPEAKING_PROMPTS[0].prepSeconds);
  const [elapsedSpeakSec, setElapsedSpeakSec] = useState(0);
  const [liveWave, setLiveWave] = useState<number[]>(() =>
    Array.from({ length: 28 }, (_, i) => 0.18 + ((i * 13) % 5) * 0.04)
  );
  const [recordedPeaks, setRecordedPeaks] = useState<number[]>([]);
  const [takes, setTakes] = useState<SpeakingTakeRecord[]>(INITIAL_SPEAKING_TAKES);
  const [selectedTakeId, setSelectedTakeId] = useState<string>(
    INITIAL_SPEAKING_TAKES[0].id
  );
  const [isPlayingBack, setIsPlayingBack] = useState(false);
  const [playbackProgress, setPlaybackProgress] = useState(0); // 0..1

  const activePrompt = SPEAKING_PROMPTS[promptIdx];

  const switchPrompt = (idx: number) => {
    setPromptIdx(idx);
    setPhase('ready');
    setSecondsLeft(SPEAKING_PROMPTS[idx].prepSeconds);
    setElapsedSpeakSec(0);
    setIsPlayingBack(false);
    setPlaybackProgress(0);
  };

  // Phase countdowns + simulated recording waveform
  useEffect(() => {
    if (phase === 'prep') {
      const t = window.setInterval(() => {
        setSecondsLeft((prev) => {
          if (prev <= 1) {
            setPhase('recording');
            setElapsedSpeakSec(0);
            setRecordedPeaks([]);
            return activePrompt.speakSeconds;
          }
          return prev - 1;
        });
      }, 1000);
      return () => window.clearInterval(t);
    }

    if (phase === 'recording') {
      const secTimer = window.setInterval(() => {
        setElapsedSpeakSec((e) => e + 1);
        setSecondsLeft((prev) => {
          if (prev <= 1) {
            finishRecording(activePrompt.speakSeconds);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);

      const waveTimer = window.setInterval(() => {
        const nextBars = Array.from({ length: 28 }, (_, idx) => {
          const base = 0.28 + Math.abs(Math.sin(Date.now() * 0.006 + idx * 0.48)) * 0.56;
          return Math.min(0.96, base);
        });
        setLiveWave(nextBars);
        setRecordedPeaks((prev) => [...prev.slice(-27), nextBars[14]]);
      }, 180);

      return () => {
        window.clearInterval(secTimer);
        window.clearInterval(waveTimer);
      };
    }
  }, [phase, activePrompt]);

  // Playback progress loop
  useEffect(() => {
    if (!isPlayingBack) return;
    const t = window.setInterval(() => {
      setPlaybackProgress((prev) => {
        if (prev >= 1) {
          setIsPlayingBack(false);
          return 0;
        }
        return Math.min(1, prev + 0.025);
      });
    }, 150);
    return () => window.clearInterval(t);
  }, [isPlayingBack]);

  const finishRecording = (forcedDuration?: number) => {
    const dur = Math.max(8, forcedDuration ?? elapsedSpeakSec);
    const chunkCount = Math.min(
      activePrompt.simulatedTranscriptChunks.length,
      Math.max(2, Math.ceil((dur / activePrompt.speakSeconds) * 4))
    );
    const transcript = activePrompt.simulatedTranscriptChunks
      .slice(0, chunkCount)
      .join(' ');
    const newTake: SpeakingTakeRecord = {
      id: `take-${Date.now()}`,
      taskId: activePrompt.id,
      timestampLabel: 'Just now',
      durationSec: dur,
      pacingWpm: 136,
      selfNote: 'New studio take captured cleanly.',
      transcript,
      waveformPeaks:
        recordedPeaks.length >= 12
          ? recordedPeaks
          : [
              0.38, 0.62, 0.78, 0.54, 0.71, 0.85, 0.68, 0.44, 0.59, 0.76, 0.88,
              0.61, 0.49, 0.67, 0.81, 0.58, 0.42, 0.64, 0.73, 0.51, 0.69, 0.55,
              0.46, 0.38,
            ],
    };
    setTakes((prev) => [newTake, ...prev]);
    setSelectedTakeId(newTake.id);
    setPhase('review');
    setIsPlayingBack(false);
    setPlaybackProgress(0);
  };

  const liveTranscriptPreview = useMemo(() => {
    if (phase !== 'recording') return '';
    const ratio = elapsedSpeakSec / Math.max(1, activePrompt.speakSeconds);
    const visibleChunks = Math.max(
      1,
      Math.ceil(ratio * activePrompt.simulatedTranscriptChunks.length)
    );
    return activePrompt.simulatedTranscriptChunks
      .slice(0, visibleChunks)
      .join(' ');
  }, [phase, elapsedSpeakSec, activePrompt]);

  const activeTake = useMemo(
    () => takes.find((t) => t.id === selectedTakeId) || takes[0],
    [takes, selectedTakeId]
  );

  const playbackSentences = useMemo(() => {
    if (!activeTake) return [];
    return activeTake.transcript.split(/(?<=\.)\s+/);
  }, [activeTake]);

  const activePlaybackSentenceIndex = isPlayingBack
    ? Math.min(
        playbackSentences.length - 1,
        Math.floor(playbackProgress * playbackSentences.length)
      )
    : -1;

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden studio-ambient-bg text-stone-900 dark:text-[#F3F2EE]">
      <WanderingSceneChrome
        currentScene="production"
        onNavigate={onNavigate}
        theme={theme}
        onToggleTheme={onToggleTheme}
      />

      {/* Task Selector Subheader */}
      <div className="px-4 sm:px-8 py-3 border-b border-stone-900/8 dark:border-white/[0.08] bg-[#FAF8F4]/78 dark:bg-[#0D0D12]/80 backdrop-blur-md flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2">
          {SPEAKING_PROMPTS.map((sp, idx) => (
            <button
              key={sp.id}
              type="button"
              onClick={() => switchPrompt(idx)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                idx === promptIdx
                  ? 'bg-stone-900 dark:bg-[#F3F2EE] text-white dark:text-[#0B0B0E]'
                  : 'text-stone-600 dark:text-zinc-400 hover:text-stone-950 dark:hover:text-white hover:bg-stone-900/5 dark:hover:bg-white/[0.06]'
              }`}
            >
              {sp.category}
            </button>
          ))}
        </div>

        <div className="text-xs font-mono-tabular text-stone-500 dark:text-zinc-400">
          Prep {activePrompt.prepSeconds}s · Response {activePrompt.speakSeconds}s
        </div>
      </div>

      {/* Main Two-Zone Acoustic Studio */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 overflow-y-auto lg:overflow-hidden">
        {/* LEFT/CENTER: Focused Production Stage */}
        <section className="lg:col-span-8 h-full overflow-y-auto px-6 sm:px-10 py-8 flex flex-col justify-between gap-8">
          <div className="max-w-2xl mx-auto w-full space-y-8">
            {/* Prompt Card */}
            <div className="rounded-2xl border border-stone-900/10 dark:border-white/[0.09] bg-[#FAF8F4] dark:bg-[#111116] p-6 sm:p-7 space-y-4">
              <div className="flex items-center justify-between text-xs font-mono-tabular text-stone-500 dark:text-zinc-400">
                <span>{activePrompt.category}</span>
                <span>{activePrompt.title}</span>
              </div>
              <h1
                className="font-display text-xl sm:text-2xl font-semibold leading-snug text-stone-900 dark:text-[#F3F2EE]"
                style={{ textWrap: 'balance' }}
              >
                {activePrompt.prompt}
              </h1>

              <div className="pt-3 border-t border-stone-900/8 dark:border-white/[0.07] space-y-1.5">
                <div className="text-[11px] font-medium text-stone-500 dark:text-zinc-400">
                  Structural Spine Reminders:
                </div>
                <ul className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs text-stone-700 dark:text-zinc-300">
                  {activePrompt.framingHints.map((hint, idx) => (
                    <li
                      key={idx}
                      className="rounded-lg bg-stone-900/[0.035] dark:bg-white/[0.035] px-2.5 py-2 leading-snug"
                    >
                      {hint}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Dual-Phase Acoustic Booth */}
            <div className="rounded-2xl border border-stone-900/12 dark:border-white/[0.1] bg-white dark:bg-[#121218] p-6 sm:p-8 space-y-6 shadow-sm">
              {/* Phase & Timer Header */}
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <div className="text-xs font-mono-tabular uppercase tracking-wider text-stone-500 dark:text-zinc-400">
                    {phase === 'ready' && 'Standby · Ready to Begin'}
                    {phase === 'prep' && 'Phase 1 · Preparation Countdown'}
                    {phase === 'recording' && 'Phase 2 · Recording Live Response'}
                    {phase === 'review' && 'Playback & Transcript Review'}
                  </div>
                  <div className="text-xs text-stone-500 dark:text-zinc-400">
                    {phase === 'prep'
                      ? 'Outline your stance and one concrete mechanism.'
                      : phase === 'recording'
                        ? 'Simulated studio microphone capturing pacing and transcript.'
                        : phase === 'review'
                          ? `Inspecting ${activeTake?.timestampLabel} (${activeTake?.durationSec}s · ${activeTake?.pacingWpm} WPM)`
                          : 'Press Start Prep for timed simulation or jump straight to recording.'}
                  </div>
                </div>

                <div
                  className={`font-mono-tabular text-3xl font-semibold ${
                    phase === 'recording'
                      ? 'text-[#B85435] dark:text-[#E28564]'
                      : phase === 'prep'
                        ? 'text-amber-700 dark:text-amber-300'
                        : 'text-stone-900 dark:text-[#F3F2EE]'
                  }`}
                >
                  {phase === 'review' && activeTake
                    ? formatTimer(activeTake.durationSec)
                    : formatTimer(secondsLeft)}
                </div>
              </div>

              {/* Waveform Visualizer */}
              <div
                aria-label="Acoustic waveform visualization"
                className="h-24 rounded-xl bg-stone-900/[0.03] dark:bg-white/[0.03] border border-stone-900/8 dark:border-white/[0.07] px-4 flex items-center justify-center gap-1.5"
              >
                {(phase === 'recording'
                  ? liveWave
                  : phase === 'review' && activeTake
                    ? activeTake.waveformPeaks
                    : liveWave.map((_, i) => 0.14 + (i % 3) * 0.05)
                ).map((amp, idx, arr) => {
                  const isPlayed =
                    phase === 'review' &&
                    idx / arr.length <= playbackProgress;
                  return (
                    <span
                      key={idx}
                      style={{ height: `${Math.max(8, Math.round(amp * 70))}px` }}
                      className={`w-2 rounded-full transition-[height,background-color] duration-150 ${
                        phase === 'recording'
                          ? 'bg-[#B85435] dark:bg-[#E28564]'
                          : isPlayed
                            ? 'bg-stone-900 dark:bg-[#F3F2EE]'
                            : 'bg-stone-900/20 dark:bg-white/20'
                      }`}
                    />
                  );
                })}
              </div>

              {/* Studio Transport Controls */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  {phase === 'ready' && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setSecondsLeft(activePrompt.prepSeconds);
                          setPhase('prep');
                        }}
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-stone-900 dark:bg-[#F3F2EE] text-white dark:text-[#0B0B0E] text-xs font-semibold hover:opacity-90 cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5" />
                        <span>Start Prep ({activePrompt.prepSeconds}s)</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSecondsLeft(activePrompt.speakSeconds);
                          setElapsedSpeakSec(0);
                          setRecordedPeaks([]);
                          setPhase('recording');
                        }}
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-stone-900/15 dark:border-white/[0.15] text-xs font-medium hover:bg-stone-900/5 dark:hover:bg-white/[0.06] cursor-pointer"
                      >
                        <Mic className="w-3.5 h-3.5 text-[#B85435] dark:text-[#E28564]" />
                        <span>Record Immediately</span>
                      </button>
                    </>
                  )}

                  {phase === 'prep' && (
                    <button
                      type="button"
                      onClick={() => {
                        setSecondsLeft(activePrompt.speakSeconds);
                        setElapsedSpeakSec(0);
                        setRecordedPeaks([]);
                        setPhase('recording');
                      }}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#B85435] dark:bg-[#D97757] text-white text-xs font-semibold hover:opacity-90 cursor-pointer"
                    >
                      <FastForward className="w-3.5 h-3.5" />
                      <span>Skip Prep & Start Recording</span>
                    </button>
                  )}

                  {phase === 'recording' && (
                    <button
                      type="button"
                      onClick={() => finishRecording()}
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-stone-900 dark:bg-[#F3F2EE] text-white dark:text-[#0B0B0E] text-xs font-semibold hover:opacity-90 cursor-pointer"
                    >
                      <Square className="w-3.5 h-3.5" />
                      <span>Finish Take ({elapsedSpeakSec}s)</span>
                    </button>
                  )}

                  {phase === 'review' && (
                    <>
                      <button
                        type="button"
                        onClick={() => setIsPlayingBack((p) => !p)}
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-stone-900 dark:bg-[#F3F2EE] text-white dark:text-[#0B0B0E] text-xs font-semibold cursor-pointer"
                      >
                        {isPlayingBack ? (
                          <>
                            <Pause className="w-3.5 h-3.5" />
                            <span>Pause Playback</span>
                          </>
                        ) : (
                          <>
                            <Volume2 className="w-3.5 h-3.5" />
                            <span>Play Take</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setSecondsLeft(activePrompt.speakSeconds);
                          setElapsedSpeakSec(0);
                          setRecordedPeaks([]);
                          setIsPlayingBack(false);
                          setPhase('recording');
                        }}
                        className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl border border-stone-900/15 dark:border-white/[0.15] text-xs font-medium hover:bg-stone-900/5 dark:hover:bg-white/[0.06] cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Re-Record Take</span>
                      </button>
                    </>
                  )}
                </div>

                {phase !== 'ready' && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsPlayingBack(false);
                      setPhase('ready');
                      setSecondsLeft(activePrompt.prepSeconds);
                    }}
                    className="text-xs text-stone-500 dark:text-zinc-400 hover:text-stone-900 dark:hover:text-white cursor-pointer"
                  >
                    Reset Booth
                  </button>
                )}
              </div>

              {/* Live / Playback Transcript Surface */}
              <div className="pt-5 border-t border-stone-900/8 dark:border-white/[0.08] space-y-2">
                <div className="flex items-center justify-between text-xs font-medium text-stone-500 dark:text-zinc-400">
                  <span>
                    {phase === 'recording'
                      ? 'Live Transcript Stream'
                      : 'Captured Transcript'}
                  </span>
                  {phase === 'review' && activeTake && (
                    <span className="font-mono-tabular">
                      {activeTake.pacingWpm} WPM
                    </span>
                  )}
                </div>

                <div className="rounded-xl bg-[#FAF8F4] dark:bg-[#0D0D11] border border-stone-900/8 dark:border-white/[0.06] p-4 min-h-[96px] text-sm leading-relaxed text-stone-800 dark:text-zinc-200">
                  {phase === 'recording' ? (
                    <p>{liveTranscriptPreview}</p>
                  ) : phase === 'review' && activeTake ? (
                    <p className="space-x-1">
                      {playbackSentences.map((sentence, idx) => (
                        <span
                          key={idx}
                          className={
                            idx === activePlaybackSentenceIndex
                              ? 'bg-amber-300/45 dark:bg-[#E28564]/30 rounded px-0.5'
                              : ''
                          }
                        >
                          {sentence}{' '}
                        </span>
                      ))}
                    </p>
                  ) : (
                    <p className="text-stone-400 dark:text-zinc-500 text-xs">
                      Transcript appears automatically as you speak or when inspecting a saved take on the right.
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* RIGHT: Take History & Comparison Rail */}
        <aside className="lg:col-span-4 h-full overflow-y-auto border-t lg:border-t-0 lg:border-l border-stone-900/10 dark:border-white/[0.08] bg-[#FAF8F4]/90 dark:bg-[#0D0D11]/92 p-6 space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-stone-900/8 dark:border-white/[0.08]">
            <div>
              <h2 className="font-display text-base font-semibold">
                Response History
              </h2>
              <p className="text-xs text-stone-500 dark:text-zinc-400">
                Select any take to play back or compare pacing.
              </p>
            </div>
            <span className="font-mono-tabular text-xs text-stone-500 dark:text-zinc-400">
              {takes.length} takes
            </span>
          </div>

          <div className="space-y-3">
            {takes.map((take, idx) => {
              const selected = take.id === selectedTakeId;
              return (
                <button
                  key={take.id}
                  type="button"
                  onClick={() => {
                    setSelectedTakeId(take.id);
                    setPhase('review');
                    setIsPlayingBack(false);
                    setPlaybackProgress(0);
                  }}
                  className={`w-full text-left rounded-xl border p-4 space-y-2.5 transition-colors cursor-pointer ${
                    selected
                      ? 'border-stone-900 dark:border-white bg-white dark:bg-[#15151C]'
                      : 'border-stone-900/10 dark:border-white/[0.08] bg-white/60 dark:bg-white/[0.025] hover:border-stone-900/22 dark:hover:border-white/22'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-stone-900 dark:text-zinc-100 inline-flex items-center gap-1.5">
                      {selected && (
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#B85435] dark:text-[#E28564]" />
                      )}
                      <span>Take #{takes.length - idx} · {take.timestampLabel}</span>
                    </span>
                    <span className="font-mono-tabular text-stone-500 dark:text-zinc-400">
                      {take.durationSec}s · {take.pacingWpm} wpm
                    </span>
                  </div>

                  {/* Mini waveform bar preview */}
                  <div className="flex items-end gap-0.5 h-5">
                    {take.waveformPeaks.slice(0, 20).map((p, pIdx) => (
                      <span
                        key={pIdx}
                        style={{ height: `${Math.max(3, Math.round(p * 18))}px` }}
                        className={`flex-1 rounded-full ${
                          selected
                            ? 'bg-[#B85435]/75 dark:bg-[#E28564]/75'
                            : 'bg-stone-900/18 dark:bg-white/18'
                        }`}
                      />
                    ))}
                  </div>

                  <p className="text-xs text-stone-600 dark:text-zinc-400 line-clamp-2 leading-relaxed">
                    {take.selfNote}
                  </p>
                </button>
              );
            })}
          </div>

          <div className="pt-4 border-t border-stone-900/8 dark:border-white/[0.08]">
            <button
              type="button"
              onClick={() => onNavigate('/wandering/review')}
              className="w-full py-2.5 rounded-xl border border-stone-900/15 dark:border-white/[0.14] text-xs font-medium text-stone-800 dark:text-zinc-200 hover:bg-stone-900/5 dark:hover:bg-white/[0.06] cursor-pointer"
            >
              Send Latest Take to Performance Review →
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
};
