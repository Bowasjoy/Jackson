-- ============================================================================
-- Jackson & Ancy Wedding Management System — Phase 4 Background Music Migration
-- Safe, non-destructive, idempotent SQL migration for Supabase SQL Editor.
-- Preserves all Phase 1, Phase 2, and Phase 3 tables, data, RPCs, and RLS.
-- ============================================================================

BEGIN;

-- ----------------------------------------------------------------------------
-- 1. Extend existing 'wedding-media' Supabase Storage bucket MIME allow-list
--    to accept admin-uploaded background music (MP3, M4A, WAV) alongside
--    existing JPG, PNG, WebP images and MP4 videos within the 50 MB bucket cap.
--    (App-side validation also enforces a 15 MB limit for audio uploads.)
-- ----------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'wedding-media',
  'wedding-media',
  true,
  52428800,
  ARRAY[
    'image/jpeg',
    'image/png',
    'image/webp',
    'video/mp4',
    'audio/mpeg',
    'audio/mp3',
    'audio/mp4',
    'audio/x-m4a',
    'audio/m4a',
    'audio/aac',
    'audio/wav',
    'audio/x-wav',
    'audio/wave',
    'audio/vnd.wave'
  ]
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = GREATEST(COALESCE(storage.buckets.file_size_limit, 0), EXCLUDED.file_size_limit),
  allowed_mime_types = (
    SELECT ARRAY(
      SELECT DISTINCT mime_type
      FROM unnest(
        COALESCE(storage.buckets.allowed_mime_types, ARRAY[]::text[]) ||
        ARRAY[
          'image/jpeg',
          'image/png',
          'image/webp',
          'video/mp4',
          'audio/mpeg',
          'audio/mp3',
          'audio/mp4',
          'audio/x-m4a',
          'audio/m4a',
          'audio/aac',
          'audio/wav',
          'audio/x-wav',
          'audio/wave',
          'audio/vnd.wave'
        ]
      ) AS mime_type
      ORDER BY mime_type
    )
  );

-- ----------------------------------------------------------------------------
-- 2. Re-verify public.wedding_media supports media_type = 'music' cleanly
--    and preserves strict admin-only write RLS with active-only public read.
-- ----------------------------------------------------------------------------
DO $$
DECLARE
  v_constraint record;
BEGIN
  FOR v_constraint IN
    SELECT c.conname
    FROM pg_constraint AS c
    JOIN pg_class AS t ON t.oid = c.conrelid
    JOIN pg_namespace AS n ON n.oid = t.relnamespace
    WHERE n.nspname = 'public'
      AND t.relname = 'wedding_media'
      AND c.contype = 'c'
      AND pg_get_constraintdef(c.oid) ILIKE '%media_type%'
  LOOP
    EXECUTE format(
      'ALTER TABLE public.wedding_media DROP CONSTRAINT IF EXISTS %I',
      v_constraint.conname
    );
  END LOOP;
END;
$$;

ALTER TABLE public.wedding_media
  ADD CONSTRAINT wedding_media_media_type_check
  CHECK (
    lower(media_type) IN (
      'cover_photo',
      'album_photo',
      'memory_card',
      'pass_photo',
      'couple_portrait',
      'portrait',
      'ticket_portrait',
      'couple',
      'wedding_video',
      'music'
    )
  );

-- Ensure Phase 3 optional metadata columns exist in case Phase 4 runs standalone
ALTER TABLE public.wedding_media
  ADD COLUMN IF NOT EXISTS title text,
  ADD COLUMN IF NOT EXISTS storage_path text,
  ADD COLUMN IF NOT EXISTS legacy_key text;

CREATE UNIQUE INDEX IF NOT EXISTS idx_wedding_media_memory_legacy_key
  ON public.wedding_media (media_type, legacy_key)
  WHERE legacy_key IS NOT NULL;

ALTER TABLE public.wedding_media ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read active wedding media" ON public.wedding_media;
DROP POLICY IF EXISTS "Wedding admins insert wedding media" ON public.wedding_media;
DROP POLICY IF EXISTS "Wedding admins update wedding media" ON public.wedding_media;
DROP POLICY IF EXISTS "Wedding admins delete wedding media" ON public.wedding_media;

CREATE POLICY "Public read active wedding media"
  ON public.wedding_media
  FOR SELECT
  TO anon, authenticated
  USING (is_active = true OR public.is_wedding_admin());

CREATE POLICY "Wedding admins insert wedding media"
  ON public.wedding_media
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_wedding_admin());

CREATE POLICY "Wedding admins update wedding media"
  ON public.wedding_media
  FOR UPDATE
  TO authenticated
  USING (public.is_wedding_admin())
  WITH CHECK (public.is_wedding_admin());

CREATE POLICY "Wedding admins delete wedding media"
  ON public.wedding_media
  FOR DELETE
  TO authenticated
  USING (public.is_wedding_admin());

-- ----------------------------------------------------------------------------
-- 3. Re-verify strict admin-only upload/update/delete policies on storage.objects
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "Public read wedding media storage" ON storage.objects;
DROP POLICY IF EXISTS "Wedding admins upload wedding media storage" ON storage.objects;
DROP POLICY IF EXISTS "Wedding admins update wedding media storage" ON storage.objects;
DROP POLICY IF EXISTS "Wedding admins delete wedding media storage" ON storage.objects;

CREATE POLICY "Public read wedding media storage"
  ON storage.objects
  FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'wedding-media');

CREATE POLICY "Wedding admins upload wedding media storage"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'wedding-media'
    AND public.is_wedding_admin()
  );

CREATE POLICY "Wedding admins update wedding media storage"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'wedding-media'
    AND public.is_wedding_admin()
  )
  WITH CHECK (
    bucket_id = 'wedding-media'
    AND public.is_wedding_admin()
  );

CREATE POLICY "Wedding admins delete wedding media storage"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'wedding-media'
    AND public.is_wedding_admin()
  );

NOTIFY pgrst, 'reload schema';

COMMIT;
