export function KeralaChurchArtwork() {
  return (
    <div
      className="relative w-full max-w-[340px] sm:max-w-[380px] mx-auto select-none"
      style={{
        maskImage:
          'radial-gradient(ellipse 88% 82% at 50% 52%, black 56%, rgba(0,0,0,0.68) 78%, transparent 100%)',
        WebkitMaskImage:
          'radial-gradient(ellipse 88% 82% at 50% 52%, black 56%, rgba(0,0,0,0.68) 78%, transparent 100%)',
      }}
    >
      <svg
        viewBox="0 0 380 250"
        role="img"
        aria-label="Illustration of St. Sebastian Church in Gothuruth framed by Kerala palm trees"
        className="w-full h-auto"
      >
        <defs>
          <radialGradient id="churchSkySun" cx="52%" cy="32%" r="58%">
            <stop offset="0%" stopColor="#FFF7DC" />
            <stop offset="48%" stopColor="#F5E5C5" />
            <stop offset="100%" stopColor="#F9F6ED" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="churchCreamWall" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#E7DBC6" />
            <stop offset="32%" stopColor="#FAF4E8" />
            <stop offset="72%" stopColor="#F3E8D4" />
            <stop offset="100%" stopColor="#DCCBB0" />
          </linearGradient>
          <linearGradient id="churchRoofTile" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#B89B72" />
            <stop offset="100%" stopColor="#8B704D" />
          </linearGradient>
          <linearGradient id="palmFoliage" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#7C9063" />
            <stop offset="55%" stopColor="#4F6842" />
            <stop offset="100%" stopColor="#2D4327" />
          </linearGradient>
        </defs>

        {/* Warm Sunlit Sky Halo */}
        <rect x="0" y="0" width="380" height="250" fill="url(#churchSkySun)" />

        {/* Soft Distant Palm Silhouettes */}
        <g opacity="0.28" fill="#788B64">
          <ellipse cx="48" cy="186" rx="34" ry="20" />
          <ellipse cx="332" cy="184" rx="36" ry="22" />
        </g>

        {/* Left Swaying Kerala Coconut Palm */}
        <g>
          <path
            d="M46,214 Q52,154 62,102"
            fill="none"
            stroke="#7A6547"
            strokeWidth="5.2"
            strokeLinecap="round"
          />
          <g fill="url(#palmFoliage)">
            <path d="M62,102 C38,88 18,92 8,108 C26,102 44,102 62,102 Z" />
            <path d="M62,102 C36,104 16,120 14,138 C32,122 46,112 62,102 Z" />
            <path d="M62,102 C48,74 34,64 20,68 C36,78 48,88 62,102 Z" />
            <path d="M62,102 C78,74 96,70 108,82 C92,86 76,92 62,102 Z" />
            <path d="M62,102 C88,92 106,102 114,118 C96,108 80,104 62,102 Z" />
          </g>
        </g>

        {/* Right Pair of Kerala Coconut Palms */}
        <g>
          <path
            d="M326,214 Q320,152 308,92"
            fill="none"
            stroke="#7A6547"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <path
            d="M342,214 Q346,168 344,124"
            fill="none"
            stroke="#6E5A3E"
            strokeWidth="4"
            strokeLinecap="round"
          />
          <g fill="url(#palmFoliage)">
            <path d="M308,92 C282,78 264,84 254,98 C272,92 290,92 308,92 Z" />
            <path d="M308,92 C284,96 268,112 264,128 C280,114 294,104 308,92 Z" />
            <path d="M308,92 C296,66 282,58 268,62 C284,72 296,82 308,92 Z" />
            <path d="M308,92 C328,68 348,68 360,82 C342,84 324,88 308,92 Z" />
            <path d="M308,92 C336,92 354,106 360,122 C342,108 326,100 308,92 Z" />
            <path d="M344,124 C324,112 310,116 302,126 C318,122 332,122 344,124 Z" />
            <path d="M344,124 C362,112 374,116 378,130 C366,124 354,124 344,124 Z" />
          </g>
        </g>

        {/* St. Sebastian Church Cream Facade & Sanctuary Wings */}
        {/* Side Sanctuary Wings */}
        <rect x="86" y="138" width="46" height="74" fill="url(#churchCreamWall)" stroke="#C7B291" strokeWidth="0.9" />
        <rect x="248" y="138" width="46" height="74" fill="url(#churchCreamWall)" stroke="#C7B291" strokeWidth="0.9" />
        <polygon points="82,138 132,124 132,138" fill="url(#churchRoofTile)" />
        <polygon points="298,138 248,124 248,138" fill="url(#churchRoofTile)" />

        {/* Central Main Facade */}
        <rect x="128" y="102" width="124" height="110" fill="url(#churchCreamWall)" stroke="#C4AF8C" strokeWidth="1" />

        {/* Ornamental Baroque / Kerala Gable Pediment */}
        <path
          d="M126,102 L126,88 C144,88 156,74 166,58 C174,46 182,42 190,42 C198,42 206,46 214,58 C224,74 236,88 254,88 L254,102 Z"
          fill="url(#churchCreamWall)"
          stroke="#C2AA84"
          strokeWidth="1"
        />

        {/* Crown Cross Finial */}
        <g stroke="#B88E38" strokeWidth="2" strokeLinecap="round">
          <line x1="190" y1="20" x2="190" y2="42" />
          <line x1="181" y1="28" x2="199" y2="28" />
        </g>
        <circle cx="190" cy="42" r="2.2" fill="#D5AF52" />

        {/* Side Corner Turret Finials */}
        <g fill="#D5B885" stroke="#B4986B" strokeWidth="0.7">
          <rect x="126" y="76" width="8" height="14" />
          <polygon points="125,76 130,66 135,76" />
          <rect x="246" y="76" width="8" height="14" />
          <polygon points="245,76 250,66 255,76" />
          <rect x="86" y="128" width="7" height="11" />
          <polygon points="85,128 89.5,120 94,128" />
          <rect x="287" y="128" width="7" height="11" />
          <polygon points="286,128 290.5,120 295,128" />
        </g>

        {/* Decorative Horizontal Moldings & Pilasters */}
        <g stroke="#B99F76" strokeWidth="1.2">
          <line x1="126" y1="103" x2="254" y2="103" />
          <line x1="126" y1="146" x2="254" y2="146" />
          <line x1="158" y1="103" x2="158" y2="212" strokeOpacity="0.55" />
          <line x1="222" y1="103" x2="222" y2="212" strokeOpacity="0.55" />
        </g>

        {/* Upper Bell-Tower & Choir Loft Windows */}
        <g fill="#7A5A3A" stroke="#C5A45D" strokeWidth="0.9">
          <path d="M184,78 V68 A6,6 0 0 1 196,68 V78 Z" />
          <circle cx="190" cy="90" r="5" fill="#9E7E53" />
          <path d="M139,134 V119 A5,5 0 0 1 149,119 V134 Z" />
          <path d="M182,134 V117 A8,8 0 0 1 198,117 V134 Z" />
          <path d="M231,134 V119 A5,5 0 0 1 241,119 V134 Z" />
        </g>

        {/* Arched Entrance Doors (3 Main + 2 Side Wings) */}
        <g fill="#7B5330" stroke="#C9AA71" strokeWidth="1">
          <path d="M102,212 V176 A7,7 0 0 1 116,176 V212 Z" />
          <path d="M264,212 V176 A7,7 0 0 1 278,176 V212 Z" />
          <path d="M137,212 V174 A8,8 0 0 1 153,174 V212 Z" />
          <path d="M179,212 V166 A11,11 0 0 1 201,166 V212 Z" />
          <path d="M227,212 V174 A8,8 0 0 1 243,174 V212 Z" />
        </g>

        {/* Courtyard Steps & Soft Foreground Garden */}
        <rect x="76" y="212" width="228" height="7" rx="2" fill="#E6D7BE" />
        <rect x="64" y="219" width="252" height="7" rx="2" fill="#D9C5A5" />
        <path
          d="M30,226 Q190,220 350,226 L350,242 L30,242 Z"
          fill="#EDE2CF"
          fillOpacity="0.6"
        />
      </svg>
    </div>
  );
}

export function AzhikodeBeachArtwork() {
  return (
    <div
      className="relative w-full max-w-[360px] sm:max-w-[420px] mx-auto select-none"
      style={{
        maskImage:
          'radial-gradient(ellipse 84% 78% at 52% 50%, black 46%, rgba(0,0,0,0.68) 72%, transparent 98%)',
        WebkitMaskImage:
          'radial-gradient(ellipse 84% 78% at 52% 50%, black 46%, rgba(0,0,0,0.68) 72%, transparent 98%)',
      }}
    >
      <svg
        viewBox="0 0 400 245"
        role="img"
        aria-label="Illustration of Azhikode Beach sunset in Kerala with coconut palm trees and golden waves"
        className="w-full h-auto"
      >
        <defs>
          <linearGradient id="beachSunsetSky" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#F4E3C9" />
            <stop offset="32%" stopColor="#F5C07B" />
            <stop offset="68%" stopColor="#EA8E48" />
            <stop offset="100%" stopColor="#F6B96E" />
          </linearGradient>
          <radialGradient id="sunsetSunOrb" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFFDF0" />
            <stop offset="32%" stopColor="#FFE196" />
            <stop offset="68%" stopColor="#F59F47" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#EA8E48" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="arabianSeaGrad" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#A68262" />
            <stop offset="35%" stopColor="#657D7A" />
            <stop offset="72%" stopColor="#4F6B6F" />
            <stop offset="100%" stopColor="#7C8375" />
          </linearGradient>
          <linearGradient id="shoreSandGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#D7BFA0" />
            <stop offset="55%" stopColor="#C1A382" />
            <stop offset="100%" stopColor="#9A7E5E" />
          </linearGradient>
          <linearGradient id="sunPathWater" x1="50%" y1="0%" x2="50%" y2="100%">
            <stop offset="0%" stopColor="#FFF5C8" stopOpacity="0.95" />
            <stop offset="50%" stopColor="#F6BA63" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#E69B4A" stopOpacity="0.1" />
          </linearGradient>
        </defs>

        {/* Warm Golden-Orange Kerala Sunset Sky */}
        <rect x="0" y="0" width="400" height="140" fill="url(#beachSunsetSky)" />

        {/* Soft Glowing Sunset Clouds */}
        <g fill="#FFF2D6" fillOpacity="0.32">
          <ellipse cx="95" cy="48" rx="68" ry="11" />
          <ellipse cx="290" cy="42" rx="74" ry="12" />
          <ellipse cx="185" cy="72" rx="88" ry="10" />
        </g>

        {/* Setting Sun Halo & Disc */}
        <circle cx="204" cy="112" r="56" fill="url(#sunsetSunOrb)" />
        <circle cx="204" cy="116" r="14" fill="#FFF9DB" />

        {/* Arabian Sea Horizon */}
        <rect x="0" y="132" width="400" height="66" fill="url(#arabianSeaGrad)" />

        {/* Shimmering Sunset Water Reflection Path */}
        <polygon points="184,132 224,132 254,198 154,198" fill="url(#sunPathWater)" />
        <g stroke="#FFE59D" strokeOpacity="0.72" strokeLinecap="round">
          <line x1="186" y1="138" x2="222" y2="138" strokeWidth="1.8" />
          <line x1="178" y1="146" x2="230" y2="146" strokeWidth="2.1" />
          <line x1="170" y1="156" x2="236" y2="156" strokeWidth="1.9" />
          <line x1="164" y1="168" x2="242" y2="168" strokeWidth="2.2" />
          <line x1="168" y1="180" x2="234" y2="180" strokeWidth="1.6" />
        </g>

        {/* Gentle Seafoam Shoreline Waves */}
        <path
          d="M0,192 Q78,180 165,186 T320,174 L400,170 L400,245 L0,245 Z"
          fill="url(#shoreSandGrad)"
        />
        <path
          d="M0,191 Q84,179 166,185 T316,173 T400,169"
          fill="none"
          stroke="#FFF6E2"
          strokeOpacity="0.88"
          strokeWidth="2.4"
        />
        <path
          d="M14,174 Q94,166 172,171 T318,162"
          fill="none"
          stroke="#F7E8CC"
          strokeOpacity="0.52"
          strokeWidth="1.5"
        />

        {/* Silhouetted Leaning Coconut Palms Along Right Azhikode Coast */}
        <g>
          {/* Main Foreground Leaning Palm */}
          <path
            d="M366,232 Q342,148 292,58"
            fill="none"
            stroke="#3E3224"
            strokeWidth="7.2"
            strokeLinecap="round"
          />
          {/* Secondary Background Palm */}
          <path
            d="M388,236 Q374,162 354,88"
            fill="none"
            stroke="#524331"
            strokeWidth="5.2"
            strokeLinecap="round"
          />

          {/* Main Palm Fronds */}
          <g fill="#2F3B26">
            <path d="M292,58 C258,34 222,38 202,60 C230,52 262,52 292,58 Z" />
            <path d="M292,58 C248,60 218,80 206,108 C234,86 264,70 292,58 Z" />
            <path d="M292,58 C272,24 248,14 224,20 C248,30 272,44 292,58 Z" />
            <path d="M292,58 C310,20 338,16 362,32 C336,36 312,46 292,58 Z" />
            <path d="M292,58 C332,46 364,62 378,92 C350,72 322,64 292,58 Z" />
            <path d="M292,58 C326,72 346,98 348,128 C330,102 312,80 292,58 Z" />
          </g>

          {/* Secondary Palm Fronds */}
          <g fill="#455238" opacity="0.88">
            <path d="M354,88 C328,70 304,74 290,92 C312,86 334,86 354,88 Z" />
            <path d="M354,88 C336,92 316,108 308,128 C324,112 340,100 354,88 Z" />
            <path d="M354,88 C372,64 390,64 398,78 C382,78 368,82 354,88 Z" />
            <path d="M354,88 C378,86 394,102 398,122 C382,106 368,96 354,88 Z" />
          </g>
        </g>
      </svg>
    </div>
  );
}
