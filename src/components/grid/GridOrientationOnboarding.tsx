import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowUpRight, ChevronRight, Pause } from 'lucide-react';
import type { GridOrientation } from '../../data/gridContent';
import { useLiquidJelly } from '../onboarding/useLiquidJelly';
import {
  GRID_ORIENTATION_META,
  type GridOnboardingRecommendation,
  type GridOrientationMeta,
} from './gridOrientationRecommender';

const AUTO_ENTER_MS = 4200;
const REVEAL_EASE = [0.16, 1, 0.3, 1] as const;

const ORIENTATION_ORDER: GridOrientation[] = [
  'goal',
  'explore',
  'reflect',
  'files',
];

interface GridOrientationOnboardingProps {
  open: boolean;
  nonce: number;
  recommendation: GridOnboardingRecommendation;
  selectedOrientation: GridOrientation;
  onSelectOrientation: (next: GridOrientation) => void;
  onEnter: () => void;
}

const EmergingLine: React.FC<{
  children: React.ReactNode;
  delay?: number;
  className?: string;
}> = ({ children, delay = 0, className = '' }) => {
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
        duration: prefersReduced ? 0.01 : 0.62,
        delay: prefersReduced ? 0 : delay,
        ease: REVEAL_EASE,
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
};

/* Dual-theme hand-drawn SVG brush sweep directly modeled on Lemma AI onboarding */
const BrushKeyword: React.FC<{
  meta: GridOrientationMeta;
  delay?: number;
}> = ({ meta, delay = 0.34 }) => {
  const prefersReduced = useReducedMotion();
  return (
    <span className="relative isolate inline-block px-1.5 mx-1 font-medium text-stone-950 dark:text-[#FAF8F2]">
      {/* Dark mode brush */}
      <svg
        aria-hidden="true"
        viewBox="0 0 120 28"
        preserveAspectRatio="none"
        className="pointer-events-none hidden dark:block absolute -inset-x-1 inset-y-0 w-[calc(100%+8px)] h-full overflow-visible z-0"
      >
        <motion.path
          key={`dark-b1-${meta.id}`}
          d="M 3 19 C 24 14, 58 13, 117 17"
          fill="none"
          stroke={meta.brushStrokeDark}
          strokeWidth="16"
          strokeLinecap="round"
          initial={prefersReduced ? { pathLength: 1 } : { pathLength: 0, opacity: 0.45 }}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{
            duration: prefersReduced ? 0.01 : 0.58,
            delay: prefersReduced ? 0 : delay,
            ease: [0.22, 1, 0.36, 1],
          }}
        />
        <motion.path
          key={`dark-b2-${meta.id}`}
          d="M 6 24.5 C 34 21, 76 20, 114 23.5"
          fill="none"
          stroke={meta.brushLineDark}
          strokeWidth="1.5"
          strokeLinecap="round"
          initial={prefersReduced ? { pathLength: 1 } : { pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{
            duration: prefersReduced ? 0.01 : 0.46,
            delay: prefersReduced ? 0 : delay + 0.14,
            ease: [0.22, 1, 0.36, 1],
          }}
        />
      </svg>

      {/* Light mode brush */}
      <svg
        aria-hidden="true"
        viewBox="0 0 120 28"
        preserveAspectRatio="none"
        className="pointer-events-none block dark:hidden absolute -inset-x-1 inset-y-0 w-[calc(100%+8px)] h-full overflow-visible z-0"
      >
        <motion.path
          key={`light-b1-${meta.id}`}
          d="M 3 19 C 24 14, 58 13, 117 17"
          fill="none"
          stroke={meta.brushStrokeLight}
          strokeWidth="16"
          strokeLinecap="round"
          initial={prefersReduced ? { pathLength: 1 } : { pathLength: 0, opacity: 0.45 }}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{
            duration: prefersReduced ? 0.01 : 0.58,
            delay: prefersReduced ? 0 : delay,
            ease: [0.22, 1, 0.36, 1],
          }}
        />
        <motion.path
          key={`light-b2-${meta.id}`}
          d="M 6 24.5 C 34 21, 76 20, 114 23.5"
          fill="none"
          stroke={meta.brushLineLight}
          strokeWidth="1.5"
          strokeLinecap="round"
          initial={prefersReduced ? { pathLength: 1 } : { pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{
            duration: prefersReduced ? 0.01 : 0.46,
            delay: prefersReduced ? 0 : delay + 0.14,
            ease: [0.22, 1, 0.36, 1],
          }}
        />
      </svg>

      <span className="relative z-10">{meta.zhKeyword}</span>
    </span>
  );
};

interface MineralOrientationCardProps {
  meta: GridOrientationMeta;
  selected: boolean;
  isRecommended: boolean;
  onSelect: (id: GridOrientation) => void;
  onEnterSelected: () => void;
}

/* Mineral editorial Bento card echoing Lemma AI post-login ObsidianBentoCard */
const MineralOrientationCard: React.FC<MineralOrientationCardProps> = ({
  meta,
  selected,
  isRecommended,
  onSelect,
  onEnterSelected,
}) => {
  const { ref, handlers } = useLiquidJelly<HTMLButtonElement>({
    maxTiltDeg: 0,
    pressSquish: 0.012,
    tremorStrength: 0.008,
    applyTransform: false,
  });

  return (
    <button
      ref={ref}
      type="button"
      onClick={() => {
        if (selected) {
          onEnterSelected();
        } else {
          onSelect(meta.id);
        }
      }}
      {...handlers}
      className={`jelly-optical-shell group relative text-left rounded-[20px] overflow-hidden border transition-all duration-200 min-h-[154px] flex flex-col justify-between px-6 py-5 focus:outline-none focus-visible:ring-2 focus-visible:ring-stone-400/50 dark:focus-visible:ring-white/40 cursor-pointer shadow-[inset_0_1px_0_rgba(255,255,255,0.85),0_16px_34px_-18px_rgba(28,25,23,0.16)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.11),0_20px_42px_-18px_rgba(0,0,0,0.88)] ${
        selected
          ? 'border-stone-900/28 dark:border-white/[0.34] ring-1 ring-stone-900/10 dark:ring-white/[0.14]'
          : 'border-stone-900/10 dark:border-white/[0.085] hover:border-stone-900/22 dark:hover:border-white/[0.22]'
      }`}
    >
      {/* Dual-theme mineral surface gradient */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 dark:hidden"
        style={{
          backgroundColor: meta.mineralBgLight,
          backgroundImage: `radial-gradient(240px circle at var(--jx, 65%) var(--jy, 35%), rgba(255,255,255,calc(0.28 + var(--j-hover, 0) * 0.2)), transparent 72%), ${meta.mineralGradientLight}`,
        }}
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 hidden dark:block"
        style={{
          backgroundColor: meta.mineralBgDark,
          backgroundImage: `radial-gradient(240px circle at var(--jx, 65%) var(--jy, 35%), rgba(255,255,255,calc(0.02 + var(--j-hover, 0) * 0.07)), transparent 72%), ${meta.mineralGradientDark}`,
        }}
      />

      {/* Subtle Fresnel edge rim */}
      <span aria-hidden="true" className="jelly-fresnel-rim" />

      {/* Right-anchored 3D matte sculptural artwork with soft mineral dissolve */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
        style={{
          maskImage: meta.maskGradient,
          WebkitMaskImage: meta.maskGradient,
        }}
      >
        <div className="w-full h-full transition-transform duration-300 ease-out group-hover:scale-[1.035]">
          <img
            src={meta.imageUrl}
            alt=""
            referrerPolicy="no-referrer"
            loading="eager"
            style={{
              transform: meta.imageTransform,
              transformOrigin: meta.imageOrigin,
            }}
            className={`w-full h-full object-cover object-center transition-opacity duration-200 ${
              selected
                ? 'opacity-[0.95] dark:opacity-[0.96]'
                : 'opacity-[0.76] group-hover:opacity-[0.94] dark:opacity-[0.72] dark:group-hover:opacity-[0.95]'
            }`}
          />
        </div>
      </div>

      {/* Left-side mineral scrim guaranteeing crisp text contrast */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 dark:hidden"
        style={{
          backgroundImage: `linear-gradient(90deg, ${meta.mineralBgLight} 0%, ${meta.mineralBgLight}F0 36%, ${meta.mineralBgLight}95 54%, transparent 72%)`,
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 hidden dark:block"
        style={{
          backgroundImage: `linear-gradient(90deg, ${meta.mineralBgDark} 0%, ${meta.mineralBgDark}EC 34%, ${meta.mineralBgDark}88 52%, transparent 70%)`,
        }}
      />

      {/* Left editorial typography */}
      <div className="relative z-10 max-w-[60%] flex flex-col justify-between h-full">
        <div>
          <div className="flex items-center gap-2 text-[11px] text-stone-500 dark:text-zinc-400">
            <span className="font-mono-tabular tracking-wide">{meta.shortLabel}</span>
            {isRecommended && (
              <>
                <span aria-hidden="true">·</span>
                <span style={{ color: meta.accentColor }} className="font-medium">
                  本次推荐
                </span>
              </>
            )}
          </div>
          <h3 className="mt-1 font-display text-[19px] font-medium tracking-[-0.015em] leading-[1.28] text-stone-950 dark:text-[#F5F4EF]">
            {meta.zhKeyword}
          </h3>
          <p className="mt-1.5 text-[12px] leading-[1.55] text-stone-600 dark:text-zinc-300/75 line-clamp-2">
            {meta.summary}
          </p>
        </div>

        <div className="pt-4 inline-flex items-center gap-1 text-[12px] font-medium text-stone-700 dark:text-zinc-300/85 group-hover:text-stone-950 dark:group-hover:text-[#F5F4EF] transition-colors">
          <span className="border-b border-transparent group-hover:border-stone-900/35 dark:group-hover:border-white/40 pb-[1px] transition-colors">
            {selected ? '点击直接进入' : '预览此视角'}
          </span>
          <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform duration-200" />
        </div>
      </div>
    </button>
  );
};

export const GridOrientationOnboarding: React.FC<
  GridOrientationOnboardingProps
> = ({
  open,
  nonce,
  recommendation,
  selectedOrientation,
  onSelectOrientation,
  onEnter,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [manuallySwitched, setManuallySwitched] = useState(false);
  const [elapsedMs, setElapsedMs] = useState(0);

  const lastTickRef = useRef<number | null>(null);
  const hasEnteredRef = useRef(false);

  const isPaused = hovered || focused || manuallySwitched;
  const meta = GRID_ORIENTATION_META[selectedOrientation];
  const isRecommended = selectedOrientation === recommendation.recommended;
  const remainingSec = Math.max(0, Math.ceil((AUTO_ENTER_MS - elapsedMs) / 1000));
  const progress = Math.min(1, Math.max(0, elapsedMs / AUTO_ENTER_MS));

  // Reset state cleanly on every fresh entry into Grid Mode
  useEffect(() => {
    if (!open) return;
    setHovered(false);
    setFocused(false);
    setManuallySwitched(false);
    setElapsedMs(0);
    lastTickRef.current = null;
    hasEnteredRef.current = false;
  }, [open, nonce]);

  const handleConfirm = useCallback(() => {
    if (hasEnteredRef.current) return;
    hasEnteredRef.current = true;
    onEnter();
  }, [onEnter]);

  // Smooth auto-enter timer that freezes cleanly while paused
  useEffect(() => {
    if (!open || isPaused) {
      lastTickRef.current = null;
      return;
    }

    let rafId = 0;
    const step = (now: number) => {
      if (lastTickRef.current === null) {
        lastTickRef.current = now;
      }
      const delta = now - lastTickRef.current;
      lastTickRef.current = now;

      setElapsedMs((prev) => {
        const next = prev + delta;
        if (next >= AUTO_ENTER_MS) {
          window.setTimeout(handleConfirm, 0);
          return AUTO_ENTER_MS;
        }
        return next;
      });
      rafId = window.requestAnimationFrame(step);
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [open, isPaused, handleConfirm]);

  const handlePickOrientation = useCallback(
    (next: GridOrientation) => {
      setManuallySwitched(true);
      onSelectOrientation(next);
    },
    [onSelectOrientation]
  );

  // Keyboard shortcuts: Enter/Esc enter, 1-4 or ArrowLeft/ArrowRight switch mode
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (document.activeElement?.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea') return;

      if (e.key === 'Enter' || e.key === 'Escape') {
        e.preventDefault();
        handleConfirm();
        return;
      }

      if (e.key === '1' || e.key === '2' || e.key === '3' || e.key === '4') {
        e.preventDefault();
        const target = ORIENTATION_ORDER[Number(e.key) - 1];
        if (target) handlePickOrientation(target);
        return;
      }

      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault();
        const curIdx = ORIENTATION_ORDER.indexOf(selectedOrientation);
        const dir = e.key === 'ArrowRight' ? 1 : -1;
        const nextIdx =
          (curIdx + dir + ORIENTATION_ORDER.length) % ORIENTATION_ORDER.length;
        handlePickOrientation(ORIENTATION_ORDER[nextIdx]);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, selectedOrientation, handleConfirm, handlePickOrientation]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key={`grid-onboarding-${nonce}`}
          role="dialog"
          aria-modal="true"
          aria-label="Grid 空间导向引导"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={
            prefersReducedMotion
              ? { opacity: 0 }
              : { opacity: 0, filter: 'blur(6px)' }
          }
          transition={{
            duration: prefersReducedMotion ? 0.14 : 0.34,
            ease: REVEAL_EASE,
          }}
          className="absolute inset-0 z-40 flex flex-col overflow-hidden bg-[#F5F2EC] dark:bg-[#060609] text-stone-900 dark:text-[#F2F1EC]"
        >
          {/* Layered Deep-Space Nocturnal Twilight Atmosphere (exact Lemma AI onboarding signature) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-0 hidden dark:block"
            style={{
              backgroundImage: [
                'radial-gradient(ellipse 74% 50% at 76% -8%, rgba(162, 122, 198, 0.15) 0%, rgba(206, 122, 90, 0.08) 38%, transparent 72%)',
                'radial-gradient(ellipse 46% 36% at 14% 86%, rgba(96, 165, 250, 0.055) 0%, transparent 66%)',
                'radial-gradient(rgba(255, 255, 255, 0.024) 1px, transparent 1px)',
              ].join(', '),
              backgroundSize: '100% 100%, 100% 100%, 28px 28px',
            }}
          />
          {/* Light Mode Warm Museum Vellum Atmosphere */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-0 dark:hidden"
            style={{
              backgroundImage: [
                'radial-gradient(ellipse 74% 50% at 76% -8%, rgba(217, 119, 87, 0.11) 0%, rgba(162, 122, 198, 0.06) 40%, transparent 72%)',
                'radial-gradient(ellipse 46% 36% at 14% 86%, rgba(59, 130, 246, 0.05) 0%, transparent 66%)',
                'radial-gradient(rgba(24, 23, 21, 0.032) 1px, transparent 1px)',
              ].join(', '),
              backgroundSize: '100% 100%, 100% 100%, 28px 28px',
            }}
          />

          {/* Minimal Top Wordmark + Quiet Skip */}
          <header className="relative z-10 shrink-0 px-7 md:px-12 pt-7 pb-3">
            <div className="max-w-[820px] mx-auto flex items-center justify-between gap-4">
              <div className="flex items-center gap-2 text-[15px] font-medium tracking-[-0.015em] text-stone-900/90 dark:text-[#F4F3EE]/92 whitespace-nowrap">
                <span>Lemma AI</span>
                <span aria-hidden="true" className="text-stone-400 dark:text-zinc-600">
                  ·
                </span>
                <span className="text-stone-500 dark:text-zinc-400 font-normal">
                  Grid Space
                </span>
              </div>

              <button
                type="button"
                onClick={handleConfirm}
                className="text-xs font-mono-tabular text-stone-500 hover:text-stone-950 dark:text-zinc-500 dark:hover:text-zinc-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                跳过 · Enter
              </button>
            </div>
          </header>

          {/* Editorial Main Stage (open canvas, zero modal box) */}
          <div className="relative z-10 flex-1 overflow-y-auto no-scrollbar">
            <div
              onMouseEnter={() => setHovered(true)}
              onMouseLeave={() => setHovered(false)}
              onFocusCapture={() => setFocused(true)}
              onBlurCapture={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                  setFocused(false);
                }
              }}
              className="max-w-[820px] mx-auto px-7 md:px-12 pt-8 md:pt-12 pb-10"
            >
              {/* Unboxed Conversational Context Kicker */}
              <EmergingLine delay={0.04}>
                <div className="flex flex-wrap items-center gap-2 text-[13px] text-stone-500 dark:text-zinc-400">
                  <span>{recommendation.sourceLabel}</span>
                  {recommendation.contextHint && isRecommended && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="truncate max-w-[320px] text-stone-700 dark:text-zinc-300">
                        {recommendation.contextHint}
                      </span>
                    </>
                  )}
                </div>
              </EmergingLine>

              {/* Monumental Editorial Display Headline + Hand-Drawn Brush Highlight */}
              <EmergingLine delay={0.18} className="mt-4">
                <h1
                  className="font-display text-[34px] sm:text-[42px] md:text-[48px] font-medium tracking-[-0.025em] leading-[1.22] text-stone-950 dark:text-[#F7F6F1]"
                  style={{ textWrap: 'balance' }}
                >
                  {isRecommended ? '这一次，为你展开' : '已切换至'}
                  <BrushKeyword meta={meta} delay={0.38} />
                </h1>
              </EmergingLine>

              {/* Grounded Conversational Rationale */}
              <EmergingLine delay={0.4} className="mt-4">
                <p className="text-[15.5px] leading-[1.82] tracking-[0.008em] text-stone-600 dark:text-[#C8C7C0] max-w-[58ch]">
                  {isRecommended ? recommendation.reason : meta.summary}
                </p>
              </EmergingLine>

              {/* Uniform 2×2 Mineral Editorial Bento Grid */}
              <EmergingLine delay={0.58} className="mt-9">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {ORIENTATION_ORDER.map((id) => (
                    <MineralOrientationCard
                      key={id}
                      meta={GRID_ORIENTATION_META[id]}
                      selected={selectedOrientation === id}
                      isRecommended={recommendation.recommended === id}
                      onSelect={handlePickOrientation}
                      onEnterSelected={handleConfirm}
                    />
                  ))}
                </div>
              </EmergingLine>
            </div>
          </div>

          {/* Quiet Bottom Action Lane + Hairline Countdown */}
          <div className="relative z-20 shrink-0 px-7 md:px-12 pb-6 pt-6 bg-gradient-to-t from-[#F5F2EC] via-[#F5F2EC]/94 to-transparent dark:from-[#060609] dark:via-[#060609]/94">
            <div className="max-w-[820px] mx-auto flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-2 text-[12.5px] text-stone-500 dark:text-zinc-400 tabular-nums whitespace-nowrap">
                {isPaused ? (
                  <>
                    <Pause className="w-3.5 h-3.5 opacity-75 shrink-0" />
                    <span>
                      {manuallySwitched ? '已切换视角 · 确认后进入' : '已暂停倒计时'}
                    </span>
                  </>
                ) : (
                  <span>{remainingSec} 秒后自动进入</span>
                )}
              </div>

              <button
                type="button"
                onClick={handleConfirm}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-stone-950 hover:bg-stone-800 dark:bg-[#F5F4EF] dark:hover:bg-white text-[#F5F4EF] dark:text-[#060609] text-[13.5px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-[0_14px_34px_-12px_rgba(24,23,21,0.3)] dark:shadow-[0_14px_34px_-12px_rgba(255,255,255,0.22)]"
              >
                <span>
                  {manuallySwitched ? `进入「${meta.zhKeyword}」` : `进入${meta.zhKeyword}`}
                </span>
                <ArrowUpRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Ultra-thin Compositor-Only Auto-Enter Progress Hairline */}
          <div
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 z-30 h-[2px] bg-stone-900/[0.06] dark:bg-white/[0.06]"
          >
            <div
              className={`h-full origin-left ${meta.progressClass}`}
              style={{
                transform: `scaleX(${manuallySwitched ? 1 : 1 - progress})`,
                opacity: isPaused && !manuallySwitched ? 0.55 : 0.92,
              }}
            />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
