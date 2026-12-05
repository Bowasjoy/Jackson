import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Church,
  Clock,
  Loader2,
  MailCheck,
  MailWarning,
  RefreshCw,
  Send,
  UserPlus,
  Users,
  Utensils,
  XCircle,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  computeDashboardStats,
  fetchAllGuestsWithRsvps,
  formatGuestSide,
  formatRsvpStatus,
  getChurchTotal,
  getReceptionTotal,
} from '../../lib/adminService';
import { supabase } from '../../lib/supabase';
import type { InvitationWithRsvp } from '../../types/database';

function StatCard({
  label,
  value,
  sublabel,
  icon: Icon,
  accent = 'emerald',
}: {
  label: string;
  value: number;
  sublabel?: string;
  icon: typeof Users;
  accent?: 'emerald' | 'gold' | 'green' | 'red' | 'neutral';
}) {
  const iconStyles: Record<string, string> = {
    emerald: 'bg-[#123D2B] text-[#E6CE8C]',
    gold: 'bg-[#F5E3AD]/45 text-[#856422] border border-[#C5A45D]/50',
    green: 'bg-[#E7F3EB] text-[#175A36]',
    red: 'bg-[#FCECEB] text-[#9A2D22]',
    neutral: 'bg-[#F2ECE0] text-[#705C43]',
  };

  return (
    <div className="rounded-xl bg-[#FFFDF9] border border-[#DFD2B8] p-4 sm:p-5 shadow-xs">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-[#705C43]">{label}</p>
          <p className="mt-1.5 font-serif text-3xl font-semibold text-[#123D2B] tabular-nums">
            {value}
          </p>
          {sublabel && <p className="mt-1 text-xs text-[#705C43]">{sublabel}</p>}
        </div>
        <div
          className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${iconStyles[accent]}`}
        >
          <Icon className="w-5 h-5" aria-hidden="true" />
        </div>
      </div>
    </div>
  );
}

export function AdminDashboardPage() {
  const [guests, setGuests] = useState<InvitationWithRsvp[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadDashboard = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);

    try {
      const data = await fetchAllGuestsWithRsvps();
      setGuests(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to fetch dashboard data.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadDashboard(false);
  }, [loadDashboard]);

  // Live synchronisation via Supabase Realtime and tab/focus re-sync
  useEffect(() => {
    const syncSilently = () => {
      void loadDashboard(true);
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
          .channel('admin-dashboard-live-sync')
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
  }, [loadDashboard]);

  const stats = useMemo(() => computeDashboardStats(guests), [guests]);

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <p className="font-ornament text-[11px] tracking-[0.22em] uppercase text-[#98752F]">
            Overview
          </p>
          <h1 className="font-serif text-3xl font-semibold text-[#123D2B]">
            Wedding Guest Dashboard
          </h1>
          <p className="mt-1 text-sm text-[#705C43]">
            Live invitation delivery and confirmed headcount across church and reception events.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => void loadDashboard(true)}
            disabled={loading || refreshing}
            className="min-h-[42px] px-4 rounded-lg border border-[#C5A45D]/60 bg-[#FFFDF9] hover:bg-[#F3EBDD] text-xs sm:text-sm font-medium text-[#123D2B] inline-flex items-center gap-2 cursor-pointer disabled:opacity-60 transition-colors"
          >
            <RefreshCw
              className={`w-4 h-4 text-[#98752F] ${refreshing ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>Refresh</span>
          </button>

          <Link
            to="/admin/invitations/new"
            className="min-h-[42px] px-4 rounded-lg bg-[#123D2B] hover:bg-[#194F38] border border-[#C5A45D]/60 text-xs sm:text-sm font-medium text-[#FFF9EF] inline-flex items-center gap-2 transition-colors"
          >
            <UserPlus className="w-4 h-4 text-[#E6CE8C]" aria-hidden="true" />
            <span>Create Invitation</span>
          </Link>
        </div>
      </div>

      {/* Error State */}
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-[#B9382C]/35 bg-[#FDF3F2] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <p className="text-sm text-[#8B241A]">{error}</p>
          <button
            type="button"
            onClick={() => void loadDashboard(true)}
            className="min-h-[38px] px-3.5 rounded-lg bg-[#8B241A] text-white text-xs font-medium cursor-pointer self-start sm:self-auto"
          >
            Retry
          </button>
        </div>
      )}

      {/* Loading State */}
      {loading ? (
        <div className="rounded-xl border border-[#DFD2B8] bg-[#FFFDF9] p-12 flex flex-col items-center justify-center text-center">
          <Loader2 className="w-7 h-7 animate-spin text-[#123D2B]" aria-hidden="true" />
          <p className="mt-3 text-sm text-[#705C43]">Loading guest statistics from Supabase...</p>
        </div>
      ) : error ? (
        <div className="rounded-xl border border-[#DFD2B8] bg-[#FFFDF9] p-8 text-center">
          <p className="font-serif text-xl font-semibold text-[#123D2B]">
            Unable to load live statistics
          </p>
          <p className="mt-1.5 text-sm text-[#705C43] max-w-lg mx-auto">
            Statistics are hidden until the Supabase query succeeds so zero values are never shown
            by mistake.
          </p>
          <button
            type="button"
            onClick={() => void loadDashboard(true)}
            className="mt-4 min-h-[40px] px-5 rounded-lg bg-[#123D2B] hover:bg-[#194F38] text-[#FFF9EF] text-xs font-medium cursor-pointer"
          >
            Retry Query
          </button>
        </div>
      ) : (
        <>
          {/* Empty Welcome Notice when zero invitations exist */}
          {stats.totalInvitations === 0 && (
            <div className="rounded-xl border border-[#C5A45D]/55 bg-[#FFFDF8] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="font-serif text-xl font-semibold text-[#123D2B]">
                  No invitations created yet
                </h2>
                <p className="mt-1 text-sm text-[#705C43]">
                  Start by creating your first family or guest invitation to generate their personal
                  link and 6-digit PIN.
                </p>
              </div>
              <Link
                to="/admin/invitations/new"
                className="min-h-[42px] px-4 rounded-lg bg-[#123D2B] text-[#FFF9EF] text-sm font-medium inline-flex items-center gap-2 shrink-0"
              >
                <UserPlus className="w-4 h-4 text-[#E6CE8C]" aria-hidden="true" />
                <span>Create First Invitation</span>
              </Link>
            </div>
          )}

          {/* Invitation & RSVP Summary KPIs */}
          <section aria-label="Invitation and RSVP Summary">
            <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-[#705C43] mb-3">
              Invitations &amp; RSVP Status
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
              <StatCard
                label="Total Invitations"
                value={stats.totalInvitations}
                sublabel="Created in guest registry"
                icon={Users}
                accent="emerald"
              />
              <StatCard
                label="Marked as Sent"
                value={stats.sentInvitations}
                sublabel="Delivered via WhatsApp or in person"
                icon={MailCheck}
                accent="gold"
              />
              <StatCard
                label="Not Yet Sent"
                value={stats.unsentInvitations}
                sublabel="Pending delivery confirmation"
                icon={MailWarning}
                accent="neutral"
              />
              <StatCard
                label="Accepted Invitations"
                value={stats.acceptedInvitations}
                sublabel="Confirmed attendance"
                icon={CheckCircle2}
                accent="green"
              />
              <StatCard
                label="Declined Invitations"
                value={stats.declinedInvitations}
                sublabel="Unable to attend"
                icon={XCircle}
                accent="red"
              />
              <StatCard
                label="Awaiting RSVP"
                value={stats.awaitingRsvp}
                sublabel="No response recorded yet"
                icon={Clock}
                accent="neutral"
              />
            </div>
          </section>

          {/* Independent Event Headcounts */}
          <section aria-label="Event Attendance Breakdown">
            <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-[#705C43] mb-3">
              Confirmed Event Headcount (Latest Responses Only)
            </h2>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* Church Ceremony Headcount */}
              <div className="rounded-xl bg-[#FFFDF9] border border-[#DFD2B8] p-5 sm:p-6 shadow-xs">
                <div className="flex items-center justify-between gap-3 pb-4 border-b border-[#EFE7D6]">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-[#123D2B] text-[#E6CE8C] flex items-center justify-center">
                      <Church className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <div>
                      <h3 className="font-serif text-xl font-semibold text-[#123D2B]">
                        Church Ceremony
                      </h3>
                      <p className="text-xs text-[#705C43]">St. Sebastian Church · 3:00 PM</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-[11px] uppercase tracking-wider text-[#705C43]">Total</p>
                    <p className="font-serif text-3xl font-semibold text-[#123D2B] tabular-nums">
                      {stats.totalChurchAttendance}
                    </p>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-3 gap-3">
                  <div className="rounded-lg bg-[#F9F6ED] border border-[#E7DEC8] p-3 text-center">
                    <p className="text-xs font-medium text-[#705C43]">Adults</p>
                    <p className="text-[11px] text-[#9A886D]">18+ yrs</p>
                    <p className="mt-1 font-serif text-2xl font-semibold text-[#123D2B] tabular-nums">
                      {stats.churchAdults}
                    </p>
                  </div>
                  <div className="rounded-lg bg-[#F9F6ED] border border-[#E7DEC8] p-3 text-center">
                    <p className="text-xs font-medium text-[#705C43]">Children</p>
                    <p className="text-[11px] text-[#9A886D]">5–17 yrs</p>
                    <p className="mt-1 font-serif text-2xl font-semibold text-[#123D2B] tabular-nums">
                      {stats.churchChildren}
                    </p>
                  </div>
                  <div className="rounded-lg bg-[#F9F6ED] border border-[#E7DEC8] p-3 text-center">
                    <p className="text-xs font-medium text-[#705C43]">Babies</p>
                    <p className="text-[11px] text-[#9A886D]">Below 5 yrs</p>
                    <p className="mt-1 font-serif text-2xl font-semibold text-[#123D2B] tabular-nums">
                      {stats.churchBabies}
                    </p>
                  </div>
                </div>
              </div>

              {/* Reception / Beach Celebration Headcount */}
              <div className="rounded-xl bg-[#FFFDF9] border border-[#DFD2B8] p-5 sm:p-6 shadow-xs">
                <div className="flex items-center justify-between gap-3 pb-4 border-b border-[#EFE7D6]">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-[#123D2B] text-[#E6CE8C] flex items-center justify-center">
                      <Utensils className="w-5 h-5" aria-hidden="true" />
                    </div>
                    <div>
                      <h3 className="font-serif text-xl font-semibold text-[#123D2B]">
                        Reception Celebration
                      </h3>
                      <p className="text-xs text-[#705C43]">Azhikode Beach · 5:00 PM</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-[11px] uppercase tracking-wider text-[#705C43]">Total</p>
                    <p className="font-serif text-3xl font-semibold text-[#123D2B] tabular-nums">
                      {stats.totalReceptionAttendance}
                    </p>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-3 gap-3">
                  <div className="rounded-lg bg-[#F9F6ED] border border-[#E7DEC8] p-3 text-center">
                    <p className="text-xs font-medium text-[#705C43]">Adults</p>
                    <p className="text-[11px] text-[#9A886D]">18+ yrs</p>
                    <p className="mt-1 font-serif text-2xl font-semibold text-[#123D2B] tabular-nums">
                      {stats.receptionAdults}
                    </p>
                  </div>
                  <div className="rounded-lg bg-[#F9F6ED] border border-[#E7DEC8] p-3 text-center">
                    <p className="text-xs font-medium text-[#705C43]">Children</p>
                    <p className="text-[11px] text-[#9A886D]">5–17 yrs</p>
                    <p className="mt-1 font-serif text-2xl font-semibold text-[#123D2B] tabular-nums">
                      {stats.receptionChildren}
                    </p>
                  </div>
                  <div className="rounded-lg bg-[#F9F6ED] border border-[#E7DEC8] p-3 text-center">
                    <p className="text-xs font-medium text-[#705C43]">Babies</p>
                    <p className="text-[11px] text-[#9A886D]">Below 5 yrs</p>
                    <p className="mt-1 font-serif text-2xl font-semibold text-[#123D2B] tabular-nums">
                      {stats.receptionBabies}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Recently Submitted or Edited Responses */}
          <section aria-label="Recently Submitted or Edited Responses">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-[#705C43]">
                Recently Submitted or Edited Responses
              </h2>
              <Link
                to="/admin/guests"
                className="text-xs font-medium text-[#123D2B] hover:text-[#98752F] underline underline-offset-4"
              >
                Manage All Guests
              </Link>
            </div>

            <div className="rounded-xl bg-[#FFFDF9] border border-[#DFD2B8] shadow-xs overflow-hidden">
              {stats.recentResponses.length === 0 ? (
                <div className="p-8 text-center">
                  <Send className="w-6 h-6 text-[#C5A45D] mx-auto" aria-hidden="true" />
                  <p className="mt-2 text-sm font-medium text-[#123D2B]">
                    No RSVP responses submitted yet
                  </p>
                  <p className="mt-1 text-xs text-[#705C43]">
                    Submitted or manually recorded guest responses will appear here.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead>
                      <tr className="bg-[#F5EFE2] border-b border-[#E5DAC2] text-xs font-semibold uppercase tracking-wider text-[#705C43]">
                        <th className="py-3 px-4">Guest</th>
                        <th className="py-3 px-4">Side</th>
                        <th className="py-3 px-4">Status</th>
                        <th className="py-3 px-4">Church</th>
                        <th className="py-3 px-4">Reception</th>
                        <th className="py-3 px-4">Edits</th>
                        <th className="py-3 px-4">Updated</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EFE7D6]">
                      {stats.recentResponses.map((guest) => {
                        const status = formatRsvpStatus(guest.rsvp);
                        const updatedAt = guest.rsvp?.updated_at || guest.rsvp?.submitted_at;
                        return (
                          <tr key={guest.id} className="hover:bg-[#FAF6EC]/70">
                            <td className="py-3 px-4 font-medium text-[#123D2B]">
                              {guest.guest_name}
                            </td>
                            <td className="py-3 px-4 text-[#705C43]">
                              {formatGuestSide(guest.guest_side)}
                            </td>
                            <td className="py-3 px-4">
                              <span
                                className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                                  status === 'Accepted'
                                    ? 'bg-[#E7F3EB] text-[#175A36]'
                                    : 'bg-[#FCECEB] text-[#9A2D22]'
                                }`}
                              >
                                {status}
                              </span>
                            </td>
                            <td className="py-3 px-4 tabular-nums">
                              {getChurchTotal(guest.rsvp)}
                            </td>
                            <td className="py-3 px-4 tabular-nums">
                              {getReceptionTotal(guest.rsvp)}
                            </td>
                            <td className="py-3 px-4 tabular-nums text-[#705C43]">
                              {guest.rsvp?.edit_count ?? 0}
                            </td>
                            <td className="py-3 px-4 text-xs text-[#705C43] whitespace-nowrap">
                              {updatedAt ? new Date(updatedAt).toLocaleString() : '—'}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
