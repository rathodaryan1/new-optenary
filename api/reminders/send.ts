import type { ApiRequest, ApiResponse } from '../_lib/supabaseAdmin.js';
import { getSupabaseAdmin, parseJsonBody } from '../_lib/supabaseAdmin.js';
import {
  renderBillingNoticeEmailHtml,
  renderPaidInvoiceReceiptEmailHtml,
  type BillingNoticeMeta,
  type PaidInvoiceReceiptEmailData,
} from '../_lib/emailTemplate.js';

interface SendReminderRequest {
  invoiceId?: string;
  contractId?: string;
  reminderId?: string;
  clientId: string;
  emailType?: 'notice' | 'invoice_receipt';
  invoiceData?: PaidInvoiceReceiptEmailData;
  recipientEmail?: string;
  recipientName?: string;
  companyName?: string;
  portalUrl?: string;
  meta?: BillingNoticeMeta;
  channel: 'email' | 'both' | 'in_app';
  subject: string;
  message: string;
  emailWebhookUrl?: string;
}

interface ProviderResult {
  channel: 'email' | 'in_app';
  delivered: boolean;
  providerName: string;
  messageId?: string;
  errorMessage?: string;
}

export async function dispatchChannelMessages(params: SendReminderRequest): Promise<ProviderResult[]> {
  const results: ProviderResult[] = [];
  const wantsEmail = params.channel === 'email' || params.channel === 'both';
  const wantsInApp = params.channel === 'in_app' || params.channel === 'both';

  // 1. EMAIL PROVIDER (Resend API first, else configured Email Webhook)
  if (wantsEmail) {
    const resendKey = process.env.RESEND_API_KEY;
    const rawFrom = (process.env.EMAIL_FROM_ADDRESS || 'billing@optenary.in').trim();
    const fromAddr = rawFrom.includes('<') ? rawFrom : `Optenary Billing <${rawFrom}>`;
    const replyToAddr = rawFrom.includes('<')
      ? rawFrom.match(/<([^>]+)>/)?.[1] || 'billing@optenary.in'
      : rawFrom;

    if (!params.recipientEmail) {
      results.push({
        channel: 'email',
        delivered: false,
        providerName: 'resend',
        errorMessage: 'Client email address is empty.',
      });
    } else if (resendKey) {
      try {
        const resp = await fetch('https://api.resend.com/emails', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${resendKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            from: fromAddr,
            to: [params.recipientEmail],
            reply_to: replyToAddr,
            subject: params.subject,
            text: params.message,
            html:
              params.emailType === 'invoice_receipt' && params.invoiceData
                ? renderPaidInvoiceReceiptEmailHtml(params.invoiceData)
                : renderBillingNoticeEmailHtml({
                    subject: params.subject,
                    message: params.message,
                    recipientName: params.recipientName,
                    companyName: params.companyName,
                    portalUrl: params.portalUrl,
                    meta: params.meta,
                  }),
          }),
        });
        const data = (await resp.json()) as { id?: string; message?: string };
        results.push({
          channel: 'email',
          delivered: resp.ok && Boolean(data.id),
          providerName: 'resend',
          messageId: data.id,
          errorMessage: resp.ok ? undefined : data.message || `HTTP ${resp.status}`,
        });
      } catch (err) {
        results.push({
          channel: 'email',
          delivered: false,
          providerName: 'resend',
          errorMessage: err instanceof Error ? err.message : 'Resend network error',
        });
      }
    } else if (params.emailWebhookUrl) {
      try {
        const resp = await fetch(params.emailWebhookUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            to: params.recipientEmail,
            subject: params.subject,
            message: params.message,
            invoiceId: params.invoiceId,
            clientId: params.clientId,
          }),
        });
        results.push({
          channel: 'email',
          delivered: resp.ok,
          providerName: 'custom_email_webhook',
          errorMessage: resp.ok ? undefined : `Webhook returned HTTP ${resp.status}`,
        });
      } catch (err) {
        results.push({
          channel: 'email',
          delivered: false,
          providerName: 'custom_email_webhook',
          errorMessage: err instanceof Error ? err.message : 'Email webhook network error',
        });
      }
    } else {
      results.push({
        channel: 'email',
        delivered: false,
        providerName: 'unconfigured',
        errorMessage: 'RESEND_API_KEY or Email Webhook URL not configured.',
      });
    }
  }

  // 2. IN-APP PORTAL NOTIFICATION
  if (wantsInApp) {
    const admin = getSupabaseAdmin();
    if (admin && params.clientId) {
      await admin.from('client_notifications').insert({
        target_role: 'client',
        client_id: params.clientId,
        title: params.subject,
        description: params.message,
        type: 'reminder',
        link: '/portal',
      });
    }
    results.push({
      channel: 'in_app',
      delivered: true,
      providerName: 'optenary_portal',
    });
  }

  return results;
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  try {
    const body = await parseJsonBody<SendReminderRequest>(req);
    const admin = getSupabaseAdmin();

    if (admin && body.invoiceId && body.emailType !== 'invoice_receipt') {
      const { data: invoice } = await admin
        .from('invoices')
        .select('id, status')
        .eq('id', body.invoiceId)
        .maybeSingle();

      if (invoice && (invoice.status === 'paid' || invoice.status === 'cancelled')) {
        res.status(400).json({
          error: `Reminders are stopped automatically because invoice status is "${invoice.status}".`,
        });
        return;
      }
    }

    const results = await dispatchChannelMessages(body);

    if (admin && body.clientId) {
      for (const r of results) {
        await admin.from('payment_reminder_logs').insert({
          reminder_id: body.reminderId || null,
          invoice_id: body.invoiceId || null,
          contract_id: body.contractId || null,
          client_id: body.clientId,
          channel: r.channel,
          recipient_email: body.recipientEmail || null,
          subject: body.subject,
          message: body.message,
          delivery_status: r.delivered ? 'delivered' : 'failed',
          provider_name: r.providerName,
          provider_message_id: r.messageId || null,
          error_message: r.errorMessage || null,
        });
      }

      if (results.some((r) => !r.delivered)) {
        await admin.from('client_notifications').insert({
          target_role: 'admin',
          client_id: body.clientId,
          title: 'Payment Reminder Delivery Failure',
          description: results
            .filter((r) => !r.delivered)
            .map((r) => `${r.channel}: ${r.errorMessage}`)
            .join(' | '),
          type: 'reminder_failure',
          link: '/admin/reminders',
        });
      }
    }

    res.status(200).json({
      results,
      anyDelivered: results.some((r) => r.delivered),
      allDelivered: results.every((r) => r.delivered),
    });
  } catch (error) {
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Failed to send reminder.',
    });
  }
}
