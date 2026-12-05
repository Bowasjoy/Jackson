import { WEDDING_CONFIG } from '../config/weddingConfig';
import { formatWeddingTimeDisplay } from './timeFormat';
import { RSVP_RESPONSE_COLUMNS, supabase } from './supabase';
import type {
  AdminInvitationPreviewResponse,
  PublicInvitationSummary,
  RsvpResponseRecord,
  SafeWeddingContext,
  SubmitGuestRsvpResponse,
  VerifyGuestPinResponse,
} from '../types/database';

export function formatDearGuestName(guestName?: string | null): string | null {
  const clean = guestName?.trim();
  if (!clean) return null;
  return /^dear\b/i.test(clean) ? clean : `Dear ${clean}`;
}

function getFallbackWeddingContext(): SafeWeddingContext {
  return {
    groom_name: 'Jackson',
    bride_name: 'Ancy',
    wedding_date: WEDDING_CONFIG.shortDateLabel,
    church_name: WEDDING_CONFIG.churchCeremony.venueName,
    church_time: formatWeddingTimeDisplay(WEDDING_CONFIG.churchCeremony.timeDisplay, '3:00 PM'),
    reception_venue: WEDDING_CONFIG.beachCelebration.venueName,
    reception_time: formatWeddingTimeDisplay(WEDDING_CONFIG.beachCelebration.timeDisplay, '5:00 PM'),
    couple_photo_url: null,
    rsvp_deadline: null,
    rsvp_enabled: true,
  };
}

function normalizeWeddingContext(raw?: Partial<SafeWeddingContext> | null): SafeWeddingContext {
  const fallback = getFallbackWeddingContext();
  if (!raw) return fallback;
  return {
    groom_name: raw.groom_name?.trim() || fallback.groom_name,
    bride_name: raw.bride_name?.trim() || fallback.bride_name,
    wedding_date: raw.wedding_date || fallback.wedding_date,
    church_name: raw.church_name?.trim() || fallback.church_name,
    church_time: formatWeddingTimeDisplay(raw.church_time, fallback.church_time),
    reception_venue: raw.reception_venue?.trim() || fallback.reception_venue,
    reception_time: formatWeddingTimeDisplay(raw.reception_time, fallback.reception_time),
    couple_photo_url: raw.couple_photo_url?.trim() || null,
    rsvp_deadline: raw.rsvp_deadline || null,
    rsvp_enabled: typeof raw.rsvp_enabled === 'boolean' ? raw.rsvp_enabled : true,
  };
}

function requireClient() {
  if (!supabase) {
    throw new Error(
      'Supabase connection is not configured. Please check VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.'
    );
  }
  return supabase;
}

function isMissingPhase2RpcError(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  const code = error.code ?? '';
  const msg = (error.message ?? '').toLowerCase();
  return (
    code === 'PGRST202' ||
    code === '42883' ||
    msg.includes('could not find the function') ||
    msg.includes('does not exist')
  );
}

export async function fetchPublicInvitationSummary(
  token: string
): Promise<PublicInvitationSummary> {
  const client = requireClient();
  const { data, error } = await client.rpc('get_public_invitation_summary', {
    p_token: token.trim(),
  });

  if (error) {
    if (isMissingPhase2RpcError(error)) {
      throw new Error(
        'PHASE2_MIGRATION_REQUIRED: Please execute supabase_phase2_migration.sql in your Supabase SQL Editor to enable guest PIN verification and RSVP.'
      );
    }
    throw new Error(error.message || 'Unable to load invitation details.');
  }

  const payload = (data ?? {}) as Partial<PublicInvitationSummary>;
  return {
    status: payload.status ?? 'not_found',
    guest_name: payload.guest_name,
    guest_side: payload.guest_side,
    max_guests: typeof payload.max_guests === 'number' ? payload.max_guests : undefined,
    is_active: payload.is_active,
    has_rsvp: Boolean(payload.has_rsvp),
    rsvp_closed: Boolean(payload.rsvp_closed),
    wedding: normalizeWeddingContext(payload.wedding),
  };
}

export async function verifyGuestInvitationPin(
  token: string,
  pin: string
): Promise<VerifyGuestPinResponse> {
  const client = requireClient();
  const { data, error } = await client.rpc('verify_guest_pin', {
    p_token: token.trim(),
    p_pin: pin.trim(),
  });

  if (error) {
    if (isMissingPhase2RpcError(error)) {
      throw new Error(
        'PHASE2_MIGRATION_REQUIRED: Please execute supabase_phase2_migration.sql in your Supabase SQL Editor.'
      );
    }
    throw new Error(error.message || 'Unable to verify PIN at the moment.');
  }

  const payload = (data ?? {}) as VerifyGuestPinResponse;
  return {
    ...payload,
    wedding: payload.wedding ? normalizeWeddingContext(payload.wedding) : undefined,
  };
}

export interface SubmitGuestRsvpParams {
  token: string;
  sessionToken: string;
  maxGuests: number;
  attendance: 'accepted' | 'declined';
  churchAdults: number;
  churchChildren: number;
  churchBabies: number;
  receptionAdults: number;
  receptionChildren: number;
  receptionBabies: number;
}

export async function submitGuestRsvpResponse(
  params: SubmitGuestRsvpParams
): Promise<SubmitGuestRsvpResponse> {
  const isDeclined = params.attendance === 'declined';

  const churchAdults = isDeclined ? 0 : Math.floor(params.churchAdults);
  const churchChildren = isDeclined ? 0 : Math.floor(params.churchChildren);
  const churchBabies = isDeclined ? 0 : Math.floor(params.churchBabies);
  const receptionAdults = isDeclined ? 0 : Math.floor(params.receptionAdults);
  const receptionChildren = isDeclined ? 0 : Math.floor(params.receptionChildren);
  const receptionBabies = isDeclined ? 0 : Math.floor(params.receptionBabies);

  if (!isDeclined) {
    const counts = [
      churchAdults,
      churchChildren,
      churchBabies,
      receptionAdults,
      receptionChildren,
      receptionBabies,
    ];
    if (counts.some((n) => !Number.isFinite(n) || n < 0)) {
      return {
        ok: false,
        error_code: 'validation_error',
        message: 'Guest counts must be whole numbers of 0 or greater.',
      };
    }

    const churchTotal = churchAdults + churchChildren + churchBabies;
    const receptionTotal = receptionAdults + receptionChildren + receptionBabies;

    if (churchTotal + receptionTotal < 1) {
      return {
        ok: false,
        error_code: 'validation_error',
        message: 'Please enter at least 1 attending guest for the Church Ceremony or Reception.',
      };
    }

    if (churchTotal > params.maxGuests) {
      return {
        ok: false,
        error_code: 'validation_error',
        message: `Church Ceremony attendance (${churchTotal}) cannot exceed your maximum invited limit (${params.maxGuests}).`,
      };
    }

    if (receptionTotal > params.maxGuests) {
      return {
        ok: false,
        error_code: 'validation_error',
        message: `Reception attendance (${receptionTotal}) cannot exceed your maximum invited limit (${params.maxGuests}).`,
      };
    }
  }

  const client = requireClient();
  const { data, error } = await client.rpc('submit_guest_rsvp', {
    p_token: params.token.trim(),
    p_session_token: params.sessionToken.trim(),
    p_attendance: params.attendance,
    p_church_adults: churchAdults,
    p_church_children: churchChildren,
    p_church_babies: churchBabies,
    p_reception_adults: receptionAdults,
    p_reception_children: receptionChildren,
    p_reception_babies: receptionBabies,
  });

  if (error) {
    if (isMissingPhase2RpcError(error)) {
      throw new Error(
        'PHASE2_MIGRATION_REQUIRED: Please execute supabase_phase2_migration.sql in your Supabase SQL Editor.'
      );
    }
    throw new Error(error.message || 'Unable to save your RSVP response.');
  }

  return (data ?? { ok: false, message: 'Unexpected empty response.' }) as SubmitGuestRsvpResponse;
}

export async function fetchAdminInvitationPreview(
  token: string
): Promise<AdminInvitationPreviewResponse> {
  const client = requireClient();
  const cleanToken = token.trim();
  const { data, error } = await client.rpc('get_admin_invitation_preview', {
    p_token: cleanToken,
  });

  if (error) {
    // Only authenticated wedding admins reach this path (RLS enforces is_wedding_admin() on tables).
    // If Phase 2 RPCs haven't been installed yet, read the selected invitation safely via admin RLS.
    if (isMissingPhase2RpcError(error)) {
      const { data: inv, error: invError } = await client
        .from('invitations')
        .select('id, guest_name, guest_side, max_guests, is_active, is_sent')
        .eq('invitation_token', cleanToken)
        .maybeSingle();

      if (invError) {
        throw new Error(
          'PHASE2_MIGRATION_REQUIRED: Please execute supabase_phase2_migration.sql in your Supabase SQL Editor.'
        );
      }

      if (!inv) {
        return {
          status: 'not_found',
          rsvp_closed: false,
          wedding: getFallbackWeddingContext(),
          migrationRequired: true,
        };
      }

      const { data: rsvpRow } = await client
        .from('rsvp_responses')
        .select(RSVP_RESPONSE_COLUMNS)
        .eq('invitation_id', inv.id)
        .maybeSingle();

      return {
        status: inv.is_active ? 'ok' : 'disabled',
        guest_name: inv.guest_name,
        guest_side: inv.guest_side,
        max_guests: inv.max_guests,
        is_active: inv.is_active,
        is_sent: inv.is_sent,
        rsvp_closed: false,
        rsvp: (rsvpRow as RsvpResponseRecord | null) ?? null,
        wedding: getFallbackWeddingContext(),
        migrationRequired: true,
      };
    }

    throw new Error(error.message || 'Unable to load admin invitation preview.');
  }

  const payload = (data ?? {}) as Partial<AdminInvitationPreviewResponse>;
  return {
    status: payload.status ?? 'not_found',
    guest_name: payload.guest_name,
    guest_side: payload.guest_side,
    max_guests: typeof payload.max_guests === 'number' ? payload.max_guests : undefined,
    is_active: payload.is_active,
    is_sent: payload.is_sent,
    rsvp_closed: Boolean(payload.rsvp_closed),
    rsvp: payload.rsvp ?? null,
    wedding: normalizeWeddingContext(payload.wedding),
  };
}
