import { BookOpen } from 'lucide-react';
import { useWeddingTheme } from '../../context/ThemeContext';
import type { WeddingTheme } from '../../config/themes';

interface AlbumCoverProps {
  isInteractive?: boolean;
  onOpen?: () => void;
  uid?: string;
}

function GoldFiligreeCoverCorner({
  position,
  theme,
}: {
  position: 'tl' | 'tr' | 'bl' | 'br';
  theme: WeddingTheme;
}) {
  const posClass =
    position === 'tl'
      ? 'top-2.5 left-2.5'
      : position === 'tr'
        ? 'top-2.5 right-2.5 -scale-x-100'
        : position === 'bl'
          ? 'bottom-2.5 left-2.5 -scale-y-100'
          : 'bottom-2.5 right-2.5 -scale-x-100 -scale-y-100';

  return (
    <svg
      viewBox="0 0 64 64"
      aria-hidden="true"
      className={`pointer-events-none absolute ${posClass} w-10 h-10 sm:w-12 sm:h-12`}
      style={{ color: theme.goldLight }}
    >
      {/* Metallic Gold L-Bracket Corner Plate */}
      <path
        d="M2,2 H40 C26,6 18,14 14,24 C8,28 4,34 2,40 Z"
        fill="url(#coverCornerMetal)"
        fillOpacity="0.32"
        stroke={theme.gold}
        strokeWidth="1.15"
      />
      {/* Embossed Gold Botanical Scroll */}
      <path
        d="M8,10 C18,10 24,14 28,22 M10,8 C10,18 14,24 22,28"
        fill="none"
        stroke={theme.goldHighlight}
        strokeWidth="0.95"
        strokeLinecap="round"
      />
      {/* White Jasmine Blossoms on Leather Corner */}
      <g transform="translate(15, 15)">
        {[0, 72, 144, 216, 288].map((deg) => (
          <ellipse
            key={deg}
            cx="0"
            cy="-3.6"
            rx="1.8"
            ry="3.2"
            fill={theme.ivorySoft}
            fillOpacity="0.94"
            stroke={theme.gold}
            strokeWidth="0.35"
            transform={`rotate(${deg})`}
          />
        ))}
        <circle cx="0" cy="0" r="1.4" fill={theme.gold} />
      </g>
      <defs>
        <linearGradient id="coverCornerMetal" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={theme.goldHighlight} />
          <stop offset="55%" stopColor={theme.gold} />
          <stop offset="100%" stopColor={theme.goldDark} />
        </linearGradient>
      </defs>
    </svg>
  );
}

export function AlbumCover({ isInteractive = true, onOpen, uid = 'albumCover' }: AlbumCoverProps) {
  const { theme } = useWeddingTheme();

  return (
    <div className="relative w-full h-full preserve-3d">
      {/* FRONT COVER FACE: Embossed Themed Leather */}
      <div
        className="backface-hidden absolute inset-0 rounded-r-[10px] rounded-l-[4px] overflow-hidden border"
        style={{
          borderColor: `${theme.gold}B3`,
          backgroundColor: theme.primary,
          boxShadow: `0 24px 48px -14px rgba(${theme.shadowRgb}, 0.52), 0 8px 20px rgba(${theme.shadowRgb}, 0.22), inset 0 1px 0 rgba(245, 227, 173, 0.4)`,
          backgroundImage: `
            radial-gradient(ellipse 90% 80% at 52% 40%, ${theme.primaryHighlight}B8 0%, ${theme.primary}F5 56%, ${theme.primaryDeep}FC 100%),
            radial-gradient(circle at 20% 25%, rgba(255, 249, 239, 0.04) 0.7px, transparent 0.7px),
            radial-gradient(circle at 75% 75%, rgba(0, 0, 0, 0.16) 0.8px, transparent 0.8px)
          `,
          backgroundSize: '100% 100%, 7px 7px, 6px 6px',
        }}
      >
        {/* Realistic Raised Spine Binding Ribbing */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-0 w-5 sm:w-6 border-r shadow-[inset_-2px_0_6px_rgba(0,0,0,0.45)]"
          style={{
            borderColor: `${theme.gold}66`,
            backgroundImage: `linear-gradient(90deg, ${theme.primaryDeep} 0%, ${theme.primaryMid}E6 50%, ${theme.primaryDeep} 100%)`,
          }}
        >
          {[18, 38, 62, 82].map((pct) => (
            <span
              key={pct}
              style={{
                top: `${pct}%`,
                backgroundImage: `linear-gradient(90deg, ${theme.goldDark}, ${theme.goldHighlight}, ${theme.goldDark})`,
              }}
              className="absolute inset-x-0.5 h-[2px] opacity-65 rounded-full"
            />
          ))}
        </div>

        {/* Fine Gold Botanical Engraved Frame */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-3.5 left-7 sm:left-8 rounded-[6px] border"
          style={{
            borderColor: `${theme.gold}A6`,
            boxShadow: `inset 0 0 0 3px rgba(${theme.shadowRgb}, 0.5), inset 0 0 0 4px rgba(230, 206, 140, 0.3)`,
          }}
        />

        {/* Delicate Embossed Botanical Vine Engraving SVG */}
        <svg
          viewBox="0 0 320 420"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 w-full h-full opacity-45"
        >
          <g fill="none" stroke={theme.goldLight} strokeWidth="0.9">
            <path d="M52,32 C105,22 215,22 284,32" />
            <path d="M52,388 C105,398 215,398 284,388" />
            <path d="M168,42 C148,50 144,60 168,68 C192,60 188,50 168,42 Z" />
            <path d="M168,378 C148,370 144,360 168,352 C192,360 188,370 168,378 Z" />
          </g>
          {/* Symmetrical Engraved Botanical Leaves */}
          <g fill={theme.gold} fillOpacity="0.22" stroke={theme.goldLight} strokeWidth="0.6">
            <path d="M134,56 C118,48 104,52 98,60 C110,66 124,64 134,56 Z" />
            <path d="M202,56 C218,48 232,52 238,60 C226,66 212,64 202,56 Z" />
            <path d="M134,364 C118,372 104,368 98,360 C110,354 124,356 134,364 Z" />
            <path d="M202,364 C218,372 232,368 238,360 C226,354 212,356 202,364 Z" />
          </g>
        </svg>

        {/* Gold Corner Plates + White Jasmine Florals */}
        <GoldFiligreeCoverCorner position="tl" theme={theme} />
        <GoldFiligreeCoverCorner position="tr" theme={theme} />
        <GoldFiligreeCoverCorner position="bl" theme={theme} />
        <GoldFiligreeCoverCorner position="br" theme={theme} />

        {/* Central Gold Crest & Interactive Prompt */}
        <div className="relative z-10 h-full pl-5 sm:pl-6 pr-3 py-8 flex flex-col items-center justify-between text-center">
          <p
            className="font-ornament text-[9px] sm:text-[10px] tracking-[0.28em] uppercase opacity-85"
            style={{ color: theme.goldLight }}
          >
            Wedding Keepsake
          </p>

          {/* Raised Antique-Gold J&A Monogram Medallion */}
          <div className="flex flex-col items-center">
            <div
              className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-full p-[2px]"
              style={{
                backgroundImage: `linear-gradient(135deg, ${theme.goldHighlight}, ${theme.gold}, ${theme.goldDark})`,
                boxShadow: `0 10px 24px rgba(${theme.shadowRgb}, 0.6), inset 0 1px 1px rgba(255, 249, 239, 0.5)`,
              }}
            >
              <div
                className="w-full h-full rounded-full border flex flex-col items-center justify-center"
                style={{
                  borderColor: `${theme.goldLight}73`,
                  backgroundImage: `linear-gradient(180deg, ${theme.primaryMid}, ${theme.primaryDeep})`,
                }}
              >
                <svg viewBox="0 0 100 100" aria-hidden="true" className="absolute inset-0 w-full h-full opacity-55">
                  <circle cx="50" cy="50" r="42" fill="none" stroke={theme.goldLight} strokeWidth="0.7" strokeDasharray="2 3" />
                </svg>
                <span
                  className="font-ornament text-xl sm:text-2xl tracking-[0.14em] drop-shadow-[0_1px_3px_rgba(0,0,0,0.45)]"
                  style={{ color: theme.goldHighlight }}
                >
                  J &amp; A
                </span>
                <span
                  className="mt-0.5 font-ornament text-[7px] sm:text-[8px] tracking-[0.24em] uppercase opacity-80"
                  style={{ color: theme.goldLight }}
                >
                  14 · 01 · 2027
                </span>
              </div>
            </div>

            <h3
              className="mt-4 sm:mt-5 font-script text-3xl sm:text-4xl drop-shadow-[0_2px_6px_rgba(8,24,16,0.55)] leading-tight px-2"
              style={{ color: theme.onPrimaryText }}
            >
              Our Journey of Love
            </h3>
            <div className="mt-1.5 flex items-center gap-2" aria-hidden="true">
              <span
                className="h-px w-8 opacity-75"
                style={{ backgroundImage: `linear-gradient(90deg, transparent, ${theme.goldLight})` }}
              />
              <span className="w-1.5 h-1.5 rotate-45" style={{ backgroundColor: theme.goldLight }} />
              <span
                className="h-px w-8 opacity-75"
                style={{ backgroundImage: `linear-gradient(270deg, transparent, ${theme.goldLight})` }}
              />
            </div>
          </div>

          {/* Interactive Tap Prompt */}
          {isInteractive ? (
            <button
              type="button"
              id={`${uid}-open-btn`}
              onClick={onOpen}
              className="group min-h-[44px] px-4 sm:px-5 py-2 rounded-full border font-ornament text-[10px] sm:text-[11px] font-semibold tracking-[0.12em] uppercase inline-flex items-center gap-2 cursor-pointer transition-transform hover:scale-[1.03] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-4"
              style={{
                backgroundImage: `linear-gradient(180deg, ${theme.goldHighlight}, ${theme.goldLight}, ${theme.gold})`,
                color: theme.headingInk,
                borderColor: `${theme.ivorySoft}BF`,
                boxShadow: `0 10px 22px rgba(${theme.shadowRgb}, 0.48), inset 0 1px 0 rgba(255, 255, 255, 0.65)`,
                outlineColor: theme.goldHighlight,
              }}
            >
              <BookOpen className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>Tap to Open Our Memories</span>
            </button>
          ) : (
            <span
              className="font-ornament text-[9px] tracking-[0.22em] uppercase opacity-75"
              style={{ color: theme.goldLight }}
            >
              Tap to Open
            </span>
          )}
        </div>
      </div>

      {/* BACK COVER LINING (Visible as front lid rotates open 180deg) */}
      <div
        aria-hidden="true"
        className="backface-hidden absolute inset-0 rounded-l-[10px] rounded-r-[4px] border overflow-hidden shadow-[inset_0_0_24px_rgba(120,98,62,0.16)]"
        style={{
          transform: 'rotateY(180deg)',
          borderColor: `${theme.gold}80`,
          backgroundColor: theme.parchment,
        }}
      >
        <div
          className="absolute inset-3 border rounded-[5px] flex flex-col items-center justify-center p-6 text-center"
          style={{ borderColor: `${theme.gold}66` }}
        >
          <span
            className="font-ornament text-[10px] tracking-[0.26em] uppercase"
            style={{ color: theme.goldDark }}
          >
            Ex Libris Amoris
          </span>
          <p className="mt-2 font-script text-3xl" style={{ color: theme.headingInk }}>
            Jackson &amp; Ancy
          </p>
          <p className="mt-1 font-serif italic text-xs" style={{ color: theme.mutedInk }}>
            Keepsakes from the heart
          </p>
        </div>
      </div>
    </div>
  );
}
