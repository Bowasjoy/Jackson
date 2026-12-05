-- ============================================================================
-- Jackson & Ancy Wedding Invitation — Phase 2 Atomic SQL Migration
-- ============================================================================
-- Safe, non-destructive, idempotent migration for Supabase SQL Editor.
-- Preserves all existing Phase 1 tables, records, admin accounts,
-- RLS policies, triggers (`process_rsvp`), and functions
-- (`create_invitation`, `is_wedding_admin`, `process_rsvp`).
-- ============================================================================

BEGIN;

-- Ensure pgcrypto exists in `extensions` schema (matching Phase 1 `create_invitation`)
CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;

-- ----------------------------------------------------------------------------
-- 0. Preflight Schema, Trigger & Constraint Verification (Read-Only Checks)
-- ----------------------------------------------------------------------------
DO $$
DECLARE
  v_has_rsvp_unique boolean := false;
BEGIN
  IF to_regclass('public.invitations') IS NULL THEN
    RAISE EXCEPTION 'Required Phase 1 table public.invitations does not exist.';
  END IF;

  IF to_regclass('public.rsvp_responses') IS NULL THEN
    RAISE EXCEPTION 'Required Phase 1 table public.rsvp_responses does not exist.';
  END IF;

  IF to_regclass('public.rsvp_history') IS NULL THEN
    RAISE EXCEPTION 'Required Phase 1 table public.rsvp_history does not exist.';
  END IF;

  IF to_regclass('public.admin_users') IS NULL THEN
    RAISE EXCEPTION 'Required Phase 1 table public.admin_users does not exist.';
  END IF;

  IF to_regproc('public.is_wedding_admin()') IS NULL THEN
    RAISE EXCEPTION 'Required Phase 1 function public.is_wedding_admin() does not exist.';
  END IF;

  -- Confirm rsvp_responses has a UNIQUE or PRIMARY KEY index on (invitation_id)
  -- required for safe ON CONFLICT (invitation_id) upserts.
  SELECT EXISTS (
    SELECT 1
    FROM pg_index i
    JOIN pg_attribute a
      ON a.attrelid = i.indrelid
     AND a.attnum = ANY(i.indkey)
    WHERE i.indrelid = 'public.rsvp_responses'::regclass
      AND i.indisunique
      AND i.indnatts = 1
      AND a.attname = 'invitation_id'
  ) INTO v_has_rsvp_unique;

  IF NOT v_has_rsvp_unique THEN
    RAISE EXCEPTION 'Expected a UNIQUE or PRIMARY KEY constraint on public.rsvp_responses(invitation_id).';
  END IF;
END $$;

-- ----------------------------------------------------------------------------
-- 1. Internal Rate-Limiting Table for PIN Verification (RLS Locked Down)
--    Tracks failed attempts strictly for valid invitation IDs so random
--    nonexistent tokens cannot create unlimited rows.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.pin_verification_attempts (
  token_key text PRIMARY KEY,
  failed_attempts integer NOT NULL DEFAULT 0,
  first_attempt_at timestamptz NOT NULL DEFAULT now(),
  locked_until timestamptz,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.pin_verification_attempts ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.pin_verification_attempts FROM PUBLIC;
REVOKE ALL ON TABLE public.pin_verification_attempts FROM anon;
REVOKE ALL ON TABLE public.pin_verification_attempts FROM authenticated;

-- ----------------------------------------------------------------------------
-- 2. Short-Lived Guest Verification Sessions Table (RLS Locked Down)
--    Only SHA-256 hashes of session tokens are stored on the server.
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.guest_rsvp_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  invitation_id uuid NOT NULL REFERENCES public.invitations(id) ON DELETE CASCADE,
  session_hash text NOT NULL UNIQUE,
  expires_at timestamptz NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_guest_rsvp_sessions_invitation_id
  ON public.guest_rsvp_sessions(invitation_id);

CREATE INDEX IF NOT EXISTS idx_guest_rsvp_sessions_expires_at
  ON public.guest_rsvp_sessions(expires_at);

ALTER TABLE public.guest_rsvp_sessions ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.guest_rsvp_sessions FROM PUBLIC;
REVOKE ALL ON TABLE public.guest_rsvp_sessions FROM anon;
REVOKE ALL ON TABLE public.guest_rsvp_sessions FROM authenticated;

-- ----------------------------------------------------------------------------
-- 3. Verify Existing `process_rsvp` Trigger (Never Create Duplicate Triggers)
-- ----------------------------------------------------------------------------
DO $$
DECLARE
  v_has_process_rsvp_trigger boolean := false;
BEGIN
  -- Clean up any previously created phase2 helper triggers if present
  DROP TRIGGER IF EXISTS trg_phase2_log_rsvp_history ON public.rsvp_responses;
  DROP TRIGGER IF EXISTS trg_phase2_increment_rsvp_edit_count ON public.rsvp_responses;
  DROP FUNCTION IF EXISTS public.phase2_log_rsvp_history();
  DROP FUNCTION IF EXISTS public.phase2_increment_rsvp_edit_count();

  SELECT EXISTS (
    SELECT 1
    FROM pg_trigger t
    JOIN pg_proc p ON p.oid = t.tgfoid
    WHERE t.tgrelid = 'public.rsvp_responses'::regclass
      AND NOT t.tgisinternal
      AND p.proname = 'process_rsvp'
  ) INTO v_has_process_rsvp_trigger;

  IF NOT v_has_process_rsvp_trigger THEN
    IF to_regproc('public.process_rsvp()') IS NOT NULL THEN
      CREATE TRIGGER trg_process_rsvp
        BEFORE INSERT OR UPDATE ON public.rsvp_responses
        FOR EACH ROW
        EXECUTE FUNCTION public.process_rsvp();
    ELSE
      RAISE EXCEPTION 'Expected Phase 1 trigger function public.process_rsvp() was not found.';
    END IF;
  END IF;
END $$;

-- ----------------------------------------------------------------------------
-- 4. Internal Helper: Safe Wedding Context & Portrait Resolution
--    Explicitly converts `wedding_date` (date), `church_time` (time), and
--    `reception_time` (time) to text.
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.phase2_get_safe_wedding_context()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_groom_name text := NULL;
  v_bride_name text := NULL;
  v_wedding_date text := NULL;
  v_church_name text := NULL;
  v_church_time text := NULL;
  v_reception_venue text := NULL;
  v_reception_time text := NULL;
  v_couple_photo_url text := NULL;
  v_rsvp_deadline timestamptz := NULL;
  v_rsvp_enabled boolean := true;
  v_portrait_url text := NULL;
BEGIN
  IF to_regclass('public.wedding_settings') IS NOT NULL THEN
    SELECT
      ws.groom_name,
      ws.bride_name,
      ws.wedding_date::text,
      ws.church_name,
      CASE
        WHEN ws.church_time IS NOT NULL
          THEN to_char((DATE '2000-01-01' + ws.church_time), 'FMHH12:MI AM')::text
        ELSE NULL::text
      END,
      ws.reception_venue,
      CASE
        WHEN ws.reception_time IS NOT NULL
          THEN to_char((DATE '2000-01-01' + ws.reception_time), 'FMHH12:MI AM')::text
        ELSE NULL::text
      END,
      ws.couple_photo_url,
      ws.rsvp_deadline,
      ws.rsvp_enabled
    INTO
      v_groom_name,
      v_bride_name,
      v_wedding_date,
      v_church_name,
      v_church_time,
      v_reception_venue,
      v_reception_time,
      v_couple_photo_url,
      v_rsvp_deadline,
      v_rsvp_enabled
    FROM public.wedding_settings AS ws
    ORDER BY ws.updated_at DESC NULLS LAST
    LIMIT 1;
  END IF;

  v_portrait_url := NULLIF(trim(COALESCE(v_couple_photo_url, '')), '');

  IF v_portrait_url IS NULL AND to_regclass('public.wedding_media') IS NOT NULL THEN
    SELECT NULLIF(trim(wm.file_url), '')
    INTO v_portrait_url
    FROM public.wedding_media AS wm
    WHERE wm.is_active = true
      AND lower(wm.media_type) IN ('couple_portrait', 'portrait', 'ticket_portrait', 'couple')
    ORDER BY wm.display_order ASC NULLS LAST, wm.created_at DESC
    LIMIT 1;
  END IF;

  RETURN jsonb_build_object(
    'groom_name', COALESCE(NULLIF(trim(v_groom_name), ''), 'Jackson'),
    'bride_name', COALESCE(NULLIF(trim(v_bride_name), ''), 'Ancy'),
    'wedding_date', v_wedding_date,
    'church_name', COALESCE(NULLIF(trim(v_church_name), ''), 'St. Sebastian Church, Gothuruth'),
    'church_time', COALESCE(NULLIF(trim(v_church_time), ''), '3:00 PM'),
    'reception_venue', COALESCE(NULLIF(trim(v_reception_venue), ''), 'Azhikode Beach, Kerala'),
    'reception_time', COALESCE(NULLIF(trim(v_reception_time), ''), '5:00 PM onwards'),
    'couple_photo_url', v_portrait_url,
    'rsvp_deadline', v_rsvp_deadline,
    'rsvp_enabled', COALESCE(v_rsvp_enabled, true)
  );
END;
$$;

REVOKE ALL ON FUNCTION public.phase2_get_safe_wedding_context() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.phase2_get_safe_wedding_context() FROM anon;
REVOKE ALL ON FUNCTION public.phase2_get_safe_wedding_context() FROM authenticated;

-- ----------------------------------------------------------------------------
-- 5. RPC 1: Public Invitation Summary (Token-Scoped, Pre-PIN Safe Greeting)
--    Never exposes pin_hash, WhatsApp numbers, notes, or private RSVP details.
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_public_invitation_summary(p_token text)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_token text := trim(COALESCE(p_token, ''));
  v_inv_id uuid;
  v_inv_guest_name text;
  v_inv_guest_side text;
  v_inv_max_guests integer;
  v_inv_is_active boolean;
  v_ctx jsonb;
  v_rsvp_enabled boolean;
  v_rsvp_deadline timestamptz;
  v_is_closed boolean := false;
  v_has_rsvp boolean := false;
BEGIN
  v_ctx := public.phase2_get_safe_wedding_context();
  v_rsvp_enabled := COALESCE((v_ctx->>'rsvp_enabled')::boolean, true);
  v_rsvp_deadline := NULLIF(v_ctx->>'rsvp_deadline', '')::timestamptz;
  v_is_closed := (NOT v_rsvp_enabled) OR (v_rsvp_deadline IS NOT NULL AND now() > v_rsvp_deadline);

  IF v_token = '' THEN
    RETURN jsonb_build_object(
      'status', 'not_found',
      'rsvp_closed', v_is_closed,
      'wedding', v_ctx
    );
  END IF;

  SELECT inv.id, inv.guest_name, inv.guest_side, inv.max_guests, inv.is_active
  INTO v_inv_id, v_inv_guest_name, v_inv_guest_side, v_inv_max_guests, v_inv_is_active
  FROM public.invitations AS inv
  WHERE inv.invitation_token = v_token
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'status', 'not_found',
      'rsvp_closed', v_is_closed,
      'wedding', v_ctx
    );
  END IF;

  IF NOT COALESCE(v_inv_is_active, false) THEN
    RETURN jsonb_build_object(
      'status', 'disabled',
      'rsvp_closed', v_is_closed,
      'wedding', v_ctx
    );
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM public.rsvp_responses AS r WHERE r.invitation_id = v_inv_id
  ) INTO v_has_rsvp;

  IF v_is_closed AND NOT v_has_rsvp THEN
    RETURN jsonb_build_object(
      'status', 'expired',
      'guest_name', v_inv_guest_name,
      'max_guests', v_inv_max_guests,
      'has_rsvp', false,
      'rsvp_closed', true,
      'wedding', v_ctx
    );
  END IF;

  RETURN jsonb_build_object(
    'status', 'ok',
    'guest_name', v_inv_guest_name,
    'guest_side', v_inv_guest_side,
    'max_guests', v_inv_max_guests,
    'is_active', true,
    'has_rsvp', v_has_rsvp,
    'rsvp_closed', v_is_closed,
    'wedding', v_ctx
  );
END;
$$;

REVOKE ALL ON FUNCTION public.get_public_invitation_summary(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_invitation_summary(text) TO anon, authenticated;

-- ----------------------------------------------------------------------------
-- 6. RPC 2: Verify 6-Digit Guest PIN + Concurrency-Safe Rate Limiting
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.verify_guest_pin(
  p_token text,
  p_pin text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_token text := trim(COALESCE(p_token, ''));
  v_pin text := trim(COALESCE(p_pin, ''));
  v_max_attempts constant integer := 5;
  v_window constant interval := interval '15 minutes';
  v_inv_id uuid;
  v_inv_guest_name text;
  v_inv_guest_side text;
  v_inv_max_guests integer;
  v_inv_pin_hash text;
  v_inv_is_active boolean;
  v_attempt_key text;
  v_locked_until timestamptz;
  v_new_attempts integer;
  v_new_locked_until timestamptz;
  v_retry_seconds integer;
  v_pin_ok boolean := false;
  v_raw_session text;
  v_session_hash text;
  v_ctx jsonb;
  v_rsvp_enabled boolean;
  v_rsvp_deadline timestamptz;
  v_is_closed boolean := false;
  v_has_rsvp boolean := false;
  v_rsvp public.rsvp_responses%ROWTYPE;
BEGIN
  IF v_token = '' THEN
    RETURN jsonb_build_object(
      'ok', false,
      'error_code', 'not_found',
      'message', 'Invitation link is missing or invalid.'
    );
  END IF;

  IF v_pin !~ '^\d{6}$' THEN
    RETURN jsonb_build_object(
      'ok', false,
      'error_code', 'invalid_format',
      'message', 'Please enter your 6-digit numeric PIN.'
    );
  END IF;

  -- Look up real invitation first so nonexistent tokens never populate rate-limit rows
  SELECT inv.id, inv.guest_name, inv.guest_side, inv.max_guests, inv.pin_hash, inv.is_active
  INTO
    v_inv_id,
    v_inv_guest_name,
    v_inv_guest_side,
    v_inv_max_guests,
    v_inv_pin_hash,
    v_inv_is_active
  FROM public.invitations AS inv
  WHERE inv.invitation_token = v_token
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'ok', false,
      'error_code', 'not_found',
      'message', 'We could not find an invitation matching this link.'
    );
  END IF;

  IF NOT COALESCE(v_inv_is_active, false) THEN
    RETURN jsonb_build_object(
      'ok', false,
      'error_code', 'disabled',
      'message', 'This invitation has been deactivated. Please contact the wedding hosts.'
    );
  END IF;

  -- Serialize concurrent PIN attempts for this specific invitation within the transaction
  v_attempt_key := v_inv_id::text;
  PERFORM pg_advisory_xact_lock(
    hashtext('pin_attempt_hi:' || v_attempt_key),
    hashtext('pin_attempt_lo:' || v_attempt_key)
  );

  SELECT pva.locked_until
  INTO v_locked_until
  FROM public.pin_verification_attempts AS pva
  WHERE pva.token_key = v_attempt_key
  FOR UPDATE;

  IF FOUND AND v_locked_until IS NOT NULL AND v_locked_until > now() THEN
    v_retry_seconds := GREATEST(1, CEIL(EXTRACT(EPOCH FROM (v_locked_until - now())))::integer);
    RETURN jsonb_build_object(
      'ok', false,
      'error_code', 'rate_limited',
      'retry_after_seconds', v_retry_seconds,
      'remaining_attempts', 0,
      'message', 'Too many incorrect PIN attempts. Please wait before trying again.'
    );
  END IF;

  -- Compare entered 6-digit PIN against bcrypt hash via extensions.crypt
  v_pin_ok := (
    v_inv_pin_hash IS NOT NULL
    AND extensions.crypt(v_pin, v_inv_pin_hash) = v_inv_pin_hash
  );

  IF NOT v_pin_ok THEN
    -- Atomic upsert ensures parallel retries never overwrite or reset failed_attempts to 1
    INSERT INTO public.pin_verification_attempts AS pva (
      token_key,
      failed_attempts,
      first_attempt_at,
      locked_until,
      updated_at
    )
    VALUES (
      v_attempt_key,
      1,
      now(),
      NULL,
      now()
    )
    ON CONFLICT (token_key) DO UPDATE SET
      failed_attempts = CASE
        WHEN pva.first_attempt_at < now() - v_window
          OR (pva.locked_until IS NOT NULL AND pva.locked_until <= now())
          THEN 1
        ELSE pva.failed_attempts + 1
      END,
      first_attempt_at = CASE
        WHEN pva.first_attempt_at < now() - v_window
          OR (pva.locked_until IS NOT NULL AND pva.locked_until <= now())
          THEN now()
        ELSE pva.first_attempt_at
      END,
      locked_until = CASE
        WHEN (
          CASE
            WHEN pva.first_attempt_at < now() - v_window
              OR (pva.locked_until IS NOT NULL AND pva.locked_until <= now())
              THEN 1
            ELSE pva.failed_attempts + 1
          END
        ) >= v_max_attempts THEN now() + v_window
        ELSE NULL
      END,
      updated_at = now()
    RETURNING failed_attempts, locked_until
    INTO v_new_attempts, v_new_locked_until;

    IF v_new_locked_until IS NOT NULL THEN
      v_retry_seconds := GREATEST(1, CEIL(EXTRACT(EPOCH FROM (v_new_locked_until - now())))::integer);
      RETURN jsonb_build_object(
        'ok', false,
        'error_code', 'rate_limited',
        'retry_after_seconds', v_retry_seconds,
        'remaining_attempts', 0,
        'message', 'Too many incorrect PIN attempts. For your privacy, PIN verification is temporarily paused.'
      );
    END IF;

    RETURN jsonb_build_object(
      'ok', false,
      'error_code', 'invalid_pin',
      'remaining_attempts', GREATEST(0, v_max_attempts - v_new_attempts),
      'message', format(
        'Incorrect PIN. %s attempt(s) remaining before a temporary pause.',
        GREATEST(0, v_max_attempts - v_new_attempts)
      )
    );
  END IF;

  -- Verification succeeded: reset failure counter, purge expired sessions, issue SHA-256 hashed session
  DELETE FROM public.pin_verification_attempts WHERE token_key = v_attempt_key;
  DELETE FROM public.guest_rsvp_sessions WHERE expires_at < now();

  v_raw_session := encode(extensions.gen_random_bytes(32), 'hex');
  v_session_hash := encode(extensions.digest(v_raw_session, 'sha256'), 'hex');

  INSERT INTO public.guest_rsvp_sessions (invitation_id, session_hash, expires_at)
  VALUES (v_inv_id, v_session_hash, now() + interval '2 hours');

  v_ctx := public.phase2_get_safe_wedding_context();
  v_rsvp_enabled := COALESCE((v_ctx->>'rsvp_enabled')::boolean, true);
  v_rsvp_deadline := NULLIF(v_ctx->>'rsvp_deadline', '')::timestamptz;
  v_is_closed := (NOT v_rsvp_enabled) OR (v_rsvp_deadline IS NOT NULL AND now() > v_rsvp_deadline);

  SELECT *
  INTO v_rsvp
  FROM public.rsvp_responses AS r
  WHERE r.invitation_id = v_inv_id
  LIMIT 1;

  v_has_rsvp := FOUND;

  RETURN jsonb_build_object(
    'ok', true,
    'session_token', v_raw_session,
    'rsvp_closed', v_is_closed,
    'invitation', jsonb_build_object(
      'guest_name', v_inv_guest_name,
      'guest_side', v_inv_guest_side,
      'max_guests', v_inv_max_guests,
      'is_active', v_inv_is_active
    ),
    'rsvp', CASE
      WHEN NOT v_has_rsvp THEN NULL
      ELSE jsonb_build_object(
        'invitation_id', v_rsvp.invitation_id,
        'attendance', v_rsvp.attendance,
        'church_adults', v_rsvp.church_adults,
        'church_children', v_rsvp.church_children,
        'church_babies', v_rsvp.church_babies,
        'reception_adults', v_rsvp.reception_adults,
        'reception_children', v_rsvp.reception_children,
        'reception_babies', v_rsvp.reception_babies,
        'edit_count', v_rsvp.edit_count,
        'submitted_at', v_rsvp.submitted_at,
        'updated_at', v_rsvp.updated_at
      )
    END,
    'wedding', v_ctx
  );
END;
$$;

REVOKE ALL ON FUNCTION public.verify_guest_pin(text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.verify_guest_pin(text, text) TO anon, authenticated;

-- ----------------------------------------------------------------------------
-- 7. RPC 3: Submit or Update Guest RSVP (Requires Valid Session & Active Invite)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.submit_guest_rsvp(
  p_token text,
  p_session_token text,
  p_attendance text,
  p_church_adults integer,
  p_church_children integer,
  p_church_babies integer,
  p_reception_adults integer,
  p_reception_children integer,
  p_reception_babies integer
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_token text := trim(COALESCE(p_token, ''));
  v_session text := trim(COALESCE(p_session_token, ''));
  v_session_hash text;
  v_inv_id uuid;
  v_inv_max_guests integer;
  v_inv_is_active boolean;
  v_session_id uuid;
  v_ctx jsonb;
  v_rsvp_enabled boolean;
  v_rsvp_deadline timestamptz;
  v_attendance_norm text := lower(trim(COALESCE(p_attendance, '')));
  v_attendance_db text;
  v_uses_title_case boolean := false;
  v_c_adults integer := COALESCE(p_church_adults, 0);
  v_c_children integer := COALESCE(p_church_children, 0);
  v_c_babies integer := COALESCE(p_church_babies, 0);
  v_r_adults integer := COALESCE(p_reception_adults, 0);
  v_r_children integer := COALESCE(p_reception_children, 0);
  v_r_babies integer := COALESCE(p_reception_babies, 0);
  v_church_total integer;
  v_reception_total integer;
  v_saved public.rsvp_responses%ROWTYPE;
BEGIN
  IF v_token = '' OR v_session = '' THEN
    RETURN jsonb_build_object(
      'ok', false,
      'error_code', 'session_expired',
      'message', 'Your verification session has expired. Please re-enter your 6-digit PIN.'
    );
  END IF;

  SELECT inv.id, inv.max_guests, inv.is_active
  INTO v_inv_id, v_inv_max_guests, v_inv_is_active
  FROM public.invitations AS inv
  WHERE inv.invitation_token = v_token
  LIMIT 1;

  IF NOT FOUND OR NOT COALESCE(v_inv_is_active, false) THEN
    RETURN jsonb_build_object(
      'ok', false,
      'error_code', 'disabled',
      'message', 'This invitation is no longer active.'
    );
  END IF;

  v_session_hash := encode(extensions.digest(v_session, 'sha256'), 'hex');

  SELECT s.id
  INTO v_session_id
  FROM public.guest_rsvp_sessions AS s
  WHERE s.session_hash = v_session_hash
    AND s.invitation_id = v_inv_id
    AND s.expires_at > now()
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'ok', false,
      'error_code', 'session_expired',
      'message', 'Your verification session has expired. Please re-enter your 6-digit PIN.'
    );
  END IF;

  -- Extend active session window on submission/edit activity
  UPDATE public.guest_rsvp_sessions
  SET expires_at = GREATEST(expires_at, now() + interval '2 hours')
  WHERE id = v_session_id;

  v_ctx := public.phase2_get_safe_wedding_context();
  v_rsvp_enabled := COALESCE((v_ctx->>'rsvp_enabled')::boolean, true);
  v_rsvp_deadline := NULLIF(v_ctx->>'rsvp_deadline', '')::timestamptz;

  IF (NOT v_rsvp_enabled) OR (v_rsvp_deadline IS NOT NULL AND now() > v_rsvp_deadline) THEN
    RETURN jsonb_build_object(
      'ok', false,
      'error_code', 'rsvp_closed',
      'message', 'Online RSVP submissions are closed.'
    );
  END IF;

  IF v_attendance_norm NOT IN ('accepted', 'declined') THEN
    RETURN jsonb_build_object(
      'ok', false,
      'error_code', 'validation_error',
      'message', 'Please choose whether you are accepting or declining the invitation.'
    );
  END IF;

  IF v_attendance_norm = 'declined' THEN
    v_c_adults := 0;
    v_c_children := 0;
    v_c_babies := 0;
    v_r_adults := 0;
    v_r_children := 0;
    v_r_babies := 0;
  ELSE
    IF v_c_adults < 0 OR v_c_children < 0 OR v_c_babies < 0
       OR v_r_adults < 0 OR v_r_children < 0 OR v_r_babies < 0 THEN
      RETURN jsonb_build_object(
        'ok', false,
        'error_code', 'validation_error',
        'message', 'Guest counts cannot be negative.'
      );
    END IF;

    v_church_total := v_c_adults + v_c_children + v_c_babies;
    v_reception_total := v_r_adults + v_r_children + v_r_babies;

    IF v_church_total + v_reception_total < 1 THEN
      RETURN jsonb_build_object(
        'ok', false,
        'error_code', 'validation_error',
        'message', 'Please enter at least 1 guest attending the Church Ceremony or Reception.'
      );
    END IF;

    IF v_church_total > v_inv_max_guests THEN
      RETURN jsonb_build_object(
        'ok', false,
        'error_code', 'validation_error',
        'message', format(
          'Church Ceremony attendance (%s) exceeds your maximum invited count (%s).',
          v_church_total,
          v_inv_max_guests
        )
      );
    END IF;

    IF v_reception_total > v_inv_max_guests THEN
      RETURN jsonb_build_object(
        'ok', false,
        'error_code', 'validation_error',
        'message', format(
          'Reception attendance (%s) exceeds your maximum invited count (%s).',
          v_reception_total,
          v_inv_max_guests
        )
      );
    END IF;
  END IF;

  -- Detect existing CHECK constraint casing on rsvp_responses.attendance
  SELECT EXISTS (
    SELECT 1
    FROM pg_constraint c
    WHERE c.conrelid = 'public.rsvp_responses'::regclass
      AND c.contype = 'c'
      AND pg_get_constraintdef(c.oid) LIKE '%Accepted%'
      AND pg_get_constraintdef(c.oid) NOT LIKE '%accepted%'
  ) INTO v_uses_title_case;

  v_attendance_db := CASE
    WHEN v_uses_title_case THEN
      CASE WHEN v_attendance_norm = 'accepted' THEN 'Accepted' ELSE 'Declined' END
    ELSE v_attendance_norm
  END;

  BEGIN
    INSERT INTO public.rsvp_responses (
      invitation_id,
      attendance,
      church_adults,
      church_children,
      church_babies,
      reception_adults,
      reception_children,
      reception_babies
    )
    VALUES (
      v_inv_id,
      v_attendance_db,
      v_c_adults,
      v_c_children,
      v_c_babies,
      v_r_adults,
      v_r_children,
      v_r_babies
    )
    ON CONFLICT (invitation_id) DO UPDATE SET
      attendance = EXCLUDED.attendance,
      church_adults = EXCLUDED.church_adults,
      church_children = EXCLUDED.church_children,
      church_babies = EXCLUDED.church_babies,
      reception_adults = EXCLUDED.reception_adults,
      reception_children = EXCLUDED.reception_children,
      reception_babies = EXCLUDED.reception_babies
    RETURNING *
    INTO v_saved;
  EXCEPTION
    WHEN check_violation THEN
      v_attendance_db := CASE
        WHEN v_attendance_db = lower(v_attendance_db) THEN initcap(v_attendance_db)
        ELSE lower(v_attendance_db)
      END;

      INSERT INTO public.rsvp_responses (
        invitation_id,
        attendance,
        church_adults,
        church_children,
        church_babies,
        reception_adults,
        reception_children,
        reception_babies
      )
      VALUES (
        v_inv_id,
        v_attendance_db,
        v_c_adults,
        v_c_children,
        v_c_babies,
        v_r_adults,
        v_r_children,
        v_r_babies
      )
      ON CONFLICT (invitation_id) DO UPDATE SET
        attendance = EXCLUDED.attendance,
        church_adults = EXCLUDED.church_adults,
        church_children = EXCLUDED.church_children,
        church_babies = EXCLUDED.church_babies,
        reception_adults = EXCLUDED.reception_adults,
        reception_children = EXCLUDED.reception_children,
        reception_babies = EXCLUDED.reception_babies
      RETURNING *
      INTO v_saved;
  END;

  RETURN jsonb_build_object(
    'ok', true,
    'rsvp', jsonb_build_object(
      'invitation_id', v_saved.invitation_id,
      'attendance', v_saved.attendance,
      'church_adults', v_saved.church_adults,
      'church_children', v_saved.church_children,
      'church_babies', v_saved.church_babies,
      'reception_adults', v_saved.reception_adults,
      'reception_children', v_saved.reception_children,
      'reception_babies', v_saved.reception_babies,
      'edit_count', v_saved.edit_count,
      'submitted_at', v_saved.submitted_at,
      'updated_at', v_saved.updated_at
    )
  );
END;
$$;

REVOKE ALL ON FUNCTION public.submit_guest_rsvp(text, text, text, integer, integer, integer, integer, integer, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.submit_guest_rsvp(text, text, text, integer, integer, integer, integer, integer, integer) TO anon, authenticated;

-- ----------------------------------------------------------------------------
-- 8. RPC 4: Admin Invitation Preview (Authenticated Admins Only, Read-Only)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_admin_invitation_preview(p_token text)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_token text := trim(COALESCE(p_token, ''));
  v_inv_id uuid;
  v_inv_guest_name text;
  v_inv_guest_side text;
  v_inv_max_guests integer;
  v_inv_is_active boolean;
  v_inv_is_sent boolean;
  v_has_rsvp boolean := false;
  v_rsvp public.rsvp_responses%ROWTYPE;
  v_ctx jsonb;
  v_rsvp_enabled boolean;
  v_rsvp_deadline timestamptz;
  v_is_closed boolean := false;
BEGIN
  IF NOT public.is_wedding_admin() THEN
    RAISE EXCEPTION 'Unauthorised: wedding administrator access required.';
  END IF;

  v_ctx := public.phase2_get_safe_wedding_context();
  v_rsvp_enabled := COALESCE((v_ctx->>'rsvp_enabled')::boolean, true);
  v_rsvp_deadline := NULLIF(v_ctx->>'rsvp_deadline', '')::timestamptz;
  v_is_closed := (NOT v_rsvp_enabled) OR (v_rsvp_deadline IS NOT NULL AND now() > v_rsvp_deadline);

  IF v_token = '' THEN
    RETURN jsonb_build_object(
      'status', 'not_found',
      'rsvp_closed', v_is_closed,
      'wedding', v_ctx
    );
  END IF;

  SELECT inv.id, inv.guest_name, inv.guest_side, inv.max_guests, inv.is_active, inv.is_sent
  INTO
    v_inv_id,
    v_inv_guest_name,
    v_inv_guest_side,
    v_inv_max_guests,
    v_inv_is_active,
    v_inv_is_sent
  FROM public.invitations AS inv
  WHERE inv.invitation_token = v_token
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'status', 'not_found',
      'rsvp_closed', v_is_closed,
      'wedding', v_ctx
    );
  END IF;

  SELECT *
  INTO v_rsvp
  FROM public.rsvp_responses AS r
  WHERE r.invitation_id = v_inv_id
  LIMIT 1;

  v_has_rsvp := FOUND;

  RETURN jsonb_build_object(
    'status', CASE WHEN COALESCE(v_inv_is_active, false) THEN 'ok' ELSE 'disabled' END,
    'guest_name', v_inv_guest_name,
    'guest_side', v_inv_guest_side,
    'max_guests', v_inv_max_guests,
    'is_active', v_inv_is_active,
    'is_sent', v_inv_is_sent,
    'rsvp_closed', v_is_closed,
    'rsvp', CASE
      WHEN NOT v_has_rsvp THEN NULL
      ELSE jsonb_build_object(
        'invitation_id', v_rsvp.invitation_id,
        'attendance', v_rsvp.attendance,
        'church_adults', v_rsvp.church_adults,
        'church_children', v_rsvp.church_children,
        'church_babies', v_rsvp.church_babies,
        'reception_adults', v_rsvp.reception_adults,
        'reception_children', v_rsvp.reception_children,
        'reception_babies', v_rsvp.reception_babies,
        'edit_count', v_rsvp.edit_count,
        'submitted_at', v_rsvp.submitted_at,
        'updated_at', v_rsvp.updated_at
      )
    END,
    'wedding', v_ctx
  );
END;
$$;

REVOKE ALL ON FUNCTION public.get_admin_invitation_preview(text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_admin_invitation_preview(text) FROM anon;
GRANT EXECUTE ON FUNCTION public.get_admin_invitation_preview(text) TO authenticated;

-- ----------------------------------------------------------------------------
-- 9. Optional Realtime Publication Enablement (Safe & Idempotent)
-- ----------------------------------------------------------------------------
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    IF NOT EXISTS (
      SELECT 1 FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'invitations'
    ) THEN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.invitations;
    END IF;

    IF NOT EXISTS (
      SELECT 1 FROM pg_publication_tables
      WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'rsvp_responses'
    ) THEN
      ALTER PUBLICATION supabase_realtime ADD TABLE public.rsvp_responses;
    END IF;
  END IF;
EXCEPTION
  WHEN insufficient_privilege OR duplicate_object THEN
    NULL;
END $$;

-- ----------------------------------------------------------------------------
-- 10. Reload PostgREST Schema Cache on Commit
-- ----------------------------------------------------------------------------
NOTIFY pgrst, 'reload schema';

COMMIT;
