import React from 'react';
import { useLiquidJelly } from '../onboarding/useLiquidJelly';

export type EditorialTone =
  | 'espresso'
  | 'celadon'
  | 'slate'
  | 'prussian'
  | 'plum'
  | 'ochre'
  | 'rosewood'
  | 'sage'
  | 'obsidian';

const TONE_CLASSES: Record<EditorialTone, string> = {
  espresso:
    'bg-[#F7F3EB] dark:bg-[#191513] text-stone-900 dark:text-[#F4F3EE]',
  celadon:
    'bg-[#EAF0EC] dark:bg-[#121C18] text-stone-900 dark:text-[#F4F3EE]',
  slate:
    'bg-[#FAF8F4] dark:bg-[#13151B] text-stone-900 dark:text-[#F4F3EE]',
  prussian:
    'bg-[#EBF0F7] dark:bg-[#121B26] text-[#11223E] dark:text-[#F4F3EE]',
  plum:
    'bg-[#EFEBF6] dark:bg-[#1B1723] text-[#211A36] dark:text-[#F4F3EE]',
  ochre:
    'bg-[#F4EFE4] dark:bg-[#1C1813] text-stone-900 dark:text-[#F4F3EE]',
  rosewood:
    'bg-[#F3EAE8] dark:bg-[#1C1416] text-[#2C1819] dark:text-[#F4F3EE]',
  sage:
    'bg-[#E9F0EC] dark:bg-[#131E1A] text-stone-900 dark:text-[#F4F3EE]',
  obsidian:
    'bg-[#191D16] dark:bg-[#121610] text-stone-100 dark:text-[#F4F3EE]',
};

const LIGHT_SCRIM_GRADIENT: Record<EditorialTone, string> = {
  espresso: 'from-[#F7F3EB] via-[#F7F3EB]/92 via-46% to-transparent',
  celadon: 'from-[#EAF0EC] via-[#EAF0EC]/94 via-48% to-[#EAF0EC]/10',
  slate: 'from-[#FAF8F4] via-[#FAF8F4]/92 via-48% to-transparent',
  prussian: 'from-[#EBF0F7] via-[#EBF0F7]/94 via-48% to-transparent',
  plum: 'from-[#EFEBF6] via-[#EFEBF6]/94 via-48% to-transparent',
  ochre: 'from-[#F4EFE4] via-[#F4EFE4]/92 via-48% to-transparent',
  rosewood: 'from-[#F3EAE8] via-[#F3EAE8]/92 via-48% to-transparent',
  sage: 'from-[#E9F0EC] via-[#E9F0EC]/94 via-48% to-transparent',
  obsidian: 'from-[#191D16] via-[#191D16]/88 via-46% to-transparent',
};

const DARK_SCRIM_GRADIENT: Record<EditorialTone, string> = {
  espresso: 'dark:from-[#191513] dark:via-[#191513]/92 dark:via-46% dark:to-transparent',
  celadon: 'dark:from-[#121C18] dark:via-[#121C18]/92 dark:via-48% dark:to-[#121C18]/18',
  slate: 'dark:from-[#13151B] dark:via-[#13151B]/92 dark:via-48% dark:to-transparent',
  prussian: 'dark:from-[#121B26] dark:via-[#121B26]/92 dark:via-48% dark:to-transparent',
  plum: 'dark:from-[#1B1723] dark:via-[#1B1723]/92 dark:via-48% dark:to-transparent',
  ochre: 'dark:from-[#1C1813] dark:via-[#1C1813]/92 dark:via-48% dark:to-transparent',
  rosewood: 'dark:from-[#1C1416] dark:via-[#1C1416]/92 dark:via-48% dark:to-transparent',
  sage: 'dark:from-[#131E1A] dark:via-[#131E1A]/92 dark:via-48% dark:to-transparent',
  obsidian: 'dark:from-[#121610] dark:via-[#121610]/88 dark:via-46% dark:to-transparent',
};

interface EditorialPlateProps {
  children: React.ReactNode;
  tone?: EditorialTone;
  interactive?: boolean;
  onClick?: () => void;
  className?: string;
  artworkUrl?: string;
  artworkAlt?: string;
  artworkMask?: string;
  artworkTransform?: string;
  artworkOrigin?: string;
  artworkPosition?: string;
  highlighted?: boolean;
}

/**
 * Museum-grade tactile mineral card surface with pointer-tracked specular sheen,
 * crisp 1px hairline top edge, and optional right-anchored dissolved 3D/editorial imagery.
 */
export const EditorialPlate: React.FC<EditorialPlateProps> = ({
  children,
  tone = 'slate',
  interactive = false,
  onClick,
  className = '',
  artworkUrl,
  artworkAlt = '',
  artworkMask = 'linear-gradient(to right, transparent 0%, transparent 40%, rgba(0,0,0,0.86) 58%, black 76%)',
  artworkTransform = 'scale(1.04)',
  artworkOrigin = '70% 50%',
  artworkPosition = 'object-center',
  highlighted = false,
}) => {
  const { ref, handlers } = useLiquidJelly<HTMLDivElement>({
    maxTiltDeg: 0,
    pressSquish: interactive ? 0.012 : 0.004,
    tremorStrength: interactive ? 0.01 : 0.004,
    applyTransform: false,
  });

  const isClickable = typeof onClick === 'function';

  return (
    <div
      ref={ref}
      role={isClickable ? 'button' : undefined}
      tabIndex={isClickable ? 0 : undefined}
      onClick={onClick}
      onKeyDown={
        isClickable
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onClick();
              }
            }
          : undefined
      }
      {...handlers}
      className={`jelly-optical-shell group relative rounded-[22px] overflow-hidden border transition-all duration-200 shadow-[inset_0_1px_0_rgba(255,255,255,0.82),0_12px_30px_-16px_rgba(28,25,23,0.12)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.11),0_22px_48px_-20px_rgba(0,0,0,0.88)] ${
        TONE_CLASSES[tone]
      } ${
        highlighted
          ? 'ring-2 ring-[#D97757] ring-offset-4 ring-offset-[#F4F2EC] dark:ring-offset-[#070709] border-[#D97757]/60'
          : 'border-stone-900/10 dark:border-white/[0.085]'
      } ${
        isClickable
          ? 'cursor-pointer hover:border-stone-900/20 dark:hover:border-white/[0.2] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D97757]/60 active:scale-[0.992]'
          : ''
      } ${className}`}
    >
      {/* Pointer-tracked subtle radial specular sheen (light & dark calibrated) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-200 hidden dark:block"
        style={{
          backgroundImage:
            'radial-gradient(280px circle at var(--jx, 60%) var(--jy, 30%), rgba(255, 255, 255, 0.065), transparent 72%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-200 dark:hidden"
        style={{
          backgroundImage:
            'radial-gradient(280px circle at var(--jx, 60%) var(--jy, 30%), rgba(255, 255, 255, 0.55), transparent 72%)',
        }}
      />

      {/* Right-Anchored Editorial Artwork with Horizontal Dissolve Mask */}
      {artworkUrl && (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 overflow-hidden"
            style={{
              maskImage: artworkMask,
              WebkitMaskImage: artworkMask,
            }}
          >
            <div className="w-full h-full transition-transform duration-300 ease-out group-hover:scale-[1.035]">
              <img
                src={artworkUrl}
                alt={artworkAlt}
                referrerPolicy="no-referrer"
                loading="eager"
                style={{
                  transform: artworkTransform,
                  transformOrigin: artworkOrigin,
                }}
                className={`w-full h-full object-cover ${artworkPosition} opacity-[0.92] group-hover:opacity-100 transition-opacity duration-200`}
              />
            </div>
          </div>
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-0 bg-gradient-to-r ${LIGHT_SCRIM_GRADIENT[tone]} ${DARK_SCRIM_GRADIENT[tone]}`}
          />
        </>
      )}

      {/* Subtle Fresnel edge rim */}
      <span aria-hidden="true" className="jelly-fresnel-rim" />

      <div className="relative z-10 h-full flex flex-col">{children}</div>
    </div>
  );
};
