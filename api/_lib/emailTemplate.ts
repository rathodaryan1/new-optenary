export type EmailBadgeTone = 'purple' | 'amber' | 'red' | 'emerald';

export interface BillingNoticeMeta {
  badgeLabel?: string;
  badgeTone?: EmailBadgeTone;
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

export interface BillingEmailNoticeParams {
  subject: string;
  message: string;
  recipientName?: string;
  companyName?: string;
  portalUrl?: string;
  meta?: BillingNoticeMeta;
}

export interface PaidInvoiceLineItem {
  description: string;
  quantity: number;
  unitPriceFormatted: string;
  totalFormatted: string;
}

export interface PaidInvoiceReceiptEmailData {
  invoiceNumber: string;
  receiptNumber?: string;
  issuedDate: string;
  paymentDate: string;
  paymentMethod: string;
  transactionRef?: string;
  billingCycle?: string;
  planName?: string;
  clientName: string;
  companyName: string;
  clientEmail?: string;
  clientAddress?: string;
  clientGstin?: string;
  items: PaidInvoiceLineItem[];
  subtotalFormatted: string;
  taxLabel?: string;
  taxFormatted?: string;
  totalPaidFormatted: string;
  balanceDueFormatted: string;
  notes?: string;
  portalUrl?: string;
  companyPhone?: string;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getBadgeColors(tone: EmailBadgeTone = 'purple'): {
  bg: string;
  text: string;
  border: string;
} {
  if (tone === 'red') {
    return { bg: 'rgba(239,68,68,0.16)', text: '#FCA5A5', border: 'rgba(239,68,68,0.35)' };
  }
  if (tone === 'amber') {
    return { bg: 'rgba(245,158,11,0.16)', text: '#FCD34D', border: 'rgba(245,158,11,0.35)' };
  }
  if (tone === 'emerald') {
    return { bg: 'rgba(16,185,129,0.16)', text: '#6EE7B7', border: 'rgba(16,185,129,0.35)' };
  }
  return { bg: 'rgba(139,92,246,0.2)', text: '#DDD6FE', border: 'rgba(139,92,246,0.45)' };
}

export function normalizePublicPortalUrl(inputUrl?: string): string {
  const trimmed = (inputUrl || '').trim();
  if (!trimmed || /localhost|127\.0\.0\.1/i.test(trimmed)) {
    return 'https://optenary.in/portal';
  }
  return trimmed;
}

export function renderBillingNoticeEmailHtml(params: BillingEmailNoticeParams): string {
  const safeSubject = escapeHtml(params.subject || 'Optenary Billing Notice');
  const safeMessage = escapeHtml(params.message || '').replace(/\n/g, '<br />');
  const displayAccount = escapeHtml(params.companyName || params.recipientName || 'Valued Client');
  const salutationName = escapeHtml(params.recipientName || params.companyName || 'Team');
  const portalUrl = normalizePublicPortalUrl(params.portalUrl);
  const safePortalUrl = escapeHtml(portalUrl);

  const meta = params.meta || {};
  const badgeLabel = escapeHtml(meta.badgeLabel || 'BILLING NOTICE');
  const badge = getBadgeColors(meta.badgeTone);

  const summaryRows: Array<{ label: string; value: string; highlight?: boolean }> = [
    { label: 'Client Account', value: displayAccount },
  ];

  if (meta.referenceValue) {
    summaryRows.push({
      label: escapeHtml(meta.referenceLabel || 'Reference'),
      value: escapeHtml(meta.referenceValue),
    });
  }
  if (meta.billingCycle) {
    summaryRows.push({ label: 'Billing Cycle', value: escapeHtml(meta.billingCycle) });
  }
  if (meta.dueDate) {
    summaryRows.push({ label: 'Due / Renewal Date', value: escapeHtml(meta.dueDate) });
  }
  if (meta.amountFormatted) {
    summaryRows.push({
      label: 'Amount Due',
      value: escapeHtml(meta.amountFormatted),
      highlight: true,
    });
  }

  const rowsHtml = summaryRows
    .map(
      (row, idx) => `
      <tr>
        <td style="padding:10px 16px;font-size:12px;color:#5C5872;font-weight:600;text-transform:uppercase;letter-spacing:0.05em;${
          idx < summaryRows.length - 1 ? 'border-bottom:1px solid #EAE6F6;' : ''
        }">${row.label}</td>
        <td style="padding:10px 16px;font-size:${row.highlight ? '16px' : '13px'};color:${
          row.highlight ? '#6D28D9' : '#151320'
        };font-weight:${row.highlight ? '800' : '600'};text-align:right;${
          idx < summaryRows.length - 1 ? 'border-bottom:1px solid #EAE6F6;' : ''
        }">${row.value}</td>
      </tr>`
    )
    .join('');

  const hasUpi = Boolean(meta.upiId || meta.upiQrUrl);
  const upiIdText = meta.upiId || 'aaryan.b.rathod99-1@okicici';
  const upiPayeeText = meta.upiPayeeName || 'Aryan Rathod';
  const qrImgUrl = meta.upiQrUrl || 'https://optenary.in/aryan-qr.jpeg';
  const upiLink =
    meta.upiDeepLink ||
    `upi://pay?pa=${encodeURIComponent(upiIdText)}&pn=${encodeURIComponent(upiPayeeText)}&cu=INR`;

  // HTTPS redirect page so Gmail/Apple Mail/Outlook never strip raw upi:// links
  const payParams = new URLSearchParams();
  payParams.set('pa', upiIdText);
  payParams.set('pn', upiPayeeText);
  const rawAmMatch = upiLink.match(/[?&]am=([^&]+)/i);
  if (rawAmMatch?.[1]) payParams.set('am', decodeURIComponent(rawAmMatch[1]));
  const rawTnMatch = upiLink.match(/[?&]tn=([^&]+)/i);
  if (rawTnMatch?.[1]) payParams.set('tn', decodeURIComponent(rawTnMatch[1]));
  if (params.companyName) payParams.set('client', params.companyName);
  const directUpiPageUrl = `https://optenary.in/pay-upi?${payParams.toString()}`;
  const payCtaLabel = meta.amountFormatted
    ? `Pay ${escapeHtml(meta.amountFormatted)} via UPI App &rarr;`
    : 'Pay Now via UPI App &rarr;';

  const upiSection = hasUpi
    ? `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-top:14px;background-color:#FFFFFF;border:1px solid #E5E0F5;border-radius:12px;overflow:hidden;">
         <tr>
           <td style="padding:14px;vertical-align:middle;width:154px;">
             <img src="${escapeHtml(qrImgUrl)}" alt="Scan & Pay via UPI QR (${escapeHtml(
        upiPayeeText
      )})" width="140" style="display:block;width:140px;height:auto;border-radius:10px;border:1px solid #EAE6F6;" />
           </td>
           <td style="padding:14px 16px 14px 4px;vertical-align:middle;">
             <div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;color:#6D28D9;margin-bottom:4px;">
               Scan &amp; Pay Instant via UPI QR
             </div>
             <div style="font-size:13px;font-weight:700;color:#151320;">${escapeHtml(
               upiPayeeText
             )}</div>
             <div style="font-size:12px;color:#4B4760;margin-top:2px;">
               UPI ID: <strong style="color:#151320;font-family:monospace;">${escapeHtml(
                 upiIdText
               )}</strong>
             </div>
             <div style="font-size:11px;color:#6E6A82;margin-top:4px;line-height:1.45;">
               Scan using Google Pay, PhonePe, Paytm, BHIM, or any UPI app.
             </div>
             <div style="margin-top:10px;">
               <a href="${escapeHtml(
                 directUpiPageUrl
               )}" style="display:inline-block;padding:8px 14px;border-radius:8px;background-color:#151320;color:#FFFFFF;text-decoration:none;font-size:11px;font-weight:700;">
                 Open UPI App &amp; Pay &rarr;
               </a>
             </div>
           </td>
         </tr>
       </table>`
    : '';

  const phonePart = meta.supportPhone ? ` &nbsp;·&nbsp; ${escapeHtml(meta.supportPhone)}` : '';

  return `
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${safeSubject}</title>
  </head>
  <body style="margin:0;padding:32px 16px;background-color:#F4F2FA;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#151320;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:620px;margin:0 auto;">
      <tr>
        <td>
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#FFFFFF;border-radius:16px;overflow:hidden;border:1px solid #E3DEF4;box-shadow:0 10px 30px rgba(21,19,32,0.08);">
            <!-- Top Brand Header -->
            <tr>
              <td style="background-color:#0B0A14;background-image:linear-gradient(135deg,#0B0A14 0%,#17122B 100%);padding:28px 32px;border-bottom:3px solid #8B5CF6;">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                  <tr>
                    <td style="vertical-align:middle;">
                      <div style="font-size:20px;font-weight:900;letter-spacing:0.14em;color:#FFFFFF;line-height:1;">
                        OPTEN<span style="color:#A855F7;">A</span>RY<sup style="font-size:10px;color:#A5A3B5;font-weight:600;">®</sup>
                      </div>
                      <div style="margin-top:5px;font-size:10px;letter-spacing:0.22em;color:#A5A3B5;text-transform:uppercase;">
                        Where Technology Evolves
                      </div>
                    </td>
                    <td style="vertical-align:middle;text-align:right;">
                      <span style="display:inline-block;padding:6px 12px;border-radius:999px;background-color:${badge.bg};border:1px solid ${badge.border};color:${badge.text};font-size:10px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;">
                        ${badgeLabel}
                      </span>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>

            <!-- Notice Headline & Body -->
            <tr>
              <td style="padding:32px 32px 24px;">
                <h1 style="margin:0 0 14px;font-size:22px;line-height:1.3;font-weight:800;color:#151320;">
                  ${safeSubject}
                </h1>
                <p style="margin:0 0 12px;font-size:14px;line-height:1.65;color:#2E2B3F;font-weight:600;">
                  Dear ${salutationName},
                </p>
                <p style="margin:0 0 24px;font-size:14px;line-height:1.7;color:#4B4760;">
                  ${safeMessage}
                </p>

                <!-- Structured Account / Billing Summary -->
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#F8F6FC;border:1px solid #E5E0F5;border-radius:12px;overflow:hidden;margin-bottom:26px;">
                  ${rowsHtml}
                </table>

                <!-- Primary Action CTAs -->
                <table role="presentation" cellspacing="0" cellpadding="0" style="margin-bottom:20px;">
                  <tr>
                    ${
                      hasUpi
                        ? `<td style="border-radius:10px;background-color:#7C3AED;background-image:linear-gradient(135deg,#8B5CF6 0%,#7C3AED 100%);">
                             <a href="${escapeHtml(
                               directUpiPageUrl
                             )}" style="display:inline-block;padding:14px 26px;font-size:14px;font-weight:700;color:#FFFFFF;text-decoration:none;letter-spacing:0.02em;">
                               ${payCtaLabel}
                             </a>
                           </td>
                           <td style="width:12px;"></td>
                           <td style="border-radius:10px;border:1px solid #D8D1EE;background-color:#F8F6FC;">
                             <a href="${safePortalUrl}" style="display:inline-block;padding:13px 20px;font-size:13px;font-weight:700;color:#151320;text-decoration:none;">
                               Open Client Portal
                             </a>
                           </td>`
                        : `<td style="border-radius:10px;background-color:#7C3AED;background-image:linear-gradient(135deg,#8B5CF6 0%,#7C3AED 100%);">
                             <a href="${safePortalUrl}" style="display:inline-block;padding:14px 28px;font-size:14px;font-weight:700;color:#FFFFFF;text-decoration:none;letter-spacing:0.02em;">
                               Open Client Portal &amp; Pay Online &rarr;
                             </a>
                           </td>`
                    }
                  </tr>
                </table>

                <p style="margin:0;font-size:12px;line-height:1.6;color:#6E6A82;">
                  Portal link: <a href="${safePortalUrl}" style="color:#6D28D9;text-decoration:underline;">${safePortalUrl}</a>
                </p>
              </td>
            </tr>

            <!-- Payment & Support Info Strip -->
            <tr>
              <td style="padding:20px 32px;background-color:#FAF9FD;border-top:1px solid #ECE8F7;">
                <div style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;color:#5C5872;margin-bottom:6px;">
                  Payment &amp; Billing Desk
                </div>
                <div style="font-size:12px;line-height:1.6;color:#4B4760;">
                  Pay online inside your portal via UPI, Credit/Debit Card, or NetBanking (official payment receipt generated automatically upon confirmation).
                </div>
                ${upiSection}
                <div style="margin-top:8px;font-size:12px;color:#4B4760;">
                  Need assistance? Reply to <a href="mailto:billing@optenary.in" style="color:#6D28D9;font-weight:600;text-decoration:none;">billing@optenary.in</a>${phonePart}
                </div>
              </td>
            </tr>

            <!-- Footer -->
            <tr>
              <td style="padding:18px 32px;background-color:#F4F2FA;border-top:1px solid #E5E0F5;font-size:11px;color:#6E6A82;line-height:1.5;">
                <strong>Optenary</strong> &middot; Digital Engineering &amp; Software Solutions<br />
                Automated billing notice from <strong>billing@optenary.in</strong> &middot; <a href="https://optenary.in" style="color:#6D28D9;text-decoration:none;">https://optenary.in</a>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`.trim();
}

export function renderPaidInvoiceReceiptEmailHtml(data: PaidInvoiceReceiptEmailData): string {
  const portalUrl = normalizePublicPortalUrl(data.portalUrl);
  const safePortalUrl = escapeHtml(portalUrl);
  const safeInvoiceNo = escapeHtml(data.invoiceNumber);
  const safeReceiptNo = escapeHtml(data.receiptNumber || `RCPT-${data.invoiceNumber}`);
  const safeCompany = escapeHtml(data.companyName || data.clientName || 'Valued Client');
  const safeClientName = escapeHtml(data.clientName || data.companyName || 'Team');
  const safeMethod = escapeHtml((data.paymentMethod || 'CASH').toUpperCase().replace('_', ' '));
  const safeDate = escapeHtml(data.paymentDate || data.issuedDate);
  const safeRef = data.transactionRef ? escapeHtml(data.transactionRef) : '';
  const safeCycle = data.billingCycle ? escapeHtml(data.billingCycle.toUpperCase().replace('_', '-')) : '';
  const isSettled = data.balanceDueFormatted.replace(/[^\d.]/g, '') === '0.00' || data.balanceDueFormatted.replace(/[^\d.]/g, '') === '0';
  const badgeText = isSettled ? 'PAID IN FULL' : 'PAYMENT RECEIVED';
  const badgeBg = isSettled ? 'rgba(16,185,129,0.2)' : 'rgba(245,158,11,0.2)';
  const badgeBorder = isSettled ? 'rgba(16,185,129,0.45)' : 'rgba(245,158,11,0.45)';
  const badgeColor = isSettled ? '#6EE7B7' : '#FCD34D';

  const itemsHtml = (data.items || [])
    .map(
      (item, idx) => `
      <tr>
        <td style="padding:11px 14px;font-size:13px;color:#151320;font-weight:600;border-bottom:1px solid #EAE6F6;">
          ${idx + 1}. ${escapeHtml(item.description)}
        </td>
        <td style="padding:11px 10px;font-size:13px;color:#4B4760;text-align:center;border-bottom:1px solid #EAE6F6;">
          ${item.quantity}
        </td>
        <td style="padding:11px 10px;font-size:13px;color:#4B4760;text-align:right;border-bottom:1px solid #EAE6F6;">
          ${escapeHtml(item.unitPriceFormatted)}
        </td>
        <td style="padding:11px 14px;font-size:13px;color:#151320;font-weight:700;text-align:right;border-bottom:1px solid #EAE6F6;">
          ${escapeHtml(item.totalFormatted)}
        </td>
      </tr>`
    )
    .join('');

  return `
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Paid Invoice &amp; Receipt — ${safeInvoiceNo}</title>
  </head>
  <body style="margin:0;padding:32px 16px;background-color:#F4F2FA;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#151320;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:640px;margin:0 auto;">
      <tr>
        <td>
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#FFFFFF;border-radius:16px;overflow:hidden;border:1px solid #E3DEF4;box-shadow:0 10px 30px rgba(21,19,32,0.08);">
            <!-- Top Brand Header -->
            <tr>
              <td style="background-color:#0B0A14;background-image:linear-gradient(135deg,#0B0A14 0%,#17122B 100%);padding:28px 32px;border-bottom:3px solid #10B981;">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                  <tr>
                    <td style="vertical-align:middle;">
                      <div style="font-size:20px;font-weight:900;letter-spacing:0.14em;color:#FFFFFF;line-height:1;">
                        OPTEN<span style="color:#A855F7;">A</span>RY<sup style="font-size:10px;color:#A5A3B5;font-weight:600;">®</sup>
                      </div>
                      <div style="margin-top:5px;font-size:10px;letter-spacing:0.22em;color:#A5A3B5;text-transform:uppercase;">
                        Official Invoice &amp; Payment Receipt
                      </div>
                    </td>
                    <td style="vertical-align:middle;text-align:right;">
                      <span style="display:inline-block;padding:6px 12px;border-radius:999px;background-color:${badgeBg};border:1px solid ${badgeBorder};color:${badgeColor};font-size:10px;font-weight:800;letter-spacing:0.12em;text-transform:uppercase;">
                        ${badgeText}
                      </span>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>

            <!-- Confirmation Intro -->
            <tr>
              <td style="padding:28px 32px 20px;">
                <h1 style="margin:0 0 10px;font-size:22px;line-height:1.3;font-weight:800;color:#151320;">
                  Thank you — Payment Received
                </h1>
                <p style="margin:0;font-size:14px;line-height:1.65;color:#4B4760;">
                  Dear <strong style="color:#151320;">${safeClientName}</strong>, we have received your payment of <strong style="color:#059669;">${escapeHtml(data.totalPaidFormatted)}</strong> via <strong>${safeMethod}</strong> for <strong>${safeCompany}</strong>. This email serves as your official invoice and payment receipt. All follow-up payment reminders for this billing cycle have been stopped.
                </p>
              </td>
            </tr>

            <!-- Invoice / Payment Meta Grid -->
            <tr>
              <td style="padding:0 32px 22px;">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#F8F6FC;border:1px solid #E5E0F5;border-radius:12px;overflow:hidden;">
                  <tr>
                    <td style="padding:14px 16px;width:50%;vertical-align:top;border-right:1px solid #E5E0F5;border-bottom:1px solid #E5E0F5;">
                      <div style="font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;color:#6E6A82;">Invoice Number</div>
                      <div style="margin-top:3px;font-size:14px;font-weight:800;color:#151320;font-family:monospace;">${safeInvoiceNo}</div>
                    </td>
                    <td style="padding:14px 16px;width:50%;vertical-align:top;border-bottom:1px solid #E5E0F5;">
                      <div style="font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;color:#6E6A82;">Receipt Number</div>
                      <div style="margin-top:3px;font-size:14px;font-weight:800;color:#6D28D9;font-family:monospace;">${safeReceiptNo}</div>
                    </td>
                  </tr>
                  <tr>
                    <td style="padding:14px 16px;vertical-align:top;border-right:1px solid #E5E0F5;border-bottom:1px solid #E5E0F5;">
                      <div style="font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;color:#6E6A82;">Payment Date</div>
                      <div style="margin-top:3px;font-size:13px;font-weight:700;color:#151320;">${safeDate}</div>
                    </td>
                    <td style="padding:14px 16px;vertical-align:top;border-bottom:1px solid #E5E0F5;">
                      <div style="font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;color:#6E6A82;">Payment Method</div>
                      <div style="margin-top:3px;font-size:13px;font-weight:700;color:#059669;">${safeMethod}${safeRef ? ` &middot; Ref: ${safeRef}` : ''}</div>
                    </td>
                  </tr>
                  <tr>
                    <td style="padding:14px 16px;vertical-align:top;border-right:1px solid #E5E0F5;">
                      <div style="font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;color:#6E6A82;">Billed To</div>
                      <div style="margin-top:3px;font-size:13px;font-weight:700;color:#151320;">${safeCompany}</div>
                      ${data.clientEmail ? `<div style="font-size:11px;color:#5C5872;">${escapeHtml(data.clientEmail)}</div>` : ''}
                      ${data.clientGstin ? `<div style="font-size:11px;color:#5C5872;">GSTIN: ${escapeHtml(data.clientGstin)}</div>` : ''}
                    </td>
                    <td style="padding:14px 16px;vertical-align:top;">
                      <div style="font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;color:#6E6A82;">Issued By</div>
                      <div style="margin-top:3px;font-size:13px;font-weight:700;color:#151320;">Optenary</div>
                      <div style="font-size:11px;color:#5C5872;">billing@optenary.in${safeCycle ? ` &middot; ${safeCycle}` : ''}</div>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>

            <!-- Line Items Table -->
            <tr>
              <td style="padding:0 32px 22px;">
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border:1px solid #E5E0F5;border-radius:12px;overflow:hidden;">
                  <thead>
                    <tr style="background-color:#F4F2FA;">
                      <th style="padding:10px 14px;text-align:left;font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;color:#5C5872;border-bottom:1px solid #E5E0F5;">Description</th>
                      <th style="padding:10px 10px;text-align:center;font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;color:#5C5872;border-bottom:1px solid #E5E0F5;">Qty</th>
                      <th style="padding:10px 10px;text-align:right;font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;color:#5C5872;border-bottom:1px solid #E5E0F5;">Rate</th>
                      <th style="padding:10px 14px;text-align:right;font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;color:#5C5872;border-bottom:1px solid #E5E0F5;">Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${itemsHtml}
                  </tbody>
                </table>

                <!-- Totals -->
                <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-top:14px;">
                  <tr>
                    <td style="width:55%;"></td>
                    <td style="width:45%;">
                      <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                        <tr>
                          <td style="padding:5px 0;font-size:12px;color:#5C5872;">Subtotal</td>
                          <td style="padding:5px 0;font-size:12px;color:#151320;font-weight:600;text-align:right;">${escapeHtml(data.subtotalFormatted)}</td>
                        </tr>
                        ${
                          data.taxFormatted && data.taxLabel
                            ? `<tr>
                                 <td style="padding:5px 0;font-size:12px;color:#5C5872;">${escapeHtml(data.taxLabel)}</td>
                                 <td style="padding:5px 0;font-size:12px;color:#151320;font-weight:600;text-align:right;">${escapeHtml(data.taxFormatted)}</td>
                               </tr>`
                            : ''
                        }
                        <tr>
                          <td style="padding:8px 0 5px;font-size:14px;font-weight:800;color:#059669;border-top:2px solid #E5E0F5;">Amount Paid</td>
                          <td style="padding:8px 0 5px;font-size:16px;font-weight:800;color:#059669;text-align:right;border-top:2px solid #E5E0F5;">${escapeHtml(data.totalPaidFormatted)}</td>
                        </tr>
                        <tr>
                          <td style="padding:4px 0;font-size:12px;font-weight:700;color:#151320;">Balance Due</td>
                          <td style="padding:4px 0;font-size:12px;font-weight:700;color:#151320;text-align:right;">${escapeHtml(data.balanceDueFormatted)}</td>
                        </tr>
                      </table>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>

            <!-- Portal CTA -->
            <tr>
              <td style="padding:0 32px 28px;">
                ${data.notes ? `<div style="margin-bottom:18px;padding:12px 14px;border-radius:10px;background-color:#F8F6FC;border:1px solid #EAE6F6;font-size:12px;color:#4B4760;"><strong>Note:</strong> ${escapeHtml(data.notes)}</div>` : ''}
                <table role="presentation" cellspacing="0" cellpadding="0">
                  <tr>
                    <td style="border-radius:10px;background-color:#7C3AED;background-image:linear-gradient(135deg,#8B5CF6 0%,#7C3AED 100%);">
                      <a href="${safePortalUrl}" style="display:inline-block;padding:13px 24px;font-size:13px;font-weight:700;color:#FFFFFF;text-decoration:none;">
                        Open Client Portal &amp; Download PDF &rarr;
                      </a>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>

            <!-- Footer -->
            <tr>
              <td style="padding:18px 32px;background-color:#F4F2FA;border-top:1px solid #E5E0F5;font-size:11px;color:#6E6A82;line-height:1.5;">
                <strong>Optenary</strong> &middot; Official Computer-Generated Invoice &amp; Receipt<br />
                Issued by <strong>billing@optenary.in</strong>${data.companyPhone ? ` &middot; ${escapeHtml(data.companyPhone)}` : ''} &middot; <a href="https://optenary.in" style="color:#6D28D9;text-decoration:none;">https://optenary.in</a>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`.trim();
}
