import { Buffer } from 'node:buffer';
import type { ApiRequest, ApiResponse } from '../_lib/supabaseAdmin.js';
import {
  getSupabaseAdmin,
  parseJsonBody,
  resolveRequestActor,
  verifyHmacSha256,
} from '../_lib/supabaseAdmin.js';

interface VerifyPaymentBody {
  invoiceId?: string;
  razorpay_order_id?: string;
  razorpay_payment_id?: string;
  razorpay_signature?: string;
}

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const keyId = process.env.RAZORPAY_KEY_ID || process.env.VITE_RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;

  if (!keyId || !keySecret) {
    res.status(503).json({
      error: 'Razorpay verification secrets are missing on the server.',
      code: 'RAZORPAY_NOT_CONFIGURED',
    });
    return;
  }

  try {
    const body = await parseJsonBody<VerifyPaymentBody>(req);
    const { invoiceId, razorpay_order_id, razorpay_payment_id, razorpay_signature } = body;

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      res.status(400).json({
        error: 'Missing required Razorpay payment parameters (order_id, payment_id, signature).',
      });
      return;
    }

    const signatureValid = verifyHmacSha256(
      `${razorpay_order_id}|${razorpay_payment_id}`,
      razorpay_signature,
      keySecret
    );

    if (!signatureValid) {
      res.status(400).json({ error: 'Invalid Razorpay payment signature.' });
      return;
    }

    // Independently fetch payment status & amount from Razorpay API
    const authToken = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
    const rzpPaymentRes = await fetch(
      `https://api.razorpay.com/v1/payments/${encodeURIComponent(razorpay_payment_id)}`,
      {
        headers: {
          Authorization: `Basic ${authToken}`,
        },
      }
    );

    const rzpPayment = (await rzpPaymentRes.json()) as {
      id?: string;
      order_id?: string;
      amount?: number;
      currency?: string;
      status?: string;
      method?: string;
      notes?: Record<string, string>;
      error?: { description?: string };
    };

    if (!rzpPaymentRes.ok || !rzpPayment.id) {
      res.status(502).json({
        error: rzpPayment.error?.description || 'Failed to verify payment details with Razorpay API.',
      });
      return;
    }

    if (rzpPayment.order_id !== razorpay_order_id) {
      res.status(400).json({ error: 'Razorpay order ID mismatch detected.' });
      return;
    }

    if (rzpPayment.status !== 'captured' && rzpPayment.status !== 'authorized') {
      res.status(400).json({
        error: `Razorpay payment status is "${rzpPayment.status}", expected captured.`,
      });
      return;
    }

    const verifiedAmount = Number((rzpPayment.amount || 0) / 100);
    const verifiedCurrency = rzpPayment.currency === 'USD' ? 'USD' : 'INR';
    const targetInvoiceId = invoiceId || rzpPayment.notes?.invoice_id || '';
    const admin = getSupabaseAdmin();
    const actor = await resolveRequestActor(req);

    let dbResult: Record<string, unknown> | null = null;
    if (admin && targetInvoiceId) {
      const { data: rpcData, error: rpcErr } = await admin.rpc('record_payment_atomic', {
        p_invoice_id: targetInvoiceId,
        p_amount: verifiedAmount,
        p_currency: verifiedCurrency,
        p_payment_method: 'razorpay',
        p_is_manual: false,
        p_payment_date: new Date().toISOString(),
        p_transaction_reference: razorpay_payment_id,
        p_notes: `Verified Razorpay Checkout (${rzpPayment.method || 'online'})`,
        p_proof_url: null,
        p_razorpay_order_id: razorpay_order_id,
        p_razorpay_payment_id: razorpay_payment_id,
        p_razorpay_signature: razorpay_signature,
        p_idempotency_key: `rzp_${razorpay_payment_id}`,
        p_recorded_by: actor.email || 'Razorpay Checkout',
      });

      if (rpcErr) {
        res.status(500).json({ error: rpcErr.message });
        return;
      }

      dbResult = (rpcData as Record<string, unknown>) || null;

      await admin.from('payment_events').upsert(
        {
          event_id: `verify_${razorpay_payment_id}`,
          provider: 'razorpay',
          event_type: 'payment.verified',
          razorpay_order_id,
          razorpay_payment_id,
          invoice_id: targetInvoiceId,
          signature_verified: true,
          payload: rzpPayment,
        },
        { onConflict: 'event_id' }
      );
    }

    res.status(200).json({
      verified: true,
      paymentId: razorpay_payment_id,
      orderId: razorpay_order_id,
      amount: verifiedAmount,
      currency: verifiedCurrency,
      method: rzpPayment.method || 'razorpay',
      dbResult,
    });
  } catch (error) {
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Unexpected verification failure.',
    });
  }
}
