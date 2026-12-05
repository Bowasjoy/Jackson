import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { Hand } from 'lucide-react';
import type { WeddingTheme } from '../config/themes';
import { WEDDING_CONFIG } from '../config/weddingConfig';
import { useWeddingTheme } from '../context/ThemeContext';
import { formatDearGuestName } from '../lib/guestService';
import { ThemeSelector } from './ThemeSelector';
import { WelcomeScene } from './WelcomeScene';

interface EnvelopeIntroProps {
  isOpened: boolean;
  isCardSettled: boolean;
  forceCompleteSignal: number;
  guestName?: string | null;
  coverPhotoUrl?: string | null;
  coverPhotoCaption?: string | null;
  onOpen: () => void;
  onCardSettled: () => void;
  onSkipIntro: () => void;
  onScrollToRings: () => void;
  onUserInteraction?: () => void;
}

const FLORAL_GOLD_STROKES = [
  'M18,220 C56,220 88,220 124,220 C142,220 156,214 166,220 C156,226 142,220 124,220',
  'M22,220 C52,202 74,174 78,140 C82,108 64,84 82,58 C94,40 116,44 114,62 C112,76 96,76 94,64',
  'M22,220 C52,238 74,266 78,300 C82,332 64,356 82,382 C94,400 116,396 114,378 C112,364 96,364 94,376',
  'M38,184 C20,164 16,132 32,110 C44,94 64,102 60,120 C57,132 42,128 44,116',
  'M38,256 C20,276 16,308 32,330 C44,346 64,338 60,320 C57,308 42,312 44,324',
  'M66,220 C84,196 114,194 134,220 C114,246 84,244 66,220 Z',
  'M46,220 C60,206 78,206 90,220 C78,234 60,234 46,220 Z',
  'M78,154 C96,154 114,142 116,124 C118,110 104,104 96,114',
  'M78,286 C96,286 114,298 116,316 C118,330 104,336 96,326',
];

const FLORAL_FILLED_PETALS = [
  'M92,220 C102,208 118,208 128,220 C118,232 102,232 92,220 Z',
  'M78,136 C88,126 100,126 106,134 C98,144 86,144 78,136 Z',
  'M78,304 C88,314 100,314 106,306 C98,296 86,296 78,304 Z',
  'M30,152 C40,144 52,146 56,156 C46,162 36,160 30,152 Z',
  'M30,288 C40,296 52,294 56,284 C46,278 36,280 30,288 Z',
];

const FLORAL_ACCENT_DOTS = [
  { cx: 148, cy: 220, r: 2.2 },
  { cx: 102, cy: 62, r: 2.1 },
  { cx: 102, cy: 378, r: 2.1 },
  { cx: 48, cy: 118, r: 1.9 },
  { cx: 48, cy: 322, r: 1.9 },
  { cx: 104, cy: 118, r: 1.7 },
  { cx: 104, cy: 322, r: 1.7 },
];

const CORNER_FLORAL_STROKES = [
  'M12,146 C18,104 42,72 78,56 C106,44 134,56 140,78 C145,96 126,110 110,100 C98,92 104,74 118,76',
  'M32,148 C44,118 68,100 100,100 C124,100 138,116 130,136',
  'M16,96 C32,76 32,48 18,28 C10,16 30,8 42,22 C50,34 40,50 28,44',
  'M64,148 C72,128 92,120 112,126',
];

const CORNER_FILLED_PETALS = [
  'M54,96 C66,84 82,84 90,94 C78,104 64,104 54,96 Z',
  'M26,64 C36,56 48,58 52,68 C42,74 32,72 26,64 Z',
];

function EmbossedEmeraldFloralPanel({
  side,
  gradId,
  glowFilterId,
  theme,
}: {
  side: 'left' | 'right';
  gradId: string;
  glowFilterId: string;
  theme: WeddingTheme;
}) {
  return (
    <svg
      viewBox="0 0 220 440"
      preserveAspectRatio="xMinYMid meet"
      aria-hidden="true"
      className={`pointer-events-none absolute top-1/2 -translate-y-1/2 w-[45%] h-[74%] max-w-[420px] ${
        side === 'left' ? 'left-0' : 'right-0 -scale-x-100'
      }`}
    >
      <defs>
        <linearGradient id={gradId} x1="100%" y1="50%" x2="0%" y2="50%">
          <stop offset="0%" stopColor={theme.goldHighlight} />
          <stop offset="35%" stopColor={theme.goldLight} />
          <stop offset="72%" stopColor={theme.gold} />
          <stop offset="100%" stopColor={theme.goldDark} />
        </linearGradient>
        <filter id={glowFilterId} x="-35%" y="-35%" width="170%" height="170%">
          <feGaussianBlur stdDeviation="2.5" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* Embossed Botanical Paper Relief */}
      <g opacity="0.92">
        {FLORAL_FILLED_PETALS.map((d, i) => (
          <g key={`petal-relief-${i}`}>
            <path d={d} transform="translate(1.3, 1.6)" fill={theme.primaryShadow} fillOpacity="0.78" />
            <path
              d={d}
              fill={theme.primaryMid}
              fillOpacity="0.65"
              stroke={theme.primaryHighlight}
              strokeOpacity="0.52"
              strokeWidth="0.9"
            />
          </g>
        ))}

        {FLORAL_GOLD_STROKES.map((d, i) => (
          <g key={`relief-${i}`}>
            <path
              d={d}
              transform="translate(1.3, 1.6)"
              fill="none"
              stroke={theme.primaryShadow}
              strokeWidth="3.1"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d={d}
              fill="none"
              stroke={theme.primaryHighlight}
              strokeOpacity="0.72"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d={d}
              transform="translate(-0.5, -0.6)"
              fill="none"
              stroke={theme.gold}
              strokeOpacity="0.24"
              strokeWidth="0.8"
              strokeLinecap="round"
            />
          </g>
        ))}

        {FLORAL_ACCENT_DOTS.map((dot, i) => (
          <g key={`dot-relief-${i}`}>
            <circle cx={dot.cx + 1} cy={dot.cy + 1.2} r={dot.r + 0.5} fill={theme.primaryShadow} />
            <circle cx={dot.cx} cy={dot.cy} r={dot.r} fill={theme.primaryHighlight} fillOpacity="0.82" />
          </g>
        ))}
      </g>

      {/* Illuminated Metallic Gold Filigree Layer (Phase 3) */}
      <g filter={`url(#${glowFilterId})`}>
        {FLORAL_FILLED_PETALS.map((d, i) => (
          <path
            key={`petal-gold-${i}`}
            d={d}
            className="floral-gold-fill"
            fill={`url(#${gradId})`}
            fillOpacity="0.4"
            stroke={`url(#${gradId})`}
            strokeWidth="1.2"
          />
        ))}
        {FLORAL_GOLD_STROKES.map((d, i) => (
          <path
            key={`gold-${i}`}
            d={d}
            className="floral-gold-path"
            fill="none"
            stroke={`url(#${gradId})`}
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ))}
        {FLORAL_ACCENT_DOTS.map((dot, i) => (
          <circle
            key={`dot-gold-${i}`}
            cx={dot.cx}
            cy={dot.cy}
            r={dot.r}
            className="floral-gold-fill"
            fill={theme.goldHighlight}
          />
        ))}
      </g>
    </svg>
  );
}

function CornerEmeraldFloralEngraving({
  side,
  gradId,
  glowFilterId,
  theme,
}: {
  side: 'left' | 'right';
  gradId: string;
  glowFilterId: string;
  theme: WeddingTheme;
}) {
  return (
    <svg
      viewBox="0 0 160 160"
      aria-hidden="true"
      className={`pointer-events-none absolute bottom-0 w-[34%] max-w-[210px] h-auto ${
        side === 'left' ? 'left-0' : 'right-0 -scale-x-100'
      }`}
    >
      <defs>
        <linearGradient id={gradId} x1="0%" y1="100%" x2="100%" y2="0%">
          <stop offset="0%" stopColor={theme.gold} />
          <stop offset="50%" stopColor={theme.goldLight} />
          <stop offset="100%" stopColor={theme.goldHighlight} />
        </linearGradient>
        <filter id={glowFilterId} x="-35%" y="-35%" width="170%" height="170%">
          <feGaussianBlur stdDeviation="2.4" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {CORNER_FILLED_PETALS.map((d, i) => (
        <g key={`c-petal-relief-${i}`}>
          <path d={d} transform="translate(1.2, 1.5)" fill={theme.primaryShadow} fillOpacity="0.8" />
          <path
            d={d}
            fill={theme.primaryMid}
            fillOpacity="0.62"
            stroke={theme.primaryHighlight}
            strokeOpacity="0.52"
            strokeWidth="0.9"
          />
        </g>
      ))}

      {CORNER_FLORAL_STROKES.map((d, i) => (
        <g key={`c-relief-${i}`}>
          <path
            d={d}
            transform="translate(1.2, 1.5)"
            fill="none"
            stroke={theme.primaryShadow}
            strokeWidth="2.8"
            strokeLinecap="round"
          />
          <path
            d={d}
            fill="none"
            stroke={theme.primaryHighlight}
            strokeOpacity="0.72"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </g>
      ))}

      {/* Subtle White Jasmine Leaves & Gold Tendril Accents on Closed Cover Corners */}
      <g opacity="0.88">
        <path d="M18,142 C32,126 52,126 60,142 C44,148 30,148 18,142 Z" fill={theme.botanicalDark} />
        <path d="M8,108 C22,98 38,104 40,120 C24,122 14,116 8,108 Z" fill={theme.botanicalMid} />
        <circle cx="48" cy="128" r="3" fill={theme.ivorySoft} />
        <circle cx="32" cy="116" r="2.4" fill={theme.ivorySoft} />
      </g>

      <g filter={`url(#${glowFilterId})`}>
        {CORNER_FILLED_PETALS.map((d, i) => (
          <path
            key={`c-petal-gold-${i}`}
            d={d}
            className="floral-gold-fill"
            fill={`url(#${gradId})`}
            fillOpacity="0.4"
            stroke={`url(#${gradId})`}
            strokeWidth="1.1"
          />
        ))}
        {CORNER_FLORAL_STROKES.map((d, i) => (
          <path
            key={`c-gold-${i}`}
            d={d}
            className="floral-gold-path"
            fill="none"
            stroke={`url(#${gradId})`}
            strokeWidth="2.1"
            strokeLinecap="round"
          />
        ))}
      </g>
    </svg>
  );
}

/** Delicate White Jasmine & Gold Sprig tucked around the central gold wax seal */
function SealBotanicalSprig({ theme }: { theme: WeddingTheme }) {
  return (
    <svg
      viewBox="0 0 220 220"
      aria-hidden="true"
      className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-[35] w-[210px] sm:w-[250px] h-auto"
    >
      <defs>
        <linearGradient id="sealGoldSprigGrad" x1="0%" y1="100%" x2="100%" y2="0%">
          <stop offset="0%" stopColor={theme.goldDark} />
          <stop offset="50%" stopColor={theme.goldLight} />
          <stop offset="100%" stopColor={theme.goldHighlight} />
        </linearGradient>
      </defs>

      {/* Gold Vines Radiating Around Seal */}
      <g fill="none" stroke="url(#sealGoldSprigGrad)" strokeWidth="1.35" strokeLinecap="round">
        <path d="M110,110 C98,84 82,66 56,52" />
        <path d="M110,110 C126,84 148,66 172,56" />
        <path d="M110,110 C82,134 62,158 50,184" />
        <path d="M110,110 C138,134 156,158 172,182" />
      </g>

      {/* Subtle Gold Botanical Leaflets Along Vines */}
      <g fill={theme.gold} fillOpacity="0.72">
        <ellipse cx="76" cy="68" rx="4.5" ry="2.1" transform="rotate(-36 76 68)" />
        <ellipse cx="64" cy="58" rx="4" ry="1.8" transform="rotate(-24 64 58)" />
        <ellipse cx="144" cy="70" rx="4.5" ry="2.1" transform="rotate(34 144 70)" />
        <ellipse cx="158" cy="62" rx="4" ry="1.8" transform="rotate(24 158 62)" />
        <ellipse cx="72" cy="148" rx="4.5" ry="2.1" transform="rotate(42 72 148)" />
        <ellipse cx="148" cy="148" rx="4.5" ry="2.1" transform="rotate(-42 148 148)" />
      </g>

      {/* White Baby's-Breath & Jasmine Blossom Sprig Tucked Behind Top of Seal */}
      <g stroke={theme.botanicalMid} strokeWidth="1.2" fill="none" strokeLinecap="round">
        <path d="M108,82 C104,64 100,48 92,34" />
        <path d="M112,82 C118,66 124,52 132,40" />
        <path d="M110,82 C110,60 112,42 114,24" />
      </g>
      {[
        { x: 96, y: 42, r: 4.2 },
        { x: 112, y: 30, r: 4.5 },
        { x: 126, y: 46, r: 4.0 },
        { x: 103, y: 58, r: 3.8 },
        { x: 118, y: 62, r: 3.6 },
        { x: 92, y: 68, r: 3.2 },
      ].map((b, i) => (
        <g key={i} transform={`translate(${b.x}, ${b.y})`}>
          <circle cx="0" cy="0" r={b.r} fill={theme.ivorySoft} stroke={theme.borderSubtle} strokeWidth="0.6" />
          <circle cx="0" cy="0" r={b.r * 0.34} fill={theme.gold} />
        </g>
      ))}
    </svg>
  );
}

export function EnvelopeIntro({
  isOpened,
  isCardSettled,
  forceCompleteSignal,
  guestName,
  coverPhotoUrl,
  coverPhotoCaption,
  onOpen,
  onCardSettled,
  onSkipIntro,
  onScrollToRings,
  onUserInteraction,
}: EnvelopeIntroProps) {
  const { theme } = useWeddingTheme();
  const dearGuestGreeting = formatDearGuestName(guestName);
  const sectionRef = useRef<HTMLElement>(null);
  const topFlapRef = useRef<HTMLDivElement>(null);
  const leftPanelRef = useRef<HTMLDivElement>(null);
  const rightPanelRef = useRef<HTMLDivElement>(null);
  const bottomPanelRef = useRef<HTMLDivElement>(null);
  const sealRef = useRef<HTMLButtonElement>(null);
  const sealGlowRef = useRef<HTMLDivElement>(null);
  const sealSprigRef = useRef<HTMLDivElement>(null);
  const tapHintRef = useRef<HTMLButtonElement>(null);
  const coverGuestRef = useRef<HTMLDivElement>(null);
  const themeSelectorRef = useRef<HTMLDivElement>(null);

  const seamTopLeftRef = useRef<SVGLineElement>(null);
  const seamTopRightRef = useRef<SVGLineElement>(null);
  const seamBottomLeftRef = useRef<SVGLineElement>(null);
  const seamBottomRightRef = useRef<SVGLineElement>(null);

  const centralFlareRef = useRef<HTMLDivElement>(null);
  const volumetricRaysRef = useRef<HTMLDivElement>(null);
  const interiorLightRef = useRef<HTMLDivElement>(null);
  const flareDustRef = useRef<HTMLDivElement>(null);

  const welcomeLayerRef = useRef<HTMLDivElement>(null);
  const kickerRef = useRef<HTMLDivElement>(null);
  const namesRef = useRef<HTMLHeadingElement>(null);
  const dateRef = useRef<HTMLDivElement>(null);
  const scrollCueRef = useRef<HTMLDivElement>(null);
  const skipContainerRef = useRef<HTMLDivElement>(null);

  const timelineRef = useRef<gsap.core.Timeline | null>(null);
  const idleSealTweenRef = useRef<gsap.core.Tween | null>(null);
  const hasTriggeredRef = useRef(false);
  const [isOpening, setIsOpening] = useState(false);
  const [welcomeActive, setWelcomeActive] = useState(false);

  useEffect(() => {
    const ctx = gsap.context(() => {
      const seamLines = [
        seamTopLeftRef.current,
        seamTopRightRef.current,
        seamBottomLeftRef.current,
        seamBottomRightRef.current,
      ].filter((el): el is SVGLineElement => el !== null);

      const floralPaths = gsap.utils.toArray<SVGPathElement>('.floral-gold-path');
      const floralFills = gsap.utils.toArray<SVGElement>('.floral-gold-fill');

      gsap.set(seamLines, {
        attr: { x2: 50, y2: 50 },
        opacity: 0,
      });

      floralPaths.forEach((path) => {
        const len = path.getTotalLength ? path.getTotalLength() : 200;
        gsap.set(path, {
          strokeDasharray: len,
          strokeDashoffset: len,
          opacity: 0,
        });
      });

      gsap.set(floralFills, { opacity: 0 });

      gsap.set(topFlapRef.current, { rotateX: 0, zIndex: 30, transformPerspective: 1400 });
      gsap.set(leftPanelRef.current, { xPercent: 0, rotateY: 0, opacity: 1, transformPerspective: 1400 });
      gsap.set(rightPanelRef.current, { xPercent: 0, rotateY: 0, opacity: 1, transformPerspective: 1400 });
      gsap.set(bottomPanelRef.current, { yPercent: 0, rotateX: 0, opacity: 1, transformPerspective: 1400 });
      gsap.set(sealRef.current, { y: 0, scale: 1, opacity: 1 });
      gsap.set(sealGlowRef.current, { opacity: 0.5, scale: 1 });
      gsap.set(sealSprigRef.current, { opacity: 1, scale: 1 });

      gsap.set(centralFlareRef.current, { opacity: 0, scale: 0.1 });
      gsap.set(volumetricRaysRef.current, { opacity: 0, scale: 0.25, rotation: -8 });
      gsap.set(flareDustRef.current, { opacity: 0, scale: 0.35 });
      gsap.set(interiorLightRef.current, { opacity: 0, scale: 0.6 });

      gsap.set(welcomeLayerRef.current, { opacity: 0, scale: 1.03, pointerEvents: 'none' });
      gsap.set(kickerRef.current, { opacity: 0, y: 12 });
      gsap.set(namesRef.current, { opacity: 0, y: 14 });
      gsap.set(dateRef.current, { opacity: 0, y: 10 });
      gsap.set(scrollCueRef.current, { opacity: 0, y: 10 });

      const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (!prefersReducedMotion && sealGlowRef.current) {
        idleSealTweenRef.current = gsap.to(sealGlowRef.current, {
          opacity: 0.78,
          scale: 1.1,
          duration: 2.2,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
        });
      }

      const tl = gsap.timeline({
        paused: true,
        onStart: () => {
          idleSealTweenRef.current?.kill();
        },
        onComplete: () => {
          onOpen();
          onCardSettled();
        },
      });

      // PHASE 1 — SEAL GLOW ANTICIPATION (0–0.4s)
      tl.to(
        sealGlowRef.current,
        { opacity: 0.96, scale: 1.18, duration: 0.4, ease: 'power1.out' },
        0
      )
        .to(
          [
            tapHintRef.current,
            skipContainerRef.current,
            coverGuestRef.current,
            themeSelectorRef.current,
          ].filter(Boolean),
          { opacity: 0, pointerEvents: 'none', duration: 0.28, ease: 'power1.out' },
          0
        )

        // PHASE 2 — GOLDEN FIRE RADIATING ALONG SEAMS (0.4–1.3s)
        .to(
          centralFlareRef.current,
          { opacity: 0.96, scale: 0.74, duration: 0.9, ease: 'power2.out' },
          0.4
        )
        .to(
          volumetricRaysRef.current,
          { opacity: 0.85, scale: 0.84, rotation: 5, duration: 0.9, ease: 'power2.out' },
          0.46
        )
        .to(
          flareDustRef.current,
          { opacity: 0.92, scale: 0.88, duration: 0.85, ease: 'power2.out' },
          0.5
        )
        .to(seamLines, { opacity: 0.98, duration: 0.16, ease: 'power1.out' }, 0.46)
        .to(seamTopLeftRef.current, { attr: { x2: 31, y2: 31 }, duration: 0.8, ease: 'power2.inOut' }, 0.5)
        .to(seamTopRightRef.current, { attr: { x2: 69, y2: 31 }, duration: 0.8, ease: 'power2.inOut' }, 0.5)
        .to(seamBottomLeftRef.current, { attr: { x2: 31, y2: 69 }, duration: 0.8, ease: 'power2.inOut' }, 0.5)
        .to(seamBottomRightRef.current, { attr: { x2: 69, y2: 69 }, duration: 0.8, ease: 'power2.inOut' }, 0.5)

        // PHASE 3 — GOLDEN BOTANICAL ILLUMINATION (1.3–2.2s)
        .to(seamTopLeftRef.current, { attr: { x2: 0, y2: 0 }, duration: 0.75, ease: 'power2.out' }, 1.3)
        .to(seamTopRightRef.current, { attr: { x2: 100, y2: 0 }, duration: 0.75, ease: 'power2.out' }, 1.3)
        .to(seamBottomLeftRef.current, { attr: { x2: 0, y2: 100 }, duration: 0.75, ease: 'power2.out' }, 1.3)
        .to(seamBottomRightRef.current, { attr: { x2: 100, y2: 100 }, duration: 0.75, ease: 'power2.out' }, 1.3)
        .to(centralFlareRef.current, { scale: 1.06, opacity: 1, duration: 0.85, ease: 'power2.inOut' }, 1.3)
        .to(volumetricRaysRef.current, { scale: 1.14, opacity: 0.95, rotation: 14, duration: 0.9, ease: 'power2.inOut' }, 1.3)
        .to(flareDustRef.current, { scale: 1.12, opacity: 1, duration: 0.85, ease: 'power1.out' }, 1.3)
        .to(
          floralPaths,
          {
            strokeDashoffset: 0,
            opacity: 1,
            duration: 0.78,
            stagger: 0.025,
            ease: 'power2.out',
          },
          1.34
        )
        .to(
          floralFills,
          {
            opacity: 1,
            duration: 0.65,
            stagger: 0.03,
            ease: 'power2.out',
          },
          1.52
        )

        // PHASE 4 — 3D PERSPECTIVE ENVELOPE OPENING (2.2–3.4s)
        .to(
          [sealRef.current, sealGlowRef.current, sealSprigRef.current],
          { y: -16, scale: 1.08, opacity: 0, duration: 0.45, ease: 'power2.in' },
          2.2
        )
        .to(
          interiorLightRef.current,
          { opacity: 1, scale: 1.12, duration: 0.9, ease: 'power2.out' },
          2.35
        )
        .to(
          topFlapRef.current,
          { rotateX: 152, duration: 0.95, ease: 'power2.inOut' },
          2.35
        )
        .set(topFlapRef.current, { zIndex: 8 }, 2.82)
        .to(
          leftPanelRef.current,
          { xPercent: -52, rotateY: 26, opacity: 0, duration: 0.95, ease: 'power2.inOut' },
          2.45
        )
        .to(
          rightPanelRef.current,
          { xPercent: 52, rotateY: -26, opacity: 0, duration: 0.95, ease: 'power2.inOut' },
          2.45
        )
        .to(
          bottomPanelRef.current,
          { yPercent: 38, rotateX: -20, opacity: 0, duration: 0.95, ease: 'power2.inOut' },
          2.45
        )
        .to(
          [seamLines, centralFlareRef.current, volumetricRaysRef.current, flareDustRef.current],
          { opacity: 0, duration: 0.6, ease: 'power2.out' },
          2.72
        )

        // PHASE 5 — IVORY WELCOME SCENE REVEAL (3.4–4.7s)
        .call(() => setWelcomeActive(true), [], 3.4)
        .set(welcomeLayerRef.current, { pointerEvents: 'auto' }, 3.4)
        .to(
          welcomeLayerRef.current,
          { opacity: 1, scale: 1, duration: 1.2, ease: 'power2.out' },
          3.4
        )
        .to(
          interiorLightRef.current,
          { opacity: 0, duration: 1.1, ease: 'power2.out' },
          3.55
        )

        // PHASE 6 — ROYAL CALLIGRAPHY & CTA REVEAL (4.7–5.5s)
        .to(kickerRef.current, { opacity: 1, y: 0, duration: 0.42, ease: 'power2.out' }, 4.55)
        .to(namesRef.current, { opacity: 1, y: 0, duration: 0.48, ease: 'power2.out' }, 4.75)
        .to(dateRef.current, { opacity: 1, y: 0, duration: 0.42, ease: 'power2.out' }, 5.0)
        .to(scrollCueRef.current, { opacity: 1, y: 0, duration: 0.4, ease: 'power2.out' }, 5.12);

      timelineRef.current = tl;
    }, sectionRef);

    return () => {
      idleSealTweenRef.current?.kill();
      ctx.revert();
    };
  }, [onCardSettled, onOpen]);

  useEffect(() => {
    if (forceCompleteSignal > 0 && timelineRef.current) {
      hasTriggeredRef.current = true;
      setIsOpening(true);
      setWelcomeActive(true);
      idleSealTweenRef.current?.kill();
      timelineRef.current.progress(1).pause();
    }
  }, [forceCompleteSignal]);

  const handleTriggerOpen = () => {
    if (hasTriggeredRef.current || isOpened || isOpening) return;
    hasTriggeredRef.current = true;
    setIsOpening(true);
    onUserInteraction?.();

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) {
      idleSealTweenRef.current?.kill();
      setWelcomeActive(true);
      timelineRef.current?.progress(1).pause();
      onOpen();
      onCardSettled();
      return;
    }

    timelineRef.current?.play(0);
  };

  return (
    <section
      ref={sectionRef}
      aria-label="Wedding Invitation Envelope"
      className="relative min-h-dvh w-full overflow-hidden select-none envelope-perspective transition-colors duration-300"
      style={{ backgroundColor: theme.primaryDeep }}
    >
      {/* Discreet Top-Right Skip Intro Control */}
      {!isCardSettled && (
        <div ref={skipContainerRef} className="absolute top-2.5 right-3 sm:top-4 sm:right-5 z-50">
          <button
            type="button"
            onClick={() => {
              onUserInteraction?.();
              onSkipIntro();
            }}
            className="min-h-[44px] px-3.5 py-2 text-[11px] font-medium tracking-[0.16em] uppercase rounded-full backdrop-blur-xs border transition-colors cursor-pointer whitespace-nowrap"
            style={{
              color: theme.goldLight,
              backgroundColor: `rgba(${theme.panelDarkRgb}, 0.72)`,
              borderColor: `${theme.gold}66`,
            }}
          >
            Skip Intro
          </button>
        </div>
      )}

      {/* PHASE 5 & 6: FULL-SCREEN IVORY TAJ MAHAL WELCOME SCENE (REVEALED AFTER OPENING) */}
      <div className="absolute inset-0 z-10 overflow-hidden">
        <WelcomeScene
          ref={welcomeLayerRef}
          active={welcomeActive}
          guestName={guestName}
          coverPhotoUrl={coverPhotoUrl}
          coverPhotoCaption={coverPhotoCaption}
          onScrollToRings={onScrollToRings}
          kickerRef={kickerRef}
          namesRef={namesRef}
          dateRef={dateRef}
          scrollCueRef={scrollCueRef}
        />

        {/* Interior Warm Gold Firelight Transition Overlay */}
        <div
          ref={interiorLightRef}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-40 opacity-0"
          style={{
            background: `radial-gradient(circle at 50% 50%, rgba(255, 250, 232, 0.94) 0%, ${theme.goldHighlight}a6 32%, ${theme.gold}38 58%, transparent 80%)`,
          }}
        />
      </div>

      {/* CLOSED ENVELOPE PANELS (4 LAYERED TEXTURED PAPER PANELS) */}

      {/* Left Triangular Panel */}
      <div
        ref={leftPanelRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-20 emerald-paper-panel"
        style={{ clipPath: 'polygon(0% 0%, 50% 50%, 0% 100%)' }}
      >
        <div
          className="absolute inset-0"
          style={{
            background: `linear-gradient(90deg, rgba(${theme.shadowRgb},0.48) 0%, rgba(${theme.panelMidRgb},0.16) 58%, rgba(245,227,173,0.06) 100%)`,
          }}
        />
        <EmbossedEmeraldFloralPanel
          side="left"
          gradId="leftFloralGold"
          glowFilterId="leftFloralGlow"
          theme={theme}
        />
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 w-full h-full">
          <line x1="0" y1="0" x2="50" y2="50" stroke={theme.gold} strokeOpacity="0.48" strokeWidth="1" vectorEffect="non-scaling-stroke" />
          <line x1="0" y1="100" x2="50" y2="50" stroke={theme.gold} strokeOpacity="0.48" strokeWidth="1" vectorEffect="non-scaling-stroke" />
        </svg>
      </div>

      {/* Right Triangular Panel */}
      <div
        ref={rightPanelRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-20 emerald-paper-panel"
        style={{ clipPath: 'polygon(100% 0%, 50% 50%, 100% 100%)' }}
      >
        <div
          className="absolute inset-0"
          style={{
            background: `linear-gradient(270deg, rgba(${theme.shadowRgb},0.48) 0%, rgba(${theme.panelMidRgb},0.16) 58%, rgba(245,227,173,0.06) 100%)`,
          }}
        />
        <EmbossedEmeraldFloralPanel
          side="right"
          gradId="rightFloralGold"
          glowFilterId="rightFloralGlow"
          theme={theme}
        />
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 w-full h-full">
          <line x1="100" y1="0" x2="50" y2="50" stroke={theme.gold} strokeOpacity="0.48" strokeWidth="1" vectorEffect="non-scaling-stroke" />
          <line x1="100" y1="100" x2="50" y2="50" stroke={theme.gold} strokeOpacity="0.48" strokeWidth="1" vectorEffect="non-scaling-stroke" />
        </svg>
      </div>

      {/* Bottom Triangular Panel */}
      <div
        ref={bottomPanelRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[24] emerald-paper-panel"
        style={{
          clipPath: 'polygon(0% 100%, 50% 50%, 100% 100%)',
          filter: `drop-shadow(0 -10px 22px rgba(${theme.shadowRgb}, 0.58))`,
        }}
      >
        <div
          className="absolute inset-0"
          style={{
            background: `linear-gradient(0deg, rgba(${theme.shadowRgb},0.56) 0%, rgba(${theme.panelMidRgb},0.2) 65%, rgba(245,227,173,0.07) 100%)`,
          }}
        />
        <CornerEmeraldFloralEngraving
          side="left"
          gradId="bottomLeftCornerGold"
          glowFilterId="bottomLeftCornerGlow"
          theme={theme}
        />
        <CornerEmeraldFloralEngraving
          side="right"
          gradId="bottomRightCornerGold"
          glowFilterId="bottomRightCornerGlow"
          theme={theme}
        />

        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 w-full h-full">
          <line x1="0" y1="100" x2="50" y2="50" stroke={theme.gold} strokeOpacity="0.72" strokeWidth="1.25" vectorEffect="non-scaling-stroke" />
          <line x1="100" y1="100" x2="50" y2="50" stroke={theme.gold} strokeOpacity="0.72" strokeWidth="1.25" vectorEffect="non-scaling-stroke" />
        </svg>
      </div>

      {/* Top Triangular Flap (rotates open in 3D perspective in Phase 4) */}
      <div
        ref={topFlapRef}
        aria-hidden="true"
        className="preserve-3d pointer-events-none absolute top-0 left-0 right-0 h-1/2 z-30 origin-top"
      >
        <div
          className="backface-hidden absolute inset-0 emerald-paper-panel flex flex-col items-center pt-10 sm:pt-14"
          style={{
            clipPath: 'polygon(0% 0%, 100% 0%, 50% 100%)',
            filter: `drop-shadow(0 14px 24px rgba(${theme.shadowRgb}, 0.72))`,
          }}
        >
          <div
            className="absolute inset-0"
            style={{
              background: `linear-gradient(180deg, rgba(${theme.panelDarkRgb},0.44) 0%, rgba(${theme.panelMidRgb},0.24) 70%, rgba(245,227,173,0.08) 100%)`,
            }}
          />

          {/* Metallic Gold Monogram on Top Flap */}
          <div className="relative z-10 flex flex-col items-center">
            <span
              className="font-ornament text-2xl sm:text-3xl tracking-[0.22em]"
              style={{
                color: theme.goldLight,
                textShadow: `0 2px 10px rgba(${theme.shadowRgb}, 0.65)`,
              }}
            >
              {WEDDING_CONFIG.monogram}
            </span>
            <svg viewBox="0 0 24 24" className="w-4 h-4 mt-1.5" style={{ color: theme.gold }}>
              <path fill="currentColor" d="M12 1 L14 10 L23 12 L14 14 L12 23 L10 14 L1 12 L10 10 Z" />
            </svg>
          </div>

          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 w-full h-full">
            <line x1="0" y1="0" x2="50" y2="100" stroke={theme.gold} strokeOpacity="0.76" strokeWidth="1.35" vectorEffect="non-scaling-stroke" />
            <line x1="100" y1="0" x2="50" y2="100" stroke={theme.gold} strokeOpacity="0.76" strokeWidth="1.35" vectorEffect="non-scaling-stroke" />
          </svg>
        </div>

        {/* Inner Flap Lining (visible as flap flips backward) */}
        <div
          className="backface-hidden absolute inset-0"
          style={{
            transform: 'rotateX(180deg)',
            clipPath: 'polygon(0% 0%, 100% 0%, 50% 100%)',
            background: `linear-gradient(180deg, ${theme.primaryDeep} 0%, ${theme.primaryMid} 100%)`,
          }}
        />
      </div>

      {/* PHASE 2 & 3: DIAGONAL SEAM GOLDEN FIRELIGHT */}
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[34] w-full h-full"
      >
        <defs>
          <filter id="seamBloomFilter" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="1.4" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <g filter="url(#seamBloomFilter)">
          <line ref={seamTopLeftRef} x1="50" y1="50" x2="50" y2="50" stroke={theme.goldHighlight} strokeWidth="2.5" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          <line ref={seamTopRightRef} x1="50" y1="50" x2="50" y2="50" stroke={theme.goldHighlight} strokeWidth="2.5" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          <line ref={seamBottomLeftRef} x1="50" y1="50" x2="50" y2="50" stroke={theme.gold} strokeWidth="2.5" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          <line ref={seamBottomRightRef} x1="50" y1="50" x2="50" y2="50" stroke={theme.gold} strokeWidth="2.5" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        </g>
      </svg>

      {/* Delicate White Jasmine & Gold Sprig Around Wax Seal */}
      <div ref={sealSprigRef} aria-hidden="true" className="pointer-events-none absolute inset-0 z-[35]">
        <SealBotanicalSprig theme={theme} />
      </div>

      {/* PHASE 2 & 3: CENTRAL GOLDEN FLARE + PARTICLES + RAYS */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[36] flex items-center justify-center overflow-hidden mix-blend-screen"
      >
        <div
          ref={volumetricRaysRef}
          className="absolute w-[260px] h-[260px] sm:w-[360px] sm:h-[360px] opacity-0"
        >
          <svg viewBox="0 0 200 200" className="w-full h-full">
            <defs>
              <radialGradient id="rayGrad" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#FFFDF2" stopOpacity="0.92" />
                <stop offset="28%" stopColor={theme.goldHighlight} stopOpacity="0.48" />
                <stop offset="62%" stopColor={theme.gold} stopOpacity="0.12" />
                <stop offset="85%" stopColor={theme.gold} stopOpacity="0" />
              </radialGradient>
            </defs>
            {Array.from({ length: 12 }).map((_, idx) => (
              <polygon
                key={idx}
                points="100,100 94,14 106,14"
                fill="url(#rayGrad)"
                transform={`rotate(${idx * 30} 100 100)`}
                opacity={idx % 2 === 0 ? 0.72 : 0.42}
              />
            ))}
          </svg>
        </div>

        <div
          ref={centralFlareRef}
          className="absolute w-44 h-44 sm:w-64 sm:h-64 rounded-full opacity-0"
          style={{
            background: `radial-gradient(circle, rgba(255,253,242,1) 0%, ${theme.goldHighlight}e6 18%, ${theme.goldLight}85 40%, ${theme.gold}29 62%, transparent 76%)`,
            filter: 'blur(6px)',
          }}
        />

        {/* Golden Sparkle Particles & Soft Flower Petals */}
        <div
          ref={flareDustRef}
          className="absolute w-52 h-52 sm:w-72 sm:h-72 opacity-0"
        >
          {[
            { x: '48%', y: '34%', s: 3.5, petal: false },
            { x: '64%', y: '44%', s: 2.5, petal: false },
            { x: '36%', y: '46%', s: 3, petal: false },
            { x: '58%', y: '62%', s: 3.5, petal: false },
            { x: '41%', y: '60%', s: 2.5, petal: false },
            { x: '52%', y: '24%', s: 5, petal: true },
            { x: '69%', y: '56%', s: 5, petal: true },
            { x: '30%', y: '54%', s: 5, petal: true },
          ].map((dot, i) => (
            <span
              key={i}
              className="absolute rounded-full"
              style={{
                left: dot.x,
                top: dot.y,
                width: `${dot.s}px`,
                height: dot.petal ? `${dot.s * 1.4}px` : `${dot.s}px`,
                backgroundColor: dot.petal ? theme.ivorySoft : theme.goldHighlight,
                boxShadow: `0 0 10px 3px ${theme.goldLight}`,
              }}
            />
          ))}
        </div>
      </div>

      {/* PHASE 1 & 4: CENTRAL GOLD WAX SEAL (PRIMARY INTERACTIVE CONTROL) */}
      <div
        ref={sealGlowRef}
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-[38] w-28 h-28 sm:w-32 sm:h-32 rounded-full blur-xl opacity-50"
        style={{
          background: `radial-gradient(circle, ${theme.goldHighlight}8f 0%, ${theme.gold}3d 55%, transparent 78%)`,
        }}
      />

      <button
        ref={sealRef}
        type="button"
        onClick={handleTriggerOpen}
        disabled={isOpening || isOpened}
        aria-label="Open Invitation — Tap gold wax seal"
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-40 w-[88px] h-[88px] sm:w-24 sm:h-24 rounded-full flex items-center justify-center cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 disabled:cursor-default"
      >
        {/* Metallic Antique-Gold Wax Seal SVG */}
        <svg
          viewBox="0 0 120 120"
          className="w-full h-full"
          style={{ filter: `drop-shadow(0 14px 24px rgba(${theme.shadowRgb}, 0.72))` }}
        >
          <defs>
            <radialGradient id="goldWaxBase" cx="35%" cy="30%" r="72%">
              <stop offset="0%" stopColor="#FFF7D6" />
              <stop offset="35%" stopColor={theme.goldLight} />
              <stop offset="72%" stopColor={theme.gold} />
              <stop offset="100%" stopColor={theme.goldDark} />
            </radialGradient>
            <radialGradient id="goldWaxInner" cx="62%" cy="64%" r="68%">
              <stop offset="0%" stopColor={theme.goldHighlight} />
              <stop offset="60%" stopColor={theme.gold} />
              <stop offset="100%" stopColor={theme.goldDark} />
            </radialGradient>
          </defs>

          <path
            d="M60,5 C72,5 81,10 90,14 C100,19 109,28 112,39 C116,50 116,62 113,73 C110,85 103,97 92,104 C81,111 69,115 57,114 C44,113 31,109 22,100 C12,91 6,78 6,64 C6,51 9,37 17,26 C25,15 39,7 53,5 Z"
            fill="url(#goldWaxBase)"
            stroke="#FFF4CC"
            strokeOpacity="0.68"
            strokeWidth="1.2"
          />

          <circle cx="60" cy="60" r="46" fill="none" stroke="#FFF9E0" strokeOpacity="0.45" strokeWidth="1.2" />
          <circle cx="60" cy="60" r="40" fill="url(#goldWaxInner)" stroke={theme.goldDark} strokeWidth="2.6" />
          <circle cx="60" cy="60" r="36.5" fill="none" stroke="#FFF8DC" strokeOpacity="0.72" strokeWidth="1" />
        </svg>

        <span
          className="absolute font-serif italic font-semibold text-[19px] sm:text-[22px] tracking-[0.04em] text-[#4E3911]"
          style={{
            textShadow: '0 1px 0 rgba(255, 249, 224, 0.85), 0 -1px 1px rgba(72, 52, 14, 0.42)',
          }}
        >
          {WEDDING_CONFIG.waxMonogram}
        </span>
      </button>

      {/* Tap-to-Open Cue Below Seal */}
      <div className="absolute top-[calc(50%+64px)] sm:top-[calc(50%+74px)] left-1/2 -translate-x-1/2 z-40">
        <button
          ref={tapHintRef}
          type="button"
          onClick={handleTriggerOpen}
          disabled={isOpening || isOpened}
          className="min-h-[44px] px-4 py-1.5 flex flex-col items-center gap-1 transition-colors cursor-pointer whitespace-nowrap rounded-lg disabled:pointer-events-none"
          style={{ color: theme.goldHighlight }}
        >
          <Hand className="w-5 h-5" style={{ color: theme.goldLight }} aria-hidden="true" />
          <span className="text-xs font-medium tracking-[0.18em] uppercase">
            Open Invitation
          </span>
        </button>
      </div>

      {/* Personalised Guest Greeting on Closed Envelope Cover */}
      {dearGuestGreeting && (
        <div
          ref={coverGuestRef}
          className="pointer-events-none absolute top-[calc(50%+118px)] sm:top-[calc(50%+134px)] left-1/2 -translate-x-1/2 z-40 w-[calc(100%-2.5rem)] max-w-md text-center px-3"
        >
          <p
            className="font-ornament text-[9.5px] sm:text-[10.5px] tracking-[0.24em] uppercase"
            style={{ color: theme.goldLight }}
          >
            Personal Invitation
          </p>
          <p
            className={`mt-0.5 font-serif italic font-semibold text-balance leading-snug break-words [overflow-wrap:anywhere] ${
              dearGuestGreeting.length > 34 ? 'text-base sm:text-xl' : 'text-lg sm:text-2xl'
            }`}
            style={{
              color: theme.onPrimaryText,
              textShadow: `0 2px 10px rgba(${theme.shadowRgb}, 0.72)`,
            }}
          >
            {dearGuestGreeting}
          </p>
        </div>
      )}

      {/* Pre-Opening Colour Selector Bar */}
      {!isCardSettled && (
        <div
          ref={themeSelectorRef}
          className="pointer-events-none absolute bottom-3.5 sm:bottom-6 inset-x-0 z-40 flex justify-center px-16"
        >
          <div className="pointer-events-auto">
            <ThemeSelector variant="opening" />
          </div>
        </div>
      )}
    </section>
  );
}

