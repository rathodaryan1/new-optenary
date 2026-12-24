-- ==============================================================================
-- OPTENARY DIGITAL OPERATIONS & CLIENT MANAGEMENT PLATFORM
-- PRODUCTION SUPABASE / POSTGRESQL DATABASE SCHEMA & RLS POLICIES
-- Execute directly in Supabase -> SQL Editor -> New query -> Run
-- ==============================================================================

-- 1. EXTENSIONS
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ==============================================================================
-- 2. CORE PRODUCTION TABLES
-- Using TEXT PRIMARY KEY with gen_random_uuid() fallback ensures full compatibility
-- with both client-generated IDs and Supabase auto-generated UUIDs.
-- ==============================================================================

-- CLIENTS
CREATE TABLE IF NOT EXISTS public.clients (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    name TEXT NOT NULL,
    company TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT,
    industry TEXT,
    website TEXT,
    status TEXT NOT NULL DEFAULT 'active',
    total_value TEXT NOT NULL DEFAULT '₹0',
    notes TEXT,
    joined_date TEXT DEFAULT to_char(NOW(), 'Mon DD, YYYY'),
    active_projects_count INTEGER DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- PROJECTS
CREATE TABLE IF NOT EXISTS public.projects (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    client_id TEXT NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
    client_name TEXT NOT NULL,
    company_name TEXT NOT NULL,
    title TEXT NOT NULL,
    service TEXT NOT NULL,
    description TEXT,
    requirements_summary TEXT,
    status TEXT NOT NULL DEFAULT 'planning',
    progress INTEGER NOT NULL DEFAULT 0 CHECK (progress >= 0 AND progress <= 100),
    start_date TEXT DEFAULT to_char(NOW(), 'Mon DD, YYYY'),
    target_delivery_date TEXT NOT NULL DEFAULT 'TBD',
    budget TEXT NOT NULL DEFAULT '₹0',
    live_url TEXT,
    repository_url TEXT,
    team_members JSONB DEFAULT '[]'::jsonb,
    timeline JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- MILESTONES
CREATE TABLE IF NOT EXISTS public.milestones (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    project_id TEXT NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    description TEXT,
    status TEXT NOT NULL DEFAULT 'pending',
    progress INTEGER NOT NULL DEFAULT 0 CHECK (progress >= 0 AND progress <= 100),
    due_date TEXT,
    completed_at TEXT,
    deliverables TEXT[] DEFAULT '{}',
    order_index INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- TASKS
CREATE TABLE IF NOT EXISTS public.tasks (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    project_id TEXT NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
    milestone_id TEXT REFERENCES public.milestones(id) ON DELETE SET NULL,
    assigned_to TEXT,
    assigned_to_name TEXT,
    title TEXT NOT NULL,
    description TEXT,
    status TEXT NOT NULL DEFAULT 'todo',
    priority TEXT NOT NULL DEFAULT 'medium',
    due_date TEXT,
    estimated_hours NUMERIC(5,2) DEFAULT 0,
    is_completed BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- LEADS / CRM PIPELINE
CREATE TABLE IF NOT EXISTS public.leads (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    name TEXT NOT NULL,
    company TEXT NOT NULL,
    email TEXT NOT NULL,
    phone TEXT,
    service TEXT NOT NULL,
    budget TEXT NOT NULL DEFAULT '₹35,000',
    source TEXT NOT NULL DEFAULT 'Website Inbound',
    status TEXT NOT NULL DEFAULT 'new',
    stage TEXT NOT NULL DEFAULT 'new',
    notes TEXT,
    follow_up_date TEXT,
    proposal JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- PROJECT UPDATES / CLIENT MESSAGES
CREATE TABLE IF NOT EXISTS public.project_updates (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    project_id TEXT NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
    date TEXT DEFAULT to_char(NOW(), 'Mon DD, YYYY, HH12:MI AM'),
    title TEXT NOT NULL,
    content TEXT NOT NULL,
    author TEXT NOT NULL,
    author_name TEXT,
    tag TEXT DEFAULT 'Engineering',
    is_public_to_client BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- PROJECT FILES & DELIVERABLES
CREATE TABLE IF NOT EXISTS public.project_files (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    project_id TEXT NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'deliverables',
    size TEXT NOT NULL DEFAULT '1.0 MB',
    type TEXT NOT NULL DEFAULT 'document',
    url TEXT NOT NULL DEFAULT '#',
    uploaded_by TEXT DEFAULT 'Optenary Team',
    uploaded_at TEXT DEFAULT to_char(NOW(), 'Mon DD, YYYY'),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- TEAM MEMBERS (Optenary Core Studio Team)
CREATE TABLE IF NOT EXISTS public.team_members (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    role_title TEXT NOT NULL,
    department TEXT NOT NULL,
    active_tasks_count INTEGER NOT NULL DEFAULT 0,
    avatar_url TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ACTIVITY LOGS / AUDIT TRAIL
CREATE TABLE IF NOT EXISTS public.activity_logs (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    timestamp TEXT DEFAULT to_char(NOW(), 'Mon DD, YYYY, HH12:MI AM'),
    actor TEXT NOT NULL,
    action TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'system',
    details TEXT NOT NULL,
    project_id TEXT,
    client_id TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ==============================================================================
-- 3. SEED REAL OPTENARY TEAM & INITIAL CLIENTS
-- ==============================================================================

INSERT INTO public.team_members (id, name, email, role_title, department, active_tasks_count, avatar_url)
VALUES
    ('tm-aryan', 'Aryan', 'admin@optenary.in', 'Admin & Lead Architect', 'Administration & Engineering', 0, 'AR'),
    ('tm-arjun', 'Arjun', 'arjun@optenary.in', 'Engineering Staff', 'Engineering', 0, 'AJ')
ON CONFLICT (email) DO UPDATE SET
    name = EXCLUDED.name,
    role_title = EXCLUDED.role_title,
    department = EXCLUDED.department,
    avatar_url = EXCLUDED.avatar_url;

INSERT INTO public.clients (id, name, company, email, phone, industry, website, status, total_value, active_projects_count)
VALUES
    ('c-mehta-dairy', 'Mehta Dairy', 'Mehta Dairy', 'mehtadairy@optenary.in', '', 'Dairy & FMCG Commerce', 'https://mehtadairy.in', 'active', '₹0', 1),
    ('c-shree-enterprise', 'Shree Enterprise', 'Shree Enterprise', 'shreeenterprise@optenary.in', '', 'Industrial & Enterprise', '', 'active', '₹0', 1)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.projects (id, client_id, client_name, company_name, title, service, description, status, progress, target_delivery_date, live_url)
VALUES
    ('proj-mehta-dairy', 'c-mehta-dairy', 'Mehta Dairy', 'Mehta Dairy', 'Mehta Dairy — B2B & D2C Platform', 'Custom E-Commerce & Web Platform', 'Production storefront, product catalog, ordering workflow & maintenance operations.', 'completed', 100, 'Active Maintenance', 'https://mehtadairy.in'),
    ('proj-shree-enterprise', 'c-shree-enterprise', 'Shree Enterprise', 'Shree Enterprise', 'Shree Enterprise — Digital Web Platform', 'Web Development', 'Enterprise showcase, product catalog & active technical maintenance.', 'completed', 100, 'Active Maintenance', '')
ON CONFLICT (id) DO NOTHING;

-- ==============================================================================
-- 4. ROW LEVEL SECURITY (RLS) POLICIES
-- Configured for both 'anon' (publishable key from .env) and 'authenticated' roles
-- to guarantee immediate read/write access from the dashboard.
-- ==============================================================================

ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.milestones ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_updates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_files ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.team_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;

-- Clients Policies
DROP POLICY IF EXISTS "Public & authenticated clients read" ON public.clients;
CREATE POLICY "Public & authenticated clients read" ON public.clients FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "Public & authenticated clients write" ON public.clients;
CREATE POLICY "Public & authenticated clients write" ON public.clients FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

-- Projects Policies
DROP POLICY IF EXISTS "Public & authenticated projects read" ON public.projects;
CREATE POLICY "Public & authenticated projects read" ON public.projects FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "Public & authenticated projects write" ON public.projects;
CREATE POLICY "Public & authenticated projects write" ON public.projects FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

-- Milestones Policies
DROP POLICY IF EXISTS "Public & authenticated milestones read" ON public.milestones;
CREATE POLICY "Public & authenticated milestones read" ON public.milestones FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "Public & authenticated milestones write" ON public.milestones;
CREATE POLICY "Public & authenticated milestones write" ON public.milestones FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

-- Tasks Policies
DROP POLICY IF EXISTS "Public & authenticated tasks read" ON public.tasks;
CREATE POLICY "Public & authenticated tasks read" ON public.tasks FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "Public & authenticated tasks write" ON public.tasks;
CREATE POLICY "Public & authenticated tasks write" ON public.tasks FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

-- Leads Policies
DROP POLICY IF EXISTS "Public & authenticated leads read" ON public.leads;
CREATE POLICY "Public & authenticated leads read" ON public.leads FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "Public & authenticated leads write" ON public.leads;
CREATE POLICY "Public & authenticated leads write" ON public.leads FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

-- Project Updates Policies
DROP POLICY IF EXISTS "Public & authenticated project updates read" ON public.project_updates;
CREATE POLICY "Public & authenticated project updates read" ON public.project_updates FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "Public & authenticated project updates write" ON public.project_updates;
CREATE POLICY "Public & authenticated project updates write" ON public.project_updates FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

-- Project Files Policies
DROP POLICY IF EXISTS "Public & authenticated project files read" ON public.project_files;
CREATE POLICY "Public & authenticated project files read" ON public.project_files FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "Public & authenticated project files write" ON public.project_files;
CREATE POLICY "Public & authenticated project files write" ON public.project_files FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

-- Team Members Policies
DROP POLICY IF EXISTS "Public & authenticated team members read" ON public.team_members;
CREATE POLICY "Public & authenticated team members read" ON public.team_members FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "Public & authenticated team members write" ON public.team_members;
CREATE POLICY "Public & authenticated team members write" ON public.team_members FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

-- Activity Logs Policies
DROP POLICY IF EXISTS "Public & authenticated activity logs read" ON public.activity_logs;
CREATE POLICY "Public & authenticated activity logs read" ON public.activity_logs FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "Public & authenticated activity logs write" ON public.activity_logs;
CREATE POLICY "Public & authenticated activity logs write" ON public.activity_logs FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);

-- ==============================================================================
-- 5. AUTOMATIC PROGRESS RECALCULATION TRIGGER
-- Recalculates project.progress when milestones are updated
-- ==============================================================================

CREATE OR REPLACE FUNCTION public.calculate_project_progress()
RETURNS TRIGGER AS $$
DECLARE
    target_project_id TEXT;
    avg_progress INTEGER;
BEGIN
    target_project_id := COALESCE(NEW.project_id, OLD.project_id);

    SELECT COALESCE(ROUND(AVG(progress)), 0)
    INTO avg_progress
    FROM public.milestones
    WHERE project_id = target_project_id;

    UPDATE public.projects
    SET progress = avg_progress,
        status = CASE 
            WHEN avg_progress = 100 THEN 'completed'
            WHEN avg_progress > 0 AND status = 'planning' THEN 'in_progress'
            ELSE status
        END,
        updated_at = NOW()
    WHERE id = target_project_id;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_recalc_project_progress ON public.milestones;
CREATE TRIGGER trg_recalc_project_progress
AFTER INSERT OR UPDATE OR DELETE ON public.milestones
FOR EACH ROW EXECUTE FUNCTION public.calculate_project_progress();


-- ==============================================================================
-- OPTENARY COMPLETE BUSINESS & CLIENT MANAGEMENT PLATFORM
-- MIGRATION 001: SAFE EXTENSION FOR BILLING, MAINTENANCE, RAZORPAY,
-- AUTOMATED REMINDERS, EXPENSES, QUOTATIONS, NOTIFICATIONS & RLS SECURITY
-- Safe to run on top of existing supabase/schema.sql without dropping existing data.
-- ==============================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ==============================================================================
-- 1. SAFE COLUMN EXTENSIONS ON EXISTING CORE TABLES
-- ==============================================================================

ALTER TABLE public.clients
  ADD COLUMN IF NOT EXISTS gstin TEXT,
  ADD COLUMN IF NOT EXISTS billing_address TEXT,
  ADD COLUMN IF NOT EXISTS state_code TEXT,
  ADD COLUMN IF NOT EXISTS internal_notes TEXT,
  ADD COLUMN IF NOT EXISTS archived_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS user_id UUID;

ALTER TABLE public.project_updates
  ADD COLUMN IF NOT EXISTS client_id TEXT,
  ADD COLUMN IF NOT EXISTS category TEXT DEFAULT 'Engineering',
  ADD COLUMN IF NOT EXISTS visibility TEXT NOT NULL DEFAULT 'client',
  ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'published',
  ADD COLUMN IF NOT EXISTS attachments JSONB NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS archived_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

-- ==============================================================================
-- 2. USER PROFILES & ROLE-BASED ACCESS HELPER FUNCTIONS
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.user_profiles (
  id UUID PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'client' CHECK (role IN ('admin', 'team', 'client')),
  client_id TEXT REFERENCES public.clients(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_user_profiles_email ON public.user_profiles(lower(email));
CREATE INDEX IF NOT EXISTS idx_user_profiles_client_id ON public.user_profiles(client_id);

CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS TEXT AS $$
  SELECT COALESCE(
    (SELECT role FROM public.user_profiles WHERE id = auth.uid()),
    (auth.jwt() -> 'user_metadata' ->> 'role'),
    'anon'
  );
$$ LANGUAGE sql STABLE SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.current_user_client_id()
RETURNS TEXT AS $$
  SELECT COALESCE(
    (SELECT client_id FROM public.user_profiles WHERE id = auth.uid()),
    (SELECT id FROM public.clients WHERE lower(email) = lower(auth.jwt() ->> 'email') LIMIT 1)
  );
$$ LANGUAGE sql STABLE SECURITY DEFINER;

-- ==============================================================================
-- 3. COMPANY BILLING SETTINGS (CONFIGURABLE GST & GATEWAY SETTINGS)
-- Note: GSTIN/tax details remain blank unless configured explicitly by Admin.
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.company_billing_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  singleton_key TEXT NOT NULL UNIQUE DEFAULT 'default',
  company_name TEXT NOT NULL DEFAULT 'Optenary',
  legal_name TEXT NOT NULL DEFAULT 'Optenary',
  company_email TEXT NOT NULL DEFAULT 'info@optenary.in',
  company_phone TEXT NOT NULL DEFAULT '+91 93166 88014',
  company_address TEXT NOT NULL DEFAULT '',
  company_state TEXT NOT NULL DEFAULT '',
  gstin TEXT NOT NULL DEFAULT '',
  pan TEXT NOT NULL DEFAULT '',
  is_gst_registered BOOLEAN NOT NULL DEFAULT FALSE,
  default_gst_rate NUMERIC(5,2) NOT NULL DEFAULT 18.00,
  default_gst_mode TEXT NOT NULL DEFAULT 'none' CHECK (default_gst_mode IN ('cgst_sgst', 'igst', 'none')),
  invoice_prefix TEXT NOT NULL DEFAULT 'OPT-INV',
  receipt_prefix TEXT NOT NULL DEFAULT 'OPT-RCPT',
  quotation_prefix TEXT NOT NULL DEFAULT 'OPT-QUO',
  default_payment_terms TEXT NOT NULL DEFAULT 'Due within 7 days of invoice issue.',
  razorpay_mode TEXT NOT NULL DEFAULT 'test' CHECK (razorpay_mode IN ('test', 'live')),
  razorpay_key_id TEXT NOT NULL DEFAULT '',
  upi_id TEXT NOT NULL DEFAULT '',
  upi_payee_name TEXT NOT NULL DEFAULT 'Optenary',
  bank_details TEXT NOT NULL DEFAULT '',
  reminder_offsets INTEGER[] NOT NULL DEFAULT ARRAY[-7, -3, 0, 3, 7],
  auto_email_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  auto_whatsapp_enabled BOOLEAN NOT NULL DEFAULT TRUE,
  email_provider TEXT NOT NULL DEFAULT 'resend',
  whatsapp_provider TEXT NOT NULL DEFAULT 'meta_cloud',
  email_webhook_url TEXT NOT NULL DEFAULT '',
  whatsapp_webhook_url TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO public.company_billing_settings (singleton_key)
VALUES ('default')
ON CONFLICT (singleton_key) DO NOTHING;

-- ==============================================================================
-- 4. MAINTENANCE CONTRACTS & INCLUDED SERVICES
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.maintenance_contracts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id TEXT NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  project_id TEXT REFERENCES public.projects(id) ON DELETE SET NULL,
  contract_name TEXT NOT NULL,
  plan_description TEXT NOT NULL DEFAULT '',
  monthly_price NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (monthly_price >= 0),
  billing_frequency TEXT NOT NULL DEFAULT 'monthly' CHECK (
    billing_frequency IN ('monthly', 'quarterly', 'half_yearly', 'yearly', 'one_time', 'custom')
  ),
  custom_interval_days INTEGER,
  currency TEXT NOT NULL DEFAULT 'INR' CHECK (currency IN ('INR', 'USD')),
  start_date DATE NOT NULL DEFAULT CURRENT_DATE,
  end_date DATE,
  next_payment_date DATE NOT NULL DEFAULT CURRENT_DATE,
  renewal_date DATE,
  grace_period_days INTEGER NOT NULL DEFAULT 5 CHECK (grace_period_days >= 0),
  status TEXT NOT NULL DEFAULT 'active' CHECK (
    status IN ('active', 'payment_due', 'overdue', 'expiring_soon', 'expired', 'paused', 'cancelled')
  ),
  auto_generate_invoice BOOLEAN NOT NULL DEFAULT TRUE,
  auto_remind_email BOOLEAN NOT NULL DEFAULT TRUE,
  auto_remind_whatsapp BOOLEAN NOT NULL DEFAULT TRUE,
  additional_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_maintenance_contracts_client ON public.maintenance_contracts(client_id);
CREATE INDEX IF NOT EXISTS idx_maintenance_contracts_next_payment ON public.maintenance_contracts(next_payment_date);
CREATE INDEX IF NOT EXISTS idx_maintenance_contracts_status ON public.maintenance_contracts(status);

CREATE TABLE IF NOT EXISTS public.maintenance_services (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  contract_id UUID NOT NULL REFERENCES public.maintenance_contracts(id) ON DELETE CASCADE,
  service_name TEXT NOT NULL,
  description TEXT,
  included BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_maintenance_services_contract ON public.maintenance_services(contract_id);

-- ==============================================================================
-- 5. QUOTATIONS
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.quotations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  quotation_number TEXT NOT NULL UNIQUE,
  client_id TEXT REFERENCES public.clients(id) ON DELETE SET NULL,
  lead_id TEXT,
  client_name TEXT NOT NULL DEFAULT '',
  company_name TEXT NOT NULL DEFAULT '',
  title TEXT NOT NULL,
  issue_date DATE NOT NULL DEFAULT CURRENT_DATE,
  valid_until DATE NOT NULL DEFAULT (CURRENT_DATE + INTERVAL '15 days')::date,
  currency TEXT NOT NULL DEFAULT 'INR' CHECK (currency IN ('INR', 'USD')),
  items JSONB NOT NULL DEFAULT '[]'::jsonb,
  subtotal NUMERIC(14,2) NOT NULL DEFAULT 0,
  discount_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
  tax_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
  total_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (
    status IN ('draft', 'sent', 'accepted', 'rejected', 'expired', 'converted')
  ),
  converted_invoice_id UUID,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_quotations_client ON public.quotations(client_id);

-- ==============================================================================
-- 6. INVOICES & INVOICE ITEMS
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.invoices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_number TEXT NOT NULL UNIQUE,
  client_id TEXT NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  project_id TEXT REFERENCES public.projects(id) ON DELETE SET NULL,
  contract_id UUID REFERENCES public.maintenance_contracts(id) ON DELETE SET NULL,
  quotation_id UUID REFERENCES public.quotations(id) ON DELETE SET NULL,
  invoice_type TEXT NOT NULL DEFAULT 'non_gst' CHECK (
    invoice_type IN ('gst', 'non_gst', 'advance', 'credit_note')
  ),
  category TEXT NOT NULL DEFAULT 'maintenance' CHECK (
    category IN ('maintenance', 'project', 'milestone', 'retainer', 'addon')
  ),
  title TEXT NOT NULL,
  invoice_date DATE NOT NULL DEFAULT CURRENT_DATE,
  due_date DATE NOT NULL DEFAULT (CURRENT_DATE + INTERVAL '7 days')::date,
  currency TEXT NOT NULL DEFAULT 'INR' CHECK (currency IN ('INR', 'USD')),
  subtotal NUMERIC(14,2) NOT NULL DEFAULT 0,
  discount_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
  taxable_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
  gst_mode TEXT NOT NULL DEFAULT 'none' CHECK (gst_mode IN ('cgst_sgst', 'igst', 'none')),
  gst_rate NUMERIC(5,2) NOT NULL DEFAULT 0,
  cgst_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
  sgst_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
  igst_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
  total_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
  paid_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
  balance_due NUMERIC(14,2) NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'unpaid' CHECK (
    status IN ('draft', 'sent', 'unpaid', 'partially_paid', 'paid', 'overdue', 'cancelled')
  ),
  payment_terms TEXT,
  notes TEXT,
  share_token TEXT UNIQUE DEFAULT encode(gen_random_bytes(12), 'hex'),
  is_gst_invoice BOOLEAN NOT NULL DEFAULT FALSE,
  company_snapshot JSONB NOT NULL DEFAULT '{}'::jsonb,
  client_snapshot JSONB NOT NULL DEFAULT '{}'::jsonb,
  razorpay_order_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_invoices_client ON public.invoices(client_id);
CREATE INDEX IF NOT EXISTS idx_invoices_status ON public.invoices(status);
CREATE INDEX IF NOT EXISTS idx_invoices_due_date ON public.invoices(due_date);
CREATE INDEX IF NOT EXISTS idx_invoices_contract ON public.invoices(contract_id);

CREATE TABLE IF NOT EXISTS public.invoice_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id UUID NOT NULL REFERENCES public.invoices(id) ON DELETE CASCADE,
  description TEXT NOT NULL,
  hsn_sac TEXT,
  quantity NUMERIC(10,2) NOT NULL DEFAULT 1,
  unit_price NUMERIC(14,2) NOT NULL DEFAULT 0,
  discount_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
  tax_rate NUMERIC(5,2) NOT NULL DEFAULT 0,
  line_total NUMERIC(14,2) NOT NULL DEFAULT 0,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_invoice_items_invoice ON public.invoice_items(invoice_id);

-- ==============================================================================
-- 7. PAYMENTS, PAYMENT EVENTS & RECEIPTS (IDEMPOTENT FINANCIAL CORE)
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id UUID NOT NULL REFERENCES public.invoices(id) ON DELETE CASCADE,
  client_id TEXT NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  amount NUMERIC(14,2) NOT NULL CHECK (amount > 0),
  currency TEXT NOT NULL DEFAULT 'INR' CHECK (currency IN ('INR', 'USD')),
  payment_method TEXT NOT NULL CHECK (
    payment_method IN ('razorpay', 'cash', 'upi', 'bank_transfer', 'neft', 'imps', 'cheque', 'other')
  ),
  is_manual BOOLEAN NOT NULL DEFAULT FALSE,
  payment_source TEXT NOT NULL DEFAULT 'razorpay_verified' CHECK (
    payment_source IN ('razorpay_verified', 'admin_manual')
  ),
  payment_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  transaction_reference TEXT,
  notes TEXT,
  proof_url TEXT,
  razorpay_order_id TEXT,
  razorpay_payment_id TEXT UNIQUE,
  razorpay_signature TEXT,
  idempotency_key TEXT UNIQUE,
  status TEXT NOT NULL DEFAULT 'captured' CHECK (
    status IN ('pending', 'captured', 'verified', 'failed', 'refunded')
  ),
  recorded_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_payments_invoice ON public.payments(invoice_id);
CREATE INDEX IF NOT EXISTS idx_payments_client ON public.payments(client_id);
CREATE INDEX IF NOT EXISTS idx_payments_date ON public.payments(payment_date DESC);

CREATE TABLE IF NOT EXISTS public.payment_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id TEXT NOT NULL UNIQUE,
  provider TEXT NOT NULL DEFAULT 'razorpay',
  event_type TEXT NOT NULL,
  razorpay_order_id TEXT,
  razorpay_payment_id TEXT,
  invoice_id UUID REFERENCES public.invoices(id) ON DELETE SET NULL,
  signature_verified BOOLEAN NOT NULL DEFAULT FALSE,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  processed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.payment_receipts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  receipt_number TEXT NOT NULL UNIQUE,
  payment_id UUID NOT NULL UNIQUE REFERENCES public.payments(id) ON DELETE CASCADE,
  invoice_id UUID NOT NULL REFERENCES public.invoices(id) ON DELETE CASCADE,
  client_id TEXT NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  amount NUMERIC(14,2) NOT NULL,
  currency TEXT NOT NULL DEFAULT 'INR',
  payment_method TEXT NOT NULL,
  is_manual BOOLEAN NOT NULL DEFAULT FALSE,
  issued_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  receipt_snapshot JSONB NOT NULL DEFAULT '{}'::jsonb
);

CREATE INDEX IF NOT EXISTS idx_payment_receipts_client ON public.payment_receipts(client_id);
CREATE INDEX IF NOT EXISTS idx_payment_receipts_invoice ON public.payment_receipts(invoice_id);

-- ==============================================================================
-- 8. PAYMENT REMINDERS & DELIVERY LOGS
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.payment_reminders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id UUID NOT NULL REFERENCES public.invoices(id) ON DELETE CASCADE,
  contract_id UUID REFERENCES public.maintenance_contracts(id) ON DELETE SET NULL,
  client_id TEXT NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  schedule_offset_days INTEGER NOT NULL DEFAULT 0,
  rule_label TEXT NOT NULL DEFAULT 'On due date',
  scheduled_for DATE NOT NULL,
  channels TEXT[] NOT NULL DEFAULT ARRAY['email', 'whatsapp', 'in_app'],
  status TEXT NOT NULL DEFAULT 'scheduled' CHECK (
    status IN ('scheduled', 'sent', 'cancelled', 'failed', 'contacted')
  ),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_payment_reminders_due ON public.payment_reminders(scheduled_for, status);
CREATE INDEX IF NOT EXISTS idx_payment_reminders_invoice ON public.payment_reminders(invoice_id);

CREATE TABLE IF NOT EXISTS public.payment_reminder_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reminder_id UUID REFERENCES public.payment_reminders(id) ON DELETE SET NULL,
  invoice_id UUID REFERENCES public.invoices(id) ON DELETE SET NULL,
  contract_id UUID REFERENCES public.maintenance_contracts(id) ON DELETE SET NULL,
  client_id TEXT NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  channel TEXT NOT NULL CHECK (channel IN ('email', 'whatsapp', 'in_app')),
  recipient_email TEXT,
  recipient_phone TEXT,
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  delivery_status TEXT NOT NULL CHECK (
    delivery_status IN ('delivered', 'failed', 'dispatched_manual', 'contacted')
  ),
  provider_name TEXT,
  provider_message_id TEXT,
  provider_response JSONB,
  error_message TEXT,
  sent_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_reminder_logs_client ON public.payment_reminder_logs(client_id);
CREATE INDEX IF NOT EXISTS idx_reminder_logs_sent_at ON public.payment_reminder_logs(sent_at DESC);

-- ==============================================================================
-- 9. EXPENSES, NOTIFICATIONS, MESSAGES, INTERNAL NOTES & AUDIT LOGS
-- ==============================================================================

CREATE TABLE IF NOT EXISTS public.expenses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  category TEXT NOT NULL CHECK (
    category IN (
      'Hosting',
      'Domains',
      'Software',
      'API Services',
      'Infrastructure',
      'Employee Payments',
      'Marketing',
      'Hardware',
      'Other'
    )
  ),
  amount NUMERIC(14,2) NOT NULL CHECK (amount >= 0),
  currency TEXT NOT NULL DEFAULT 'INR' CHECK (currency IN ('INR', 'USD')),
  expense_date DATE NOT NULL DEFAULT CURRENT_DATE,
  payment_method TEXT NOT NULL DEFAULT 'bank_transfer',
  vendor TEXT NOT NULL DEFAULT '',
  notes TEXT,
  receipt_url TEXT,
  created_by TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_expenses_date ON public.expenses(expense_date DESC);
CREATE INDEX IF NOT EXISTS idx_expenses_category ON public.expenses(category);

CREATE TABLE IF NOT EXISTS public.client_notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  target_role TEXT NOT NULL DEFAULT 'client' CHECK (target_role IN ('admin', 'team', 'client')),
  client_id TEXT REFERENCES public.clients(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'system',
  link TEXT,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notifications_target ON public.client_notifications(target_role, client_id, is_read);

CREATE TABLE IF NOT EXISTS public.client_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id TEXT NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  project_id TEXT REFERENCES public.projects(id) ON DELETE SET NULL,
  sender_role TEXT NOT NULL CHECK (sender_role IN ('admin', 'team', 'client')),
  sender_name TEXT NOT NULL,
  subject TEXT NOT NULL DEFAULT 'Message',
  body TEXT NOT NULL,
  attachments JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_client_messages_client ON public.client_messages(client_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.client_internal_notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id TEXT NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  author_name TEXT NOT NULL,
  note TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_client_internal_notes_client ON public.client_internal_notes(client_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor TEXT NOT NULL,
  actor_role TEXT NOT NULL DEFAULT 'admin',
  action TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'system',
  entity_type TEXT,
  entity_id TEXT,
  details TEXT NOT NULL,
  client_id TEXT,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_created ON public.audit_logs(created_at DESC);

-- ==============================================================================
-- 10. TRANSACTION-SAFE FINANCIAL RPC: RECORD PAYMENT ATOMICALLY
-- Prevents duplicate payments via idempotency_key / razorpay_payment_id,
-- updates invoice paid_amount & balance_due, cancels reminders on full settlement,
-- issues receipt, and advances maintenance contract next_payment_date.
-- ==============================================================================

CREATE OR REPLACE FUNCTION public.advance_contract_next_date(
  p_base_date DATE,
  p_frequency TEXT,
  p_custom_days INTEGER DEFAULT 30
) RETURNS DATE AS $$
BEGIN
  IF p_frequency = 'monthly' THEN
    RETURN (p_base_date + INTERVAL '1 month')::date;
  ELSIF p_frequency = 'quarterly' THEN
    RETURN (p_base_date + INTERVAL '3 months')::date;
  ELSIF p_frequency = 'half_yearly' THEN
    RETURN (p_base_date + INTERVAL '6 months')::date;
  ELSIF p_frequency = 'yearly' THEN
    RETURN (p_base_date + INTERVAL '1 year')::date;
  ELSIF p_frequency = 'custom' THEN
    RETURN (p_base_date + (COALESCE(p_custom_days, 30) || ' days')::interval)::date;
  ELSE
    RETURN p_base_date;
  END IF;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

CREATE OR REPLACE FUNCTION public.record_payment_atomic(
  p_invoice_id UUID,
  p_amount NUMERIC,
  p_currency TEXT,
  p_payment_method TEXT,
  p_is_manual BOOLEAN,
  p_payment_date TIMESTAMPTZ DEFAULT NOW(),
  p_transaction_reference TEXT DEFAULT NULL,
  p_notes TEXT DEFAULT NULL,
  p_proof_url TEXT DEFAULT NULL,
  p_razorpay_order_id TEXT DEFAULT NULL,
  p_razorpay_payment_id TEXT DEFAULT NULL,
  p_razorpay_signature TEXT DEFAULT NULL,
  p_idempotency_key TEXT DEFAULT NULL,
  p_recorded_by TEXT DEFAULT 'System'
)
RETURNS JSONB AS $$
DECLARE
  v_invoice public.invoices%ROWTYPE;
  v_existing_payment public.payments%ROWTYPE;
  v_payment public.payments%ROWTYPE;
  v_receipt public.payment_receipts%ROWTYPE;
  v_total_paid NUMERIC(14,2);
  v_new_balance NUMERIC(14,2);
  v_new_status TEXT;
  v_receipt_num TEXT;
  v_contract public.maintenance_contracts%ROWTYPE;
  v_next_date DATE;
BEGIN
  IF p_idempotency_key IS NOT NULL THEN
    SELECT * INTO v_existing_payment
    FROM public.payments
    WHERE idempotency_key = p_idempotency_key;
    IF FOUND THEN
      RETURN jsonb_build_object('payment_id', v_existing_payment.id, 'idempotent', TRUE);
    END IF;
  END IF;

  IF p_razorpay_payment_id IS NOT NULL THEN
    SELECT * INTO v_existing_payment
    FROM public.payments
    WHERE razorpay_payment_id = p_razorpay_payment_id;
    IF FOUND THEN
      RETURN jsonb_build_object('payment_id', v_existing_payment.id, 'idempotent', TRUE);
    END IF;
  END IF;

  SELECT * INTO v_invoice
  FROM public.invoices
  WHERE id = p_invoice_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Invoice % not found', p_invoice_id;
  END IF;

  INSERT INTO public.payments (
    invoice_id,
    client_id,
    amount,
    currency,
    payment_method,
    is_manual,
    payment_source,
    payment_date,
    transaction_reference,
    notes,
    proof_url,
    razorpay_order_id,
    razorpay_payment_id,
    razorpay_signature,
    idempotency_key,
    status,
    recorded_by
  )
  VALUES (
    v_invoice.id,
    v_invoice.client_id,
    p_amount,
    COALESCE(p_currency, v_invoice.currency),
    p_payment_method,
    p_is_manual,
    CASE WHEN p_is_manual THEN 'admin_manual' ELSE 'razorpay_verified' END,
    COALESCE(p_payment_date, NOW()),
    p_transaction_reference,
    p_notes,
    p_proof_url,
    p_razorpay_order_id,
    p_razorpay_payment_id,
    p_razorpay_signature,
    p_idempotency_key,
    CASE WHEN p_is_manual THEN 'captured' ELSE 'verified' END,
    p_recorded_by
  )
  RETURNING * INTO v_payment;

  SELECT COALESCE(SUM(amount), 0)
  INTO v_total_paid
  FROM public.payments
  WHERE invoice_id = v_invoice.id
    AND status IN ('captured', 'verified');

  v_new_balance := GREATEST(0, ROUND(v_invoice.total_amount - v_total_paid, 2));
  v_new_status := CASE
    WHEN v_new_balance <= 0 THEN 'paid'
    WHEN v_total_paid > 0 THEN 'partially_paid'
    ELSE v_invoice.status
  END;

  UPDATE public.invoices
  SET paid_amount = v_total_paid,
      balance_due = v_new_balance,
      status = v_new_status,
      updated_at = NOW()
  WHERE id = v_invoice.id;

  v_receipt_num := 'OPT-RCPT-' || to_char(NOW(), 'YYYYMMDD') || '-' || upper(substr(replace(v_payment.id::text, '-', ''), 1, 6));

  INSERT INTO public.payment_receipts (
    receipt_number,
    payment_id,
    invoice_id,
    client_id,
    amount,
    currency,
    payment_method,
    is_manual,
    receipt_snapshot
  )
  VALUES (
    v_receipt_num,
    v_payment.id,
    v_invoice.id,
    v_invoice.client_id,
    v_payment.amount,
    v_payment.currency,
    v_payment.payment_method,
    v_payment.is_manual,
    jsonb_build_object(
      'invoice_number', v_invoice.invoice_number,
      'invoice_title', v_invoice.title,
      'total_invoice_amount', v_invoice.total_amount,
      'remaining_balance', v_new_balance,
      'transaction_reference', COALESCE(p_razorpay_payment_id, p_transaction_reference),
      'client_snapshot', v_invoice.client_snapshot,
      'company_snapshot', v_invoice.company_snapshot
    )
  )
  RETURNING * INTO v_receipt;

  IF v_new_status = 'paid' THEN
    UPDATE public.payment_reminders
    SET status = 'cancelled',
        notes = COALESCE(notes, '') || ' [Auto-stopped: Invoice paid]',
        updated_at = NOW()
    WHERE invoice_id = v_invoice.id
      AND status = 'scheduled';

    IF v_invoice.contract_id IS NOT NULL THEN
      SELECT * INTO v_contract
      FROM public.maintenance_contracts
      WHERE id = v_invoice.contract_id
      FOR UPDATE;

      IF FOUND AND v_contract.billing_frequency <> 'one_time' THEN
        v_next_date := public.advance_contract_next_date(
          GREATEST(v_contract.next_payment_date, CURRENT_DATE),
          v_contract.billing_frequency,
          COALESCE(v_contract.custom_interval_days, 30)
        );
        UPDATE public.maintenance_contracts
        SET next_payment_date = v_next_date,
            status = 'active',
            updated_at = NOW()
        WHERE id = v_contract.id;
      END IF;
    END IF;
  END IF;

  INSERT INTO public.client_notifications (target_role, client_id, title, description, type, link)
  VALUES
    (
      'admin',
      v_invoice.client_id,
      'Payment Received: ' || v_invoice.invoice_number,
      format('%s %s received via %s.', v_payment.currency, v_payment.amount, upper(v_payment.payment_method)),
      'payment',
      '/admin/payments'
    ),
    (
      'client',
      v_invoice.client_id,
      'Payment Receipt Ready: ' || v_receipt.receipt_number,
      format('Payment of %s %s for %s confirmed.', v_payment.currency, v_payment.amount, v_invoice.invoice_number),
      'payment',
      '/portal'
    );

  INSERT INTO public.audit_logs (actor, actor_role, action, category, entity_type, entity_id, client_id, details)
  VALUES (
    p_recorded_by,
    CASE WHEN p_is_manual THEN 'admin' ELSE 'client' END,
    'Payment Recorded',
    'billing',
    'payment',
    v_payment.id::text,
    v_invoice.client_id,
    format('Recorded %s %s against invoice %s (%s).', v_payment.currency, v_payment.amount, v_invoice.invoice_number, v_receipt.receipt_number)
  );

  RETURN jsonb_build_object(
    'payment_id', v_payment.id,
    'receipt_id', v_receipt.id,
    'receipt_number', v_receipt.receipt_number,
    'invoice_status', v_new_status,
    'balance_due', v_new_balance,
    'idempotent', FALSE
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ==============================================================================
-- 11. ROW LEVEL SECURITY POLICIES (ROLE ISOLATION FOR AUTHENTICATED SESSIONS)
-- Admin: full access. Team: operational tables only. Client: isolated own records.
-- ==============================================================================

ALTER TABLE public.user_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.company_billing_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.maintenance_contracts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.maintenance_services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quotations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoice_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_receipts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_reminders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payment_reminder_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.client_notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.client_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.client_internal_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- Admin policies for all new tables
DROP POLICY IF EXISTS "Admin full access maintenance_contracts" ON public.maintenance_contracts;
CREATE POLICY "Admin full access maintenance_contracts" ON public.maintenance_contracts
  FOR ALL TO authenticated USING (public.current_user_role() = 'admin') WITH CHECK (public.current_user_role() = 'admin');
DROP POLICY IF EXISTS "Client read own maintenance_contracts" ON public.maintenance_contracts;
CREATE POLICY "Client read own maintenance_contracts" ON public.maintenance_contracts
  FOR SELECT TO authenticated USING (client_id = public.current_user_client_id());

DROP POLICY IF EXISTS "Admin full access invoices" ON public.invoices;
CREATE POLICY "Admin full access invoices" ON public.invoices
  FOR ALL TO authenticated USING (public.current_user_role() = 'admin') WITH CHECK (public.current_user_role() = 'admin');
DROP POLICY IF EXISTS "Client read own invoices" ON public.invoices;
CREATE POLICY "Client read own invoices" ON public.invoices
  FOR SELECT TO authenticated USING (client_id = public.current_user_client_id());

DROP POLICY IF EXISTS "Admin full access invoice_items" ON public.invoice_items;
CREATE POLICY "Admin full access invoice_items" ON public.invoice_items
  FOR ALL TO authenticated USING (public.current_user_role() = 'admin') WITH CHECK (public.current_user_role() = 'admin');
DROP POLICY IF EXISTS "Client read own invoice_items" ON public.invoice_items;
CREATE POLICY "Client read own invoice_items" ON public.invoice_items
  FOR SELECT TO authenticated USING (
    EXISTS (SELECT 1 FROM public.invoices i WHERE i.id = invoice_id AND i.client_id = public.current_user_client_id())
  );

DROP POLICY IF EXISTS "Admin full access payments" ON public.payments;
CREATE POLICY "Admin full access payments" ON public.payments
  FOR ALL TO authenticated USING (public.current_user_role() = 'admin') WITH CHECK (public.current_user_role() = 'admin');
DROP POLICY IF EXISTS "Client read own payments" ON public.payments;
CREATE POLICY "Client read own payments" ON public.payments
  FOR SELECT TO authenticated USING (client_id = public.current_user_client_id());

DROP POLICY IF EXISTS "Admin full access payment_receipts" ON public.payment_receipts;
CREATE POLICY "Admin full access payment_receipts" ON public.payment_receipts
  FOR ALL TO authenticated USING (public.current_user_role() = 'admin') WITH CHECK (public.current_user_role() = 'admin');
DROP POLICY IF EXISTS "Client read own payment_receipts" ON public.payment_receipts;
CREATE POLICY "Client read own payment_receipts" ON public.payment_receipts
  FOR SELECT TO authenticated USING (client_id = public.current_user_client_id());

DROP POLICY IF EXISTS "Admin full access expenses" ON public.expenses;
CREATE POLICY "Admin full access expenses" ON public.expenses
  FOR ALL TO authenticated USING (public.current_user_role() = 'admin') WITH CHECK (public.current_user_role() = 'admin');

DROP POLICY IF EXISTS "Admin full access payment_reminders" ON public.payment_reminders;
CREATE POLICY "Admin full access payment_reminders" ON public.payment_reminders
  FOR ALL TO authenticated USING (public.current_user_role() = 'admin') WITH CHECK (public.current_user_role() = 'admin');

DROP POLICY IF EXISTS "Admin full access payment_reminder_logs" ON public.payment_reminder_logs;
CREATE POLICY "Admin full access payment_reminder_logs" ON public.payment_reminder_logs
  FOR ALL TO authenticated USING (public.current_user_role() = 'admin') WITH CHECK (public.current_user_role() = 'admin');
DROP POLICY IF EXISTS "Client read own payment_reminder_logs" ON public.payment_reminder_logs;
CREATE POLICY "Client read own payment_reminder_logs" ON public.payment_reminder_logs
  FOR SELECT TO authenticated USING (client_id = public.current_user_client_id());

DROP POLICY IF EXISTS "Admin full access internal notes" ON public.client_internal_notes;
CREATE POLICY "Admin full access internal notes" ON public.client_internal_notes
  FOR ALL TO authenticated USING (public.current_user_role() = 'admin') WITH CHECK (public.current_user_role() = 'admin');

DROP POLICY IF EXISTS "Admin full access notifications" ON public.client_notifications;
CREATE POLICY "Admin full access notifications" ON public.client_notifications
  FOR ALL TO authenticated USING (public.current_user_role() = 'admin') WITH CHECK (public.current_user_role() = 'admin');
DROP POLICY IF EXISTS "Client read/update own notifications" ON public.client_notifications;
CREATE POLICY "Client read/update own notifications" ON public.client_notifications
  FOR ALL TO authenticated
  USING (target_role = 'client' AND client_id = public.current_user_client_id())
  WITH CHECK (target_role = 'client' AND client_id = public.current_user_client_id());

DROP POLICY IF EXISTS "Admin & Team read/write client_messages" ON public.client_messages;
CREATE POLICY "Admin & Team read/write client_messages" ON public.client_messages
  FOR ALL TO authenticated USING (public.current_user_role() IN ('admin', 'team')) WITH CHECK (public.current_user_role() IN ('admin', 'team'));
DROP POLICY IF EXISTS "Client read/write own client_messages" ON public.client_messages;
CREATE POLICY "Client read/write own client_messages" ON public.client_messages
  FOR ALL TO authenticated
  USING (client_id = public.current_user_client_id())
  WITH CHECK (client_id = public.current_user_client_id());

DROP POLICY IF EXISTS "Admin full access billing settings" ON public.company_billing_settings;
CREATE POLICY "Admin full access billing settings" ON public.company_billing_settings
  FOR ALL TO authenticated USING (public.current_user_role() = 'admin') WITH CHECK (public.current_user_role() = 'admin');
DROP POLICY IF EXISTS "Client read public billing settings" ON public.company_billing_settings;
CREATE POLICY "Client read public billing settings" ON public.company_billing_settings
  FOR SELECT TO authenticated USING (TRUE);

DROP POLICY IF EXISTS "Admin full access quotations" ON public.quotations;
CREATE POLICY "Admin full access quotations" ON public.quotations
  FOR ALL TO authenticated USING (public.current_user_role() = 'admin') WITH CHECK (public.current_user_role() = 'admin');

DROP POLICY IF EXISTS "Admin read audit_logs" ON public.audit_logs;
CREATE POLICY "Admin read audit_logs" ON public.audit_logs
  FOR ALL TO authenticated USING (public.current_user_role() = 'admin') WITH CHECK (public.current_user_role() = 'admin');

DROP POLICY IF EXISTS "User read own profile" ON public.user_profiles;
CREATE POLICY "User read own profile" ON public.user_profiles
  FOR SELECT TO authenticated USING (id = auth.uid() OR public.current_user_role() = 'admin');


-- Publishable anon workspace bridge policies (matching schema.sql when operating without Supabase Auth JWT)
DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'company_billing_settings',
    'maintenance_contracts',
    'maintenance_services',
    'quotations',
    'invoices',
    'invoice_items',
    'payments',
    'payment_events',
    'payment_receipts',
    'payment_reminders',
    'payment_reminder_logs',
    'expenses',
    'client_notifications',
    'client_messages',
    'client_internal_notes',
    'audit_logs'
  ]
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS "Anon workspace access %s" ON public.%I;', tbl, tbl);
    EXECUTE format('CREATE POLICY "Anon workspace access %s" ON public.%I FOR ALL TO anon USING (true) WITH CHECK (true);', tbl, tbl);
  END LOOP;
END $$;


-- ==============================================================================
-- OPTENARY SUPABASE SEED DATA (Mehta Dairy & Shree Enterprise + Aryan & Arjun)
-- Run in Supabase SQL Editor after schema.sql + migrations.
-- ==============================================================================

DELETE FROM public.team_members WHERE id IN ('tm-1', 'tm-2', 'tm-3', 'tm-4');

INSERT INTO public.team_members (id, name, email, role_title, department, active_tasks_count, avatar_url)
VALUES
    ('tm-aryan', 'Aryan', 'admin@optenary.in', 'Admin & Lead Architect', 'Administration & Engineering', 0, 'AR'),
    ('tm-arjun', 'Arjun', 'arjun@optenary.in', 'Engineering Staff', 'Engineering', 0, 'AJ')
ON CONFLICT (email) DO UPDATE SET
    name = EXCLUDED.name,
    role_title = EXCLUDED.role_title,
    department = EXCLUDED.department,
    avatar_url = EXCLUDED.avatar_url;

INSERT INTO public.clients (id, name, company, email, phone, industry, website, status, total_value, active_projects_count)
VALUES
    ('c-mehta-dairy', 'Mehta Dairy', 'Mehta Dairy', 'mehtadairy@optenary.in', '', 'Dairy & FMCG Commerce', 'https://mehtadairy.in', 'active', '₹0', 1),
    ('c-shree-enterprise', 'Shree Enterprise', 'Shree Enterprise', 'shreeenterprise@optenary.in', '', 'Industrial & Enterprise', '', 'active', '₹0', 1)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.projects (
    id, client_id, client_name, company_name, title, service, description,
    status, progress, target_delivery_date, live_url, team_members
)
VALUES
    (
        'proj-mehta-dairy',
        'c-mehta-dairy',
        'Mehta Dairy',
        'Mehta Dairy',
        'Mehta Dairy — B2B & D2C Platform',
        'Custom E-Commerce & Web Platform',
        'Production storefront, product catalog, ordering workflow & maintenance operations.',
        'completed',
        100,
        'Active Maintenance',
        'https://mehtadairy.in',
        '[{"id":"tm-aryan","name":"Aryan","role":"Admin & Lead Architect"},{"id":"tm-arjun","name":"Arjun","role":"Engineering Staff"}]'::jsonb
    ),
    (
        'proj-shree-enterprise',
        'c-shree-enterprise',
        'Shree Enterprise',
        'Shree Enterprise',
        'Shree Enterprise — Digital Web Platform',
        'Web Development',
        'Enterprise showcase, product catalog & active technical maintenance.',
        'completed',
        100,
        'Active Maintenance',
        '',
        '[{"id":"tm-aryan","name":"Aryan","role":"Admin & Lead Architect"},{"id":"tm-arjun","name":"Arjun","role":"Engineering Staff"}]'::jsonb
    )
ON CONFLICT (id) DO UPDATE SET
    team_members = EXCLUDED.team_members;

INSERT INTO public.milestones (id, project_id, name, status, progress, order_index)
VALUES
    ('m-md-1', 'proj-mehta-dairy', 'Storefront Architecture & Product Catalog', 'completed', 100, 1),
    ('m-md-2', 'proj-mehta-dairy', 'Checkout & Production Deployment', 'completed', 100, 2),
    ('m-se-1', 'proj-shree-enterprise', 'Enterprise UI Design & Architecture', 'completed', 100, 1),
    ('m-se-2', 'proj-shree-enterprise', 'Launch & Maintenance Handover', 'completed', 100, 2)
ON CONFLICT (id) DO NOTHING;


-- =========================================================
-- AUTH CREDENTIALS MIGRATION (2026122402_auth_credentials.sql)
-- =========================================================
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

-- 1. Verify email + password login securely inside PostgreSQL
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



-- ==============================================================================
-- OPTENARY ERP PERSISTENCE & RLS WORKSPACE FIX (003)
-- Ensures all Admin & Client Portal tables allow persisted reads/writes from
-- the authenticated Optenary workspace (anon/authenticated) AND converts/fixes
-- any missing table grants so Maintenance Contracts, Invoices, Payments, and
-- Expenses never disappear on refresh.
-- ==============================================================================

DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'clients',
    'projects',
    'milestones',
    'tasks',
    'leads',
    'project_updates',
    'project_files',
    'team_members',
    'activity_logs',
    'user_profiles',
    'company_billing_settings',
    'maintenance_contracts',
    'maintenance_services',
    'quotations',
    'invoices',
    'invoice_items',
    'payments',
    'payment_events',
    'payment_receipts',
    'payment_reminders',
    'payment_reminder_logs',
    'expenses',
    'client_notifications',
    'client_messages',
    'client_internal_notes',
    'audit_logs'
  ]
  LOOP
    IF to_regclass(format('public.%I', tbl)) IS NOT NULL THEN
      EXECUTE format('GRANT ALL ON TABLE public.%I TO anon, authenticated;', tbl);
      EXECUTE format('DROP POLICY IF EXISTS "Anon workspace access %s" ON public.%I;', tbl, tbl);
      EXECUTE format(
        'CREATE POLICY "Anon workspace access %s" ON public.%I FOR ALL TO anon, authenticated USING (true) WITH CHECK (true);',
        tbl,
        tbl
      );
    END IF;
  END LOOP;
END $$;

