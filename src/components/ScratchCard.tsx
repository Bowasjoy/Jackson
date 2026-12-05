import { useCallback, useEffect, useRef } from 'react';
import gsap from 'gsap';
import { useWeddingTheme } from '../context/ThemeContext';

interface ScratchCardProps {
  label: string;
  value: string;
  isRevealed: boolean;
  onReveal: () => void;
}

interface NormalizedSegment {
  x0: number;
  y0: number;
  x1: number | null;
  y1: number | null;
  brushRatio: number;
}

export function ScratchCard({ label, value, isRevealed, onReveal }: ScratchCardProps) {
  const { theme } = useWeddingTheme();
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sparkleRef = useRef<HTMLDivElement>(null);

  const isDrawingRef = useRef(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);
  const lastSampleTimeRef = useRef(0);
  const segmentsRef = useRef<NormalizedSegment[]>([]);
  const revealedRef = useRef(isRevealed);
  const lastSizeRef = useRef<{ width: number; height: number }>({ width: 0, height: 0 });
  const lastThemeIdRef = useRef<string>(theme.id);

  revealedRef.current = isRevealed;

  const paintFoilCoating = useCallback(
    (ctx: CanvasRenderingContext2D, width: number, height: number) => {
      ctx.globalCompositeOperation = 'source-over';
      ctx.clearRect(0, 0, width, height);

      // Brushed metallic gold scratch surface inside themed bezel
      const baseGrad = ctx.createLinearGradient(0, 0, width, height);
      baseGrad.addColorStop(0, theme.gold);
      baseGrad.addColorStop(0.28, theme.goldLight);
      baseGrad.addColorStop(0.54, theme.goldHighlight);
      baseGrad.addColorStop(0.78, theme.gold);
      baseGrad.addColorStop(1, theme.goldDark);
      ctx.fillStyle = baseGrad;
      ctx.fillRect(0, 0, width, height);

      // Organic brushed metal strokes matching the reference scratch foil texture
      ctx.lineWidth = 1.1;
      for (let y = 2; y < height; y += 3) {
        ctx.strokeStyle = y % 6 === 0 ? 'rgba(255, 251, 232, 0.22)' : 'rgba(104, 78, 26, 0.1)';
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y + (y % 2 === 0 ? 1.5 : -1.5));
        ctx.stroke();
      }

      const sheenGrad = ctx.createLinearGradient(0, height * 0.15, width, height * 0.85);
      sheenGrad.addColorStop(0, 'rgba(255, 252, 235, 0)');
      sheenGrad.addColorStop(0.45, 'rgba(255, 251, 230, 0.3)');
      sheenGrad.addColorStop(0.55, 'rgba(255, 251, 230, 0.3)');
      sheenGrad.addColorStop(1, 'rgba(255, 252, 235, 0)');
      ctx.fillStyle = sheenGrad;
      ctx.fillRect(0, 0, width, height);

      // Inner themed hairline frame & etched SCRATCH label
      ctx.strokeStyle = theme.headingInk;
      ctx.globalAlpha = 0.3;
      ctx.lineWidth = 1;
      ctx.strokeRect(5.5, 5.5, Math.max(0, width - 11), Math.max(0, height - 11));
      ctx.globalAlpha = 1;

      const cx = width / 2;
      const cy = height / 2;

      ctx.fillStyle = theme.headingInk;
      ctx.globalAlpha = 0.82;
      ctx.font = `600 ${Math.max(8, Math.round(width * 0.09))}px "Cinzel", Georgia, serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, cx, cy - 11);

      ctx.globalAlpha = 0.6;
      ctx.font = `600 ${Math.max(8, Math.round(width * 0.082))}px "DM Sans", sans-serif`;
      ctx.fillText('SCRATCH', cx, cy + 11);
      ctx.globalAlpha = 1;
    },
    [label, theme]
  );

  const replayStrokes = useCallback((ctx: CanvasRenderingContext2D, width: number, height: number) => {
    if (segmentsRef.current.length === 0) return;
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.fillStyle = 'rgba(0,0,0,1)';
    ctx.strokeStyle = 'rgba(0,0,0,1)';

    for (const seg of segmentsRef.current) {
      const brush = Math.max(20, Math.min(28, width * seg.brushRatio));
      const x0 = seg.x0 * width;
      const y0 = seg.y0 * height;
      if (seg.x1 === null || seg.y1 === null) {
        ctx.beginPath();
        ctx.arc(x0, y0, brush / 2, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.lineWidth = brush;
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(seg.x1 * width, seg.y1 * height);
        ctx.stroke();
      }
    }
    ctx.restore();
  }, []);

  const initOrResizeCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container || revealedRef.current) return;

    const rect = container.getBoundingClientRect();
    const width = Math.max(1, Math.round(rect.width));
    const height = Math.max(1, Math.round(rect.height));

    if (
      lastThemeIdRef.current === theme.id &&
      Math.abs(width - lastSizeRef.current.width) < 1 &&
      Math.abs(height - lastSizeRef.current.height) < 1
    ) {
      return;
    }

    lastThemeIdRef.current = theme.id;
    lastSizeRef.current = { width, height };
    const dpr = Math.min(window.devicePixelRatio || 1, 3);

    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);

    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    paintFoilCoating(ctx, width, height);
    replayStrokes(ctx, width, height);
  }, [paintFoilCoating, replayStrokes, theme.id]);

  useEffect(() => {
    initOrResizeCanvas();
    const container = containerRef.current;
    if (!container) return;

    const observer = new ResizeObserver(() => {
      initOrResizeCanvas();
    });
    observer.observe(container);

    return () => {
      observer.disconnect();
    };
  }, [initOrResizeCanvas]);

  useEffect(() => {
    if (!isRevealed) return;
    const canvas = canvasRef.current;
    const sparkle = sparkleRef.current;
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (canvas) {
      gsap.to(canvas, {
        opacity: 0,
        duration: prefersReducedMotion ? 0.05 : 0.45,
        ease: 'power2.out',
        onComplete: () => {
          canvas.style.pointerEvents = 'none';
        },
      });
    }

    if (sparkle) {
      if (prefersReducedMotion) {
        gsap.set(sparkle, { opacity: 1, scale: 1 });
      } else {
        gsap.fromTo(
          sparkle,
          { opacity: 0, scale: 0.4, rotate: -25 },
          { opacity: 1, scale: 1, rotate: 0, duration: 0.5, ease: 'back.out(1.7)' }
        );
      }
    }
  }, [isRevealed]);

  // Automatic full reveal after approximately 55% scratched
  const checkScratchedCoverage = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || revealedRef.current) return;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx || canvas.width === 0 || canvas.height === 0) return;

    const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const step = 6;
    let totalSampled = 0;
    let clearedSampled = 0;

    for (let y = 0; y < canvas.height; y += step) {
      const rowOffset = y * canvas.width;
      for (let x = 0; x < canvas.width; x += step) {
        const alpha = data[(rowOffset + x) * 4 + 3];
        totalSampled++;
        if (alpha < 128) {
          clearedSampled++;
        }
      }
    }

    if (totalSampled > 0 && clearedSampled / totalSampled >= 0.55) {
      revealedRef.current = true;
      onReveal();
    }
  }, [onReveal]);

  const getLocalPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      width: rect.width,
      height: rect.height,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (revealedRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const pt = getLocalPoint(e);
    if (!pt) return;

    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic capture failures
    }

    isDrawingRef.current = true;
    lastPointRef.current = { x: pt.x, y: pt.y };

    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    const brushRatio = 0.24;
    const brush = Math.max(20, Math.min(28, pt.width * brushRatio));

    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = 'rgba(0,0,0,1)';
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, brush / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    segmentsRef.current.push({
      x0: pt.x / pt.width,
      y0: pt.y / pt.height,
      x1: null,
      y1: null,
      brushRatio,
    });
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current || revealedRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const pt = getLocalPoint(e);
    const prev = lastPointRef.current;
    if (!pt || !prev) return;

    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    const brushRatio = 0.24;
    const brush = Math.max(20, Math.min(28, pt.width * brushRatio));

    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = brush;
    ctx.strokeStyle = 'rgba(0,0,0,1)';
    ctx.beginPath();
    ctx.moveTo(prev.x, prev.y);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
    ctx.restore();

    segmentsRef.current.push({
      x0: prev.x / pt.width,
      y0: prev.y / pt.height,
      x1: pt.x / pt.width,
      y1: pt.y / pt.height,
      brushRatio,
    });

    lastPointRef.current = { x: pt.x, y: pt.y };

    const now = performance.now();
    if (now - lastSampleTimeRef.current >= 100) {
      lastSampleTimeRef.current = now;
      checkScratchedCoverage();
    }
  };

  const finishStroke = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    lastPointRef.current = null;

    const canvas = canvasRef.current;
    if (canvas) {
      try {
        if (canvas.hasPointerCapture(e.pointerId)) {
          canvas.releasePointerCapture(e.pointerId);
        }
      } catch {
        // Ignore capture release failures
      }
    }

    checkScratchedCoverage();
  };

  const isLongText = value.length > 4;

  return (
    <div className="flex flex-col items-center w-full select-none">
      {/* Themed Outer Bezel Frame with Gold Border */}
      <div
        className="w-full p-[6px] sm:p-2 rounded-xl border emerald-plaque-surface"
        style={{ borderColor: theme.gold }}
      >
        <div
          ref={containerRef}
          className="relative w-full h-[94px] sm:h-[124px] rounded-lg overflow-hidden border"
          style={{
            borderColor: `${theme.goldLight}99`,
            backgroundColor: theme.ivorySoft,
          }}
        >
          {/* Underneath Revealed Date Value */}
          <div
            className="absolute inset-0 flex flex-col items-center justify-center p-1.5 sm:p-3 text-center select-none"
            style={{
              background: `radial-gradient(circle at 50% 35%, ${theme.ivorySoft} 0%, ${theme.ivory} 68%, ${theme.parchment} 100%)`,
            }}
          >
            <span
              className="relative z-10 font-ornament text-[9px] sm:text-[11px] font-semibold tracking-[0.18em] mb-0.5 sm:mb-1 opacity-85"
              style={{ color: theme.headingInk }}
            >
              {label}
            </span>

            <span
              className={`relative z-10 font-serif font-bold leading-none whitespace-nowrap ${
                isLongText
                  ? 'text-[clamp(0.8rem,3.4vw,1.35rem)] tracking-[0.04em]'
                  : 'text-[clamp(1.35rem,5.5vw,2.3rem)]'
              }`}
              style={{ color: theme.headingInk }}
            >
              {value}
            </span>

            <div
              ref={sparkleRef}
              aria-hidden="true"
              className="pointer-events-none absolute top-1.5 right-1.5 w-3 h-3 sm:w-3.5 sm:h-3.5 opacity-0"
              style={{ color: theme.gold }}
            >
              <svg viewBox="0 0 24 24" className="w-full h-full">
                <path
                  fill="currentColor"
                  d="M12 1 L14.2 9.8 L23 12 L14.2 14.2 L12 23 L9.8 14.2 L1 12 L9.8 9.8 Z"
                />
              </svg>
            </div>
          </div>

          {/* Interactive Metallic Gold Canvas Scratch Coating */}
          <canvas
            ref={canvasRef}
            aria-label={`${label} golden scratch foil`}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={finishStroke}
            onPointerCancel={finishStroke}
            className="absolute inset-0 z-20 w-full h-full block touch-none cursor-grab active:cursor-grabbing"
          />
        </div>
      </div>

      {/* Accessible Tap-to-Reveal Alternative */}
      <button
        type="button"
        onClick={() => {
          if (!isRevealed) onReveal();
        }}
        disabled={isRevealed}
        aria-label={`Reveal ${label.toLowerCase()} date`}
        className={`mt-1 min-h-[44px] px-2 py-1 text-[11px] sm:text-xs font-medium transition-opacity whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 rounded-md ${
          isRevealed
            ? 'opacity-60 cursor-default'
            : 'hover:opacity-80 underline underline-offset-4 cursor-pointer'
        }`}
        style={{
          color: isRevealed ? theme.mutedInk : theme.headingInk,
          textDecorationColor: isRevealed ? undefined : `${theme.gold}B3`,
          outlineColor: theme.primary,
        }}
      >
        {isRevealed ? 'Revealed' : 'Tap to reveal'}
      </button>
    </div>
  );
}
