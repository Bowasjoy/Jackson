import { useMemo, useState } from 'react';
import { Expand } from 'lucide-react';
import type { MemoryItem } from '../data/memories';
import { sanitizeSafeMediaUrl } from '../lib/mediaCompression';
import { useWeddingTheme } from '../context/ThemeContext';
import type { WeddingMediaRecord } from '../types/database';
import {
  BotanicalCornerGarland,
  BotanicalHeadingSpray,
  GoldFiligreeScrollDivider,
} from './BotanicalOrnaments';
import { PhotoLightbox } from './memory/PhotoLightbox';

interface WeddingAlbumGallerySectionProps {
  photos: WeddingMediaRecord[];
}

export function WeddingAlbumGallerySection({ photos }: WeddingAlbumGallerySectionProps) {
  const { theme } = useWeddingTheme();
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  const validPhotos = useMemo(() => {
    return photos
      .filter((p) => p.is_active)
      .map((p) => ({
        record: p,
        safeUrl: sanitizeSafeMediaUrl(p.file_url),
      }))
      .filter((item): item is { record: WeddingMediaRecord; safeUrl: string } =>
        Boolean(item.safeUrl)
      );
  }, [photos]);

  const lightboxItems: MemoryItem[] = useMemo(
    () =>
      validPhotos.map((entry, idx) => ({
        id: entry.record.id,
        number: String(idx + 1).padStart(2, '0'),
        image: entry.safeUrl,
        title: entry.record.title?.trim() || `Wedding Album ${String(idx + 1).padStart(2, '0')}`,
        caption: entry.record.caption?.trim() || 'A cherished moment from our celebration.',
        alt: entry.record.caption?.trim() || `Jackson & Ancy wedding album photo ${idx + 1}`,
        frameStyle: idx % 2 === 0 ? 'gold-frame' : 'polaroid',
        wallSize: 'md',
        tiltDeg: 0,
        entrance: 'top',
      })),
    [validPhotos]
  );

  if (validPhotos.length === 0) return null;

  return (
    <section
      id="wedding-photo-album-section"
      aria-label="Wedding Photo Album"
      className="ivory-parchment-section relative w-full px-4 sm:px-8 pt-6 pb-16 sm:pt-10 sm:pb-20 overflow-hidden"
    >
      <BotanicalCornerGarland position="top-left" size="sm" uid="albumGalleryCornerTL" />
      <BotanicalCornerGarland position="top-right" size="sm" uid="albumGalleryCornerTR" />

      <div className="relative z-10 max-w-5xl mx-auto">
        <GoldFiligreeScrollDivider className="mb-7 sm:mb-10" />

        <div className="text-center max-w-2xl mx-auto px-2">
          <div className="flex items-center justify-center gap-2 sm:gap-4">
            <BotanicalHeadingSpray side="left" />
            <h2
              className="font-script text-4xl sm:text-5xl md:text-6xl leading-none"
              style={{ color: theme.headingInk }}
            >
              Wedding Photo Album
            </h2>
            <BotanicalHeadingSpray side="right" />
          </div>
          <p className="mt-2.5 sm:mt-3 font-serif italic text-sm sm:text-lg leading-relaxed" style={{ color: theme.mutedInk }}>
            Treasured portraits and joyful moments shared with those we love.
          </p>
        </div>

        <div className="mt-8 sm:mt-10 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
          {validPhotos.map((entry, idx) => (
            <button
              key={entry.record.id}
              type="button"
              onClick={() => setSelectedIndex(idx)}
              aria-label={
                entry.record.caption
                  ? `View wedding photo: ${entry.record.caption}`
                  : `View wedding album photo ${idx + 1}`
              }
              className="group relative text-left cursor-pointer rounded-xl border p-2 sm:p-2.5 hover:-translate-y-1 transition-all focus-visible:outline-2 focus-visible:outline-offset-2"
              style={{
                backgroundColor: theme.ivorySoft,
                borderColor: `${theme.gold}8C`,
                boxShadow: `0 14px 28px -12px rgba(${theme.shadowRgb}, 0.22)`,
                outlineColor: theme.gold,
              }}
            >
              <div
                className="relative w-full aspect-[3/4] overflow-hidden rounded-lg border"
                style={{ borderColor: theme.borderSubtle, backgroundColor: theme.parchment }}
              >
                <img
                  src={entry.safeUrl}
                  alt={entry.record.caption || `Wedding album photograph ${idx + 1}`}
                  loading="lazy"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-center transition-transform duration-500 group-hover:scale-[1.04]"
                />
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

              {entry.record.caption && (
                <p
                  className="mt-2 px-1 text-center font-serif italic text-xs sm:text-sm leading-snug line-clamp-2"
                  style={{ color: theme.mutedInk }}
                >
                  {entry.record.caption}
                </p>
              )}
            </button>
          ))}
        </div>
      </div>

      <PhotoLightbox
        memories={lightboxItems}
        selectedIndex={selectedIndex}
        onClose={() => setSelectedIndex(null)}
        onChangeIndex={setSelectedIndex}
      />
    </section>
  );
}
