import {
  compressImageForUpload,
  formatBytesCompact,
  sanitizeSafeMediaUrl,
  validateAudioFile,
  validateVideoFile,
} from './mediaCompression';
import { getSupabaseUploadConfig, supabase } from './supabase';
import type {
  BackgroundMusicConfig,
  PassPhotoMode,
  PublicWeddingMediaBundle,
  WeddingMediaRecord,
} from '../types/database';

export const WEDDING_MEDIA_BUCKET = 'wedding-media';

export const DEFAULT_MUSIC_CONFIG: BackgroundMusicConfig = {
  enabled: true,
  customAudioUrl: null,
  trackName: null,
  volume: 65,
  loop: true,
};

const MEDIA_SELECT_EXTENDED =
  'id, media_type, file_url, caption, display_order, is_active, created_at, title, storage_path, legacy_key';
const MEDIA_SELECT_BASE =
  'id, media_type, file_url, caption, display_order, is_active, created_at';

const PASS_PHOTO_MEDIA_TYPES = [
  'pass_photo',
  'couple_portrait',
  'portrait',
  'ticket_portrait',
  'couple',
] as const;

export interface UploadProgressInfo {
  percent: number;
  label: string;
}

export interface AdminMediaSnapshot {
  records: WeddingMediaRecord[];
  couplePhotoSetting: string | null;
  musicUrlSetting: string | null;
  migrationRequired: boolean;
  migrationNotice: string | null;
}

function requireClient() {
  if (!supabase) {
    throw new Error(
      'Supabase is not configured. Please verify VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.'
    );
  }
  return supabase;
}

function createUniqueStoragePath(folder: string, ext: string): string {
  const cleanFolder = folder.replace(/[^a-z0-9/_-]/gi, '').replace(/^\/+|\/+$/g, '');
  const randomSuffix =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  return `${cleanFolder}/${Date.now()}-${randomSuffix}.${ext}`;
}

function extractStoragePathFromUrl(fileUrl: string | null | undefined): string | null {
  if (!fileUrl) return null;
  const marker = `/storage/v1/object/public/${WEDDING_MEDIA_BUCKET}/`;
  const idx = fileUrl.indexOf(marker);
  if (idx === -1) return null;
  const raw = fileUrl.slice(idx + marker.length).split('?')[0];
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

async function removeStorageObjectQuietly(
  storagePath: string | null | undefined,
  fileUrl?: string | null
): Promise<void> {
  if (!supabase) return;
  const resolvedPath = storagePath || extractStoragePathFromUrl(fileUrl);
  if (!resolvedPath) return;
  try {
    await supabase.storage.from(WEDDING_MEDIA_BUCKET).remove([resolvedPath]);
  } catch {
    // Best-effort cleanup so DB consistency is never blocked by an already-removed file
  }
}

function extractRawErrorMessage(err: unknown, fallback: string): string {
  if (err instanceof Error) return err.message || fallback;
  if (err && typeof err === 'object') {
    const rec = err as Record<string, unknown>;
    const msg =
      (typeof rec.message === 'string' && rec.message) ||
      (typeof rec.error === 'string' && rec.error) ||
      (typeof rec.msg === 'string' && rec.msg) ||
      '';
    const code = typeof rec.code === 'string' || typeof rec.statusCode === 'string'
      ? String(rec.code ?? rec.statusCode)
      : '';
    if (msg && code && !msg.includes(code)) {
      return `${msg} (${code})`;
    }
    if (msg) return msg;
  }
  return String(err ?? fallback) || fallback;
}

function normalizeMediaError(err: unknown, fallback: string): Error {
  const msg = extractRawErrorMessage(err, fallback);
  const lower = msg.toLowerCase();

  if (lower.includes('jwt') || lower.includes('unauthorized') || lower.includes('invalid token')) {
    return new Error(
      `Admin session expired or unauthorized (${msg}). Please refresh or sign in again.`
    );
  }

  if (
    lower.includes('exceeded the maximum allowed size') ||
    lower.includes('payload too large') ||
    lower.includes('entity too large') ||
    lower.includes('413')
  ) {
    return new Error(
      `Upload rejected by Supabase Storage size limit (${msg}). Ensure the file is within the 50 MB bucket limit and Supabase project upload limit.`
    );
  }

  if (lower.includes('mime type') || lower.includes('content-type')) {
    return new Error(
      `Unsupported file type rejected by Supabase Storage (${msg}). Please verify supabase_phase4_theme_music_migration.sql has been executed if uploading music.`
    );
  }

  if (
    lower.includes('bucket not found') ||
    lower.includes('wedding_media_media_type_check') ||
    lower.includes('schema cache') ||
    (lower.includes('column') && lower.includes('does not exist'))
  ) {
    return new Error(
      `Supabase Photo & Media schema/bucket issue: ${msg}. Please verify supabase_phase3_media_migration.sql and supabase_phase4_theme_music_migration.sql have been executed.`
    );
  }

  if (lower.includes('row-level security') || lower.includes('permission denied')) {
    return new Error(
      `Database or Storage permission error: ${msg}. Ensure you are signed in as a Wedding Admin and the Phase 3 & Phase 4 migration policies are active.`
    );
  }

  return new Error(msg || fallback);
}

function isMissingPhase3ColumnError(message: string): boolean {
  const lower = message.toLowerCase();
  return (
    (lower.includes('title') && lower.includes('does not exist')) ||
    (lower.includes('storage_path') && lower.includes('does not exist')) ||
    (lower.includes('legacy_key') && lower.includes('does not exist')) ||
    lower.includes('schema cache')
  );
}

function parseStorageErrorResponse(responseText: string, status: number, statusText: string): string {
  try {
    const parsed = JSON.parse(responseText) as Record<string, unknown>;
    const msg =
      (typeof parsed.message === 'string' && parsed.message) ||
      (typeof parsed.error === 'string' && parsed.error) ||
      (typeof parsed.msg === 'string' && parsed.msg) ||
      '';
    const code = parsed.statusCode ?? parsed.code ?? status;
    if (msg) return `${msg} (HTTP ${code})`;
  } catch {
    if (responseText.trim()) {
      return `${responseText.trim().slice(0, 220)} (HTTP ${status})`;
    }
  }
  return `Supabase Storage upload failed (HTTP ${status} ${statusText || ''})`.trim();
}

function uploadViaXhr(params: {
  supabaseUrl: string;
  anonKey: string;
  accessToken: string;
  storagePath: string;
  blob: Blob;
  contentType: string;
  mediaKind?: 'image' | 'video' | 'audio';
  onProgress?: (info: UploadProgressInfo) => void;
}): Promise<void> {
  return new Promise((resolve, reject) => {
    const encodedPath = params.storagePath
      .split('/')
      .map((part) => encodeURIComponent(part))
      .join('/');
    const endpoint = `${params.supabaseUrl}/storage/v1/object/${encodeURIComponent(
      WEDDING_MEDIA_BUCKET
    )}/${encodedPath}`;

    const xhr = new XMLHttpRequest();
    xhr.open('POST', endpoint, true);
    xhr.setRequestHeader('Authorization', `Bearer ${params.accessToken}`);
    xhr.setRequestHeader('apikey', params.anonKey);
    xhr.setRequestHeader('x-upsert', 'false');
    xhr.setRequestHeader('cache-control', '3600');
    xhr.setRequestHeader('Content-Type', params.contentType);

    xhr.upload.onprogress = (event) => {
      if (!event.lengthComputable || event.total <= 0) return;
      const ratio = Math.min(1, Math.max(0, event.loaded / event.total));
      const scaledPercent = Math.round(20 + ratio * 68);
      const label =
        params.mediaKind === 'video'
          ? `Uploading video: ${Math.round(ratio * 100)}% (${formatBytesCompact(
              event.loaded
            )} / ${formatBytesCompact(event.total)})`
          : params.mediaKind === 'audio'
            ? `Uploading music: ${Math.round(ratio * 100)}% (${formatBytesCompact(
                event.loaded
              )} / ${formatBytesCompact(event.total)})`
            : `Uploading to Supabase Storage (${Math.round(ratio * 100)}%)...`;
      params.onProgress?.({ percent: scaledPercent, label });
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve();
      } else {
        const msg = parseStorageErrorResponse(xhr.responseText, xhr.status, xhr.statusText);
        reject(new Error(msg));
      }
    };

    xhr.onerror = () => {
      reject(
        new Error(
          'Network error while uploading to Supabase Storage. Please check your internet connection and try again.'
        )
      );
    };

    xhr.onabort = () => {
      reject(new Error('Upload was cancelled before completing.'));
    };

    xhr.send(params.blob);
  });
}

async function uploadBlobToStorage(params: {
  folder: string;
  blob: Blob;
  extension: string;
  contentType: string;
  mediaKind?: 'image' | 'video' | 'audio';
  onProgress?: (info: UploadProgressInfo) => void;
}): Promise<{ publicUrl: string; storagePath: string }> {
  const client = requireClient();
  const storagePath = createUniqueStoragePath(params.folder, params.extension);

  params.onProgress?.({
    percent: 20,
    label:
      params.mediaKind === 'video'
        ? 'Starting video upload...'
        : params.mediaKind === 'audio'
          ? 'Starting music upload...'
          : 'Uploading to Supabase Storage...',
  });

  const config = getSupabaseUploadConfig();
  const { data: sessionData } = await client.auth.getSession();
  const accessToken = sessionData.session?.access_token;

  if (config && accessToken && typeof XMLHttpRequest !== 'undefined') {
    try {
      await uploadViaXhr({
        supabaseUrl: config.supabaseUrl,
        anonKey: config.anonKey,
        accessToken,
        storagePath,
        blob: params.blob,
        contentType: params.contentType,
        mediaKind: params.mediaKind,
        onProgress: params.onProgress,
      });
    } catch (xhrErr) {
      throw normalizeMediaError(xhrErr, 'Failed to upload file to Supabase Storage.');
    }
  } else {
    const { error: uploadError } = await client.storage
      .from(WEDDING_MEDIA_BUCKET)
      .upload(storagePath, params.blob, {
        contentType: params.contentType,
        cacheControl: '3600',
        upsert: false,
      });

    if (uploadError) {
      throw normalizeMediaError(uploadError, 'Failed to upload file to Supabase Storage.');
    }
  }

  params.onProgress?.({ percent: 90, label: 'Saving media record in database...' });

  const { data: urlData } = client.storage.from(WEDDING_MEDIA_BUCKET).getPublicUrl(storagePath);
  const safeUrl = sanitizeSafeMediaUrl(urlData?.publicUrl);
  if (!safeUrl) {
    await removeStorageObjectQuietly(storagePath);
    throw new Error('Supabase Storage returned an invalid public media URL.');
  }

  return { publicUrl: safeUrl, storagePath };
}

export async function uploadImageAsset(params: {
  file: File;
  folder: string;
  maxDimension?: number;
  onProgress?: (info: UploadProgressInfo) => void;
}): Promise<{ publicUrl: string; storagePath: string }> {
  params.onProgress?.({ percent: 10, label: 'Validating & optimizing image...' });
  const prepared = await compressImageForUpload(params.file, {
    maxDimension: params.maxDimension ?? 1800,
  });

  return uploadBlobToStorage({
    folder: params.folder,
    blob: prepared.blob,
    extension: prepared.extension,
    contentType: prepared.contentType,
    mediaKind: 'image',
    onProgress: params.onProgress,
  });
}

export async function uploadVideoAsset(params: {
  file: File;
  onProgress?: (info: UploadProgressInfo) => void;
}): Promise<{ publicUrl: string; storagePath: string }> {
  params.onProgress?.({ percent: 10, label: 'Validating MP4 video...' });
  validateVideoFile(params.file);

  return uploadBlobToStorage({
    folder: 'videos',
    blob: params.file,
    extension: 'mp4',
    contentType: 'video/mp4',
    mediaKind: 'video',
    onProgress: params.onProgress,
  });
}

export async function uploadMusicAsset(params: {
  file: File;
  onProgress?: (info: UploadProgressInfo) => void;
}): Promise<{ publicUrl: string; storagePath: string; trackName: string }> {
  params.onProgress?.({ percent: 10, label: 'Validating audio file...' });
  const prepared = validateAudioFile(params.file);

  const uploaded = await uploadBlobToStorage({
    folder: 'music',
    blob: params.file,
    extension: prepared.extension,
    contentType: prepared.contentType,
    mediaKind: 'audio',
    onProgress: params.onProgress,
  });

  return {
    ...uploaded,
    trackName: prepared.originalName,
  };
}

function sortByCreatedDesc(a: WeddingMediaRecord, b: WeddingMediaRecord): number {
  const ta = a.created_at ? Date.parse(a.created_at) : 0;
  const tb = b.created_at ? Date.parse(b.created_at) : 0;
  return tb - ta;
}

function pickNewestRecord(records: WeddingMediaRecord[], requireActive: boolean): WeddingMediaRecord | null {
  const pool = requireActive ? records.filter((r) => r.is_active) : records;
  if (pool.length === 0) return null;
  return [...pool].sort(sortByCreatedDesc)[0] ?? null;
}

export function getAdminAlbumPhotos(records: WeddingMediaRecord[]): WeddingMediaRecord[] {
  return records
    .filter((r) => r.media_type.toLowerCase() === 'album_photo')
    .sort((a, b) => {
      const diff = (a.display_order ?? 0) - (b.display_order ?? 0);
      if (diff !== 0) return diff;
      const ta = a.created_at ? Date.parse(a.created_at) : 0;
      const tb = b.created_at ? Date.parse(b.created_at) : 0;
      return ta - tb;
    });
}

export function getAdminWeddingVideo(records: WeddingMediaRecord[]): WeddingMediaRecord | null {
  const videos = records.filter(
    (r) => r.media_type.toLowerCase() === 'wedding_video' && Boolean(sanitizeSafeMediaUrl(r.file_url))
  );
  if (videos.length === 0) return null;
  const active = videos.find((v) => v.is_active);
  return active ?? [...videos].sort(sortByCreatedDesc)[0] ?? null;
}

export function getAdminMusicRecord(records: WeddingMediaRecord[]): WeddingMediaRecord | null {
  const musicRows = records.filter((r) => r.media_type.toLowerCase() === 'music');
  if (musicRows.length === 0) return null;
  const canonical = musicRows.find((r) => r.legacy_key === 'background_music');
  return canonical ?? [...musicRows].sort(sortByCreatedDesc)[0] ?? null;
}

export function parseMusicConfigFromRecords(
  records: WeddingMediaRecord[],
  musicUrlSetting?: string | null
): BackgroundMusicConfig {
  const record = getAdminMusicRecord(records);
  const safeSettingUrl = !record ? sanitizeSafeMediaUrl(musicUrlSetting) : null;

  if (!record) {
    return {
      ...DEFAULT_MUSIC_CONFIG,
      customAudioUrl: safeSettingUrl,
      trackName: safeSettingUrl ? 'Custom Wedding Music' : null,
    };
  }

  let parsed: Record<string, unknown> = {};
  if (record.caption) {
    try {
      const candidate = JSON.parse(record.caption) as unknown;
      if (candidate && typeof candidate === 'object' && !Array.isArray(candidate)) {
        parsed = candidate as Record<string, unknown>;
      }
    } catch {
      parsed = {};
    }
  }

  const enabled =
    typeof parsed.enabled === 'boolean' ? parsed.enabled : record.is_active !== false;
  const rawVolume = typeof parsed.volume === 'number' ? parsed.volume : DEFAULT_MUSIC_CONFIG.volume;
  const volume = Math.min(100, Math.max(0, Math.round(rawVolume)));
  const loop = typeof parsed.loop === 'boolean' ? parsed.loop : DEFAULT_MUSIC_CONFIG.loop;

  const customAudioUrl = sanitizeSafeMediaUrl(record.file_url);
  const rawTrackName =
    (typeof parsed.trackName === 'string' && parsed.trackName.trim()) ||
    (typeof record.title === 'string' && record.title.trim()) ||
    null;

  return {
    enabled,
    customAudioUrl,
    trackName: customAudioUrl ? rawTrackName || 'Custom Wedding Music' : null,
    volume,
    loop,
  };
}

export function buildMediaBundleFromRecords(
  records: WeddingMediaRecord[],
  couplePhotoSetting?: string | null,
  musicUrlSetting?: string | null
): PublicWeddingMediaBundle {
  const byType = (type: string) =>
    records
      .filter((r) => r.media_type.toLowerCase() === type)
      .sort((a, b) => (a.display_order ?? 0) - (b.display_order ?? 0));

  const coverCandidates = byType('cover_photo').filter((r) => Boolean(sanitizeSafeMediaUrl(r.file_url)));
  const coverPhoto = pickNewestRecord(coverCandidates, true);

  const albumPhotos = byType('album_photo').filter(
    (r) => r.is_active && Boolean(sanitizeSafeMediaUrl(r.file_url))
  );
  const memoryRecords = byType('memory_card');

  const passCandidates = records.filter((r) =>
    PASS_PHOTO_MEDIA_TYPES.includes(r.media_type.toLowerCase() as (typeof PASS_PHOTO_MEDIA_TYPES)[number])
  );
  const passPhotoRecord =
    pickNewestRecord(
      passCandidates.filter((r) => r.media_type.toLowerCase() === 'pass_photo'),
      true
    ) ??
    pickNewestRecord(passCandidates, true) ??
    pickNewestRecord(passCandidates, false);

  const videoCandidates = byType('wedding_video').filter((r) =>
    Boolean(sanitizeSafeMediaUrl(r.file_url))
  );
  const weddingVideo = pickNewestRecord(videoCandidates, true);

  let passPhotoMode: PassPhotoMode = 'default';
  let resolvedPassPhotoUrl: string | null = null;

  const safeCoverUrl = sanitizeSafeMediaUrl(coverPhoto?.file_url);
  const safeCustomPassUrl = sanitizeSafeMediaUrl(passPhotoRecord?.file_url);
  const safeSettingUrl = sanitizeSafeMediaUrl(couplePhotoSetting);

  if (passPhotoRecord && passPhotoRecord.is_active) {
    if (passPhotoRecord.legacy_key === 'use_cover') {
      passPhotoMode = 'use_cover';
      // Strictly follow current Main Cover Photo (or null/default if cover was removed)
      resolvedPassPhotoUrl = safeCoverUrl;
    } else if (safeCustomPassUrl) {
      passPhotoMode = 'custom';
      resolvedPassPhotoUrl = safeCustomPassUrl;
    }
  } else if (safeSettingUrl) {
    passPhotoMode = safeCoverUrl && safeSettingUrl === safeCoverUrl ? 'use_cover' : 'custom';
    resolvedPassPhotoUrl = safeSettingUrl;
  }

  const musicConfig = parseMusicConfigFromRecords(records, musicUrlSetting);

  return {
    coverPhoto,
    albumPhotos,
    memoryRecords,
    passPhotoRecord,
    passPhotoMode,
    resolvedPassPhotoUrl,
    weddingVideo,
    musicConfig,
  };
}

/**
 * Public read loader for `/` and `/i/:token`.
 * Fetches ONLY active non-PII wedding media plus hidden legacy memory keys.
 */
export async function fetchPublicWeddingMedia(): Promise<{
  bundle: PublicWeddingMediaBundle;
  hiddenMemoryKeys: string[];
}> {
  if (!supabase) {
    return {
      bundle: buildMediaBundleFromRecords([]),
      hiddenMemoryKeys: [],
    };
  }

  let records: WeddingMediaRecord[] = [];
  let hiddenKeys: string[] = [];

  try {
    const res = await supabase
      .from('wedding_media')
      .select(MEDIA_SELECT_EXTENDED)
      .eq('is_active', true)
      .order('display_order', { ascending: true })
      .order('created_at', { ascending: true });

    if (res.error && isMissingPhase3ColumnError(res.error.message)) {
      const fallbackRes = await supabase
        .from('wedding_media')
        .select(MEDIA_SELECT_BASE)
        .eq('is_active', true)
        .order('display_order', { ascending: true })
        .order('created_at', { ascending: true });
      records = (fallbackRes.data ?? []) as WeddingMediaRecord[];
    } else if (!res.error) {
      records = (res.data ?? []) as WeddingMediaRecord[];
    }
  } catch {
    records = [];
  }

  try {
    const hiddenRes = await supabase.rpc('get_hidden_memory_keys');
    if (!hiddenRes.error && Array.isArray(hiddenRes.data)) {
      hiddenKeys = hiddenRes.data.filter((k): k is string => typeof k === 'string');
    }
  } catch {
    hiddenKeys = [];
  }

  return {
    bundle: buildMediaBundleFromRecords(records),
    hiddenMemoryKeys: hiddenKeys,
  };
}

/**
 * Admin snapshot loader returning all active and inactive media records plus
 * current `wedding_settings.couple_photo_url` and Phase 3 schema readiness status.
 */
export async function fetchAdminMediaSnapshot(): Promise<AdminMediaSnapshot> {
  const client = requireClient();

  let migrationRequired = false;
  let migrationNotice: string | null = null;
  let records: WeddingMediaRecord[] = [];

  const extRes = await client
    .from('wedding_media')
    .select(MEDIA_SELECT_EXTENDED)
    .order('display_order', { ascending: true })
    .order('created_at', { ascending: true });

  if (extRes.error) {
    if (isMissingPhase3ColumnError(extRes.error.message)) {
      migrationRequired = true;
      migrationNotice =
        'Run supabase_phase3_media_migration.sql in your Supabase SQL Editor to enable Photo & Media storage uploads, memory card titles, and public media rules.';
      const baseRes = await client
        .from('wedding_media')
        .select(MEDIA_SELECT_BASE)
        .order('display_order', { ascending: true })
        .order('created_at', { ascending: true });
      if (!baseRes.error) {
        records = (baseRes.data ?? []) as WeddingMediaRecord[];
      }
    } else {
      throw normalizeMediaError(extRes.error, 'Unable to load wedding media records.');
    }
  } else {
    records = (extRes.data ?? []) as WeddingMediaRecord[];
  }

  // Only flag Storage setup issue if the bucket itself is genuinely missing
  if (!migrationRequired) {
    try {
      const { error: storageListErr } = await client.storage
        .from(WEDDING_MEDIA_BUCKET)
        .list('', { limit: 1 });
      if (storageListErr && storageListErr.message.toLowerCase().includes('bucket not found')) {
        migrationRequired = true;
        migrationNotice =
          'Supabase Storage bucket "wedding-media" was not found. Run supabase_phase3_media_migration.sql in your Supabase SQL Editor.';
      }
    } catch {
      // Ignore transient network failures
    }
  }

  let couplePhotoSetting: string | null = null;
  let musicUrlSetting: string | null = null;
  try {
    const settingsRes = await client
      .from('wedding_settings')
      .select('id, couple_photo_url, music_url')
      .order('updated_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    if (!settingsRes.error && settingsRes.data) {
      couplePhotoSetting = sanitizeSafeMediaUrl(settingsRes.data.couple_photo_url);
      musicUrlSetting = sanitizeSafeMediaUrl(settingsRes.data.music_url);
    }
  } catch {
    couplePhotoSetting = null;
    musicUrlSetting = null;
  }

  return {
    records,
    couplePhotoSetting,
    musicUrlSetting,
    migrationRequired,
    migrationNotice,
  };
}

/**
 * Keeps `public.wedding_settings.couple_photo_url` synchronized with the active
 * Confirmation Pass Photo so Phase 2 RPCs (`phase2_get_safe_wedding_context`)
 * also reflect the saved portrait URL.
 */
async function syncWeddingSettingsPassPhoto(newUrl: string | null): Promise<void> {
  const client = requireClient();
  const { data: existing, error: fetchErr } = await client
    .from('wedding_settings')
    .select('id')
    .order('updated_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (fetchErr) {
    const code = fetchErr.code ?? '';
    const msg = (fetchErr.message ?? '').toLowerCase();
    // Only ignore if wedding_settings table does not exist in this project
    if (code === '42P01' || msg.includes('does not exist')) {
      return;
    }
    throw normalizeMediaError(fetchErr, 'Unable to read wedding_settings for pass photo sync.');
  }

  if (existing?.id) {
    const { error: updateErr } = await client
      .from('wedding_settings')
      .update({
        couple_photo_url: newUrl,
        updated_at: new Date().toISOString(),
      })
      .eq('id', existing.id);
    if (updateErr) {
      throw normalizeMediaError(updateErr, 'Unable to update wedding confirmation pass photo.');
    }
  } else if (newUrl) {
    const { error: insertErr } = await client.from('wedding_settings').insert({
      groom_name: 'Jackson',
      bride_name: 'Ancy',
      couple_photo_url: newUrl,
    });
    if (insertErr) {
      throw normalizeMediaError(insertErr, 'Unable to save wedding confirmation pass photo.');
    }
  }
}

/**
 * Safely saves a single-slot record (`cover_photo`, `pass_photo`, `wedding_video`),
 * updating any existing row of those media types and cleaning up any duplicates
 * so unique constraints `(media_type, legacy_key)` and stale rows never conflict.
 */
async function saveSingleSlotRecord(params: {
  matchTypes: readonly string[];
  preferredId?: string | null;
  payload: Record<string, unknown>;
  preserveStoragePaths?: string[];
  errorFallback: string;
}): Promise<WeddingMediaRecord> {
  const client = requireClient();

  const { data: existingRows, error: listErr } = await client
    .from('wedding_media')
    .select(MEDIA_SELECT_EXTENDED)
    .in('media_type', [...params.matchTypes])
    .order('created_at', { ascending: false });

  if (listErr) {
    throw normalizeMediaError(listErr, params.errorFallback);
  }

  const rows = (existingRows ?? []) as WeddingMediaRecord[];
  const targetRow =
    (params.preferredId ? rows.find((r) => r.id === params.preferredId) : null) ??
    rows[0] ??
    null;

  const preserveSet = new Set(params.preserveStoragePaths ?? []);
  let saved: WeddingMediaRecord;

  if (targetRow) {
    // Delete any extra duplicate rows FIRST (specifically if they could hold a conflicting legacy_key)
    const duplicates = rows.filter((r) => r.id !== targetRow.id);
    for (const dup of duplicates) {
      await client.from('wedding_media').delete().eq('id', dup.id);
      if (dup.storage_path && !preserveSet.has(dup.storage_path)) {
        await removeStorageObjectQuietly(dup.storage_path, dup.file_url);
      }
    }

    const { data, error } = await client
      .from('wedding_media')
      .update(params.payload)
      .eq('id', targetRow.id)
      .select(MEDIA_SELECT_EXTENDED)
      .single();

    if (error) {
      throw normalizeMediaError(error, params.errorFallback);
    }
    saved = data as WeddingMediaRecord;

    if (
      targetRow.storage_path &&
      targetRow.storage_path !== saved.storage_path &&
      !preserveSet.has(targetRow.storage_path)
    ) {
      await removeStorageObjectQuietly(targetRow.storage_path, targetRow.file_url);
    }
  } else {
    const { data, error } = await client
      .from('wedding_media')
      .insert(params.payload)
      .select(MEDIA_SELECT_EXTENDED)
      .single();

    if (error) {
      throw normalizeMediaError(error, params.errorFallback);
    }
    saved = data as WeddingMediaRecord;
  }

  return saved;
}

// ============================================================================
// 1. Main Cover Photo Operations
// ============================================================================

export async function saveMainCoverPhoto(params: {
  file: File;
  caption?: string;
  existingRecord?: WeddingMediaRecord | null;
  passPhotoUsesCover?: boolean;
  onProgress?: (info: UploadProgressInfo) => void;
}): Promise<WeddingMediaRecord> {
  const { publicUrl, storagePath } = await uploadImageAsset({
    file: params.file,
    folder: 'cover',
    maxDimension: 1800,
    onProgress: params.onProgress,
  });

  let saved: WeddingMediaRecord;
  try {
    saved = await saveSingleSlotRecord({
      matchTypes: ['cover_photo'],
      preferredId: params.existingRecord?.id,
      preserveStoragePaths: [storagePath],
      payload: {
        media_type: 'cover_photo',
        file_url: publicUrl,
        storage_path: storagePath,
        legacy_key: null,
        caption: params.caption?.trim() || null,
        display_order: 1,
        is_active: true,
      },
      errorFallback: 'Failed to save main cover photo.',
    });
  } catch (err) {
    await removeStorageObjectQuietly(storagePath);
    throw err;
  }

  // Keep Confirmation Pass Photo synced if currently linked to Main Cover Photo
  const client = requireClient();
  const { data: linkedPassRows } = await client
    .from('wedding_media')
    .select('id')
    .eq('media_type', 'pass_photo')
    .eq('legacy_key', 'use_cover');

  const isLinkedToCover =
    Boolean(params.passPhotoUsesCover) || Boolean(linkedPassRows && linkedPassRows.length > 0);

  if (isLinkedToCover) {
    if (linkedPassRows && linkedPassRows.length > 0) {
      await client
        .from('wedding_media')
        .update({ file_url: publicUrl, is_active: true })
        .eq('media_type', 'pass_photo')
        .eq('legacy_key', 'use_cover');
    }
    await syncWeddingSettingsPassPhoto(publicUrl);
  }

  params.onProgress?.({ percent: 100, label: 'Cover photo saved' });
  return saved;
}

export async function updateMainCoverCaption(
  recordId: string,
  caption: string
): Promise<WeddingMediaRecord> {
  const client = requireClient();
  const { data, error } = await client
    .from('wedding_media')
    .update({ caption: caption.trim() || null })
    .eq('id', recordId)
    .select(MEDIA_SELECT_EXTENDED)
    .single();
  if (error) throw normalizeMediaError(error, 'Failed to save cover photo caption.');
  return data as WeddingMediaRecord;
}

export async function removeMainCoverPhoto(params: {
  existingRecord: WeddingMediaRecord;
  passPhotoUsesCover?: boolean;
}): Promise<void> {
  const client = requireClient();
  const { data: coverRows, error: listErr } = await client
    .from('wedding_media')
    .select('id, storage_path, file_url')
    .eq('media_type', 'cover_photo');

  if (listErr) throw normalizeMediaError(listErr, 'Failed to query main cover photo.');

  const rowsToDelete = (coverRows ?? []).length > 0
    ? (coverRows as Array<{ id: string; storage_path: string | null; file_url: string | null }>)
    : [{
        id: params.existingRecord.id,
        storage_path: params.existingRecord.storage_path ?? null,
        file_url: params.existingRecord.file_url,
      }];

  const { error } = await client
    .from('wedding_media')
    .delete()
    .in(
      'id',
      rowsToDelete.map((r) => r.id)
    );
  if (error) throw normalizeMediaError(error, 'Failed to remove main cover photo.');

  for (const row of rowsToDelete) {
    await removeStorageObjectQuietly(row.storage_path, row.file_url);
  }

  const { data: linkedPassRows } = await client
    .from('wedding_media')
    .select('id')
    .eq('media_type', 'pass_photo')
    .eq('legacy_key', 'use_cover');

  const isLinkedToCover =
    Boolean(params.passPhotoUsesCover) || Boolean(linkedPassRows && linkedPassRows.length > 0);

  if (isLinkedToCover) {
    if (linkedPassRows && linkedPassRows.length > 0) {
      await client
        .from('wedding_media')
        .update({ file_url: '' })
        .eq('media_type', 'pass_photo')
        .eq('legacy_key', 'use_cover');
    }
    await syncWeddingSettingsPassPhoto(null);
  }
}

// ============================================================================
// 2. Wedding Photo Album Operations
// ============================================================================

export async function uploadAlbumPhotos(params: {
  files: File[];
  startingOrder: number;
  onProgress?: (info: UploadProgressInfo) => void;
}): Promise<WeddingMediaRecord[]> {
  const client = requireClient();
  const created: WeddingMediaRecord[] = [];
  const total = params.files.length;

  for (let i = 0; i < total; i += 1) {
    const file = params.files[i];
    const stepBase = Math.round((i / total) * 100);
    const { publicUrl, storagePath } = await uploadImageAsset({
      file,
      folder: 'album',
      maxDimension: 1800,
      onProgress: (sub) => {
        const overall = Math.min(99, stepBase + Math.round(sub.percent / total));
        params.onProgress?.({
          percent: overall,
          label: `Uploading photo ${i + 1} of ${total}...`,
        });
      },
    });

    const { data, error } = await client
      .from('wedding_media')
      .insert({
        media_type: 'album_photo',
        file_url: publicUrl,
        storage_path: storagePath,
        caption: null,
        display_order: params.startingOrder + i,
        is_active: true,
      })
      .select(MEDIA_SELECT_EXTENDED)
      .single();

    if (error) {
      await removeStorageObjectQuietly(storagePath);
      throw normalizeMediaError(error, `Failed to save album photo "${file.name}".`);
    }

    created.push(data as WeddingMediaRecord);
  }

  params.onProgress?.({ percent: 100, label: 'Album photos uploaded' });
  return created;
}

export async function replaceAlbumPhotoImage(params: {
  existingRecord: WeddingMediaRecord;
  file: File;
  onProgress?: (info: UploadProgressInfo) => void;
}): Promise<WeddingMediaRecord> {
  const client = requireClient();
  const { publicUrl, storagePath } = await uploadImageAsset({
    file: params.file,
    folder: 'album',
    maxDimension: 1800,
    onProgress: params.onProgress,
  });

  const { data, error } = await client
    .from('wedding_media')
    .update({
      file_url: publicUrl,
      storage_path: storagePath,
    })
    .eq('id', params.existingRecord.id)
    .select(MEDIA_SELECT_EXTENDED)
    .single();

  if (error) {
    await removeStorageObjectQuietly(storagePath);
    throw normalizeMediaError(error, 'Failed to replace album photo.');
  }

  await removeStorageObjectQuietly(
    params.existingRecord.storage_path,
    params.existingRecord.file_url
  );
  params.onProgress?.({ percent: 100, label: 'Photo replaced' });
  return data as WeddingMediaRecord;
}

export async function updateAlbumPhotoMetadata(params: {
  id: string;
  caption?: string | null;
  isActive?: boolean;
  displayOrder?: number;
}): Promise<WeddingMediaRecord> {
  const client = requireClient();
  const patch: Record<string, unknown> = {};
  if (params.caption !== undefined) patch.caption = params.caption?.trim() || null;
  if (params.isActive !== undefined) patch.is_active = params.isActive;
  if (params.displayOrder !== undefined) patch.display_order = params.displayOrder;

  const { data, error } = await client
    .from('wedding_media')
    .update(patch)
    .eq('id', params.id)
    .select(MEDIA_SELECT_EXTENDED)
    .single();

  if (error) throw normalizeMediaError(error, 'Failed to save album photo details.');
  return data as WeddingMediaRecord;
}

export async function reorderMediaRecords(
  orderedIds: Array<{ id: string; displayOrder: number }>
): Promise<void> {
  const client = requireClient();
  for (const item of orderedIds) {
    const { error } = await client
      .from('wedding_media')
      .update({ display_order: item.displayOrder })
      .eq('id', item.id);
    if (error) throw normalizeMediaError(error, 'Failed to update display order.');
  }
}

export async function deleteAlbumPhoto(record: WeddingMediaRecord): Promise<void> {
  const client = requireClient();
  const { error } = await client.from('wedding_media').delete().eq('id', record.id);
  if (error) throw normalizeMediaError(error, 'Failed to delete album photo.');
  await removeStorageObjectQuietly(record.storage_path, record.file_url);
}

// ============================================================================
// 3. Memory Cards — Our Journey of Love Operations
// ============================================================================

export async function saveBuiltInMemoryCard(params: {
  legacyKey: string;
  existingDbId: string | null;
  existingStoragePath: string | null;
  existingFileUrl: string | null;
  defaultImageUrl: string;
  title: string;
  caption: string;
  displayOrder: number;
  isActive: boolean;
  newFile?: File | null;
  resetToDefaultImage?: boolean;
  onProgress?: (info: UploadProgressInfo) => void;
}): Promise<WeddingMediaRecord> {
  const client = requireClient();

  let targetDbId = params.existingDbId;
  let existingStoragePath = params.existingStoragePath;
  let existingFileUrl = params.existingFileUrl;

  if (!targetDbId) {
    const { data: existingByLegacy } = await client
      .from('wedding_media')
      .select(MEDIA_SELECT_EXTENDED)
      .eq('media_type', 'memory_card')
      .eq('legacy_key', params.legacyKey)
      .maybeSingle();

    if (existingByLegacy) {
      const existing = existingByLegacy as WeddingMediaRecord;
      targetDbId = existing.id;
      if (!existingStoragePath) existingStoragePath = existing.storage_path ?? null;
      if (!existingFileUrl && existing.file_url) existingFileUrl = existing.file_url;
    }
  }

  let finalUrl = existingFileUrl || params.defaultImageUrl;
  let finalStoragePath = existingStoragePath;
  let oldStoragePathToDelete: string | null = null;

  if (params.resetToDefaultImage) {
    oldStoragePathToDelete = existingStoragePath;
    finalUrl = params.defaultImageUrl;
    finalStoragePath = null;
  } else if (params.newFile) {
    const uploaded = await uploadImageAsset({
      file: params.newFile,
      folder: 'memories',
      maxDimension: 1600,
      onProgress: params.onProgress,
    });
    oldStoragePathToDelete = existingStoragePath;
    finalUrl = uploaded.publicUrl;
    finalStoragePath = uploaded.storagePath;
  }

  const payload = {
    media_type: 'memory_card',
    legacy_key: params.legacyKey,
    file_url: finalUrl,
    storage_path: finalStoragePath,
    title: params.title.trim() || null,
    caption: params.caption.trim() || null,
    display_order: Math.max(1, Math.round(params.displayOrder)),
    is_active: params.isActive,
  };

  let saved: WeddingMediaRecord;
  if (targetDbId) {
    const { data, error } = await client
      .from('wedding_media')
      .update(payload)
      .eq('id', targetDbId)
      .select(MEDIA_SELECT_EXTENDED)
      .single();
    if (error) {
      if (params.newFile) await removeStorageObjectQuietly(finalStoragePath);
      throw normalizeMediaError(error, 'Failed to update memory card.');
    }
    saved = data as WeddingMediaRecord;
  } else {
    const { data, error } = await client
      .from('wedding_media')
      .insert(payload)
      .select(MEDIA_SELECT_EXTENDED)
      .single();
    if (error) {
      if (params.newFile) await removeStorageObjectQuietly(finalStoragePath);
      throw normalizeMediaError(error, 'Failed to save memory card customization.');
    }
    saved = data as WeddingMediaRecord;
  }

  if (oldStoragePathToDelete && oldStoragePathToDelete !== finalStoragePath) {
    await removeStorageObjectQuietly(oldStoragePathToDelete);
  }

  params.onProgress?.({ percent: 100, label: 'Memory card saved' });
  return saved;
}

export async function createCustomMemoryCard(params: {
  file: File;
  title: string;
  caption: string;
  displayOrder: number;
  onProgress?: (info: UploadProgressInfo) => void;
}): Promise<WeddingMediaRecord> {
  const client = requireClient();
  const { publicUrl, storagePath } = await uploadImageAsset({
    file: params.file,
    folder: 'memories',
    maxDimension: 1600,
    onProgress: params.onProgress,
  });

  const { data, error } = await client
    .from('wedding_media')
    .insert({
      media_type: 'memory_card',
      file_url: publicUrl,
      storage_path: storagePath,
      title: params.title.trim() || 'Cherished Memory',
      caption: params.caption.trim() || null,
      display_order: Math.max(1, Math.round(params.displayOrder)),
      is_active: true,
      legacy_key: null,
    })
    .select(MEDIA_SELECT_EXTENDED)
    .single();

  if (error) {
    await removeStorageObjectQuietly(storagePath);
    throw normalizeMediaError(error, 'Failed to add new memory card.');
  }

  params.onProgress?.({ percent: 100, label: 'New memory card added' });
  return data as WeddingMediaRecord;
}

export async function saveCustomMemoryCard(params: {
  id: string;
  existingStoragePath: string | null;
  existingFileUrl: string;
  title: string;
  caption: string;
  displayOrder: number;
  isActive: boolean;
  newFile?: File | null;
  onProgress?: (info: UploadProgressInfo) => void;
}): Promise<WeddingMediaRecord> {
  const client = requireClient();

  let finalUrl = params.existingFileUrl;
  let finalStoragePath = params.existingStoragePath;
  let oldStoragePathToDelete: string | null = null;

  if (params.newFile) {
    const uploaded = await uploadImageAsset({
      file: params.newFile,
      folder: 'memories',
      maxDimension: 1600,
      onProgress: params.onProgress,
    });
    oldStoragePathToDelete = params.existingStoragePath;
    finalUrl = uploaded.publicUrl;
    finalStoragePath = uploaded.storagePath;
  }

  const { data, error } = await client
    .from('wedding_media')
    .update({
      file_url: finalUrl,
      storage_path: finalStoragePath,
      title: params.title.trim() || 'Cherished Memory',
      caption: params.caption.trim() || null,
      display_order: Math.max(1, Math.round(params.displayOrder)),
      is_active: params.isActive,
    })
    .eq('id', params.id)
    .select(MEDIA_SELECT_EXTENDED)
    .single();

  if (error) {
    if (params.newFile) await removeStorageObjectQuietly(finalStoragePath);
    throw normalizeMediaError(error, 'Failed to update memory card.');
  }

  if (oldStoragePathToDelete && oldStoragePathToDelete !== finalStoragePath) {
    await removeStorageObjectQuietly(oldStoragePathToDelete);
  }

  params.onProgress?.({ percent: 100, label: 'Memory card saved' });
  return data as WeddingMediaRecord;
}

export async function deleteCustomMemoryCard(record: {
  id: string;
  storage_path?: string | null;
  file_url?: string | null;
}): Promise<void> {
  const client = requireClient();
  const { error } = await client.from('wedding_media').delete().eq('id', record.id);
  if (error) throw normalizeMediaError(error, 'Failed to remove memory card.');
  await removeStorageObjectQuietly(record.storage_path, record.file_url);
}

// ============================================================================
// 4. Wedding Confirmation Pass Photo Operations
// ============================================================================

export async function setPassPhotoUseCover(params: {
  coverPhotoUrl: string | null;
  existingPassRecord?: WeddingMediaRecord | null;
}): Promise<WeddingMediaRecord> {
  const safeCover = sanitizeSafeMediaUrl(params.coverPhotoUrl);

  const saved = await saveSingleSlotRecord({
    matchTypes: PASS_PHOTO_MEDIA_TYPES,
    preferredId: params.existingPassRecord?.id,
    payload: {
      media_type: 'pass_photo',
      legacy_key: 'use_cover',
      file_url: safeCover ?? '',
      storage_path: null,
      caption: 'Synced with Main Cover Photo',
      display_order: 1,
      is_active: true,
    },
    errorFallback: 'Failed to link confirmation pass to cover photo.',
  });

  await syncWeddingSettingsPassPhoto(safeCover);
  return saved;
}

export async function saveCustomPassPhoto(params: {
  file: File;
  existingPassRecord?: WeddingMediaRecord | null;
  onProgress?: (info: UploadProgressInfo) => void;
}): Promise<WeddingMediaRecord> {
  const { publicUrl, storagePath } = await uploadImageAsset({
    file: params.file,
    folder: 'pass-photo',
    maxDimension: 1400,
    onProgress: params.onProgress,
  });

  let saved: WeddingMediaRecord;
  try {
    saved = await saveSingleSlotRecord({
      matchTypes: PASS_PHOTO_MEDIA_TYPES,
      preferredId: params.existingPassRecord?.id,
      preserveStoragePaths: [storagePath],
      payload: {
        media_type: 'pass_photo',
        legacy_key: 'custom',
        file_url: publicUrl,
        storage_path: storagePath,
        caption: 'Dedicated Confirmation Pass Portrait',
        display_order: 1,
        is_active: true,
      },
      errorFallback: 'Failed to save confirmation pass photo.',
    });
  } catch (err) {
    await removeStorageObjectQuietly(storagePath);
    throw err;
  }

  await syncWeddingSettingsPassPhoto(publicUrl);
  params.onProgress?.({ percent: 100, label: 'Confirmation pass photo saved' });
  return saved;
}

export async function resetPassPhotoToDefault(
  _existingPassRecord?: WeddingMediaRecord | null
): Promise<void> {
  const client = requireClient();
  const { data: rows, error: listErr } = await client
    .from('wedding_media')
    .select('id, storage_path, file_url')
    .in('media_type', [...PASS_PHOTO_MEDIA_TYPES]);

  if (listErr) throw normalizeMediaError(listErr, 'Failed to query confirmation pass photo.');

  const typedRows = (rows ?? []) as Array<{
    id: string;
    storage_path: string | null;
    file_url: string | null;
  }>;

  if (typedRows.length > 0) {
    const { error } = await client
      .from('wedding_media')
      .delete()
      .in(
        'id',
        typedRows.map((r) => r.id)
      );
    if (error) throw normalizeMediaError(error, 'Failed to reset confirmation pass photo.');

    for (const row of typedRows) {
      if (row.storage_path) {
        await removeStorageObjectQuietly(row.storage_path, row.file_url);
      }
    }
  }

  await syncWeddingSettingsPassPhoto(null);
}

// ============================================================================
// 5. Optional Wedding Video Operations
// ============================================================================

export async function saveWeddingVideo(params: {
  file: File;
  caption?: string;
  existingRecord?: WeddingMediaRecord | null;
  onProgress?: (info: UploadProgressInfo) => void;
}): Promise<WeddingMediaRecord> {
  const { publicUrl, storagePath } = await uploadVideoAsset({
    file: params.file,
    onProgress: params.onProgress,
  });

  let saved: WeddingMediaRecord;
  try {
    saved = await saveSingleSlotRecord({
      matchTypes: ['wedding_video'],
      preferredId: params.existingRecord?.id,
      preserveStoragePaths: [storagePath],
      payload: {
        media_type: 'wedding_video',
        file_url: publicUrl,
        storage_path: storagePath,
        legacy_key: null,
        caption: params.caption?.trim() || null,
        display_order: 1,
        is_active: true,
      },
      errorFallback: 'Failed to save wedding video.',
    });
  } catch (err) {
    await removeStorageObjectQuietly(storagePath);
    throw err;
  }

  params.onProgress?.({ percent: 100, label: 'Wedding video saved' });
  return saved;
}

export async function updateWeddingVideoDetails(params: {
  id: string;
  caption: string;
  isActive: boolean;
}): Promise<WeddingMediaRecord> {
  const client = requireClient();
  const { data, error } = await client
    .from('wedding_media')
    .update({
      caption: params.caption.trim() || null,
      is_active: params.isActive,
    })
    .eq('id', params.id)
    .select(MEDIA_SELECT_EXTENDED)
    .single();
  if (error) throw normalizeMediaError(error, 'Failed to save wedding video settings.');
  return data as WeddingMediaRecord;
}

export async function removeWeddingVideo(record: WeddingMediaRecord): Promise<void> {
  const client = requireClient();
  const { data: videoRows, error: listErr } = await client
    .from('wedding_media')
    .select('id, storage_path, file_url')
    .eq('media_type', 'wedding_video');

  if (listErr) throw normalizeMediaError(listErr, 'Failed to query wedding video.');

  const rowsToDelete = (videoRows ?? []).length > 0
    ? (videoRows as Array<{ id: string; storage_path: string | null; file_url: string | null }>)
    : [{
        id: record.id,
        storage_path: record.storage_path ?? null,
        file_url: record.file_url,
      }];

  const { error } = await client
    .from('wedding_media')
    .delete()
    .in(
      'id',
      rowsToDelete.map((r) => r.id)
    );
  if (error) throw normalizeMediaError(error, 'Failed to delete wedding video.');

  for (const row of rowsToDelete) {
    await removeStorageObjectQuietly(row.storage_path, row.file_url);
  }
}

// ============================================================================
// 6. Background Music Management Operations (Phase 4)
// ============================================================================

async function syncWeddingSettingsMusicUrl(newUrl: string | null): Promise<void> {
  if (!supabase) return;
  try {
    const { data: existing, error: fetchErr } = await supabase
      .from('wedding_settings')
      .select('id')
      .order('updated_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (fetchErr || !existing?.id) return;

    await supabase
      .from('wedding_settings')
      .update({
        music_url: newUrl,
        updated_at: new Date().toISOString(),
      })
      .eq('id', existing.id);
  } catch {
    // Non-blocking mirror: wedding_media is the canonical Phase 4 source of truth
  }
}

function serializeMusicSettingsPayload(params: {
  enabled: boolean;
  volume: number;
  loop: boolean;
  trackName: string | null;
}): string {
  return JSON.stringify({
    enabled: Boolean(params.enabled),
    volume: Math.min(100, Math.max(0, Math.round(params.volume))),
    loop: Boolean(params.loop),
    trackName: params.trackName ? params.trackName.trim() : null,
  });
}

export async function saveCustomBackgroundMusic(params: {
  file: File;
  currentConfig: BackgroundMusicConfig;
  existingRecord?: WeddingMediaRecord | null;
  onProgress?: (info: UploadProgressInfo) => void;
}): Promise<WeddingMediaRecord> {
  const { publicUrl, storagePath, trackName } = await uploadMusicAsset({
    file: params.file,
    onProgress: params.onProgress,
  });

  const captionJson = serializeMusicSettingsPayload({
    enabled: params.currentConfig.enabled,
    volume: params.currentConfig.volume,
    loop: params.currentConfig.loop,
    trackName,
  });

  let saved: WeddingMediaRecord;
  try {
    saved = await saveSingleSlotRecord({
      matchTypes: ['music'],
      preferredId: params.existingRecord?.id,
      preserveStoragePaths: [storagePath],
      payload: {
        media_type: 'music',
        legacy_key: 'background_music',
        file_url: publicUrl,
        storage_path: storagePath,
        title: trackName,
        caption: captionJson,
        display_order: 1,
        is_active: true,
      },
      errorFallback: 'Failed to save custom background music.',
    });
  } catch (err) {
    await removeStorageObjectQuietly(storagePath);
    throw err;
  }

  await syncWeddingSettingsMusicUrl(publicUrl);
  params.onProgress?.({ percent: 100, label: 'Custom background music saved' });
  return saved;
}

export async function saveBackgroundMusicSettings(params: {
  settings: {
    enabled: boolean;
    volume: number;
    loop: boolean;
  };
  currentConfig: BackgroundMusicConfig;
  existingRecord?: WeddingMediaRecord | null;
}): Promise<WeddingMediaRecord> {
  const safeExistingUrl = sanitizeSafeMediaUrl(params.existingRecord?.file_url) ?? '';
  const trackName = safeExistingUrl ? params.currentConfig.trackName : null;

  const captionJson = serializeMusicSettingsPayload({
    enabled: params.settings.enabled,
    volume: params.settings.volume,
    loop: params.settings.loop,
    trackName,
  });

  return saveSingleSlotRecord({
    matchTypes: ['music'],
    preferredId: params.existingRecord?.id,
    preserveStoragePaths: params.existingRecord?.storage_path
      ? [params.existingRecord.storage_path]
      : [],
    payload: {
      media_type: 'music',
      legacy_key: 'background_music',
      file_url: safeExistingUrl,
      storage_path: safeExistingUrl ? params.existingRecord?.storage_path ?? null : null,
      title: trackName,
      caption: captionJson,
      display_order: 1,
      // Always keep is_active = true so anon visitors can read { enabled: false } when muted
      is_active: true,
    },
    errorFallback: 'Failed to save background music settings.',
  });
}

export async function removeCustomBackgroundMusic(params: {
  existingRecord: WeddingMediaRecord | null;
  currentConfig: BackgroundMusicConfig;
}): Promise<WeddingMediaRecord> {
  const captionJson = serializeMusicSettingsPayload({
    enabled: params.currentConfig.enabled,
    volume: params.currentConfig.volume,
    loop: params.currentConfig.loop,
    trackName: null,
  });

  const saved = await saveSingleSlotRecord({
    matchTypes: ['music'],
    preferredId: params.existingRecord?.id,
    payload: {
      media_type: 'music',
      legacy_key: 'background_music',
      file_url: '',
      storage_path: null,
      title: null,
      caption: captionJson,
      display_order: 1,
      is_active: true,
    },
    errorFallback: 'Failed to revert to built-in wedding music.',
  });

  if (params.existingRecord) {
    await removeStorageObjectQuietly(
      params.existingRecord.storage_path,
      params.existingRecord.file_url
    );
  }

  await syncWeddingSettingsMusicUrl(null);
  return saved;
}
