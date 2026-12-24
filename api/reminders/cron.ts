import type { ApiRequest, ApiResponse } from '../_lib/supabaseAdmin.js';
import { getSupabaseAdmin, resolveRequestActor } from '../_lib/supabaseAdmin.js';
import { dispatchChannelMessages } from './send.js';

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'GET' && req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const cronSecret = process.env.CRON_SECRET;
  const authHeader = req.headers.authorization;
  const bearer = typeof authHeader === 'string' && authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';

  const actor = await resolveRequestActor(req);
  const authorizedByCron = Boolean(cronSecret && bearer === cronSecret);
  const authorizedByAdmin = actor.role === 'admin';

  if (cronSecret && !authorizedByCron && !authorizedByAdmin) {
    res.status(401).json({ error: 'Unauthorized cron execution.' });
    return;
  }

  const admin = getSupabaseAdmin();
  if (!admin) {
    res.status(200).json({
      processedReminders: 0,
      generatedInvoices: 0,
      note: 'SUPABASE_SERVICE_ROLE_KEY not configured on server; local client scheduler handles offline mode.',
    });
    return;
  }

  const todayIso = new Date().toISOString().split('T')[0];
  let generatedInvoices = 0;
  let processedReminders = 0;
  let deliveredCount = 0;

  try {
    // 1. Load company billing settings
    const { data: settings } = await admin
      .from('company_billing_settings')
      .select('*')
      .eq('singleton_key', 'default')
      .maybeSingle();

    // 2. Scan active maintenance contracts whose next_payment_date <= today and prepare due invoices
    const { data: dueContracts } = await admin
      .from('maintenance_contracts')
      .select('*, clients(*)')
      .eq('status', 'active')
      .eq('auto_generate_invoice', true)
      .lte('next_payment_date', todayIso);

    for (const contract of dueContracts || []) {
      const { data: existingUnpaid } = await admin
        .from('invoices')
        .select('id')
        .eq('contract_id', contract.id)
        .in('status', ['unpaid', 'sent', 'partially_paid', 'overdue'])
        .limit(1);

      if (existingUnpaid && existingUnpaid.length > 0) {
        await admin
          .from('maintenance_contracts')
          .update({ status: 'payment_due', updated_at: new Date().toISOString() })
          .eq('id', contract.id);
        continue;
      }

      const invNumber = `${settings?.invoice_prefix || 'OPT-INV'}-${todayIso.replace(/-/g, '')}-${Math.floor(100 + Math.random() * 900)}`;
      const isGst = Boolean(settings?.is_gst_registered && settings?.default_gst_mode !== 'none');
      const gstRate = isGst ? Number(settings?.default_gst_rate || 0) : 0;
      const baseAmount = Number(contract.monthly_price || 0);
      const gstAmount = Number(((baseAmount * gstRate) / 100).toFixed(2));
      const totalAmount = Number((baseAmount + gstAmount).toFixed(2));

      const { data: createdInv } = await admin
        .from('invoices')
        .insert({
          invoice_number: invNumber,
          client_id: contract.client_id,
          project_id: contract.project_id,
          contract_id: contract.id,
          invoice_type: isGst ? 'gst' : 'non_gst',
          category: 'maintenance',
          title: `${contract.contract_name} (${contract.billing_frequency})`,
          invoice_date: todayIso,
          due_date: contract.next_payment_date || todayIso,
          currency: contract.currency || 'INR',
          subtotal: baseAmount,
          taxable_amount: baseAmount,
          gst_mode: isGst ? settings?.default_gst_mode || 'cgst_sgst' : 'none',
          gst_rate: gstRate,
          cgst_amount: isGst && settings?.default_gst_mode === 'cgst_sgst' ? gstAmount / 2 : 0,
          sgst_amount: isGst && settings?.default_gst_mode === 'cgst_sgst' ? gstAmount / 2 : 0,
          igst_amount: isGst && settings?.default_gst_mode === 'igst' ? gstAmount : 0,
          total_amount: totalAmount,
          balance_due: totalAmount,
          status: 'unpaid',
          is_gst_invoice: isGst,
        })
        .select('*')
        .single();

      if (createdInv) {
        generatedInvoices += 1;
        await admin.from('maintenance_contracts').update({ status: 'payment_due' }).eq('id', contract.id);
        await admin.from('client_notifications').insert([
          {
            target_role: 'admin',
            client_id: contract.client_id,
            title: `Maintenance Invoice Generated: ${invNumber}`,
            description: `${contract.contract_name} is due for ${contract.clients?.company || 'Client'}.`,
            type: 'maintenance_due',
            link: '/admin/invoices',
          },
          {
            target_role: 'client',
            client_id: contract.client_id,
            title: `New Maintenance Invoice: ${invNumber}`,
            description: `Invoice ${invNumber} for ${contract.currency} ${totalAmount} is ready for payment.`,
            type: 'new_invoice',
            link: '/portal',
          },
        ]);
      }
    }

    // 3. Process due scheduled reminders and cancel reminders for paid/cancelled invoices
    const { data: scheduled } = await admin
      .from('payment_reminders')
      .select('*, invoices(*), clients(*)')
      .eq('status', 'scheduled')
      .lte('scheduled_for', todayIso);

    for (const rem of scheduled || []) {
      const inv = rem.invoices;
      const client = rem.clients;
      if (!inv || inv.status === 'paid' || inv.status === 'cancelled') {
        await admin
          .from('payment_reminders')
          .update({ status: 'cancelled', notes: 'Auto-stopped: Invoice settled/cancelled.' })
          .eq('id', rem.id);
        continue;
      }

      const isOverdue = Number(rem.schedule_offset_days || 0) > 0 || inv.status === 'overdue';
      const subject = isOverdue
        ? `Overdue Payment Notice — ${inv.invoice_number}`
        : `Payment Due Notice — ${inv.invoice_number} (Due ${inv.due_date})`;
      const amountFormatted = `${inv.currency === 'USD' ? '$' : '₹'}${Number(inv.balance_due || 0).toLocaleString('en-IN', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}`;
      const message = isOverdue
        ? `This is a formal notice that invoice ${inv.invoice_number} (${inv.title}) with an outstanding balance of ${amountFormatted} was due on ${inv.due_date}. Please complete payment at your earliest convenience via the Optenary Client Portal.`
        : `This is a courtesy billing notice that invoice ${inv.invoice_number} (${inv.title}) for ${amountFormatted} is due on ${inv.due_date}. You can inspect the invoice breakdown and pay online via your Optenary Client Portal.`;

      const dispatchResults = await dispatchChannelMessages({
        invoiceId: inv.id,
        contractId: rem.contract_id,
        reminderId: rem.id,
        clientId: rem.client_id,
        recipientEmail: client?.email,
        recipientName: client?.name,
        companyName: client?.company,
        portalUrl: 'https://optenary.in/portal',
        meta: {
          badgeLabel: isOverdue ? 'OVERDUE NOTICE' : 'PAYMENT DUE',
          badgeTone: isOverdue ? 'red' : 'amber',
          referenceLabel: 'Invoice Number',
          referenceValue: `${inv.invoice_number} — ${inv.title}`,
          amountFormatted,
          dueDate: inv.due_date,
          billingCycle: String(inv.category || 'INVOICE').toUpperCase(),
          upiId: settings?.upi_id || 'aaryan.b.rathod99-1@okicici',
          upiPayeeName: settings?.upi_payee_name || 'Aryan Rathod',
          upiQrUrl: 'https://optenary.in/aryan-qr.jpeg',
          upiDeepLink: `upi://pay?pa=${encodeURIComponent(
            settings?.upi_id || 'aaryan.b.rathod99-1@okicici'
          )}&pn=${encodeURIComponent(settings?.upi_payee_name || 'Aryan Rathod')}&am=${Number(
            inv.balance_due || 0
          )}&cu=INR&tn=${encodeURIComponent(`Optenary ${inv.invoice_number}`)}`,
          supportPhone: settings?.company_phone || undefined,
        },
        channel: 'both',
        subject,
        message,
        emailWebhookUrl: settings?.email_webhook_url,
      });

      const ok = dispatchResults.some((r) => r.channel !== 'in_app' && r.delivered);
      processedReminders += 1;
      if (ok) deliveredCount += 1;

      await admin
        .from('payment_reminders')
        .update({ status: ok ? 'sent' : 'failed', updated_at: new Date().toISOString() })
        .eq('id', rem.id);
    }

    // 4. Daily (every 1 day) repeat reminder for ANY unpaid/overdue maintenance contract
    // Stops automatically as soon as payment is collected (Cash/UPI/Razorpay) or reminders paused
    const oneDayAgoIso = new Date(Date.now() - 23 * 60 * 60 * 1000).toISOString();
    const { data: unpaidContracts } = await admin
      .from('maintenance_contracts')
      .select('*, clients(*)')
      .eq('auto_remind_email', true)
      .not('status', 'in', '(paused,cancelled,expired)')
      .or(`status.in.(payment_due,overdue),next_payment_date.lte.${todayIso}`);

    for (const contract of unpaidContracts || []) {
      const client = contract.clients;
      if (!client?.email) continue;

      // Check if an invoice for this contract is already unpaid/overdue (or skip if paid)
      const { data: linkedInvs } = await admin
        .from('invoices')
        .select('*')
        .eq('contract_id', contract.id)
        .order('created_at', { ascending: false })
        .limit(1);

      const latestInv = linkedInvs?.[0];
      if (latestInv && (latestInv.status === 'paid' || latestInv.status === 'cancelled')) {
        // Paid/settled for this cycle — ensure contract is active and skip reminders
        if (contract.status === 'payment_due' || contract.status === 'overdue') {
          await admin
            .from('maintenance_contracts')
            .update({ status: 'active', updated_at: new Date().toISOString() })
            .eq('id', contract.id);
        }
        continue;
      }

      // Skip if a reminder email was already sent within the last ~24 hours
      const { data: recentLogs } = await admin
        .from('payment_reminder_logs')
        .select('id, sent_at')
        .eq('contract_id', contract.id)
        .eq('channel', 'email')
        .gte('sent_at', oneDayAgoIso)
        .limit(1);

      if (recentLogs && recentLogs.length > 0) continue;

      const amtNum = latestInv ? Number(latestInv.balance_due || 0) : Number(contract.monthly_price || 0);
      if (amtNum <= 0) continue;

      const cur = latestInv?.currency || contract.currency || 'INR';
      const amountFormatted = `${cur === 'USD' ? '$' : '₹'}${amtNum.toLocaleString('en-IN', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}`;
      const dueDateStr = latestInv?.due_date || contract.next_payment_date || todayIso;
      const isOverdue = dueDateStr < todayIso || contract.status === 'overdue';
      const refLabel = latestInv ? 'Invoice Number' : 'Maintenance Plan';
      const refValue = latestInv
        ? `${latestInv.invoice_number} — ${latestInv.title}`
        : contract.contract_name;

      const subject = isOverdue
        ? `Daily Reminder: Maintenance Payment Overdue — ${amountFormatted}`
        : `Maintenance Payment Due Reminder — ${amountFormatted}`;
      const message = `This is your daily follow-up reminder that your Optenary maintenance payment (${refValue}) for ${amountFormatted} due on ${dueDateStr} is still pending. Please tap the button below to pay instantly via any UPI app (Google Pay, PhonePe, Paytm) or reply to billing@optenary.in once paid. Reminders stop automatically as soon as payment is received.`;

      const upiIdVal = settings?.upi_id || 'aaryan.b.rathod99-1@okicici';
      const payeeVal = settings?.upi_payee_name || 'Aryan Rathod';
      const txNote = latestInv
        ? `Optenary ${latestInv.invoice_number}`
        : `Optenary Maintenance - ${contract.contract_name}`;

      const dispatchResults = await dispatchChannelMessages({
        invoiceId: latestInv?.id,
        contractId: contract.id,
        clientId: contract.client_id,
        recipientEmail: client.email,
        recipientName: client.name,
        companyName: client.company,
        portalUrl: 'https://optenary.in/portal',
        meta: {
          badgeLabel: isOverdue ? 'OVERDUE REMINDER' : 'DAILY REMINDER',
          badgeTone: isOverdue ? 'red' : 'amber',
          referenceLabel: refLabel,
          referenceValue: refValue,
          amountFormatted,
          dueDate: dueDateStr,
          billingCycle: String(contract.billing_frequency || 'MONTHLY').replace('_', '-').toUpperCase(),
          upiId: upiIdVal,
          upiPayeeName: payeeVal,
          upiQrUrl: 'https://optenary.in/aryan-qr.jpeg',
          upiDeepLink: `upi://pay?pa=${encodeURIComponent(upiIdVal)}&pn=${encodeURIComponent(
            payeeVal
          )}&am=${amtNum}&cu=INR&tn=${encodeURIComponent(txNote)}`,
          supportPhone: settings?.company_phone || undefined,
        },
        channel: 'both',
        subject,
        message,
        emailWebhookUrl: settings?.email_webhook_url,
      });

      const ok = dispatchResults.some((r) => r.channel !== 'in_app' && r.delivered);
      processedReminders += 1;
      if (ok) deliveredCount += 1;
    }

    res.status(200).json({
      date: todayIso,
      generatedInvoices,
      processedReminders,
      deliveredCount,
    });
  } catch (error) {
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Cron execution failed.',
    });
  }
}
