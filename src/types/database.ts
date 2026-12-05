export type GuestSide = 'Bride' | 'Groom' | 'Other' | 'bride' | 'groom' | 'other';
export type RsvpAttendance = 'accepted' | 'declined' | 'Accepted' | 'Declined';

export interface AdminUserRecord {
  user_id: string;
  full_name: string | null;
  created_at: string;
}

export interface WeddingSettingsRecord {
  id: string;
  groom_name: string;
  bride_name: string;
  wedding_date: string;
  church_name: string;
  church_time: string;
  reception_venue: string;
  reception_time: string;
  couple_photo_url: string | null;
  music_url: string | null;
  rsvp_deadline: string | null;
  rsvp_enabled: boolean;
  updated_at: string;
}

/**
 * Safe projection of invitations table (intentionally excludes `pin_hash`).
 */
export interface InvitationRecord {
  id: string;
  guest_name: string;
  whatsapp_number: string;
  guest_side: string;
  max_guests: number;
  invitation_token: string;
  is_sent: boolean;
  sent_at: string | null;
  is_active: boolean;
  notes: string | null;
  created_at: string;
}

export interface RsvpResponseRecord {
  invitation_id: string;
  attendance: string;
  church_adults: number;
  church_children: number;
  church_babies: number;
  reception_adults: number;
  reception_children: number;
  reception_babies: number;
  edit_count: number;
  submitted_at: string;
  updated_at: string;
}

export interface RsvpHistoryRecord {
  id: string;
  invitation_id: string;
  previous_response: Record<string, unknown> | null;
  changed_at: string;
}

export type WeddingMediaType =
  | 'cover_photo'
  | 'album_photo'
  | 'memory_card'
  | 'pass_photo'
  | 'couple_portrait'
  | 'wedding_video'
  | 'music';

export interface WeddingMediaRecord {
  id: string;
  media_type: string;
  file_url: string;
  caption: string | null;
  display_order: number;
  is_active: boolean;
  created_at: string;
  title?: string | null;
  storage_path?: string | null;
  legacy_key?: string | null;
}

export type PassPhotoMode = 'use_cover' | 'custom' | 'default';

export interface BackgroundMusicConfig {
  enabled: boolean;
  customAudioUrl: string | null;
  trackName: string | null;
  volume: number;
  loop: boolean;
}

export interface PublicWeddingMediaBundle {
  coverPhoto: WeddingMediaRecord | null;
  albumPhotos: WeddingMediaRecord[];
  memoryRecords: WeddingMediaRecord[];
  passPhotoRecord: WeddingMediaRecord | null;
  passPhotoMode: PassPhotoMode;
  resolvedPassPhotoUrl: string | null;
  weddingVideo: WeddingMediaRecord | null;
  musicConfig: BackgroundMusicConfig;
}

export interface CreateInvitationRpcResult {
  id: string;
  guest_name: string;
  invitation_token: string;
  pin: string;
}

export interface InvitationWithRsvp extends InvitationRecord {
  rsvp: RsvpResponseRecord | null;
}

export interface SafeWeddingContext {
  groom_name: string;
  bride_name: string;
  wedding_date: string | null;
  church_name: string;
  church_time: string;
  reception_venue: string;
  reception_time: string;
  couple_photo_url: string | null;
  rsvp_deadline: string | null;
  rsvp_enabled: boolean;
}

export type InvitationPortalStatus = 'ok' | 'not_found' | 'disabled' | 'expired';

export interface PublicInvitationSummary {
  status: InvitationPortalStatus;
  guest_name?: string;
  guest_side?: string;
  max_guests?: number;
  is_active?: boolean;
  has_rsvp?: boolean;
  rsvp_closed: boolean;
  wedding: SafeWeddingContext;
}

export interface VerifyGuestPinResponse {
  ok: boolean;
  error_code?: 'not_found' | 'disabled' | 'invalid_format' | 'invalid_pin' | 'rate_limited';
  message?: string;
  remaining_attempts?: number;
  retry_after_seconds?: number;
  session_token?: string;
  rsvp_closed?: boolean;
  invitation?: {
    guest_name: string;
    guest_side: string;
    max_guests: number;
    is_active: boolean;
  };
  rsvp?: RsvpResponseRecord | null;
  wedding?: SafeWeddingContext;
}

export interface SubmitGuestRsvpResponse {
  ok: boolean;
  error_code?: 'session_expired' | 'disabled' | 'rsvp_closed' | 'validation_error';
  message?: string;
  rsvp?: RsvpResponseRecord;
}

export interface AdminInvitationPreviewResponse {
  status: InvitationPortalStatus;
  guest_name?: string;
  guest_side?: string;
  max_guests?: number;
  is_active?: boolean;
  is_sent?: boolean;
  rsvp_closed: boolean;
  rsvp?: RsvpResponseRecord | null;
  wedding: SafeWeddingContext;
  migrationRequired?: boolean;
}

