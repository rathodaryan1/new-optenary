import type {
  BillingFrequency,
  BillingSettings,
  CurrencyCode,
  GstMode,
  Invoice,
  InvoiceItem,
  MaintenanceContractStatus,
  MaintenancePlan,
  Payment,
  PaymentReceipt,
  ReminderChannel,
  ReminderTemplateType,
} from '../types';
import { supabase } from '../../lib/supabase';

export function formatMoney(amount: number, currency: CurrencyCode = 'INR'): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  try {
    return new Intl.NumberFormat(currency === 'INR' ? 'en-IN' : 'en-US', {
      style: 'currency',
      currency,
      maximumFractionDigits: 2,
    }).format(safeAmount);
  } catch {
    return `${currency === 'INR' ? '₹' : '$'}${safeAmount.toLocaleString()}`;
  }
}

export function normalizePhoneForWhatsApp(phone: string): string {
  const digits = String(phone || '').replace(/[^\d]/g, '');
  if (!digits) return '';
  if (digits.length === 10) return `91${digits}`;
  return digits;
}

export function addCycleToDate(
  isoDate: string,
  cycle: BillingFrequency,
  customIntervalDays = 30
): string {
  const base = isoDate ? new Date(isoDate) : new Date();
  if (Number.isNaN(base.getTime())) {
    return new Date().toISOString().split('T')[0];
  }
  if (cycle === 'monthly') base.setMonth(base.getMonth() + 1);
  else if (cycle === 'quarterly') base.setMonth(base.getMonth() + 3);
  else if (cycle === 'half_yearly') base.setMonth(base.getMonth() + 6);
  else if (cycle === 'yearly') base.setFullYear(base.getFullYear() + 1);
  else if (cycle === 'custom') base.setDate(base.getDate() + Math.max(1, customIntervalDays));
  return base.toISOString().split('T')[0];
}

export function daysUntilDate(isoDate: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(isoDate);
  target.setHours(0, 0, 0, 0);
  if (Number.isNaN(target.getTime())) return 0;
  return Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

export function getEffectiveInvoiceStatus(inv: Invoice): Invoice['status'] {
  if (inv.status === 'paid' || inv.status === 'cancelled' || inv.status === 'draft') {
    return inv.status;
  }
  if ((inv.balanceDue ?? inv.totalAmount) <= 0 && inv.totalAmount > 0) {
    return 'paid';
  }
  if (inv.dueDate && daysUntilDate(inv.dueDate) < 0) {
    return 'overdue';
  }
  if ((inv.paidAmount || 0) > 0 && (inv.balanceDue ?? inv.totalAmount) > 0) {
    return 'partially_paid';
  }
  return inv.status === 'sent' ? 'sent' : 'unpaid';
}

export function getEffectiveContractStatus(plan: MaintenancePlan): MaintenanceContractStatus {
  if (plan.status === 'paused' || plan.status === 'cancelled' || plan.status === 'expired') {
    return plan.status;
  }
  if (plan.endDate && daysUntilDate(plan.endDate) < 0) {
    return 'expired';
  }
  if (plan.renewalDate) {
    const daysToRenew = daysUntilDate(plan.renewalDate);
    if (daysToRenew >= 0 && daysToRenew <= 14) {
      return 'expiring_soon';
    }
  }
  if (plan.nextDueDate) {
    const daysToPay = daysUntilDate(plan.nextDueDate);
    const grace = plan.gracePeriodDays || 0;
    if (daysToPay < -grace) return 'overdue';
    if (daysToPay <= 3) return 'payment_due';
  }
  return plan.status;
}

export function calculateInvoiceTotals(params: {
  items: InvoiceItem[];
  discountAmount?: number;
  gstMode: GstMode;
  gstRate: number;
  isGstInvoice: boolean;
  paidAmount?: number;
}) {
  const subtotal = params.items.reduce(
    (sum, item) => sum + Math.max(0, item.quantity * item.unitPrice - (item.discountAmount || 0)),
    0
  );
  const discountAmount = Math.min(subtotal, Math.max(0, params.discountAmount || 0));
  const taxableAmount = Math.max(0, Number((subtotal - discountAmount).toFixed(2)));
  const activeRate = params.isGstInvoice && params.gstMode !== 'none' ? Math.max(0, params.gstRate) : 0;
  const totalTax = Number(((taxableAmount * activeRate) / 100).toFixed(2));
  const cgstAmount =
    params.isGstInvoice && params.gstMode === 'cgst_sgst' ? Number((totalTax / 2).toFixed(2)) : 0;
  const sgstAmount =
    params.isGstInvoice && params.gstMode === 'cgst_sgst'
      ? Number((totalTax - cgstAmount).toFixed(2))
      : 0;
  const igstAmount = params.isGstInvoice && params.gstMode === 'igst' ? totalTax : 0;
  const totalAmount = Number((taxableAmount + totalTax).toFixed(2));
  const paidAmount = Math.min(totalAmount, Math.max(0, params.paidAmount || 0));
  const balanceDue = Math.max(0, Number((totalAmount - paidAmount).toFixed(2)));

  return {
    subtotal: Number(subtotal.toFixed(2)),
    discountAmount: Number(discountAmount.toFixed(2)),
    taxableAmount,
    cgstAmount,
    sgstAmount,
    igstAmount,
    taxAmount: totalTax,
    totalAmount,
    paidAmount,
    balanceDue,
  };
}

export function buildUpiPaymentUrl(params: {
  upiId: string;
  payeeName: string;
  amount: number;
  note: string;
}): string {
  const query = new URLSearchParams({
    pa: params.upiId || '',
    pn: params.payeeName || 'Optenary',
    am: String(Math.max(1, Number(params.amount.toFixed(2)))),
    cu: 'INR',
    tn: params.note,
  });
  return `upi://pay?${query.toString()}`;
}

export function composeReminderContent(params: {
  invoice?: Invoice;
  clientName: string;
  companyName?: string;
  templateType: ReminderTemplateType;
  customMessage?: string;
  portalUrl?: string;
}): { subject: string; message: string } {
  const inv = params.invoice;

  if (params.customMessage?.trim()) {
    return {
      subject: inv ? `Optenary Billing Notice — ${inv.invoiceNumber}` : 'Optenary Maintenance Notice',
      message: params.customMessage.trim(),
    };
  }

  if (params.templateType === 'payment_receipt' && inv) {
    return {
      subject: `Payment Confirmation — ${inv.invoiceNumber}`,
      message: `Thank you for your payment for ${inv.title} (${inv.invoiceNumber}) totaling ${formatMoney(inv.totalAmount, inv.currency)}. Your transaction has been verified and your official payment receipt is ready for download inside your Optenary Client Portal.`,
    };
  }

  if (params.templateType === 'overdue' && inv) {
    return {
      subject: `Overdue Payment Notice — ${inv.invoiceNumber}`,
      message: `This is a formal reminder that invoice ${inv.invoiceNumber} (${inv.title}) with an outstanding balance of ${formatMoney(inv.balanceDue, inv.currency)} was due on ${inv.dueDate}. Please complete payment at your earliest convenience via the Optenary Client Portal to ensure uninterrupted service.`,
    };
  }

  if (params.templateType === 'maintenance_renewal') {
    return {
      subject: 'Maintenance & Infrastructure Renewal Notice',
      message: `Your Optenary maintenance, hosting, and technical support retainer is approaching its upcoming billing/renewal cycle. Please review your active plan summary below and manage upcoming payments securely inside your Optenary Client Portal.`,
    };
  }

  if (inv) {
    return {
      subject: `Payment Due Notice — ${inv.invoiceNumber} (Due ${inv.dueDate})`,
      message: `This is a courtesy billing notice that invoice ${inv.invoiceNumber} (${inv.title}) for ${formatMoney(inv.balanceDue, inv.currency)} is due on ${inv.dueDate}. You can inspect the full invoice breakdown and settle online via UPI, Card, or NetBanking inside your Optenary Client Portal.`,
    };
  }

  return {
    subject: 'Optenary Account & Maintenance Notice',
    message: `You have an active account and maintenance notice awaiting review in your Optenary Client Portal. Please sign in using the button below to inspect your plan schedule, invoices, and payment options.`,
  };
}

async function getAuthHeaders(): Promise<Record<string, string>> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (supabase) {
    try {
      const { data } = await supabase.auth.getSession();
      if (data.session?.access_token) {
        headers.Authorization = `Bearer ${data.session.access_token}`;
      }
    } catch {}
  }
  return headers;
}

export async function loadRazorpayCheckoutScript(): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  if ((window as unknown as { Razorpay?: unknown }).Razorpay) return true;

  return new Promise((resolve) => {
    const existing = document.querySelector('script[data-razorpay-checkout="true"]');
    if (existing) {
      existing.addEventListener('load', () => resolve(true));
      existing.addEventListener('error', () => resolve(false));
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.dataset.razorpayCheckout = 'true';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export async function createRazorpayOrderApi(params: {
  invoiceId: string;
  invoiceNumber: string;
  amount: number;
  currency: CurrencyCode;
  clientId: string;
}): Promise<{
  orderId: string;
  amount: number;
  currency: CurrencyCode;
  keyId: string;
  mode: 'test' | 'live';
}> {
  const headers = await getAuthHeaders();
  const resp = await fetch('/api/razorpay/create-order', {
    method: 'POST',
    headers,
    body: JSON.stringify(params),
  });
  const data = (await resp.json()) as {
    orderId?: string;
    amount?: number;
    currency?: CurrencyCode;
    keyId?: string;
    mode?: 'test' | 'live';
    error?: string;
  };
  if (!resp.ok || !data.orderId || !data.keyId) {
    throw new Error(data.error || 'Unable to initialize Razorpay order on server.');
  }
  return {
    orderId: data.orderId,
    amount: data.amount || Math.round(params.amount * 100),
    currency: data.currency || params.currency,
    keyId: data.keyId,
    mode: data.mode || 'test',
  };
}

export async function verifyRazorpayPaymentApi(params: {
  invoiceId: string;
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}): Promise<{
  verified: boolean;
  paymentId: string;
  orderId: string;
  amount: number;
  currency: CurrencyCode;
  method: string;
}> {
  const headers = await getAuthHeaders();
  const resp = await fetch('/api/razorpay/verify-payment', {
    method: 'POST',
    headers,
    body: JSON.stringify(params),
  });
  const data = (await resp.json()) as {
    verified?: boolean;
    paymentId?: string;
    orderId?: string;
    amount?: number;
    currency?: CurrencyCode;
    method?: string;
    error?: string;
  };
  if (!resp.ok || !data.verified || !data.paymentId) {
    throw new Error(data.error || 'Server payment verification failed.');
  }
  return {
    verified: true,
    paymentId: data.paymentId,
    orderId: data.orderId || params.razorpay_order_id,
    amount: data.amount || 0,
    currency: data.currency || 'INR',
    method: data.method || 'razorpay',
  };
}

export interface BillingNoticeEmailMeta {
  badgeLabel?: string;
  badgeTone?: 'purple' | 'amber' | 'red' | 'emerald';
  referenceLabel?: string;
  referenceValue?: string;
  amountFormatted?: string;
  dueDate?: string;
  billingCycle?: string;
  upiId?: string;
  upiPayeeName?: string;
  upiQrUrl?: string;
  upiDeepLink?: string;
  supportPhone?: string;
}

export async function dispatchMultiChannelReminder(params: {
  invoiceId?: string;
  contractId?: string;
  reminderId?: string;
  clientId: string;
  recipientEmail: string;
  recipientPhone: string;
  recipientName?: string;
  companyName?: string;
  portalUrl?: string;
  meta?: BillingNoticeEmailMeta;
  channel: ReminderChannel;
  subject: string;
  message: string;
  settings: BillingSettings;
  launchBrowserFallback?: boolean;
}): Promise<{
  status: 'delivered' | 'failed' | 'dispatched_manual';
  providerNote: string;
  providerName: string;
  errorMessage?: string;
}> {
  try {
    const headers = await getAuthHeaders();
    const resp = await fetch('/api/reminders/send', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        invoiceId: params.invoiceId,
        contractId: params.contractId,
        reminderId: params.reminderId,
        clientId: params.clientId,
        recipientEmail: params.recipientEmail,
        recipientName: params.recipientName,
        companyName: params.companyName,
        portalUrl: params.portalUrl,
        meta: params.meta,
        channel: params.channel,
        subject: params.subject,
        message: params.message,
        emailWebhookUrl: params.settings.emailWebhookUrl,
      }),
    });

    if (resp.ok) {
      const contentType = resp.headers.get('content-type') || '';
      if (!contentType.includes('application/json')) {
        throw new Error('Reminder API returned non-JSON response.');
      }
      const data = (await resp.json()) as {
        results: Array<{
          channel: string;
          delivered: boolean;
          providerName: string;
          messageId?: string;
          errorMessage?: string;
        }>;
        allDelivered: boolean;
        anyDelivered: boolean;
      };

      const externalResults = data.results.filter((r) => r.channel !== 'in_app');
      const allOk =
        externalResults.length > 0
          ? externalResults.every((r) => r.delivered)
          : data.anyDelivered;

      if (allOk) {
        const emailMeta = externalResults.find((r) => r.channel === 'email');
        return {
          status: 'delivered',
          providerName: externalResults.map((r) => r.providerName).join(' + ') || 'resend',
          providerNote: emailMeta?.messageId
            ? `Email sent via Resend (billing@optenary.in) to ${params.recipientEmail} [ID: ${emailMeta.messageId}].`
            : `Provider confirmed delivery (${externalResults
                .map((r) => `${r.channel}:${r.providerName}`)
                .join(', ')}).`,
        };
      }

      const failDetails = externalResults
        .filter((r) => !r.delivered)
        .map((r) => `${r.channel}: ${r.errorMessage || 'Failed'}`)
        .join(' | ');

      // Optional manual browser fallback ONLY when explicitly requested by admin click
      if (params.launchBrowserFallback && typeof window !== 'undefined') {
        launchManualDrafts(params);
        return {
          status: 'dispatched_manual',
          providerName: 'manual_client_draft',
          providerNote: `Opened local Email draft (${failDetails}).`,
          errorMessage: failDetails,
        };
      }

      return {
        status: 'failed',
        providerName: 'provider_error',
        providerNote: failDetails || 'Provider did not confirm delivery.',
        errorMessage: failDetails || 'Provider did not confirm delivery.',
      };
    }
  } catch (err) {
    if (params.launchBrowserFallback && typeof window !== 'undefined') {
      launchManualDrafts(params);
      return {
        status: 'dispatched_manual',
        providerName: 'manual_client_draft',
        providerNote: 'Opened mailto draft from browser.',
      };
    }
    return {
      status: 'failed',
      providerName: 'network_error',
      providerNote: err instanceof Error ? err.message : 'Unable to reach /api/reminders/send.',
      errorMessage: err instanceof Error ? err.message : 'Reminder API unreachable.',
    };
  }

  if (params.launchBrowserFallback && typeof window !== 'undefined') {
    launchManualDrafts(params);
    return {
      status: 'dispatched_manual',
      providerName: 'manual_client_draft',
      providerNote: 'Opened mailto draft from browser.',
    };
  }

  return {
    status: 'failed',
    providerName: 'unconfigured',
    providerNote: 'No Email provider confirmed delivery.',
    errorMessage: 'Email provider endpoint not configured or unreachable.',
  };
}

function launchManualDrafts(params: {
  channel: ReminderChannel;
  recipientEmail: string;
  recipientPhone: string;
  subject: string;
  message: string;
}) {
  if ((params.channel === 'email' || params.channel === 'both') && params.recipientEmail) {
    window.open(
      `mailto:${encodeURIComponent(params.recipientEmail)}?subject=${encodeURIComponent(
        params.subject
      )}&body=${encodeURIComponent(params.message)}`,
      '_blank',
      'noopener,noreferrer'
    );
  }
}

export function printInvoiceDocument(
  invoice: Invoice,
  settings: BillingSettings,
  payments: Payment[] = []
) {
  if (typeof window === 'undefined') return;
  const effStatus = getEffectiveInvoiceStatus(invoice);
  const items =
    invoice.items && invoice.items.length > 0
      ? invoice.items
      : [
          {
            id: '1',
            description: invoice.title,
            quantity: 1,
            unitPrice: invoice.amount,
            discountAmount: invoice.discountAmount || 0,
            taxRate: invoice.taxPercent || 0,
            lineTotal: invoice.totalAmount,
          },
        ];

  const itemRows = items
    .map(
      (item, idx) => `
      <tr>
        <td style="padding:10px 8px;border-bottom:1px solid #eceaf4;">${idx + 1}</td>
        <td style="padding:10px 8px;border-bottom:1px solid #eceaf4;">
          <strong>${item.description}</strong>
          ${item.hsnSac ? `<div style="font-size:11px;color:#666;">SAC/HSN: ${item.hsnSac}</div>` : ''}
        </td>
        <td style="padding:10px 8px;border-bottom:1px solid #eceaf4;text-align:right;">${item.quantity}</td>
        <td style="padding:10px 8px;border-bottom:1px solid #eceaf4;text-align:right;">${formatMoney(item.unitPrice, invoice.currency)}</td>
        <td style="padding:10px 8px;border-bottom:1px solid #eceaf4;text-align:right;">${formatMoney(item.lineTotal, invoice.currency)}</td>
      </tr>`
    )
    .join('');

  const paymentRows = payments
    .map(
      (p) => `
      <tr>
        <td style="padding:8px;border-bottom:1px solid #eceaf4;">${new Date(p.paymentDate).toLocaleDateString()}</td>
        <td style="padding:8px;border-bottom:1px solid #eceaf4;">${p.paymentMethod.toUpperCase()} (${p.isManual ? 'Admin Recorded' : 'Razorpay Verified'})</td>
        <td style="padding:8px;border-bottom:1px solid #eceaf4;">${p.transactionReference || p.razorpayPaymentId || '-'}</td>
        <td style="padding:8px;border-bottom:1px solid #eceaf4;text-align:right;">${formatMoney(p.amount, p.currency)}</td>
      </tr>`
    )
    .join('');

  const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${invoice.invoiceNumber} — ${settings.companyName || 'Optenary'}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #151320; margin: 36px; line-height: 1.5; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #7C3AED; padding-bottom: 18px; margin-bottom: 24px; }
    .brand { font-size: 24px; font-weight: 800; letter-spacing: 0.08em; color: #151320; }
    .brand span { color: #7C3AED; }
    .badge { display: inline-block; padding: 4px 12px; border-radius: 999px; font-size: 11px; font-weight: 700; text-transform: uppercase; background: #ede9fe; color: #6d28d9; }
    .grid { display: flex; justify-content: space-between; gap: 24px; margin-bottom: 24px; font-size: 13px; }
    table { width: 100%; border-collapse: collapse; margin-top: 12px; font-size: 13px; }
    th { text-align: left; font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; color: #5b5770; padding: 8px; border-bottom: 1px solid #d7d3e6; }
    .totals { width: 320px; margin-left: auto; margin-top: 18px; font-size: 13px; }
    .totals td { padding: 5px 4px; }
    .totals .grand { font-size: 16px; font-weight: 800; border-top: 2px solid #151320; padding-top: 8px; }
    .box { margin-top: 24px; padding: 14px; background: #f8f7fc; border: 1px solid #e6e3f2; border-radius: 8px; font-size: 12px; }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="brand">OPTEN<span>A</span>RY</div>
      <div style="font-size:12px;color:#555;margin-top:4px;">${settings.legalName || settings.companyName}</div>
      ${settings.companyAddress ? `<div style="font-size:12px;color:#555;">${settings.companyAddress}</div>` : ''}
      ${settings.gstin ? `<div style="font-size:12px;color:#555;">GSTIN: <strong>${settings.gstin}</strong></div>` : ''}
      <div style="font-size:12px;color:#555;">${settings.companyEmail} · ${settings.companyPhone}</div>
    </div>
    <div style="text-align:right;">
      <div style="font-size:18px;font-weight:800;">${invoice.isGstInvoice ? 'TAX INVOICE' : invoice.invoiceDocumentType === 'credit_note' ? 'CREDIT NOTE' : 'INVOICE'}</div>
      <div style="font-size:13px;color:#555;margin:4px 0;">${invoice.invoiceNumber}</div>
      <span class="badge">${effStatus.replace('_', ' ')}</span>
    </div>
  </div>

  <div class="grid">
    <div>
      <div style="font-size:11px;text-transform:uppercase;color:#6d6980;font-weight:700;">Billed To</div>
      <div style="font-weight:700;font-size:15px;">${invoice.companyName}</div>
      <div>Attn: ${invoice.clientName}</div>
      <div>${invoice.clientEmail} ${invoice.clientPhone ? `· ${invoice.clientPhone}` : ''}</div>
      ${invoice.clientAddress ? `<div>${invoice.clientAddress}</div>` : ''}
      ${invoice.clientGstin ? `<div>Client GSTIN: <strong>${invoice.clientGstin}</strong></div>` : ''}
    </div>
    <div style="text-align:right;">
      <div><strong>Invoice Date:</strong> ${invoice.issuedDate}</div>
      <div><strong>Due Date:</strong> ${invoice.dueDate}</div>
      <div><strong>Category:</strong> ${invoice.type.toUpperCase()}</div>
    </div>
  </div>

  <table>
    <thead>
      <tr>
        <th style="width:36px;">#</th>
        <th>Description</th>
        <th style="text-align:right;">Qty</th>
        <th style="text-align:right;">Unit Price</th>
        <th style="text-align:right;">Amount</th>
      </tr>
    </thead>
    <tbody>${itemRows}</tbody>
  </table>

  <table class="totals">
    <tr><td>Subtotal</td><td style="text-align:right;">${formatMoney(invoice.amount, invoice.currency)}</td></tr>
    ${invoice.discountAmount > 0 ? `<tr><td>Discount</td><td style="text-align:right;">-${formatMoney(invoice.discountAmount, invoice.currency)}</td></tr>` : ''}
    ${invoice.cgstAmount > 0 ? `<tr><td>CGST (${invoice.taxPercent / 2}%)</td><td style="text-align:right;">${formatMoney(invoice.cgstAmount, invoice.currency)}</td></tr>` : ''}
    ${invoice.sgstAmount > 0 ? `<tr><td>SGST (${invoice.taxPercent / 2}%)</td><td style="text-align:right;">${formatMoney(invoice.sgstAmount, invoice.currency)}</td></tr>` : ''}
    ${invoice.igstAmount > 0 ? `<tr><td>IGST (${invoice.taxPercent}%)</td><td style="text-align:right;">${formatMoney(invoice.igstAmount, invoice.currency)}</td></tr>` : ''}
    <tr><td class="grand">Total</td><td class="grand" style="text-align:right;">${formatMoney(invoice.totalAmount, invoice.currency)}</td></tr>
    <tr><td>Paid to Date</td><td style="text-align:right;color:#059669;">${formatMoney(invoice.paidAmount, invoice.currency)}</td></tr>
    <tr><td><strong>Balance Due</strong></td><td style="text-align:right;"><strong>${formatMoney(invoice.balanceDue, invoice.currency)}</strong></td></tr>
  </table>

  ${payments.length > 0 ? `
  <div class="box">
    <strong style="display:block;margin-bottom:6px;">Payment History</strong>
    <table>
      <thead><tr><th>Date</th><th>Method</th><th>Reference</th><th style="text-align:right;">Amount</th></tr></thead>
      <tbody>${paymentRows}</tbody>
    </table>
  </div>` : ''}

  <div class="box">
    ${invoice.paymentTerms ? `<div style="margin-bottom:6px;"><strong>Payment Terms:</strong> ${invoice.paymentTerms}</div>` : ''}
    ${settings.upiId ? `<div style="margin-bottom:6px;"><strong>UPI ID:</strong> ${settings.upiId} (${settings.upiPayeeName})</div>` : ''}
    ${settings.bankDetails ? `<div style="white-space:pre-line;"><strong>Bank Details:</strong><br/>${settings.bankDetails}</div>` : ''}
    ${invoice.notes ? `<div style="margin-top:8px;"><strong>Notes:</strong> ${invoice.notes}</div>` : ''}
  </div>

  <script>window.onload = function () { window.print(); };</script>
</body>
</html>`;

  const w = window.open('', '_blank', 'width=900,height=740');
  if (w) {
    w.document.open();
    w.document.write(html);
    w.document.close();
  }
}

export function printReceiptDocument(
  receipt: PaymentReceipt,
  invoice: Invoice | undefined,
  settings: BillingSettings
) {
  if (typeof window === 'undefined') return;
  const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${receipt.receiptNumber} — Payment Receipt</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #151320; margin: 40px; }
    .card { max-width: 680px; margin: 0 auto; border: 1px solid #dfdcf0; border-radius: 14px; padding: 32px; }
    .row { display: flex; justify-content: space-between; margin: 10px 0; font-size: 13px; border-bottom: 1px dashed #eceaf4; padding-bottom: 8px; }
    .pill { display: inline-block; padding: 4px 10px; border-radius: 999px; font-size: 11px; font-weight: 700; background: #ecfdf5; color: #047857; }
  </style>
</head>
<body>
  <div class="card">
    <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #7C3AED;padding-bottom:16px;margin-bottom:20px;">
      <div>
        <div style="font-size:22px;font-weight:800;">OPTEN<span style="color:#7C3AED;">A</span>RY</div>
        <div style="font-size:12px;color:#555;">Official Payment Receipt</div>
      </div>
      <div style="text-align:right;">
        <div style="font-weight:700;">${receipt.receiptNumber}</div>
        <span class="pill">PAYMENT CONFIRMED</span>
      </div>
    </div>

    <div class="row"><span>Client</span><strong>${receipt.companyName} (${receipt.clientName})</strong></div>
    <div class="row"><span>Invoice Number</span><strong>${receipt.invoiceNumber}</strong></div>
    ${invoice ? `<div class="row"><span>Description</span><strong>${invoice.title}</strong></div>` : ''}
    <div class="row"><span>Amount Paid</span><strong style="font-size:16px;color:#6d28d9;">${formatMoney(receipt.amount, receipt.currency)}</strong></div>
    <div class="row"><span>Payment Method</span><strong>${receipt.paymentMethod.toUpperCase()}</strong></div>
    <div class="row"><span>Verification Source</span><strong>${receipt.isManual ? 'Administrator Recorded Manual Payment' : 'Razorpay Gateway Verified'}</strong></div>
    <div class="row"><span>Transaction Reference</span><strong>${receipt.transactionReference || '-'}</strong></div>
    <div class="row"><span>Issued Timestamp</span><strong>${new Date(receipt.issuedAt).toLocaleString()}</strong></div>
    ${invoice ? `<div class="row"><span>Remaining Invoice Balance</span><strong>${formatMoney(invoice.balanceDue, invoice.currency)}</strong></div>` : ''}

    <div style="margin-top:24px;font-size:12px;color:#666;">
      Issued by ${settings.legalName || settings.companyName} · ${settings.companyEmail}
    </div>
  </div>
  <script>window.onload = function () { window.print(); };</script>
</body>
</html>`;

  const w = window.open('', '_blank', 'width=760,height=640');
  if (w) {
    w.document.open();
    w.document.write(html);
    w.document.close();
  }
}

export function downloadCsvFile(filename: string, headers: string[], rows: Array<Array<string | number>>) {
  const escape = (val: string | number) => {
    const str = String(val ?? '');
    return /[",\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
  };
  const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function printFinancialReport(params: {
  title: string;
  generatedAt: string;
  kpis: Array<{ label: string; value: string }>;
  monthlyBreakdown: Array<{ month: string; revenue: string; expenses: string; net: string }>;
  clientBreakdown: Array<{ client: string; invoiced: string; collected: string; pending: string }>;
  settings: BillingSettings;
}) {
  if (typeof window === 'undefined') return;
  const kpiHtml = params.kpis
    .map(
      (k) =>
        `<div style="padding:12px;border:1px solid #e5e2f2;border-radius:8px;"><div style="font-size:11px;color:#666;text-transform:uppercase;">${k.label}</div><div style="font-size:17px;font-weight:800;margin-top:4px;">${k.value}</div></div>`
    )
    .join('');

  const monthlyHtml = params.monthlyBreakdown
    .map(
      (m) =>
        `<tr><td style="padding:8px;border-bottom:1px solid #eee;">${m.month}</td><td style="padding:8px;border-bottom:1px solid #eee;text-align:right;">${m.revenue}</td><td style="padding:8px;border-bottom:1px solid #eee;text-align:right;">${m.expenses}</td><td style="padding:8px;border-bottom:1px solid #eee;text-align:right;font-weight:700;">${m.net}</td></tr>`
    )
    .join('');

  const clientHtml = params.clientBreakdown
    .map(
      (c) =>
        `<tr><td style="padding:8px;border-bottom:1px solid #eee;">${c.client}</td><td style="padding:8px;border-bottom:1px solid #eee;text-align:right;">${c.invoiced}</td><td style="padding:8px;border-bottom:1px solid #eee;text-align:right;">${c.collected}</td><td style="padding:8px;border-bottom:1px solid #eee;text-align:right;">${c.pending}</td></tr>`
    )
    .join('');

  const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>${params.title}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #151320; margin: 36px; }
    .kpis { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin: 20px 0; }
    table { width: 100%; border-collapse: collapse; margin-top: 10px; font-size: 13px; }
    th { text-align: left; font-size: 11px; text-transform: uppercase; color: #555; border-bottom: 1px solid #ccc; padding: 8px; }
  </style>
</head>
<body>
  <h1 style="margin:0;">${params.title}</h1>
  <div style="font-size:12px;color:#666;margin-top:4px;">${params.settings.legalName || params.settings.companyName} · Generated ${params.generatedAt}</div>
  <div class="kpis">${kpiHtml}</div>
  <h3 style="margin-top:24px;">Monthly Revenue vs Expenses</h3>
  <table><thead><tr><th>Month</th><th style="text-align:right;">Collected Revenue</th><th style="text-align:right;">Expenses</th><th style="text-align:right;">Net Cash Flow</th></tr></thead><tbody>${monthlyHtml}</tbody></table>
  <h3 style="margin-top:24px;">Client-Wise Revenue Summary</h3>
  <table><thead><tr><th>Client</th><th style="text-align:right;">Invoiced</th><th style="text-align:right;">Collected</th><th style="text-align:right;">Pending</th></tr></thead><tbody>${clientHtml}</tbody></table>
  <script>window.onload = function () { window.print(); };</script>
</body>
</html>`;

  const w = window.open('', '_blank', 'width=960,height=780');
  if (w) {
    w.document.open();
    w.document.write(html);
    w.document.close();
  }
}
