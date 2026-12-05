import { useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ChevronDown } from 'lucide-react';
import { WEDDING_CONFIG, getWeddingTargetTimestamp } from '../config/weddingConfig';
import { useWeddingTheme } from '../context/ThemeContext';
import type { WeddingTheme } from '../config/themes';
import { formatWeddingTimeDisplay } from '../lib/timeFormat';
import {
  BotanicalCornerGarland,
  BotanicalHeadingSpray,
  GoldFiligreeScrollDivider,
} from './BotanicalOrnaments';

gsap.registerPlugin(ScrollTrigger);

interface TimeRemaining {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  hasPassed: boolean;
}

function computeRemaining(targetTimestamp: number): TimeRemaining {
  const diffMs = targetTimestamp - Date.now();
  if (diffMs <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, hasPassed: true };
  }

  const days = Math.floor(diffMs / 86_400_000);
  const hours = Math.floor((diffMs % 86_400_000) / 3_600_000);
  const minutes = Math.floor((diffMs % 3_600_000) / 60_000);
  const seconds = Math.floor((diffMs % 60_000) / 1_000);

  return { days, hours, minutes, seconds, hasPassed: false };
}

function padTwo(n: number): string {
  return String(n).padStart(2, '0');
}

interface CountdownPlaqueProps {
  label: string;
  displayValue: string;
  reducedMotion: boolean;
  theme: WeddingTheme;
}

function CountdownPlaque({
  label,
  displayValue,
  reducedMotion,
  theme,
}: CountdownPlaqueProps) {
  const valueRef = useRef<HTMLSpanElement>(null);
  const prevValueRef = useRef(displayValue);

  useEffect(() => {
    if (prevValueRef.current === displayValue) return;
    prevValueRef.current = displayValue;
    if (reducedMotion || !valueRef.current) return;

    gsap.fromTo(
      valueRef.current,
      { y: 7, opacity: 0.35 },
      { y: 0, opacity: 1, duration: 0.32, ease: 'power2.out', clearProps: 'transform' }
    );
  }, [displayValue, reducedMotion]);

  return (
    <div className="countdown-compartment relative flex items-center justify-center">
      {/* Beveled Octagonal Plaque Outer Gold Shadow Container */}
      <div
        className="relative w-full py-3.5 sm:py-5 px-1 sm:px-3 flex flex-col items-center justify-center text-center overflow-hidden"
        style={{
          clipPath:
            'polygon(10px 0%, calc(100% - 10px) 0%, 100% 10px, 100% calc(100% - 10px), calc(100% - 10px) 100%, 10px 100%, 0% calc(100% - 10px), 0% 10px)',
          background: `linear-gradient(145deg, ${theme.goldHighlight} 0%, ${theme.gold} 48%, ${theme.goldDark} 100%)`,
          boxShadow: `0 10px 22px rgba(${theme.shadowRgb}, 0.25)`,
        }}
      >
        {/* Deep Theme Polished Interior Surface */}
        <div
          aria-hidden="true"
          className="absolute inset-[2px] emerald-plaque-surface"
          style={{
            clipPath:
              'polygon(9px 0%, calc(100% - 9px) 0%, 100% 9px, 100% calc(100% - 9px), calc(100% - 9px) 100%, 9px 100%, 0% calc(100% - 9px), 0% 9px)',
          }}
        />

        {/* Fine Inner Champagne Gold Double-Line Bevel */}
        <svg
          viewBox="0 0 120 96"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="pointer-events-none absolute inset-[5px] w-[calc(100%-10px)] h-[calc(100%-10px)]"
        >
          <polygon
            points="7,1 113,1 119,7 119,89 113,95 7,95 1,89 1,7"
            fill="none"
            stroke={theme.goldLight}
            strokeOpacity="0.48"
            strokeWidth="1"
            vectorEffect="non-scaling-stroke"
          />
        </svg>

        {/* Subtle Periodic Gold Shimmer Sweep */}
        <span
          aria-hidden="true"
          className="countdown-shimmer pointer-events-none absolute inset-y-0 -left-16 w-12 rotate-12 opacity-0"
          style={{
            background:
              'linear-gradient(90deg, transparent 0%, rgba(255, 249, 224, 0.26) 50%, transparent 100%)',
          }}
        />

        {/* Crisp Tabular Gold Numeral */}
        <div className="relative z-10 overflow-hidden h-[1.25em] flex items-center justify-center text-[clamp(1.35rem,6vw,2.75rem)] leading-none">
          <span
            ref={valueRef}
            className="font-serif font-semibold tabular-nums tracking-tight"
            style={{
              color: theme.goldHighlight,
              textShadow: `0 2px 8px rgba(${theme.shadowRgb}, 0.55)`,
            }}
          >
            {displayValue}
          </span>
        </div>

        {/* Small Ivory Ornamental Label */}
        <span
          className="relative z-10 mt-1.5 font-ornament text-[8.5px] sm:text-[10.5px] font-medium tracking-[0.16em] uppercase opacity-90"
          style={{ color: theme.onPrimaryText }}
        >
          {label}
        </span>
      </div>
    </div>
  );
}

export function RoyalCountdownSection() {
  const { theme } = useWeddingTheme();
  const sectionRef = useRef<HTMLElement>(null);
  const topDividerRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLDivElement>(null);
  const underlineRef = useRef<HTMLDivElement>(null);
  const endingRef = useRef<HTMLDivElement>(null);

  const targetTimestamp = useMemo(() => getWeddingTargetTimestamp(WEDDING_CONFIG), []);
  const [remaining, setRemaining] = useState<TimeRemaining>(() =>
    computeRemaining(targetTimestamp)
  );
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Live 1-second timer targeting 14 Jan 2027, 3:00 PM Asia/Kolkata (unaffected by scroll)
  useEffect(() => {
    setRemaining(computeRemaining(targetTimestamp));
    const timer = window.setInterval(() => {
      setRemaining(computeRemaining(targetTimestamp));
    }, 1000);

    return () => {
      window.clearInterval(timer);
    };
  }, [targetTimestamp]);

  useEffect(() => {
    const ctx = gsap.context(() => {
      const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const compartments = gsap.utils.toArray<HTMLElement>('.countdown-compartment');

      if (prefersReduced) {
        gsap.set(
          [topDividerRef.current, headingRef.current, underlineRef.current, ...compartments, endingRef.current],
          { opacity: 1, y: 0, scaleX: 1, scale: 1 }
        );
        return;
      }

      gsap.set(topDividerRef.current, { opacity: 0, scale: 0.94 });
      gsap.set(headingRef.current, { opacity: 0, y: 18 });
      gsap.set(underlineRef.current, { scaleX: 0, transformOrigin: 'center center' });
      gsap.set(compartments, { opacity: 0, y: 18 });
      gsap.set(endingRef.current, { opacity: 0, y: 14 });

      const entranceTl = gsap.timeline({
        scrollTrigger: {
          trigger: sectionRef.current,
          start: 'top 78%',
          once: true,
        },
      });

      entranceTl
        .to(topDividerRef.current, { opacity: 1, scale: 1, duration: 0.55, ease: 'power2.out' })
        .to(headingRef.current, { opacity: 1, y: 0, duration: 0.65, ease: 'power2.out' }, 0.12)
        .to(underlineRef.current, { scaleX: 1, duration: 0.7, ease: 'power2.inOut' }, 0.28)
        .to(
          compartments,
          { opacity: 1, y: 0, duration: 0.55, stagger: 0.11, ease: 'power2.out' },
          0.42
        )
        .to(endingRef.current, { opacity: 1, y: 0, duration: 0.55, ease: 'power2.out' }, 0.85);

      gsap.to('.countdown-shimmer', {
        x: '320%',
        opacity: 0.7,
        duration: 1.15,
        stagger: 0.14,
        ease: 'power2.inOut',
        repeat: -1,
        repeatDelay: 5.5,
      });
    }, sectionRef);

    const refreshId = requestAnimationFrame(() => {
      ScrollTrigger.refresh();
    });

    return () => {
      cancelAnimationFrame(refreshId);
      ctx.revert();
    };
  }, []);

  const handleScrollToScratch = () => {
    const target = document.getElementById('save-our-date-section');
    if (!target) return;
    target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <section
      ref={sectionRef}
      id="royal-countdown-section"
      aria-label="Royal Wedding Countdown"
      data-timezone={WEDDING_CONFIG.timeZone}
      data-target-utc={new Date(targetTimestamp).toISOString()}
      className="ivory-parchment-section relative w-full flex flex-col items-center justify-center px-3 sm:px-8 py-14 sm:py-20 overflow-hidden"
    >
      {/* White Jasmine & Sage Botanical Side Corners */}
      <BotanicalCornerGarland position="top-left" size="sm" uid="countTopL" />
      <BotanicalCornerGarland position="top-right" size="sm" uid="countTopR" />

      <div className="relative z-10 w-full max-w-2xl mx-auto px-1 sm:px-4 flex flex-col items-center">
        {/* Top Ornamental Gold Filigree Divider */}
        <div ref={topDividerRef} className="w-full mb-6 sm:mb-7">
          <GoldFiligreeScrollDivider />
        </div>

        {/* Heading With Botanical Olive/Sage Leaf Sprays matching Reference */}
        <div ref={headingRef} className="flex flex-col items-center text-center px-1">
          <div className="flex items-center justify-center gap-2 sm:gap-4">
            <BotanicalHeadingSpray side="left" />
            <h2
              className="font-script text-[1.95rem] sm:text-6xl leading-none whitespace-nowrap"
              style={{ color: theme.headingInk }}
            >
              Until Our Forever
            </h2>
            <BotanicalHeadingSpray side="right" />
          </div>
          <p
            className="mt-2 font-ornament text-[10px] sm:text-xs uppercase tracking-[0.22em]"
            style={{ color: theme.mutedInk }}
          >
            {`${formatWeddingTimeDisplay(WEDDING_CONFIG.ceremonyTime, '3:00 PM')} IST · Gothuruth, Kerala`}
          </p>
        </div>

        <div
          ref={underlineRef}
          aria-hidden="true"
          className="w-36 sm:w-52 h-px mt-3 mb-7 sm:mb-9"
          style={{
            backgroundImage: `linear-gradient(90deg, transparent, ${theme.gold}, transparent)`,
          }}
        />

        {/* Four Theme & Gold Beveled Plaques */}
        {remaining.hasPassed ? (
          <div
            className="countdown-compartment w-full max-w-md rounded-2xl border emerald-plaque-surface px-6 py-8 text-center"
            style={{ borderColor: theme.gold }}
          >
            <p className="font-script text-3xl sm:text-4xl" style={{ color: theme.goldHighlight }}>
              Our Forever Has Begun
            </p>
          </div>
        ) : (
          <div
            role="timer"
            aria-label={`${remaining.days} days, ${remaining.hours} hours, ${remaining.minutes} minutes, ${remaining.seconds} seconds until the wedding`}
            className="grid grid-cols-4 gap-2 sm:gap-4 w-full max-w-[396px] sm:max-w-[560px]"
          >
            <CountdownPlaque
              label="DAYS"
              displayValue={String(remaining.days).padStart(2, '0')}
              reducedMotion={reducedMotion}
              theme={theme}
            />
            <CountdownPlaque
              label="HOURS"
              displayValue={padTwo(remaining.hours)}
              reducedMotion={reducedMotion}
              theme={theme}
            />
            <CountdownPlaque
              label="MINS"
              displayValue={padTwo(remaining.minutes)}
              reducedMotion={reducedMotion}
              theme={theme}
            />
            <CountdownPlaque
              label="SECS"
              displayValue={padTwo(remaining.seconds)}
              reducedMotion={reducedMotion}
              theme={theme}
            />
          </div>
        )}

        {/* Section Scroll Cue Leading to Save Our Date Scratch Cards */}
        <div
          ref={endingRef}
          className="mt-7 sm:mt-10 flex flex-col items-center text-center"
        >
          <button
            type="button"
            onClick={handleScrollToScratch}
            className="min-h-[44px] px-4 py-2 font-ornament text-[11px] sm:text-xs font-semibold tracking-[0.16em] uppercase flex items-center gap-1.5 transition-opacity hover:opacity-80 cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 rounded-full"
            style={{ color: theme.headingInk, outlineColor: theme.gold }}
          >
            <span>Reveal Our Date</span>
            <ChevronDown className="w-4 h-4" style={{ color: theme.gold }} aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  );
}
