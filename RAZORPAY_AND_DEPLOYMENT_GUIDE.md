# Optenary Complete Admin & Client Platform — Production Deployment & Configuration Guide

This guide covers database migrations, Razorpay Test -> Live configuration, Email/WhatsApp reminder providers, and Vercel deployment.

---

## 1. Database Migrations (Supabase PostgreSQL)

1. Open your Supabase project -> **SQL Editor** -> **New query**.
2. If your database is brand new, run `supabase/schema.sql` first.
3. Next, run `supabase/migrations/2026122401_complete_erp_schema.sql`.
   - Preserves all existing `clients`, `projects`, `milestones`, `tasks`, `leads`, `project_updates`, `project_files`, `team_members`, and `activity_logs` tables and records.
   - Creates `maintenance_contracts`, `maintenance_services`, `invoices`, `invoice_items`, `payments`, `payment_events`, `payment_receipts`, `payment_reminders`, `payment_reminder_logs`, `expenses`, `quotations`, `client_notifications`, `client_messages`, `client_internal_notes`, `audit_logs`, `company_billing_settings`, and `user_profiles`.
   - Enables PostgreSQL Row Level Security (RLS) for `admin`, `team`, and isolated `client` access.
   - Installs `public.record_payment_atomic(...)` for idempotent Razorpay + manual payment recording and automatic maintenance billing-cycle progression.

---

## 2. Environment Variables (Vercel / `.env`)

### Public Frontend Variables (`VITE_*`)
- `VITE_SUPABASE_URL` — Supabase project URL.
- `VITE_SUPABASE_ANON_KEY` — Supabase public anon key.
- `VITE_RAZORPAY_KEY_ID` — Razorpay **Key ID only** (start with `rzp_test_...`; switch to `rzp_live_...` for production).

### Server-Only Secrets (Set in Vercel Project Settings -> Environment Variables — NEVER prefix with `VITE_`)
- `SUPABASE_SERVICE_ROLE_KEY` — Used exclusively by `/api/*` serverless routes to execute atomic payment RPCs and cron jobs.
- `RAZORPAY_KEY_ID` — Razorpay Key ID (Test or Live).
- `RAZORPAY_KEY_SECRET` — Razorpay Key Secret (never exposed in browser code).
- `RAZORPAY_WEBHOOK_SECRET` — Secret configured in Razorpay Dashboard -> Webhooks.
- `RESEND_API_KEY` — Optional Email provider key (or configure custom Email webhook in `/admin/settings`).
- `EMAIL_FROM_ADDRESS` — Verified sender address (e.g., `Optenary Billing <billing@optenary.in>`).
- `CRON_SECRET` — Bearer token protecting `/api/reminders/cron`.

---

## 3. Razorpay Setup (Test Mode -> Live Mode)

1. Log in to **Razorpay Dashboard** -> **Account & Settings** -> **API Keys**.
2. Generate **Test Mode** keys (`rzp_test_...` + secret).
3. Add `VITE_RAZORPAY_KEY_ID`, `RAZORPAY_KEY_ID`, and `RAZORPAY_KEY_SECRET` in Vercel.
4. Configure **Razorpay Webhook**:
   - Endpoint URL: `https://app.optenary.in/api/razorpay/webhook` (or your deployed domain `/api/razorpay/webhook`)
   - Events to subscribe: `payment.captured`, `payment.failed`, `order.paid`
   - Secret: Copy into `RAZORPAY_WEBHOOK_SECRET` on Vercel.
5. Verify a test transaction inside **Client Portal (`/portal`) -> Invoices -> Pay via Razorpay**:
   - Backend `/api/razorpay/create-order` creates an order using database-authoritative balance.
   - Razorpay modal completes payment in Test Mode.
   - Backend `/api/razorpay/verify-payment` validates HMAC-SHA256 signature and cross-checks payment status via Razorpay REST API.
   - Webhook `/api/razorpay/webhook` independently verifies `x-razorpay-signature` on raw body with idempotent deduplication (`rzp_<payment_id>`).
6. For Live Production: switch Razorpay Dashboard to **Live Mode**, generate Live keys, and update Vercel environment variables without changing application code.

---

## 4. Company GST / Tax Settings

- Navigate to **Admin Panel -> Settings -> Billing, GST & Razorpay**.
- Optenary does not invent GSTIN or tax details; enter your legal name, registered address, optional GSTIN/PAN, default GST mode (`CGST + SGST` or `IGST`), and invoice/receipt prefixes.

---

## 5. Subdomain DNS Reminder (`app.optenary.in`)

- Because `vercel.json` redirects `optenary.in/admin` and `optenary.in/portal` to `app.optenary.in`, ensure a CNAME record (`app` -> `cname.vercel-dns.com`) is added in your DNS and linked in Vercel -> Project Settings -> Domains.
