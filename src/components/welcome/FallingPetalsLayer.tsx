import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { useWeddingTheme } from '../../context/ThemeContext';

interface FallingPetalsLayerProps {
  active: boolean;
}

interface PetalSpec {
  id: number;
  type: 'rose' | 'jasmine';
  leftPct: number;
  size: number;
  duration: number;
  delay: number;
  driftX: number;
  spin: number;
  tintIndex: number;
}

const PETAL_SPECS: PetalSpec[] = [
  { id: 1, type: 'rose', leftPct: 12, size: 14, duration: 9.5, delay: -1.4, driftX: 28, spin: 210, tintIndex: 0 },
  { id: 2, type: 'jasmine', leftPct: 24, size: 13, duration: 11.2, delay: -4.2, driftX: -24, spin: -180, tintIndex: 0 },
  { id: 3, type: 'rose', leftPct: 37, size: 12, duration: 8.8, delay: -6.1, driftX: 22, spin: 260, tintIndex: 1 },
  { id: 4, type: 'rose', leftPct: 52, size: 15, duration: 10.6, delay: -2.8, driftX: -30, spin: -220, tintIndex: 2 },
  { id: 5, type: 'jasmine', leftPct: 67, size: 12, duration: 12.1, delay: -7.5, driftX: 25, spin: 195, tintIndex: 0 },
  { id: 6, type: 'rose', leftPct: 79, size: 14, duration: 9.8, delay: -3.5, driftX: -26, spin: 240, tintIndex: 3 },
  { id: 7, type: 'jasmine', leftPct: 89, size: 13, duration: 11.8, delay: -9.1, driftX: -22, spin: -210, tintIndex: 0 },
  { id: 8, type: 'rose', leftPct: 18, size: 11, duration: 13.4, delay: -10.4, driftX: 32, spin: 170, tintIndex: 4 },
  { id: 9, type: 'jasmine', leftPct: 44, size: 11, duration: 10.2, delay: -5.3, driftX: 18, spin: -150, tintIndex: 0 },
  { id: 10, type: 'rose', leftPct: 60, size: 13, duration: 9.1, delay: -0.9, driftX: -20, spin: 280, tintIndex: 2 },
  { id: 11, type: 'rose', leftPct: 74, size: 11, duration: 12.6, delay: -6.8, driftX: 26, spin: -240, tintIndex: 1 },
  { id: 12, type: 'jasmine', leftPct: 31, size: 12, duration: 14.0, delay: -11.5, driftX: -28, spin: 165, tintIndex: 0 },
  { id: 13, type: 'rose', leftPct: 86, size: 12, duration: 10.9, delay: -2.1, driftX: -19, spin: 220, tintIndex: 0 },
  { id: 14, type: 'jasmine', leftPct: 8, size: 11, duration: 12.4, delay: -8.3, driftX: 24, spin: -190, tintIndex: 0 },
  { id: 15, type: 'rose', leftPct: 49, size: 12, duration: 11.5, delay: -3.9, driftX: 21, spin: 205, tintIndex: 3 },
  { id: 16, type: 'jasmine', leftPct: 64, size: 10, duration: 13.0, delay: -12.1, driftX: -18, spin: -175, tintIndex: 0 },
];

export function FallingPetalsLayer({ active }: FallingPetalsLayerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const { theme } = useWeddingTheme();

  useEffect(() => {
    if (!active) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const ctx = gsap.context(() => {
      const items = gsap.utils.toArray<HTMLDivElement>('.falling-floral-item');

      items.forEach((item, idx) => {
        const spec = PETAL_SPECS[idx % PETAL_SPECS.length];

        gsap.set(item, {
          y: '-10vh',
          x: 0,
          rotation: (idx * 37) % 360,
          opacity: 0,
        });

        const fallTl = gsap.timeline({
          repeat: -1,
          delay: spec.delay,
        });

        fallTl
          .to(item, { opacity: 0.88, duration: 1.1, ease: 'sine.out' }, 0)
          .to(
            item,
            {
              y: '112vh',
              rotation: `+=${spec.spin}`,
              duration: spec.duration,
              ease: 'none',
            },
            0
          )
          .to(item, { opacity: 0, duration: 1.4, ease: 'sine.in' }, spec.duration - 1.4);

        gsap.to(item, {
          x: spec.driftX,
          rotationY: idx % 2 === 0 ? 48 : -48,
          duration: 2.6 + (idx % 3) * 0.7,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
        });
      });
    }, containerRef);

    return () => {
      ctx.revert();
    };
  }, [active]);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-[25] overflow-hidden"
    >
      {PETAL_SPECS.map((petal) => {
        const roseTint = theme.petalTints[petal.tintIndex % theme.petalTints.length];
        return (
          <div
            key={petal.id}
            className="falling-floral-item absolute top-0 will-change-transform opacity-0"
            style={{
              left: `${petal.leftPct}%`,
              width: `${petal.size}px`,
              height: `${petal.size}px`,
            }}
          >
            {petal.type === 'rose' ? (
              <svg viewBox="0 0 24 24" className="w-full h-full drop-shadow-[0_2px_4px_rgba(40,6,18,0.22)]">
                <path
                  d="M12,2 C18,3 22,9 20,16 C18,21 12,23 7,20 C2,17 2,9 7,4 C9,2.5 10.5,2 12,2 Z"
                  fill={roseTint}
                  fillOpacity="0.92"
                />
                <path
                  d="M12,4 C15,6 17,11 15,16"
                  fill="none"
                  stroke="#FFF6F7"
                  strokeOpacity="0.5"
                  strokeWidth="1"
                  strokeLinecap="round"
                />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" className="w-full h-full drop-shadow-[0_2px_3px_rgba(40,6,18,0.18)]">
                {[0, 72, 144, 216, 288].map((deg) => (
                  <ellipse
                    key={deg}
                    cx="12"
                    cy="6.2"
                    rx="2.5"
                    ry="4.8"
                    fill={theme.ivorySoft}
                    transform={`rotate(${deg} 12 12)`}
                  />
                ))}
                <circle cx="12" cy="12" r="2.1" fill={theme.gold} />
              </svg>
            )}
          </div>
        );
      })}
    </div>
  );
}

