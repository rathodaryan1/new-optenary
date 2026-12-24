-- ==============================================================================
-- OPTENARY ROLE & CLIENT CREDENTIAL AUTHENTICATION MIGRATION (002)
-- Bcrypt-hashed email + password login for Founder (Admin), Staff, and Clients.
-- Plaintext passwords are NEVER stored or returned to frontend clients.
-- ==============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Clean up old first-run bootstrap functions if previously installed
DROP FUNCTION IF EXISTS public.has_any_admin_account();
DROP FUNCTION IF EXISTS public.bootstrap_founder_account(TEXT, TEXT, TEXT);

CREATE TABLE IF NOT EXISTS public.account_credentials (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin', 'team', 'client')),
  client_id TEXT,
  team_member_id TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  last_login_at TIMESTAMPTZ,
  created_by TEXT DEFAULT 'Admin',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

DO $$
BEGIN
  IF to_regclass('public.clients') IS NOT NULL
     AND NOT EXISTS (
       SELECT 1 FROM pg_constraint WHERE conname = 'account_credentials_client_id_fkey'
     ) THEN
    ALTER TABLE public.account_credentials
      ADD CONSTRAINT account_credentials_client_id_fkey
      FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_account_credentials_email ON public.account_credentials(lower(email));
CREATE INDEX IF NOT EXISTS idx_account_credentials_role ON public.account_credentials(role);

ALTER TABLE public.account_credentials ENABLE ROW LEVEL SECURITY;

-- Zero direct SELECT/INSERT/UPDATE/DELETE access via PostgREST for anon/authenticated.
-- Authentication and provisioning happen strictly through SECURITY DEFINER RPCs below.
DROP POLICY IF EXISTS "No direct read on account_credentials" ON public.account_credentials;
CREATE POLICY "No direct read on account_credentials"
  ON public.account_credentials FOR SELECT TO anon, authenticated USING (FALSE);

-- 3. Verify email + password login securely inside PostgreSQL
CREATE OR REPLACE FUNCTION public.verify_portal_login(
  p_email TEXT,
  p_password TEXT
)
RETURNS JSONB AS $$
DECLARE
  v_clean_email TEXT := lower(trim(p_email));
  v_acc public.account_credentials%ROWTYPE;
  v_client_id TEXT;
  v_company_name TEXT;
BEGIN
  IF v_clean_email = '' OR COALESCE(p_password, '') = '' THEN
    RETURN NULL;
  END IF;

  SELECT * INTO v_acc
  FROM public.account_credentials
  WHERE lower(email) = v_clean_email
    AND is_active = TRUE;

  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  IF v_acc.password_hash <> crypt(p_password, v_acc.password_hash) THEN
    RETURN NULL;
  END IF;

  UPDATE public.account_credentials SET last_login_at = NOW() WHERE id = v_acc.id;

  v_client_id := v_acc.client_id;
  IF to_regclass('public.clients') IS NOT NULL THEN
    IF v_acc.role = 'client' AND v_client_id IS NULL THEN
      EXECUTE 'SELECT id, company FROM public.clients WHERE lower(email) = $1 LIMIT 1'
        INTO v_client_id, v_company_name
        USING v_clean_email;
    ELSIF v_client_id IS NOT NULL THEN
      EXECUTE 'SELECT company FROM public.clients WHERE id = $1 LIMIT 1'
        INTO v_company_name
        USING v_client_id;
    END IF;
  END IF;

  RETURN jsonb_build_object(
    'id', v_acc.id,
    'email', v_acc.email,
    'full_name', v_acc.full_name,
    'role', v_acc.role,
    'client_id', v_client_id,
    'company_name', COALESCE(v_company_name, CASE WHEN v_acc.role = 'admin' THEN 'Optenary HQ' ELSE 'Optenary Engineering' END)
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- 4. Admin creates or updates Staff / Client / Admin email & password
CREATE OR REPLACE FUNCTION public.admin_set_account_credentials(
  p_email TEXT,
  p_password TEXT,
  p_full_name TEXT,
  p_role TEXT,
  p_client_id TEXT DEFAULT NULL,
  p_team_member_id TEXT DEFAULT NULL,
  p_created_by TEXT DEFAULT 'Aryan'
)
RETURNS JSONB AS $$
DECLARE
  v_clean_email TEXT := lower(trim(p_email));
  v_acc public.account_credentials%ROWTYPE;
BEGIN
  IF p_role NOT IN ('admin', 'team', 'client') THEN
    RAISE EXCEPTION 'Invalid role: %', p_role;
  END IF;

  IF length(trim(COALESCE(p_password, ''))) < 6 THEN
    RAISE EXCEPTION 'Password must be at least 6 characters.';
  END IF;

  INSERT INTO public.account_credentials (
    email,
    password_hash,
    full_name,
    role,
    client_id,
    team_member_id,
    is_active,
    created_by,
    updated_at
  )
  VALUES (
    v_clean_email,
    crypt(p_password, gen_salt('bf')),
    trim(p_full_name),
    p_role,
    p_client_id,
    p_team_member_id,
    TRUE,
    p_created_by,
    NOW()
  )
  ON CONFLICT (email) DO UPDATE SET
    password_hash = crypt(p_password, gen_salt('bf')),
    full_name = EXCLUDED.full_name,
    role = EXCLUDED.role,
    client_id = COALESCE(EXCLUDED.client_id, public.account_credentials.client_id),
    team_member_id = COALESCE(EXCLUDED.team_member_id, public.account_credentials.team_member_id),
    is_active = TRUE,
    updated_at = NOW()
  RETURNING * INTO v_acc;

  IF to_regclass('public.user_profiles') IS NOT NULL THEN
    EXECUTE '
      INSERT INTO public.user_profiles (id, email, full_name, role, client_id)
      VALUES ($1, $2, $3, $4, $5)
      ON CONFLICT (email) DO UPDATE SET
        full_name = EXCLUDED.full_name,
        role = EXCLUDED.role,
        client_id = COALESCE(EXCLUDED.client_id, public.user_profiles.client_id),
        updated_at = NOW()
    ' USING v_acc.id, v_acc.email, v_acc.full_name, v_acc.role, v_acc.client_id;
  END IF;

  IF to_regclass('public.audit_logs') IS NOT NULL THEN
    EXECUTE '
      INSERT INTO public.audit_logs (actor, actor_role, action, category, entity_type, entity_id, client_id, details)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
    ' USING
      p_created_by,
      'admin',
      'Account Credentials Set',
      'security',
      'account_credentials',
      v_acc.id::text,
      p_client_id,
      format('Updated login credentials for %s (%s).', v_acc.email, v_acc.role);
  END IF;

  RETURN jsonb_build_object(
    'id', v_acc.id,
    'email', v_acc.email,
    'full_name', v_acc.full_name,
    'role', v_acc.role,
    'client_id', v_acc.client_id
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

GRANT EXECUTE ON FUNCTION public.verify_portal_login(TEXT, TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_set_account_credentials(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT) TO anon, authenticated;

-- ==============================================================================
-- SEED DEFAULT FOUNDER / ADMIN ACCOUNT
-- Email: admin@optenary.in (password stored strictly as bcrypt hash)
-- ==============================================================================
DO $$
BEGIN
  IF to_regclass('public.team_members') IS NOT NULL THEN
    EXECUTE 'UPDATE public.team_members SET email = ''admin@optenary.in'' WHERE id = ''tm-aryan''';
  END IF;
END $$;

INSERT INTO public.account_credentials (
  email,
  password_hash,
  full_name,
  role,
  team_member_id,
  is_active,
  created_by
)
VALUES (
  'admin@optenary.in',
  crypt('optenary@2026', gen_salt('bf')),
  'Aryan',
  'admin',
  'tm-aryan',
  TRUE,
  'System Seed'
)
ON CONFLICT (email) DO UPDATE SET
  password_hash = EXCLUDED.password_hash,
  full_name = EXCLUDED.full_name,
  role = 'admin',
  team_member_id = 'tm-aryan',
  is_active = TRUE,
  updated_at = NOW();

DO $$
BEGIN
  IF to_regclass('public.user_profiles') IS NOT NULL THEN
    EXECUTE '
      INSERT INTO public.user_profiles (id, email, full_name, role)
      SELECT id, email, full_name, role
      FROM public.account_credentials
      WHERE lower(email) = ''admin@optenary.in''
      ON CONFLICT (email) DO UPDATE SET
        full_name = EXCLUDED.full_name,
        role = ''admin'',
        updated_at = NOW()
    ';
  END IF;
END $$;
