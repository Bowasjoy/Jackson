import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { WEDDING_CONFIG } from '../../config/weddingConfig';

interface CoupleWalkingLayerProps {
  active: boolean;
}

export function CoupleWalkingLayer({ active }: CoupleWalkingLayerProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const journeyRef = useRef<HTMLDivElement>(null);
  const shadowRef = useRef<HTMLDivElement>(null);

  // Articulated couple limbs & garments
  const groomTorsoRef = useRef<SVGGElement>(null);
  const groomLeftLegRef = useRef<SVGGElement>(null);
  const groomRightLegRef = useRef<SVGGElement>(null);
  const groomLeftArmRef = useRef<SVGGElement>(null);

  const brideTorsoRef = useRef<SVGGElement>(null);
  const brideRightArmRef = useRef<SVGGElement>(null);
  const brideSkirtRef = useRef<SVGGElement>(null);
  const brideLeftStepRef = useRef<SVGGElement>(null);
  const brideRightStepRef = useRef<SVGGElement>(null);
  const brideVeilMainRef = useRef<SVGGElement>(null);
  const brideVeilTrainRef = useRef<SVGPathElement>(null);
  const claspedHandsRef = useRef<SVGGElement>(null);

  const [photoFailed, setPhotoFailed] = useState(false);
  const customPhotoSrc = WEDDING_CONFIG.welcomeScene.coupleArtwork.src;
  const useCustomPhoto = Boolean(customPhotoSrc && !photoFailed);

  useEffect(() => {
    if (!active) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) {
      gsap.set(journeyRef.current, { y: -12, scale: 0.94, opacity: 1 });
      return;
    }

    const ctx = gsap.context(() => {
      // 1. Continuous Slow Forward Journey Toward the Taj Mahal (seamless repeat)
      const walkJourney = gsap.timeline({ repeat: -1 });
      walkJourney
        .set(journeyRef.current, { y: 12, scale: 1, opacity: 0 })
        .to(
          journeyRef.current,
          { opacity: 1, duration: 1.5, ease: 'sine.out' },
          0
        )
        .to(
          journeyRef.current,
          {
            y: -44,
            scale: 0.78,
            duration: 14,
            ease: 'sine.inOut',
          },
          0
        )
        .to(
          journeyRef.current,
          { opacity: 0, duration: 1.6, ease: 'sine.in' },
          12.4
        );

      // Subtle ground shadow tightening in perspective
      gsap.fromTo(
        shadowRef.current,
        { scaleX: 1, opacity: 0.42 },
        {
          scaleX: 0.84,
          opacity: 0.28,
          duration: 14,
          repeat: -1,
          ease: 'sine.inOut',
        }
      );

      if (useCustomPhoto) {
        // Gentle natural walking cadence for replaceable photo cutout
        gsap.to(journeyRef.current, {
          rotation: 0.8,
          duration: 0.85,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
        });
        return;
      }

      // 2. Coordinated Limb, Skirt & Veil Walking Cycle (1.7s full left-right stride)
      const stepHalf = 0.85;

      // Groom alternating legs (back view stride: subtle step lift & slight foreshortening)
      gsap
        .timeline({ repeat: -1, yoyo: true })
        .fromTo(
          groomLeftLegRef.current,
          { y: 0, scaleY: 1, rotation: 0, transformOrigin: '50% 0%' },
          { y: -4.5, scaleY: 0.94, rotation: -1.8, duration: stepHalf, ease: 'sine.inOut' }
        );

      gsap
        .timeline({ repeat: -1, yoyo: true })
        .fromTo(
          groomRightLegRef.current,
          { y: -4.5, scaleY: 0.94, rotation: 1.8, transformOrigin: '50% 0%' },
          { y: 0, scaleY: 1, rotation: 0, duration: stepHalf, ease: 'sine.inOut' }
        );

      // Bride subtle footwear/hem alternating step underneath lehenga
      gsap
        .timeline({ repeat: -1, yoyo: true })
        .fromTo(
          brideLeftStepRef.current,
          { y: -3.5, scaleY: 0.95, transformOrigin: '50% 0%' },
          { y: 0.5, scaleY: 1.01, duration: stepHalf, ease: 'sine.inOut' }
        );

      gsap
        .timeline({ repeat: -1, yoyo: true })
        .fromTo(
          brideRightStepRef.current,
          { y: 0.5, scaleY: 1.01, transformOrigin: '50% 0%' },
          { y: -3.5, scaleY: 0.95, duration: stepHalf, ease: 'sine.inOut' }
        );

      // Natural outer arm swings (opposite phase to corresponding leg)
      gsap.fromTo(
        groomLeftArmRef.current,
        { rotation: -4.2, scaleY: 0.97, transformOrigin: '70% 8%' },
        {
          rotation: 4.5,
          scaleY: 1.02,
          duration: stepHalf,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
        }
      );

      gsap.fromTo(
        brideRightArmRef.current,
        { rotation: 4.4, scaleY: 1.02, transformOrigin: '30% 8%' },
        {
          rotation: -4.0,
          scaleY: 0.97,
          duration: stepHalf,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
        }
      );

      // Subtle weight transfer & vertical step cadence on upper bodies and clasped hands
      gsap.fromTo(
        [groomTorsoRef.current, brideTorsoRef.current],
        { y: 0, rotation: -0.7, transformOrigin: '50% 85%' },
        {
          y: -2.2,
          rotation: 0.7,
          duration: stepHalf,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
        }
      );

      gsap.fromTo(
        claspedHandsRef.current,
        { y: 0, x: -0.6 },
        {
          y: -2.4,
          x: 0.6,
          duration: stepHalf,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
        }
      );

      // Gentle bridal lehenga pleated hem sway
      gsap.fromTo(
        brideSkirtRef.current,
        { skewX: -1.4, scaleX: 0.99, transformOrigin: '50% 0%' },
        {
          skewX: 1.5,
          scaleX: 1.015,
          duration: stepHalf,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
        }
      );

      // Graceful flowing embroidered veil & trailing train motion
      gsap.fromTo(
        brideVeilMainRef.current,
        { skewX: -2.2, scaleY: 0.99, rotation: -1.2, transformOrigin: '50% 0%' },
        {
          skewX: 2.6,
          scaleY: 1.02,
          rotation: 1.6,
          duration: 1.65,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
        }
      );

      gsap.fromTo(
        brideVeilTrainRef.current,
        { skewX: 3.2, x: -2, transformOrigin: '50% 0%' },
        {
          skewX: -3.2,
          x: 2.4,
          duration: 2.1,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
        }
      );
    }, stageRef);

    return () => {
      ctx.revert();
    };
  }, [active, useCustomPhoto]);

  return (
    <div
      ref={stageRef}
      aria-label={WEDDING_CONFIG.welcomeScene.coupleArtwork.alt}
      className="pointer-events-none relative z-20 flex flex-col items-center justify-end w-[248px] sm:w-[286px] h-[286px] sm:h-[328px]"
    >
      <div
        ref={journeyRef}
        className="relative w-full h-full flex flex-col items-center justify-end will-change-transform"
      >
        {/* Ground Contact Shadow & Warm Polished Marble Reflection */}
        <div
          ref={shadowRef}
          className="absolute bottom-[3px] w-[178px] h-[22px] rounded-full blur-[5px]"
          style={{
            background:
              'radial-gradient(ellipse, rgba(75, 58, 32, 0.34) 0%, rgba(168, 134, 82, 0.14) 62%, transparent 100%)',
          }}
        />

        {useCustomPhoto ? (
          <img
            src={customPhotoSrc!}
            alt={WEDDING_CONFIG.welcomeScene.coupleArtwork.alt}
            referrerPolicy="no-referrer"
            onError={() => setPhotoFailed(true)}
            className="relative z-10 w-full h-full object-contain object-bottom drop-shadow-[0_10px_18px_rgba(75,58,32,0.22)]"
          />
        ) : (
          <svg
            viewBox="0 0 260 310"
            className="relative z-10 w-full h-full overflow-visible drop-shadow-[0_6px_14px_rgba(75,58,32,0.2)]"
          >
            <defs>
              {/* Ivory Sherwani & Silk Shading */}
              <linearGradient id="sherwaniSilk" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#DDD2C2" />
                <stop offset="30%" stopColor="#F8F2E8" />
                <stop offset="70%" stopColor="#FFFDF9" />
                <stop offset="100%" stopColor="#D7C7B2" />
              </linearGradient>
              <linearGradient id="sherwaniTrouser" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#CFC1AE" />
                <stop offset="50%" stopColor="#F3ECE0" />
                <stop offset="100%" stopColor="#C4B39D" />
              </linearGradient>

              {/* Champagne-Gold & Ivory Lehenga */}
              <linearGradient id="lehengaIvoryGold" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#FAF3E6" />
                <stop offset="42%" stopColor="#EAD6B4" />
                <stop offset="76%" stopColor="#D6B57C" />
                <stop offset="100%" stopColor="#B8904C" />
              </linearGradient>
              <linearGradient id="zardoziBorder" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#A67923" />
                <stop offset="35%" stopColor="#F4D87F" />
                <stop offset="65%" stopColor="#FFF3C6" />
                <stop offset="100%" stopColor="#B8882B" />
              </linearGradient>

              {/* Sheer Embroidered Bridal Veil */}
              <linearGradient id="sheerVeilGrad" x1="50%" y1="0%" x2="50%" y2="100%">
                <stop offset="0%" stopColor="#FFFDF7" stopOpacity="0.88" />
                <stop offset="45%" stopColor="#F9EFE0" stopOpacity="0.64" />
                <stop offset="85%" stopColor="#F2DFBE" stopOpacity="0.46" />
                <stop offset="100%" stopColor="#EAD0A0" stopOpacity="0.24" />
              </linearGradient>

              {/* Natural Hair & Skin */}
              <linearGradient id="darkHairGrad" x1="30%" y1="0%" x2="80%" y2="100%">
                <stop offset="0%" stopColor="#3B2923" />
                <stop offset="50%" stopColor="#201411" />
                <stop offset="100%" stopColor="#120A08" />
              </linearGradient>
              <linearGradient id="skinToneGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#C28D6B" />
                <stop offset="50%" stopColor="#D6A27E" />
                <stop offset="100%" stopColor="#B57E5C" />
              </linearGradient>
            </defs>

            {/* ==================== GROOM (LEFT, VIEWED FROM BEHIND) ==================== */}
            <g id="groom-figure">
              <g ref={groomLeftLegRef}>
                <path
                  d="M66,186 L80,186 C79,222 77,252 75,274 L65,274 C64,250 64,220 66,186 Z"
                  fill="url(#sherwaniTrouser)"
                />
                <path
                  d="M64,273 C64,270.5 75,270.5 76,274.5 L75,280.5 C71,282.5 63.5,281.5 63,277.5 Z"
                  fill="#7D561D"
                  stroke="#E8C66D"
                  strokeWidth="0.7"
                />
              </g>

              <g ref={groomRightLegRef}>
                <path
                  d="M84,186 L98,186 C97,222 96,252 95,274 L85,274 C84,250 84,220 84,186 Z"
                  fill="url(#sherwaniTrouser)"
                />
                <path
                  d="M84,273 C84,270.5 95,270.5 96,274.5 L95,280.5 C90.5,282.5 83.5,281.5 83,277.5 Z"
                  fill="#7D561D"
                  stroke="#E8C66D"
                  strokeWidth="0.7"
                />
              </g>

              <g ref={groomLeftArmRef}>
                <path
                  d="M57,80 C49,98 46,128 49,154 L58,155 C59,131 61,105 66,86 Z"
                  fill="url(#sherwaniSilk)"
                  stroke="#D9C8B2"
                  strokeWidth="0.55"
                />
                <rect x="48.5" y="149.5" width="9.5" height="3.8" rx="1" fill="url(#zardoziBorder)" />
                <path
                  d="M49,153.5 C48,159 50,164 53.5,164 C56.5,164 57.5,159 56.5,153.5 Z"
                  fill="url(#skinToneGrad)"
                />
              </g>

              <g ref={groomTorsoRef}>
                <path
                  d="M104,80 C110,104 114,132 117,155 L108,157 C104,134 100,108 97,86 Z"
                  fill="url(#sherwaniSilk)"
                />
                <rect
                  x="107.5"
                  y="151"
                  width="9"
                  height="3.8"
                  rx="1"
                  transform="rotate(-8 112 153)"
                  fill="url(#zardoziBorder)"
                />

                {/* Tailored Ivory Sherwani Coat with Subtle Zardozi Embroidery */}
                <path
                  d="M57,78 C67,70 97,70 106,78 L108,116 C106,129 106,142 108,156 L106,204 L83,204 L82,166 L81,204 L58,204 L56,156 C58,142 58,129 56,116 Z"
                  fill="url(#sherwaniSilk)"
                  stroke="#D6C4AD"
                  strokeWidth="0.65"
                />
                <path
                  d="M58,78 C67,71 97,71 105,78"
                  fill="none"
                  stroke="#FFE6AF"
                  strokeOpacity="0.7"
                  strokeWidth="1.2"
                  strokeLinecap="round"
                />
                {/* Vertical Gold & Sage-Embroidered Sherwani Back Panel & Hem Border */}
                <line x1="82" y1="74" x2="82" y2="168" stroke="#C5A45D" strokeOpacity="0.72" strokeWidth="1.2" />
                <path d="M68,84 Q82,91 96,84" fill="none" stroke="#A69554" strokeOpacity="0.58" strokeWidth="1" />
                <path d="M58,199 H81 M83,199 H106" stroke="url(#zardoziBorder)" strokeWidth="3.6" />
                <path d="M59,193 H80 M84,193 H105" stroke="#788B64" strokeOpacity="0.65" strokeWidth="1.1" strokeDasharray="2 2.2" />
                <path d="M64,84 C71,98 71,120 67,140" fill="none" stroke="#CDBEAA" strokeWidth="0.95" />
                <path d="M99,84 C92,98 92,120 96,140" fill="none" stroke="#CDBEAA" strokeWidth="0.95" />

                <path
                  d="M73,66 Q82,70 91,66 L92,74 Q82,77 72,74 Z"
                  fill="#F7F0E4"
                  stroke="url(#zardoziBorder)"
                  strokeWidth="1.3"
                />

                <rect x="75.5" y="55" width="13" height="13" rx="5" fill="url(#skinToneGrad)" />
                <ellipse cx="69" cy="49" rx="1.8" ry="3.6" fill="url(#skinToneGrad)" />
                <ellipse cx="95" cy="49" rx="1.8" ry="3.6" fill="url(#skinToneGrad)" />
                <path
                  d="M69,48 C68,35 74,31 82,31 C90,31 96,35 95,48 C94,54 90,59 86,60 L78,60 C74,59 70,54 69,48 Z"
                  fill="url(#darkHairGrad)"
                />
                <path
                  d="M73,36 C78,32.5 86,32.5 91,36"
                  fill="none"
                  stroke="#F7D599"
                  strokeOpacity="0.4"
                  strokeWidth="1.2"
                  strokeLinecap="round"
                />
                <path d="M74,44 C78,41 86,41 90,44" fill="none" stroke="#4D372E" strokeOpacity="0.55" strokeWidth="0.9" />
              </g>
            </g>

            {/* ==================== BRIDE (RIGHT, VIEWED FROM BEHIND) ==================== */}
            <g id="bride-figure">
              <g ref={brideLeftStepRef}>
                <ellipse cx="152" cy="279" rx="6.5" ry="3.4" fill="#C49A45" />
              </g>
              <g ref={brideRightStepRef}>
                <ellipse cx="176" cy="279" rx="6.5" ry="3.4" fill="#C49A45" />
              </g>

              {/* Flowing Ivory & Champagne-Gold Bridal Lehenga Skirt */}
              <g ref={brideSkirtRef}>
                <path
                  d="M144,142 L182,142 C199,192 210,242 216,276 C188,284 140,284 115,276 C123,238 134,190 144,142 Z"
                  fill="url(#lehengaIvoryGold)"
                  stroke="#BA924B"
                  strokeWidth="0.8"
                />
                <g stroke="#B89252" strokeOpacity="0.62" strokeWidth="1" fill="none">
                  <path d="M150,144 C144,192 136,238 130,275" />
                  <path d="M158,144 C156,192 153,240 150,279" />
                  <path d="M167,144 C170,192 174,240 176,279" />
                  <path d="M175,144 C184,192 195,238 201,274" />
                </g>
                <path
                  d="M117,265 C142,273 188,273 214,265 L216,276 C188,284 140,284 115,276 Z"
                  fill="url(#zardoziBorder)"
                />
                <path
                  d="M119,259 C144,267 186,267 212,259"
                  fill="none"
                  stroke="#FFF2BF"
                  strokeOpacity="0.85"
                  strokeWidth="1.1"
                  strokeDasharray="2 3"
                />
              </g>

              <g ref={brideRightArmRef}>
                <path
                  d="M180,92 C188,112 192,136 190,158 L182,158 C182,138 178,116 173,98 Z"
                  fill="url(#skinToneGrad)"
                />
                <path
                  d="M176,88 C182,91 186,98 187,106 L177,108 C175,101 173,96 172,92 Z"
                  fill="url(#lehengaIvoryGold)"
                  stroke="url(#zardoziBorder)"
                  strokeWidth="0.9"
                />
                <rect x="181.5" y="147" width="8.5" height="5" rx="1" fill="url(#zardoziBorder)" />
              </g>

              <g ref={brideTorsoRef}>
                <path
                  d="M144,92 C136,114 130,136 125,156 L133,158 C139,138 144,118 150,98 Z"
                  fill="url(#skinToneGrad)"
                />
                <path
                  d="M146,88 C140,91 136,98 136,106 L146,108 C148,101 149,96 149,92 Z"
                  fill="url(#lehengaIvoryGold)"
                  stroke="url(#zardoziBorder)"
                  strokeWidth="0.9"
                />
                <rect
                  x="125.5"
                  y="147"
                  width="8"
                  height="4.5"
                  rx="1"
                  transform="rotate(14 129 149)"
                  fill="url(#zardoziBorder)"
                />

                <path
                  d="M146,87 Q163,92 180,87 L177,134 Q163,137 149,134 Z"
                  fill="url(#lehengaIvoryGold)"
                  stroke="url(#zardoziBorder)"
                  strokeWidth="0.9"
                />
                <path d="M155,98 Q163,104 171,98" fill="none" stroke="url(#zardoziBorder)" strokeWidth="1" />
                <circle cx="163" cy="102" r="1.4" fill="#F5D982" />
                <rect x="144" y="136" width="38" height="6" rx="1.5" fill="url(#zardoziBorder)" />

                {/* Neck & Wavy Hair Flowing into Low Jasmine Chignon */}
                <rect x="157" y="70" width="12" height="17" rx="5" fill="url(#skinToneGrad)" />
                <path
                  d="M150,58 C150,43 176,43 176,58 C176,68 171,75 163,75 C155,75 150,68 150,58 Z"
                  fill="url(#darkHairGrad)"
                />
                <ellipse cx="163" cy="70" rx="9.2" ry="7.4" fill="#1C110E" />
                <path
                  d="M154,67 Q163,76 172,67"
                  fill="none"
                  stroke="#FFFDF9"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  strokeDasharray="1.4 3.0"
                />
                <circle cx="163" cy="60" r="1.7" fill="#F5DA82" />
              </g>

              {/* Long Sheer Embroidered Bridal Veil & Trailing Train */}
              <g ref={brideVeilMainRef}>
                <path
                  d="M160,61 C143,75 132,128 126,186 C122,228 125,266 135,285 C158,294 188,294 210,283 C218,260 208,216 198,174 C189,132 182,76 166,61 Z"
                  fill="url(#sheerVeilGrad)"
                  stroke="#EED089"
                  strokeOpacity="0.72"
                  strokeWidth="1"
                />
                <path
                  ref={brideVeilTrainRef}
                  d="M135,275 C133,288 144,298 173,299 C202,300 220,291 210,276"
                  fill="url(#sheerVeilGrad)"
                  stroke="#E5C270"
                  strokeOpacity="0.78"
                  strokeWidth="1.2"
                />
                <g fill="#FFF2C2" opacity="0.82">
                  <circle cx="152" cy="146" r="1.1" />
                  <circle cx="174" cy="162" r="1.1" />
                  <circle cx="144" cy="196" r="1.2" />
                  <circle cx="168" cy="214" r="1.1" />
                  <circle cx="186" cy="232" r="1.2" />
                  <circle cx="154" cy="248" r="1.1" />
                  <circle cx="180" cy="264" r="1.1" />
                </g>
              </g>
            </g>

            {/* ==================== CLASPED HANDS IN CENTER ==================== */}
            <g ref={claspedHandsRef}>
              <path
                d="M112,155 C115,152 122,152 126,155 C128,158 126,164 121,165 C116,166 111,161 112,155 Z"
                fill="url(#skinToneGrad)"
                stroke="#9E694A"
                strokeWidth="0.5"
              />
              <circle cx="120" cy="158" r="1.4" fill="#FBE396" />
            </g>
          </svg>
        )}
      </div>
    </div>
  );
}
