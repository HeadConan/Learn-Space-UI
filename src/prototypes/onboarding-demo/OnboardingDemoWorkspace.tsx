import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowUpRight } from 'lucide-react';
import {
  ONBOARDING_SUBJECTS,
  type OnboardingLocale,
  type OnboardingSubjectOption,
} from './onboardingData';
import { HandDrawnHighlight, ObsidianBentoCard } from './OnboardingArtifacts';

interface OnboardingDemoWorkspaceProps {
  onNavigate: (path: string) => void;
  initialLocale?: OnboardingLocale;
}

type ConversationStage = 1 | 2 | 3 | 4 | 5;

const REVEAL_EASE = [0.16, 1, 0.3, 1] as const;

const SETTLED_BUBBLE_CLASS =
  'inline-flex items-center px-4 py-1.5 rounded-full bg-[#17171F]/92 border border-white/[0.11] text-[13.5px] font-medium text-[#F3F2EE] shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_10px_28px_-12px_rgba(0,0,0,0.85)]';

interface EmergingLineProps {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}

const EmergingLine: React.FC<EmergingLineProps> = ({
  children,
  delay = 0,
  className = '',
}) => {
  const prefersReduced = useReducedMotion();
  return (
    <motion.div
      initial={
        prefersReduced
          ? { opacity: 1 }
          : { opacity: 0, y: 10, filter: 'blur(5px)' }
      }
      animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
      transition={{
        duration: prefersReduced ? 0.01 : 0.66,
        delay: prefersReduced ? 0 : delay,
        ease: REVEAL_EASE,
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

export const OnboardingDemoWorkspace: React.FC<OnboardingDemoWorkspaceProps> = ({
  onNavigate,
  initialLocale = 'zh',
}) => {
  const prefersReduced = useReducedMotion();
  const [locale, setLocale] = useState<OnboardingLocale>(initialLocale);
  const [stage, setStage] = useState<ConversationStage>(1);
  const [draft, setDraft] = useState('');

  const [userName, setUserName] = useState('Ceaser');
  const [stage2Reply, setStage2Reply] = useState('');
  const [stage3Reply, setStage3Reply] = useState('');
  const [stage4Reply, setStage4Reply] = useState('');
  const [selectedSubject, setSelectedSubject] = useState<OnboardingSubjectOption | null>(null);
  const [showRevealScreen, setShowRevealScreen] = useState(false);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const threadBottomRef = useRef<HTMLDivElement | null>(null);

  // Sync locale when route switches between /onboarding and /onboarding/en
  useEffect(() => {
    setLocale(initialLocale);
  }, [initialLocale]);

  const focusCursorInput = useCallback(() => {
    if (stage < 5) {
      inputRef.current?.focus();
    }
  }, [stage]);

  useEffect(() => {
    if (stage < 5) {
      const focusDelay = stage === 1 ? 140 : 620;
      const focusTimer = window.setTimeout(() => {
        inputRef.current?.focus();
      }, focusDelay);
      return () => window.clearTimeout(focusTimer);
    }
  }, [stage, locale]);

  useEffect(() => {
    const scrollTimer = window.setTimeout(() => {
      threadBottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }, 180);
    return () => window.clearTimeout(scrollTimer);
  }, [stage]);

  // Transition into the dedicated HERE IS LEMMA AI showcase screen after Stage 4 choice settles
  useEffect(() => {
    if (stage !== 5) {
      setShowRevealScreen(false);
      return;
    }
    const revealTimer = window.setTimeout(() => {
      setShowRevealScreen(true);
    }, prefersReduced ? 60 : 540);
    return () => window.clearTimeout(revealTimer);
  }, [stage, prefersReduced]);

  const defaultStageReply =
    stage === 1
      ? 'Ceaser'
      : stage === 2
        ? locale === 'zh'
          ? '继续'
          : 'Continue'
        : stage === 3
          ? locale === 'zh'
            ? '准备好了'
            : "I'm ready"
          : locale === 'zh'
            ? '自由探索'
            : 'Explore freely';

  const commitBottomInput = useCallback(
    (overrideText?: string) => {
      const value = (overrideText ?? draft).trim() || defaultStageReply;
      setDraft('');
      if (stage === 1) {
        setUserName(value);
        setStage(2);
      } else if (stage === 2) {
        setStage2Reply(value);
        setStage(3);
      } else if (stage === 3) {
        setStage3Reply(value);
        setStage(4);
      } else if (stage === 4) {
        setSelectedSubject(null);
        setStage4Reply(value);
        setStage(5);
      }
    },
    [defaultStageReply, draft, stage]
  );

  const handleSelectSubject = (subject: OnboardingSubjectOption) => {
    setSelectedSubject(subject);
    setStage4Reply(subject.title[locale]);
    setDraft('');
    setStage(5);
  };

  const handleRestart = () => {
    setShowRevealScreen(false);
    setStage(1);
    setDraft('');
    setUserName('Ceaser');
    setStage2Reply('');
    setStage3Reply('');
    setStage4Reply('');
    setSelectedSubject(null);
  };

  const toggleLocale = (e: React.MouseEvent) => {
    e.stopPropagation();
    const next: OnboardingLocale = locale === 'zh' ? 'en' : 'zh';
    setLocale(next);
    onNavigate(next === 'en' ? '/onboarding/en' : '/onboarding');
  };

  const activeGlideId = `reply-glide-${stage}`;
  const bottomDelay =
    stage === 1 ? 0.85 : stage === 2 ? 0.78 : stage === 3 ? 0.96 : 1.15;

  const destinationRoute = selectedSubject?.targetRoute || '/';
  const selectedLabel =
    selectedSubject?.title[locale] ||
    stage4Reply ||
    (locale === 'zh' ? '自由探索' : 'Free Exploration');

  return (
    <div
      onClick={focusCursorInput}
      className="relative h-screen w-screen overflow-y-auto bg-[#060609] text-[#F2F1EC] selection:bg-white/20 selection:text-white"
    >
      {/* Layered Deep-Space Nocturnal Twilight Atmosphere */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0"
        style={{
          backgroundImage: [
            'radial-gradient(ellipse 72% 48% at 76% -8%, rgba(162, 122, 198, 0.14) 0%, rgba(206, 122, 90, 0.075) 38%, transparent 72%)',
            'radial-gradient(ellipse 46% 36% at 14% 86%, rgba(96, 165, 250, 0.05) 0%, transparent 66%)',
            'radial-gradient(rgba(255, 255, 255, 0.022) 1px, transparent 1px)',
          ].join(', '),
          backgroundSize: '100% 100%, 100% 100%, 28px 28px',
        }}
      />

      {/* Minimal Top Mark Only (+ ultra-quiet EN / 中文 switch) */}
      <header className="sticky top-0 z-20 px-7 md:px-12 pt-7 pb-4 bg-gradient-to-b from-[#060609]/92 via-[#060609]/65 to-transparent backdrop-blur-[6px]">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleRestart();
            }}
            className="text-[17px] font-medium tracking-[-0.015em] text-[#F4F3EE]/95 hover:text-white transition-colors whitespace-nowrap shrink-0"
          >
            Lemma AI
          </button>

          <button
            type="button"
            onClick={toggleLocale}
            className="text-xs font-mono-tabular text-zinc-500 hover:text-zinc-200 transition-colors whitespace-nowrap shrink-0"
          >
            {locale === 'zh' ? 'EN' : '中文'}
          </button>
        </div>
      </header>

      {/* Separate Screens: Conversational Thread vs Standalone HERE IS LEMMA AI Showcase */}
      <AnimatePresence mode="wait">
        {showRevealScreen ? (
          <motion.section
            key="standalone-reveal-screen"
            initial={prefersReduced ? { opacity: 1 } : { opacity: 0, y: 14, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -10 }}
            transition={{ duration: prefersReduced ? 0.01 : 0.68, ease: REVEAL_EASE }}
            onClick={(e) => e.stopPropagation()}
            className="relative z-10 min-h-[calc(100vh-84px)] max-w-4xl mx-auto px-6 flex flex-col items-center justify-center text-center pb-16"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute w-[520px] h-[260px] rounded-full bg-gradient-to-tr from-[#9A72BA]/14 via-[#CE7A5A]/12 to-transparent blur-[90px]"
            />

            <EmergingLine delay={0.12}>
              <div className="text-xs md:text-sm text-zinc-400 tracking-wide">
                {userName} · {selectedLabel}
              </div>
            </EmergingLine>

            <EmergingLine delay={0.34} className="mt-5">
              <h1 className="font-display text-5xl sm:text-6xl md:text-[76px] font-medium tracking-[-0.03em] leading-[1.06] text-white text-balance">
                HERE IS LEMMA AI
              </h1>
            </EmergingLine>

            <EmergingLine delay={0.62} className="mt-6">
              <p className="text-[15.5px] leading-[1.82] text-zinc-300 max-w-[48ch] mx-auto">
                {selectedSubject
                  ? locale === 'zh'
                    ? `已围绕「${selectedLabel}」准备好初始学习上下文，推门即可进入连续空间。`
                    : `Your initial workspace context for ${selectedLabel} is ready — step in to begin.`
                  : locale === 'zh'
                    ? '属于你的连续学习空间已经就绪——随时探索概念图谱、随笔与实时对话。'
                    : 'Your continuous learning space is ready — step inside to explore concept graphs, notes, and live dialogue.'}
              </p>
            </EmergingLine>

            <EmergingLine
              delay={0.92}
              className="mt-10 flex flex-wrap items-center justify-center gap-3.5"
            >
              <button
                type="button"
                onClick={() => onNavigate(destinationRoute)}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#F5F4EF] hover:bg-white text-[#060609] text-sm font-semibold transition-colors whitespace-nowrap shrink-0 shadow-[0_14px_34px_-12px_rgba(255,255,255,0.25)]"
              >
                <span>
                  {locale === 'zh'
                    ? destinationRoute === '/'
                      ? '进入学习空间'
                      : `进入「${selectedLabel}」空间`
                    : destinationRoute === '/'
                      ? 'Enter Learning Space'
                      : `Enter ${selectedLabel}`}
                </span>
                <ArrowUpRight className="w-4 h-4" />
              </button>

              {destinationRoute !== '/' && (
                <button
                  type="button"
                  onClick={() => onNavigate('/')}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#15151D] hover:bg-[#20202C] border border-white/[0.14] text-[13.5px] font-medium text-zinc-200 transition-colors whitespace-nowrap shrink-0"
                >
                  <span>{locale === 'zh' ? '进入 Learn Space 主界面' : 'Open Learn Space'}</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  setShowRevealScreen(false);
                  setStage(4);
                }}
                className="px-4 py-2.5 text-xs font-medium text-zinc-400 hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                {locale === 'zh' ? '返回重选' : 'Choose again'}
              </button>
            </EmergingLine>
          </motion.section>
        ) : (
          <motion.main
            key="conversational-thread-screen"
            initial={{ opacity: 1 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: -12, filter: 'blur(6px)' }}
            transition={{ duration: prefersReduced ? 0.01 : 0.42, ease: REVEAL_EASE }}
            className="relative z-10 max-w-[780px] mx-auto px-6 pt-10 md:pt-14 pb-44"
          >
            <div className="space-y-10">
          {/* TURN 1: Opening Greeting */}
          <section className="space-y-4">
            <EmergingLine delay={0.05}>
              <h1 className="font-display text-[32px] md:text-[38px] font-medium tracking-[-0.02em] leading-[1.18] text-[#F7F6F1] text-balance">
                {locale === 'zh' ? 'Hi, 这里是 Lemma AI' : 'Hi, this is Lemma AI'}
              </h1>
            </EmergingLine>

            <div className="space-y-3 text-[15.5px] leading-[1.85] tracking-[0.008em] text-[#C8C7C0] max-w-[62ch]">
              <EmergingLine delay={0.32}>
                {locale === 'zh' ? (
                  <p>
                    Lemma AI 是一个为全年龄而打造的 AI Native 学习引擎，我们试图将碎片化的知识变成
                    <HandDrawnHighlight variant="accent-underline" delay={0.78}>
                      连续的学习空间
                    </HandDrawnHighlight>
                    ，
                  </p>
                ) : (
                  <p>
                    Lemma AI is an AI-native learning engine built for every age — turning fragmented knowledge into a{' '}
                    <HandDrawnHighlight variant="accent-underline" delay={0.78}>
                      continuous learning space
                    </HandDrawnHighlight>
                    .
                  </p>
                )}
              </EmergingLine>
              <EmergingLine delay={0.66}>
                <p className="text-[#EEEDE8]">
                  {locale === 'zh'
                    ? '对了，应该怎么称呼你？'
                    : 'Before we begin, what should I call you?'}
                </p>
              </EmergingLine>
            </div>

            {stage >= 2 && (
              <div className="pt-2 flex justify-end">
                <motion.div
                  layoutId="reply-glide-1"
                  transition={
                    prefersReduced
                      ? { duration: 0.01 }
                      : { type: 'spring', stiffness: 250, damping: 28, mass: 0.9 }
                  }
                  className={SETTLED_BUBBLE_CLASS}
                >
                  {userName}
                </motion.div>
              </div>
            )}
          </section>

          {/* TURN 2: Personalized Greeting & Horizon */}
          <AnimatePresence>
            {stage >= 2 && (
              <motion.section key="turn-2" initial={{ opacity: 1 }} className="space-y-4">
                <div className="space-y-3 text-[15.5px] leading-[1.85] tracking-[0.008em] text-[#C8C7C0] max-w-[62ch]">
                  <EmergingLine delay={0.16}>
                    <p className="text-[#F4F3EE] font-medium">
                      {locale === 'zh' ? `收到🫡，${userName}，` : `Got it 🫡, ${userName},`}
                    </p>
                  </EmergingLine>
                  <EmergingLine delay={0.46}>
                    {locale === 'zh' ? (
                      <p>
                        在 Lemma AI，你可以学习
                        <HandDrawnHighlight variant="brush" delay={0.9}>
                          任何东西
                        </HandDrawnHighlight>
                        ，没错，是任何东西，从 AP Seminar 到如何设计出一个顶级的 benchmark，从西班牙语到设计出一个史无前例的 Agent 框架
                      </p>
                    ) : (
                      <p>
                        At Lemma AI, you can learn{' '}
                        <HandDrawnHighlight variant="brush" delay={0.9}>
                          anything
                        </HandDrawnHighlight>{' '}
                        — literally anything, from AP Seminar to designing a top-tier benchmark, from Spanish to architecting an unprecedented agent framework.
                      </p>
                    )}
                  </EmergingLine>
                </div>

                {stage >= 3 && (
                  <div className="pt-2 flex justify-end">
                    <motion.div
                      layoutId="reply-glide-2"
                      transition={
                        prefersReduced
                          ? { duration: 0.01 }
                          : { type: 'spring', stiffness: 250, damping: 28, mass: 0.9 }
                      }
                      className={SETTLED_BUBBLE_CLASS}
                    >
                      {stage2Reply}
                    </motion.div>
                  </div>
                )}
              </motion.section>
            )}
          </AnimatePresence>

          {/* TURN 3: Free Courses vs Learning Space Philosophy */}
          <AnimatePresence>
            {stage >= 3 && (
              <motion.section key="turn-3" initial={{ opacity: 1 }} className="space-y-4">
                <div className="space-y-3 text-[15.5px] leading-[1.85] tracking-[0.008em] text-[#C8C7C0] max-w-[62ch]">
                  <EmergingLine delay={0.14}>
                    {locale === 'zh' ? (
                      <p>
                        如果你只是想在零碎的时间巩固学校里的知识，或是培养一门新技能，你可以选择自由课程为你生成
                        <HandDrawnHighlight variant="brush" delay={0.6}>
                          千人千面
                        </HandDrawnHighlight>
                        的课程，
                      </p>
                    ) : (
                      <p>
                        If you only want to reinforce coursework in spare moments or pick up a new skill, free courses generate paths{' '}
                        <HandDrawnHighlight variant="brush" delay={0.6}>
                          tailored to a thousand faces
                        </HandDrawnHighlight>
                        .
                      </p>
                    )}
                  </EmergingLine>
                  <EmergingLine delay={0.46}>
                    {locale === 'zh' ? (
                      <p>
                        而如果你想学一些高难度或是长期性的学科，那么，我们就必须让你体验我们的
                        <HandDrawnHighlight variant="accent-underline" delay={0.92}>
                          学习空间的设计
                        </HandDrawnHighlight>
                        。
                      </p>
                    ) : (
                      <p>
                        But if you want to master demanding, long-horizon disciplines, we must let you experience the{' '}
                        <HandDrawnHighlight variant="accent-underline" delay={0.92}>
                          design of our Learning Space
                        </HandDrawnHighlight>
                        .
                      </p>
                    )}
                  </EmergingLine>
                  <EmergingLine delay={0.78}>
                    <p className="text-[#F4F3EE]">
                      {locale === 'zh'
                        ? '准备好迎接学习空间了吗？'
                        : 'Are you ready to step into your Learning Space?'}
                    </p>
                  </EmergingLine>
                </div>

                {stage >= 4 && (
                  <div className="pt-2 flex justify-end">
                    <motion.div
                      layoutId="reply-glide-3"
                      transition={
                        prefersReduced
                          ? { duration: 0.01 }
                          : { type: 'spring', stiffness: 250, damping: 28, mass: 0.9 }
                      }
                      className={SETTLED_BUBBLE_CLASS}
                    >
                      {stage3Reply}
                    </motion.div>
                  </div>
                )}
              </motion.section>
            )}
          </AnimatePresence>

          {/* TURN 4: Agent Profile + Obsidian Architectural Bento Grid */}
          <AnimatePresence>
            {stage >= 4 && (
              <motion.section key="turn-4" initial={{ opacity: 1 }} className="space-y-6">
                <div className="space-y-3 text-[15.5px] leading-[1.85] tracking-[0.008em] text-[#C8C7C0] max-w-[64ch]">
                  <EmergingLine delay={0.14}>
                    {locale === 'zh' ? (
                      <p>
                        在和学习空间的 Agent 相处的过程中，我们会逐步积累你的学习画像，并从认知科学和脑科学的角度，
                        <HandDrawnHighlight variant="underline" delay={0.62}>
                          穷尽人类智慧的所有结晶
                        </HandDrawnHighlight>
                        为你定制接下来的课程，
                      </p>
                    ) : (
                      <p>
                        As you collaborate with the Learning Space Agent, we gradually cultivate your cognitive profile — drawing from cognitive science and neuroscience to weave{' '}
                        <HandDrawnHighlight variant="underline" delay={0.62}>
                          the very best of human wisdom
                        </HandDrawnHighlight>{' '}
                        into your curriculum.
                      </p>
                    )}
                  </EmergingLine>
                  <EmergingLine delay={0.46}>
                    <p>
                      {locale === 'zh'
                        ? '你也可以选择几个大受欢迎的自由课程作为你和 Lemma AI 的初遇地。'
                        : 'Or start with one of these beloved open courses as your first meeting point with Lemma AI.'}
                    </p>
                  </EmergingLine>
                  <EmergingLine delay={0.76}>
                    <p className="text-[#F4F3EE] font-medium">
                      {locale === 'zh' ? `${userName}，让我们开始吧。` : `${userName}, let us begin.`}
                    </p>
                  </EmergingLine>
                </div>

                {/* Uniform 2-Column Nocturnal Mineral Editorial Bento Grid */}
                <EmergingLine delay={1.02}>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {ONBOARDING_SUBJECTS.map((subject) => (
                      <ObsidianBentoCard
                        key={subject.id}
                        subject={subject}
                        locale={locale}
                        selected={selectedSubject?.id === subject.id}
                        onSelect={handleSelectSubject}
                      />
                    ))}
                  </div>
                </EmergingLine>

                {stage >= 5 && (
                  <div className="pt-2 flex justify-end">
                    {selectedSubject ? (
                      <motion.div
                        initial={{ opacity: 0, scale: 0.94, y: 6 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        transition={{ duration: 0.28, ease: REVEAL_EASE }}
                        className={SETTLED_BUBBLE_CLASS}
                      >
                        {stage4Reply}
                      </motion.div>
                    ) : (
                      <motion.div
                        layoutId="reply-glide-4"
                        transition={
                          prefersReduced
                            ? { duration: 0.01 }
                            : { type: 'spring', stiffness: 250, damping: 28, mass: 0.9 }
                        }
                        className={SETTLED_BUBBLE_CLASS}
                      >
                        {stage4Reply}
                      </motion.div>
                    )}
                  </div>
                )}
              </motion.section>
            )}
          </AnimatePresence>

          <div ref={threadBottomRef} className="h-6" />
        </div>
      </motion.main>
        )}
      </AnimatePresence>

      {/* Bottom Borderless Single-Cursor Input Lane (Stages 1..4) */}
      <AnimatePresence mode="wait">
        {stage < 5 && (
          <motion.div
            key={`bottom-composer-${stage}`}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, transition: { duration: 0.14 } }}
            transition={{ duration: 0.44, delay: bottomDelay, ease: REVEAL_EASE }}
            onClick={(e) => {
              e.stopPropagation();
              inputRef.current?.focus();
            }}
            className="fixed bottom-0 inset-x-0 z-30 pb-10 pt-16 bg-gradient-to-t from-[#060609] via-[#060609]/92 to-transparent cursor-text"
          >
            <form
              onSubmit={(e) => {
                e.preventDefault();
                commitBottomInput();
              }}
              className="max-w-[780px] mx-auto px-6 flex items-center justify-between gap-4"
            >
              <motion.div
                layoutId={activeGlideId}
                className="inline-flex items-center"
              >
                <div className="inline-grid items-center relative">
                  <span
                    aria-hidden="true"
                    className="col-start-1 row-start-1 invisible whitespace-pre text-[18px] tracking-[-0.01em] font-normal px-0.5"
                  >
                    {draft || ''}
                  </span>
                  <input
                    ref={inputRef}
                    type="text"
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    aria-label={locale === 'zh' ? '用户输入' : 'User input'}
                    autoComplete="off"
                    spellCheck={false}
                    className="col-start-1 row-start-1 w-full min-w-[2px] bg-transparent border-0 outline-none text-[18px] tracking-[-0.01em] font-normal text-[#F5F4EF] caret-transparent selection:bg-white/20"
                  />
                </div>

                {/* Single breathing cursor */}
                <span
                  aria-hidden="true"
                  className="inline-block w-[2px] h-[22px] rounded-full bg-[#F2F1EC] animate-[lg-cursor-breathe_1.35s_ease-in-out_infinite]"
                />

                {/* On Stages 2, 3, 4 when draft is empty: faint suggested user reply clickable or confirmed by Enter */}
                {stage > 1 && !draft && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      commitBottomInput(defaultStageReply);
                    }}
                    className="ml-2.5 text-[16px] text-zinc-500/80 hover:text-zinc-200 transition-colors cursor-pointer"
                  >
                    {defaultStageReply}
                    {stage === 4 && (
                      <span className="ml-1.5 text-xs font-mono-tabular text-zinc-600">
                        Skip
                      </span>
                    )}
                  </button>
                )}
              </motion.div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
