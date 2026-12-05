import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowUp, BookX, ChevronLeft, ChevronRight } from 'lucide-react';
import { MEMORIES, type MemoryItem } from '../../data/memories';
import { useWeddingTheme } from '../../context/ThemeContext';
import { buildMemorySpreads } from '../../lib/memoryMerger';
import {
  BotanicalCornerGarland,
  BotanicalHeadingSpray,
  GoldFiligreeScrollDivider,
} from '../BotanicalOrnaments';
import { AlbumCover } from './AlbumCover';
import { AlbumPage } from './AlbumPage';
import { MemoryWall } from './MemoryWall';
import { PhotoLightbox } from './PhotoLightbox';

gsap.registerPlugin(ScrollTrigger);

interface MemoryAlbumProps {
  memories?: MemoryItem[];
  onBackToTop?: () => void;
}

const SPARKLE_BURST_NODES = [
  { id: 1, dx: -115, dy: -82, size: 7, delay: 0.02 },
  { id: 2, dx: 122, dy: -74, size: 8, delay: 0.06 },
  { id: 3, dx: -138, dy: 12, size: 6, delay: 0.09 },
  { id: 4, dx: 140, dy: 18, size: 7, delay: 0.04 },
  { id: 5, dx: -85, dy: 96, size: 8, delay: 0.1 },
  { id: 6, dx: 92, dy: 102, size: 6, delay: 0.05 },
  { id: 7, dx: 0, dy: -124, size: 9, delay: 0.03 },
  { id: 8, dx: -44, dy: -104, size: 5, delay: 0.12 },
  { id: 9, dx: 48, dy: -102, size: 5, delay: 0.08 },
  { id: 10, dx: 0, dy: 118, size: 7, delay: 0.11 },
];

const AMBIENT_PETALS = [
  { id: 1, left: '12%', delay: 0, duration: 7.5, drift: 24, size: 11 },
  { id: 2, left: '28%', delay: 1.8, duration: 8.6, drift: -20, size: 9 },
  { id: 3, left: '54%', delay: 0.9, duration: 7.8, drift: 18, size: 10 },
  { id: 4, left: '72%', delay: 2.6, duration: 9.2, drift: -24, size: 11 },
  { id: 5, left: '86%', delay: 1.2, duration: 8.1, drift: 16, size: 9 },
];

export function MemoryAlbum({ memories = MEMORIES, onBackToTop }: MemoryAlbumProps) {
  const { theme } = useWeddingTheme();
  const sectionRef = useRef<HTMLElement>(null);
  const headerRef = useRef<HTMLDivElement>(null);
  const closedAlbumRef = useRef<HTMLDivElement>(null);
  const openingLidRef = useRef<HTMLDivElement>(null);
  const openingGlowRef = useRef<HTMLDivElement>(null);
  const bookStageRef = useRef<HTMLDivElement>(null);
  const flipLeafRef = useRef<HTMLDivElement>(null);
  const touchStartX = useRef<number | null>(null);

  const [isBookOpen, setIsBookOpen] = useState(false);
  const [isOpeningTransition, setIsOpeningTransition] = useState(false);
  const [currentSpread, setCurrentSpread] = useState(0);
  const [isTurningPage, setIsTurningPage] = useState(false);
  const [turnState, setTurnState] = useState<{
    direction: 'next' | 'prev';
    fromSpread: number;
    toSpread: number;
    front: MemoryItem | null;
    back: MemoryItem | null;
  } | null>(null);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const spreads = useMemo(() => buildMemorySpreads(memories), [memories]);
  const totalSpreads = spreads.length;

  useEffect(() => {
    if (totalSpreads > 0 && currentSpread >= totalSpreads) {
      setCurrentSpread(Math.max(0, totalSpreads - 1));
    }
  }, [currentSpread, totalSpreads]);

  const activeSpread = spreads[currentSpread] ?? spreads[0] ?? null;
  const displayLeftMemory = activeSpread
    ? isTurningPage && turnState
      ? turnState.direction === 'next'
        ? (spreads[turnState.fromSpread]?.left ?? activeSpread.left)
        : (spreads[turnState.toSpread]?.left ?? activeSpread.left)
      : activeSpread.left
    : null;
  const displayRightMemory = activeSpread
    ? isTurningPage && turnState
      ? turnState.direction === 'next'
        ? (spreads[turnState.toSpread]?.right ?? null)
        : (spreads[turnState.fromSpread]?.right ?? null)
      : activeSpread.right
    : null;

  // Phase 1: Magical Album Arrival & Header Entrance via GSAP ScrollTrigger
  useEffect(() => {
    const ctx = gsap.context(() => {
      const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (prefersReducedMotion) {
        if (headerRef.current) gsap.set(headerRef.current, { opacity: 1, y: 0 });
        if (closedAlbumRef.current) {
          gsap.set(closedAlbumRef.current, { opacity: 1, y: 0, scale: 1, rotate: 0 });
        }
        return;
      }

      if (headerRef.current) {
        gsap.set(headerRef.current, { opacity: 0, y: 22 });
        gsap.to(headerRef.current, {
          opacity: 1,
          y: 0,
          duration: 0.75,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top 80%',
            once: true,
          },
        });
      }

      if (closedAlbumRef.current) {
        gsap.set(closedAlbumRef.current, {
          opacity: 0,
          y: 44,
          scale: 0.9,
          rotate: -3.5,
        });
        gsap.to(closedAlbumRef.current, {
          opacity: 1,
          y: 0,
          scale: 1,
          rotate: 0,
          duration: 0.95,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: closedAlbumRef.current,
            start: 'top 84%',
            once: true,
          },
        });
      }
    }, sectionRef);

    const refreshId = requestAnimationFrame(() => {
      ScrollTrigger.refresh();
    });

    return () => {
      cancelAnimationFrame(refreshId);
      ctx.revert();
    };
  }, []);

  // Preload current + next spread images for crisp page turns
  useEffect(() => {
    if (totalSpreads === 0) return;
    const nextSpreadIdx = (currentSpread + 1) % totalSpreads;
    const toPreload = [
      spreads[currentSpread]?.left?.image,
      spreads[currentSpread]?.right?.image,
      spreads[nextSpreadIdx]?.left?.image,
      spreads[nextSpreadIdx]?.right?.image,
    ].filter((src): src is string => Boolean(src));

    toPreload.forEach((src) => {
      const img = new Image();
      img.referrerPolicy = 'no-referrer';
      img.src = src;
    });
  }, [currentSpread, spreads, totalSpreads]);

  // Phase 2: Interactive 3D Hardcover Book Opening
  const handleOpenAlbum = useCallback(() => {
    if (isBookOpen || isOpeningTransition) return;
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      setIsBookOpen(true);
      setCurrentSpread(0);
      return;
    }

    setIsOpeningTransition(true);
    setCurrentSpread(0);

    requestAnimationFrame(() => {
      const sparkles = sectionRef.current?.querySelectorAll('[data-open-sparkle]');
      const tl = gsap.timeline({
        onComplete: () => {
          setIsBookOpen(true);
          setIsOpeningTransition(false);
          ScrollTrigger.refresh();
        },
      });

      if (openingGlowRef.current) {
        tl.fromTo(
          openingGlowRef.current,
          { opacity: 0.25, scale: 0.78 },
          { opacity: 1, scale: 1.18, duration: 0.65, ease: 'power2.out' },
          0
        ).to(openingGlowRef.current, { opacity: 0.35, duration: 0.45 }, 0.65);
      }

      if (sparkles && sparkles.length > 0) {
        sparkles.forEach((el, idx) => {
          const node = SPARKLE_BURST_NODES[idx];
          if (!node) return;
          tl.fromTo(
            el,
            { opacity: 0, x: 0, y: 0, scale: 0.3 },
            {
              opacity: 1,
              x: node.dx,
              y: node.dy,
              scale: 1.15,
              duration: 0.55,
              delay: node.delay,
              ease: 'power2.out',
            },
            0.06
          ).to(el, { opacity: 0, duration: 0.35 }, 0.65);
        });
      }

      if (openingLidRef.current) {
        tl.fromTo(
          openingLidRef.current,
          { rotateY: 0 },
          {
            rotateY: -178,
            duration: 0.92,
            ease: 'power3.inOut',
          },
          0.08
        );
      }
    });
  }, [isBookOpen, isOpeningTransition]);

  const handleCloseAlbum = useCallback(() => {
    setIsBookOpen(false);
    setIsOpeningTransition(false);
    setIsTurningPage(false);
    setTurnState(null);
    requestAnimationFrame(() => ScrollTrigger.refresh());
  }, []);

  // Phase 4: 3D Page Turn Between Spreads (5 spreads = 10 photos)
  const turnToSpread = useCallback(
    (targetSpread: number, direction: 'next' | 'prev') => {
      if (isTurningPage || targetSpread === currentSpread) return;
      if (targetSpread < 0 || targetSpread >= totalSpreads) return;

      const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (prefersReducedMotion) {
        setCurrentSpread(targetSpread);
        return;
      }

      const outgoing = spreads[currentSpread];
      const incoming = spreads[targetSpread];
      if (!outgoing || !incoming) return;

      setTurnState({
        direction,
        fromSpread: currentSpread,
        toSpread: targetSpread,
        front: direction === 'next' ? outgoing.right : incoming.right,
        back: direction === 'next' ? incoming.left : outgoing.left,
      });
      setIsTurningPage(true);

      requestAnimationFrame(() => {
        const leaf = flipLeafRef.current;
        if (!leaf) {
          setCurrentSpread(targetSpread);
          setIsTurningPage(false);
          setTurnState(null);
          return;
        }

        const startDeg = direction === 'next' ? 0 : -180;
        const endDeg = direction === 'next' ? -180 : 0;

        gsap.fromTo(
          leaf,
          { rotateY: startDeg },
          {
            rotateY: endDeg,
            duration: 0.6,
            ease: 'power2.inOut',
            onComplete: () => {
              setCurrentSpread(targetSpread);
              setIsTurningPage(false);
              setTurnState(null);
            },
          }
        );
      });
    },
    [currentSpread, isTurningPage, spreads, totalSpreads]
  );

  const handleNextSpread = useCallback(() => {
    if (currentSpread < totalSpreads - 1) {
      turnToSpread(currentSpread + 1, 'next');
    }
  }, [currentSpread, totalSpreads, turnToSpread]);

  const handlePrevSpread = useCallback(() => {
    if (currentSpread > 0) {
      turnToSpread(currentSpread - 1, 'prev');
    }
  }, [currentSpread, turnToSpread]);

  // Desktop ArrowLeft / ArrowRight when book is open & lightbox is closed
  useEffect(() => {
    if (!isBookOpen || lightboxIndex !== null) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        handleNextSpread();
      } else if (e.key === 'ArrowLeft') {
        handlePrevSpread();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isBookOpen, lightboxIndex, handleNextSpread, handlePrevSpread]);

  const openMemoryInLightbox = useCallback(
    (memory: MemoryItem) => {
      const idx = memories.findIndex((m) => m.id === memory.id);
      if (idx !== -1) setLightboxIndex(idx);
    },
    [memories]
  );

  return (
    <section
      ref={sectionRef}
      id="memory-album-section"
      aria-label="Our Journey of Love Memory Album"
      className="ivory-parchment-section relative w-full flex flex-col items-center px-3.5 sm:px-8 pt-8 pb-16 sm:pt-12 sm:pb-20 overflow-hidden"
    >
      {/* Botanical Corners matching approved Ivory/Emerald design system */}
      <BotanicalCornerGarland position="top-left" size="sm" uid="memoryCornerTL" />
      <BotanicalCornerGarland position="top-right" size="sm" uid="memoryCornerTR" />
      <BotanicalCornerGarland position="bottom-left" size="sm" uid="memoryCornerBL" />
      <BotanicalCornerGarland position="bottom-right" size="sm" uid="memoryCornerBR" />

      {/* Top Ornamental Gold Filigree Divider */}
      <GoldFiligreeScrollDivider className="relative z-10 mb-7 sm:mb-10" />

      {/* Section Heading & Poetic Subtitle */}
      <div ref={headerRef} className="relative z-10 text-center max-w-2xl mx-auto px-2">
        <div className="flex items-center justify-center gap-2 sm:gap-4">
          <BotanicalHeadingSpray side="left" />
          <h2
            className="font-script text-4xl sm:text-5xl md:text-6xl leading-none"
            style={{ color: theme.headingInk }}
          >
            Our Journey of Love
          </h2>
          <BotanicalHeadingSpray side="right" />
        </div>
        <p className="mt-2.5 sm:mt-3 font-serif italic text-sm sm:text-lg leading-relaxed" style={{ color: theme.mutedInk }}>
          Every picture tells a story. Every memory brings us closer to forever.
        </p>
      </div>

      {/* PHASE 1–4: Interactive 3D Hardcover Album Stage */}
      <div className="relative z-10 w-full max-w-4xl mx-auto mt-8 sm:mt-12 flex flex-col items-center">
        {/* Soft Warm Golden Glow Behind Album */}
        <div
          ref={openingGlowRef}
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[300px] sm:w-[540px] h-[280px] sm:h-[380px] rounded-full blur-2xl"
          style={{
            backgroundImage: `radial-gradient(circle, ${theme.goldHighlight}8C 0%, ${theme.gold}2E 45%, transparent 75%)`,
          }}
        />

        {/* Sparkle Particles Burst on Cover Opening */}
        {isOpeningTransition && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-30"
          >
            {SPARKLE_BURST_NODES.map((node) => (
              <svg
                key={node.id}
                data-open-sparkle
                viewBox="0 0 24 24"
                style={{ width: `${node.size * 2}px`, height: `${node.size * 2}px`, color: theme.goldLight }}
                className="absolute -translate-x-1/2 -translate-y-1/2"
              >
                <path
                  d="M12,1 L14.5,9.5 L23,12 L14.5,14.5 L12,23 L9.5,14.5 L1,12 L9.5,9.5 Z"
                  fill="currentColor"
                />
              </svg>
            ))}
          </div>
        )}

        {/* CLOSED STATE & 3D OPENING SEQUENCE */}
        {totalSpreads === 0 ? (
          <div
            className="rounded-xl border px-6 py-8 text-center max-w-md"
            style={{ borderColor: `${theme.gold}73`, backgroundColor: theme.ivorySoft }}
          >
            <p className="font-script text-3xl" style={{ color: theme.headingInk }}>
              Our Story Continues
            </p>
            <p className="mt-1 font-serif italic text-sm" style={{ color: theme.mutedInk }}>
              Cherished photographs will appear here soon.
            </p>
          </div>
        ) : !isBookOpen && (
          <div className="relative flex flex-col items-center">
            {!isOpeningTransition ? (
              <div
                ref={closedAlbumRef}
                onClick={handleOpenAlbum}
                className="relative w-[256px] sm:w-[320px] aspect-[3/4] envelope-perspective cursor-pointer group"
              >
                {/* Layered Cream Paper Pages Thickness Edge */}
                <div
                  aria-hidden="true"
                  className="absolute top-2 bottom-2 -right-2.5 w-3 rounded-r-[4px] border-y border-r shadow-md"
                  style={{
                    borderColor: theme.borderSubtle,
                    backgroundImage: `repeating-linear-gradient(90deg, ${theme.ivory} 0px, ${theme.ivory} 1.5px, ${theme.borderSubtle} 2px)`,
                  }}
                />
                <div
                  aria-hidden="true"
                  className="absolute -bottom-2.5 inset-x-3 h-4 rounded-full blur-md"
                  style={{ backgroundColor: `rgba(${theme.shadowRgb}, 0.25)` }}
                />
                <AlbumCover isInteractive onOpen={handleOpenAlbum} uid="closedAlbum" />
              </div>
            ) : (
              /* 3D Cover Swing Opening Stage */
              <div className="relative w-[336px] sm:w-[660px] md:w-[740px] h-[270px] sm:h-[420px] md:h-[450px] envelope-perspective">
                {/* Underlying First Spread Ready Beneath Cover */}
                <div
                  className="absolute inset-0 grid grid-cols-2 rounded-[8px] border overflow-hidden"
                  style={{
                    borderColor: `${theme.goldDark}73`,
                    boxShadow: `0 26px 54px -16px rgba(${theme.shadowRgb}, 0.4)`,
                  }}
                >
                  <AlbumPage memory={activeSpread?.left ?? null} side="left" onSelect={openMemoryInLightbox} />
                  <AlbumPage memory={activeSpread?.right ?? null} side="right" onSelect={openMemoryInLightbox} />
                </div>

                {/* Front Hardcover Lid Swinging Left Across Central Spine */}
                <div
                  ref={openingLidRef}
                  className="absolute top-0 right-0 w-1/2 h-full preserve-3d z-20"
                  style={{ transformOrigin: 'left center' }}
                >
                  <AlbumCover isInteractive={false} uid="openingLid" />
                </div>
              </div>
            )}
          </div>
        )}

        {/* OPEN DOUBLE-PAGE SPREADS (5 Spreads = 10 Photos) */}
        {isBookOpen && (
          <div ref={bookStageRef} className="relative w-full flex flex-col items-center">
            {/* Ambient Drifting Jasmine Petals While Album Is Open */}
            <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 -top-6 h-full overflow-hidden z-20">
              {AMBIENT_PETALS.map((petal) => (
                <span
                  key={petal.id}
                  style={{
                    left: petal.left,
                    width: `${petal.size}px`,
                    height: `${petal.size * 0.72}px`,
                    animation: `petalFloat ${petal.duration}s ease-in-out ${petal.delay}s infinite`,
                    backgroundImage: `linear-gradient(135deg, ${theme.ivorySoft}, ${theme.parchment})`,
                    borderColor: `${theme.borderSubtle}99`,
                  }}
                  className="absolute -top-4 rounded-[70%_30%_65%_35%] border opacity-65 shadow-xs"
                />
              ))}
            </div>

            {/* Hardcover Book Base Backing & Double-Page Spread */}
            <div
              onTouchStart={(e) => {
                touchStartX.current = e.touches[0]?.clientX ?? null;
              }}
              onTouchEnd={(e) => {
                if (touchStartX.current === null) return;
                const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
                const delta = endX - touchStartX.current;
                touchStartX.current = null;
                if (Math.abs(delta) >= 42) {
                  if (delta < 0) handleNextSpread();
                  else handlePrevSpread();
                }
              }}
              className="relative w-full max-w-[350px] sm:max-w-[660px] md:max-w-[748px] p-1.5 sm:p-2.5 rounded-[10px] border envelope-perspective"
              style={{
                borderColor: `${theme.gold}BF`,
                backgroundImage: `linear-gradient(135deg, ${theme.primaryMid}, ${theme.primary}, ${theme.primaryDeep})`,
                boxShadow: `0 26px 54px -16px rgba(${theme.shadowRgb}, 0.45), 0 8px 18px rgba(${theme.shadowRgb}, 0.2)`,
              }}
            >
              {/* Stacked Outer Page Thickness Accents */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-2 left-1 w-1.5 rounded-l opacity-85"
                style={{
                  backgroundImage: `repeating-linear-gradient(90deg, ${theme.ivory} 0px, ${theme.borderSubtle} 1.5px)`,
                }}
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-2 right-1 w-1.5 rounded-r opacity-85"
                style={{
                  backgroundImage: `repeating-linear-gradient(90deg, ${theme.borderSubtle} 0px, ${theme.ivory} 1.5px)`,
                }}
              />

              {/* Facing Double Pages */}
              <div
                className="relative grid grid-cols-2 rounded-[6px] min-h-[282px] sm:min-h-[430px] md:min-h-[470px]"
                style={{ perspective: '1400px', backgroundColor: theme.parchment }}
              >
                <AlbumPage
                  memory={displayLeftMemory}
                  side="left"
                  onSelect={openMemoryInLightbox}
                />
                <AlbumPage
                  memory={displayRightMemory}
                  side="right"
                  onSelect={openMemoryInLightbox}
                />

                {/* Central Book Spine Crease */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2 w-[3px] z-20"
                  style={{
                    backgroundImage: `linear-gradient(180deg, ${theme.goldDark}66, rgba(75,58,36,0.45), ${theme.goldDark}66)`,
                  }}
                />

                {/* 3D Turning Page Leaf Overlay */}
                {isTurningPage && turnState && (
                  <div
                    ref={flipLeafRef}
                    aria-hidden="true"
                    className="pointer-events-none absolute top-0 right-0 w-1/2 h-full preserve-3d z-30"
                    style={{ transformOrigin: 'left center' }}
                  >
                    {/* Front Face of Flipping Leaf */}
                    <div className="backface-hidden absolute inset-0 overflow-hidden rounded-r-[6px] shadow-[-8px_0_24px_rgba(30,22,12,0.22)]">
                      <AlbumPage
                        memory={turnState.front}
                        side="right"
                        onSelect={() => {}}
                      />
                    </div>
                    {/* Back Face of Flipping Leaf */}
                    <div
                      className="backface-hidden absolute inset-0 overflow-hidden rounded-l-[6px] shadow-[8px_0_24px_rgba(30,22,12,0.22)]"
                      style={{ transform: 'rotateY(180deg)' }}
                    >
                      <AlbumPage
                        memory={turnState.back}
                        side="left"
                        onSelect={() => {}}
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Book Spread Controls */}
            <div className="mt-5 sm:mt-6 flex items-center justify-center gap-2 sm:gap-4 px-1">
              <button
                type="button"
                onClick={handlePrevSpread}
                disabled={currentSpread === 0 || isTurningPage}
                aria-label="Previous album spread"
                className="min-h-[44px] px-3 sm:px-5 rounded-full emerald-pill-btn text-xs sm:text-sm font-medium inline-flex items-center gap-1 sm:gap-1.5 shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed transition-transform active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2"
                style={{ outlineColor: theme.gold }}
              >
                <ChevronLeft className="w-4 h-4" style={{ color: theme.goldLight }} aria-hidden="true" />
                <span>Previous</span>
              </button>

              {/* Spread Indicator & Quick Jump Dots */}
              <div className="flex flex-col items-center px-1 sm:px-2 shrink-0">
                <span
                  className="font-ornament text-[10px] sm:text-xs font-semibold tracking-[0.12em] sm:tracking-[0.16em] uppercase whitespace-nowrap"
                  style={{ color: theme.headingInk }}
                >
                  Spread {currentSpread + 1} of {totalSpreads}
                </span>
                <div className="mt-1.5 flex items-center gap-1.5" role="tablist" aria-label="Album spreads">
                  {spreads.map((spread) => {
                    const isActive = spread.spreadIndex === currentSpread;
                    return (
                      <button
                        key={spread.spreadIndex}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        aria-label={`Go to spread ${spread.spreadIndex + 1}`}
                        onClick={() =>
                          turnToSpread(
                            spread.spreadIndex,
                            spread.spreadIndex >= currentSpread ? 'next' : 'prev'
                          )
                        }
                        className={`h-2 rounded-full transition-all cursor-pointer ${
                          isActive ? 'w-5 sm:w-6 border' : 'w-2 opacity-50 hover:opacity-90'
                        }`}
                        style={{
                          backgroundColor: isActive ? theme.primary : theme.gold,
                          borderColor: isActive ? theme.gold : undefined,
                        }}
                      />
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                onClick={handleNextSpread}
                disabled={currentSpread === totalSpreads - 1 || isTurningPage}
                aria-label="Next album spread"
                className="min-h-[44px] px-3 sm:px-5 rounded-full emerald-pill-btn text-xs sm:text-sm font-medium inline-flex items-center gap-1 sm:gap-1.5 shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed transition-transform active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2"
                style={{ outlineColor: theme.gold }}
              >
                <span>Next</span>
                <ChevronRight className="w-4 h-4" style={{ color: theme.goldLight }} aria-hidden="true" />
              </button>
            </div>

            <div className="mt-2.5 flex items-center justify-center gap-3">
              <span className="font-serif italic text-xs" style={{ color: theme.mutedInk }}>
                Swipe pages or tap any photo to enlarge
              </span>
              <span aria-hidden="true" style={{ color: theme.gold }}>·</span>
              <button
                type="button"
                onClick={handleCloseAlbum}
                className="min-h-[44px] px-2.5 font-ornament text-[10px] tracking-[0.14em] uppercase hover:opacity-80 inline-flex items-center gap-1 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 rounded-full"
                style={{ color: theme.headingInk, outlineColor: theme.gold }}
              >
                <BookX className="w-3.5 h-3.5" style={{ color: theme.gold }} aria-hidden="true" />
                <span>Close Cover</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* PHASE 5: Floating Curated Scrapbook Memory Wall */}
      {memories.length > 0 && (
        <MemoryWall
          memories={memories}
          onSelectMemory={(index) => setLightboxIndex(index)}
        />
      )}

      {/* Bottom Closure Navigation Back to Top */}
      {onBackToTop && (
        <div className="relative z-10 mt-14 sm:mt-16">
          <button
            type="button"
            onClick={onBackToTop}
            className="min-h-[44px] px-5 py-2 font-ornament text-[11px] sm:text-xs font-semibold tracking-[0.16em] uppercase flex items-center gap-1.5 transition-opacity hover:opacity-80 cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 rounded-full"
            style={{ color: theme.headingInk, outlineColor: theme.gold }}
          >
            <ArrowUp className="w-4 h-4" style={{ color: theme.gold }} aria-hidden="true" />
            <span>Back to Top</span>
          </button>
        </div>
      )}

      {/* PHASE 6: Full-Screen Photo Lightbox */}
      <PhotoLightbox
        memories={memories}
        selectedIndex={lightboxIndex}
        onClose={() => setLightboxIndex(null)}
        onChangeIndex={setLightboxIndex}
      />
    </section>
  );
}
