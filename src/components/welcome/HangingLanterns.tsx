import { useEffect, useRef } from 'react';
import gsap from 'gsap';

interface HangingLanternsProps {
  active: boolean;
}

function BrassLanternSvg({ gradId }: { gradId: string }) {
  return (
    <svg viewBox="0 0 70 170" className="w-full h-full overflow-visible">
      <defs>
        <linearGradient id={`${gradId}-brass`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#7C5613" />
          <stop offset="35%" stopColor="#E6C265" />
          <stop offset="55%" stopColor="#FFF0B4" />
          <stop offset="80%" stopColor="#C4942C" />
          <stop offset="100%" stopColor="#6B470D" />
        </linearGradient>
        <radialGradient id={`${gradId}-glass`} cx="50%" cy="52%" r="55%">
          <stop offset="0%" stopColor="#FFFBE0" stopOpacity="0.98" />
          <stop offset="38%" stopColor="#FFD26A" stopOpacity="0.86" />
          <stop offset="78%" stopColor="#D97F24" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#6B2B0C" stopOpacity="0.45" />
        </radialGradient>
        <radialGradient id={`${gradId}-halo`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFE89C" stopOpacity="0.72" />
          <stop offset="45%" stopColor="#F0AC3A" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#D4AF37" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Ambient Warm Golden Halo */}
      <circle
        cx="35"
        cy="112"
        r="34"
        className="lantern-halo"
        fill={`url(#${gradId}-halo)`}
      />

      {/* Delicate Antique-Brass Suspension Chain Anchored Behind Arch Molding */}
      <g>
        <line x1="35" y1="0" x2="35" y2="54" stroke="#6B470D" strokeWidth="2.1" strokeDasharray="3.5 2.5" strokeLinecap="round" />
        <line x1="35" y1="0" x2="35" y2="54" stroke="#E8C265" strokeWidth="0.9" strokeDasharray="3.5 2.5" strokeLinecap="round" />
        <circle cx="35" cy="57.5" r="3.4" stroke={`url(#${gradId}-brass)`} strokeWidth="1.7" fill="none" />
      </g>

      {/* Pierced Mughal Brass Dome Cap */}
      <path
        d="M35,61 C31,67 23,74 16,80 H54 C47,74 39,67 35,61 Z"
        fill={`url(#${gradId}-brass)`}
      />
      <rect x="13" y="80" width="44" height="4.5" rx="1.8" fill={`url(#${gradId}-brass)`} />

      {/* Warm Amber Glass Body */}
      <path
        d="M17,84.5 L53,84.5 L48,132 L22,132 Z"
        fill={`url(#${gradId}-glass)`}
        stroke={`url(#${gradId}-brass)`}
        strokeWidth="1.6"
      />

      {/* Inner Flickering Flame Core */}
      <g className="lantern-flame" style={{ transformOrigin: '35px 115px' }}>
        <path
          d="M35,96 C39,103 41,110 38,116 C36.5,118.5 33.5,118.5 32,116 C29,110 31,103 35,96 Z"
          fill="#FFFDF0"
        />
        <ellipse cx="35" cy="112" rx="3" ry="5" fill="#FFDE7A" opacity="0.8" />
      </g>

      {/* Brass Lattice Ribs */}
      <g stroke={`url(#${gradId}-brass)`} strokeWidth="1.4" fill="none">
        <line x1="25.5" y1="84.5" x2="27.5" y2="132" />
        <line x1="44.5" y1="84.5" x2="42.5" y2="132" />
        <line x1="35" y1="84.5" x2="35" y2="132" strokeOpacity="0.65" />
        <path d="M19,102 H51" strokeOpacity="0.65" />
      </g>

      {/* Lower Brass Bowl & Finial Drop */}
      <rect x="20" y="132" width="30" height="4.5" rx="1.5" fill={`url(#${gradId}-brass)`} />
      <path
        d="M23,136.5 H47 L39,146 H31 Z"
        fill={`url(#${gradId}-brass)`}
      />
      <path d="M35,146 L37.5,155 L35,161 L32.5,155 Z" fill={`url(#${gradId}-brass)`} />
    </svg>
  );
}

export function HangingLanterns({ active }: HangingLanternsProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const leftLampRef = useRef<HTMLDivElement>(null);
  const rightLampRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!active) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const ctx = gsap.context(() => {
      // Slow, realistic out-of-phase pendulum sway
      gsap.fromTo(
        leftLampRef.current,
        { rotation: -2.8 },
        {
          rotation: 2.6,
          duration: 3.9,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
        }
      );

      gsap.fromTo(
        rightLampRef.current,
        { rotation: 2.5 },
        {
          rotation: -2.9,
          duration: 4.4,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
        }
      );

      // Gentle warm candle/flame flicker inside both lamps
      const flames = gsap.utils.toArray<SVGGElement>('.lantern-flame');
      const halos = gsap.utils.toArray<SVGCircleElement>('.lantern-halo');

      flames.forEach((flame, idx) => {
        gsap.to(flame, {
          scaleY: 1.12,
          scaleX: 0.94,
          opacity: 0.84,
          duration: idx === 0 ? 0.42 : 0.51,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
        });
      });

      halos.forEach((halo, idx) => {
        gsap.to(halo, {
          opacity: 0.62,
          scale: 1.07,
          transformOrigin: 'center center',
          duration: idx === 0 ? 0.68 : 0.78,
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
      className="pointer-events-none absolute inset-0 z-[14] overflow-hidden"
    >
      {/* Left Brass Hanging Lantern */}
      <div
        ref={leftLampRef}
        className="absolute top-[13.5%] left-[8.5%] sm:left-[10.5%] w-[48px] sm:w-[56px] h-[128px] sm:h-[148px] origin-top"
      >
        <BrassLanternSvg gradId="leftLantern" />
      </div>

      {/* Right Brass Hanging Lantern */}
      <div
        ref={rightLampRef}
        className="absolute top-[13.5%] right-[8.5%] sm:right-[10.5%] w-[48px] sm:w-[56px] h-[128px] sm:h-[148px] origin-top"
      >
        <BrassLanternSvg gradId="rightLantern" />
      </div>
    </div>
  );
}
