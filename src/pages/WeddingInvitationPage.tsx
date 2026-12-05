import { useCallback, useEffect, useState, type ReactNode } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Link } from 'react-router-dom';
import { EnvelopeIntro } from '../components/EnvelopeIntro';
import { WeddingRingsSection } from '../components/WeddingRingsSection';
import { RoyalCountdownSection } from '../components/RoyalCountdownSection';
import { SaveOurDateSection } from '../components/SaveOurDateSection';
import { VenueEventSection } from '../components/VenueEventSection';
import { MemoryAlbum } from '../components/memory/MemoryAlbum';
import { WeddingAlbumGallerySection } from '../components/WeddingAlbumGallerySection';
import { WeddingVideoSection } from '../components/WeddingVideoSection';
import { MusicControl } from '../components/MusicControl';
import { ThemeSelector } from '../components/ThemeSelector';
import { WEDDING_CONFIG } from '../config/weddingConfig';
import { useWeddingTheme } from '../context/ThemeContext';
import {
  usePublicWeddingMedia,
  type PublicWeddingMediaState,
} from '../hooks/usePublicWeddingMedia';

gsap.registerPlugin(ScrollTrigger);

interface WeddingInvitationPageProps {
  guestName?: string | null;
  reservedGuestPortal?: ReactNode;
  jumpToGuestPortalSignal?: number;
  prefetchedMediaState?: PublicWeddingMediaState;
}

export function WeddingInvitationPage({
  guestName,
  reservedGuestPortal,
  jumpToGuestPortalSignal = 0,
  prefetchedMediaState,
}: WeddingInvitationPageProps) {
  const { theme } = useWeddingTheme();
  const internalMediaState = usePublicWeddingMedia(!prefetchedMediaState);
  const activeMediaState = prefetchedMediaState ?? internalMediaState;

  const [isOpened, setIsOpened] = useState(false);
  const [isCardSettled, setIsCardSettled] = useState(false);
  const [forceCompleteSignal, setForceCompleteSignal] = useState(0);
  const [pendingScrollToRings, setPendingScrollToRings] = useState(false);
  const [pendingScrollToGuestPortal, setPendingScrollToGuestPortal] = useState(false);
  const [musicAutoStartSignal, setMusicAutoStartSignal] = useState(0);

  // Lock vertical scrolling until the invitation is opened or intro is skipped
  useEffect(() => {
    if (!isOpened) {
      document.body.style.overflow = 'hidden';
      document.documentElement.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
      document.documentElement.style.overflow = '';
    }

    return () => {
      document.body.style.overflow = '';
      document.documentElement.style.overflow = '';
    };
  }, [isOpened]);

  const scrollToRingsSection = useCallback(() => {
    const target = document.getElementById('wedding-rings-section');
    if (!target) return;
    const pinSpacer = target.closest('.pin-spacer') as HTMLElement | null;
    const anchor = pinSpacer ?? target;
    const targetTop = anchor.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({
      top: targetTop,
      behavior: 'smooth',
    });
  }, []);

  const scrollToGuestPortal = useCallback(() => {
    const target = document.getElementById('guest-rsvp-portal');
    if (!target) return;
    const targetTop = target.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({
      top: targetTop,
      behavior: 'smooth',
    });
  }, []);

  useEffect(() => {
    if (jumpToGuestPortalSignal <= 0) return;
    setIsOpened(true);
    setIsCardSettled(true);
    setForceCompleteSignal((prev) => prev + 1);
    setPendingScrollToGuestPortal(true);
  }, [jumpToGuestPortalSignal]);

  useEffect(() => {
    if (!isOpened || !pendingScrollToGuestPortal) return;

    let raf2 = 0;
    const raf1 = requestAnimationFrame(() => {
      ScrollTrigger.refresh();
      raf2 = requestAnimationFrame(() => {
        scrollToGuestPortal();
        setPendingScrollToGuestPortal(false);
      });
    });

    return () => {
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
    };
  }, [isOpened, pendingScrollToGuestPortal, scrollToGuestPortal]);

  useEffect(() => {
    if (!isOpened || !pendingScrollToRings) return;

    let raf2 = 0;
    const raf1 = requestAnimationFrame(() => {
      ScrollTrigger.refresh();
      raf2 = requestAnimationFrame(() => {
        scrollToRingsSection();
        setPendingScrollToRings(false);
      });
    });

    return () => {
      cancelAnimationFrame(raf1);
      cancelAnimationFrame(raf2);
    };
  }, [isOpened, pendingScrollToRings, scrollToRingsSection]);

  const handleUserInteraction = useCallback(() => {
    setMusicAutoStartSignal((prev) => (prev === 0 ? 1 : prev));
  }, []);

  const handleOpen = useCallback(() => {
    setIsOpened(true);
  }, []);

  const handleCardSettled = useCallback(() => {
    setIsCardSettled(true);
  }, []);

  const handleSkipIntro = useCallback(() => {
    setIsOpened(true);
    setIsCardSettled(true);
    setForceCompleteSignal((prev) => prev + 1);
    setPendingScrollToRings(true);
  }, []);

  const handleBackToEnvelope = useCallback(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const hasExtraSectionsAfterMemories =
    activeMediaState.bundle.albumPhotos.length > 0 ||
    Boolean(activeMediaState.bundle.weddingVideo?.is_active);

  return (
    <main
      className={!isOpened ? 'h-dvh overflow-hidden' : 'min-h-dvh overflow-x-clip'}
      style={{ backgroundColor: theme.ivory }}
    >
      <EnvelopeIntro
        isOpened={isOpened}
        isCardSettled={isCardSettled}
        forceCompleteSignal={forceCompleteSignal}
        guestName={guestName}
        coverPhotoUrl={activeMediaState.bundle.coverPhoto?.file_url ?? null}
        coverPhotoCaption={activeMediaState.bundle.coverPhoto?.caption ?? null}
        onOpen={handleOpen}
        onCardSettled={handleCardSettled}
        onSkipIntro={handleSkipIntro}
        onScrollToRings={scrollToRingsSection}
        onUserInteraction={handleUserInteraction}
      />

      {isOpened && (
        <>
          <WeddingRingsSection onBackToEnvelope={handleBackToEnvelope} />
          <RoyalCountdownSection />
          <SaveOurDateSection />
          <VenueEventSection
            event={WEDDING_CONFIG.churchCeremony}
            nextSectionId={WEDDING_CONFIG.beachCelebration.id}
            nextSectionLabel="Wedding Celebration"
          />
          <VenueEventSection
            event={WEDDING_CONFIG.beachCelebration}
            nextSectionId="memory-album-section"
            nextSectionLabel="Our Journey of Love"
          />
          <MemoryAlbum
            memories={activeMediaState.memories}
            onBackToTop={
              reservedGuestPortal || hasExtraSectionsAfterMemories ? undefined : handleBackToEnvelope
            }
          />
          <WeddingAlbumGallerySection photos={activeMediaState.bundle.albumPhotos} />
          <WeddingVideoSection video={activeMediaState.bundle.weddingVideo} />
          {reservedGuestPortal}
          <footer className="pb-6 pt-1 text-center" style={{ backgroundColor: theme.ivory }}>
            <Link
              to="/admin/login"
              className="inline-block px-3 py-1.5 text-[11px] font-sans tracking-wide underline underline-offset-4 transition-colors"
              style={{ color: theme.mutedInk }}
            >
              Admin Login
            </Link>
          </footer>
        </>
      )}

      {isCardSettled && <ThemeSelector variant="floating" />}

      <MusicControl
        autoStartSignal={musicAutoStartSignal}
        musicConfig={activeMediaState.bundle.musicConfig}
      />
    </main>
  );
}
