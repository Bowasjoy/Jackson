import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Ban,
  Check,
  CheckCircle2,
  ClipboardEdit,
  Copy,
  Download,
  Edit3,
  Eye,
  History,
  Loader2,
  MessageCircle,
  RefreshCw,
  Search,
  Send,
  Ticket,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  DeleteGuestConfirmModal,
  EditGuestModal,
  GuestDetailsModal,
  ManualRsvpModal,
  RsvpHistoryModal,
} from '../../components/admin/GuestModals';
import {
  buildGuestsCsv,
  deleteInvitationRecord,
  fetchAllGuestsWithRsvps,
  formatGuestSide,
  formatRsvpStatus,
  getChurchTotal,
  getReceptionTotal,
  markInvitationSent,
  setInvitationActive,
} from '../../lib/adminService';
import { buildInvitationUrl, resolvePublicSiteUrl, supabase } from '../../lib/supabase';
import { buildInvitationMessage, buildWhatsAppClickToChatUrl } from '../../lib/whatsapp';
import type { InvitationWithRsvp } from '../../types/database';

type ModalState =
  | { type: 'details'; guest: InvitationWithRsvp }
  | { type: 'edit'; guest: InvitationWithRsvp }
  | { type: 'rsvp'; guest: InvitationWithRsvp }
  | { type: 'history'; guest: InvitationWithRsvp }
  | { type: 'delete'; guest: InvitationWithRsvp }
  | null;

export function GuestManagementPage() {
  const [guests, setGuests] = useState<InvitationWithRsvp[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [bannerNotice, setBannerNotice] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [inviteStatusFilter, setInviteStatusFilter] = useState<
    'all' | 'sent' | 'unsent' | 'active' | 'disabled'
  >('all');
  const [rsvpFilter, setRsvpFilter] = useState<'all' | 'accepted' | 'declined' | 'pending'>('all');
  const [sideFilter, setSideFilter] = useState<'all' | 'Bride' | 'Groom' | 'Other'>('all');

  const [modal, setModal] = useState<ModalState>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const publicSite = resolvePublicSiteUrl();

  const loadGuests = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);

    try {
      const data = await fetchAllGuestsWithRsvps();
      setGuests(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load guest registry.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadGuests(false);
  }, [loadGuests]);

  // Live synchronisation via Supabase Realtime and tab/focus re-sync
  useEffect(() => {
    const syncSilently = () => {
      void loadGuests(true);
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        syncSilently();
      }
    };

    window.addEventListener('focus', syncSilently);
    document.addEventListener('visibilitychange', handleVisibility);

    const client = supabase;
    const channel = client
      ? client
          .channel('admin-guests-live-sync')
          .on(
            'postgres_changes',
            { event: '*', schema: 'public', table: 'rsvp_responses' },
            syncSilently
          )
          .on(
            'postgres_changes',
            { event: '*', schema: 'public', table: 'invitations' },
            syncSilently
          )
          .subscribe()
      : null;

    return () => {
      window.removeEventListener('focus', syncSilently);
      document.removeEventListener('visibilitychange', handleVisibility);
      if (client && channel) {
        void client.removeChannel(channel);
      }
    };
  }, [loadGuests]);

  const filteredGuests = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return guests.filter((g) => {
      if (query) {
        const matchesName = g.guest_name.toLowerCase().includes(query);
        const matchesPhone = g.whatsapp_number.toLowerCase().includes(query);
        if (!matchesName && !matchesPhone) return false;
      }

      if (inviteStatusFilter === 'sent' && !g.is_sent) return false;
      if (inviteStatusFilter === 'unsent' && g.is_sent) return false;
      if (inviteStatusFilter === 'active' && !g.is_active) return false;
      if (inviteStatusFilter === 'disabled' && g.is_active) return false;

      const status = formatRsvpStatus(g.rsvp).toLowerCase();
      if (rsvpFilter !== 'all' && status !== rsvpFilter) return false;

      const side = formatGuestSide(g.guest_side);
      if (sideFilter !== 'all' && side !== sideFilter) return false;

      return true;
    });
  }, [guests, searchQuery, inviteStatusFilter, rsvpFilter, sideFilter]);

  const handleCopyInviteLink = async (guest: InvitationWithRsvp) => {
    const { shareableUrl, canSharePublicLink } = buildInvitationUrl(guest.invitation_token);
    if (!canSharePublicLink || !shareableUrl) return;
    try {
      await navigator.clipboard.writeText(shareableUrl);
      setCopiedId(guest.id);
      setTimeout(() => {
        setCopiedId((prev) => (prev === guest.id ? null : prev));
      }, 2000);
    } catch {
      setError('Clipboard access was blocked by the browser. Open View Details to copy the link manually.');
    }
  };

  const handleToggleSent = async (guest: InvitationWithRsvp) => {
    setBusyId(guest.id);
    setError(null);
    try {
      await markInvitationSent(guest.id, !guest.is_sent);
      setBannerNotice(
        !guest.is_sent
          ? `${guest.guest_name} marked as Sent.`
          : `${guest.guest_name} marked as Not Sent.`
      );
      await loadGuests(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update sent status.');
    } finally {
      setBusyId(null);
    }
  };

  const handleToggleActive = async (guest: InvitationWithRsvp) => {
    setBusyId(guest.id);
    setError(null);
    try {
      await setInvitationActive(guest.id, !guest.is_active);
      setBannerNotice(
        !guest.is_active
          ? `${guest.guest_name} invitation enabled.`
          : `${guest.guest_name} invitation disabled.`
      );
      await loadGuests(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update invitation status.');
    } finally {
      setBusyId(null);
    }
  };

  const handleExportCsv = () => {
    const csv = buildGuestsCsv(filteredGuests);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `wedding-guests-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const getWhatsAppResendUrl = (guest: InvitationWithRsvp): string | null => {
    const { shareableUrl, canSharePublicLink } = buildInvitationUrl(guest.invitation_token);
    if (!canSharePublicLink || !shareableUrl) return null;
    const msg = buildInvitationMessage({
      guestName: guest.guest_name,
      invitationUrl: shareableUrl,
    });
    return buildWhatsAppClickToChatUrl(guest.whatsapp_number, msg);
  };

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="font-ornament text-[11px] tracking-[0.22em] uppercase text-[#98752F]">
            Registry
          </p>
          <h1 className="font-serif text-3xl font-semibold text-[#123D2B]">Guest Management</h1>
          <p className="mt-1 text-sm text-[#705C43]">
            Search guests, manage invitation status, record manual RSVPs, and export attendance.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void loadGuests(true)}
            disabled={loading || refreshing}
            className="min-h-[40px] px-3.5 rounded-lg border border-[#C5A45D]/60 bg-[#FFFDF9] hover:bg-[#F3EBDD] text-xs font-medium text-[#123D2B] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-[#98752F] ${refreshing ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filteredGuests.length === 0}
            className="min-h-[40px] px-3.5 rounded-lg border border-[#C5A45D]/60 bg-[#FFFDF9] hover:bg-[#F3EBDD] disabled:opacity-50 text-xs font-medium text-[#123D2B] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-[#98752F]" />
            <span>Export CSV</span>
          </button>

          <Link
            to="/admin/invitations/new"
            className="min-h-[40px] px-3.5 rounded-lg bg-[#123D2B] hover:bg-[#194F38] border border-[#C5A45D]/60 text-xs font-medium text-[#FFF9EF] inline-flex items-center gap-1.5"
          >
            <UserPlus className="w-3.5 h-3.5 text-[#E6CE8C]" />
            <span>New Invitation</span>
          </Link>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-[#B9382C]/35 bg-[#FDF3F2] px-4 py-3 text-sm text-[#8B241A]"
        >
          {error}
        </div>
      )}

      {bannerNotice && (
        <div className="rounded-xl border border-[#175A36]/30 bg-[#E7F3EB] px-4 py-2.5 text-xs sm:text-sm text-[#175A36] flex items-center justify-between">
          <span>{bannerNotice}</span>
          <button
            type="button"
            onClick={() => setBannerNotice(null)}
            className="text-xs underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {publicSite.isPreviewMode && (
        <div className="rounded-xl border border-[#C5A45D]/60 bg-[#FFF8E6] px-4 py-3 text-xs sm:text-sm text-[#5C461B] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <span className="inline-block mr-2 px-2 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wider bg-[#FFF0D4] text-[#856422] border border-[#C5A45D]/50">
              Preview Mode
            </span>
            <span>
              {publicSite.reason === 'localhost'
                ? 'VITE_PUBLIC_SITE_URL points to localhost. '
                : 'VITE_PUBLIC_SITE_URL is not configured yet. '}
              Public URL copying and WhatsApp invitation sharing are disabled until deployment;
              use <strong>Preview Guest Invitation</strong> to test internally.
            </span>
          </div>
        </div>
      )}

      {/* Search & Filter Toolbar */}
      <div className="rounded-xl bg-[#FFFDF9] border border-[#DFD2B8] p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative">
          <Search
            className="w-4 h-4 text-[#705C43] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search name or WhatsApp..."
            aria-label="Search guests by name or WhatsApp number"
            className="w-full min-h-[42px] pl-9 pr-3 rounded-lg border border-[#D4C5A3] bg-white text-sm text-[#2D261F] placeholder:text-[#A3937D] focus:outline-none focus:ring-2 focus:ring-[#123D2B]/25"
          />
        </div>

        <select
          aria-label="Filter by invitation status"
          value={inviteStatusFilter}
          onChange={(e) =>
            setInviteStatusFilter(
              e.target.value as 'all' | 'sent' | 'unsent' | 'active' | 'disabled'
            )
          }
          className="w-full min-h-[42px] px-3 rounded-lg border border-[#D4C5A3] bg-white text-sm text-[#2D261F]"
        >
          <option value="all">All Invitation Statuses</option>
          <option value="sent">Sent Only</option>
          <option value="unsent">Not Yet Sent</option>
          <option value="active">Active Invitations</option>
          <option value="disabled">Disabled Invitations</option>
        </select>

        <select
          aria-label="Filter by RSVP status"
          value={rsvpFilter}
          onChange={(e) =>
            setRsvpFilter(e.target.value as 'all' | 'accepted' | 'declined' | 'pending')
          }
          className="w-full min-h-[42px] px-3 rounded-lg border border-[#D4C5A3] bg-white text-sm text-[#2D261F]"
        >
          <option value="all">All RSVP Statuses</option>
          <option value="accepted">Accepted</option>
          <option value="declined">Declined</option>
          <option value="pending">Pending</option>
        </select>

        <select
          aria-label="Filter by guest side"
          value={sideFilter}
          onChange={(e) => setSideFilter(e.target.value as 'all' | 'Bride' | 'Groom' | 'Other')}
          className="w-full min-h-[42px] px-3 rounded-lg border border-[#D4C5A3] bg-white text-sm text-[#2D261F]"
        >
          <option value="all">All Sides (Bride &amp; Groom)</option>
          <option value="Bride">Bride Side</option>
          <option value="Groom">Groom Side</option>
          <option value="Other">Other</option>
        </select>
      </div>

      {loading ? (
        <div className="rounded-xl border border-[#DFD2B8] bg-[#FFFDF9] p-12 flex flex-col items-center justify-center">
          <Loader2 className="w-7 h-7 animate-spin text-[#123D2B]" />
          <p className="mt-3 text-sm text-[#705C43]">Loading guest list...</p>
        </div>
      ) : error ? (
        <div className="rounded-xl border border-[#DFD2B8] bg-[#FFFDF9] p-8 text-center">
          <p className="font-serif text-xl font-semibold text-[#123D2B]">
            Unable to load guest registry
          </p>
          <p className="mt-1 text-sm text-[#705C43]">
            Please resolve the database permission error above and click Refresh.
          </p>
        </div>
      ) : filteredGuests.length === 0 ? (
        <div className="rounded-xl border border-[#DFD2B8] bg-[#FFFDF9] p-10 text-center">
          <p className="font-serif text-xl font-semibold text-[#123D2B]">
            {guests.length === 0 ? 'No guest invitations found' : 'No guests match your filters'}
          </p>
          <p className="mt-1 text-sm text-[#705C43]">
            {guests.length === 0
              ? 'Create your first guest invitation to start managing RSVPs.'
              : 'Try adjusting your search term or filter dropdowns.'}
          </p>
        </div>
      ) : (
        <>
          {/* Desktop Table View */}
          <div className="hidden lg:block rounded-xl bg-[#FFFDF9] border border-[#DFD2B8] shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-[#F5EFE2] border-b border-[#E5DAC2] text-[11px] font-semibold uppercase tracking-wider text-[#705C43]">
                    <th className="py-3 px-4">Guest &amp; WhatsApp</th>
                    <th className="py-3 px-3">Side</th>
                    <th className="py-3 px-3">Max</th>
                    <th className="py-3 px-3">Sent</th>
                    <th className="py-3 px-3">RSVP</th>
                    <th className="py-3 px-3">Church</th>
                    <th className="py-3 px-3">Reception</th>
                    <th className="py-3 px-3">Edits</th>
                    <th className="py-3 px-3">Updated</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFE7D6]">
                  {filteredGuests.map((guest) => {
                    const status = formatRsvpStatus(guest.rsvp);
                    const lastUpdated =
                      guest.rsvp?.updated_at || guest.rsvp?.submitted_at || guest.created_at;
                    const isBusy = busyId === guest.id;

                    return (
                      <tr
                        key={guest.id}
                        className={`hover:bg-[#FAF6EC]/75 ${!guest.is_active ? 'opacity-65' : ''}`}
                      >
                        <td className="py-3 px-4">
                          <div className="font-medium text-[#123D2B] flex items-center gap-2">
                            <span>{guest.guest_name}</span>
                            {!guest.is_active && (
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold uppercase bg-[#ECE7DD] text-[#705C43]">
                                Disabled
                              </span>
                            )}
                          </div>
                          <div className="font-mono text-xs text-[#705C43]">
                            {guest.whatsapp_number}
                          </div>
                        </td>
                        <td className="py-3 px-3 text-xs text-[#40382F]">
                          {formatGuestSide(guest.guest_side)}
                        </td>
                        <td className="py-3 px-3 tabular-nums text-[#123D2B] font-medium">
                          {guest.max_guests}
                        </td>
                        <td className="py-3 px-3">
                          <span
                            className={`inline-flex px-2 py-0.5 rounded-full text-[11px] font-medium ${
                              guest.is_sent
                                ? 'bg-[#E7F3EB] text-[#175A36]'
                                : 'bg-[#FFF5DF] text-[#856422]'
                            }`}
                          >
                            {guest.is_sent ? 'Sent' : 'Not Sent'}
                          </span>
                        </td>
                        <td className="py-3 px-3">
                          <span
                            className={`inline-flex px-2 py-0.5 rounded-full text-[11px] font-medium ${
                              status === 'Accepted'
                                ? 'bg-[#E7F3EB] text-[#175A36]'
                                : status === 'Declined'
                                  ? 'bg-[#FCECEB] text-[#9A2D22]'
                                  : 'bg-[#F2ECE0] text-[#705C43]'
                            }`}
                          >
                            {status}
                          </span>
                        </td>
                        <td className="py-3 px-3 tabular-nums">{getChurchTotal(guest.rsvp)}</td>
                        <td className="py-3 px-3 tabular-nums">{getReceptionTotal(guest.rsvp)}</td>
                        <td className="py-3 px-3 tabular-nums text-[#705C43]">
                          {guest.rsvp?.edit_count ?? 0}
                        </td>
                        <td className="py-3 px-3 text-xs text-[#705C43] whitespace-nowrap">
                          {new Date(lastUpdated).toLocaleDateString()}
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center justify-end gap-1">
                            <Link
                              to={`/i/${encodeURIComponent(guest.invitation_token)}?preview=admin`}
                              state={{ fromAdmin: '/admin/guests', adminPreview: true }}
                              title="Preview Guest Invitation"
                              aria-label={`Preview guest invitation for ${guest.guest_name}`}
                              className="px-2 py-1 rounded bg-[#123D2B] hover:bg-[#194F38] text-[#FFF9EF] text-[11px] font-medium inline-flex items-center gap-1 whitespace-nowrap"
                            >
                              <Ticket className="w-3.5 h-3.5 text-[#E6CE8C]" />
                              <span>Preview</span>
                            </Link>
                            <button
                              type="button"
                              title="View details"
                              onClick={() => setModal({ type: 'details', guest })}
                              className="p-1.5 rounded hover:bg-[#EFE7D6] text-[#123D2B] cursor-pointer"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              title="Edit guest"
                              onClick={() => setModal({ type: 'edit', guest })}
                              className="p-1.5 rounded hover:bg-[#EFE7D6] text-[#123D2B] cursor-pointer"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              title="Record / Update RSVP"
                              onClick={() => setModal({ type: 'rsvp', guest })}
                              className="p-1.5 rounded hover:bg-[#EFE7D6] text-[#175A36] cursor-pointer"
                            >
                              <ClipboardEdit className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              disabled={!publicSite.canSharePublicLink}
                              title={
                                publicSite.canSharePublicLink
                                  ? 'Copy invitation link'
                                  : 'Disabled in Preview Mode until VITE_PUBLIC_SITE_URL is configured'
                              }
                              onClick={() => void handleCopyInviteLink(guest)}
                              className="p-1.5 rounded hover:bg-[#EFE7D6] text-[#98752F] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                            >
                              {copiedId === guest.id ? (
                                <Check className="w-4 h-4 text-[#175A36]" />
                              ) : (
                                <Copy className="w-4 h-4" />
                              )}
                            </button>
                            {(() => {
                              const whatsappUrl = getWhatsAppResendUrl(guest);
                              return whatsappUrl ? (
                                <a
                                  href={whatsappUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  title="Resend invitation via WhatsApp"
                                  className="p-1.5 rounded hover:bg-[#EFE7D6] text-[#175A36]"
                                >
                                  <MessageCircle className="w-4 h-4" />
                                </a>
                              ) : (
                                <button
                                  type="button"
                                  disabled
                                  title="WhatsApp invitation sharing is disabled in Preview Mode"
                                  className="p-1.5 rounded text-[#175A36] opacity-40 cursor-not-allowed"
                                >
                                  <MessageCircle className="w-4 h-4" />
                                </button>
                              );
                            })()}
                            <button
                              type="button"
                              title={guest.is_sent ? 'Unmark sent' : 'Mark as sent'}
                              disabled={isBusy}
                              onClick={() => void handleToggleSent(guest)}
                              className="p-1.5 rounded hover:bg-[#EFE7D6] text-[#123D2B] cursor-pointer disabled:opacity-50"
                            >
                              <Send className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              title={guest.is_active ? 'Disable invitation' : 'Enable invitation'}
                              disabled={isBusy}
                              onClick={() => void handleToggleActive(guest)}
                              className="p-1.5 rounded hover:bg-[#EFE7D6] text-[#705C43] cursor-pointer disabled:opacity-50"
                            >
                              {guest.is_active ? (
                                <Ban className="w-4 h-4" />
                              ) : (
                                <CheckCircle2 className="w-4 h-4 text-[#175A36]" />
                              )}
                            </button>
                            <button
                              type="button"
                              title="View RSVP history"
                              onClick={() => setModal({ type: 'history', guest })}
                              className="p-1.5 rounded hover:bg-[#EFE7D6] text-[#705C43] cursor-pointer"
                            >
                              <History className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              title="Delete invitation"
                              onClick={() => setModal({ type: 'delete', guest })}
                              className="p-1.5 rounded hover:bg-[#FCECEB] text-[#9A2D22] cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile Card List View */}
          <div className="lg:hidden space-y-3.5">
            {filteredGuests.map((guest) => {
              const status = formatRsvpStatus(guest.rsvp);
              const lastUpdated =
                guest.rsvp?.updated_at || guest.rsvp?.submitted_at || guest.created_at;
              const isBusy = busyId === guest.id;

              return (
                <div
                  key={guest.id}
                  className={`rounded-xl bg-[#FFFDF9] border border-[#DFD2B8] p-4 shadow-xs space-y-3 ${
                    !guest.is_active ? 'opacity-75' : ''
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-serif text-xl font-semibold text-[#123D2B]">
                        {guest.guest_name}
                      </h3>
                      <p className="font-mono text-xs text-[#705C43]">{guest.whatsapp_number}</p>
                    </div>
                    <div className="flex flex-wrap justify-end gap-1.5">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${
                          guest.is_sent
                            ? 'bg-[#E7F3EB] text-[#175A36]'
                            : 'bg-[#FFF5DF] text-[#856422]'
                        }`}
                      >
                        {guest.is_sent ? 'Sent' : 'Not Sent'}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${
                          status === 'Accepted'
                            ? 'bg-[#E7F3EB] text-[#175A36]'
                            : status === 'Declined'
                              ? 'bg-[#FCECEB] text-[#9A2D22]'
                              : 'bg-[#F2ECE0] text-[#705C43]'
                        }`}
                      >
                        {status}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-4 gap-2 rounded-lg bg-[#F9F6ED] border border-[#E7DEC8] p-2.5 text-center text-xs">
                    <div>
                      <p className="text-[10px] uppercase text-[#705C43]">Side</p>
                      <p className="font-medium text-[#123D2B]">{formatGuestSide(guest.guest_side)}</p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase text-[#705C43]">Max</p>
                      <p className="font-medium text-[#123D2B]">{guest.max_guests}</p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase text-[#705C43]">Church</p>
                      <p className="font-medium text-[#123D2B]">{getChurchTotal(guest.rsvp)}</p>
                    </div>
                    <div>
                      <p className="text-[10px] uppercase text-[#705C43]">Reception</p>
                      <p className="font-medium text-[#123D2B]">{getReceptionTotal(guest.rsvp)}</p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-[#705C43]">
                    <span>Edits: {guest.rsvp?.edit_count ?? 0}</span>
                    <span>Updated: {new Date(lastUpdated).toLocaleDateString()}</span>
                  </div>

                  <div className="pt-2 border-t border-[#EFE7D6] flex flex-wrap gap-1.5">
                    <Link
                      to={`/i/${encodeURIComponent(guest.invitation_token)}?preview=admin`}
                      state={{ fromAdmin: '/admin/guests', adminPreview: true }}
                      className="min-h-[36px] px-2.5 rounded-lg bg-[#123D2B] text-[#FFF9EF] border border-[#C5A45D]/50 text-xs font-medium inline-flex items-center gap-1"
                    >
                      <Ticket className="w-3.5 h-3.5 text-[#E6CE8C]" />
                      <span>Preview Guest Invitation</span>
                    </Link>
                    <button
                      type="button"
                      onClick={() => setModal({ type: 'details', guest })}
                      className="min-h-[36px] px-2.5 rounded-lg border border-[#DFD2B8] bg-white text-xs font-medium text-[#123D2B] inline-flex items-center gap-1"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>View</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setModal({ type: 'rsvp', guest })}
                      className="min-h-[36px] px-2.5 rounded-lg border border-[#C5A45D]/60 bg-[#FAF6EC] text-[#123D2B] text-xs font-medium inline-flex items-center gap-1"
                    >
                      <ClipboardEdit className="w-3.5 h-3.5 text-[#98752F]" />
                      <span>Manual RSVP</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setModal({ type: 'edit', guest })}
                      className="min-h-[36px] px-2.5 rounded-lg border border-[#DFD2B8] bg-white text-xs font-medium text-[#123D2B] inline-flex items-center gap-1"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      disabled={!publicSite.canSharePublicLink}
                      onClick={() => void handleCopyInviteLink(guest)}
                      className="min-h-[36px] px-2.5 rounded-lg border border-[#DFD2B8] bg-white text-xs font-medium text-[#123D2B] disabled:opacity-45 disabled:cursor-not-allowed inline-flex items-center gap-1"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>{copiedId === guest.id ? 'Copied' : 'Copy Link'}</span>
                    </button>
                    {(() => {
                      const whatsappUrl = getWhatsAppResendUrl(guest);
                      return whatsappUrl ? (
                        <a
                          href={whatsappUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="min-h-[36px] px-2.5 rounded-lg border border-[#DFD2B8] bg-white text-xs font-medium text-[#175A36] inline-flex items-center gap-1"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          <span>WhatsApp</span>
                        </a>
                      ) : (
                        <button
                          type="button"
                          disabled
                          title="WhatsApp invitation sharing is disabled in Preview Mode"
                          className="min-h-[36px] px-2.5 rounded-lg border border-[#DFD2B8] bg-white text-xs font-medium text-[#175A36] opacity-45 cursor-not-allowed inline-flex items-center gap-1"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          <span>WhatsApp</span>
                        </button>
                      );
                    })()}
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleToggleSent(guest)}
                      className="min-h-[36px] px-2.5 rounded-lg border border-[#DFD2B8] bg-white text-xs font-medium text-[#123D2B] inline-flex items-center gap-1"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>{guest.is_sent ? 'Unmark Sent' : 'Mark Sent'}</span>
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleToggleActive(guest)}
                      className="min-h-[36px] px-2.5 rounded-lg border border-[#DFD2B8] bg-white text-xs font-medium text-[#705C43] inline-flex items-center gap-1"
                    >
                      <Ban className="w-3.5 h-3.5" />
                      <span>{guest.is_active ? 'Disable' : 'Enable'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setModal({ type: 'history', guest })}
                      className="min-h-[36px] px-2.5 rounded-lg border border-[#DFD2B8] bg-white text-xs font-medium text-[#705C43] inline-flex items-center gap-1"
                    >
                      <History className="w-3.5 h-3.5" />
                      <span>History</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setModal({ type: 'delete', guest })}
                      className="min-h-[36px] px-2.5 rounded-lg border border-[#FCECEB] bg-[#FDF3F2] text-xs font-medium text-[#9A2D22] inline-flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* Active Modals */}
      {modal?.type === 'details' && (
        <GuestDetailsModal guest={modal.guest} onClose={() => setModal(null)} />
      )}
      {modal?.type === 'edit' && (
        <EditGuestModal
          guest={modal.guest}
          onClose={() => setModal(null)}
          onSaved={() => {
            setBannerNotice('Guest details updated.');
            void loadGuests(true);
          }}
        />
      )}
      {modal?.type === 'rsvp' && (
        <ManualRsvpModal
          guest={modal.guest}
          onClose={() => setModal(null)}
          onSaved={() => {
            setBannerNotice('RSVP saved.');
            void loadGuests(true);
          }}
        />
      )}
      {modal?.type === 'history' && (
        <RsvpHistoryModal guest={modal.guest} onClose={() => setModal(null)} />
      )}
      {modal?.type === 'delete' && (
        <DeleteGuestConfirmModal
          guest={modal.guest}
          onClose={() => setModal(null)}
          onConfirm={async () => {
            await deleteInvitationRecord(modal.guest.id);
            setBannerNotice(`Deleted invitation for ${modal.guest.guest_name}.`);
            await loadGuests(true);
          }}
        />
      )}
    </div>
  );
}
