import { useWeddingTheme } from '../context/ThemeContext';

interface CornerProps {
  position: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';
  size?: 'sm' | 'md' | 'lg';
  uid: string;
}

export function BotanicalCornerGarland({ position, size = 'md', uid }: CornerProps) {
  const { theme } = useWeddingTheme();
  const positionClass =
    position === 'top-left'
      ? 'top-0 left-0'
      : position === 'top-right'
        ? 'top-0 right-0 -scale-x-100'
        : position === 'bottom-left'
          ? 'bottom-0 left-0 -scale-y-100'
          : 'bottom-0 right-0 -scale-x-100 -scale-y-100';

  const sizeClass =
    size === 'sm'
      ? 'w-[110px] sm:w-[140px]'
      : size === 'lg'
        ? 'w-[152px] sm:w-[198px]'
        : 'w-[126px] sm:w-[164px]';

  return (
    <svg
      viewBox="0 0 210 210"
      aria-hidden="true"
      className={`pointer-events-none absolute ${positionClass} ${sizeClass} h-auto select-none`}
    >
      <defs>
        <radialGradient id={`${uid}-creamRose`} cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="52%" stopColor={theme.ivorySoft} />
          <stop offset="100%" stopColor={theme.borderSubtle} />
        </radialGradient>
        <radialGradient id={`${uid}-ivoryPetal`} cx="40%" cy="35%" r="68%">
          <stop offset="0%" stopColor="#FFFDF7" />
          <stop offset="65%" stopColor={theme.parchment} />
          <stop offset="100%" stopColor={theme.borderSubtle} />
        </radialGradient>
        <linearGradient id={`${uid}-sageLeaf`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={theme.botanicalLight} />
          <stop offset="52%" stopColor={theme.botanicalMid} />
          <stop offset="100%" stopColor={theme.botanicalDark} />
        </linearGradient>
        <linearGradient id={`${uid}-oliveLeaf`} x1="100%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={theme.botanicalLight} />
          <stop offset="55%" stopColor={theme.botanicalMid} />
          <stop offset="100%" stopColor={theme.botanicalDark} />
        </linearGradient>
      </defs>

      {/* Fine Antique-Gold Botanical Tendrils */}
      <g fill="none" stroke={theme.gold} strokeWidth="1.05" strokeOpacity="0.62" strokeLinecap="round">
        <path d="M4,18 C48,26 96,20 156,6" />
        <path d="M16,8 C22,64 16,118 8,174" />
        <path d="M36,24 C66,46 96,46 126,28" />
        <path d="M22,64 C44,88 52,114 40,140" />
      </g>

      {/* Natural Foliage & Eucalyptus Leaves */}
      <g stroke={theme.botanicalDark} strokeOpacity="0.35" strokeWidth="0.6">
        <path d="M56,14 C72,3 90,8 92,22 C76,27 64,24 56,14 Z" fill={`url(#${uid}-sageLeaf)`} />
        <path d="M104,16 C122,5 138,10 138,24 C122,28 110,25 104,16 Z" fill={`url(#${uid}-oliveLeaf)`} />
        <path d="M148,10 C162,4 176,10 174,20 C162,22 154,18 148,10 Z" fill={`url(#${uid}-sageLeaf)`} />
        <path d="M14,76 C3,92 8,110 22,112 C28,96 24,84 14,76 Z" fill={`url(#${uid}-oliveLeaf)`} />
        <path d="M12,126 C3,142 8,158 20,160 C26,146 22,134 12,126 Z" fill={`url(#${uid}-sageLeaf)`} />
        <path d="M46,44 C60,58 58,76 42,78 C36,64 38,52 46,44 Z" fill={`url(#${uid}-sageLeaf)`} />
        <path d="M32,102 C46,108 54,122 44,132 C34,126 28,114 32,102 Z" fill={`url(#${uid}-oliveLeaf)`} />
        <path d="M74,36 C88,42 94,56 86,64 C74,58 70,46 74,36 Z" fill={`url(#${uid}-sageLeaf)`} />
      </g>

      {/* Layered Cream Garden Rose */}
      <g transform="translate(32, 34)">
        <path
          d="M-22,-7 C-25,-20 -10,-28 2,-23 C14,-28 27,-15 22,-2 C27,11 15,25 2,22 C-11,26 -25,15 -22,2 C-24,-2 -23,-5 -22,-7 Z"
          fill={`url(#${uid}-creamRose)`}
        />
        <path
          d="M-14,-4 C-15,-14 -1,-18 8,-12 C16,-13 18,0 12,9 C14,16 1,18 -7,12 C-15,14 -17,3 -14,-4 Z"
          fill={`url(#${uid}-ivoryPetal)`}
          stroke="#FFFDF7"
          strokeWidth="0.85"
        />
        <path
          d="M-7,-2 C-7,-9 2,-11 7,-5 C10,1 6,9 -1,9 C-7,9 -9,3 -7,-2 Z"
          fill={theme.borderSubtle}
          fillOpacity="0.58"
          stroke="#FFFDF7"
          strokeWidth="0.75"
        />
        <circle cx="0" cy="1" r="2.6" fill={theme.gold} />
      </g>

      {/* Secondary Ivory Garden Blossom */}
      <g transform="translate(78, 26) scale(0.76)">
        <path
          d="M-19,-5 C-22,-17 -9,-24 2,-20 C12,-24 23,-13 19,-2 C23,9 13,22 2,19 C-9,22 -22,13 -19,2 Z"
          fill={`url(#${uid}-ivoryPetal)`}
        />
        <circle cx="0" cy="0" r="3" fill={theme.gold} />
      </g>

      {/* Five-Petal White Jasmine Sprays */}
      {[
        { x: 118, y: 20, s: 1.05 },
        { x: 154, y: 14, s: 0.8 },
        { x: 94, y: 48, s: 0.85 },
        { x: 22, y: 84, s: 1.0 },
        { x: 18, y: 138, s: 0.88 },
        { x: 46, y: 120, s: 0.72 },
      ].map((f, idx) => (
        <g key={idx} transform={`translate(${f.x}, ${f.y}) scale(${f.s})`}>
          {[0, 72, 144, 216, 288].map((deg) => (
            <ellipse
              key={deg}
              cx="0"
              cy="-6"
              rx="2.9"
              ry="5.4"
              fill="#FFFDF7"
              stroke={theme.borderSubtle}
              strokeWidth="0.5"
              transform={`rotate(${deg})`}
            />
          ))}
          <circle cx="0" cy="0" r="2.2" fill={theme.gold} />
        </g>
      ))}
    </svg>
  );
}

export function BotanicalHeadingSpray({ side }: { side: 'left' | 'right' }) {
  const { theme } = useWeddingTheme();
  return (
    <svg
      viewBox="0 0 86 28"
      aria-hidden="true"
      className={`w-11 sm:w-20 h-auto shrink-0 ${side === 'right' ? '-scale-x-100' : ''}`}
    >
      <path
        d="M82,14 Q52,15 10,14"
        fill="none"
        stroke={theme.goldDark}
        strokeOpacity="0.62"
        strokeWidth="0.95"
        strokeLinecap="round"
      />
      <g stroke={theme.botanicalDark} strokeWidth="0.35">
        <path d="M68,14 C64,7 55,6 50,12 C56,15 62,15 68,14 Z" fill={theme.botanicalDark} fillOpacity="0.82" />
        <path d="M62,15 C57,22 48,22 44,16 C50,13 56,13 62,15 Z" fill={theme.botanicalMid} />
        <path d="M46,14 C41,7 32,7 28,13 C34,15 40,15 46,14 Z" fill={theme.botanicalMid} fillOpacity="0.88" />
        <path d="M38,14 C33,21 25,21 21,15 C27,13 33,13 38,14 Z" fill={theme.botanicalLight} />
        <path d="M22,14 C17,9 9,10 6,14 C11,16 17,16 22,14 Z" fill={theme.botanicalMid} />
      </g>
      <circle cx="74" cy="14" r="2.3" fill="#FFFDF7" stroke={theme.gold} strokeWidth="0.6" />
      <circle cx="74" cy="14" r="0.9" fill={theme.goldLight} />
    </svg>
  );
}

export function GoldFiligreeScrollDivider({ className = '' }: { className?: string }) {
  const { theme } = useWeddingTheme();
  return (
    <div
      aria-hidden="true"
      className={`flex items-center justify-center gap-3 w-full max-w-2xl mx-auto px-4 ${className}`}
    >
      <svg viewBox="0 0 180 24" className="w-28 sm:w-44 h-4" style={{ color: theme.gold }}>
        <path
          d="M178,12 H44 C32,12 24,5 16,7 C10,9 12,17 19,16 C25,15 26,9 20,9"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.15"
          strokeLinecap="round"
        />
        <path
          d="M92,12 C84,7 74,7 68,12 C74,17 84,17 92,12 Z"
          fill={theme.goldLight}
          fillOpacity="0.45"
          stroke="currentColor"
          strokeWidth="0.9"
        />
      </svg>

      <svg viewBox="0 0 36 22" className="w-7 h-4 shrink-0" style={{ color: theme.gold }}>
        <path
          d="M18,2 L22,9 L31,11 L22,13 L18,20 L14,13 L5,11 L14,9 Z"
          fill={theme.goldLight}
          stroke={theme.goldDark}
          strokeWidth="0.9"
        />
        <circle cx="18" cy="11" r="2" fill="#FFFDF7" />
      </svg>

      <svg viewBox="0 0 180 24" className="w-28 sm:w-44 h-4 -scale-x-100" style={{ color: theme.gold }}>
        <path
          d="M178,12 H44 C32,12 24,5 16,7 C10,9 12,17 19,16 C25,15 26,9 20,9"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.15"
          strokeLinecap="round"
        />
        <path
          d="M92,12 C84,7 74,7 68,12 C74,17 84,17 92,12 Z"
          fill={theme.goldLight}
          fillOpacity="0.45"
          stroke="currentColor"
          strokeWidth="0.9"
        />
      </svg>
    </div>
  );
}

export function SageSilkRibbonWave() {
  const { theme } = useWeddingTheme();
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 z-[8] overflow-hidden"
    >
      <svg
        viewBox="0 0 1200 180"
        preserveAspectRatio="none"
        className="w-full h-[96px] sm:h-[136px] opacity-95"
      >
        <defs>
          <linearGradient id="sageRibbonGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={theme.botanicalMid} stopOpacity="0.12" />
            <stop offset="16%" stopColor={theme.botanicalMid} stopOpacity="0.82" />
            <stop offset="38%" stopColor={theme.botanicalLight} stopOpacity="0.9" />
            <stop offset="52%" stopColor={theme.botanicalMid} stopOpacity="0.88" />
            <stop offset="72%" stopColor={theme.botanicalLight} stopOpacity="0.92" />
            <stop offset="88%" stopColor={theme.botanicalMid} stopOpacity="0.78" />
            <stop offset="100%" stopColor={theme.botanicalDark} stopOpacity="0.1" />
          </linearGradient>
          <linearGradient id="sageRibbonHighlight" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0" />
            <stop offset="30%" stopColor={theme.ivorySoft} stopOpacity="0.52" />
            <stop offset="65%" stopColor="#FFF9EF" stopOpacity="0.48" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
          </linearGradient>
        </defs>

        <path
          d="M-20,96 C160,152 340,38 560,88 C740,128 960,42 1220,94 L1220,136 C960,82 740,168 560,126 C340,76 160,186 -20,132 Z"
          fill="url(#sageRibbonGrad)"
        />
        <path
          d="M-20,104 C170,154 350,48 565,94 C745,134 955,52 1220,102"
          fill="none"
          stroke="url(#sageRibbonHighlight)"
          strokeWidth="3.2"
        />
        <path
          d="M-20,97 C160,153 340,39 560,89 C740,129 960,43 1220,95"
          fill="none"
          stroke={theme.gold}
          strokeOpacity="0.5"
          strokeWidth="1.1"
        />
      </svg>
    </div>
  );
}
