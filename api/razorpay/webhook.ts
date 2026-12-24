import type { ApiRequest, ApiResponse } from '../_lib/supabaseAdmin.js';
import {
  getSupabaseAdmin,
  readRawBody,
  verifyHmacSha256,
} from '../_lib/supabaseAdmin.js';

export const config = {
  api: {
    bodyParser: false,
  },
};

interface RazorpayWebhookPayload {
  event?: string;
  payload?: {
    payment?: {
      entity?: {
        id?: string;
        order_id?: string;
        amount?: number;
        currency?: string;
        status?: string;
        method?: string;
        notes?: Record<string, string>;
      };
    };
  };
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!webhookSecret) {
    res.status(503).json({ error: 'RAZORPAY_WEBHOOK_SECRET is not configured.' });
    return;
  }

  try {
    const rawBody = await readRawBody(req);
    const signatureHeader = req.headers['x-razorpay-signature'];
    const signature = Array.isArray(signatureHeader) ? signatureHeader[0] : signatureHeader || '';

    if (!verifyHmacSha256(rawBody, signature, webhookSecret)) {
      res.status(401).json({ error: 'Invalid webhook signature.' });
      return;
    }

    const parsed = JSON.parse(rawBody) as RazorpayWebhookPayload;
    const eventName = parsed.event || 'unknown';
    const paymentEntity = parsed.payload?.payment?.entity;
    const eventIdHeader = req.headers['x-razorpay-event-id'];
    const eventId =
      (Array.isArray(eventIdHeader) ? eventIdHeader[0] : eventIdHeader) ||
      `${eventName}_${paymentEntity?.id || Date.now()}`;

    const admin = getSupabaseAdmin();
    if (!admin) {
      res.status(200).json({ received: true, persisted: false });
      return;
    }

    // Deduplicate webhook events using unique event_id
    const { data: existingEvent } = await admin
      .from('payment_events')
      .select('id')
      .eq('event_id', eventId)
      .maybeSingle();

    if (existingEvent) {
      res.status(200).json({ received: true, duplicate: true });
      return;
    }

    let targetInvoiceId = paymentEntity?.notes?.invoice_id || null;
    if (!targetInvoiceId && paymentEntity?.order_id) {
      const { data: inv } = await admin
        .from('invoices')
        .select('id')
        .eq('razorpay_order_id', paymentEntity.order_id)
        .maybeSingle();
      targetInvoiceId = inv?.id || null;
    }

    await admin.from('payment_events').insert({
      event_id: eventId,
      provider: 'razorpay',
      event_type: eventName,
      razorpay_order_id: paymentEntity?.order_id || null,
      razorpay_payment_id: paymentEntity?.id || null,
      invoice_id: targetInvoiceId,
      signature_verified: true,
      payload: parsed,
    });

    if (
      (eventName === 'payment.captured' || eventName === 'order.paid') &&
      paymentEntity?.id &&
      targetInvoiceId
    ) {
      const amount = Number((paymentEntity.amount || 0) / 100);
      const currency = paymentEntity.currency === 'USD' ? 'USD' : 'INR';

      await admin.rpc('record_payment_atomic', {
        p_invoice_id: targetInvoiceId,
        p_amount: amount,
        p_currency: currency,
        p_payment_method: 'razorpay',
        p_is_manual: false,
        p_payment_date: new Date().toISOString(),
        p_transaction_reference: paymentEntity.id,
        p_notes: `Razorpay Webhook Verified (${paymentEntity.method || eventName})`,
        p_proof_url: null,
        p_razorpay_order_id: paymentEntity.order_id || null,
        p_razorpay_payment_id: paymentEntity.id,
        p_razorpay_signature: signature,
        p_idempotency_key: `rzp_${paymentEntity.id}`,
        p_recorded_by: 'Razorpay Webhook',
      });
    }

    res.status(200).json({ received: true, event: eventName, invoiceId: targetInvoiceId });
  } catch (error) {
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Webhook processing failed.',
    });
  }
}
