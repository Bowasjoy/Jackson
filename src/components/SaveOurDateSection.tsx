import { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { WEDDING_CONFIG } from '../config/weddingConfig';
import { useWeddingTheme } from '../context/ThemeContext';
import { ScratchCard } from './ScratchCard';
import {
  BotanicalHeadingSpray,
  GoldFiligreeScrollDivider,
} from './BotanicalOrnaments';

gsap.registerPlugin(ScrollTrigger);

type CardKey = 'day' | 'month' | 'year';

export function SaveOurDateSection() {
  const { theme } = useWeddingTheme();
  const sectionRef = useRef<HTMLElement>(null);
  const introRef = useRef<HTMLDivElement>(null);
  const cardsGridRef = useRef<HTMLDivElement>(null);
  const completionRef = useRef<HTMLDivElement>(null);
  const shimmerRef = useRef<HTMLSpanElement>(null);

  const [revealed, setRevealed] = useState<Record<CardKey, boolean>>({
    day: false,
    month: false,
    year: false,
  });

  const allRevealed = revealed.day && revealed.month && revealed.year;

  const handleRevealCard = useCallback((key: CardKey) => {
    setRevealed((prev) => (prev[key] ? prev : { ...prev, [key]: true }));
  }, []);

  useEffect(() => {
    const ctx = gsap.context(() => {
      const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (prefersReducedMotion) {
        gsap.set([introRef.current, cardsGridRef.current], { opacity: 1, y: 0 });
        return;
      }

      gsap.set([introRef.current, cardsGridRef.current], { opacity: 0, y: 24 });

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: sectionRef.current,
          start: 'top 78%',
          once: true,
        },
      });

      tl.to(introRef.current, {
        opacity: 1,
        y: 0,
        duration: 0.7,
        ease: 'power2.out',
      }).to(
        cardsGridRef.current,
        {
          opacity: 1,
          y: 0,
          duration: 0.65,
          ease: 'power2.out',
        },
        0.18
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

  useEffect(() => {
    if (!allRevealed || !completionRef.current) return;

    const ctx = gsap.context(() => {
      const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (prefersReducedMotion) {
        gsap.set(completionRef.current, { opacity: 1, y: 0 });
        return;
      }

      gsap.fromTo(
        completionRef.current,
        { opacity: 0, y: 16 },
        { opacity: 1, y: 0, duration: 0.65, ease: 'power2.out' }
      );

      if (shimmerRef.current) {
        gsap.fromTo(
          shimmerRef.current,
          { x: '-120%', opacity: 0 },
          { x: '160%', opacity: 0.75, duration: 1.4, delay: 0.25, ease: 'power2.inOut' }
        );
      }
    }, sectionRef);

    return () => {
      ctx.revert();
    };
  }, [allRevealed]);

  return (
    <section
      ref={sectionRef}
      id="save-our-date-section"
      aria-label="Save Our Date Scratch Cards"
      className="ivory-parchment-section relative w-full flex flex-col items-center justify-center px-3 sm:px-8 py-12 sm:py-16 overflow-x-clip"
    >
      <div className="relative z-10 w-full max-w-2xl mx-auto flex flex-col items-center">
        {/* Top Ornamental Gold Scroll Divider */}
        <GoldFiligreeScrollDivider className="mb-7 sm:mb-9" />

        {/* Section Intro Heading with Olive & Gold Botanical Sprays */}
        <div ref={introRef} className="text-center mb-6 sm:mb-8 px-1 max-w-lg flex flex-col items-center">
          <div className="flex items-center justify-center gap-2 sm:gap-4">
            <BotanicalHeadingSpray side="left" />
            <h2
              className="font-script text-[2.05rem] sm:text-6xl leading-none whitespace-nowrap"
              style={{ color: theme.headingInk }}
            >
              Save Our Date
            </h2>
            <BotanicalHeadingSpray side="right" />
          </div>
          <p className="text-xs sm:text-sm mt-2 leading-relaxed" style={{ color: theme.bodyInk }}>
            Scratch to reveal our wedding date
          </p>
        </div>

        {/* Three Horizontal Emerald & Metallic Gold Scratch Cards */}
        <div
          ref={cardsGridRef}
          className="grid grid-cols-3 gap-2 sm:gap-5 w-full max-w-[400px] sm:max-w-[540px]"
        >
          <ScratchCard
            label="DAY"
            value={WEDDING_CONFIG.day}
            isRevealed={revealed.day}
            onReveal={() => handleRevealCard('day')}
          />
          <ScratchCard
            label="MONTH"
            value={WEDDING_CONFIG.month}
            isRevealed={revealed.month}
            onReveal={() => handleRevealCard('month')}
          />
          <ScratchCard
            label="YEAR"
            value={WEDDING_CONFIG.year}
            isRevealed={revealed.year}
            onReveal={() => handleRevealCard('year')}
          />
        </div>

        {/* Completion Message (Only shown after all 3 cards are revealed) */}
        <div className="mt-5 sm:mt-7 min-h-[76px] flex items-center justify-center w-full">
          {allRevealed && (
            <div
              ref={completionRef}
              aria-live="polite"
              className="relative overflow-hidden text-center px-5 py-3.5 rounded-xl border max-w-sm w-full"
              style={{
                borderColor: theme.gold,
                backgroundColor: theme.ivorySoft,
                boxShadow: `0 8px 22px rgba(${theme.shadowRgb}, 0.12)`,
              }}
            >
              <span
                ref={shimmerRef}
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-0 w-24 rotate-12 opacity-0"
                style={{
                  background:
                    'linear-gradient(90deg, transparent 0%, rgba(234, 192, 100, 0.28) 50%, transparent 100%)',
                }}
              />

              <p className="font-script text-2xl sm:text-3xl" style={{ color: theme.headingInk }}>
                Our Forever Begins Here
              </p>
              <p className="text-xs sm:text-sm mt-0.5 tracking-wide" style={{ color: theme.mutedInk }}>
                {WEDDING_CONFIG.shortDateLabel} · {WEDDING_CONFIG.coupleNames}
              </p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
