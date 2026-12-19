import React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { ChevronRight } from 'lucide-react';
import { useLiquidJelly } from '../../components/onboarding/useLiquidJelly';
import type { OnboardingLocale, OnboardingSubjectOption } from './onboardingData';

interface HandDrawnHighlightProps {
  children: React.ReactNode;
  variant?: 'brush' | 'underline' | 'accent-underline';
  delay?: number;
}

/**
 * Hand-drawn SVG marker sweep / organic ink underline that draws itself
 * smoothly across key vocabulary once the parent line emerges.
 */
export const HandDrawnHighlight: React.FC<HandDrawnHighlightProps> = ({
  children,
  variant = 'brush',
  delay = 0.5,
}) => {
  const prefersReduced = useReducedMotion();

  if (variant === 'brush') {
    return (
      <span className="relative inline-block px-1 mx-0.5 text-[#FAF8F2] font-medium">
        <svg
          aria-hidden="true"
          viewBox="0 0 120 28"
          preserveAspectRatio="none"
          className="pointer-events-none absolute -inset-x-1 inset-y-0 w-[calc(100%+8px)] h-full overflow-visible -z-10"
        >
          <motion.path
            d="M 3 19 C 24 14, 58 13, 117 17"
            fill="none"
            stroke="rgba(226, 142, 107, 0.32)"
            strokeWidth="15"
            strokeLinecap="round"
            initial={prefersReduced ? { pathLength: 1 } : { pathLength: 0, opacity: 0.4 }}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={{
              duration: prefersReduced ? 0.01 : 0.62,
              delay: prefersReduced ? 0 : delay,
              ease: [0.22, 1, 0.36, 1],
            }}
          />
          <motion.path
            d="M 6 24 C 34 21, 76 20, 114 23"
            fill="none"
            stroke="rgba(242, 179, 142, 0.72)"
            strokeWidth="1.4"
            strokeLinecap="round"
            initial={prefersReduced ? { pathLength: 1 } : { pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{
              duration: prefersReduced ? 0.01 : 0.5,
              delay: prefersReduced ? 0 : delay + 0.14,
              ease: [0.22, 1, 0.36, 1],
            }}
          />
        </svg>
        {children}
      </span>
    );
  }

  const strokeColor =
    variant === 'accent-underline' ? 'rgba(232, 154, 118, 0.85)' : 'rgba(245, 240, 224, 0.62)';

  return (
    <span className="relative inline-block px-0.5 text-[#F7F6F0] font-medium">
      {children}
      <svg
        aria-hidden="true"
        viewBox="0 0 120 12"
        preserveAspectRatio="none"
        className="pointer-events-none absolute left-0 -bottom-1 w-full h-[9px] overflow-visible"
      >
        <motion.path
          d="M 2 7 C 32 3, 76 9, 118 4.5"
          fill="none"
          stroke={strokeColor}
          strokeWidth="2.1"
          strokeLinecap="round"
          initial={prefersReduced ? { pathLength: 1 } : { pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{
            duration: prefersReduced ? 0.01 : 0.55,
            delay: prefersReduced ? 0 : delay,
            ease: [0.22, 1, 0.36, 1],
          }}
        />
        <motion.path
          d="M 8 10 C 44 7.5, 84 10.5, 112 7.5"
          fill="none"
          stroke={strokeColor}
          strokeOpacity="0.45"
          strokeWidth="1.1"
          strokeLinecap="round"
          initial={prefersReduced ? { pathLength: 1 } : { pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{
            duration: prefersReduced ? 0.01 : 0.42,
            delay: prefersReduced ? 0 : delay + 0.16,
            ease: [0.22, 1, 0.36, 1],
          }}
        />
      </svg>
    </span>
  );
};

interface ObsidianBentoCardProps {
  subject: OnboardingSubjectOption;
  locale: OnboardingLocale;
  selected: boolean;
  onSelect: (subject: OnboardingSubjectOption) => void;
}

/**
 * Editorial nocturnal mineral Bento card pairing generous left-aligned typographic
 * breathing room with seamlessly masked 3D matte sculptural illustrations.
 */
export const ObsidianBentoCard: React.FC<ObsidianBentoCardProps> = ({
  subject,
  locale,
  selected,
  onSelect,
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
      onClick={(e) => {
        e.stopPropagation();
        onSelect(subject);
      }}
      {...handlers}
      style={{
        backgroundColor: subject.mineralBg,
        backgroundImage: `radial-gradient(240px circle at var(--jx, 65%) var(--jy, 35%), rgba(255, 255, 255, calc(0.02 + var(--j-hover, 0) * 0.07)), transparent 72%), ${subject.mineralSurfaceGradient}`,
      }}
      className={`jelly-optical-shell group relative text-left rounded-[20px] overflow-hidden border transition-all duration-200 min-h-[168px] flex flex-col justify-between px-6 py-5.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.11),0_18px_38px_-18px_rgba(0,0,0,0.88)] focus:outline-none focus-visible:ring-2 focus-visible:ring-white/40 ${
        selected
          ? 'border-white/[0.34] ring-1 ring-white/[0.14]'
          : 'border-white/[0.085] hover:border-white/[0.22]'
      }`}
    >
      {/* Subtle Fresnel edge rim */}
      <span aria-hidden="true" className="jelly-fresnel-rim" />

      {/* Right-Anchored Sculptural 3D Matte Artwork with Soft Mineral Dissolve */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
        style={{
          maskImage: subject.maskGradient,
          WebkitMaskImage: subject.maskGradient,
        }}
      >
        <div className="w-full h-full transition-transform duration-300 ease-out group-hover:scale-[1.035]">
          <img
            src={subject.imageUrl}
            alt=""
            referrerPolicy="no-referrer"
            loading="eager"
            style={{
              transform: subject.imageTransform,
              transformOrigin: subject.imageOrigin,
            }}
            className="w-full h-full object-cover object-center opacity-[0.94] group-hover:opacity-100 transition-opacity duration-200"
          />
        </div>
      </div>

      {/* Left-side Mineral Field Scrim ensuring crisp text contrast & smooth blending */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage: `linear-gradient(90deg, ${subject.mineralBg} 0%, ${subject.mineralBg}EC 32%, ${subject.mineralBg}88 49%, transparent 66%)`,
        }}
      />

      {/* Left Editorial Typography with Wide Whitespace */}
      <div className="relative z-10 max-w-[54%] flex flex-col justify-between h-full">
        <div className="pt-1">
          <h3 className="text-[18px] font-semibold tracking-[-0.015em] leading-[1.3] text-[#F5F4EF] group-hover:text-white transition-colors">
            {subject.title[locale]}
          </h3>
          <p className="mt-1.5 text-[12.5px] leading-[1.55] text-zinc-300/75 group-hover:text-zinc-200/90 transition-colors line-clamp-2">
            {subject.description[locale]}
          </p>
        </div>

        {/* Quiet Bottom-Left Editorial Action Cue (No Pill Badges) */}
        <div className="pt-5 inline-flex items-center gap-1 text-[12.5px] font-medium text-zinc-300/80 group-hover:text-[#F5F4EF] transition-colors">
          <span className="border-b border-transparent group-hover:border-white/40 pb-[1px] transition-colors">
            {locale === 'zh' ? '探索课程' : 'Explore'}
          </span>
          <ChevronRight className="w-3.5 h-3.5 text-zinc-400 group-hover:text-white group-hover:translate-x-0.5 transition-all duration-200" />
        </div>
      </div>
    </button>
  );
};
