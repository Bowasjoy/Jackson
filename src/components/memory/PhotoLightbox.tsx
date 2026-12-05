import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import type { MemoryItem } from '../../data/memories';
import { useWeddingTheme } from '../../context/ThemeContext';

interface PhotoLightboxProps {
  memories: MemoryItem[];
  selectedIndex: number | null;
  onClose: () => void;
  onChangeIndex: (newIndex: number) => void;
}

export function PhotoLightbox({
  memories,
  selectedIndex,
  onClose,
  onChangeIndex,
}: PhotoLightboxProps) {
  const { theme } = useWeddingTheme();
  const modalRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const touchStartX = useRef<number | null>(null);
  const [imageFailed, setImageFailed] = useState(false);

  const isOpen = selectedIndex !== null && memories[selectedIndex] !== undefined;
  const activeMemory = isOpen ? memories[selectedIndex] : null;

  useEffect(() => {
    setImageFailed(false);
  }, [selectedIndex]);

  // Body scroll lock while Lightbox is active
  useEffect(() => {
    if (!isOpen) return;
    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = 'hidden';
    document.documentElement.style.overflow = 'hidden';

    return () => {
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
    };
  }, [isOpen]);

  // Smooth zoom-in animation on open
  useEffect(() => {
    if (!isOpen || !cardRef.current || !modalRef.current) return;
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const ctx = gsap.context(() => {
      gsap.fromTo(
        modalRef.current,
        { opacity: 0 },
        { opacity: 1, duration: 0.25, ease: 'power2.out' }
      );
      gsap.fromTo(
        cardRef.current,
        { opacity: 0, scale: 0.9, y: 14 },
        { opacity: 1, scale: 1, y: 0, duration: 0.34, ease: 'power3.out' }
      );
    });

    return () => ctx.revert();
  }, [isOpen]);

  // Keyboard Navigation (Escape, ArrowLeft, ArrowRight)
  useEffect(() => {
    if (!isOpen || selectedIndex === null) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        onChangeIndex((selectedIndex - 1 + memories.length) % memories.length);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        onChangeIndex((selectedIndex + 1) % memories.length);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, selectedIndex, memories.length, onClose, onChangeIndex]);

  if (!isOpen || !activeMemory || selectedIndex === null) return null;

  const handlePrev = () => {
    onChangeIndex((selectedIndex - 1 + memories.length) % memories.length);
  };

  const handleNext = () => {
    onChangeIndex((selectedIndex + 1) % memories.length);
  };

  return (
    <div
      ref={modalRef}
      role="dialog"
      aria-modal="true"
      aria-label={`${activeMemory.number} — ${activeMemory.title}`}
      className="fixed inset-0 z-[90] flex items-center justify-center p-3 sm:p-6 backdrop-blur-md"
      style={{ backgroundColor: `rgba(${theme.shadowRgb}, 0.88)` }}
      onClick={onClose}
      onTouchStart={(e) => {
        touchStartX.current = e.touches[0]?.clientX ?? null;
      }}
      onTouchEnd={(e) => {
        if (touchStartX.current === null) return;
        const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
        const delta = endX - touchStartX.current;
        touchStartX.current = null;
        if (Math.abs(delta) >= 44) {
          if (delta < 0) handleNext();
          else handlePrev();
        }
      }}
    >
      {/* Top Close Button */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onClose();
        }}
        aria-label="Close photo lightbox"
        className="fixed top-3.5 right-3.5 sm:top-6 sm:right-6 z-[95] min-w-[44px] min-h-[44px] rounded-full border flex items-center justify-center shadow-[0_8px_22px_rgba(0,0,0,0.4)] cursor-pointer transition-transform active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2"
        style={{
          backgroundColor: `${theme.primary}E6`,
          borderColor: `${theme.goldLight}BF`,
          color: theme.onPrimaryText,
          outlineColor: theme.goldHighlight,
        }}
      >
        <X className="w-5 h-5" aria-hidden="true" />
      </button>

      {/* Main Framed Photo Card */}
      <div
        ref={cardRef}
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-2xl border rounded-[8px] p-3 sm:p-5 shadow-[0_30px_70px_-14px_rgba(0,0,0,0.65),0_0_0_1px_rgba(245,227,173,0.28)] flex flex-col items-center"
        style={{
          backgroundColor: theme.ivorySoft,
          borderColor: `${theme.gold}BF`,
        }}
      >
        {/* Inner Archival Frame */}
        <div
          className="relative w-full overflow-hidden rounded-[4px] border flex items-center justify-center max-h-[62dvh] sm:max-h-[68dvh]"
          style={{
            borderColor: `${theme.gold}73`,
            backgroundColor: theme.parchment,
          }}
        >
          {imageFailed ? (
            <div
              className="w-full h-[320px] sm:h-[420px] flex flex-col items-center justify-center p-6 text-center"
              style={{
                backgroundImage: `linear-gradient(135deg, ${theme.ivorySoft}, ${theme.tintSoft})`,
              }}
            >
              <span className="font-ornament text-sm tracking-[0.24em]" style={{ color: theme.goldDark }}>
                J &amp; A
              </span>
              <p className="mt-2 font-script text-4xl" style={{ color: theme.headingInk }}>
                {activeMemory.title}
              </p>
            </div>
          ) : (
            <img
              src={activeMemory.image}
              alt={activeMemory.alt}
              referrerPolicy="no-referrer"
              onError={() => setImageFailed(true)}
              className="w-auto max-w-full max-h-[60dvh] sm:max-h-[66dvh] object-contain mx-auto select-none"
            />
          )}

          {/* Left / Right Overlay Controls on Desktop */}
          <button
            type="button"
            onClick={handlePrev}
            aria-label="Previous memory photo"
            className="hidden sm:flex absolute left-3 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] rounded-full border items-center justify-center shadow-lg cursor-pointer transition-transform active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2"
            style={{
              backgroundColor: `${theme.primary}CC`,
              borderColor: `${theme.goldLight}A6`,
              color: theme.onPrimaryText,
              outlineColor: theme.goldHighlight,
            }}
          >
            <ChevronLeft className="w-5 h-5" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={handleNext}
            aria-label="Next memory photo"
            className="hidden sm:flex absolute right-3 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] rounded-full border items-center justify-center shadow-lg cursor-pointer transition-transform active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2"
            style={{
              backgroundColor: `${theme.primary}CC`,
              borderColor: `${theme.goldLight}A6`,
              color: theme.onPrimaryText,
              outlineColor: theme.goldHighlight,
            }}
          >
            <ChevronRight className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Memory Title & Caption Footer */}
        <div className="w-full mt-3.5 sm:mt-4 px-1 text-center">
          <div className="flex items-center justify-center gap-2">
            <span className="h-px w-6" style={{ backgroundColor: `${theme.gold}99` }} aria-hidden="true" />
            <span
              className="font-ornament text-[10px] sm:text-xs tracking-[0.22em] uppercase"
              style={{ color: theme.goldDark }}
            >
              {activeMemory.number} / {String(memories.length).padStart(2, '0')}
            </span>
            <span className="h-px w-6" style={{ backgroundColor: `${theme.gold}99` }} aria-hidden="true" />
          </div>

          <h3 className="mt-1 font-script text-3xl sm:text-4xl leading-tight" style={{ color: theme.headingInk }}>
            {activeMemory.title}
          </h3>
          <p className="mt-1 font-serif italic text-sm sm:text-base" style={{ color: theme.mutedInk }}>
            {activeMemory.caption}
          </p>

          {/* Mobile Previous / Next Bar */}
          <div className="mt-4 flex sm:hidden items-center justify-center gap-4">
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Previous memory photo"
              className="min-h-[44px] min-w-[116px] px-4 rounded-full emerald-pill-btn text-xs font-ornament tracking-[0.14em] uppercase inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" style={{ color: theme.goldLight }} aria-hidden="true" />
              <span>Prev</span>
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label="Next memory photo"
              className="min-h-[44px] min-w-[116px] px-4 rounded-full emerald-pill-btn text-xs font-ornament tracking-[0.14em] uppercase inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <span>Next</span>
              <ChevronRight className="w-4 h-4" style={{ color: theme.goldLight }} aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
