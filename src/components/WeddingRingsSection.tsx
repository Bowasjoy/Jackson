import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { MotionPathPlugin } from 'gsap/MotionPathPlugin';
import { ArrowUp } from 'lucide-react';
import { WEDDING_CONFIG } from '../config/weddingConfig';
import { useWeddingTheme } from '../context/ThemeContext';
import type { WeddingTheme } from '../config/themes';
import { BotanicalCornerGarland, SageSilkRibbonWave } from './BotanicalOrnaments';

gsap.registerPlugin(ScrollTrigger, MotionPathPlugin);

interface WeddingRingsSectionProps {
  onBackToEnvelope: () => void;
}

function RingAArtwork({ prefix, theme }: { prefix: 'back' | 'front'; theme: WeddingTheme }) {
  const bandId = `ringBandGoldA-${prefix}`;
  const innerId = `ringInnerWallA-${prefix}`;
  const highlightId = `ringMotionHighlightA-${prefix}`;
  const shadowId = `ringDropShadowA-${prefix}`;

  return (
    <svg
      viewBox="-105 -105 210 210"
      role="img"
      aria-label="Antique gold wedding band"
      className="w-full h-full overflow-visible"
    >
      <defs>
        <linearGradient id={bandId} x1="15%" y1="10%" x2="85%" y2="90%">
          <stop offset="0%" stopColor="#FFF2B8" />
          <stop offset="22%" stopColor="#D4AF37" />
          <stop offset="48%" stopColor="#8F6912" />
          <stop offset="72%" stopColor="#F2D46F" />
          <stop offset="100%" stopColor="#725008" />
        </linearGradient>

        <linearGradient id={innerId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#4F3604" />
          <stop offset="50%" stopColor="#BA8F20" />
          <stop offset="100%" stopColor="#3E2802" />
        </linearGradient>

        <linearGradient id={highlightId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFFBE0" stopOpacity="0.9" />
          <stop offset="45%" stopColor="#F1D77A" stopOpacity="0.25" />
          <stop offset="100%" stopColor="#D4AF37" stopOpacity="0" />
        </linearGradient>

        <filter id={shadowId} x="-25%" y="-25%" width="150%" height="150%">
          <feDropShadow
            dx="0"
            dy="8"
            stdDeviation="6"
            floodColor="#4B3A20"
            floodOpacity="0.34"
          />
        </filter>
      </defs>

      <g filter={`url(#${shadowId})`}>
        <circle
          cx="0"
          cy="0"
          r="72"
          fill="none"
          stroke={`url(#${bandId})`}
          strokeWidth="20"
        />
        <circle
          cx="0"
          cy="0"
          r="63.5"
          fill="none"
          stroke={`url(#${innerId})`}
          strokeWidth="3.2"
        />
        <circle
          cx="0"
          cy="0"
          r="81.4"
          fill="none"
          stroke="#FFF6C9"
          strokeOpacity="0.82"
          strokeWidth="1.3"
        />
        <circle
          cx="0"
          cy="0"
          r="76.5"
          fill="none"
          stroke="#F7E194"
          strokeOpacity="0.48"
          strokeWidth="1.6"
        />
        <circle
          cx="0"
          cy="0"
          r="72"
          fill="none"
          stroke="#6A4A06"
          strokeOpacity="0.48"
          strokeWidth="1.1"
          strokeDasharray="2.5 4.5"
        />
        <circle
          cx="0"
          cy="0"
          r="62"
          fill="none"
          stroke="#D4AF37"
          strokeOpacity="0.65"
          strokeWidth="0.9"
        />

        {/* Velocity gold highlight streak */}
        <circle
          className="ring-motion-highlight"
          cx="0"
          cy="0"
          r="78"
          fill="none"
          stroke={`url(#${highlightId})`}
          strokeWidth="4.5"
          strokeDasharray="110 340"
          strokeLinecap="round"
          opacity="0"
        />

        {/* Sculpted Bezel Signet Accent at 9-o'clock */}
        <g transform="translate(-72, 0)">
          <rect
            x="-7"
            y="-12"
            width="14"
            height="24"
            rx="3.5"
            fill={`url(#${bandId})`}
            stroke="#FFF4BF"
            strokeWidth="1"
          />
          <rect
            x="-3.5"
            y="-7"
            width="7"
            height="14"
            rx="1.5"
            fill={theme.primary}
            stroke={theme.gold}
            strokeWidth="0.8"
          />
          <circle cx="0" cy="0" r="1.8" fill={theme.ivorySoft} />
        </g>
      </g>
    </svg>
  );
}

function RingBArtwork() {
  return (
    <svg
      viewBox="-105 -105 210 210"
      role="img"
      aria-label="Antique gold pavé solitaire wedding ring"
      className="w-full h-full overflow-visible"
    >
      <defs>
        <linearGradient id="ringBandGoldB" x1="85%" y1="10%" x2="15%" y2="90%">
          <stop offset="0%" stopColor="#FBEBAE" />
          <stop offset="25%" stopColor="#CDA531" />
          <stop offset="50%" stopColor="#7E5B0C" />
          <stop offset="76%" stopColor="#F5DA7C" />
          <stop offset="100%" stopColor="#694806" />
        </linearGradient>

        <linearGradient id="ringInnerWallB" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#4F3604" />
          <stop offset="50%" stopColor="#BA8F20" />
          <stop offset="100%" stopColor="#3E2802" />
        </linearGradient>

        <radialGradient id="diamondFacetB" cx="40%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="45%" stopColor="#FAF4EC" />
          <stop offset="80%" stopColor="#DFD8CC" />
          <stop offset="100%" stopColor="#A6977B" />
        </radialGradient>

        <linearGradient id="ringMotionHighlightB" x1="100%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FFFBE0" stopOpacity="0.9" />
          <stop offset="45%" stopColor="#F1D77A" stopOpacity="0.25" />
          <stop offset="100%" stopColor="#D4AF37" stopOpacity="0" />
        </linearGradient>

        <filter id="ringDropShadowB" x="-25%" y="-25%" width="150%" height="150%">
          <feDropShadow
            dx="0"
            dy="8"
            stdDeviation="6"
            floodColor="#4B3A20"
            floodOpacity="0.34"
          />
        </filter>
      </defs>

      <g filter="url(#ringDropShadowB)">
        <circle
          cx="0"
          cy="0"
          r="72"
          fill="none"
          stroke="url(#ringBandGoldB)"
          strokeWidth="20"
        />
        <circle
          cx="0"
          cy="0"
          r="63.5"
          fill="none"
          stroke="url(#ringInnerWallB)"
          strokeWidth="3.2"
        />
        <circle
          cx="0"
          cy="0"
          r="81.4"
          fill="none"
          stroke="#FFF6C9"
          strokeOpacity="0.82"
          strokeWidth="1.3"
        />
        <circle
          cx="0"
          cy="0"
          r="72"
          fill="none"
          stroke="#6A4A06"
          strokeOpacity="0.45"
          strokeWidth="1.1"
          strokeDasharray="2.5 4.5"
        />
        <circle
          cx="0"
          cy="0"
          r="62"
          fill="none"
          stroke="#D4AF37"
          strokeOpacity="0.65"
          strokeWidth="0.9"
        />

        {/* Velocity gold highlight streak */}
        <circle
          className="ring-motion-highlight"
          cx="0"
          cy="0"
          r="78"
          fill="none"
          stroke="url(#ringMotionHighlightB)"
          strokeWidth="4.5"
          strokeDasharray="110 340"
          strokeLinecap="round"
          opacity="0"
        />

        {[18, 30, 60, 72].map((deg) => {
          const rad = ((deg - 90) * Math.PI) / 180;
          const px = Math.cos(rad) * 72;
          const py = Math.sin(rad) * 72;
          return (
            <g key={deg} transform={`translate(${px}, ${py})`}>
              <circle
                cx="0"
                cy="0"
                r="3.8"
                fill="#7A5708"
                stroke="#F6DC80"
                strokeWidth="0.7"
              />
              <circle cx="0" cy="0" r="2.7" fill="url(#diamondFacetB)" />
            </g>
          );
        })}

        <g transform="rotate(45) translate(0, -76)">
          <polygon
            points="-11,8 11,8 8,-5 -8,-5"
            fill="url(#ringBandGoldB)"
            stroke="#FFF4BF"
            strokeWidth="0.9"
          />
          <polygon
            points="0,-16 11,-4 7,6 -7,6 -11,-4"
            fill="url(#diamondFacetB)"
            stroke="#E7DFCE"
            strokeWidth="0.8"
          />
          <polygon
            points="0,-16 5,-4 0,4 -5,-4"
            fill="#FFFFFF"
            fillOpacity="0.75"
          />
          <line
            x1="-11"
            y1="-4"
            x2="11"
            y2="-4"
            stroke="#C7BCA6"
            strokeWidth="0.6"
          />
        </g>
      </g>
    </svg>
  );
}

export function WeddingRingsSection({ onBackToEnvelope }: WeddingRingsSectionProps) {
  const { theme } = useWeddingTheme();
  const sectionRef = useRef<HTMLElement>(null);
  const frontClipWrapperRef = useRef<HTMLDivElement>(null);
  const glowRef = useRef<HTMLDivElement>(null);
  const groundShadowRef = useRef<HTMLDivElement>(null);
  const glintSweepRef = useRef<HTMLDivElement>(null);
  const revealCaptionRef = useRef<HTMLDivElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    ScrollTrigger.config({ ignoreMobileResize: true });

    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();

      mm.add(
        {
          isMobile: '(max-width: 639px)',
          isDesktop: '(min-width: 640px)',
          reduceMotion: '(prefers-reduced-motion: reduce)',
        },
        (context) => {
          const { isMobile, reduceMotion } = context.conditions ?? {};
          const vw = window.innerWidth / 100;
          const vh = window.innerHeight / 100;
          const sampleRing = sectionRef.current?.querySelector('.ring-a-mover') as HTMLElement | null;
          const ringBoxWidth = sampleRing?.offsetWidth || (isMobile ? 126 : 224);
          // Combined interlocked width = 2 * (interlockX + ringBoxWidth * 82/210) = 150px on 390px mobile
          const interlockX = ringBoxWidth * (72 / 210) * 0.5972;
          const scrollDistance = isMobile ? 2200 : 2600;

          if (reduceMotion) {
            gsap.set('.ring-a-mover', {
              x: -interlockX * 1.4,
              y: 0,
              scale: 0.92,
              rotateX: 0,
              rotateY: 0,
              rotateZ: 0,
              transformPerspective: 1000,
              filter: 'blur(0px)',
            });
            gsap.set('.ring-b-mover', {
              x: interlockX * 1.4,
              y: 0,
              scale: 0.92,
              rotateX: 0,
              rotateY: 0,
              rotateZ: 0,
              transformPerspective: 1000,
              filter: 'blur(0px)',
            });
            gsap.set(frontClipWrapperRef.current, {
              clipPath: 'inset(0% 0% 50% 0%)',
            });
            gsap.set(glowRef.current, { opacity: 0.4, scale: 0.95 });
            gsap.set(groundShadowRef.current, { opacity: 0.5, scale: 0.95 });
            gsap.set(glintSweepRef.current, { opacity: 0 });
            gsap.set(revealCaptionRef.current, { opacity: 0, y: 12 });
            gsap.set(progressBarRef.current, { scaleX: 0, transformOrigin: 'left center' });

            const tlReduced = gsap.timeline({
              scrollTrigger: {
                trigger: sectionRef.current,
                start: 'top top',
                end: '+=900',
                pin: true,
                scrub: 1,
                anticipatePin: 1,
                invalidateOnRefresh: true,
              },
            });

            tlReduced
              .to('.ring-a-mover', { x: -interlockX, scale: 1, duration: 0.75 }, 0)
              .to('.ring-b-mover', { x: interlockX, scale: 1, duration: 0.75 }, 0)
              .to(glowRef.current, { opacity: 0.9, scale: 1.04, duration: 0.4 }, 0.5)
              .to(revealCaptionRef.current, { opacity: 1, y: 0, duration: 0.35 }, 0.65)
              .to(progressBarRef.current, { scaleX: 1, duration: 1, ease: 'none' }, 0);

            return;
          }

          // 1. INITIAL POSITION (scroll progress 0%):
          // Ring A far top-left (-120vw, -80vh), Ring B far top-right (+120vw, -100vh)
          gsap.set('.ring-a-mover', {
            x: -120 * vw,
            y: -80 * vh,
            scale: 0.3,
            rotateX: 58,
            rotateY: -46,
            rotateZ: -115,
            transformPerspective: 1000,
            filter: 'blur(0px)',
          });

          gsap.set('.ring-b-mover', {
            x: 120 * vw,
            y: -100 * vh,
            scale: 0.3,
            rotateX: 64,
            rotateY: 48,
            rotateZ: 125,
            transformPerspective: 1000,
            filter: 'blur(0px)',
          });

          // Full Ring A initially in front of Ring B during entrance & front orbital pass
          gsap.set(frontClipWrapperRef.current, {
            clipPath: 'inset(0% 0% 0% 0%)',
          });
          gsap.set('.ring-motion-highlight', { opacity: 0 });
          gsap.set('.ring-sparkle', { opacity: 0, scale: 0.4, rotation: -20 });
          gsap.set(glowRef.current, { opacity: 0, scale: 0.65 });
          gsap.set(groundShadowRef.current, { opacity: 0, scale: 0.7 });
          gsap.set(glintSweepRef.current, { opacity: 0, x: '-140%' });
          gsap.set(revealCaptionRef.current, { opacity: 0, y: 20 });
          gsap.set(progressBarRef.current, { scaleX: 0, transformOrigin: 'left center' });

          const tl = gsap.timeline({
            scrollTrigger: {
              trigger: sectionRef.current,
              start: 'top top',
              end: `+=${scrollDistance}`,
              pin: true,
              scrub: 1,
              anticipatePin: 1,
              invalidateOnRefresh: true,
            },
          });

          const entranceEndA = {
            x: isMobile ? -19 * vw : -15 * vw,
            y: isMobile ? -5 * vh : -6 * vh,
          };
          const entranceEndB = {
            x: isMobile ? 19 * vw : 15 * vw,
            y: isMobile ? 5 * vh : 6 * vh,
          };

          // 2. FLYING ENTRANCE (progress 0–40%)
          // Curved Bezier trajectories from far top corners toward center, scaling 0.3 -> 1.1
          tl.to(
            '.ring-a-mover',
            {
              motionPath: {
                path: [
                  { x: -58 * vw, y: -18 * vh },
                  entranceEndA,
                ],
                curviness: 1.55,
              },
              duration: 40,
              ease: 'power1.inOut',
            },
            0
          )
            .to(
              '.ring-b-mover',
              {
                motionPath: {
                  path: [
                    { x: 60 * vw, y: -42 * vh },
                    entranceEndB,
                  ],
                  curviness: 1.55,
                },
                duration: 40,
                ease: 'power1.inOut',
              },
              0
            )
            .to(
              '.ring-a-mover',
              {
                scale: 1.1,
                rotateX: 24,
                rotateY: -18,
                rotateZ: -32,
                duration: 40,
                ease: 'power2.out',
              },
              0
            )
            .to(
              '.ring-b-mover',
              {
                scale: 1.1,
                rotateX: 26,
                rotateY: 18,
                rotateZ: 36,
                duration: 40,
                ease: 'power2.out',
              },
              0
            )
            // Motion blur & gold speed highlights peaking mid-flight
            .to(
              ['.ring-a-mover', '.ring-b-mover'],
              {
                keyframes: [
                  { filter: 'blur(2.6px)', duration: 18, ease: 'power1.in' },
                  { filter: 'blur(1.4px)', duration: 12, ease: 'power1.out' },
                  { filter: 'blur(0.4px)', duration: 10, ease: 'power1.out' },
                ],
              },
              0
            )
            .to(
              '.ring-motion-highlight',
              {
                keyframes: [
                  { opacity: 0.9, duration: 18, ease: 'power1.in' },
                  { opacity: 0.45, duration: 22, ease: 'power1.out' },
                ],
              },
              4
            )

            // 3. ORBIT AND ALIGNMENT (progress 40–75%)
            // Ring A curves slightly in front (upper arc) while Ring B passes behind (lower arc)
            .to(
              '.ring-a-mover',
              {
                motionPath: {
                  path: [
                    { x: isMobile ? -2 * vw : -1.5 * vw, y: isMobile ? -56 : -72 },
                    { x: -interlockX, y: 0 },
                  ],
                  curviness: 1.65,
                },
                duration: 35,
                ease: 'power2.out',
              },
              40
            )
            .to(
              '.ring-b-mover',
              {
                motionPath: {
                  path: [
                    { x: isMobile ? 2 * vw : 1.5 * vw, y: isMobile ? 56 : 72 },
                    { x: interlockX, y: 0 },
                  ],
                  curviness: 1.65,
                },
                duration: 35,
                ease: 'power2.out',
              },
              40
            )
            .to(
              '.ring-a-mover',
              {
                scale: 1.02,
                rotateX: 14,
                rotateY: -10,
                rotateZ: -8,
                duration: 35,
                ease: 'power2.out',
              },
              40
            )
            .to(
              '.ring-b-mover',
              {
                scale: 1.02,
                rotateX: 14,
                rotateY: 10,
                rotateZ: 8,
                duration: 35,
                ease: 'power2.out',
              },
              40
            )
            .to(
              ['.ring-a-mover', '.ring-b-mover'],
              {
                filter: 'blur(0px)',
                duration: 16,
                ease: 'power2.out',
              },
              40
            )
            .to(
              '.ring-motion-highlight',
              {
                opacity: 0,
                duration: 18,
                ease: 'power2.out',
              },
              42
            )
            // Transition front Ring A mask to upper-half only so Ring A passes OVER at top and UNDER at bottom
            .to(
              frontClipWrapperRef.current,
              {
                clipPath: 'inset(0% 0% 50% 0%)',
                duration: 14,
                ease: 'power2.inOut',
              },
              60
            )

            // 4. FINAL INTERLOCK (progress 75–100%)
            // Gentle final rotation, realistic gold glint, soft shadow, and reveal caption
            .to(
              '.ring-a-mover',
              {
                x: -interlockX,
                y: 0,
                scale: 1,
                rotateX: 10,
                rotateY: -6,
                rotateZ: 0,
                duration: 25,
                ease: 'power2.out',
              },
              75
            )
            .to(
              '.ring-b-mover',
              {
                x: interlockX,
                y: 0,
                scale: 1,
                rotateX: 10,
                rotateY: 6,
                rotateZ: 0,
                duration: 25,
                ease: 'power2.out',
              },
              75
            )
            .to(
              groundShadowRef.current,
              {
                opacity: 0.78,
                scale: 1,
                duration: 20,
                ease: 'power2.out',
              },
              75
            )
            .to(
              glowRef.current,
              {
                opacity: 0.9,
                scale: 1.05,
                duration: 22,
                ease: 'power2.out',
              },
              76
            )
            .to(
              glintSweepRef.current,
              {
                keyframes: [
                  { opacity: 0.88, x: '20%', duration: 10, ease: 'power1.in' },
                  { opacity: 0, x: '150%', duration: 11, ease: 'power1.out' },
                ],
              },
              77
            )
            .to(
              '.ring-sparkle',
              {
                opacity: 0.9,
                scale: 1,
                rotation: 15,
                duration: 18,
                stagger: 2.5,
                ease: 'power2.out',
              },
              78
            )
            .to(
              revealCaptionRef.current,
              {
                opacity: 1,
                y: 0,
                duration: 20,
                ease: 'power2.out',
              },
              80
            )
            .to(
              progressBarRef.current,
              {
                scaleX: 1,
                duration: 100,
                ease: 'none',
              },
              0
            );
        }
      );
    }, sectionRef);

    const refreshId = requestAnimationFrame(() => {
      ScrollTrigger.refresh();
    });

    return () => {
      cancelAnimationFrame(refreshId);
      ctx.revert();
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      id="wedding-rings-section"
      aria-label="Interlocking Wedding Rings"
      className="ivory-parchment-section relative min-h-dvh w-full flex flex-col justify-between px-4 sm:px-8 pt-6 pb-8 overflow-hidden"
    >
      {/* Thin Antique Gold Framing Border & Corner Botanical Garlands */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-3 sm:inset-6 border rounded-2xl overflow-hidden"
        style={{ borderColor: `${theme.gold}59` }}
      >
        <BotanicalCornerGarland position="top-left" size="sm" uid="ringsTopL" />
        <BotanicalCornerGarland position="top-right" size="sm" uid="ringsTopR" />
        <BotanicalCornerGarland position="bottom-left" size="sm" uid="ringsBotL" />
        <BotanicalCornerGarland position="bottom-right" size="sm" uid="ringsBotR" />
      </div>

      {/* Top Section Header & Back Navigation (Inward margin clears corner botanical garlands) */}
      <div className="relative z-40 flex items-center justify-between w-full max-w-5xl mx-auto px-6 sm:px-10 pt-2 sm:pt-3">
        <span
          className="font-ornament text-[10.5px] sm:text-xs uppercase tracking-[0.2em] font-semibold"
          style={{ color: theme.goldDark }}
        >
          The Exchange of Vows
        </span>
        <button
          type="button"
          onClick={onBackToEnvelope}
          className="min-h-[44px] px-4 py-2 text-xs sm:text-sm font-medium emerald-pill-btn rounded-full flex items-center gap-1.5 transition-transform active:scale-[0.98] cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2"
          style={{ outlineColor: theme.gold }}
        >
          <ArrowUp className="w-3.5 h-3.5" style={{ color: theme.goldLight }} aria-hidden="true" />
          <span>Envelope</span>
        </button>
      </div>

      {/* Center Stage: Cinematic 3D Flying & Interlocking Rings Over Flowing Sage Silk Ribbon */}
      <div className="relative z-20 flex-1 flex flex-col items-center justify-center w-full max-w-5xl mx-auto py-4">
        <div className="text-center mb-5 sm:mb-7 max-w-md px-3">
          <h2
            className="font-script text-4xl sm:text-6xl tracking-normal text-balance"
            style={{ color: theme.headingInk }}
          >
            Bound in Gold
          </h2>
          <p className="text-xs sm:text-sm mt-1" style={{ color: theme.bodyInk }}>
            Scroll slowly to guide the rings together — scroll back to reverse
          </p>
        </div>

        {/* Flowing Sage-Green Silk Ribbon Horizon Behind Rings */}
        <SageSilkRibbonWave />

        {/* 3D Flight & Interlock Stage */}
        <div className="relative w-full h-[184px] sm:h-[270px] flex items-center justify-center my-2">
          {/* Warm Golden Glow Behind Interlocked Rings */}
          <div
            ref={glowRef}
            aria-hidden="true"
            className="pointer-events-none absolute w-44 h-44 sm:w-72 sm:h-72 rounded-full blur-3xl opacity-0"
            style={{
              background:
                'radial-gradient(circle, rgba(234, 192, 100, 0.48) 0%, rgba(213, 175, 82, 0.2) 52%, transparent 76%)',
            }}
          />

          {/* Soft Warm Shadow Beneath Settled Rings */}
          <div
            ref={groundShadowRef}
            aria-hidden="true"
            className="pointer-events-none absolute bottom-2 sm:bottom-4 w-40 sm:w-64 h-5 sm:h-6 rounded-full bg-[#4B3A20]/25 blur-lg opacity-0"
          />

          {/* Subtle Antique Gold Sparkles Around Interlocked Rings */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute z-[36] w-[190px] sm:w-[300px] h-[150px] sm:h-[240px]"
          >
            <svg
              viewBox="0 0 24 24"
              className="ring-sparkle absolute top-2 left-3 w-3.5 h-3.5 sm:w-4 sm:h-4"
              style={{ color: theme.goldLight }}
            >
              <path fill="currentColor" d="M12 1 L14.2 9.8 L23 12 L14.2 14.2 L12 23 L9.8 14.2 L1 12 L9.8 9.8 Z" />
            </svg>
            <svg
              viewBox="0 0 24 24"
              className="ring-sparkle absolute top-1 right-4 w-4 h-4 sm:w-5 sm:h-5"
              style={{ color: theme.goldDark }}
            >
              <path fill="currentColor" d="M12 1 L14.2 9.8 L23 12 L14.2 14.2 L12 23 L9.8 14.2 L1 12 L9.8 9.8 Z" />
            </svg>
            <svg
              viewBox="0 0 24 24"
              className="ring-sparkle absolute bottom-3 left-5 w-3 h-3 sm:w-3.5 sm:h-3.5"
              style={{ color: theme.gold }}
            >
              <path fill="currentColor" d="M12 1 L14.2 9.8 L23 12 L14.2 14.2 L12 23 L9.8 14.2 L1 12 L9.8 9.8 Z" />
            </svg>
            <svg
              viewBox="0 0 24 24"
              className="ring-sparkle absolute bottom-4 right-3 w-3.5 h-3.5 sm:w-4 sm:h-4"
              style={{ color: theme.goldLight }}
            >
              <path fill="currentColor" d="M12 1 L14.2 9.8 L23 12 L14.2 14.2 L12 23 L9.8 14.2 L1 12 L9.8 9.8 Z" />
            </svg>
          </div>

          {/* Layer 1 (z-10): Ring A Back Body (passes UNDER Ring B at bottom crossing) */}
          <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
            <div className="ring-a-mover w-[clamp(112px,32.3077vw,148px)] h-[clamp(112px,32.3077vw,148px)] sm:w-[clamp(180px,22vw,224px)] sm:h-[clamp(180px,22vw,224px)] will-change-transform">
              <RingAArtwork prefix="back" theme={theme} />
            </div>
          </div>

          {/* Layer 2 (z-20): Ring B Body */}
          <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center">
            <div className="ring-b-mover w-[clamp(112px,32.3077vw,148px)] h-[clamp(112px,32.3077vw,148px)] sm:w-[clamp(180px,22vw,224px)] sm:h-[clamp(180px,22vw,224px)] will-change-transform">
              <RingBArtwork />
            </div>
          </div>

          {/* Layer 3 (z-30): Ring A Front Over-Bridge */}
          <div
            ref={frontClipWrapperRef}
            className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center"
          >
            <div className="ring-a-mover w-[clamp(112px,32.3077vw,148px)] h-[clamp(112px,32.3077vw,148px)] sm:w-[clamp(180px,22vw,224px)] sm:h-[clamp(180px,22vw,224px)] will-change-transform">
              <RingAArtwork prefix="front" theme={theme} />
            </div>
          </div>

          {/* Realistic Gold Glint Sweep on Final Interlock */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute z-[35] w-44 h-36 sm:w-80 sm:h-56 overflow-hidden rounded-full"
          >
            <div
              ref={glintSweepRef}
              className="w-20 h-[160%] -top-[30%] relative rotate-[24deg] opacity-0"
              style={{
                background:
                  'linear-gradient(90deg, transparent 0%, rgba(255, 250, 232, 0.72) 50%, transparent 100%)',
                filter: 'blur(6px)',
              }}
            />
          </div>
        </div>

        {/* Interlocked Reveal Caption */}
        <div
          ref={revealCaptionRef}
          className="text-center max-w-sm px-4 mt-2 sm:mt-4 opacity-0"
        >
          <p
            className="font-serif italic text-xl sm:text-2xl font-semibold"
            style={{ color: theme.headingInk }}
          >
            Two Lives, One Eternal Bond
          </p>
          <p className="text-xs sm:text-sm mt-1 tracking-wide" style={{ color: theme.mutedInk }}>
            {WEDDING_CONFIG.coupleNames} · {WEDDING_CONFIG.shortDateLabel}
          </p>
        </div>
      </div>

      {/* Subtle Scroll Scrub Progress Track at Bottom */}
      <div className="relative z-40 w-full max-w-xs mx-auto flex flex-col items-center gap-2">
        <div
          aria-hidden="true"
          className="w-full h-1 rounded-full overflow-hidden"
          style={{ backgroundColor: `${theme.gold}40` }}
        >
          <div
            ref={progressBarRef}
            className="w-full h-full"
            style={{
              backgroundImage: `linear-gradient(90deg, ${theme.goldDark}, ${theme.gold}, ${theme.primary})`,
            }}
          />
        </div>
        <span
          className="font-ornament text-[10px] tracking-[0.2em] uppercase"
          style={{ color: theme.goldDark }}
        >
          Scroll Progress
        </span>
      </div>
    </section>
  );
}
