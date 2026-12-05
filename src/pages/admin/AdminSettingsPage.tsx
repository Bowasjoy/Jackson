import { Calendar, Clock, MapPin, Settings } from 'lucide-react';
import { WEDDING_CONFIG } from '../../config/weddingConfig';
import { formatWeddingTimeDisplay } from '../../lib/timeFormat';

export function AdminSettingsPage() {
  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-[#FFF5DF] border border-[#C5A45D]/50 text-[11px] font-semibold uppercase tracking-wider text-[#856422] mb-2">
          Phase 3 Placeholder
        </div>
        <h1 className="font-serif text-3xl font-semibold text-[#123D2B]">Wedding Settings</h1>
        <p className="mt-1 text-sm text-[#705C43]">
          Live editing of <code className="font-mono text-xs">wedding_settings</code> (couple
          names, schedule, venues, and RSVP deadline toggles) will be activated in Phase 3.
        </p>
      </div>

      <div className="rounded-xl bg-[#FFFDF9] border border-[#DFD2B8] p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-2.5 pb-3 border-b border-[#EFE7D6]">
          <Settings className="w-5 h-5 text-[#98752F]" aria-hidden="true" />
          <h2 className="font-serif text-xl font-semibold text-[#123D2B]">
            Active Wedding Configuration Summary
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div className="rounded-lg bg-[#F9F6ED] border border-[#E7DEC8] p-3.5">
            <p className="text-[11px] uppercase tracking-wider text-[#705C43]">Couple</p>
            <p className="font-medium text-[#123D2B] mt-0.5">{WEDDING_CONFIG.coupleNames}</p>
          </div>
          <div className="rounded-lg bg-[#F9F6ED] border border-[#E7DEC8] p-3.5">
            <p className="text-[11px] uppercase tracking-wider text-[#705C43]">Wedding Date</p>
            <p className="font-medium text-[#123D2B] mt-0.5 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-[#98752F]" aria-hidden="true" />
              <span>{WEDDING_CONFIG.shortDateLabel}</span>
            </p>
          </div>
          <div className="rounded-lg bg-[#F9F6ED] border border-[#E7DEC8] p-3.5">
            <p className="text-[11px] uppercase tracking-wider text-[#705C43]">Church Ceremony</p>
            <p className="font-medium text-[#123D2B] mt-0.5 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-[#98752F]" aria-hidden="true" />
              <span>{WEDDING_CONFIG.churchCeremony.venueName}</span>
            </p>
            <p className="text-xs text-[#705C43] mt-1 flex items-center gap-1">
              <Clock className="w-3 h-3" aria-hidden="true" />
              <span>{formatWeddingTimeDisplay(WEDDING_CONFIG.churchCeremony.timeDisplay, '3:00 PM')}</span>
            </p>
          </div>
          <div className="rounded-lg bg-[#F9F6ED] border border-[#E7DEC8] p-3.5">
            <p className="text-[11px] uppercase tracking-wider text-[#705C43]">
              Wedding Celebration
            </p>
            <p className="font-medium text-[#123D2B] mt-0.5 flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-[#98752F]" aria-hidden="true" />
              <span>{WEDDING_CONFIG.beachCelebration.venueName}</span>
            </p>
            <p className="text-xs text-[#705C43] mt-1 flex items-center gap-1">
              <Clock className="w-3 h-3" aria-hidden="true" />
              <span>{formatWeddingTimeDisplay(WEDDING_CONFIG.beachCelebration.timeDisplay, '5:00 PM')}</span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
