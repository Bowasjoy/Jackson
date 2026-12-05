import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type { MemoryItem } from '../../data/memories';
import { useWeddingTheme } from '../../context/ThemeContext';
import type { WeddingTheme } from '../../config/themes';
import { MemoryPhoto } from './MemoryPhoto';

gsap.registerPlugin(ScrollTrigger);

interface MemoryWallProps {
  memories: MemoryItem[];
  onSelectMemory: (index: number) => void;
}

function FloatingBotanicalLeaf({
  className,
  variant = 0,
  theme,
}: {
  className: string;
  variant?: 0 | 1;
  theme: WeddingTheme;
}) {
  return (
    <svg
      viewBox="0 0 64 48"
      aria-hidden="true"
      className={`pointer-events-none select-none ${className}`}
    >
      {variant === 0 ? (
        <g>
          <path
            d="M8,36 C16,14 38,6 56,12 C48,30 28,40 8,36 Z"
            fill={theme.botanicalLight}
            fillOpacity="0.45"
            stroke={theme.botanicalDark}
            strokeOpacity="0.35"
            strokeWidth="0.8"
          />
          <path d="M12,34 Q32,22 52,14" fill="none" stroke={theme.ivorySoft} strokeOpacity="0.45" strokeWidth="0.8" />
        </g>
      ) : (
        <g>
          <path
            d="M10,16 C26,6 46,12 56,28 C40,38 20,34 10,16 Z"
            fill={theme.botanicalMid}
            fillOpacity="0.36"
            stroke={theme.botanicalDark}
            strokeOpacity="0.3"
            strokeWidth="0.8"
          />
          <g transform="translate(46, 12)">
            {[0, 72, 144, 216, 288].map((deg) => (
              <ellipse
                key={deg}
                cx="0"
                cy="-3.5"
                rx="1.6"
                ry="3"
                fill={theme.ivorySoft}
                fillOpacity="0.8"
                transform={`rotate(${deg})`}
              />
            ))}
            <circle cx="0" cy="0" r="1.3" fill={theme.gold} />
          </g>
        </g>
      )}
    </svg>
  );
}

export function MemoryWall({ memories, onSelectMemory }: MemoryWallProps) {
  const { theme } = useWeddingTheme();
  const wallRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const wallEl = wallRef.current;
    if (!wallEl) return;

    const ctx = gsap.context(() => {
      const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const cards = gsap.utils.toArray<HTMLElement>('[data-wall-card]');
      const leaves = gsap.utils.toArray<HTMLElement>('[data-parallax-leaf]');

      if (prefersReducedMotion) {
        cards.forEach((card) => {
          const tilt = Number(card.dataset.tilt ?? '0');
          gsap.set(card, { opacity: 1, x: 0, y: 0, rotate: tilt, scale: 1 });
        });
        return;
      }

      // Staggered directional entrances with gentle rotation into collage resting tilt
      cards.forEach((card, index) => {
        const entrance = card.dataset.entrance ?? 'top';
        const targetTilt = Number(card.dataset.tilt ?? '0');
        const startX = entrance === 'left' ? -34 : entrance === 'right' ? 34 : 0;
        const startY = entrance === 'top' ? -24 : 26;
        const startRotate = targetTilt + (entrance === 'left' ? -5 : 5);
        const sparkle = card.querySelector<HTMLElement>('[data-card-sparkle]');

        gsap.set(card, {
          opacity: 0,
          x: startX,
          y: startY,
          rotate: startRotate,
          scale: 0.94,
        });

        gsap.to(card, {
          opacity: 1,
          x: 0,
          y: 0,
          rotate: targetTilt,
          scale: 1,
          duration: 0.78,
          delay: (index % 3) * 0.08,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: card,
            start: 'top 88%',
            once: true,
          },
          onStart: () => {
            if (!sparkle) return;
            gsap.fromTo(
              sparkle,
              { opacity: 0, scale: 0.5 },
              {
                opacity: 0.9,
                scale: 1.15,
                duration: 0.4,
                ease: 'power2.out',
                yoyo: true,
                repeat: 1,
              }
            );
          },
        });
      });

      // Subtle botanical leaf scroll parallax
      leaves.forEach((leaf, idx) => {
        gsap.to(leaf, {
          y: idx % 2 === 0 ? -36 : 32,
          rotate: idx % 2 === 0 ? 12 : -14,
          ease: 'none',
          scrollTrigger: {
            trigger: wallEl,
            start: 'top bottom',
            end: 'bottom top',
            scrub: 0.8,
          },
        });
      });
    }, wallRef);

    const refreshId = requestAnimationFrame(() => {
      ScrollTrigger.refresh();
    });

    return () => {
      cancelAnimationFrame(refreshId);
      ctx.revert();
    };
  }, [memories]);

  // Organic non-uniform vertical & width rhythm for scrapbook wall feel
  const getLayoutClasses = (memory: MemoryItem, index: number): string => {
    const sizeClass =
      memory.wallSize === 'lg'
        ? 'sm:col-span-1 lg:scale-[1.03]'
        : memory.wallSize === 'sm'
          ? 'w-[90%] mx-auto sm:w-[92%]'
          : 'w-full';

    const staggerOffset =
      index % 4 === 1
        ? 'mt-5 sm:mt-8'
        : index % 4 === 2
          ? 'sm:mt-3'
          : index % 4 === 3
            ? 'mt-4 sm:mt-10'
            : '';

    return `${sizeClass} ${staggerOffset}`;
  };

  return (
    <div id="memory-wall" ref={wallRef} className="relative w-full max-w-5xl mx-auto mt-16 sm:mt-24 pt-6 sm:pt-10">
      {/* Subtle Divider Above Memory Wall */}
      <div className="flex flex-col items-center text-center mb-10 sm:mb-14 px-3">
        <div className="flex items-center gap-3" aria-hidden="true">
          <span
            className="h-px w-10 sm:w-16"
            style={{ backgroundImage: `linear-gradient(90deg, transparent, ${theme.gold})` }}
          />
          <span
            className="w-2 h-2 rotate-45 border"
            style={{ borderColor: theme.gold, backgroundColor: theme.ivorySoft }}
          />
          <span
            className="h-px w-10 sm:w-16"
            style={{ backgroundImage: `linear-gradient(270deg, transparent, ${theme.gold})` }}
          />
        </div>
        <h3 className="mt-4 font-script text-3xl sm:text-4xl md:text-5xl leading-tight" style={{ color: theme.headingInk }}>
          Keepsake Memory Wall
        </h3>
        <p className="mt-1.5 font-serif italic text-sm sm:text-base max-w-md" style={{ color: theme.mutedInk }}>
          Moments gathered across seasons — tap any photograph to view it full screen.
        </p>
      </div>

      {/* Subtle Floating Botanical Leaves with Scroll Parallax */}
      <FloatingBotanicalLeaf
        variant={0}
        theme={theme}
        className="hidden sm:block absolute top-24 -left-4 w-16 h-12 z-0 opacity-75"
      />
      <FloatingBotanicalLeaf
        variant={1}
        theme={theme}
        className="hidden sm:block absolute top-1/3 -right-3 w-16 h-12 z-0 opacity-75"
      />
      <div data-parallax-leaf className="pointer-events-none absolute top-16 left-4 sm:left-10 z-0">
        <FloatingBotanicalLeaf variant={0} theme={theme} className="w-12 h-10 opacity-65" />
      </div>
      <div data-parallax-leaf className="pointer-events-none absolute bottom-20 right-4 sm:right-12 z-0">
        <FloatingBotanicalLeaf variant={1} theme={theme} className="w-14 h-11 opacity-65" />
      </div>

      {/* Curated Scrapbook Collage Grid */}
      <div className="relative z-10 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-4 gap-y-7 sm:gap-x-7 sm:gap-y-10 items-start px-1 sm:px-4">
        {memories.map((memory, index) => (
          <div
            key={memory.id}
            data-wall-card
            data-entrance={memory.entrance}
            data-tilt={memory.tiltDeg}
            className={`relative will-change-transform ${getLayoutClasses(memory, index)}`}
            style={{ transform: `rotate(${memory.tiltDeg}deg)` }}
          >
            {/* Subtle Gold Sparkle Accent on Entrance */}
            <svg
              data-card-sparkle
              viewBox="0 0 24 24"
              aria-hidden="true"
              className="pointer-events-none absolute -top-2.5 -right-2.5 w-6 h-6 opacity-0 z-20"
              style={{ color: theme.gold }}
            >
              <path
                d="M12,1 L14.5,9.5 L23,12 L14.5,14.5 L12,23 L9.5,14.5 L1,12 L9.5,9.5 Z"
                fill="currentColor"
              />
            </svg>

            <MemoryPhoto
              memory={memory}
              variant={memory.frameStyle}
              lazy
              compact={memory.wallSize === 'sm'}
              onClick={() => onSelectMemory(index)}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
