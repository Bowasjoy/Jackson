import { useCallback, useEffect } from 'react';
import { Film } from 'lucide-react';
import { sanitizeSafeMediaUrl } from '../lib/mediaCompression';
import { useWeddingTheme } from '../context/ThemeContext';
import type { WeddingMediaRecord } from '../types/database';
import {
  BotanicalHeadingSpray,
  GoldFiligreeScrollDivider,
} from './BotanicalOrnaments';

interface WeddingVideoSectionProps {
  video: WeddingMediaRecord | null;
}

export function WeddingVideoSection({ video }: WeddingVideoSectionProps) {
  const { theme } = useWeddingTheme();

  const dispatchVideoState = useCallback((active: boolean) => {
    window.dispatchEvent(
      new CustomEvent('wedding-video-playback', {
        detail: { active },
      })
    );
  }, []);

  useEffect(() => {
    return () => {
      dispatchVideoState(false);
    };
  }, [dispatchVideoState]);

  if (!video || !video.is_active) return null;

  const safeVideoUrl = sanitizeSafeMediaUrl(video.file_url);
  if (!safeVideoUrl) return null;

  return (
    <section
      id="wedding-video-section"
      aria-label="Wedding Celebration Film"
      className="ivory-parchment-section relative w-full px-4 sm:px-8 pt-6 pb-16 sm:pt-8 sm:pb-20 overflow-hidden"
    >
      <div className="relative z-10 max-w-3xl mx-auto">
        <GoldFiligreeScrollDivider className="mb-7 sm:mb-9" />

        <div className="text-center max-w-xl mx-auto px-2">
          <div className="flex items-center justify-center gap-2 sm:gap-4">
            <BotanicalHeadingSpray side="left" />
            <h2
              className="font-script text-4xl sm:text-5xl leading-none"
              style={{ color: theme.headingInk }}
            >
              Our Wedding Film
            </h2>
            <BotanicalHeadingSpray side="right" />
          </div>
          <p className="mt-2 font-serif italic text-sm sm:text-base" style={{ color: theme.mutedInk }}>
            {video.caption?.trim() || 'A glimpse of our story in motion — press play whenever you wish.'}
          </p>
        </div>

        <div
          className="mt-7 rounded-2xl p-2.5 sm:p-3.5 border"
          style={{
            backgroundImage: `linear-gradient(135deg, ${theme.primary}, ${theme.primaryMid}, ${theme.primaryDeep})`,
            borderColor: `${theme.gold}B3`,
            boxShadow: `0 20px 44px -14px rgba(${theme.shadowRgb}, 0.38)`,
          }}
        >
          <div
            className="rounded-xl overflow-hidden border bg-black"
            style={{ borderColor: `${theme.gold}66` }}
          >
            <video
              key={safeVideoUrl}
              src={safeVideoUrl}
              controls
              playsInline
              muted
              preload="metadata"
              onPlay={() => dispatchVideoState(true)}
              onPause={() => dispatchVideoState(false)}
              onEnded={() => dispatchVideoState(false)}
              className="w-full max-h-[520px] mx-auto block bg-black"
            >
              <track kind="captions" />
              Your browser does not support embedded MP4 playback.
            </video>
          </div>
          <div
            className="mt-2 px-2 flex items-center justify-center gap-2 text-[11px] font-ornament tracking-[0.16em] uppercase opacity-90"
            style={{ color: theme.goldLight }}
          >
            <Film className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Starts Muted · Tap Play to Watch</span>
          </div>
        </div>
      </div>
    </section>
  );
}
