import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ClipboardEvent,
  type FormEvent,
  type KeyboardEvent,
} from 'react';
import {
  AlertTriangle,
  ArrowUp,
  CalendarX2,
  CheckCircle2,
  Church,
  Clock,
  CopyCheck,
  Edit3,
  Eye,
  HeartHandshake,
  KeyRound,
  Loader2,
  Lock,
  Minus,
  Plus,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Users,
  Utensils,
  XCircle,
} from 'lucide-react';
import { WEDDING_CONFIG } from '../../config/weddingConfig';
import { useWeddingTheme } from '../../context/ThemeContext';
import type { WeddingTheme } from '../../config/themes';
import {
  fetchAdminInvitationPreview,
  fetchPublicInvitationSummary,
  submitGuestRsvpResponse,
  verifyGuestInvitationPin,
} from '../../lib/guestService';
import { formatWeddingTimeDisplay } from '../../lib/timeFormat';
import type {
  AdminInvitationPreviewResponse,
  PassPhotoMode,
  PublicInvitationSummary,
  RsvpResponseRecord,
  SafeWeddingContext,
} from '../../types/database';
import {
  BotanicalCornerGarland,
  BotanicalHeadingSpray,
  GoldFiligreeScrollDivider,
} from '../BotanicalOrnaments';
import { ConfirmationTicket } from './ConfirmationTicket';

interface GuestRsvpPortalProps {
  token: string;
  isAdminUser: boolean;
  isAdminPreview: boolean;
  resolvedPassPhotoUrl?: string | null;
  passPhotoLoaded?: boolean;
  passPhotoMode?: PassPhotoMode;
  prefetchedLoading?: boolean;
  prefetchedError?: string | null;
  prefetchedPublicSummary?: PublicInvitationSummary | null;
  prefetchedAdminPreview?: AdminInvitationPreviewResponse | null;
  onReloadPortal?: () => void;
  onSwitchToPublicGuestView?: () => void;
  onSwitchToAdminPreview?: () => void;
}

function CountStepper({
  id,
  label,
  ageHint,
  value,
  maxAllowed,
  theme,
  onChange,
}: {
  id: string;
  label: string;
  ageHint: string;
  value: number;
  maxAllowed: number;
  theme: WeddingTheme;
  onChange: (next: number) => void;
}) {
  const decrement = () => onChange(Math.max(0, value - 1));
  const increment = () => onChange(Math.min(maxAllowed, value + 1));

  return (
    <div
      className="rounded-xl border p-3 flex items-center justify-between gap-2"
      style={{ backgroundColor: theme.ivorySoft, borderColor: theme.borderSubtle }}
    >
      <label htmlFor={id} className="text-left">
        <span className="block text-xs sm:text-sm font-semibold" style={{ color: theme.headingInk }}>
          {label}
        </span>
        <span className="block text-[11px]" style={{ color: theme.mutedInk }}>
          {ageHint}
        </span>
      </label>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={decrement}
          disabled={value <= 0}
          aria-label={`Decrease ${label}`}
          className="w-9 h-9 rounded-lg border flex items-center justify-center cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed hover:opacity-85"
          style={{
            borderColor: theme.borderSubtle,
            backgroundColor: theme.ivory,
            color: theme.headingInk,
          }}
        >
          <Minus className="w-3.5 h-3.5" aria-hidden="true" />
        </button>

        <input
          id={id}
          type="number"
          inputMode="numeric"
          min={0}
          max={maxAllowed}
          value={value}
          onChange={(e) => {
            const parsed = Number(e.target.value);
            if (!Number.isFinite(parsed) || parsed < 0) {
              onChange(0);
            } else {
              onChange(Math.min(maxAllowed, Math.floor(parsed)));
            }
          }}
          className="w-12 h-9 text-center rounded-lg border font-serif text-lg font-semibold tabular-nums focus:outline-none focus:ring-2"
          style={{
            borderColor: theme.borderSubtle,
            backgroundColor: theme.ivorySoft,
            color: theme.headingInk,
          }}
        />

        <button
          type="button"
          onClick={increment}
          disabled={value >= maxAllowed}
          aria-label={`Increase ${label}`}
          className="w-9 h-9 rounded-lg border flex items-center justify-center cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed hover:opacity-85"
          style={{
            borderColor: theme.borderSubtle,
            backgroundColor: theme.ivory,
            color: theme.headingInk,
          }}
        >
          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

function formatCountdown(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function GuestRsvpPortal({
  token,
  isAdminUser,
  isAdminPreview,
  resolvedPassPhotoUrl,
  passPhotoLoaded = false,
  passPhotoMode = 'default',
  prefetchedLoading,
  prefetchedError,
  prefetchedPublicSummary,
  prefetchedAdminPreview,
  onReloadPortal,
  onSwitchToPublicGuestView,
  onSwitchToAdminPreview,
}: GuestRsvpPortalProps) {
  const { theme } = useWeddingTheme();
  const isParentManaged = prefetchedLoading !== undefined;
  const [internalLoading, setInternalLoading] = useState(!isParentManaged);
  const [internalLoadError, setInternalLoadError] = useState<string | null>(null);
  const [internalPublicSummary, setInternalPublicSummary] =
    useState<PublicInvitationSummary | null>(null);
  const [internalAdminPreviewData, setInternalAdminPreviewData] =
    useState<AdminInvitationPreviewResponse | null>(null);

  const loading = isParentManaged ? Boolean(prefetchedLoading) : internalLoading;
  const loadError = isParentManaged ? (prefetchedError ?? null) : internalLoadError;
  const publicSummary = isParentManaged
    ? (prefetchedPublicSummary ?? null)
    : internalPublicSummary;
  const adminPreviewData = isParentManaged
    ? (prefetchedAdminPreview ?? null)
    : internalAdminPreviewData;

  // PIN verification state (sessionToken held strictly in memory)
  const [pinDigits, setPinDigits] = useState<string[]>(['', '', '', '', '', '']);
  const pinInputRefs = useRef<(HTMLInputElement | null)[]>([]);
  const [verifyingPin, setVerifyingPin] = useState(false);
  const [pinError, setPinError] = useState<string | null>(null);
  const [lockoutSeconds, setLockoutSeconds] = useState<number>(0);

  const [sessionToken, setSessionToken] = useState<string | null>(null);
  const [verifiedGuest, setVerifiedGuest] = useState<{
    guest_name: string;
    guest_side: string;
    max_guests: number;
    rsvp_closed: boolean;
    wedding: SafeWeddingContext;
  } | null>(null);
  const [savedRsvp, setSavedRsvp] = useState<RsvpResponseRecord | null>(null);
  const [isEditingRsvp, setIsEditingRsvp] = useState(false);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);

  // RSVP Form state
  const [attendance, setAttendance] = useState<'accepted' | 'declined'>('accepted');
  const [churchAdults, setChurchAdults] = useState(1);
  const [churchChildren, setChurchChildren] = useState(0);
  const [churchBabies, setChurchBabies] = useState(0);
  const [receptionAdults, setReceptionAdults] = useState(1);
  const [receptionChildren, setReceptionChildren] = useState(0);
  const [receptionBabies, setReceptionBabies] = useState(0);
  const [submittingRsvp, setSubmittingRsvp] = useState(false);
  const [rsvpError, setRsvpError] = useState<string | null>(null);

  const hydrateFormFromRsvp = useCallback((rsvp: RsvpResponseRecord | null, maxGuests: number) => {
    if (!rsvp) {
      setAttendance('accepted');
      const initialAdults = Math.min(2, Math.max(1, maxGuests));
      setChurchAdults(initialAdults);
      setChurchChildren(0);
      setChurchBabies(0);
      setReceptionAdults(initialAdults);
      setReceptionChildren(0);
      setReceptionBabies(0);
      return;
    }

    const normalized = rsvp.attendance?.trim().toLowerCase() === 'declined' ? 'declined' : 'accepted';
    setAttendance(normalized);
    if (normalized === 'declined') {
      setChurchAdults(0);
      setChurchChildren(0);
      setChurchBabies(0);
      setReceptionAdults(0);
      setReceptionChildren(0);
      setReceptionBabies(0);
    } else {
      setChurchAdults(rsvp.church_adults ?? 0);
      setChurchChildren(rsvp.church_children ?? 0);
      setChurchBabies(rsvp.church_babies ?? 0);
      setReceptionAdults(rsvp.reception_adults ?? 0);
      setReceptionChildren(rsvp.reception_children ?? 0);
      setReceptionBabies(rsvp.reception_babies ?? 0);
    }
  }, []);

  const loadPortal = useCallback(async () => {
    if (isParentManaged) {
      onReloadPortal?.();
      return;
    }

    setInternalLoading(true);
    setInternalLoadError(null);
    setPinError(null);
    setRsvpError(null);

    const cleanToken = token.trim();
    if (!cleanToken) {
      setInternalPublicSummary(null);
      setInternalAdminPreviewData(null);
      setInternalLoading(false);
      return;
    }

    try {
      if (isAdminPreview && isAdminUser) {
        const preview = await fetchAdminInvitationPreview(cleanToken);
        setInternalAdminPreviewData(preview);
        setInternalPublicSummary(null);
      } else {
        const summary = await fetchPublicInvitationSummary(cleanToken);
        setInternalPublicSummary(summary);
        setInternalAdminPreviewData(null);
      }
    } catch (err) {
      setInternalLoadError(err instanceof Error ? err.message : 'Unable to load invitation.');
    } finally {
      setInternalLoading(false);
    }
  }, [isParentManaged, onReloadPortal, token, isAdminPreview, isAdminUser]);

  useEffect(() => {
    setSessionToken(null);
    setVerifiedGuest(null);
    setSavedRsvp(null);
    setIsEditingRsvp(false);
    setSaveNotice(null);
    setPinDigits(['', '', '', '', '', '']);
    setLockoutSeconds(0);
    if (!isParentManaged) {
      void loadPortal();
    }
  }, [isParentManaged, loadPortal, token, isAdminPreview, isAdminUser]);

  // Countdown ticker for server-side rate-limit lockout
  useEffect(() => {
    if (lockoutSeconds <= 0) return;
    const timer = window.setInterval(() => {
      setLockoutSeconds((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [lockoutSeconds]);

  const activeData = isAdminPreview && isAdminUser ? adminPreviewData : publicSummary;
  const guestName = verifiedGuest?.guest_name ?? activeData?.guest_name ?? '';
  const maxGuests = verifiedGuest?.max_guests ?? activeData?.max_guests ?? 1;
  const baseWeddingCtx: SafeWeddingContext =
    verifiedGuest?.wedding ??
    activeData?.wedding ?? {
      groom_name: 'Jackson',
      bride_name: 'Ancy',
      wedding_date: WEDDING_CONFIG.shortDateLabel,
      church_name: WEDDING_CONFIG.churchCeremony.venueName,
      church_time: formatWeddingTimeDisplay(WEDDING_CONFIG.churchCeremony.timeDisplay, '3:00 PM'),
      reception_venue: WEDDING_CONFIG.beachCelebration.venueName,
      reception_time: formatWeddingTimeDisplay(
        WEDDING_CONFIG.beachCelebration.timeDisplay,
        '5:00 PM'
      ),
      couple_photo_url: null,
      rsvp_deadline: null,
      rsvp_enabled: true,
    };

  const effectivePassPhotoUrl = passPhotoLoaded
    ? passPhotoMode === 'use_cover' || passPhotoMode === 'custom'
      ? (resolvedPassPhotoUrl ?? null)
      : (resolvedPassPhotoUrl ?? baseWeddingCtx.couple_photo_url)
    : (resolvedPassPhotoUrl ?? baseWeddingCtx.couple_photo_url);

  const weddingCtx: SafeWeddingContext = {
    ...baseWeddingCtx,
    couple_photo_url: effectivePassPhotoUrl,
  };

  const churchTimeDisplay = formatWeddingTimeDisplay(
    weddingCtx.church_time,
    WEDDING_CONFIG.churchCeremony.timeDisplay
  );
  const receptionTimeDisplay = formatWeddingTimeDisplay(
    weddingCtx.reception_time,
    WEDDING_CONFIG.beachCelebration.timeDisplay
  );

  const fullPin = useMemo(() => pinDigits.join(''), [pinDigits]);
  const churchTotal = attendance === 'declined' ? 0 : churchAdults + churchChildren + churchBabies;
  const receptionTotal =
    attendance === 'declined' ? 0 : receptionAdults + receptionChildren + receptionBabies;

  const handlePinDigitChange = (index: number, raw: string) => {
    const cleaned = raw.replace(/\D/g, '');
    if (!cleaned) {
      setPinDigits((prev) => {
        const next = [...prev];
        next[index] = '';
        return next;
      });
      return;
    }

    if (cleaned.length > 1) {
      const chars = cleaned.slice(0, 6).split('');
      setPinDigits((prev) => {
        const next = [...prev];
        for (let i = 0; i < 6; i += 1) {
          if (chars[i]) next[i] = chars[i];
        }
        return next;
      });
      const focusIdx = Math.min(5, chars.length - 1);
      pinInputRefs.current[focusIdx]?.focus();
      return;
    }

    setPinDigits((prev) => {
      const next = [...prev];
      next[index] = cleaned;
      return next;
    });

    if (index < 5) {
      pinInputRefs.current[index + 1]?.focus();
    }
  };

  const handlePinKeyDown = (index: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !pinDigits[index] && index > 0) {
      pinInputRefs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowLeft' && index > 0) {
      pinInputRefs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowRight' && index < 5) {
      pinInputRefs.current[index + 1]?.focus();
    }
  };

  const handlePinPaste = (e: ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    if (!pasted) return;
    e.preventDefault();
    const next = ['', '', '', '', '', ''];
    for (let i = 0; i < pasted.length; i += 1) {
      next[i] = pasted[i];
    }
    setPinDigits(next);
    pinInputRefs.current[Math.min(5, pasted.length - 1)]?.focus();
  };

  const handleVerifyPin = async (e: FormEvent) => {
    e.preventDefault();
    if (lockoutSeconds > 0 || verifyingPin) return;

    setPinError(null);
    if (!/^\d{6}$/.test(fullPin)) {
      setPinError('Please enter all 6 digits of your private PIN.');
      return;
    }

    setVerifyingPin(true);
    try {
      const res = await verifyGuestInvitationPin(token, fullPin);
      if (!res.ok || !res.session_token || !res.invitation) {
        if (res.error_code === 'rate_limited' && res.retry_after_seconds) {
          setLockoutSeconds(res.retry_after_seconds);
        }
        setPinError(res.message || 'Incorrect PIN. Please check your message and try again.');
        return;
      }

      const resolvedMax = res.invitation.max_guests;
      const existingRsvp = res.rsvp ?? null;

      setSessionToken(res.session_token);
      setVerifiedGuest({
        guest_name: res.invitation.guest_name,
        guest_side: res.invitation.guest_side,
        max_guests: resolvedMax,
        rsvp_closed: Boolean(res.rsvp_closed),
        wedding: res.wedding ?? weddingCtx,
      });
      setSavedRsvp(existingRsvp);
      hydrateFormFromRsvp(existingRsvp, resolvedMax);
      setIsEditingRsvp(!existingRsvp);
      setPinDigits(['', '', '', '', '', '']);
    } catch (err) {
      setPinError(err instanceof Error ? err.message : 'Unable to verify PIN right now.');
    } finally {
      setVerifyingPin(false);
    }
  };

  const handleMatchChurchToReception = () => {
    setReceptionAdults(churchAdults);
    setReceptionChildren(churchChildren);
    setReceptionBabies(churchBabies);
    setRsvpError(null);
  };

  const handleSubmitRsvp = async (e: FormEvent) => {
    e.preventDefault();
    if (!sessionToken || submittingRsvp) return;

    setRsvpError(null);
    setSaveNotice(null);

    if (attendance === 'accepted') {
      if (churchTotal + receptionTotal < 1) {
        setRsvpError('Please enter at least 1 guest attending the Church Ceremony or Reception.');
        return;
      }
      if (churchTotal > maxGuests) {
        setRsvpError(
          `Church Ceremony attendance (${churchTotal}) cannot exceed your maximum invited count (${maxGuests}).`
        );
        return;
      }
      if (receptionTotal > maxGuests) {
        setRsvpError(
          `Reception attendance (${receptionTotal}) cannot exceed your maximum invited count (${maxGuests}).`
        );
        return;
      }
    }

    setSubmittingRsvp(true);
    try {
      const res = await submitGuestRsvpResponse({
        token,
        sessionToken,
        maxGuests,
        attendance,
        churchAdults,
        churchChildren,
        churchBabies,
        receptionAdults,
        receptionChildren,
        receptionBabies,
      });

      if (!res.ok || !res.rsvp) {
        if (res.error_code === 'session_expired') {
          setSessionToken(null);
          setIsEditingRsvp(false);
          setPinError(res.message || 'Your session expired. Please re-enter your 6-digit PIN.');
          return;
        }
        setRsvpError(res.message || 'Unable to save your RSVP. Please try again.');
        return;
      }

      const wasEdit = Boolean(savedRsvp);
      setSavedRsvp(res.rsvp);
      hydrateFormFromRsvp(res.rsvp, maxGuests);
      setIsEditingRsvp(false);
      setSaveNotice(
        wasEdit
          ? 'Your updated RSVP has been saved.'
          : 'Thank you! Your RSVP has been recorded.'
      );
    } catch (err) {
      setRsvpError(err instanceof Error ? err.message : 'Unable to save RSVP.');
    } finally {
      setSubmittingRsvp(false);
    }
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const isMigrationMissing = Boolean(loadError && loadError.includes('PHASE2_MIGRATION_REQUIRED'));

  return (
    <section
      id="guest-rsvp-portal"
      aria-label="Personal Guest RSVP Portal"
      className="ivory-parchment-section relative w-full px-4 sm:px-8 pt-6 pb-24 sm:pb-20 overflow-hidden"
    >
      <BotanicalCornerGarland position="bottom-left" size="sm" uid="guestPortalCornerBL" />
      <BotanicalCornerGarland position="bottom-right" size="sm" uid="guestPortalCornerBR" />

      <GoldFiligreeScrollDivider className="relative z-10 mb-8" />

      <div
        className="relative z-10 max-w-3xl mx-auto rounded-2xl border p-5 sm:p-8 md:p-10"
        style={{
          backgroundColor: theme.ivorySoft,
          borderColor: `${theme.gold}A6`,
          boxShadow: `0 20px 46px -14px rgba(${theme.shadowRgb}, 0.18)`,
        }}
      >
        {/* Loading State */}
        {loading ? (
          <div className="py-12 flex flex-col items-center text-center">
            <Loader2 className="w-7 h-7 animate-spin" style={{ color: theme.headingInk }} aria-hidden="true" />
            <p className="mt-3 font-serif text-lg" style={{ color: theme.headingInk }}>
              Preparing your personal wedding invitation...
            </p>
          </div>
        ) : loadError ? (
          /* Error / Pending Migration State */
          <div className="py-6 text-center space-y-4">
            <div
              className="w-12 h-12 rounded-full border flex items-center justify-center mx-auto"
              style={{
                backgroundColor: theme.parchment,
                borderColor: `${theme.gold}80`,
                color: theme.goldDark,
              }}
            >
              <AlertTriangle className="w-6 h-6" aria-hidden="true" />
            </div>
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold" style={{ color: theme.headingInk }}>
              {isMigrationMissing ? 'Database Setup Required' : 'Unable to Load Invitation'}
            </h2>
            <p className="text-sm max-w-lg mx-auto" style={{ color: theme.mutedInk }}>
              {isMigrationMissing
                ? 'Run supabase_phase2_migration.sql in your Supabase SQL Editor to activate secure PIN verification and guest RSVP submissions.'
                : loadError}
            </p>
            <button
              type="button"
              onClick={() => void loadPortal()}
              className="min-h-[44px] px-5 rounded-full emerald-pill-btn text-xs sm:text-sm font-medium inline-flex items-center gap-2 cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" style={{ color: theme.goldLight }} aria-hidden="true" />
              <span>Try Again</span>
            </button>
          </div>
        ) : !activeData || activeData.status === 'not_found' ? (
          /* Invalid / Missing Token State */
          <div className="py-8 text-center space-y-3">
            <div className="w-12 h-12 rounded-full bg-[#FCECEB] border border-[#B9382C]/25 text-[#9A2D22] flex items-center justify-center mx-auto">
              <XCircle className="w-6 h-6" aria-hidden="true" />
            </div>
            <h2 className="font-serif text-3xl font-semibold" style={{ color: theme.headingInk }}>
              Invitation Not Found
            </h2>
            <p className="text-sm max-w-md mx-auto leading-relaxed" style={{ color: theme.mutedInk }}>
              We could not locate an invitation matching this link. Please open the exact personal
              invitation link shared with you, or contact Jackson &amp; Ancy&rsquo;s family for
              assistance.
            </p>
          </div>
        ) : activeData.status === 'disabled' ? (
          /* Disabled Invitation State */
          <div className="py-8 text-center space-y-3">
            <div
              className="w-12 h-12 rounded-full border flex items-center justify-center mx-auto"
              style={{
                backgroundColor: theme.parchment,
                borderColor: `${theme.gold}73`,
                color: theme.goldDark,
              }}
            >
              <Lock className="w-6 h-6" aria-hidden="true" />
            </div>
            <h2
              className="font-serif text-2xl sm:text-3xl font-semibold break-words [overflow-wrap:anywhere]"
              style={{ color: theme.headingInk }}
            >
              {isAdminPreview && guestName
                ? `${guestName} — Invitation Disabled`
                : 'Invitation Unavailable'}
            </h2>
            <p className="text-sm max-w-md mx-auto leading-relaxed" style={{ color: theme.mutedInk }}>
              This personal invitation is currently inactive. Please reach out to the wedding hosts
              if you believe this is unexpected.
            </p>
            {isAdminPreview && isAdminUser && (
              <p className="text-xs font-medium" style={{ color: theme.goldDark }}>
                You can re-enable this invitation anytime from Guest Management.
              </p>
            )}
          </div>
        ) : activeData.status === 'expired' ? (
          /* Expired Deadline State */
          <div className="py-8 text-center space-y-3">
            <div
              className="w-12 h-12 rounded-full border flex items-center justify-center mx-auto"
              style={{
                backgroundColor: theme.parchment,
                borderColor: `${theme.gold}73`,
                color: theme.goldDark,
              }}
            >
              <CalendarX2 className="w-6 h-6" aria-hidden="true" />
            </div>
            {guestName && (
              <p
                className="font-script text-3xl sm:text-4xl break-words [overflow-wrap:anywhere]"
                style={{ color: theme.headingInk }}
              >
                Dear {guestName},
              </p>
            )}
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold" style={{ color: theme.headingInk }}>
              RSVP Submissions Have Closed
            </h2>
            <p className="text-sm max-w-md mx-auto leading-relaxed" style={{ color: theme.mutedInk }}>
              Online RSVP responses are no longer accepting new submissions for this wedding
              invitation. Please contact Jackson or Ancy&rsquo;s family directly with any updates.
            </p>
          </div>
        ) : (
          /* Valid Active Invitation */
          <div className="space-y-6">
            {/* Distinct Admin Preview Banner (only shown in read-only admin preview mode) */}
            {isAdminPreview && isAdminUser && (
              <div
                className="rounded-xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                style={{ borderColor: theme.gold, backgroundColor: theme.parchment }}
              >
                <div className="flex items-start gap-2.5">
                  <Eye className="w-5 h-5 shrink-0 mt-0.5" style={{ color: theme.goldDark }} aria-hidden="true" />
                  <div className="text-xs sm:text-sm space-y-1" style={{ color: theme.bodyInk }}>
                    <p className="font-semibold" style={{ color: theme.headingInk }}>
                      Admin Preview Mode (Read-Only)
                    </p>
                    <p className="text-xs" style={{ color: theme.mutedInk }}>
                      Showing real guest details for <strong>{guestName}</strong>. Public PIN
                      verification remains enforced for guests, and previewing will not modify real
                      RSVP records.
                    </p>
                    {adminPreviewData?.migrationRequired && (
                      <p className="text-xs font-medium" style={{ color: theme.goldDark }}>
                        Database setup notice: Run{' '}
                        <code className="font-mono">supabase_phase2_migration.sql</code> in the
                        Supabase SQL Editor to activate public guest PIN verification and live RSVP
                        submissions.
                      </p>
                    )}
                  </div>
                </div>
                {onSwitchToPublicGuestView && (
                  <button
                    type="button"
                    onClick={onSwitchToPublicGuestView}
                    className="min-h-[38px] px-3.5 rounded-lg emerald-pill-btn text-xs font-medium shrink-0 cursor-pointer"
                  >
                    Test Public Guest PIN &amp; RSVP
                  </button>
                )}
              </div>
            )}

            {/* Admin Return-to-Preview Banner when admin explicitly switched to Public Guest Test mode */}
            {!isAdminPreview && isAdminUser && onSwitchToAdminPreview && (
              <div
                className="rounded-xl border px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
                style={{
                  borderColor: theme.borderSubtle,
                  backgroundColor: theme.ivory,
                  color: theme.mutedInk,
                }}
              >
                <span>
                  Testing <strong>Public Guest Flow</strong> (real PIN &amp; database RSVP).
                </span>
                <button
                  type="button"
                  onClick={onSwitchToAdminPreview}
                  className="font-semibold underline underline-offset-2 cursor-pointer"
                  style={{ color: theme.headingInk }}
                >
                  Return to Read-Only Admin Preview
                </button>
              </div>
            )}

            {/* Personalised Invitation Greeting Header */}
            <div className="text-center space-y-2.5">
              <div className="flex items-center justify-center gap-2 sm:gap-4">
                <BotanicalHeadingSpray side="left" />
                <span
                  className="font-ornament text-[11px] tracking-[0.22em] uppercase"
                  style={{ color: theme.goldDark }}
                >
                  Personal Invitation
                </span>
                <BotanicalHeadingSpray side="right" />
              </div>

              <h2
                className={`font-script leading-tight break-words [overflow-wrap:anywhere] px-1 ${
                  guestName.length > 30
                    ? 'text-3xl sm:text-4xl md:text-5xl'
                    : 'text-4xl sm:text-5xl md:text-6xl'
                }`}
                style={{ color: theme.headingInk }}
              >
                Dear {guestName}
              </h2>

              <p className="font-serif italic text-sm sm:text-lg max-w-xl mx-auto" style={{ color: theme.mutedInk }}>
                With gratitude and joy, {weddingCtx.groom_name} &amp; {weddingCtx.bride_name} warmly
                invite you to celebrate their sacred marriage on{' '}
                <strong className="font-semibold not-italic" style={{ color: theme.headingInk }}>
                  {WEDDING_CONFIG.shortDateLabel}
                </strong>
                .
              </p>

              <div className="pt-1 flex justify-center">
                <span
                  className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border text-xs font-medium"
                  style={{
                    backgroundColor: theme.parchment,
                    borderColor: `${theme.gold}8C`,
                    color: theme.headingInk,
                  }}
                >
                  <Users className="w-3.5 h-3.5" style={{ color: theme.goldDark }} aria-hidden="true" />
                  <span>
                    Invited Party Limit: Up to <strong>{maxGuests}</strong>{' '}
                    {maxGuests === 1 ? 'Guest' : 'Guests'}
                  </span>
                </span>
              </div>
            </div>

            {/* ADMIN READ-ONLY PREVIEW CONTENT */}
            {isAdminPreview && isAdminUser && adminPreviewData ? (
              <div className="space-y-6 pt-2">
                <div
                  className="rounded-xl border p-4 sm:p-5 space-y-3"
                  style={{ borderColor: theme.borderSubtle, backgroundColor: theme.ivory }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className="text-xs font-semibold uppercase tracking-wider"
                      style={{ color: theme.headingInk }}
                    >
                      Current Database RSVP Status
                    </span>
                    <span
                      className="px-2.5 py-0.5 rounded-full text-xs font-medium"
                      style={
                        adminPreviewData.rsvp?.attendance?.toLowerCase() === 'accepted'
                          ? { backgroundColor: theme.tintSoft, color: theme.headingInk }
                          : adminPreviewData.rsvp?.attendance?.toLowerCase() === 'declined'
                            ? { backgroundColor: '#FCECEB', color: '#9A2D22' }
                            : { backgroundColor: theme.parchment, color: theme.goldDark }
                      }
                    >
                      {adminPreviewData.rsvp
                        ? adminPreviewData.rsvp.attendance?.toLowerCase() === 'accepted'
                          ? 'Accepted'
                          : 'Declined'
                        : 'RSVP Pending'}
                    </span>
                  </div>

                  {adminPreviewData.rsvp?.attendance?.toLowerCase() === 'declined' ? (
                    <p className="text-sm" style={{ color: theme.mutedInk }}>
                      This guest has recorded that they are unable to attend.
                    </p>
                  ) : !adminPreviewData.rsvp ? (
                    <div
                      className="rounded-lg border p-4 text-center space-y-1.5"
                      style={{ borderColor: theme.borderSubtle, backgroundColor: theme.ivorySoft }}
                    >
                      <Clock className="w-5 h-5 mx-auto" style={{ color: theme.goldDark }} aria-hidden="true" />
                      <p className="font-serif text-lg font-semibold" style={{ color: theme.headingInk }}>
                        RSVP Response Pending
                      </p>
                      <p className="text-xs sm:text-sm max-w-md mx-auto leading-relaxed" style={{ color: theme.mutedInk }}>
                        <strong style={{ color: theme.headingInk }}>{guestName}</strong> has not submitted
                        their RSVP yet. No attendance counts are confirmed yet — their Personalised
                        Wedding Keepsake Pass will appear once they verify their 6-digit PIN and
                        confirm attendance.
                      </p>
                    </div>
                  ) : null}
                </div>

                {adminPreviewData.rsvp?.attendance?.toLowerCase() === 'accepted' && (
                  <ConfirmationTicket
                    guestName={guestName}
                    rsvp={adminPreviewData.rsvp}
                    wedding={weddingCtx}
                  />
                )}
              </div>
            ) : !sessionToken ? (
              /* PUBLIC GUEST STEP 1: SECURE 6-DIGIT PIN VERIFICATION */
              <form
                onSubmit={handleVerifyPin}
                className="rounded-xl border px-3.5 py-5 sm:p-7 space-y-5 text-center"
                style={{ borderColor: theme.borderSubtle, backgroundColor: theme.ivory }}
                noValidate
              >
                <div
                  className="w-11 h-11 rounded-full flex items-center justify-center mx-auto shadow-xs"
                  style={{ backgroundColor: theme.primary, color: theme.goldLight }}
                >
                  <KeyRound className="w-5 h-5" aria-hidden="true" />
                </div>

                <div className="space-y-1">
                  <h3 className="font-serif text-2xl font-semibold" style={{ color: theme.headingInk }}>
                    Enter Your 6-Digit Invitation PIN
                  </h3>
                  <p className="text-xs sm:text-sm max-w-md mx-auto" style={{ color: theme.mutedInk }}>
                    For your family&rsquo;s privacy, please enter the private 6-digit PIN shared in
                    your WhatsApp message to confirm or update your RSVP.
                  </p>
                </div>

                {/* 6-Digit Tactile OTP Inputs */}
                <div
                  data-pin-input-group="true"
                  className="grid grid-cols-6 gap-1.5 sm:gap-3 w-full max-w-[276px] min-[390px]:max-w-[312px] sm:max-w-[388px] mx-auto scroll-mb-28"
                  role="group"
                  aria-label="6-digit invitation PIN"
                >
                  {pinDigits.map((digit, index) => (
                    <input
                      key={index}
                      ref={(el) => {
                        pinInputRefs.current[index] = el;
                      }}
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      maxLength={6}
                      autoComplete={index === 0 ? 'one-time-code' : 'off'}
                      aria-label={`PIN digit ${index + 1}`}
                      value={digit}
                      disabled={lockoutSeconds > 0 || verifyingPin}
                      onChange={(e) => handlePinDigitChange(index, e.target.value)}
                      onKeyDown={(e) => handlePinKeyDown(index, e)}
                      onPaste={handlePinPaste}
                      className="w-full h-12 sm:h-14 text-center rounded-xl border-2 font-mono text-lg sm:text-2xl font-semibold focus:outline-none focus:ring-2 disabled:opacity-50 scroll-mb-28"
                      style={{
                        borderColor: theme.borderSubtle,
                        backgroundColor: theme.ivorySoft,
                        color: theme.headingInk,
                      }}
                    />
                  ))}
                </div>

                {lockoutSeconds > 0 && (
                  <div
                    role="alert"
                    className="rounded-lg border px-4 py-2.5 text-xs sm:text-sm inline-flex items-center gap-2"
                    style={{
                      borderColor: theme.gold,
                      backgroundColor: theme.parchment,
                      color: theme.headingInk,
                    }}
                  >
                    <Clock className="w-4 h-4 shrink-0" style={{ color: theme.goldDark }} aria-hidden="true" />
                    <span>
                      Too many incorrect attempts. Try again in{' '}
                      <strong className="font-mono">{formatCountdown(lockoutSeconds)}</strong>.
                    </span>
                  </div>
                )}

                {pinError && lockoutSeconds === 0 && (
                  <div
                    role="alert"
                    className="rounded-lg border border-[#B9382C]/35 bg-[#FDF3F2] px-4 py-2.5 text-xs sm:text-sm text-[#8B241A] max-w-md mx-auto"
                  >
                    {pinError}
                  </div>
                )}

                <div className="pt-1 flex flex-col items-center gap-2.5">
                  <button
                    type="submit"
                    disabled={verifyingPin || lockoutSeconds > 0 || fullPin.length < 6}
                    className="min-h-[46px] px-7 rounded-full emerald-pill-btn text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed transition-transform active:scale-[0.98]"
                  >
                    {verifyingPin ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" style={{ color: theme.goldLight }} aria-hidden="true" />
                        <span>Verifying PIN...</span>
                      </>
                    ) : (
                      <>
                        <ShieldCheck className="w-4 h-4" style={{ color: theme.goldLight }} aria-hidden="true" />
                        <span>Verify PIN &amp; Continue</span>
                      </>
                    )}
                  </button>
                  <p className="text-[11px] inline-flex items-center gap-1" style={{ color: theme.mutedInk }}>
                    <Sparkles className="w-3 h-3" style={{ color: theme.gold }} aria-hidden="true" />
                    <span>Protected by server-side verification</span>
                  </p>
                </div>
              </form>
            ) : savedRsvp && !isEditingRsvp ? (
              /* PUBLIC GUEST STEP 3: CONFIRMED RSVP & DOWNLOADABLE TICKET */
              <div className="space-y-6">
                {saveNotice && (
                  <div
                    role="status"
                    className="rounded-xl border px-4 py-3 text-xs sm:text-sm flex items-center justify-center gap-2 text-center"
                    style={{
                      borderColor: `${theme.primary}4D`,
                      backgroundColor: theme.tintSoft,
                      color: theme.headingInk,
                    }}
                  >
                    <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{saveNotice}</span>
                  </div>
                )}

                {savedRsvp.attendance?.toLowerCase() === 'declined' ? (
                  <div
                    className="rounded-xl border p-6 text-center space-y-3"
                    style={{ borderColor: theme.borderSubtle, backgroundColor: theme.ivory }}
                  >
                    <HeartHandshake
                      className="w-8 h-8 mx-auto"
                      style={{ color: theme.goldDark }}
                      aria-hidden="true"
                    />
                    <h3 className="font-serif text-2xl font-semibold" style={{ color: theme.headingInk }}>
                      Thank You for Letting Us Know
                    </h3>
                    <p className="text-sm max-w-md mx-auto" style={{ color: theme.mutedInk }}>
                      Your response has been saved as <strong>Unable to Attend</strong>. You will be
                      warmly missed and kept in our prayers.
                    </p>
                  </div>
                ) : (
                  <ConfirmationTicket
                    guestName={guestName}
                    rsvp={savedRsvp}
                    wedding={weddingCtx}
                  />
                )}

                <div
                  className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2 border-t"
                  style={{ borderColor: theme.borderSubtle }}
                >
                  <p className="text-xs" style={{ color: theme.mutedInk }}>
                    Last updated:{' '}
                    {new Date(savedRsvp.updated_at || savedRsvp.submitted_at).toLocaleString()}
                    {savedRsvp.edit_count > 0 ? ` · Edited ${savedRsvp.edit_count}×` : ''}
                  </p>

                  {!verifiedGuest?.rsvp_closed ? (
                    <button
                      type="button"
                      onClick={() => {
                        hydrateFormFromRsvp(savedRsvp, maxGuests);
                        setIsEditingRsvp(true);
                        setSaveNotice(null);
                        setRsvpError(null);
                      }}
                      className="min-h-[42px] px-4 rounded-full border text-xs sm:text-sm font-medium inline-flex items-center gap-1.5 cursor-pointer hover:opacity-90"
                      style={{
                        borderColor: theme.gold,
                        backgroundColor: theme.ivorySoft,
                        color: theme.headingInk,
                      }}
                    >
                      <Edit3 className="w-3.5 h-3.5" style={{ color: theme.goldDark }} aria-hidden="true" />
                      <span>Edit My RSVP</span>
                    </button>
                  ) : (
                    <span className="text-xs font-medium" style={{ color: theme.goldDark }}>
                      RSVP editing is closed.
                    </span>
                  )}
                </div>
              </div>
            ) : (
              /* PUBLIC GUEST STEP 2: RSVP SUBMISSION / EDIT FORM */
              <form onSubmit={handleSubmitRsvp} className="space-y-6" noValidate>
                <div
                  className="rounded-xl border px-4 py-3 flex items-center gap-2.5 text-xs sm:text-sm"
                  style={{
                    borderColor: `${theme.primary}40`,
                    backgroundColor: theme.tintSoft,
                    color: theme.headingInk,
                  }}
                >
                  <UserCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>
                    PIN verified for <strong>{guestName}</strong>. Please confirm your attendance
                    below.
                  </span>
                </div>

                {rsvpError && (
                  <div
                    role="alert"
                    className="rounded-xl border border-[#B9382C]/35 bg-[#FDF3F2] px-4 py-3 text-xs sm:text-sm text-[#8B241A]"
                  >
                    {rsvpError}
                  </div>
                )}

                {/* Attendance Decision */}
                <div className="space-y-2.5">
                  <label
                    className="block text-xs font-semibold uppercase tracking-wider"
                    style={{ color: theme.headingInk }}
                  >
                    Will you be celebrating with us?
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setAttendance('accepted');
                        setRsvpError(null);
                      }}
                      className="min-h-[52px] px-4 py-3 rounded-xl border-2 text-left transition-all cursor-pointer flex items-center gap-3 shadow-sm"
                      style={
                        attendance === 'accepted'
                          ? {
                              backgroundColor: theme.primary,
                              borderColor: theme.gold,
                              color: theme.onPrimaryText,
                            }
                          : {
                              backgroundColor: theme.ivorySoft,
                              borderColor: theme.borderSubtle,
                              color: theme.bodyInk,
                            }
                      }
                    >
                      <CheckCircle2
                        className="w-5 h-5 shrink-0"
                        style={{
                          color: attendance === 'accepted' ? theme.goldLight : theme.headingInk,
                        }}
                        aria-hidden="true"
                      />
                      <div>
                        <span className="block text-sm font-semibold">Joyfully Accept</span>
                        <span
                          className="block text-[11px]"
                          style={{
                            color: attendance === 'accepted' ? theme.goldLight : theme.mutedInk,
                          }}
                        >
                          Confirm Church &amp; Reception guests
                        </span>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setAttendance('declined');
                        setRsvpError(null);
                      }}
                      className={`min-h-[52px] px-4 py-3 rounded-xl border-2 text-left transition-all cursor-pointer flex items-center gap-3 ${
                        attendance === 'declined'
                          ? 'bg-[#8B241A] border-[#8B241A] text-white shadow-sm'
                          : 'hover:border-[#B9382C]/50'
                      }`}
                      style={
                        attendance === 'declined'
                          ? undefined
                          : {
                              backgroundColor: theme.ivorySoft,
                              borderColor: theme.borderSubtle,
                              color: theme.bodyInk,
                            }
                      }
                    >
                      <XCircle
                        className={`w-5 h-5 shrink-0 ${
                          attendance === 'declined' ? 'text-white' : 'text-[#9A2D22]'
                        }`}
                        aria-hidden="true"
                      />
                      <div>
                        <span className="block text-sm font-semibold">Regretfully Decline</span>
                        <span
                          className="block text-[11px]"
                          style={{
                            color: attendance === 'declined' ? 'rgba(255,255,255,0.85)' : theme.mutedInk,
                          }}
                        >
                          Unable to attend in person
                        </span>
                      </div>
                    </button>
                  </div>
                </div>

                {attendance === 'declined' ? (
                  <div
                    className="rounded-xl border p-4 text-xs sm:text-sm"
                    style={{
                      borderColor: theme.borderSubtle,
                      backgroundColor: theme.ivory,
                      color: theme.mutedInk,
                    }}
                  >
                    Submitting as <strong>Declined</strong> records <strong>0 attendees</strong> for
                    both the Church Ceremony and Reception. You may still edit your response later
                    if plans change before the deadline.
                  </div>
                ) : (
                  <div className="space-y-5">
                    {/* Church Ceremony Attendance */}
                    <div
                      className="rounded-xl border p-4 sm:p-5 space-y-3.5"
                      style={{ borderColor: theme.borderSubtle, backgroundColor: theme.ivory }}
                    >
                      <div
                        className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b"
                        style={{ borderColor: theme.borderSubtle }}
                      >
                        <div className="flex items-center gap-2.5">
                          <div
                            className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0"
                            style={{ backgroundColor: theme.primary, color: theme.goldLight }}
                          >
                            <Church className="w-4 h-4" aria-hidden="true" />
                          </div>
                          <div>
                            <h3 className="font-serif text-xl font-semibold" style={{ color: theme.headingInk }}>
                              Church Ceremony
                            </h3>
                            <p className="text-xs" style={{ color: theme.mutedInk }}>
                              {weddingCtx.church_name} · {churchTimeDisplay}
                            </p>
                          </div>
                        </div>

                        <span
                          className={`px-3 py-1 rounded-full text-xs font-semibold tabular-nums ${
                            churchTotal > maxGuests
                              ? 'bg-[#FCECEB] text-[#9A2D22] border border-[#B9382C]/35'
                              : ''
                          }`}
                          style={
                            churchTotal > maxGuests
                              ? undefined
                              : { backgroundColor: theme.tintSoft, color: theme.headingInk }
                          }
                        >
                          Total: {churchTotal} / {maxGuests}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 gap-2.5">
                        <CountStepper
                          id="church-adults"
                          label="Adults"
                          ageHint="Aged 18 and above"
                          value={churchAdults}
                          maxAllowed={maxGuests}
                          theme={theme}
                          onChange={(v) => {
                            setChurchAdults(v);
                            setRsvpError(null);
                          }}
                        />
                        <CountStepper
                          id="church-children"
                          label="Children"
                          ageHint="Aged 5–17 years"
                          value={churchChildren}
                          maxAllowed={maxGuests}
                          theme={theme}
                          onChange={(v) => {
                            setChurchChildren(v);
                            setRsvpError(null);
                          }}
                        />
                        <CountStepper
                          id="church-babies"
                          label="Babies"
                          ageHint="Below 5 years"
                          value={churchBabies}
                          maxAllowed={maxGuests}
                          theme={theme}
                          onChange={(v) => {
                            setChurchBabies(v);
                            setRsvpError(null);
                          }}
                        />
                      </div>

                      {churchTotal > maxGuests && (
                        <p className="text-xs font-medium text-[#9A2D22]">
                          Church attendance exceeds your invited party limit of {maxGuests} guests.
                        </p>
                      )}
                    </div>

                    {/* Evening Reception Attendance */}
                    <div
                      className="rounded-xl border p-4 sm:p-5 space-y-3.5"
                      style={{ borderColor: theme.borderSubtle, backgroundColor: theme.ivory }}
                    >
                      <div
                        className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b"
                        style={{ borderColor: theme.borderSubtle }}
                      >
                        <div className="flex items-center gap-2.5">
                          <div
                            className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0"
                            style={{ backgroundColor: theme.primary, color: theme.goldLight }}
                          >
                            <Utensils className="w-4 h-4" aria-hidden="true" />
                          </div>
                          <div>
                            <h3 className="font-serif text-xl font-semibold" style={{ color: theme.headingInk }}>
                              Evening Reception
                            </h3>
                            <p className="text-xs" style={{ color: theme.mutedInk }}>
                              {weddingCtx.reception_venue} · {receptionTimeDisplay}
                            </p>
                          </div>
                        </div>

                        <span
                          className={`px-3 py-1 rounded-full text-xs font-semibold tabular-nums ${
                            receptionTotal > maxGuests
                              ? 'bg-[#FCECEB] text-[#9A2D22] border border-[#B9382C]/35'
                              : ''
                          }`}
                          style={
                            receptionTotal > maxGuests
                              ? undefined
                              : { backgroundColor: theme.tintSoft, color: theme.headingInk }
                          }
                        >
                          Total: {receptionTotal} / {maxGuests}
                        </span>
                      </div>

                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={handleMatchChurchToReception}
                          className="text-xs font-medium inline-flex items-center gap-1.5 underline underline-offset-4 cursor-pointer hover:opacity-80"
                          style={{ color: theme.headingInk }}
                        >
                          <CopyCheck className="w-3.5 h-3.5" style={{ color: theme.goldDark }} aria-hidden="true" />
                          <span>Copy Church counts to Reception</span>
                        </button>
                      </div>

                      <div className="grid grid-cols-1 gap-2.5">
                        <CountStepper
                          id="reception-adults"
                          label="Adults"
                          ageHint="Aged 18 and above"
                          value={receptionAdults}
                          maxAllowed={maxGuests}
                          theme={theme}
                          onChange={(v) => {
                            setReceptionAdults(v);
                            setRsvpError(null);
                          }}
                        />
                        <CountStepper
                          id="reception-children"
                          label="Children"
                          ageHint="Aged 5–17 years"
                          value={receptionChildren}
                          maxAllowed={maxGuests}
                          theme={theme}
                          onChange={(v) => {
                            setReceptionChildren(v);
                            setRsvpError(null);
                          }}
                        />
                        <CountStepper
                          id="reception-babies"
                          label="Babies"
                          ageHint="Below 5 years"
                          value={receptionBabies}
                          maxAllowed={maxGuests}
                          theme={theme}
                          onChange={(v) => {
                            setReceptionBabies(v);
                            setRsvpError(null);
                          }}
                        />
                      </div>

                      {receptionTotal > maxGuests && (
                        <p className="text-xs font-medium text-[#9A2D22]">
                          Reception attendance exceeds your invited party limit of {maxGuests}{' '}
                          guests.
                        </p>
                      )}
                    </div>
                  </div>
                )}

                <div className="pt-2 flex flex-wrap items-center justify-end gap-3">
                  {savedRsvp && (
                    <button
                      type="button"
                      onClick={() => {
                        hydrateFormFromRsvp(savedRsvp, maxGuests);
                        setIsEditingRsvp(false);
                        setRsvpError(null);
                      }}
                      className="min-h-[44px] px-5 rounded-full border text-xs sm:text-sm font-medium cursor-pointer hover:opacity-90"
                      style={{
                        borderColor: theme.borderSubtle,
                        backgroundColor: theme.ivorySoft,
                        color: theme.bodyInk,
                      }}
                    >
                      Cancel Edit
                    </button>
                  )}

                  <button
                    type="submit"
                    disabled={
                      submittingRsvp ||
                      (attendance === 'accepted' &&
                        (churchTotal > maxGuests ||
                          receptionTotal > maxGuests ||
                          churchTotal + receptionTotal < 1))
                    }
                    className="min-h-[46px] px-7 rounded-full emerald-pill-btn text-xs sm:text-sm font-medium inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed transition-transform active:scale-[0.98]"
                  >
                    {submittingRsvp ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" style={{ color: theme.goldLight }} aria-hidden="true" />
                        <span>Saving RSVP...</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-4 h-4" style={{ color: theme.goldLight }} aria-hidden="true" />
                        <span>{savedRsvp ? 'Save Updated RSVP' : 'Confirm & Save RSVP'}</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        )}

        <div
          className="mt-8 pt-4 border-t flex justify-center"
          style={{ borderColor: theme.borderSubtle }}
        >
          <button
            type="button"
            onClick={scrollToTop}
            className="min-h-[44px] px-5 py-2 font-ornament text-[11px] sm:text-xs font-semibold tracking-[0.16em] uppercase flex items-center gap-1.5 transition-opacity hover:opacity-80 cursor-pointer rounded-full"
            style={{ color: theme.headingInk }}
          >
            <ArrowUp className="w-4 h-4" style={{ color: theme.gold }} aria-hidden="true" />
            <span>Back to Top</span>
          </button>
        </div>
      </div>
    </section>
  );
}
