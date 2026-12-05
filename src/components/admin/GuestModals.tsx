import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import {
  Check,
  Copy,
  Eye,
  History,
  Loader2,
  MessageCircle,
  Trash2,
  X,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  fetchRsvpHistory,
  formatGuestSide,
  formatRsvpStatus,
  getChurchTotal,
  getMaxConfirmedAttendance,
  getReceptionTotal,
  updateInvitationDetails,
  upsertManualRsvp,
} from '../../lib/adminService';
import { buildInvitationUrl } from '../../lib/supabase';
import {
  buildInvitationMessage,
  buildWhatsAppClickToChatUrl,
  COUNTRY_DIAL_CODES,
  normalizeWhatsAppNumber,
  splitWhatsAppNumber,
  validateWhatsAppNumber,
} from '../../lib/whatsapp';
import type { InvitationWithRsvp, RsvpHistoryRecord } from '../../types/database';

function ModalShell({
  title,
  subtitle,
  onClose,
  children,
}: {
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: ReactNode;
}) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-xl bg-[#FFFDF9] border border-[#C5A45D]/60 shadow-2xl p-5 sm:p-6 text-[#40382F]"
      >
        <div className="flex items-start justify-between gap-3 pb-3.5 border-b border-[#EFE7D6]">
          <div>
            <h2 className="font-serif text-2xl font-semibold text-[#123D2B]">{title}</h2>
            {subtitle && <p className="mt-0.5 text-xs text-[#705C43]">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="min-w-[38px] min-h-[38px] rounded-lg border border-[#E5DAC2] text-[#705C43] hover:text-[#123D2B] flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="mt-4">{children}</div>
      </div>
    </div>
  );
}

export function GuestDetailsModal({
  guest,
  onClose,
}: {
  guest: InvitationWithRsvp;
  onClose: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const { relativePath, shareableUrl, isPreviewMode, canSharePublicLink, previewReason } =
    buildInvitationUrl(guest.invitation_token);
  const status = formatRsvpStatus(guest.rsvp);
  const message =
    canSharePublicLink && shareableUrl
      ? buildInvitationMessage({
          guestName: guest.guest_name,
          invitationUrl: shareableUrl,
        })
      : null;

  const handleCopyLink = async () => {
    if (!canSharePublicLink || !shareableUrl) return;
    try {
      await navigator.clipboard.writeText(shareableUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked on restricted browser context; user can select displayed link directly
    }
  };

  return (
    <ModalShell
      title={guest.guest_name}
      subtitle={`${formatGuestSide(guest.guest_side)} Side · Max ${guest.max_guests} Guests`}
      onClose={onClose}
    >
      <div className="space-y-4 text-sm">
        <div className="grid grid-cols-2 gap-3 bg-[#F9F6ED] border border-[#E7DEC8] rounded-lg p-3.5">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-[#705C43]">WhatsApp</p>
            <p className="font-mono text-xs sm:text-sm text-[#123D2B] mt-0.5">
              {guest.whatsapp_number}
            </p>
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-wider text-[#705C43]">RSVP Status</p>
            <p className="font-medium text-[#123D2B] mt-0.5">{status}</p>
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-wider text-[#705C43]">Sent Status</p>
            <p className="text-[#123D2B] mt-0.5">
              {guest.is_sent
                ? `Sent ${guest.sent_at ? new Date(guest.sent_at).toLocaleDateString() : ''}`
                : 'Not Sent'}
            </p>
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-wider text-[#705C43]">Invitation Active</p>
            <p className="text-[#123D2B] mt-0.5">{guest.is_active ? 'Active' : 'Disabled'}</p>
          </div>
        </div>

        <div className="rounded-lg border border-[#E7DEC8] p-3.5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#705C43]">
              Personal Invitation Link
            </span>
            {isPreviewMode && (
              <span className="px-2 py-0.5 rounded text-[10px] font-semibold uppercase bg-[#FFF0D4] text-[#856422] border border-[#C5A45D]/50">
                Preview Mode
              </span>
            )}
          </div>

          {canSharePublicLink && shareableUrl ? (
            <p className="font-mono text-xs text-[#123D2B] break-all">{shareableUrl}</p>
          ) : (
            <div className="rounded-lg border border-[#C5A45D]/50 bg-[#FFF8E6] p-2.5 space-y-1">
              <p className="text-xs font-medium text-[#5C461B]">
                {previewReason === 'localhost'
                  ? 'Preview Mode: VITE_PUBLIC_SITE_URL currently points to localhost.'
                  : 'Preview Mode: VITE_PUBLIC_SITE_URL is not configured yet.'}
              </p>
              <p className="text-[11px] text-[#705C43]">
                Public link sharing via WhatsApp is disabled until deployment. Token route{' '}
                <span className="font-mono text-[#123D2B]">{relativePath}</span> stays valid after
                deployment.
              </p>
            </div>
          )}

          <div className="flex flex-wrap gap-2 pt-1">
            <Link
              to={`${relativePath}?preview=admin`}
              state={{ fromAdmin: '/admin/guests', adminPreview: true }}
              onClick={onClose}
              className="min-h-[38px] px-3 rounded-lg bg-[#123D2B] hover:bg-[#194F38] border border-[#C5A45D]/60 text-[#FFF9EF] text-xs font-medium inline-flex items-center gap-1.5"
            >
              <Eye className="w-3.5 h-3.5 text-[#E6CE8C]" />
              <span>Preview Guest Invitation</span>
            </Link>
            <button
              type="button"
              disabled={!canSharePublicLink || !shareableUrl}
              onClick={() => void handleCopyLink()}
              className="min-h-[38px] px-3 rounded-lg border border-[#C5A45D]/55 bg-white text-xs font-medium text-[#123D2B] disabled:opacity-45 disabled:cursor-not-allowed inline-flex items-center gap-1.5 cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-[#175A36]" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied Link' : 'Copy Link'}</span>
            </button>
            {canSharePublicLink && message ? (
              <a
                href={buildWhatsAppClickToChatUrl(guest.whatsapp_number, message)}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[38px] px-3 rounded-lg bg-[#175A36] hover:bg-[#134B2D] text-[#FFF9EF] text-xs font-medium inline-flex items-center gap-1.5"
              >
                <MessageCircle className="w-3.5 h-3.5 text-[#E6CE8C]" />
                <span>Send via WhatsApp</span>
              </a>
            ) : (
              <button
                type="button"
                disabled
                title="Public WhatsApp sharing is disabled in Preview Mode"
                className="min-h-[38px] px-3 rounded-lg bg-[#123D2B]/45 text-[#FFF9EF] text-xs font-medium inline-flex items-center gap-1.5 cursor-not-allowed"
              >
                <MessageCircle className="w-3.5 h-3.5 text-[#E6CE8C]" />
                <span>Send via WhatsApp</span>
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-lg border border-[#E7DEC8] bg-[#FAF6EC] p-3">
            <p className="text-xs font-semibold text-[#123D2B]">Church Attendance</p>
            <p className="font-serif text-2xl font-semibold text-[#123D2B] mt-1">
              {getChurchTotal(guest.rsvp)}
            </p>
            <p className="text-[11px] text-[#705C43] mt-1">
              Adults: {guest.rsvp?.church_adults ?? 0} · Children:{' '}
              {guest.rsvp?.church_children ?? 0} · Babies: {guest.rsvp?.church_babies ?? 0}
            </p>
          </div>
          <div className="rounded-lg border border-[#E7DEC8] bg-[#FAF6EC] p-3">
            <p className="text-xs font-semibold text-[#123D2B]">Reception Attendance</p>
            <p className="font-serif text-2xl font-semibold text-[#123D2B] mt-1">
              {getReceptionTotal(guest.rsvp)}
            </p>
            <p className="text-[11px] text-[#705C43] mt-1">
              Adults: {guest.rsvp?.reception_adults ?? 0} · Children:{' '}
              {guest.rsvp?.reception_children ?? 0} · Babies: {guest.rsvp?.reception_babies ?? 0}
            </p>
          </div>
        </div>

        {guest.notes && (
          <div className="rounded-lg border border-[#E7DEC8] p-3">
            <p className="text-[11px] uppercase tracking-wider text-[#705C43]">Admin Notes</p>
            <p className="mt-1 text-xs sm:text-sm text-[#40382F] whitespace-pre-wrap">
              {guest.notes}
            </p>
          </div>
        )}

        <p className="text-xs text-[#705C43]">
          Note: Private 6-digit PINs are stored securely as hashes and cannot be retrieved after
          initial creation.
        </p>
      </div>
    </ModalShell>
  );
}

export function EditGuestModal({
  guest,
  onClose,
  onSaved,
}: {
  guest: InvitationWithRsvp;
  onClose: () => void;
  onSaved: () => void;
}) {
  const split = splitWhatsAppNumber(guest.whatsapp_number);
  const [guestName, setGuestName] = useState(guest.guest_name);
  const [countryCode, setCountryCode] = useState(split.countryCode);
  const [localPhone, setLocalPhone] = useState(split.localNumber);
  const [guestSide, setGuestSide] = useState<'Bride' | 'Groom' | 'Other'>(
    formatGuestSide(guest.guest_side)
  );
  const [maxGuests, setMaxGuests] = useState(String(guest.max_guests));
  const [notes, setNotes] = useState(guest.notes ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const minAllowedGuests = getMaxConfirmedAttendance(guest.rsvp);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (guestName.trim().length < 2) {
      setError('Guest name must be at least 2 characters.');
      return;
    }

    const fullPhone = normalizeWhatsAppNumber(countryCode, localPhone);
    const phoneErr = validateWhatsAppNumber(fullPhone);
    if (phoneErr) {
      setError(phoneErr);
      return;
    }

    const parsedMax = Number(maxGuests);
    if (!Number.isInteger(parsedMax) || parsedMax < 1 || parsedMax > 50) {
      setError('Maximum guests must be a whole number between 1 and 50.');
      return;
    }

    if (parsedMax < minAllowedGuests) {
      setError(
        `Maximum invited guests (${parsedMax}) cannot be less than confirmed attendance (${minAllowedGuests}).`
      );
      return;
    }

    setSaving(true);
    try {
      await updateInvitationDetails({
        id: guest.id,
        guestName,
        whatsappNumber: fullPhone,
        guestSide,
        maxGuests: parsedMax,
        notes,
        minAllowedGuests,
      });
      onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save guest updates.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalShell
      title="Edit Guest Information"
      subtitle={`Minimum allowed guests based on current RSVP: ${Math.max(1, minAllowedGuests)}`}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-lg border border-[#B9382C]/35 bg-[#FDF3F2] px-3 py-2 text-xs text-[#8B241A]">
            {error}
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-[#123D2B] mb-1">
            Guest or Family Name
          </label>
          <input
            type="text"
            required
            value={guestName}
            onChange={(e) => setGuestName(e.target.value)}
            className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-[#D4C5A3] bg-white text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-[#123D2B] mb-1">
            WhatsApp Number
          </label>
          <div className="flex gap-2">
            <select
              value={countryCode}
              onChange={(e) => setCountryCode(e.target.value)}
              className="w-36 min-h-[42px] px-2.5 py-2 rounded-lg border border-[#D4C5A3] bg-white text-sm"
            >
              {COUNTRY_DIAL_CODES.map((d) => (
                <option key={d.code} value={d.code}>
                  {d.code}
                </option>
              ))}
              {!COUNTRY_DIAL_CODES.some((d) => d.code === countryCode) && (
                <option value={countryCode}>{countryCode}</option>
              )}
            </select>
            <input
              type="tel"
              required
              value={localPhone}
              onChange={(e) => setLocalPhone(e.target.value)}
              className="flex-1 min-h-[42px] px-3 py-2 rounded-lg border border-[#D4C5A3] bg-white text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#123D2B] mb-1">
              Guest Side
            </label>
            <select
              value={guestSide}
              onChange={(e) => setGuestSide(e.target.value as 'Bride' | 'Groom' | 'Other')}
              className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-[#D4C5A3] bg-white text-sm"
            >
              <option value="Bride">Bride</option>
              <option value="Groom">Groom</option>
              <option value="Other">Other</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#123D2B] mb-1">
              Max Guests
            </label>
            <input
              type="number"
              min={Math.max(1, minAllowedGuests)}
              max={50}
              required
              value={maxGuests}
              onChange={(e) => setMaxGuests(e.target.value)}
              className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-[#D4C5A3] bg-white text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-[#123D2B] mb-1">
            Notes (Optional)
          </label>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Family seating notes, travel info, etc."
            className="w-full px-3 py-2 rounded-lg border border-[#D4C5A3] bg-white text-sm"
          />
        </div>

        <div className="pt-2 flex justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] px-4 rounded-lg border border-[#DFD2B8] bg-white text-xs font-medium cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="min-h-[40px] px-5 rounded-lg bg-[#123D2B] hover:bg-[#194F38] text-[#FFF9EF] text-xs font-medium inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
          >
            {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>Save Changes</span>
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

export function ManualRsvpModal({
  guest,
  onClose,
  onSaved,
}: {
  guest: InvitationWithRsvp;
  onClose: () => void;
  onSaved: () => void;
}) {
  const initialStatus: 'accepted' | 'declined' =
    guest.rsvp?.attendance?.toLowerCase() === 'declined' ? 'declined' : 'accepted';

  const [attendance, setAttendance] = useState<'accepted' | 'declined'>(initialStatus);
  const [churchAdults, setChurchAdults] = useState(guest.rsvp?.church_adults ?? 0);
  const [churchChildren, setChurchChildren] = useState(guest.rsvp?.church_children ?? 0);
  const [churchBabies, setChurchBabies] = useState(guest.rsvp?.church_babies ?? 0);
  const [receptionAdults, setReceptionAdults] = useState(guest.rsvp?.reception_adults ?? 0);
  const [receptionChildren, setReceptionChildren] = useState(guest.rsvp?.reception_children ?? 0);
  const [receptionBabies, setReceptionBabies] = useState(guest.rsvp?.reception_babies ?? 0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const churchTotal = attendance === 'declined' ? 0 : churchAdults + churchChildren + churchBabies;
  const receptionTotal =
    attendance === 'declined' ? 0 : receptionAdults + receptionChildren + receptionBabies;

  const parseNonNeg = (raw: string) => {
    const n = Number(raw);
    if (!Number.isFinite(n) || n < 0) return 0;
    return Math.floor(n);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (attendance === 'accepted' && churchTotal === 0 && receptionTotal === 0) {
      setError('For an Accepted RSVP, please enter at least 1 attendee for Church or Reception.');
      return;
    }

    setSaving(true);
    try {
      await upsertManualRsvp({
        invitationId: guest.id,
        maxGuests: guest.max_guests,
        attendance,
        churchAdults,
        churchChildren,
        churchBabies,
        receptionAdults,
        receptionChildren,
        receptionBabies,
      });
      onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save manual RSVP.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ModalShell
      title="Record / Update Manual RSVP"
      subtitle={`${guest.guest_name} · Max invited: ${guest.max_guests}`}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-lg border border-[#B9382C]/35 bg-[#FDF3F2] px-3 py-2 text-xs text-[#8B241A]">
            {error}
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-[#123D2B] mb-2">
            Attendance Decision
          </label>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setAttendance('accepted')}
              className={`min-h-[42px] rounded-lg border text-xs sm:text-sm font-medium cursor-pointer transition-colors ${
                attendance === 'accepted'
                  ? 'bg-[#123D2B] text-[#FFF9EF] border-[#123D2B]'
                  : 'bg-white text-[#40382F] border-[#D4C5A3]'
              }`}
            >
              Accepted
            </button>
            <button
              type="button"
              onClick={() => setAttendance('declined')}
              className={`min-h-[42px] rounded-lg border text-xs sm:text-sm font-medium cursor-pointer transition-colors ${
                attendance === 'declined'
                  ? 'bg-[#8B241A] text-white border-[#8B241A]'
                  : 'bg-white text-[#40382F] border-[#D4C5A3]'
              }`}
            >
              Declined (Zero Guests)
            </button>
          </div>
        </div>

        {attendance === 'declined' ? (
          <div className="rounded-lg bg-[#FDF3F2] border border-[#B9382C]/25 p-3.5 text-xs text-[#8B241A]">
            All Church and Reception attendance counts will be saved as <strong>0</strong> when the
            RSVP is marked Declined.
          </div>
        ) : (
          <div className="space-y-4">
            {/* Church Counts */}
            <div className="rounded-lg border border-[#E7DEC8] bg-[#FAF6EC] p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#123D2B]">
                  Church Ceremony (3:00 PM)
                </span>
                <span
                  className={`text-xs font-semibold ${
                    churchTotal > guest.max_guests ? 'text-[#9A2D22]' : 'text-[#175A36]'
                  }`}
                >
                  Total: {churchTotal} / {guest.max_guests}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-[11px] text-[#705C43] mb-1">Adults (18+)</label>
                  <input
                    type="number"
                    min={0}
                    max={guest.max_guests}
                    value={churchAdults}
                    onChange={(e) => setChurchAdults(parseNonNeg(e.target.value))}
                    className="w-full min-h-[38px] px-2.5 rounded border border-[#D4C5A3] bg-white text-sm"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[#705C43] mb-1">Children (5–17)</label>
                  <input
                    type="number"
                    min={0}
                    max={guest.max_guests}
                    value={churchChildren}
                    onChange={(e) => setChurchChildren(parseNonNeg(e.target.value))}
                    className="w-full min-h-[38px] px-2.5 rounded border border-[#D4C5A3] bg-white text-sm"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[#705C43] mb-1">Babies (&lt;5)</label>
                  <input
                    type="number"
                    min={0}
                    max={guest.max_guests}
                    value={churchBabies}
                    onChange={(e) => setChurchBabies(parseNonNeg(e.target.value))}
                    className="w-full min-h-[38px] px-2.5 rounded border border-[#D4C5A3] bg-white text-sm"
                  />
                </div>
              </div>
            </div>

            {/* Reception Counts */}
            <div className="rounded-lg border border-[#E7DEC8] bg-[#FAF6EC] p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#123D2B]">
                  Reception Celebration (5:00 PM)
                </span>
                <span
                  className={`text-xs font-semibold ${
                    receptionTotal > guest.max_guests ? 'text-[#9A2D22]' : 'text-[#175A36]'
                  }`}
                >
                  Total: {receptionTotal} / {guest.max_guests}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-[11px] text-[#705C43] mb-1">Adults (18+)</label>
                  <input
                    type="number"
                    min={0}
                    max={guest.max_guests}
                    value={receptionAdults}
                    onChange={(e) => setReceptionAdults(parseNonNeg(e.target.value))}
                    className="w-full min-h-[38px] px-2.5 rounded border border-[#D4C5A3] bg-white text-sm"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[#705C43] mb-1">Children (5–17)</label>
                  <input
                    type="number"
                    min={0}
                    max={guest.max_guests}
                    value={receptionChildren}
                    onChange={(e) => setReceptionChildren(parseNonNeg(e.target.value))}
                    className="w-full min-h-[38px] px-2.5 rounded border border-[#D4C5A3] bg-white text-sm"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[#705C43] mb-1">Babies (&lt;5)</label>
                  <input
                    type="number"
                    min={0}
                    max={guest.max_guests}
                    value={receptionBabies}
                    onChange={(e) => setReceptionBabies(parseNonNeg(e.target.value))}
                    className="w-full min-h-[38px] px-2.5 rounded border border-[#D4C5A3] bg-white text-sm"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="pt-2 flex justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] px-4 rounded-lg border border-[#DFD2B8] bg-white text-xs font-medium cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="min-h-[40px] px-5 rounded-lg bg-[#123D2B] hover:bg-[#194F38] text-[#FFF9EF] text-xs font-medium inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
          >
            {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            <span>Save RSVP</span>
          </button>
        </div>
      </form>
    </ModalShell>
  );
}

export function RsvpHistoryModal({
  guest,
  onClose,
}: {
  guest: InvitationWithRsvp;
  onClose: () => void;
}) {
  const [history, setHistory] = useState<RsvpHistoryRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetchRsvpHistory(guest.id)
      .then((rows) => {
        if (active) setHistory(rows);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load RSVP history.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [guest.id]);

  return (
    <ModalShell
      title="RSVP Edit History"
      subtitle={`${guest.guest_name} · Current edit count: ${guest.rsvp?.edit_count ?? 0}`}
      onClose={onClose}
    >
      {loading ? (
        <div className="py-8 flex flex-col items-center">
          <Loader2 className="w-6 h-6 animate-spin text-[#123D2B]" />
          <p className="mt-2 text-xs text-[#705C43]">Loading edit history...</p>
        </div>
      ) : error ? (
        <div className="rounded-lg border border-[#B9382C]/35 bg-[#FDF3F2] px-3 py-2 text-xs text-[#8B241A]">
          {error}
        </div>
      ) : history.length === 0 ? (
        <div className="py-8 text-center">
          <History className="w-6 h-6 text-[#C5A45D] mx-auto" />
          <p className="mt-2 text-sm font-medium text-[#123D2B]">No prior edits recorded</p>
          <p className="mt-1 text-xs text-[#705C43]">
            Previous snapshots appear automatically whenever an existing RSVP is updated.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {history.map((item) => {
            const prev = item.previous_response ?? {};
            const attendance = String(prev.attendance ?? 'unknown');
            const churchSum =
              Number(prev.church_adults ?? 0) +
              Number(prev.church_children ?? 0) +
              Number(prev.church_babies ?? 0);
            const receptionSum =
              Number(prev.reception_adults ?? 0) +
              Number(prev.reception_children ?? 0) +
              Number(prev.reception_babies ?? 0);

            return (
              <div
                key={item.id}
                className="rounded-lg border border-[#E7DEC8] bg-[#FAF6EC] p-3 text-xs space-y-1"
              >
                <div className="flex items-center justify-between font-medium text-[#123D2B]">
                  <span className="capitalize">Previous Status: {attendance}</span>
                  <span className="text-[#705C43]">
                    {new Date(item.changed_at).toLocaleString()}
                  </span>
                </div>
                <p className="text-[#705C43]">
                  Church: {churchSum} (A:{Number(prev.church_adults ?? 0)}, C:
                  {Number(prev.church_children ?? 0)}, B:{Number(prev.church_babies ?? 0)}) ·
                  Reception: {receptionSum} (A:{Number(prev.reception_adults ?? 0)}, C:
                  {Number(prev.reception_children ?? 0)}, B:{Number(prev.reception_babies ?? 0)})
                </p>
              </div>
            );
          })}
        </div>
      )}
    </ModalShell>
  );
}

export function DeleteGuestConfirmModal({
  guest,
  onClose,
  onConfirm,
}: {
  guest: InvitationWithRsvp;
  onClose: () => void;
  onConfirm: () => Promise<void>;
}) {
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleDelete = async () => {
    setDeleting(true);
    setError(null);
    try {
      await onConfirm();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete invitation.');
      setDeleting(false);
    }
  };

  return (
    <ModalShell
      title="Delete Invitation"
      subtitle="This action permanently removes the guest invitation and linked RSVP."
      onClose={onClose}
    >
      <div className="space-y-4">
        {error && (
          <div className="rounded-lg border border-[#B9382C]/35 bg-[#FDF3F2] px-3 py-2 text-xs text-[#8B241A]">
            {error}
          </div>
        )}
        <p className="text-sm text-[#40382F]">
          Are you sure you want to permanently delete the invitation for{' '}
          <strong className="text-[#123D2B]">{guest.guest_name}</strong> (
          <span className="font-mono text-xs">{guest.whatsapp_number}</span>)?
        </p>
        <div className="flex justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] px-4 rounded-lg border border-[#DFD2B8] bg-white text-xs font-medium cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleDelete}
            disabled={deleting}
            className="min-h-[40px] px-4 rounded-lg bg-[#9A2D22] hover:bg-[#7F231A] text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
          >
            {deleting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
            <span>Confirm Delete</span>
          </button>
        </div>
      </div>
    </ModalShell>
  );
}
