import { Buffer } from 'node:buffer';
import type { ApiRequest, ApiResponse } from '../_lib/supabaseAdmin.js';
import { getSupabaseAdmin, parseJsonBody, resolveRequestActor } from '../_lib/supabaseAdmin.js';

interface CreateOrderBody {
  invoiceId?: string;
  invoiceNumber?: string;
  amount?: number;
  currency?: 'INR' | 'USD';
  clientId?: string;
  description?: string;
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
      error:
        'Razorpay server credentials (RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET) are not configured on the server.',
      code: 'RAZORPAY_NOT_CONFIGURED',
    });
    return;
  }

  try {
    const body = await parseJsonBody<CreateOrderBody>(req);
    const actor = await resolveRequestActor(req);
    const admin = getSupabaseAdmin();

    let authoritativeAmount = Number(body.amount || 0);
    let authoritativeCurrency: 'INR' | 'USD' = body.currency === 'USD' ? 'USD' : 'INR';
    let authoritativeReceipt = body.invoiceNumber || `OPT-${Date.now()}`;
    let invoiceId = body.invoiceId || '';

    // If Supabase service role is configured, verify invoice & balance directly from PostgreSQL
    if (admin && invoiceId) {
      const { data: invoice, error: invError } = await admin
        .from('invoices')
        .select('id, invoice_number, client_id, currency, balance_due, total_amount, status')
        .eq('id', invoiceId)
        .maybeSingle();

      if (invError || !invoice) {
        res.status(404).json({ error: 'Invoice record not found in database.' });
        return;
      }

      if (actor.role === 'client' && actor.clientId && invoice.client_id !== actor.clientId) {
        res.status(403).json({ error: 'Forbidden: invoice belongs to another client account.' });
        return;
      }

      if (invoice.status === 'paid' || invoice.status === 'cancelled') {
        res.status(400).json({ error: `Invoice is already ${invoice.status}.` });
        return;
      }

      authoritativeAmount = Number(invoice.balance_due ?? invoice.total_amount ?? 0);
      authoritativeCurrency = invoice.currency === 'USD' ? 'USD' : 'INR';
      authoritativeReceipt = invoice.invoice_number;
      invoiceId = invoice.id;
    }

    if (!Number.isFinite(authoritativeAmount) || authoritativeAmount <= 0) {
      res.status(400).json({ error: 'Valid positive payable balance is required.' });
      return;
    }

    const amountInSubunits = Math.round(authoritativeAmount * 100);
    const authToken = Buffer.from(`${keyId}:${keySecret}`).toString('base64');

    const rzpResponse = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${authToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: amountInSubunits,
        currency: authoritativeCurrency,
        receipt: authoritativeReceipt.slice(0, 40),
        notes: {
          invoice_id: invoiceId,
          invoice_number: authoritativeReceipt,
          client_id: body.clientId || actor.clientId || '',
        },
      }),
    });

    const rzpJson = (await rzpResponse.json()) as {
      id?: string;
      amount?: number;
      currency?: string;
      error?: { description?: string };
    };

    if (!rzpResponse.ok || !rzpJson.id) {
      res.status(rzpResponse.status || 502).json({
        error: rzpJson.error?.description || 'Failed to create Razorpay order.',
      });
      return;
    }

    if (admin && invoiceId) {
      await admin
        .from('invoices')
        .update({ razorpay_order_id: rzpJson.id, updated_at: new Date().toISOString() })
        .eq('id', invoiceId);

      await admin.from('payment_events').upsert(
        {
          event_id: `order_created_${rzpJson.id}`,
          provider: 'razorpay',
          event_type: 'order.created',
          razorpay_order_id: rzpJson.id,
          invoice_id: invoiceId,
          signature_verified: true,
          payload: rzpJson,
        },
        { onConflict: 'event_id' }
      );
    }

    res.status(200).json({
      orderId: rzpJson.id,
      amount: rzpJson.amount || amountInSubunits,
      currency: rzpJson.currency || authoritativeCurrency,
      keyId,
      mode: keyId.startsWith('rzp_live_') ? 'live' : 'test',
      invoiceNumber: authoritativeReceipt,
    });
  } catch (error) {
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Unexpected server error creating order.',
    });
  }
}
