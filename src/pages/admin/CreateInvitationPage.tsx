import { useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Eye,
  KeyRound,
  Loader2,
  MessageCircle,
  Plus,
  Send,
  ShieldAlert,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  createGuestInvitation,
  findInvitationsByWhatsApp,
  markInvitationSent,
} from '../../lib/adminService';
import { buildInvitationUrl } from '../../lib/supabase';
import {
  buildInvitationMessage,
  buildPinMessage,
  buildWhatsAppClickToChatUrl,
  COUNTRY_DIAL_CODES,
  normalizeWhatsAppNumber,
  validateWhatsAppNumber,
} from '../../lib/whatsapp';
import type { CreateInvitationRpcResult } from '../../types/database';

interface CreatedInvitationView {
  result: CreateInvitationRpcResult;
  whatsappNumber: string;
  guestSide: 'Bride' | 'Groom' | 'Other';
  maxGuests: number;
  relativePath: string;
  shareableUrl: string | null;
  isPreviewMode: boolean;
  canSharePublicLink: boolean;
  previewReason: 'configured' | 'localhost' | 'missing';
  invitationMessage: string | null;
  pinMessage: string;
  isSent: boolean;
}

export function CreateInvitationPage() {
  const [guestName, setGuestName] = useState('');
  const [countryCode, setCountryCode] = useState('+91');
  const [localPhone, setLocalPhone] = useState('');
  const [maxGuests, setMaxGuests] = useState<string>('5');
  const [guestSide, setGuestSide] = useState<'Bride' | 'Groom' | 'Other'>('Bride');

  const [formError, setFormError] = useState<string | null>(null);
  const [duplicateMatches, setDuplicateMatches] = useState<
    { id: string; guest_name: string; whatsapp_number: string; is_active: boolean }[]
  >([]);
  const [duplicateConfirmed, setDuplicateConfirmed] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [markingSent, setMarkingSent] = useState(false);
  const [created, setCreated] = useState<CreatedInvitationView | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? null : prev));
      }, 2200);
    } catch {
      setFormError('Clipboard access was blocked by the browser. Please copy manually.');
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setActionMessage(null);

    const trimmedName = guestName.trim();
    if (trimmedName.length < 2) {
      setFormError('Please enter the guest or family name (at least 2 characters).');
      return;
    }

    const normalizedPhone = normalizeWhatsAppNumber(countryCode, localPhone);
    const phoneError = validateWhatsAppNumber(normalizedPhone);
    if (phoneError) {
      setFormError(phoneError);
      return;
    }

    const parsedMax = Number(maxGuests);
    if (!Number.isInteger(parsedMax) || parsedMax < 1 || parsedMax > 50) {
      setFormError('Maximum invited guests must be a whole number between 1 and 50.');
      return;
    }

    setSubmitting(true);
    try {
      // Check for duplicate WhatsApp number unless admin explicitly confirmed creating another
      if (!duplicateConfirmed) {
        const existing = await findInvitationsByWhatsApp(normalizedPhone);
        if (existing.length > 0) {
          setDuplicateMatches(existing);
          setSubmitting(false);
          return;
        }
      }

      const rpcResult = await createGuestInvitation({
        guestName: trimmedName,
        whatsappNumber: normalizedPhone,
        maxGuests: parsedMax,
        guestSide,
      });

      const linkInfo = buildInvitationUrl(rpcResult.invitation_token);
      const invitationMessage =
        linkInfo.canSharePublicLink && linkInfo.shareableUrl
          ? buildInvitationMessage({
              guestName: rpcResult.guest_name,
              invitationUrl: linkInfo.shareableUrl,
            })
          : null;
      const pinMessage = buildPinMessage({
        guestName: rpcResult.guest_name,
        pin: rpcResult.pin,
      });

      setCreated({
        result: rpcResult,
        whatsappNumber: normalizedPhone,
        guestSide,
        maxGuests: parsedMax,
        relativePath: linkInfo.relativePath,
        shareableUrl: linkInfo.shareableUrl,
        isPreviewMode: linkInfo.isPreviewMode,
        canSharePublicLink: linkInfo.canSharePublicLink,
        previewReason: linkInfo.previewReason,
        invitationMessage,
        pinMessage,
        isSent: false,
      });
      setDuplicateMatches([]);
      setDuplicateConfirmed(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to create invitation.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleMarkSent = async () => {
    if (!created || created.isSent) return;
    setMarkingSent(true);
    setActionMessage(null);
    try {
      await markInvitationSent(created.result.id, true);
      setCreated((prev) => (prev ? { ...prev, isSent: true } : prev));
      setActionMessage('Invitation marked as sent.');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to mark invitation as sent.');
    } finally {
      setMarkingSent(false);
    }
  };

  const handleReset = () => {
    setCreated(null);
    setGuestName('');
    setLocalPhone('');
    setCountryCode('+91');
    setMaxGuests('5');
    setGuestSide('Bride');
    setFormError(null);
    setDuplicateMatches([]);
    setDuplicateConfirmed(false);
    setActionMessage(null);
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <p className="font-ornament text-[11px] tracking-[0.22em] uppercase text-[#98752F]">
          Invitations
        </p>
        <h1 className="font-serif text-3xl font-semibold text-[#123D2B]">Create Invitation</h1>
        <p className="mt-1 text-sm text-[#705C43]">
          Generate a secure personal link and 6-digit PIN via Supabase for a guest or family.
        </p>
      </div>

      {formError && (
        <div
          role="alert"
          className="rounded-xl border border-[#B9382C]/35 bg-[#FDF3F2] px-4 py-3 text-sm text-[#8B241A]"
        >
          {formError}
        </div>
      )}

      {!created ? (
        <form
          onSubmit={handleSubmit}
          className="rounded-xl bg-[#FFFDF9] border border-[#DFD2B8] p-5 sm:p-7 shadow-xs space-y-5"
          noValidate
        >
          <div>
            <label
              htmlFor="guest-name"
              className="block text-xs font-semibold uppercase tracking-wider text-[#123D2B] mb-1.5"
            >
              Guest or Family Name <span className="text-[#9A2D22]">*</span>
            </label>
            <input
              id="guest-name"
              type="text"
              required
              value={guestName}
              onChange={(e) => setGuestName(e.target.value)}
              placeholder="e.g. Mr. Thomas & Family"
              className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-[#D4C5A3] bg-white text-sm text-[#2D261F] placeholder:text-[#A3937D] focus:outline-none focus:ring-2 focus:ring-[#123D2B]/25 focus:border-[#123D2B]"
            />
          </div>

          <div>
            <label
              htmlFor="whatsapp-number"
              className="block text-xs font-semibold uppercase tracking-wider text-[#123D2B] mb-1.5"
            >
              WhatsApp Number <span className="text-[#9A2D22]">*</span>
            </label>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <select
                aria-label="Country code"
                value={countryCode}
                onChange={(e) => {
                  setCountryCode(e.target.value);
                  setDuplicateMatches([]);
                  setDuplicateConfirmed(false);
                }}
                className="sm:w-52 min-h-[44px] px-3 py-2 rounded-lg border border-[#D4C5A3] bg-white text-sm text-[#2D261F] focus:outline-none focus:ring-2 focus:ring-[#123D2B]/25 focus:border-[#123D2B]"
              >
                {COUNTRY_DIAL_CODES.map((dial) => (
                  <option key={dial.code} value={dial.code}>
                    {dial.label}
                  </option>
                ))}
              </select>

              <input
                id="whatsapp-number"
                type="tel"
                inputMode="numeric"
                required
                value={localPhone}
                onChange={(e) => {
                  setLocalPhone(e.target.value);
                  setDuplicateMatches([]);
                  setDuplicateConfirmed(false);
                }}
                placeholder="9876543210"
                className="flex-1 min-h-[44px] px-3.5 py-2 rounded-lg border border-[#D4C5A3] bg-white text-sm text-[#2D261F] placeholder:text-[#A3937D] focus:outline-none focus:ring-2 focus:ring-[#123D2B]/25 focus:border-[#123D2B]"
              />
            </div>
            <p className="mt-1.5 text-xs text-[#705C43]">
              Include the country code (default +91). Stored as{' '}
              <span className="font-mono text-[#123D2B]">
                {normalizeWhatsAppNumber(countryCode, localPhone || 'XXXXXXXXXX')}
              </span>
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="max-guests"
                className="block text-xs font-semibold uppercase tracking-wider text-[#123D2B] mb-1.5"
              >
                Maximum Invited Guests <span className="text-[#9A2D22]">*</span>
              </label>
              <input
                id="max-guests"
                type="number"
                min={1}
                max={50}
                step={1}
                required
                value={maxGuests}
                onChange={(e) => setMaxGuests(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-[#D4C5A3] bg-white text-sm text-[#2D261F] focus:outline-none focus:ring-2 focus:ring-[#123D2B]/25 focus:border-[#123D2B]"
              />
            </div>

            <div>
              <label
                htmlFor="guest-side"
                className="block text-xs font-semibold uppercase tracking-wider text-[#123D2B] mb-1.5"
              >
                Guest Side <span className="text-[#9A2D22]">*</span>
              </label>
              <select
                id="guest-side"
                value={guestSide}
                onChange={(e) => setGuestSide(e.target.value as 'Bride' | 'Groom' | 'Other')}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-[#D4C5A3] bg-white text-sm text-[#2D261F] focus:outline-none focus:ring-2 focus:ring-[#123D2B]/25 focus:border-[#123D2B]"
              >
                <option value="Bride">Bride (Ancy)</option>
                <option value="Groom">Groom (Jackson)</option>
                <option value="Other">Other</option>
              </select>
            </div>
          </div>

          {/* Duplicate WhatsApp Number Warning */}
          {duplicateMatches.length > 0 && !duplicateConfirmed && (
            <div
              role="alert"
              className="rounded-xl border border-[#C5A45D] bg-[#FFF8E6] p-4 space-y-2.5"
            >
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="w-5 h-5 text-[#98752F] shrink-0 mt-0.5" aria-hidden="true" />
                <div className="text-sm text-[#5C461B]">
                  <p className="font-semibold text-[#123D2B]">
                    Duplicate WhatsApp Number Detected
                  </p>
                  <p className="mt-1 text-xs sm:text-sm">
                    An invitation already exists for{' '}
                    <span className="font-mono font-medium">
                      {duplicateMatches[0].whatsapp_number}
                    </span>
                    :
                  </p>
                  <ul className="mt-1.5 list-disc list-inside text-xs space-y-0.5">
                    {duplicateMatches.map((m) => (
                      <li key={m.id}>
                        <strong>{m.guest_name}</strong> ({m.is_active ? 'Active' : 'Disabled'})
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setDuplicateConfirmed(true)}
                  className="min-h-[38px] px-3.5 rounded-lg bg-[#98752F] hover:bg-[#7D5F23] text-white text-xs font-medium cursor-pointer"
                >
                  Confirm &amp; Allow Duplicate
                </button>
                <button
                  type="button"
                  onClick={() => setDuplicateMatches([])}
                  className="min-h-[38px] px-3.5 rounded-lg border border-[#C5A45D]/60 bg-white text-xs font-medium text-[#40382F] cursor-pointer"
                >
                  Edit Number
                </button>
              </div>
            </div>
          )}

          {duplicateConfirmed && (
            <p className="text-xs font-medium text-[#98752F]">
              Duplicate number acknowledged. Click &ldquo;Generate Invitation&rdquo; to proceed.
            </p>
          )}

          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              type="submit"
              disabled={submitting}
              className="min-h-[46px] px-6 rounded-lg bg-[#123D2B] hover:bg-[#194F38] disabled:opacity-60 text-[#FFF9EF] border border-[#C5A45D]/60 text-sm font-medium inline-flex items-center gap-2 cursor-pointer transition-colors"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  <span>Generating Invitation...</span>
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4 text-[#E6CE8C]" aria-hidden="true" />
                  <span>Generate Invitation</span>
                </>
              )}
            </button>
          </div>
        </form>
      ) : (
        /* Created Invitation Result Card */
        <div className="rounded-xl bg-[#FFFDF9] border border-[#C5A45D]/60 p-5 sm:p-7 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#EFE7D6]">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-full bg-[#E7F3EB] text-[#175A36] flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#175A36]">
                  Invitation Created
                </p>
                <h2 className="font-serif text-2xl font-semibold text-[#123D2B]">
                  {created.result.guest_name}
                </h2>
                <p className="text-xs text-[#705C43]">
                  {created.guestSide} Side · Max {created.maxGuests} guests ·{' '}
                  <span className="font-mono">{created.whatsappNumber}</span>
                </p>
              </div>
            </div>

            <span
              className={`inline-flex items-center self-start px-3 py-1 rounded-full text-xs font-medium ${
                created.isSent
                  ? 'bg-[#E7F3EB] text-[#175A36]'
                  : 'bg-[#FFF5DF] text-[#856422] border border-[#C5A45D]/40'
              }`}
            >
              {created.isSent ? 'Marked as Sent' : 'Not Yet Marked Sent'}
            </span>
          </div>

          {actionMessage && (
            <div className="rounded-lg border border-[#175A36]/30 bg-[#E7F3EB] px-3.5 py-2 text-xs sm:text-sm text-[#175A36]">
              {actionMessage}
            </div>
          )}

          {/* Security Notice for One-Time PIN Display */}
          <div className="rounded-lg border border-[#C5A45D]/60 bg-[#FFF9E8] px-4 py-3 flex items-start gap-2.5 text-xs sm:text-sm text-[#5C461B]">
            <ShieldAlert className="w-4 h-4 text-[#98752F] shrink-0 mt-0.5" aria-hidden="true" />
            <p>
              The 6-digit PIN is only displayed right now upon creation and is never saved in
              plaintext. Copy or send both the invitation link and the private PIN message before
              leaving this screen.
            </p>
          </div>

          {/* Link & PIN Boxes */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2 rounded-lg bg-[#F9F6ED] border border-[#E5DAC2] p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-[#705C43]">
                  Personal Invitation URL
                </span>
                {created.isPreviewMode && (
                  <span className="px-2 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wider bg-[#FFF0D4] text-[#856422] border border-[#C5A45D]/50">
                    Preview Mode
                  </span>
                )}
              </div>

              {created.canSharePublicLink && created.shareableUrl ? (
                <p className="font-mono text-xs sm:text-sm text-[#123D2B] break-all">
                  {created.shareableUrl}
                </p>
              ) : (
                <div className="rounded-lg border border-[#C5A45D]/55 bg-[#FFF8E6] px-3 py-2.5 space-y-1">
                  <p className="text-xs font-medium text-[#5C461B]">
                    {created.previewReason === 'localhost'
                      ? 'Website is in Preview Mode (VITE_PUBLIC_SITE_URL currently points to localhost).'
                      : 'Website is in Preview Mode (VITE_PUBLIC_SITE_URL is not configured yet).'}
                  </p>
                  <p className="text-[11px] text-[#705C43]">
                    Shareable public URLs and WhatsApp invitation sharing are disabled until your
                    live domain is configured. Your guest token route{' '}
                    <span className="font-mono text-[#123D2B]">{created.relativePath}</span> is
                    saved and will remain valid after deployment.
                  </p>
                </div>
              )}

              <div className="pt-1 flex flex-wrap gap-2">
                <Link
                  to={`${created.relativePath}?preview=admin`}
                  state={{ fromAdmin: '/admin/invitations/new', adminPreview: true }}
                  className="min-h-[38px] px-3.5 rounded-lg bg-[#123D2B] hover:bg-[#194F38] border border-[#C5A45D]/60 text-xs font-medium text-[#FFF9EF] inline-flex items-center gap-1.5 transition-colors"
                >
                  <Eye className="w-3.5 h-3.5 text-[#E6CE8C]" aria-hidden="true" />
                  <span>Preview Guest Invitation</span>
                </Link>

                <button
                  type="button"
                  disabled={!created.canSharePublicLink || !created.shareableUrl}
                  title={
                    created.canSharePublicLink
                      ? 'Copy shareable invitation URL'
                      : 'Disabled in Preview Mode until VITE_PUBLIC_SITE_URL is set to a public domain'
                  }
                  onClick={() => {
                    if (created.shareableUrl) {
                      void copyText('link', created.shareableUrl);
                    }
                  }}
                  className="min-h-[38px] px-3 rounded-lg bg-white border border-[#C5A45D]/55 text-xs font-medium text-[#123D2B] hover:bg-[#F3EBDD] disabled:opacity-45 disabled:cursor-not-allowed inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {copiedKey === 'link' ? (
                    <Check className="w-3.5 h-3.5 text-[#175A36]" />
                  ) : (
                    <Copy className="w-3.5 h-3.5 text-[#98752F]" />
                  )}
                  <span>{copiedKey === 'link' ? 'Copied Link' : 'Copy Link'}</span>
                </button>
              </div>
            </div>

            <div className="rounded-lg bg-[#123D2B] text-[#FFF9EF] border border-[#C5A45D]/60 p-4 flex flex-col justify-between space-y-2">
              <div className="flex items-center gap-1.5 text-xs uppercase tracking-wider text-[#E6CE8C]">
                <KeyRound className="w-3.5 h-3.5" aria-hidden="true" />
                <span>6-Digit PIN</span>
              </div>
              <p className="font-mono text-3xl font-semibold tracking-[0.22em] text-center py-1">
                {created.result.pin}
              </p>
              <button
                type="button"
                onClick={() => void copyText('pin', created.result.pin)}
                className="w-full min-h-[38px] px-3 rounded-lg bg-[#1D5339] hover:bg-[#246646] border border-[#C5A45D]/50 text-xs font-medium text-[#FFF9EF] inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                {copiedKey === 'pin' ? (
                  <Check className="w-3.5 h-3.5 text-[#E6CE8C]" />
                ) : (
                  <Copy className="w-3.5 h-3.5 text-[#E6CE8C]" />
                )}
                <span>{copiedKey === 'pin' ? 'Copied PIN' : 'Copy PIN'}</span>
              </button>
            </div>
          </div>

          {/* Message Copy & WhatsApp Delivery Controls */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-lg border border-[#E5DAC2] bg-[#FAF6EC] p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#123D2B]">
                  1. Personalised Invitation Message
                </h3>
                {created.isPreviewMode && (
                  <span className="px-2 py-0.5 rounded text-[10px] font-semibold uppercase bg-[#FFF0D4] text-[#856422] border border-[#C5A45D]/40">
                    Sharing Disabled
                  </span>
                )}
              </div>

              {created.canSharePublicLink && created.invitationMessage ? (
                <pre className="whitespace-pre-wrap font-sans text-xs text-[#40382F] bg-white border border-[#EAE0CA] rounded-lg p-3 max-h-44 overflow-y-auto">
                  {created.invitationMessage}
                </pre>
              ) : (
                <div className="rounded-lg border border-[#C5A45D]/50 bg-[#FFFDF9] p-3 text-xs text-[#5C461B] space-y-1.5">
                  <p className="font-medium text-[#123D2B]">
                    Public WhatsApp invitation sharing is disabled in Preview Mode.
                  </p>
                  <p className="text-[#705C43]">
                    Configure <span className="font-mono">VITE_PUBLIC_SITE_URL</span> with your
                    deployed public domain to generate shareable invitation messages and links. You
                    can test this invitation internally using{' '}
                    <strong>Preview Guest Invitation</strong> above.
                  </p>
                </div>
              )}

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={!created.canSharePublicLink || !created.invitationMessage}
                  onClick={() => {
                    if (created.invitationMessage) {
                      void copyText('inviteMsg', created.invitationMessage);
                    }
                  }}
                  className="min-h-[40px] px-3.5 rounded-lg bg-white border border-[#C5A45D]/55 text-xs font-medium text-[#123D2B] hover:bg-[#F3EBDD] disabled:opacity-45 disabled:cursor-not-allowed inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {copiedKey === 'inviteMsg' ? (
                    <Check className="w-3.5 h-3.5 text-[#175A36]" />
                  ) : (
                    <Copy className="w-3.5 h-3.5 text-[#98752F]" />
                  )}
                  <span>
                    {copiedKey === 'inviteMsg' ? 'Copied Message' : 'Copy Invitation Message'}
                  </span>
                </button>

                {created.canSharePublicLink && created.invitationMessage ? (
                  <a
                    href={buildWhatsAppClickToChatUrl(
                      created.whatsappNumber,
                      created.invitationMessage
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[40px] px-3.5 rounded-lg bg-[#123D2B] hover:bg-[#194F38] text-[#FFF9EF] text-xs font-medium inline-flex items-center gap-1.5"
                  >
                    <MessageCircle className="w-3.5 h-3.5 text-[#E6CE8C]" aria-hidden="true" />
                    <span>Send Invitation via WhatsApp</span>
                  </a>
                ) : (
                  <button
                    type="button"
                    disabled
                    title="Public WhatsApp invitation sharing is disabled until VITE_PUBLIC_SITE_URL is configured"
                    className="min-h-[40px] px-3.5 rounded-lg bg-[#123D2B]/45 text-[#FFF9EF] text-xs font-medium inline-flex items-center gap-1.5 cursor-not-allowed"
                  >
                    <MessageCircle className="w-3.5 h-3.5 text-[#E6CE8C]" aria-hidden="true" />
                    <span>Send Invitation via WhatsApp</span>
                  </button>
                )}
              </div>
            </div>

            <div className="rounded-lg border border-[#E5DAC2] bg-[#FAF6EC] p-4 space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[#123D2B]">
                2. Separate Private PIN Message
              </h3>
              <pre className="whitespace-pre-wrap font-sans text-xs text-[#40382F] bg-white border border-[#EAE0CA] rounded-lg p-3 max-h-44 overflow-y-auto">
                {created.pinMessage}
              </pre>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => void copyText('pinMsg', created.pinMessage)}
                  className="min-h-[40px] px-3.5 rounded-lg bg-white border border-[#C5A45D]/55 text-xs font-medium text-[#123D2B] hover:bg-[#F3EBDD] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {copiedKey === 'pinMsg' ? (
                    <Check className="w-3.5 h-3.5 text-[#175A36]" />
                  ) : (
                    <Copy className="w-3.5 h-3.5 text-[#98752F]" />
                  )}
                  <span>
                    {copiedKey === 'pinMsg' ? 'Copied PIN Message' : 'Copy Private PIN Message'}
                  </span>
                </button>
                {created.canSharePublicLink ? (
                  <a
                    href={buildWhatsAppClickToChatUrl(created.whatsappNumber, created.pinMessage)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[40px] px-3.5 rounded-lg bg-[#123D2B] hover:bg-[#194F38] text-[#FFF9EF] text-xs font-medium inline-flex items-center gap-1.5"
                  >
                    <MessageCircle className="w-3.5 h-3.5 text-[#E6CE8C]" aria-hidden="true" />
                    <span>Send PIN via WhatsApp</span>
                  </a>
                ) : (
                  <button
                    type="button"
                    disabled
                    title="WhatsApp sharing is disabled in Preview Mode until VITE_PUBLIC_SITE_URL is configured"
                    className="min-h-[40px] px-3.5 rounded-lg bg-[#123D2B]/45 text-[#FFF9EF] text-xs font-medium inline-flex items-center gap-1.5 cursor-not-allowed"
                  >
                    <MessageCircle className="w-3.5 h-3.5 text-[#E6CE8C]" aria-hidden="true" />
                    <span>Send PIN via WhatsApp</span>
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Manual Sent Confirmation & Next Invitation */}
          <div className="pt-3 border-t border-[#EFE7D6] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-xs text-[#705C43]">
              Opening WhatsApp does not automatically mark an invitation as sent. Confirm delivery
              manually below.
            </p>
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={handleMarkSent}
                disabled={created.isSent || markingSent}
                className="min-h-[42px] px-4 rounded-lg bg-[#175A36] hover:bg-[#134B2D] disabled:opacity-60 text-white text-xs sm:text-sm font-medium inline-flex items-center gap-2 cursor-pointer"
              >
                {markingSent ? (
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Send className="w-4 h-4" aria-hidden="true" />
                )}
                <span>{created.isSent ? 'Marked as Sent' : 'Mark as Sent'}</span>
              </button>

              <button
                type="button"
                onClick={handleReset}
                className="min-h-[42px] px-4 rounded-lg border border-[#C5A45D]/70 bg-white hover:bg-[#F3EBDD] text-xs sm:text-sm font-medium text-[#123D2B] inline-flex items-center gap-2 cursor-pointer"
              >
                <Plus className="w-4 h-4 text-[#98752F]" aria-hidden="true" />
                <span>Create Another Invitation</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
