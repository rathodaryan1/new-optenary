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
