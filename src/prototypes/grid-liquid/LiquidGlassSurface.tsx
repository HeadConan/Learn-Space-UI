import React from 'react';
import { useLiquidJelly, type LiquidJellyOptions } from '../../components/onboarding/useLiquidJelly';

export type LiquidGlassTint =
  | 'neutral'
  | 'amber'
  | 'emerald'
  | 'sky'
  | 'violet'
  | 'rose';

const TINT_CLASS: Record<LiquidGlassTint, string> = {
  neutral: '',
  amber: 'lg-tint-amber',
  emerald: 'lg-tint-emerald',
  sky: 'lg-tint-sky',
  violet: 'lg-tint-violet',
  rose: 'lg-tint-rose',
};

/**
 * Ambient luminous refraction backdrop layer + subtle edge SVG displacement definition.
 * Placed once behind the Liquid Glass Grid scroll canvas so moving panels visibly
 * refract shifting tonal washes underneath.
 */
export const LiquidRefractionBackdrop: React.FC = () => (
  <>
    <svg
      aria-hidden="true"
      width="0"
      height="0"
      className="pointer-events-none absolute w-0 h-0 overflow-hidden"
    >
      <defs>
        <filter id="lg-edge-refract" x="-8%" y="-8%" width="116%" height="116%">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.012 0.018"
            numOctaves="2"
            seed="7"
            result="noise"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="noise"
            scale="3.2"
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>
      </defs>
    </svg>

    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 overflow-hidden z-0"
    >
      <div className="absolute -top-28 -left-24 w-[520px] h-[520px] rounded-full bg-[#D97757]/12 dark:bg-[#D97757]/14 blur-[96px]" />
      <div className="absolute top-[14%] -right-24 w-[480px] h-[480px] rounded-full bg-[#38BDF8]/12 dark:bg-[#38BDF8]/11 blur-[108px]" />
      <div className="absolute bottom-[-140px] left-[28%] w-[560px] h-[420px] rounded-full bg-[#10B981]/10 dark:bg-[#10B981]/08 blur-[110px]" />
    </div>
  </>
);

interface LiquidGlassSurfaceProps {
  children: React.ReactNode;
  className?: string;
  tint?: LiquidGlassTint;
  interactive?: boolean;
  showChromaticRim?: boolean;
  jellyOptions?: LiquidJellyOptions;
  onClick?: (e: React.MouseEvent<HTMLElement>) => void;
  ariaLabel?: string;
  role?: string;
}

/**
 * Multi-layer Liquid Glass plate with cursor-tracking Fresnel rim,
 * subtle chromatic dispersion lip, and optional Q-elastic tactile press.
 */
export const LiquidGlassSurface: React.FC<LiquidGlassSurfaceProps> = ({
  children,
  className = '',
  tint = 'neutral',
  interactive = false,
  showChromaticRim = true,
  jellyOptions,
  onClick,
  ariaLabel,
  role,
}) => {
  const { ref, handlers } = useLiquidJelly<HTMLDivElement>({
    maxTiltDeg: interactive ? 2.4 : 0.8,
    pressSquish: interactive ? 0.016 : 0.004,
    tremorStrength: interactive ? 0.016 : 0.006,
    applyTransform: interactive,
    ...jellyOptions,
  });

  const isClickable = typeof onClick === 'function';

  return (
    <div
      ref={ref}
      role={role ?? (isClickable ? 'button' : undefined)}
      tabIndex={isClickable ? 0 : undefined}
      aria-label={ariaLabel}
      onClick={onClick}
      onKeyDown={
        isClickable
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onClick(e as unknown as React.MouseEvent<HTMLElement>);
              }
            }
          : undefined
      }
      {...handlers}
      className={`jelly-optical-shell lg-glass-panel relative overflow-hidden rounded-[24px] ${
        TINT_CLASS[tint]
      } ${isClickable ? 'cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D97757]/60' : ''} ${className}`}
    >
      {/* Fresnel specular perimeter & edge caustic sheen */}
      <span aria-hidden="true" className="jelly-fresnel-rim" />
      {showChromaticRim && <span aria-hidden="true" className="jelly-chromatic-rim" />}
      <span aria-hidden="true" className="jelly-caustic-sheen" />

      {/* Foreground content sits crisply above optical reflections */}
      <div className="relative z-10 h-full flex flex-col">{children}</div>
    </div>
  );
};
