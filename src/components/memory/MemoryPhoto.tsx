import { useEffect, useState } from 'react';
import { Expand } from 'lucide-react';
import type { MemoryItem } from '../../data/memories';
import { useWeddingTheme } from '../../context/ThemeContext';
import type { WeddingTheme } from '../../config/themes';

interface MemoryPhotoProps {
  memory: MemoryItem;
  variant: 'album-corner' | 'polaroid' | 'gold-frame';
  lazy?: boolean;
  compact?: boolean;
  onClick?: () => void;
}

function GoldPhotoCorner({ corner, theme }: { corner: 'tl' | 'tr' | 'bl' | 'br'; theme: WeddingTheme }) {
  const positionClass =
    corner === 'tl'
      ? '-top-[3px] -left-[3px]'
      : corner === 'tr'
        ? '-top-[3px] -right-[3px] rotate-90'
        : corner === 'bl'
          ? '-bottom-[3px] -left-[3px] -rotate-90'
          : '-bottom-[3px] -right-[3px] rotate-180';

  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={`pointer-events-none absolute ${positionClass} w-4 h-4 sm:w-5 sm:h-5 z-20 drop-shadow-[0_1px_1px_rgba(30,22,12,0.35)]`}
    >
      <path d="M1,1 H18 L1,18 Z" fill="url(#goldCornerGrad)" stroke={theme.goldDark} strokeWidth="0.7" />
      <path d="M2,2 H12 M2,2 V12" stroke={theme.goldHighlight} strokeWidth="0.7" strokeOpacity="0.85" />
      <defs>
        <linearGradient id="goldCornerGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={theme.goldHighlight} />
          <stop offset="50%" stopColor={theme.gold} />
          <stop offset="100%" stopColor={theme.goldDark} />
        </linearGradient>
      </defs>
    </svg>
  );
}

export function MemoryPhoto({
  memory,
  variant,
  lazy = false,
  compact = false,
  onClick,
}: MemoryPhotoProps) {
  const { theme } = useWeddingTheme();
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [memory.image]);

  const imageContent = hasError ? (
    <div
      className="w-full h-full flex flex-col items-center justify-center p-3 text-center"
      style={{
        backgroundImage: `linear-gradient(135deg, ${theme.ivorySoft}, ${theme.parchment}, ${theme.tintSoft})`,
      }}
    >
      <span className="font-ornament text-xs tracking-[0.22em]" style={{ color: theme.goldDark }}>
        J &amp; A
      </span>
      <span className="mt-1 font-script text-xl" style={{ color: theme.headingInk }}>
        {memory.title}
      </span>
    </div>
  ) : (
    <img
      src={memory.image}
      alt={memory.alt}
      loading={lazy ? 'lazy' : 'eager'}
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className="w-full h-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-[1.045]"
    />
  );

  if (variant === 'album-corner') {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-label={`View memory ${memory.number}: ${memory.title}`}
        className="group relative block w-full aspect-[3/4] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-3 rounded-[2px]"
        style={{ outlineColor: theme.gold }}
      >
        {/* Gold Corner Photo Mounts */}
        <GoldPhotoCorner corner="tl" theme={theme} />
        <GoldPhotoCorner corner="tr" theme={theme} />
        <GoldPhotoCorner corner="bl" theme={theme} />
        <GoldPhotoCorner corner="br" theme={theme} />

        <div
          className="relative w-full h-full overflow-hidden rounded-[2px] border shadow-[0_3px_10px_rgba(32,24,14,0.16)]"
          style={{ borderColor: `${theme.gold}73`, backgroundColor: theme.parchment }}
        >
          {imageContent}
          <span
            className="pointer-events-none absolute bottom-1.5 right-1.5 w-6 h-6 rounded-full border flex items-center justify-center opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity"
            style={{
              backgroundColor: `${theme.primary}CC`,
              borderColor: `${theme.goldLight}A6`,
              color: theme.onPrimaryText,
            }}
          >
            <Expand className="w-3 h-3" aria-hidden="true" />
          </span>
        </div>
      </button>
    );
  }

  if (variant === 'polaroid') {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-label={`Open photo ${memory.number}: ${memory.title}`}
        className={`group relative block w-full text-left cursor-pointer border rounded-[3px] transition-all duration-300 hover:-translate-y-1 focus-visible:outline-2 focus-visible:outline-offset-4 ${
          compact ? 'p-2 pb-4' : 'p-2.5 sm:p-3 pb-5 sm:pb-6'
        }`}
        style={{
          backgroundColor: theme.ivorySoft,
          borderColor: theme.borderSubtle,
          boxShadow: `0 14px 28px -10px rgba(${theme.shadowRgb}, 0.22), 0 4px 10px rgba(${theme.shadowRgb}, 0.12)`,
          outlineColor: theme.gold,
        }}
      >
        {/* Delicate Gold Masking Tape Detail */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -top-2.5 left-1/2 -translate-x-1/2 w-12 h-4 border rotate-[-1.5deg] shadow-xs"
          style={{
            backgroundImage: `linear-gradient(90deg, ${theme.gold}8C, ${theme.goldHighlight}B3, ${theme.gold}8C)`,
            borderColor: `${theme.gold}66`,
          }}
        />

        <div
          className="relative w-full aspect-[3/4] overflow-hidden border"
          style={{ backgroundColor: theme.parchment, borderColor: theme.borderSubtle }}
        >
          {imageContent}
          <span
            className="pointer-events-none absolute top-2 left-2 px-2 py-0.5 rounded-full border font-ornament text-[9px] tracking-[0.18em]"
            style={{
              backgroundColor: `${theme.ivorySoft}E6`,
              borderColor: `${theme.gold}8C`,
              color: theme.headingInk,
            }}
          >
            {memory.number}
          </span>
          <span
            className="pointer-events-none absolute bottom-2 right-2 w-7 h-7 rounded-full border flex items-center justify-center opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity"
            style={{
              backgroundColor: `${theme.primary}CC`,
              borderColor: `${theme.goldLight}B3`,
              color: theme.onPrimaryText,
            }}
          >
            <Expand className="w-3.5 h-3.5" aria-hidden="true" />
          </span>
        </div>

        <div className="mt-2.5 sm:mt-3 px-0.5 text-center">
          <p className="font-script text-xl sm:text-2xl leading-tight" style={{ color: theme.headingInk }}>
            {memory.title}
          </p>
          <p
            className="mt-0.5 font-serif italic text-[11px] sm:text-xs leading-snug line-clamp-2"
            style={{ color: theme.mutedInk }}
          >
            {memory.caption}
          </p>
        </div>
      </button>
    );
  }

  // 'gold-frame' variant
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`Open framed memory ${memory.number}: ${memory.title}`}
      className="group relative block w-full text-left cursor-pointer p-[4px] rounded-[4px] transition-all duration-300 hover:-translate-y-1 focus-visible:outline-2 focus-visible:outline-offset-4"
      style={{
        backgroundImage: `linear-gradient(135deg, ${theme.goldHighlight}, ${theme.gold}, ${theme.goldDark})`,
        boxShadow: `0 14px 30px -10px rgba(${theme.shadowRgb}, 0.26), 0 4px 12px rgba(${theme.shadowRgb}, 0.18)`,
        outlineColor: theme.gold,
      }}
    >
      <div
        className="relative p-2 sm:p-2.5 pb-4 sm:pb-5 rounded-[2px] border"
        style={{ backgroundColor: theme.ivorySoft, borderColor: `${theme.goldDark}40` }}
      >
        <div
          className="relative w-full aspect-[3/4] overflow-hidden border"
          style={{ borderColor: `${theme.gold}73`, backgroundColor: theme.parchment }}
        >
          {imageContent}
          <span
            className="pointer-events-none absolute top-2 right-2 px-2 py-0.5 rounded-full border font-ornament text-[9px] tracking-[0.18em]"
            style={{
              backgroundColor: `${theme.primary}D9`,
              borderColor: `${theme.goldLight}A6`,
              color: theme.onPrimaryText,
            }}
          >
            {memory.number}
          </span>
          <span
            className="pointer-events-none absolute bottom-2 right-2 w-7 h-7 rounded-full border flex items-center justify-center opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity"
            style={{
              backgroundColor: `${theme.primary}CC`,
              borderColor: `${theme.goldLight}B3`,
              color: theme.onPrimaryText,
            }}
          >
            <Expand className="w-3.5 h-3.5" aria-hidden="true" />
          </span>
        </div>

        <div className="mt-2.5 px-1 text-center">
          <div className="flex items-center justify-center gap-1.5">
            <span className="h-px w-4" style={{ backgroundColor: `${theme.gold}8C` }} aria-hidden="true" />
            <span
              className="font-ornament text-[9px] tracking-[0.2em] uppercase"
              style={{ color: theme.goldDark }}
            >
              Memory {memory.number}
            </span>
            <span className="h-px w-4" style={{ backgroundColor: `${theme.gold}8C` }} aria-hidden="true" />
          </div>
          <p className="mt-0.5 font-script text-xl sm:text-2xl leading-tight" style={{ color: theme.headingInk }}>
            {memory.title}
          </p>
          <p
            className="mt-0.5 font-serif italic text-[11px] sm:text-xs leading-snug line-clamp-2"
            style={{ color: theme.mutedInk }}
          >
            {memory.caption}
          </p>
        </div>
      </div>
    </button>
  );
}
