import type { MemoryItem } from '../../data/memories';
import { useWeddingTheme } from '../../context/ThemeContext';
import type { WeddingTheme } from '../../config/themes';
import { MemoryPhoto } from './MemoryPhoto';

interface AlbumPageProps {
  memory: MemoryItem | null;
  side: 'left' | 'right';
  onSelect: (memory: MemoryItem) => void;
}

function PressedFlowerAccent({ side, theme }: { side: 'left' | 'right'; theme: WeddingTheme }) {
  return (
    <svg
      viewBox="0 0 64 56"
      aria-hidden="true"
      className={`pointer-events-none absolute top-2 ${
        side === 'left' ? 'left-2' : 'right-2 -scale-x-100'
      } w-10 h-9 sm:w-12 sm:h-11 opacity-75`}
    >
      <path d="M8,44 Q20,26 42,14" fill="none" stroke={theme.goldDark} strokeOpacity="0.45" strokeWidth="0.85" />
      <path d="M18,34 C12,26 14,18 22,18 C24,25 22,30 18,34 Z" fill={theme.botanicalLight} fillOpacity="0.65" />
      <path d="M26,26 C32,20 40,22 40,30 C33,31 29,29 26,26 Z" fill={theme.botanicalMid} fillOpacity="0.55" />
      <g transform="translate(36, 15)">
        {[0, 72, 144, 216, 288].map((deg) => (
          <ellipse
            key={deg}
            cx="0"
            cy="-4.2"
            rx="2"
            ry="3.6"
            fill={theme.ivorySoft}
            stroke={theme.borderSubtle}
            strokeWidth="0.4"
            transform={`rotate(${deg})`}
          />
        ))}
        <circle cx="0" cy="0" r="1.5" fill={theme.gold} />
      </g>
    </svg>
  );
}

export function AlbumPage({ memory, side, onSelect }: AlbumPageProps) {
  const { theme } = useWeddingTheme();
  const isLeft = side === 'left';

  return (
    <article
      className={`relative flex flex-col justify-between p-3 sm:p-5 md:p-6 select-none overflow-hidden ${
        isLeft ? 'rounded-l-[6px] border-r' : 'rounded-r-[6px] border-l'
      }`}
      style={{
        backgroundColor: theme.ivorySoft,
        color: theme.bodyInk,
        borderColor: `${theme.borderSubtle}CC`,
        backgroundImage: `
          radial-gradient(ellipse 90% 80% at ${isLeft ? '35%' : '65%'} 45%, ${theme.ivorySoft} 0%, ${theme.ivory} 68%, ${theme.parchment} 100%),
          repeating-linear-gradient(0deg, rgba(130, 110, 78, 0.015) 0px, rgba(130, 110, 78, 0.015) 1px, transparent 1px, transparent 4px)
        `,
      }}
    >
      {/* Realistic Book-Spine Gutter Shadow */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-y-0 ${
          isLeft
            ? 'right-0 w-6 sm:w-10 bg-gradient-to-l from-[#3D3122]/22 via-[#8E7A5D]/8 to-transparent'
            : 'left-0 w-6 sm:w-10 bg-gradient-to-r from-[#3D3122]/24 via-[#8E7A5D]/10 to-transparent'
        }`}
      />

      {/* Pressed Jasmine & Foliage Corner Detail */}
      <PressedFlowerAccent side={side} theme={theme} />

      {/* Inner Thin Antique-Gold Margin Line */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-2 sm:inset-3 border rounded-[3px]"
        style={{ borderColor: `${theme.gold}47` }}
      />

      {memory ? (
        <>
          {/* Top Memory Index Flourish (Centered clear of corner pressed flower) */}
          <div className="relative z-10 flex items-center justify-center gap-1.5 px-4 mb-2 sm:mb-3">
            <span className="h-px w-3 sm:w-5" style={{ backgroundColor: `${theme.gold}8C` }} aria-hidden="true" />
            <span
              className="font-ornament text-[9px] sm:text-[10px] tracking-[0.22em]"
              style={{ color: theme.goldDark }}
            >
              {memory.number}
            </span>
            <span className="h-px w-3 sm:w-5" style={{ backgroundColor: `${theme.gold}8C` }} aria-hidden="true" />
          </div>

          {/* Photo Frame with Gold Photo Corners */}
          <div className="relative z-10 w-full max-w-[145px] sm:max-w-[235px] mx-auto">
            <MemoryPhoto
              memory={memory}
              variant="album-corner"
              onClick={() => onSelect(memory)}
            />
          </div>

          {/* Handwritten Title & Poetic Caption */}
          <div className="relative z-10 mt-2.5 sm:mt-4 text-center px-0.5">
            <h4
              className="font-script text-[19px] sm:text-[26px] md:text-[28px] leading-[1.15]"
              style={{ color: theme.headingInk }}
            >
              {memory.title}
            </h4>
            <p
              className="mt-1 font-serif italic text-[11px] sm:text-[14px] leading-snug"
              style={{ color: theme.mutedInk }}
            >
              {memory.caption}
            </p>
          </div>
        </>
      ) : (
        <div className="relative z-10 flex-1 flex flex-col items-center justify-center text-center px-4 py-8">
          <div className="flex items-center justify-center gap-2 w-24 mb-3" aria-hidden="true">
            <span
              className="h-px flex-1"
              style={{ backgroundImage: `linear-gradient(90deg, transparent, ${theme.gold})` }}
            />
            <span className="font-ornament text-xs tracking-[0.2em]" style={{ color: theme.goldDark }}>
              J &amp; A
            </span>
            <span
              className="h-px flex-1"
              style={{ backgroundImage: `linear-gradient(270deg, transparent, ${theme.gold})` }}
            />
          </div>
          <p className="font-script text-2xl sm:text-3xl leading-tight" style={{ color: theme.headingInk }}>
            Forever &amp; Always
          </p>
          <p className="mt-1.5 font-serif italic text-xs sm:text-sm" style={{ color: theme.mutedInk }}>
            More chapters to be written together.
          </p>
        </div>
      )}
    </article>
  );
}
