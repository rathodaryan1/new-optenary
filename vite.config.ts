import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import {
  renderBillingNoticeEmailHtml,
  renderPaidInvoiceReceiptEmailHtml,
  type BillingNoticeMeta,
  type PaidInvoiceReceiptEmailData,
} from './api/_lib/emailTemplate';

function localReminderApiPlugin(env: Record<string, string>): Plugin {
  return {
    name: 'optenary-local-reminder-api',
    configureServer(server) {
      server.middlewares.use('/api/reminders/send', async (req, res, next) => {
        if (req.method !== 'POST') {
          next();
          return;
        }

        try {
          const chunks: Buffer[] = [];
          for await (const chunk of req) {
            chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
          }
          const body = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}') as {
            emailType?: 'notice' | 'invoice_receipt';
            invoiceData?: PaidInvoiceReceiptEmailData;
            recipientEmail?: string;
            recipientName?: string;
            companyName?: string;
            portalUrl?: string;
            meta?: BillingNoticeMeta;
            channel?: 'email' | 'both' | 'in_app';
            subject?: string;
            message?: string;
            emailWebhookUrl?: string;
          };

          const results: Array<{
            channel: 'email' | 'in_app';
            delivered: boolean;
            providerName: string;
            messageId?: string;
            errorMessage?: string;
          }> = [];

          const channel = body.channel || 'both';
          const wantsEmail = channel === 'email' || channel === 'both';
          const wantsInApp = channel === 'in_app' || channel === 'both';

          if (wantsEmail) {
            const resendKey = env.RESEND_API_KEY || process.env.RESEND_API_KEY;
            const rawFrom = (
              env.EMAIL_FROM_ADDRESS ||
              process.env.EMAIL_FROM_ADDRESS ||
              'billing@optenary.in'
            ).trim();
            const fromAddr = rawFrom.includes('<') ? rawFrom : `Optenary Billing <${rawFrom}>`;
            const replyToAddr = rawFrom.includes('<')
              ? rawFrom.match(/<([^>]+)>/)?.[1] || 'billing@optenary.in'
              : rawFrom;

            if (!body.recipientEmail) {
              results.push({
                channel: 'email',
                delivered: false,
                providerName: 'resend',
                errorMessage: 'Client email address is empty.',
              });
            } else if (resendKey) {
              const resp = await fetch('https://api.resend.com/emails', {
                method: 'POST',
                headers: {
                  Authorization: `Bearer ${resendKey}`,
                  'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                  from: fromAddr,
                  to: [body.recipientEmail],
                  reply_to: replyToAddr,
                  subject: body.subject || 'Payment Reminder',
                  text: body.message || '',
                  html:
                    body.emailType === 'invoice_receipt' && body.invoiceData
                      ? renderPaidInvoiceReceiptEmailHtml(body.invoiceData)
                      : renderBillingNoticeEmailHtml({
                          subject: body.subject || 'Payment Reminder',
                          message: body.message || '',
                          recipientName: body.recipientName,
                          companyName: body.companyName,
                          portalUrl: body.portalUrl,
                          meta: body.meta,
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
            } else {
              results.push({
                channel: 'email',
                delivered: false,
                providerName: 'unconfigured',
                errorMessage: 'RESEND_API_KEY not found in .env.',
              });
            }
          }

          if (wantsInApp) {
            results.push({
              channel: 'in_app',
              delivered: true,
              providerName: 'optenary_portal',
            });
          }

          res.statusCode = 200;
          res.setHeader('Content-Type', 'application/json');
          res.end(
            JSON.stringify({
              results,
              anyDelivered: results.some((r) => r.delivered),
              allDelivered: results.every((r) => r.delivered),
            })
          );
        } catch (error) {
          res.statusCode = 500;
          res.setHeader('Content-Type', 'application/json');
          res.end(
            JSON.stringify({
              error: error instanceof Error ? error.message : 'Local Resend reminder error.',
            })
          );
        }
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
    plugins: [react(), localReminderApiPlugin(env)],
  };
});

