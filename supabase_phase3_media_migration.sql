-- ============================================================================
-- Jackson & Ancy Wedding Management System — Phase 3 Photo & Media Migration
-- Safe, non-destructive, idempotent SQL migration for Supabase SQL Editor.
-- Preserves all existing Phase 1 & Phase 2 tables, data, RPCs, and RLS policies.
-- ============================================================================

BEGIN;

-- ----------------------------------------------------------------------------
-- 1. Safely extend public.wedding_media with optional Phase 3 columns
--    Existing columns: id, media_type, file_url, caption, display_order,
--    is_active, created_at
-- ----------------------------------------------------------------------------
ALTER TABLE public.wedding_media
  ADD COLUMN IF NOT EXISTS title text,
  ADD COLUMN IF NOT EXISTS storage_path text,
  ADD COLUMN IF NOT EXISTS legacy_key text;

-- ----------------------------------------------------------------------------
-- 2. Expand any legacy CHECK constraint on public.wedding_media.media_type
--    so all Phase 1/2/3 media types work cleanly without rejecting existing rows.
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

-- ----------------------------------------------------------------------------
-- 3. Helpful index for public media lookups & admin sorting
-- ----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_wedding_media_type_active_order
  ON public.wedding_media (media_type, is_active, display_order, created_at);

CREATE UNIQUE INDEX IF NOT EXISTS idx_wedding_media_memory_legacy_key
  ON public.wedding_media (media_type, legacy_key)
  WHERE legacy_key IS NOT NULL;

-- ----------------------------------------------------------------------------
-- 4. Table Grants & Row-Level Security for public.wedding_media
--    - Public visitors can ONLY read active media records (no guest PII).
--    - Authenticated wedding admins (public.is_wedding_admin()) have full CRUD.
-- ----------------------------------------------------------------------------
ALTER TABLE public.wedding_media ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.wedding_media FROM PUBLIC;
REVOKE ALL ON public.wedding_media FROM anon;
REVOKE ALL ON public.wedding_media FROM authenticated;

GRANT SELECT ON public.wedding_media TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.wedding_media TO authenticated;

DROP POLICY IF EXISTS "Public read active wedding media" ON public.wedding_media;
DROP POLICY IF EXISTS "Wedding admins read all wedding media" ON public.wedding_media;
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
-- 5. Admin-scoped permissions on public.wedding_settings (couple_photo_url sync)
--    Keeps anonymous direct table access locked down while letting verified
--    wedding admins synchronize the Confirmation Pass portrait URL.
-- ----------------------------------------------------------------------------
DO $$
BEGIN
  IF to_regclass('public.wedding_settings') IS NOT NULL THEN
    ALTER TABLE public.wedding_settings ENABLE ROW LEVEL SECURITY;

    GRANT SELECT, INSERT, UPDATE ON public.wedding_settings TO authenticated;

    DROP POLICY IF EXISTS "Wedding admins read wedding settings" ON public.wedding_settings;
    DROP POLICY IF EXISTS "Wedding admins insert wedding settings" ON public.wedding_settings;
    DROP POLICY IF EXISTS "Wedding admins update wedding settings" ON public.wedding_settings;

    CREATE POLICY "Wedding admins read wedding settings"
      ON public.wedding_settings
      FOR SELECT
      TO authenticated
      USING (public.is_wedding_admin());

    CREATE POLICY "Wedding admins insert wedding settings"
      ON public.wedding_settings
      FOR INSERT
      TO authenticated
      WITH CHECK (public.is_wedding_admin());

    CREATE POLICY "Wedding admins update wedding settings"
      ON public.wedding_settings
      FOR UPDATE
      TO authenticated
      USING (public.is_wedding_admin())
      WITH CHECK (public.is_wedding_admin());
  END IF;
END;
$$;

-- ----------------------------------------------------------------------------
-- 6. Supabase Storage Bucket ('wedding-media') & Storage Object RLS Policies
--    - Bucket is public-read for approved JPG, PNG, WebP images & MP4 videos.
--    - Uploads, updates, and deletions are strictly restricted to verified
--      wedding administrators via public.is_wedding_admin().
-- ----------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'wedding-media',
  'wedding-media',
  true,
  52428800,
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'video/mp4']
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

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

CREATE OR REPLACE FUNCTION public.get_hidden_memory_keys()
RETURNS text[]
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT COALESCE(array_agg(wm.legacy_key), ARRAY[]::text[])
  FROM public.wedding_media AS wm
  WHERE lower(wm.media_type) = 'memory_card'
    AND wm.is_active = false
    AND wm.legacy_key IS NOT NULL;
$$;

REVOKE ALL ON FUNCTION public.get_hidden_memory_keys() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_hidden_memory_keys() TO anon, authenticated;

NOTIFY pgrst, 'reload schema';

COMMIT;
