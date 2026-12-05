import { useCallback, useEffect, useState } from 'react';
import { ArrowDown, ArrowLeft } from 'lucide-react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { GuestRsvpPortal } from '../components/guest/GuestRsvpPortal';
import { useAdminAuth } from '../context/AdminAuthContext';
import { usePublicWeddingMedia } from '../hooks/usePublicWeddingMedia';
import { useWeddingTheme } from '../context/ThemeContext';
import {
  fetchAdminInvitationPreview,
  fetchPublicInvitationSummary,
} from '../lib/guestService';
import type {
  AdminInvitationPreviewResponse,
  PublicInvitationSummary,
} from '../types/database';
import { WeddingInvitationPage } from './WeddingInvitationPage';

export function PersonalInvitationPage() {
  const { token = '' } = useParams<{ token: string }>();
  const location = useLocation();
  const { isLoading: authLoading, session, isAdmin } = useAdminAuth();
  const { theme } = useWeddingTheme();
  const publicMediaState = usePublicWeddingMedia();

  const routeState = (location.state as { fromAdmin?: string; adminPreview?: boolean } | null) ?? null;
  const searchParams = new URLSearchParams(location.search);
  const requestedAdminPreview =
    Boolean(routeState?.adminPreview) ||
    Boolean(routeState?.fromAdmin) ||
    searchParams.get('preview') === 'admin';

  const isAuthenticatedAdmin = !authLoading && Boolean(session) && isAdmin;
  const [adminPreviewActive, setAdminPreviewActive] = useState<boolean>(requestedAdminPreview);
  const [jumpToGuestPortalSignal, setJumpToGuestPortalSignal] = useState(0);

  const [portalLoading, setPortalLoading] = useState<boolean>(true);
  const [portalError, setPortalError] = useState<string | null>(null);
  const [publicSummary, setPublicSummary] = useState<PublicInvitationSummary | null>(null);
  const [adminPreviewData, setAdminPreviewData] =
    useState<AdminInvitationPreviewResponse | null>(null);

  useEffect(() => {
    if (isAuthenticatedAdmin && requestedAdminPreview) {
      setAdminPreviewActive(true);
    } else if (!authLoading && !isAuthenticatedAdmin) {
      setAdminPreviewActive(false);
    }
  }, [authLoading, isAuthenticatedAdmin, requestedAdminPreview]);

  const loadInvitationRecord = useCallback(async () => {
    if (authLoading) return;

    const cleanToken = token.trim();
    if (!cleanToken) {
      setPublicSummary(null);
      setAdminPreviewData(null);
      setPortalError(null);
      setPortalLoading(false);
      return;
    }

    setPortalLoading(true);
    setPortalError(null);

    try {
      if (isAuthenticatedAdmin && adminPreviewActive) {
        const preview = await fetchAdminInvitationPreview(cleanToken);
        setAdminPreviewData(preview);
        setPublicSummary(null);
      } else {
        const summary = await fetchPublicInvitationSummary(cleanToken);
        setPublicSummary(summary);
        setAdminPreviewData(null);
      }
    } catch (err) {
      setPortalError(err instanceof Error ? err.message : 'Unable to load invitation.');
    } finally {
      setPortalLoading(false);
    }
  }, [authLoading, token, isAuthenticatedAdmin, adminPreviewActive]);

  useEffect(() => {
    void loadInvitationRecord();
  }, [loadInvitationRecord]);

  const resolvedGuestName = (() => {
    if (isAuthenticatedAdmin && adminPreviewActive) {
      return adminPreviewData?.status && adminPreviewData.status !== 'not_found'
        ? (adminPreviewData.guest_name ?? null)
        : null;
    }
    return publicSummary?.status === 'ok' || publicSummary?.status === 'expired'
      ? (publicSummary.guest_name ?? null)
      : null;
  })();

  const backTarget = routeState?.fromAdmin || '/admin/dashboard';
  const isAuthenticatedPreviewMode = isAuthenticatedAdmin && requestedAdminPreview;

  return (
    <div className="relative">
      {isAuthenticatedPreviewMode && (
        <div className="fixed top-2.5 left-3 sm:top-4 sm:left-5 z-50 flex flex-wrap items-center gap-2 max-w-[calc(100vw-130px)]">
          <Link
            to={backTarget}
            className="min-h-[40px] sm:min-h-[44px] px-3 sm:px-4 py-1.5 text-[11px] font-medium tracking-wide rounded-full shadow-md backdrop-blur-xs inline-flex items-center gap-1.5 transition-colors whitespace-nowrap emerald-pill-btn"
          >
            <ArrowLeft className="w-3.5 h-3.5 shrink-0" style={{ color: theme.goldLight }} aria-hidden="true" />
            <span>Back to Admin Dashboard</span>
          </Link>

          <button
            type="button"
            onClick={() => setJumpToGuestPortalSignal((prev) => prev + 1)}
            className="min-h-[40px] sm:min-h-[44px] px-3 py-1.5 text-[11px] font-medium tracking-wide rounded-full border shadow-md backdrop-blur-xs inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
            style={{
              color: theme.headingInk,
              backgroundColor: theme.ivorySoft,
              borderColor: theme.gold,
            }}
          >
            <ArrowDown className="w-3.5 h-3.5 shrink-0" style={{ color: theme.goldDark }} aria-hidden="true" />
            <span>Jump to RSVP</span>
          </button>
        </div>
      )}

      <WeddingInvitationPage
        guestName={resolvedGuestName}
        jumpToGuestPortalSignal={jumpToGuestPortalSignal}
        prefetchedMediaState={publicMediaState}
        reservedGuestPortal={
          <GuestRsvpPortal
            token={token}
            isAdminUser={isAuthenticatedAdmin}
            isAdminPreview={isAuthenticatedPreviewMode && adminPreviewActive}
            resolvedPassPhotoUrl={publicMediaState.bundle.resolvedPassPhotoUrl}
            passPhotoLoaded={publicMediaState.isLoaded}
            passPhotoMode={publicMediaState.bundle.passPhotoMode}
            prefetchedLoading={portalLoading}
            prefetchedError={portalError}
            prefetchedPublicSummary={publicSummary}
            prefetchedAdminPreview={adminPreviewData}
            onReloadPortal={() => void loadInvitationRecord()}
            onSwitchToPublicGuestView={
              isAuthenticatedPreviewMode ? () => setAdminPreviewActive(false) : undefined
            }
            onSwitchToAdminPreview={
              isAuthenticatedPreviewMode ? () => setAdminPreviewActive(true) : undefined
            }
          />
        }
      />
    </div>
  );
}
