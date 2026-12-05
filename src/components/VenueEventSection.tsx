import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowUp, Calendar, ChevronDown, MapPin } from 'lucide-react';
import { formatWeddingTimeDisplay } from '../lib/timeFormat';
import { useWeddingTheme } from '../context/ThemeContext';
import type { WeddingTheme } from '../config/themes';
import type { VenueEventConfig } from '../config/weddingConfig';
import {
  BotanicalCornerGarland,
  GoldFiligreeScrollDivider,
} from './BotanicalOrnaments';
import { AzhikodeBeachArtwork, KeralaChurchArtwork } from './venue/VenueArtworks';

gsap.registerPlugin(ScrollTrigger);

interface VenueEventSectionProps {
  event: VenueEventConfig;
  nextSectionId?: string;
  nextSectionLabel?: string;
  onBackToTop?: () => void;
}

function GoldCrossOrnament({ theme }: { theme: WeddingTheme }) {
  return (
    <svg viewBox="0 0 28 32" aria-hidden="true" className="w-6 h-7 shrink-0">
      <defs>
        <linearGradient id="crossGoldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={theme.goldHighlight} />
          <stop offset="50%" stopColor={theme.gold} />
          <stop offset="100%" stopColor={theme.goldDark} />
        </linearGradient>
      </defs>
      <path
        d="M12,2 H16 V10 H24 V14 H16 V30 H12 V14 H4 V10 H12 Z"
        fill="url(#crossGoldGrad)"
        stroke={theme.goldDark}
        strokeWidth="0.7"
      />
      <circle cx="14" cy="12" r="1.4" fill={theme.ivorySoft} />
    </svg>
  );
}

function PalmIconOrnament({ theme }: { theme: WeddingTheme }) {
  return (
    <svg
      viewBox="0 0 32 32"
      aria-hidden="true"
      className="w-6 h-7 shrink-0"
      style={{ color: theme.botanicalDark }}
    >
      <path d="M15,28 Q16,19 14,12" fill="none" stroke={theme.mutedInk} strokeWidth="2.1" strokeLinecap="round" />
      <path d="M14,12 C8,8 4,10 2,14 C7,12 10,12 14,12 Z" fill="currentColor" />
      <path d="M14,12 C9,6 6,5 3,7 C7,8 10,10 14,12 Z" fill={theme.botanicalMid} />
      <path d="M14,12 C18,6 23,6 27,10 C22,10 18,11 14,12 Z" fill="currentColor" />
      <path d="M14,12 C21,11 25,13 28,17 C23,14 18,13 14,12 Z" fill={theme.botanicalMid} />
    </svg>
  );
}

export function VenueEventSection({
  event,
  nextSectionId,
  nextSectionLabel,
  onBackToTop,
}: VenueEventSectionProps) {
  const { theme } = useWeddingTheme();
  const sectionRef = useRef<HTMLElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const isChurch = event.variant === 'church';

  useEffect(() => {
    const ctx = gsap.context(() => {
      const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (prefersReducedMotion || !contentRef.current) {
        if (contentRef.current) gsap.set(contentRef.current, { opacity: 1, y: 0 });
        return;
      }

      gsap.set(contentRef.current, { opacity: 0, y: 22 });

      gsap.to(contentRef.current, {
        opacity: 1,
        y: 0,
        duration: 0.72,
        ease: 'power2.out',
        scrollTrigger: {
          trigger: sectionRef.current,
          start: 'top 80%',
          once: true,
        },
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

  const handleScrollNext = () => {
    if (!nextSectionId) return;
    document.getElementById(nextSectionId)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <section
      ref={sectionRef}
      id={event.id}
      aria-label={event.title}
      className="ivory-parchment-section relative w-full flex flex-col items-center justify-center px-4 sm:px-8 pt-6 pb-14 sm:pt-8 sm:pb-16 overflow-hidden"
    >
      {/* Delicate White Jasmine & Green Leaf Botanical Corners */}
      <BotanicalCornerGarland
        position={isChurch ? 'top-left' : 'bottom-left'}
        size="sm"
        uid={`${event.variant}CornerL`}
      />
      <BotanicalCornerGarland
        position={isChurch ? 'top-right' : 'bottom-right'}
        size="sm"
        uid={`${event.variant}CornerR`}
      />

      {/* Horizontal Antique-Gold Floral Scroll Divider */}
      <GoldFiligreeScrollDivider className="relative z-10 mb-8 sm:mb-12" />

      {/* Main Split Editorial Layout matching Reference Image */}
      <div
        ref={contentRef}
        className="relative z-10 w-full max-w-4xl mx-auto grid grid-cols-1 md:grid-cols-2 items-center gap-6 sm:gap-10"
      >
        {/* Artwork Column (Left for Church, Right for Beach on desktop) */}
        <div className={isChurch ? 'md:order-1' : 'md:order-2'}>
          {isChurch ? <KeralaChurchArtwork /> : <AzhikodeBeachArtwork />}
        </div>

        {/* Details Column (Right for Church, Left for Beach on desktop) */}
        <div
          className={`flex flex-col items-center md:items-start text-center md:text-left px-2 ${
            isChurch ? 'md:order-2' : 'md:order-1 md:pl-6'
          }`}
        >
          {/* Ornamental Icon + Calligraphy Section Title */}
          <div className="flex items-center justify-center md:justify-start gap-2.5">
            {isChurch ? <GoldCrossOrnament theme={theme} /> : <PalmIconOrnament theme={theme} />}
            <h2
              className="font-script text-4xl sm:text-5xl leading-none text-balance"
              style={{ color: theme.headingInk }}
            >
              {event.title}
            </h2>
          </div>

          {/* Date & Time Metadata Line */}
          <p
            className="mt-4 text-sm sm:text-base font-medium flex flex-wrap items-center justify-center md:justify-start gap-2"
            style={{ color: theme.bodyInk }}
          >
            <Calendar className="w-4 h-4 shrink-0" style={{ color: theme.botanicalDark }} aria-hidden="true" />
            <span>{event.dateDisplay}</span>
            <span aria-hidden="true" style={{ color: theme.gold }}>|</span>
            <span className="font-semibold" style={{ color: theme.headingInk }}>
              {formatWeddingTimeDisplay(event.timeDisplay, event.timeDisplay)}
            </span>
          </p>

          {/* Venue Name & Location */}
          <p
            className="mt-2.5 text-sm sm:text-base font-medium flex items-center justify-center md:justify-start gap-2"
            style={{ color: theme.bodyInk }}
          >
            <MapPin className="w-4 h-4 shrink-0" style={{ color: theme.botanicalDark }} aria-hidden="true" />
            <span>{event.venueName}</span>
          </p>

          <p className="mt-3 text-xs sm:text-sm leading-relaxed max-w-sm" style={{ color: theme.mutedInk }}>
            {event.description}
          </p>

          {/* Deep Themed Pill Button with Thin Gold Border */}
          <a
            href={event.mapsDirectionsUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Get Google Maps directions to ${event.venueName}`}
            className="mt-5 sm:mt-6 min-h-[46px] px-7 py-2.5 rounded-full emerald-pill-btn text-sm font-medium tracking-wide inline-flex items-center justify-center gap-2 transition-transform active:scale-[0.98] whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-4"
            style={{ outlineColor: theme.gold }}
          >
            <MapPin className="w-4 h-4 shrink-0" style={{ color: theme.goldLight }} aria-hidden="true" />
            <span>Get Directions</span>
          </a>
        </div>
      </div>

      {/* Section Transition Control */}
      <div className="relative z-10 mt-8 sm:mt-10">
        {nextSectionId && nextSectionLabel ? (
          <button
            type="button"
            onClick={handleScrollNext}
            className="min-h-[44px] px-4 py-2 font-ornament text-[11px] sm:text-xs font-semibold tracking-[0.16em] uppercase flex items-center gap-1.5 transition-opacity hover:opacity-80 cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 rounded-full"
            style={{ color: theme.headingInk, outlineColor: theme.gold }}
          >
            <span>{nextSectionLabel}</span>
            <ChevronDown className="w-4 h-4" style={{ color: theme.gold }} aria-hidden="true" />
          </button>
        ) : onBackToTop ? (
          <button
            type="button"
            onClick={onBackToTop}
            className="min-h-[44px] px-4 py-2 font-ornament text-[11px] sm:text-xs font-semibold tracking-[0.16em] uppercase flex items-center gap-1.5 transition-opacity hover:opacity-80 cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 rounded-full"
            style={{ color: theme.headingInk, outlineColor: theme.gold }}
          >
            <ArrowUp className="w-4 h-4" style={{ color: theme.gold }} aria-hidden="true" />
            <span>Back to Top</span>
          </button>
        ) : null}
      </div>
    </section>
  );
}
