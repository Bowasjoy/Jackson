import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const rawUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() ?? '';
const rawAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() ?? '';
const rawPublicSiteUrl = (import.meta.env.VITE_PUBLIC_SITE_URL as string | undefined)?.trim() ?? '';

function isValidHttpUrl(value: string): boolean {
  if (!value) return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function normalizeSupabaseUrl(value: string): string {
  if (!value) return '';
  try {
    const parsed = new URL(value);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return '';
    const cleanPath = parsed.pathname
      .replace(/\/+(rest|auth|storage|realtime|functions)\/v1\/?.*$/i, '')
      .replace(/\/+$/, '');
    return `${parsed.origin}${cleanPath}`;
  } catch {
    return '';
  }
}

const supabaseUrl = normalizeSupabaseUrl(rawUrl);

export const isSupabaseConfigured: boolean = supabaseUrl.length > 0 && rawAnonKey.length > 0;

export function getSupabaseUploadConfig(): { supabaseUrl: string; anonKey: string } | null {
  if (!isSupabaseConfigured) return null;
  return { supabaseUrl, anonKey: rawAnonKey };
}

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl, rawAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false,
      },
    })
  : null;

/**
 * Explicit safe columns for querying `invitations` so `pin_hash` is never fetched or exposed.
 */
export const INVITATION_SAFE_COLUMNS =
  'id, guest_name, whatsapp_number, guest_side, max_guests, invitation_token, is_sent, sent_at, is_active, notes, created_at';

export const RSVP_RESPONSE_COLUMNS =
  'invitation_id, attendance, church_adults, church_children, church_babies, reception_adults, reception_children, reception_babies, edit_count, submitted_at, updated_at';

export interface PublicSiteResolution {
  baseUrl: string;
  isPreviewMode: boolean;
  canSharePublicLink: boolean;
  reason: 'configured' | 'localhost' | 'missing';
}

function isLocalHostname(hostname: string): boolean {
  const host = hostname.toLowerCase();
  return (
    host === 'localhost' ||
    host === '127.0.0.1' ||
    host === '0.0.0.0' ||
    host === '::1' ||
    host === '[::1]'
  );
}

/**
 * Resolves the canonical public URL from `VITE_PUBLIC_SITE_URL` for production
 * invitation links (`/i/{token}`).
 * When `VITE_PUBLIC_SITE_URL` is missing or points to localhost, flags preview mode
 * and avoids generating misleading shareable URLs.
 */
export function resolvePublicSiteUrl(): PublicSiteResolution {
  if (!rawPublicSiteUrl) {
    return {
      baseUrl: '',
      isPreviewMode: true,
      canSharePublicLink: false,
      reason: 'missing',
    };
  }

  try {
    const parsed = new URL(rawPublicSiteUrl);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return {
        baseUrl: '',
        isPreviewMode: true,
        canSharePublicLink: false,
        reason: 'missing',
      };
    }

    if (isLocalHostname(parsed.hostname)) {
      return {
        baseUrl: '',
        isPreviewMode: true,
        canSharePublicLink: false,
        reason: 'localhost',
      };
    }

    const normalized = `${parsed.origin}${parsed.pathname.replace(/\/+$/, '')}`;
    return {
      baseUrl: normalized,
      isPreviewMode: false,
      canSharePublicLink: true,
      reason: 'configured',
    };
  } catch {
    return {
      baseUrl: '',
      isPreviewMode: true,
      canSharePublicLink: false,
      reason: 'missing',
    };
  }
}

export interface InvitationLinkInfo {
  relativePath: string;
  shareableUrl: string | null;
  isPreviewMode: boolean;
  canSharePublicLink: boolean;
  previewReason: 'configured' | 'localhost' | 'missing';
}

export function buildInvitationUrl(token: string): InvitationLinkInfo {
  const cleanToken = encodeURIComponent(token.trim());
  const relativePath = `/i/${cleanToken}`;
  const resolution = resolvePublicSiteUrl();
  return {
    relativePath,
    shareableUrl:
      resolution.canSharePublicLink && resolution.baseUrl
        ? `${resolution.baseUrl}${relativePath}`
        : null,
    isPreviewMode: resolution.isPreviewMode,
    canSharePublicLink: resolution.canSharePublicLink,
    previewReason: resolution.reason,
  };
}
