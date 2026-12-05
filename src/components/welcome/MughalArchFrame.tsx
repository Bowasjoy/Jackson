import { useWeddingTheme } from '../../context/ThemeContext';
import { BotanicalCornerGarland } from '../BotanicalOrnaments';

interface MughalArchFrameProps {
  className?: string;
}

export function MughalArchFrame({ className = '' }: MughalArchFrameProps) {
  const { theme } = useWeddingTheme();

  return (
    <div className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`} aria-hidden="true">
      {/* Carved Warm-Ivory Scalloped Mughal Arch with Double-Line Antique-Gold Trim */}
      <svg
        viewBox="0 0 420 760"
        preserveAspectRatio="none"
        className="w-full h-full"
      >
        <defs>
          <linearGradient id="ivoryArchSpandrel" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={theme.ivorySoft} />
            <stop offset="55%" stopColor={theme.ivory} />
            <stop offset="100%" stopColor={theme.parchment} />
          </linearGradient>
          <linearGradient id="archGoldTrim" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={theme.goldHighlight} />
            <stop offset="35%" stopColor={theme.gold} />
            <stop offset="70%" stopColor={theme.goldDark} />
            <stop offset="100%" stopColor={theme.goldLight} />
          </linearGradient>
          <linearGradient id="ivoryColumnLeft" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={theme.borderSubtle} />
            <stop offset="40%" stopColor={theme.ivorySoft} />
            <stop offset="78%" stopColor={theme.parchment} />
            <stop offset="100%" stopColor={theme.gold} />
          </linearGradient>
          <linearGradient id="ivoryColumnRight" x1="100%" y1="0%" x2="0%" y2="0%">
            <stop offset="0%" stopColor={theme.borderSubtle} />
            <stop offset="40%" stopColor={theme.ivorySoft} />
            <stop offset="78%" stopColor={theme.parchment} />
            <stop offset="100%" stopColor={theme.gold} />
          </linearGradient>
        </defs>

        {/* Carved Ivory Marble Spandrels Framing Symmetrical 9-Cusped Mughal Scalloped Arch */}
        <path
          d="M0,0 H420 V760 H396 V206 C396,158 378,132 356,120 C346,98 328,82 308,78 C298,54 276,40 250,40 C238,26 224,20 210,16 C196,20 182,26 170,40 C144,40 122,54 112,78 C92,82 74,98 64,120 C42,132 24,158 24,206 V760 H0 Z"
          fill="url(#ivoryArchSpandrel)"
        />

        {/* Carved Relief Floral Arabesques in Upper Ivory Spandrels */}
        <g fill="none" stroke={theme.gold} strokeOpacity="0.42" strokeWidth="1.05">
          <path d="M16,26 C46,28 74,36 100,56" />
          <path d="M404,26 C374,28 346,36 320,56" />
          <path d="M22,68 C48,66 70,74 88,92" />
          <path d="M398,68 C372,66 350,74 332,92" />
          <circle cx="48" cy="48" r="10" />
          <circle cx="372" cy="48" r="10" />
          <circle cx="48" cy="48" r="4" />
          <circle cx="372" cy="48" r="4" />
        </g>

        {/* Carved Fluted Ivory Columns on Left & Right Edges */}
        <rect x="0" y="198" width="24" height="562" fill="url(#ivoryColumnLeft)" />
        <rect x="396" y="198" width="24" height="562" fill="url(#ivoryColumnRight)" />
        <g stroke={theme.goldDark} strokeOpacity="0.4" strokeWidth="0.9">
          <line x1="8" y1="208" x2="8" y2="760" />
          <line x1="15" y1="208" x2="15" y2="760" />
          <line x1="405" y1="208" x2="405" y2="760" />
          <line x1="412" y1="208" x2="412" y2="760" />
        </g>

        {/* Sculpted Column Capitals */}
        <rect x="2" y="192" width="26" height="8" rx="2" fill="url(#archGoldTrim)" />
        <rect x="392" y="192" width="26" height="8" rx="2" fill="url(#archGoldTrim)" />

        {/* Double-Line Antique Gold Scalloped Arch Borders */}
        <path
          d="M24,760 V206 C24,158 42,132 64,120 C74,98 92,82 112,78 C122,54 144,40 170,40 C182,26 196,20 210,16 C224,20 238,26 250,40 C276,40 298,54 308,78 C328,82 346,98 356,120 C378,132 396,158 396,206 V760"
          fill="none"
          stroke="url(#archGoldTrim)"
          strokeWidth="2.4"
        />

        <path
          d="M30,760 V210 C30,163 47,139 68,127 C78,106 95,91 114,87 C124,64 145,50 171,50 C183,36 197,30 210,26 C223,30 237,36 249,50 C275,50 296,64 306,87 C325,91 342,106 352,127 C373,139 390,163 390,210 V760"
          fill="none"
          stroke={theme.goldDark}
          strokeOpacity="0.58"
          strokeWidth="1"
        />

        {/* Top Crown Finial at Arch Apex */}
        <circle cx="210" cy="10" r="2.4" fill={theme.gold} />
        <path d="M210,2 L212.5,8 L210,11 L207.5,8 Z" fill="url(#archGoldTrim)" />
      </svg>

      {/* Lush White Jasmine, Cream Roses & Botanical Corners */}
      <BotanicalCornerGarland position="top-left" size="md" uid="archTopL" />
      <BotanicalCornerGarland position="top-right" size="md" uid="archTopR" />
      <BotanicalCornerGarland position="bottom-left" size="sm" uid="archBotL" />
      <BotanicalCornerGarland position="bottom-right" size="sm" uid="archBotR" />
    </div>
  );
}

