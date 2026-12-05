import { forwardRef, useEffect, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import type { WeddingTheme } from '../config/themes';
import { WEDDING_CONFIG } from '../config/weddingConfig';
import { useWeddingTheme } from '../context/ThemeContext';
import { formatDearGuestName } from '../lib/guestService';
import { sanitizeSafeMediaUrl } from '../lib/mediaCompression';
import { MughalArchFrame } from './welcome/MughalArchFrame';
import { HangingLanterns } from './welcome/HangingLanterns';
import { FallingPetalsLayer } from './welcome/FallingPetalsLayer';
import { CoupleWalkingLayer } from './welcome/CoupleWalkingLayer';

interface WelcomeSceneProps {
  active: boolean;
  guestName?: string | null;
  coverPhotoUrl?: string | null;
  coverPhotoCaption?: string | null;
  onScrollToRings: () => void;
  kickerRef: React.RefObject<HTMLDivElement | null>;
  namesRef: React.RefObject<HTMLHeadingElement | null>;
  dateRef: React.RefObject<HTMLDivElement | null>;
  scrollCueRef: React.RefObject<HTMLDivElement | null>;
}

function TajMahalFallbackBackdrop({ theme }: { theme: WeddingTheme }) {
  return (
    <div
      className="absolute inset-0"
      style={{
        background: `linear-gradient(180deg, ${theme.ivorySoft} 0%, ${theme.ivory} 30%, ${theme.parchment} 62%, ${theme.ivory} 100%)`,
      }}
      aria-hidden="true"
    >
      <svg viewBox="0 0 420 760" preserveAspectRatio="xMidYMid slice" className="w-full h-full opacity-90">
        <defs>
          <radialGradient id="fallbackSun" cx="50%" cy="44%" r="42%">
            <stop offset="0%" stopColor={theme.ivorySoft} stopOpacity="0.95" />
            <stop offset="45%" stopColor={theme.goldHighlight} stopOpacity="0.45" />
            <stop offset="100%" stopColor={theme.ivory} stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx="210" cy="340" r="180" fill="url(#fallbackSun)" />
        <g fill={theme.ivorySoft} fillOpacity="0.92" stroke={theme.borderSubtle} strokeWidth="0.6">
          <rect x="84" y="392" width="252" height="16" />
          <path d="M162,392 V328 H258 V392 Z" />
          <path d="M174,328 C172,292 192,270 210,254 C228,270 248,292 246,328 Z" />
          <line x1="210" y1="238" x2="210" y2="254" stroke={theme.gold} strokeWidth="1.4" />
          <path d="M164,328 V314 H182 V328 Z" />
          <path d="M238,328 V314 H256 V328 Z" />
          <rect x="98" y="302" width="9" height="90" />
          <rect x="128" y="324" width="7" height="68" />
          <rect x="285" y="324" width="7" height="68" />
          <rect x="313" y="302" width="9" height="90" />
        </g>
        <polygon points="184,410 236,410 340,760 80,760" fill={theme.parchment} fillOpacity="0.72" />
      </svg>
    </div>
  );
}

export const WelcomeScene = forwardRef<HTMLDivElement, WelcomeSceneProps>(function WelcomeScene(
  {
    active,
    guestName,
    coverPhotoUrl,
    coverPhotoCaption,
    onScrollToRings,
    kickerRef,
    namesRef,
    dateRef,
    scrollCueRef,
  },
  ref
) {
  const { theme } = useWeddingTheme();
  const [bgFailed, setBgFailed] = useState(false);
  const [coverFailed, setCoverFailed] = useState(false);
  const bgParallaxRef = useRef<HTMLDivElement>(null);
  const dearGuestGreeting = formatDearGuestName(guestName);
  const safeCoverUrl = sanitizeSafeMediaUrl(coverPhotoUrl);
  const showCoverPortrait = Boolean(safeCoverUrl && !coverFailed);

  useEffect(() => {
    setCoverFailed(false);
  }, [coverPhotoUrl]);

  // Subtle background scroll parallax (respecting prefers-reduced-motion)
  useEffect(() => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    let rafId = 0;
    const handleScroll = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        if (!bgParallaxRef.current) return;
        const offset = Math.min(48, window.scrollY * 0.12);
        bgParallaxRef.current.style.transform = `translate3d(0, ${offset}px, 0) scale(1.03)`;
      });
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', handleScroll);
    };
  }, []);

  return (
    <div
      ref={ref}
      aria-label="Royal Wedding Welcome Scene"
      className="relative w-full h-full min-h-dvh flex items-center justify-center overflow-hidden ivory-parchment-section"
    >
      {/* Subtle Ambient Ivory & Parchment Vignette for Wide Desktop Viewports */}
      <div
        aria-hidden="true"
        className="pointer-events-none hidden sm:block absolute inset-0"
        style={{
          background: `radial-gradient(ellipse 72% 86% at 50% 48%, ${theme.ivorySoft}f5 0%, ${theme.ivory}fa 60%, ${theme.parchment} 100%)`,
        }}
      />

      {/* Full-Screen Portrait Stage */}
      <div
        className="relative w-full max-w-[540px] h-dvh min-h-[640px] overflow-hidden"
        style={{ backgroundColor: theme.ivory }}
      >
        {/* Soft horizontal ivory feathering on wide desktop viewports */}
        <div
          aria-hidden="true"
          className="pointer-events-none hidden sm:block absolute inset-y-0 left-0 w-10 z-[18]"
          style={{
            background: `linear-gradient(90deg, ${theme.ivory} 0%, ${theme.ivory}00 100%)`,
          }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none hidden sm:block absolute inset-y-0 right-0 w-10 z-[18]"
          style={{
            background: `linear-gradient(270deg, ${theme.ivory} 0%, ${theme.ivory}00 100%)`,
          }}
        />
        {/* LAYER 1: Golden-Hour Taj Mahal & Feathered Marble Pathway Backdrop */}
        <div
          ref={bgParallaxRef}
          className="absolute inset-0 z-0 will-change-transform"
          style={{ transform: 'translate3d(0, 0, 0) scale(1.03)' }}
        >
          {!bgFailed ? (
            <img
              src={WEDDING_CONFIG.welcomeScene.backgroundArtwork.src}
              alt={WEDDING_CONFIG.welcomeScene.backgroundArtwork.alt}
              referrerPolicy="no-referrer"
              onError={() => setBgFailed(true)}
              className="w-full h-full object-cover object-center select-none"
            />
          ) : (
            <TajMahalFallbackBackdrop theme={theme} />
          )}

          {/* Soft Ivory & Atmospheric Sky Blend Harmonized to Theme */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background: `linear-gradient(180deg, ${theme.skyVeilTop} 0%, ${theme.skyVeilMid} 30%, rgba(255, 255, 255, 0.04) 55%, ${theme.skyVeilBottom} 100%)`,
            }}
          />

          {/* Sunlit Feathered Ivory Marble Courtyard Terrace */}
          <svg
            viewBox="0 0 420 260"
            preserveAspectRatio="none"
            aria-hidden="true"
            className="pointer-events-none absolute bottom-0 inset-x-0 w-full h-[40%]"
          >
            <defs>
              <linearGradient id="marbleCourtyardFloor" x1="50%" y1="0%" x2="50%" y2="100%">
                <stop offset="0%" stopColor={theme.ivorySoft} stopOpacity="0" />
                <stop offset="22%" stopColor={theme.ivory} stopOpacity="0.68" />
                <stop offset="56%" stopColor={theme.parchment} stopOpacity="0.93" />
                <stop offset="100%" stopColor={theme.borderSubtle} stopOpacity="0.98" />
              </linearGradient>
              <linearGradient id="marbleFeatherMaskGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="white" stopOpacity="0" />
                <stop offset="14%" stopColor="white" stopOpacity="0.88" />
                <stop offset="50%" stopColor="white" stopOpacity="1" />
                <stop offset="86%" stopColor="white" stopOpacity="0.88" />
                <stop offset="100%" stopColor="white" stopOpacity="0" />
              </linearGradient>
              <mask id="marbleSoftEdges">
                <rect x="0" y="0" width="420" height="260" fill="url(#marbleFeatherMaskGrad)" />
              </mask>
              <radialGradient id="marbleSunSheen" cx="50%" cy="28%" r="54%">
                <stop offset="0%" stopColor={theme.ivorySoft} stopOpacity="0.72" />
                <stop offset="58%" stopColor={theme.goldLight} stopOpacity="0.22" />
                <stop offset="100%" stopColor={theme.parchment} stopOpacity="0" />
              </radialGradient>
            </defs>
            <g mask="url(#marbleSoftEdges)">
              <rect x="0" y="0" width="420" height="260" fill="url(#marbleCourtyardFloor)" />
              <ellipse cx="210" cy="72" rx="150" ry="68" fill="url(#marbleSunSheen)" />
              <g stroke={theme.goldDark} strokeOpacity="0.3" strokeWidth="0.9">
                <line x1="120" y1="42" x2="300" y2="42" />
                <line x1="92" y1="88" x2="328" y2="88" />
                <line x1="56" y1="142" x2="364" y2="142" />
                <line x1="16" y1="204" x2="404" y2="204" />
                <line x1="172" y1="18" x2="96" y2="260" />
                <line x1="210" y1="18" x2="210" y2="260" />
                <line x1="248" y1="18" x2="324" y2="260" />
              </g>
            </g>
          </svg>
        </div>

        {/* LAYER 2: Independently Animated Walking Couple */}
        <div className="pointer-events-none absolute inset-x-0 bottom-[11.5%] sm:bottom-[12.5%] z-10 flex justify-center">
          <CoupleWalkingLayer active={active} />
        </div>

        {/* LAYER 3: Carved Ivory Mughal Scalloped Arch + Botanical Garlands */}
        <MughalArchFrame className="z-[15]" />

        {/* LAYER 4: Antique-Brass Hanging Lanterns */}
        <HangingLanterns active={active} />

        {/* LAYER 5: Continuous Falling Rose Petals & Jasmine Blossoms */}
        <FallingPetalsLayer active={active} />

        {/* LAYER 6: Upper-Center Calligraphy & Serif Typography */}
        <div
          className={`pointer-events-none relative z-30 flex flex-col items-center text-center px-14 ${
            showCoverPortrait
              ? dearGuestGreeting
                ? 'pt-[8dvh] sm:pt-[8dvh]'
                : 'pt-[9.5dvh] sm:pt-[9dvh]'
              : dearGuestGreeting
                ? 'pt-[11.5dvh] sm:pt-[11dvh]'
                : 'pt-[13dvh] sm:pt-[12dvh]'
          }`}
        >
          <div ref={kickerRef} className="flex flex-col items-center opacity-0">
            {dearGuestGreeting && (
              <p
                className={`mb-1 font-serif italic font-semibold leading-tight tracking-[0.02em] max-w-[270px] sm:max-w-[380px] text-balance break-words [overflow-wrap:anywhere] ${
                  dearGuestGreeting.length > 34
                    ? 'text-[15px] sm:text-[19px]'
                    : 'text-[18px] sm:text-[22px]'
                }`}
                style={{
                  color: theme.headingInk,
                  filter: `drop-shadow(0 1px 8px ${theme.ivorySoft})`,
                }}
              >
                {dearGuestGreeting}
              </p>
            )}
            <p
              className="font-serif text-[14.5px] sm:text-[18px] tracking-[0.04em]"
              style={{
                color: theme.bodyInk,
                filter: `drop-shadow(0 1px 6px ${theme.ivorySoft})`,
              }}
            >
              {WEDDING_CONFIG.welcomeScene.kicker}
            </p>
          </div>

          <h1
            ref={namesRef}
            className="mt-0.5 font-script text-[40px] sm:text-[52px] leading-[1.05] opacity-0"
            style={{
              color: theme.headingInk,
              filter: `drop-shadow(0 2px 10px ${theme.ivorySoft})`,
            }}
          >
            {WEDDING_CONFIG.coupleNames}
          </h1>

          <div
            ref={dateRef}
            className="mt-1 flex flex-col items-center opacity-0"
          >
            <p
              className="font-serif text-[15px] sm:text-[17px] font-semibold tracking-[0.12em] uppercase"
              style={{
                color: theme.headingInk,
                filter: `drop-shadow(0 1px 6px ${theme.ivorySoft})`,
              }}
            >
              {WEDDING_CONFIG.shortDateLabel}
            </p>
            <div aria-hidden="true" className="flex items-center justify-center gap-2 w-28 mt-1.5">
              <span
                className="h-px flex-1"
                style={{ background: `linear-gradient(90deg, transparent, ${theme.gold})` }}
              />
              <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" style={{ color: theme.gold }}>
                <path fill="currentColor" d="M12 2 L14.5 9.5 L22 12 L14.5 14.5 L12 22 L9.5 14.5 L2 12 L9.5 9.5 Z" />
              </svg>
              <span
                className="h-px flex-1"
                style={{ background: `linear-gradient(270deg, transparent, ${theme.gold})` }}
              />
            </div>

            {showCoverPortrait && safeCoverUrl && (
              <figure className="mt-2 sm:mt-3 flex flex-col items-center">
                <div
                  className="w-[100px] h-[122px] sm:w-[132px] sm:h-[160px] rounded-t-full rounded-b-xl border-2 p-1"
                  style={{
                    borderColor: theme.gold,
                    backgroundColor: `${theme.ivorySoft}f2`,
                    boxShadow: `0 14px 28px -8px rgba(${theme.shadowRgb}, 0.34)`,
                  }}
                >
                  <div
                    className="w-full h-full rounded-t-full rounded-b-lg overflow-hidden border"
                    style={{
                      borderColor: `${theme.gold}66`,
                      backgroundColor: theme.parchment,
                    }}
                  >
                    <img
                      key={safeCoverUrl}
                      src={safeCoverUrl}
                      alt={coverPhotoCaption || `${WEDDING_CONFIG.coupleNames} cover portrait`}
                      loading="eager"
                      decoding="async"
                      referrerPolicy="no-referrer"
                      onError={() => setCoverFailed(true)}
                      className="w-full h-full object-cover object-top select-none"
                    />
                  </div>
                </div>
              </figure>
            )}
          </div>
        </div>

        {/* LAYER 7: Theme-Styled Bottom Scroll Prompt */}
        <div
          ref={scrollCueRef}
          className="absolute bottom-4 sm:bottom-6 inset-x-0 z-30 flex justify-center px-4 opacity-0"
        >
          <button
            type="button"
            onClick={onScrollToRings}
            className="min-h-[48px] px-6 py-2.5 rounded-full emerald-pill-btn text-sm font-medium tracking-wide flex items-center justify-center gap-2 transition-transform active:scale-[0.98] cursor-pointer whitespace-nowrap"
          >
            <span>Scroll to Continue</span>
            <ChevronDown className="w-4 h-4 animate-bounce" style={{ color: theme.goldLight }} aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
});

