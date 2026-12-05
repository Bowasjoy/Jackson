import {
  INVITATION_SAFE_COLUMNS,
  RSVP_RESPONSE_COLUMNS,
  supabase,
} from './supabase';
import type {
  CreateInvitationRpcResult,
  InvitationRecord,
  InvitationWithRsvp,
  RsvpHistoryRecord,
  RsvpResponseRecord,
} from '../types/database';

export interface DashboardStats {
  totalInvitations: number;
  sentInvitations: number;
  unsentInvitations: number;
  acceptedInvitations: number;
  declinedInvitations: number;
  awaitingRsvp: number;
  totalChurchAttendance: number;
  totalReceptionAttendance: number;
  churchAdults: number;
  churchChildren: number;
  churchBabies: number;
  receptionAdults: number;
  receptionChildren: number;
  receptionBabies: number;
  recentResponses: InvitationWithRsvp[];
}

export function getChurchTotal(rsvp: RsvpResponseRecord | null | undefined): number {
  if (!rsvp || rsvp.attendance?.toLowerCase() !== 'accepted') return 0;
  return (
    Math.max(0, Number(rsvp.church_adults) || 0) +
    Math.max(0, Number(rsvp.church_children) || 0) +
    Math.max(0, Number(rsvp.church_babies) || 0)
  );
}

export function getReceptionTotal(rsvp: RsvpResponseRecord | null | undefined): number {
  if (!rsvp || rsvp.attendance?.toLowerCase() !== 'accepted') return 0;
  return (
    Math.max(0, Number(rsvp.reception_adults) || 0) +
    Math.max(0, Number(rsvp.reception_children) || 0) +
    Math.max(0, Number(rsvp.reception_babies) || 0)
  );
}

export function getMaxConfirmedAttendance(rsvp: RsvpResponseRecord | null | undefined): number {
  return Math.max(getChurchTotal(rsvp), getReceptionTotal(rsvp));
}

export function formatGuestSide(side: string): 'Bride' | 'Groom' | 'Other' {
  const normalized = side?.trim().toLowerCase();
  if (normalized === 'bride') return 'Bride';
  if (normalized === 'groom') return 'Groom';
  return 'Other';
}

export function formatRsvpStatus(rsvp: RsvpResponseRecord | null): 'Accepted' | 'Declined' | 'Pending' {
  if (!rsvp) return 'Pending';
  const normalized = rsvp.attendance?.trim().toLowerCase();
  if (normalized === 'accepted') return 'Accepted';
  if (normalized === 'declined') return 'Declined';
  return 'Pending';
}

function requireClient() {
  if (!supabase) {
    throw new Error('Supabase is not configured. Please add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.');
  }
  return supabase;
}

export async function fetchAllGuestsWithRsvps(): Promise<InvitationWithRsvp[]> {
  const client = requireClient();

  const [invRes, rsvpRes] = await Promise.all([
    client
      .from('invitations')
      .select(INVITATION_SAFE_COLUMNS)
      .order('created_at', { ascending: false }),
    client.from('rsvp_responses').select(RSVP_RESPONSE_COLUMNS),
  ]);

  if (invRes.error) {
    throw new Error(invRes.error.message || 'Unable to load guest invitations.');
  }
  if (rsvpRes.error) {
    throw new Error(rsvpRes.error.message || 'Unable to load RSVP responses.');
  }

  const invitations = (invRes.data ?? []) as InvitationRecord[];
  const responses = (rsvpRes.data ?? []) as RsvpResponseRecord[];

  const responseByInvitationId = new Map<string, RsvpResponseRecord>();
  for (const response of responses) {
    responseByInvitationId.set(response.invitation_id, response);
  }

  return invitations.map((inv) => ({
    ...inv,
    rsvp: responseByInvitationId.get(inv.id) ?? null,
  }));
}

export function computeDashboardStats(guests: InvitationWithRsvp[]): DashboardStats {
  let sentInvitations = 0;
  let unsentInvitations = 0;
  let acceptedInvitations = 0;
  let declinedInvitations = 0;
  let awaitingRsvp = 0;
  let churchAdults = 0;
  let churchChildren = 0;
  let churchBabies = 0;
  let receptionAdults = 0;
  let receptionChildren = 0;
  let receptionBabies = 0;

  const responded: InvitationWithRsvp[] = [];

  for (const guest of guests) {
    if (guest.is_sent) {
      sentInvitations += 1;
    } else {
      unsentInvitations += 1;
    }

    if (!guest.rsvp) {
      awaitingRsvp += 1;
      continue;
    }

    responded.push(guest);
    const status = guest.rsvp.attendance?.trim().toLowerCase();

    if (status === 'accepted') {
      acceptedInvitations += 1;
      churchAdults += Math.max(0, Number(guest.rsvp.church_adults) || 0);
      churchChildren += Math.max(0, Number(guest.rsvp.church_children) || 0);
      churchBabies += Math.max(0, Number(guest.rsvp.church_babies) || 0);

      receptionAdults += Math.max(0, Number(guest.rsvp.reception_adults) || 0);
      receptionChildren += Math.max(0, Number(guest.rsvp.reception_children) || 0);
      receptionBabies += Math.max(0, Number(guest.rsvp.reception_babies) || 0);
    } else if (status === 'declined') {
      declinedInvitations += 1;
    } else {
      awaitingRsvp += 1;
    }
  }

  responded.sort((a, b) => {
    const timeA = new Date(a.rsvp?.updated_at || a.rsvp?.submitted_at || 0).getTime();
    const timeB = new Date(b.rsvp?.updated_at || b.rsvp?.submitted_at || 0).getTime();
    return timeB - timeA;
  });

  return {
    totalInvitations: guests.length,
    sentInvitations,
    unsentInvitations,
    acceptedInvitations,
    declinedInvitations,
    awaitingRsvp,
    totalChurchAttendance: churchAdults + churchChildren + churchBabies,
    totalReceptionAttendance: receptionAdults + receptionChildren + receptionBabies,
    churchAdults,
    churchChildren,
    churchBabies,
    receptionAdults,
    receptionChildren,
    receptionBabies,
    recentResponses: responded.slice(0, 10),
  };
}

export async function findInvitationsByWhatsApp(
  whatsappNumber: string
): Promise<Pick<InvitationRecord, 'id' | 'guest_name' | 'whatsapp_number' | 'is_active'>[]> {
  const client = requireClient();
  const { data, error } = await client
    .from('invitations')
    .select('id, guest_name, whatsapp_number, is_active')
    .eq('whatsapp_number', whatsappNumber);

  if (error) {
    throw new Error(error.message || 'Unable to verify existing WhatsApp numbers.');
  }

  return (data ?? []) as Pick<
    InvitationRecord,
    'id' | 'guest_name' | 'whatsapp_number' | 'is_active'
  >[];
}

export async function createGuestInvitation(params: {
  guestName: string;
  whatsappNumber: string;
  maxGuests: number;
  guestSide: 'Bride' | 'Groom' | 'Other';
}): Promise<CreateInvitationRpcResult> {
  const client = requireClient();
  const cleanName = params.guestName.trim();
  const cleanNumber = params.whatsappNumber.trim();
  const sideLower = params.guestSide.toLowerCase();

  let { data, error } = await client.rpc('create_invitation', {
    p_guest_name: cleanName,
    p_whatsapp_number: cleanNumber,
    p_max_guests: params.maxGuests,
    p_guest_side: sideLower,
  });

  // Fallback if database check constraint expects Title Case ('Bride' | 'Groom' | 'Other')
  if (error && error.code === '23514') {
    const retry = await client.rpc('create_invitation', {
      p_guest_name: cleanName,
      p_whatsapp_number: cleanNumber,
      p_max_guests: params.maxGuests,
      p_guest_side: params.guestSide,
    });
    data = retry.data;
    error = retry.error;
  }

  if (error) {
    throw new Error(error.message || 'Failed to create invitation via Supabase.');
  }

  const record = (Array.isArray(data) ? data[0] : data) as Partial<CreateInvitationRpcResult> | null;
  if (!record || !record.id || !record.invitation_token || !record.pin) {
    throw new Error('The create_invitation database function did not return an invitation token and PIN.');
  }

  return {
    id: String(record.id),
    guest_name: String(record.guest_name ?? cleanName),
    invitation_token: String(record.invitation_token),
    pin: String(record.pin),
  };
}

export async function markInvitationSent(
  invitationId: string,
  sent: boolean
): Promise<InvitationRecord> {
  const client = requireClient();
  const { data, error } = await client
    .from('invitations')
    .update({
      is_sent: sent,
      sent_at: sent ? new Date().toISOString() : null,
    })
    .eq('id', invitationId)
    .select(INVITATION_SAFE_COLUMNS)
    .single();

  if (error) {
    throw new Error(error.message || 'Failed to update sent status.');
  }

  return data as InvitationRecord;
}

export async function setInvitationActive(
  invitationId: string,
  isActive: boolean
): Promise<InvitationRecord> {
  const client = requireClient();
  const { data, error } = await client
    .from('invitations')
    .update({ is_active: isActive })
    .eq('id', invitationId)
    .select(INVITATION_SAFE_COLUMNS)
    .single();

  if (error) {
    throw new Error(error.message || 'Failed to update invitation active status.');
  }

  return data as InvitationRecord;
}

export async function updateInvitationDetails(params: {
  id: string;
  guestName: string;
  whatsappNumber: string;
  guestSide: 'Bride' | 'Groom' | 'Other';
  maxGuests: number;
  notes: string;
  minAllowedGuests: number;
}): Promise<InvitationRecord> {
  if (params.maxGuests < params.minAllowedGuests) {
    throw new Error(
      `Maximum invited guests cannot be reduced below existing confirmed attendance (${params.minAllowedGuests}).`
    );
  }

  const client = requireClient();
  const payload = {
    guest_name: params.guestName.trim(),
    whatsapp_number: params.whatsappNumber.trim(),
    guest_side: params.guestSide.toLowerCase(),
    max_guests: params.maxGuests,
    notes: params.notes.trim() || null,
  };

  let { data, error } = await client
    .from('invitations')
    .update(payload)
    .eq('id', params.id)
    .select(INVITATION_SAFE_COLUMNS)
    .single();

  if (error && error.code === '23514') {
    const retry = await client
      .from('invitations')
      .update({ ...payload, guest_side: params.guestSide })
      .eq('id', params.id)
      .select(INVITATION_SAFE_COLUMNS)
      .single();
    data = retry.data;
    error = retry.error;
  }

  if (error) {
    throw new Error(error.message || 'Failed to update guest information.');
  }

  return data as InvitationRecord;
}

export async function deleteInvitationRecord(invitationId: string): Promise<void> {
  const client = requireClient();
  const { error } = await client.from('invitations').delete().eq('id', invitationId);
  if (error) {
    throw new Error(error.message || 'Failed to delete invitation.');
  }
}

export async function upsertManualRsvp(params: {
  invitationId: string;
  maxGuests: number;
  attendance: 'accepted' | 'declined';
  churchAdults: number;
  churchChildren: number;
  churchBabies: number;
  receptionAdults: number;
  receptionChildren: number;
  receptionBabies: number;
}): Promise<RsvpResponseRecord> {
  const isDeclined = params.attendance === 'declined';

  const counts = isDeclined
    ? {
        church_adults: 0,
        church_children: 0,
        church_babies: 0,
        reception_adults: 0,
        reception_children: 0,
        reception_babies: 0,
      }
    : {
        church_adults: params.churchAdults,
        church_children: params.churchChildren,
        church_babies: params.churchBabies,
        reception_adults: params.receptionAdults,
        reception_children: params.receptionChildren,
        reception_babies: params.receptionBabies,
      };

  for (const [field, val] of Object.entries(counts)) {
    if (!Number.isInteger(val) || val < 0) {
      throw new Error(`Invalid guest count for ${field.replace('_', ' ')}. Counts must be non-negative whole numbers.`);
    }
  }

  const churchTotal = counts.church_adults + counts.church_children + counts.church_babies;
  const receptionTotal =
    counts.reception_adults + counts.reception_children + counts.reception_babies;

  if (!isDeclined && churchTotal > params.maxGuests) {
    throw new Error(
      `Church attendance (${churchTotal}) cannot exceed maximum invited guests (${params.maxGuests}).`
    );
  }
  if (!isDeclined && receptionTotal > params.maxGuests) {
    throw new Error(
      `Reception attendance (${receptionTotal}) cannot exceed maximum invited guests (${params.maxGuests}).`
    );
  }

  const client = requireClient();
  const payload = {
    invitation_id: params.invitationId,
    attendance: params.attendance,
    ...counts,
  };

  let { data, error } = await client
    .from('rsvp_responses')
    .upsert(payload, { onConflict: 'invitation_id' })
    .select(RSVP_RESPONSE_COLUMNS)
    .single();

  if (error && error.code === '23514') {
    const titleAttendance = params.attendance === 'accepted' ? 'Accepted' : 'Declined';
    const retry = await client
      .from('rsvp_responses')
      .upsert({ ...payload, attendance: titleAttendance }, { onConflict: 'invitation_id' })
      .select(RSVP_RESPONSE_COLUMNS)
      .single();
    data = retry.data;
    error = retry.error;
  }

  if (error) {
    throw new Error(error.message || 'Failed to save manual RSVP.');
  }

  return data as RsvpResponseRecord;
}

export async function fetchRsvpHistory(invitationId: string): Promise<RsvpHistoryRecord[]> {
  const client = requireClient();
  const { data, error } = await client
    .from('rsvp_history')
    .select('id, invitation_id, previous_response, changed_at')
    .eq('invitation_id', invitationId)
    .order('changed_at', { ascending: false });

  if (error) {
    throw new Error(error.message || 'Unable to load RSVP edit history.');
  }

  return (data ?? []) as RsvpHistoryRecord[];
}

function escapeCsvCell(value: string | number | null | undefined, guardFormula = true): string {
  const raw = value === null || value === undefined ? '' : String(value);
  const safe =
    guardFormula && /^[=+\-@\t\r]/.test(raw)
      ? `'${raw}`
      : raw;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function buildGuestsCsv(guests: InvitationWithRsvp[]): string {
  const headers = [
    'Guest Name',
    'WhatsApp Number',
    'Guest Side',
    'Max Invited Guests',
    'Invitation Active',
    'Sent Status',
    'Sent At',
    'RSVP Status',
    'Church Adults (18+)',
    'Church Children (5-17)',
    'Church Babies (<5)',
    'Church Total',
    'Reception Adults (18+)',
    'Reception Children (5-17)',
    'Reception Babies (<5)',
    'Reception Total',
    'Edit Count',
    'Last Updated',
    'Notes',
  ];

  const rows = guests.map((g) => {
    const status = formatRsvpStatus(g.rsvp);
    const churchTotal = getChurchTotal(g.rsvp);
    const receptionTotal = getReceptionTotal(g.rsvp);
    const lastUpdated = g.rsvp?.updated_at || g.rsvp?.submitted_at || g.created_at;

    return [
      escapeCsvCell(g.guest_name),
      escapeCsvCell(g.whatsapp_number, false),
      escapeCsvCell(formatGuestSide(g.guest_side)),
      escapeCsvCell(g.max_guests, false),
      escapeCsvCell(g.is_active ? 'Active' : 'Disabled'),
      escapeCsvCell(g.is_sent ? 'Sent' : 'Not Sent'),
      escapeCsvCell(g.sent_at ? new Date(g.sent_at).toISOString() : ''),
      escapeCsvCell(status),
      escapeCsvCell(g.rsvp?.church_adults ?? 0, false),
      escapeCsvCell(g.rsvp?.church_children ?? 0, false),
      escapeCsvCell(g.rsvp?.church_babies ?? 0, false),
      escapeCsvCell(churchTotal, false),
      escapeCsvCell(g.rsvp?.reception_adults ?? 0, false),
      escapeCsvCell(g.rsvp?.reception_children ?? 0, false),
      escapeCsvCell(g.rsvp?.reception_babies ?? 0, false),
      escapeCsvCell(receptionTotal, false),
      escapeCsvCell(g.rsvp?.edit_count ?? 0, false),
      escapeCsvCell(lastUpdated ? new Date(lastUpdated).toISOString() : ''),
      escapeCsvCell(g.notes ?? ''),
    ].join(',');
  });

  return [headers.map((h) => escapeCsvCell(h)).join(','), ...rows].join('\r\n');
}
