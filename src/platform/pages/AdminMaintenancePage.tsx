import { useMemo, useState } from 'react';
import {
  Banknote,
  BellRing,
  CalendarClock,
  CheckCircle2,
  Edit2,
  FileCheck2,
  PauseCircle,
  PlayCircle,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import PlatformLayout from '../components/PlatformLayout';
import { usePlatform } from '../platformContext';
import type {
  BillingFrequency,
  CurrencyCode,
  MaintenanceContractStatus,
  MaintenancePlan,
  MaintenanceServiceItem,
  PaymentMethod,
} from '../types';
import { formatMoney, getEffectiveContractStatus } from '../utils/billingHelpers';

export default function AdminMaintenancePage() {
  const {
    clients,
    projects,
    invoices,
    payments,
    maintenancePlans,
    billingSettings,
    addMaintenancePlan,
    updateMaintenancePlan,
    deleteMaintenancePlan,
    generateInvoiceFromPlan,
    recordManualPayment,
    sendClientReminder,
  } = usePlatform();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | MaintenanceContractStatus>('all');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [notifyingPlanId, setNotifyingPlanId] = useState<string | null>(null);

  // Quick Collect Payment Modal (Cash / UPI / Bank) -> Stops Reminders Automatically
  const [collectingPlan, setCollectingPlan] = useState<MaintenancePlan | null>(null);
  const [collectMethod, setCollectMethod] = useState<PaymentMethod>('cash');
  const [collectAmount, setCollectAmount] = useState('');
  const [collectDate, setCollectDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [collectRef, setCollectRef] = useState('');
  const [collectNotes, setCollectNotes] = useState('');
  const [collectingSaving, setCollectingSaving] = useState(false);

  const openCollectModal = (plan: MaintenancePlan) => {
    const linkedInv = invoices.find(
      (i) =>
        i.maintenancePlanId === plan.id &&
        i.status !== 'paid' &&
        i.status !== 'cancelled'
    );
    setCollectingPlan(plan);
    setCollectMethod('cash');
    setCollectAmount(String(linkedInv ? linkedInv.balanceDue : plan.amount));
    setCollectDate(new Date().toISOString().split('T')[0]);
    setCollectRef('');
    setCollectNotes('');
  };

  const handleConfirmCollected = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!collectingPlan) return;
    const amt = Number(collectAmount);
    if (!Number.isFinite(amt) || amt <= 0) {
      setFeedback('Enter a valid positive amount collected.');
      return;
    }

    setCollectingSaving(true);
    try {
      let targetInv = invoices.find(
        (i) =>
          i.maintenancePlanId === collectingPlan.id &&
          i.status !== 'paid' &&
          i.status !== 'cancelled'
      );

      if (!targetInv) {
        const created = await generateInvoiceFromPlan(collectingPlan.id, false);
        if (!created) {
          setFeedback('Could not create maintenance invoice for this payment.');
          return;
        }
        targetInv = created;
      }

      const payment = await recordManualPayment({
        invoiceId: targetInv.id,
        amount: amt,
        method: collectMethod,
        paymentDate: collectDate,
        transactionRef: collectRef.trim() || undefined,
        notes:
          collectNotes.trim() ||
          `Maintenance collected via ${collectMethod.toUpperCase()} — reminders stopped automatically.`,
      });

      if (payment) {
        const client = clients.find((c) => c.id === collectingPlan.clientId);
        const remaining = Math.max(0, (targetInv.totalAmount || collectingPlan.amount) - ((targetInv.paidAmount || 0) + amt));
        const receiptCode = `OPT-RCPT-${targetInv.invoiceNumber.replace(/^OPT-INV-?/i, '')}`;
        let emailNote = '';

        if (client?.email) {
          try {
            const resp = await fetch('/api/reminders/send', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                emailType: 'invoice_receipt',
                invoiceId: targetInv.id,
                contractId: collectingPlan.id,
                clientId: collectingPlan.clientId,
                recipientEmail: client.email,
                recipientName: client.name,
                companyName: collectingPlan.companyName,
                portalUrl: 'https://optenary.in/portal',
                channel: 'both',
                subject: `Invoice & Payment Receipt — ${targetInv.invoiceNumber} (Paid via ${collectMethod.toUpperCase()})`,
                message: `Thank you! We received ${formatMoney(amt, collectingPlan.currency)} via ${collectMethod.toUpperCase()} for ${collectingPlan.planName} (${targetInv.invoiceNumber}). All reminders for this cycle are now stopped.`,
                invoiceData: {
                  invoiceNumber: targetInv.invoiceNumber,
                  receiptNumber: receiptCode,
                  issuedDate: targetInv.issuedDate,
                  paymentDate: collectDate,
                  paymentMethod: collectMethod,
                  transactionRef: collectRef.trim() || undefined,
                  billingCycle: collectingPlan.billingCycle,
                  planName: collectingPlan.planName,
                  clientName: client.name,
                  companyName: collectingPlan.companyName,
                  clientEmail: client.email,
                  clientGstin: client.gstin || undefined,
                  items: (targetInv.items && targetInv.items.length > 0
                    ? targetInv.items
                    : [
                        {
                          id: '1',
                          description: collectingPlan.planName,
                          quantity: 1,
                          unitPrice: collectingPlan.amount,
                          discountAmount: 0,
                          taxRate: 0,
                          lineTotal: collectingPlan.amount,
                        },
                      ]
                  ).map((it) => ({
                    description: it.description,
                    quantity: it.quantity,
                    unitPriceFormatted: formatMoney(it.unitPrice, collectingPlan.currency),
                    totalFormatted: formatMoney(it.lineTotal, collectingPlan.currency),
                  })),
                  subtotalFormatted: formatMoney(targetInv.amount || collectingPlan.amount, collectingPlan.currency),
                  taxLabel:
                    targetInv.isGstInvoice && targetInv.taxAmount > 0
                      ? `GST (${targetInv.taxPercent}%)`
                      : undefined,
                  taxFormatted:
                    targetInv.isGstInvoice && targetInv.taxAmount > 0
                      ? formatMoney(targetInv.taxAmount, collectingPlan.currency)
                      : undefined,
                  totalPaidFormatted: formatMoney(amt, collectingPlan.currency),
                  balanceDueFormatted: formatMoney(remaining, collectingPlan.currency),
                  notes:
                    collectNotes.trim() ||
                    `Collected via ${collectMethod.toUpperCase()}. Automated follow-up reminders stopped.`,
                  portalUrl: 'https://optenary.in/portal',
                  companyPhone: billingSettings.companyPhone || undefined,
                },
              }),
            });
            if (resp.ok) {
              const json = (await resp.json()) as {
                results?: Array<{ channel: string; delivered: boolean; errorMessage?: string }>;
              };
              const emailRes = json.results?.find((r) => r.channel === 'email');
              emailNote = emailRes?.delivered
                ? ` Official Paid Invoice emailed to ${client.email} from billing@optenary.in.`
                : ` (Invoice saved locally; email error: ${emailRes?.errorMessage || 'Check Resend'})`;
            }
          } catch {
            emailNote = ' (Invoice saved locally; unable to reach email API.)';
          }
        }

        setFeedback(
          `Collected ${formatMoney(amt, collectingPlan.currency)} via ${collectMethod.toUpperCase()} for ${
            collectingPlan.companyName
          }. Reminders stopped automatically.${emailNote}`
        );
      }
      setCollectingPlan(null);
    } finally {
      setCollectingSaving(false);
    }
  };

  // Modal State
  const [showModal, setShowModal] = useState(false);
  const [editingPlan, setEditingPlan] = useState<MaintenancePlan | null>(null);

  const [clientId, setClientId] = useState(clients[0]?.id || '');
  const [projectId, setProjectId] = useState('');
  const [planName, setPlanName] = useState('');
  const [planDescription, setPlanDescription] = useState('');
  const [amount, setAmount] = useState('12000');
  const [currency, setCurrency] = useState<CurrencyCode>('INR');
  const [billingCycle, setBillingCycle] = useState<BillingFrequency>('monthly');
  const [customDays, setCustomDays] = useState('45');
  const [startDate, setStartDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [endDate, setEndDate] = useState('');
  const [nextDueDate, setNextDueDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [renewalDate, setRenewalDate] = useState('');
  const [gracePeriodDays, setGracePeriodDays] = useState('5');
  const [servicesText, setServicesText] = useState(
    'Uptime & Security Monitoring\nCloud Server Backups\nMonthly Dependency & Patch Updates'
  );
  const [autoGenerateInvoice, setAutoGenerateInvoice] = useState(true);
  const [autoRemindEmail, setAutoRemindEmail] = useState(true);
  const [autoRemindWhatsApp, setAutoRemindWhatsApp] = useState(true);
  const [notes, setNotes] = useState('');

  const enrichedContracts = useMemo(
    () =>
      maintenancePlans.map((m) => ({
        ...m,
        effectiveStatus: getEffectiveContractStatus(m),
      })),
    [maintenancePlans]
  );

  const filteredContracts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return enrichedContracts.filter((c) => {
      if (statusFilter !== 'all' && c.effectiveStatus !== statusFilter) return false;
      if (!q) return true;
      return (
        c.planName.toLowerCase().includes(q) ||
        c.companyName.toLowerCase().includes(q) ||
        c.clientName.toLowerCase().includes(q)
      );
    });
  }, [enrichedContracts, statusFilter, search]);

  const openCreateModal = () => {
    setEditingPlan(null);
    setClientId(clients[0]?.id || '');
    setProjectId('');
    setPlanName('Production Maintenance & Security Plan');
    setPlanDescription('Full-stack uptime monitoring, backups, and minor feature support.');
    setAmount('12000');
    setCurrency('INR');
    setBillingCycle('monthly');
    setGracePeriodDays('5');
    setStartDate(new Date().toISOString().split('T')[0]);
    setNextDueDate(new Date().toISOString().split('T')[0]);
    setEndDate('');
    setRenewalDate('');
    setNotes('');
    setShowModal(true);
  };

  const openEditModal = (plan: MaintenancePlan) => {
    setEditingPlan(plan);
    setClientId(plan.clientId);
    setProjectId(plan.projectId || '');
    setPlanName(plan.planName);
    setPlanDescription(plan.planDescription || '');
    setAmount(String(plan.amount));
    setCurrency(plan.currency);
    setBillingCycle(plan.billingCycle);
    setCustomDays(String(plan.customIntervalDays || 30));
    setStartDate(plan.startDate);
    setEndDate(plan.endDate || '');
    setNextDueDate(plan.nextDueDate);
    setRenewalDate(plan.renewalDate || '');
    setGracePeriodDays(String(plan.gracePeriodDays ?? 5));
    setServicesText(
      (plan.includedServices || []).map((s) => s.serviceName).join('\n')
    );
    setAutoGenerateInvoice(plan.autoGenerateInvoice);
    setAutoRemindEmail(plan.autoRemindEmail);
    setAutoRemindWhatsApp(plan.autoRemindWhatsApp);
    setNotes(plan.notes || '');
    setShowModal(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const client = clients.find((c) => c.id === clientId);
    if (!client) {
      setFeedback('Create or select a client first under Clients.');
      return;
    }
    const project = projects.find((p) => p.id === projectId);
    const includedServices: MaintenanceServiceItem[] = servicesText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => ({
        id:
          typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
            ? crypto.randomUUID()
            : `svc-${Date.now()}-${Math.random().toString(16).slice(2)}`,
        serviceName: line,
        included: true,
      }));

    if (editingPlan) {
      updateMaintenancePlan(editingPlan.id, {
        clientId: client.id,
        clientName: client.name,
        companyName: client.company,
        projectId: project?.id,
        projectTitle: project?.title,
        planName: planName.trim(),
        planDescription: planDescription.trim(),
        amount: Math.max(0, Number(amount) || 0),
        currency,
        billingCycle,
        customIntervalDays: billingCycle === 'custom' ? Number(customDays) || 30 : undefined,
        startDate,
        endDate: endDate || undefined,
        nextDueDate,
        renewalDate: renewalDate || undefined,
        gracePeriodDays: Math.max(0, Number(gracePeriodDays) || 0),
        includedServices,
        autoGenerateInvoice,
        autoRemindEmail,
        autoRemindWhatsApp,
        notes: notes.trim() || undefined,
      });
      setFeedback(`Updated maintenance contract "${planName.trim()}".`);
    } else {
      addMaintenancePlan({
        clientId: client.id,
        clientName: client.name,
        companyName: client.company,
        projectId: project?.id,
        projectTitle: project?.title,
        planName: planName.trim(),
        planDescription: planDescription.trim(),
        amount: Math.max(0, Number(amount) || 0),
        currency,
        billingCycle,
        customIntervalDays: billingCycle === 'custom' ? Number(customDays) || 30 : undefined,
        startDate,
        endDate: endDate || undefined,
        nextDueDate,
        renewalDate: renewalDate || undefined,
        gracePeriodDays: Math.max(0, Number(gracePeriodDays) || 0),
        includedServices,
        autoGenerateInvoice,
        autoRemindEmail,
        autoRemindWhatsApp,
        status: 'active',
        notes: notes.trim() || undefined,
      });
      setFeedback(`Activated maintenance contract for ${client.company}.`);
    }

    setShowModal(false);
  };

  const badgeStyle = (st: MaintenanceContractStatus) => {
    if (st === 'active') return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30';
    if (st === 'payment_due' || st === 'expiring_soon')
      return 'bg-amber-500/15 text-amber-300 border-amber-500/30';
    if (st === 'overdue' || st === 'expired') return 'bg-red-500/15 text-red-300 border-red-500/30';
    return 'bg-white/10 text-white/55 border-white/10';
  };

  return (
    <PlatformLayout
      title="Maintenance Contracts"
      subtitle="Create & monitor recurring client maintenance agreements, SLA coverage, due dates & automated invoicing."
      actions={
        <button
          onClick={openCreateModal}
          className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#7C3AED] text-white text-xs font-bold flex items-center gap-1.5 shadow-[0_6px_20px_rgba(139,92,246,0.3)]"
        >
          <Plus className="w-4 h-4" />
          <span>New Contract</span>
        </button>
      }
    >
      {feedback && (
        <div className="p-3.5 rounded-2xl bg-[#8B5CF6]/15 border border-[#8B5CF6]/35 text-xs text-[#E9D5FF] flex items-center justify-between">
          <span>{feedback}</span>
          <button onClick={() => setFeedback(null)}><X className="w-4 h-4" /></button>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-nowrap overflow-x-auto pb-1 md:flex-wrap md:overflow-visible md:pb-0 gap-1.5 -mx-1 px-1">
          {(
            [
              'all',
              'active',
              'payment_due',
              'overdue',
              'expiring_soon',
              'expired',
              'paused',
              'cancelled',
            ] as const
          ).map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`shrink-0 whitespace-nowrap px-2.5 py-1.5 rounded-lg text-[10px] font-mono uppercase border transition-all ${
                statusFilter === st
                  ? 'bg-[#8B5CF6] border-[#8B5CF6] text-white font-bold'
                  : 'bg-[#110F1C] border-white/[0.08] text-white/55 hover:text-white'
              }`}
            >
              {st.replace('_', ' ')}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-64">
          <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-white/40" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search contract or client..."
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#110F1C] border border-white/[0.08] text-xs text-white"
          />
        </div>
      </div>

      {/* Contracts List */}
      {filteredContracts.length === 0 ? (
        <div className="p-12 rounded-2xl bg-[#110F1C] border border-white/[0.08] text-center space-y-3">
          <CalendarClock className="w-9 h-9 text-[#C4B5FD] mx-auto opacity-75" />
          <div className="text-sm font-bold text-white">No Maintenance Contracts Found</div>
          <p className="text-xs text-white/50 max-w-md mx-auto">
            Assign recurring monthly, quarterly, half-yearly, or yearly maintenance contracts so due invoices and reminders are prepared automatically.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {filteredContracts.map((plan) => {
            const linkedInvs = invoices.filter((i) => i.maintenancePlanId === plan.id);
            const unpaidInv = linkedInvs.find(
              (i) => i.status !== 'paid' && i.status !== 'cancelled'
            );
            const latestPaidInv = linkedInvs
              .filter((i) => i.status === 'paid')
              .sort((a, b) => (b.issuedDate || '').localeCompare(a.issuedDate || ''))[0];
            const linkedInvIds = new Set(linkedInvs.map((i) => i.id));
            const latestPayment = payments
              .filter((p) => linkedInvIds.has(p.invoiceId))
              .sort((a, b) => (b.paymentDate || '').localeCompare(a.paymentDate || ''))[0];
            const isPaidCycle =
              !unpaidInv &&
              Boolean(latestPaidInv || latestPayment) &&
              plan.effectiveStatus !== 'overdue' &&
              plan.effectiveStatus !== 'payment_due';

            return (
            <div
              key={plan.id}
              className={`p-5 rounded-2xl bg-[#110F1C] border transition-all space-y-4 ${
                isPaidCycle
                  ? 'border-emerald-500/35 shadow-[0_0_24px_rgba(16,185,129,0.06)]'
                  : 'border-white/[0.08] hover:border-[#8B5CF6]/40'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    {isPaidCycle && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-mono uppercase font-extrabold bg-emerald-500/20 text-emerald-300 border border-emerald-500/45">
                        <CheckCircle2 className="w-3 h-3" />
                        PAID
                      </span>
                    )}
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-mono uppercase border ${badgeStyle(
                        plan.effectiveStatus
                      )}`}
                    >
                      {plan.effectiveStatus.replace('_', ' ')}
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-mono uppercase bg-white/[0.06] text-white/75">
                      {plan.billingCycle.replace('_', ' ')}
                    </span>
                    <span className="text-[10px] font-mono text-white/45">
                      Grace: {plan.gracePeriodDays}d
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-white mt-2">{plan.planName}</h3>
                  <div className="text-xs text-[#C4B5FD]">
                    {plan.companyName} ({plan.clientName})
                    {plan.projectTitle ? ` · ${plan.projectTitle}` : ''}
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <div className="text-xl font-extrabold text-white whitespace-nowrap">
                    {formatMoney(plan.amount, plan.currency)}
                  </div>
                  <div className="text-[11px] font-mono text-white/50 whitespace-nowrap">
                    Next Pay: {plan.nextDueDate}
                  </div>
                  {plan.renewalDate && (
                    <div className="text-[10px] font-mono text-white/40 whitespace-nowrap">
                      Renewal: {plan.renewalDate}
                    </div>
                  )}
                </div>
              </div>

              {isPaidCycle && (latestPayment || latestPaidInv) && (
                <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/25 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 text-emerald-200 font-semibold">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>
                      Paid{' '}
                      {formatMoney(
                        latestPayment?.amount ?? latestPaidInv?.totalAmount ?? plan.amount,
                        latestPayment?.currency ?? plan.currency
                      )}{' '}
                      via {(latestPayment?.paymentMethod || 'CASH').toUpperCase().replace('_', ' ')}
                    </span>
                  </div>
                  <span className="text-[10px] font-mono text-emerald-300/80 whitespace-nowrap">
                    {(latestPayment?.paymentDate || latestPaidInv?.issuedDate || '').split('T')[0]}
                    {latestPaidInv?.invoiceNumber ? ` · ${latestPaidInv.invoiceNumber}` : ''} · Reminders Stopped
                  </span>
                </div>
              )}

              {plan.planDescription && (
                <p className="text-xs text-white/65 leading-relaxed">{plan.planDescription}</p>
              )}

              {plan.includedServices && plan.includedServices.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {plan.includedServices.map((svc) => (
                    <span
                      key={svc.id}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white/[0.04] border border-white/[0.07] text-[11px] text-white/75"
                    >
                      <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                      {svc.serviceName}
                    </span>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-white/[0.06] text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    onClick={() => openCollectModal(plan)}
                    className={
                      isPaidCycle
                        ? 'px-3.5 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-emerald-300 font-bold flex items-center gap-1.5'
                        : 'px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#08120C] font-extrabold flex items-center gap-1.5 shadow-[0_6px_18px_rgba(16,185,129,0.28)]'
                    }
                  >
                    <Banknote className="w-3.5 h-3.5" />
                    <span>{isPaidCycle ? 'Paid · Collect Next Cycle' : 'Collect Cash / UPI'}</span>
                  </button>

                  <button
                    onClick={async () => {
                      const inv = await generateInvoiceFromPlan(plan.id, true);
                      if (inv) {
                        setFeedback(
                          `Prepared maintenance invoice ${inv.invoiceNumber} for ${plan.companyName} and notified client.`
                        );
                      }
                    }}
                    className="px-3.5 py-2 rounded-xl bg-[#8B5CF6] hover:bg-[#7C3AED] text-white font-bold flex items-center gap-1.5"
                  >
                    <FileCheck2 className="w-3.5 h-3.5" />
                    <span>Prepare Invoice</span>
                  </button>

                  <button
                    onClick={async () => {
                      setNotifyingPlanId(plan.id);
                      try {
                        const linkedInv = invoices.find(
                          (i) =>
                            i.maintenancePlanId === plan.id &&
                            i.status !== 'paid' &&
                            i.status !== 'cancelled'
                        );
                        const log = await sendClientReminder({
                          clientId: plan.clientId,
                          maintenancePlanId: plan.id,
                          invoiceId: linkedInv?.id,
                          channel: 'both',
                          templateType:
                            plan.effectiveStatus === 'overdue' ? 'overdue' : 'maintenance_renewal',
                          launchBrowserFallback: false,
                        });
                        if (log) {
                          setFeedback(
                            `${log.status.toUpperCase()}: ${
                              log.providerNote ||
                              `Maintenance payment notice + UPI QR sent to ${plan.companyName}.`
                            }`
                          );
                        }
                      } finally {
                        setNotifyingPlanId(null);
                      }
                    }}
                    disabled={notifyingPlanId === plan.id}
                    className="px-3.5 py-2 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/35 text-amber-200 font-bold flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <BellRing className="w-3.5 h-3.5" />
                    <span>
                      {notifyingPlanId === plan.id ? 'Sending Email...' : 'Notify (Email + QR)'}
                    </span>
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => openEditModal(plan)}
                    className="p-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.08] text-white/75"
                    title="Edit Contract"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() =>
                      updateMaintenancePlan(plan.id, {
                        status: plan.status === 'paused' ? 'active' : 'paused',
                      })
                    }
                    className="p-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.08] text-white/75"
                    title={plan.status === 'paused' ? 'Resume' : 'Pause'}
                  >
                    {plan.status === 'paused' ? (
                      <PlayCircle className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <PauseCircle className="w-3.5 h-3.5 text-amber-300" />
                    )}
                  </button>
                  <button
                    onClick={() => deleteMaintenancePlan(plan.id)}
                    className="p-2 rounded-xl bg-white/[0.05] hover:bg-red-500/20 border border-white/[0.08] text-white/55 hover:text-red-400"
                    title="Delete Contract"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
            );
          })}
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmit}
            className="w-full max-w-2xl bg-[#110F1C] border border-white/[0.14] rounded-2xl p-6 space-y-4 max-h-[92vh] overflow-y-auto text-xs"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">
                {editingPlan ? 'Edit Maintenance Contract' : 'Create Maintenance Contract'}
              </h3>
              <button type="button" onClick={() => setShowModal(false)}><X className="w-4 h-4 text-white/60" /></button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] font-mono uppercase text-white/50 block mb-1">Client</label>
                <select required value={clientId} onChange={(e) => setClientId(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-white">
                  {clients.length === 0 && <option value="">No clients available</option>}
                  {clients.map((c) => <option key={c.id} value={c.id}>{c.company} ({c.name})</option>)}
                </select>
              </div>
              <div>
                <label className="text-[10px] font-mono uppercase text-white/50 block mb-1">Project (Optional)</label>
                <select value={projectId} onChange={(e) => setProjectId(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-white">
                  <option value="">None</option>
                  {projects.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
                </select>
              </div>
            </div>

            <div>
              <label className="text-[10px] font-mono uppercase text-white/50 block mb-1">Contract Name</label>
              <input required value={planName} onChange={(e) => setPlanName(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-white" />
            </div>

            <div>
              <label className="text-[10px] font-mono uppercase text-white/50 block mb-1">Plan Description</label>
              <input value={planDescription} onChange={(e) => setPlanDescription(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-white" />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="text-[10px] font-mono uppercase text-white/50 block mb-1">Amount</label>
                <input required type="number" min={0} value={amount} onChange={(e) => setAmount(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-white" />
              </div>
              <div>
                <label className="text-[10px] font-mono uppercase text-white/50 block mb-1">Currency</label>
                <select value={currency} onChange={(e) => setCurrency(e.target.value as CurrencyCode)} className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-white">
                  <option value="INR">INR</option>
                  <option value="USD">USD</option>
                </select>
              </div>
              <div>
                <label className="text-[10px] font-mono uppercase text-white/50 block mb-1">Billing Frequency</label>
                <select value={billingCycle} onChange={(e) => setBillingCycle(e.target.value as BillingFrequency)} className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-white">
                  <option value="monthly">Monthly</option>
                  <option value="quarterly">Quarterly</option>
                  <option value="half_yearly">Half-Yearly</option>
                  <option value="yearly">Yearly</option>
                  <option value="one_time">One-Time</option>
                  <option value="custom">Custom Days</option>
                </select>
              </div>
              <div>
                <label className="text-[10px] font-mono uppercase text-white/50 block mb-1">Grace Period (Days)</label>
                <input type="number" min={0} value={gracePeriodDays} onChange={(e) => setGracePeriodDays(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-white" />
              </div>
            </div>

            {billingCycle === 'custom' && (
              <div>
                <label className="text-[10px] font-mono uppercase text-white/50 block mb-1">Custom Interval (Days)</label>
                <input type="number" min={1} value={customDays} onChange={(e) => setCustomDays(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-white" />
              </div>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="text-[10px] font-mono uppercase text-white/50 block mb-1">Start Date</label>
                <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-white" />
              </div>
              <div>
                <label className="text-[10px] font-mono uppercase text-white/50 block mb-1">Next Payment Date</label>
                <input required type="date" value={nextDueDate} onChange={(e) => setNextDueDate(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-white" />
              </div>
              <div>
                <label className="text-[10px] font-mono uppercase text-white/50 block mb-1">Renewal Date</label>
                <input type="date" value={renewalDate} onChange={(e) => setRenewalDate(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-white" />
              </div>
              <div>
                <label className="text-[10px] font-mono uppercase text-white/50 block mb-1">End Date (Opt)</label>
                <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-white" />
              </div>
            </div>

            <div>
              <label className="text-[10px] font-mono uppercase text-white/50 block mb-1">Included Services (One per line)</label>
              <textarea rows={3} value={servicesText} onChange={(e) => setServicesText(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-white" />
            </div>

            <div className="flex flex-wrap gap-4">
              <label className="flex items-center gap-2 text-white/80 cursor-pointer">
                <input type="checkbox" checked={autoGenerateInvoice} onChange={(e) => setAutoGenerateInvoice(e.target.checked)} className="accent-[#8B5CF6]" />
                <span>Auto-prepare invoice when due</span>
              </label>
              <label className="flex items-center gap-2 text-white/80 cursor-pointer">
                <input type="checkbox" checked={autoRemindEmail} onChange={(e) => setAutoRemindEmail(e.target.checked)} className="accent-[#8B5CF6]" />
                <span>Automated Email reminders</span>
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 rounded-xl bg-white/[0.06] text-white/70">Cancel</button>
              <button type="submit" className="px-5 py-2 rounded-xl bg-[#8B5CF6] text-white font-bold">
                {editingPlan ? 'Save Contract' : 'Activate Contract'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Collect Cash / UPI Maintenance Payment Modal (Stops Daily Reminders) */}
      {collectingPlan && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleConfirmCollected}
            className="w-full max-w-md bg-[#110F1C] border border-emerald-500/35 rounded-2xl p-6 space-y-4 shadow-2xl text-xs max-h-[92vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between pb-3 border-b border-white/[0.08]">
              <div className="flex items-center gap-2">
                <Banknote className="w-4 h-4 text-emerald-400" />
                <h3 className="text-base font-bold text-white">Collect Maintenance Payment</h3>
              </div>
              <button
                type="button"
                onClick={() => setCollectingPlan(null)}
                className="p-1 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] text-white/60"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 rounded-xl bg-white/[0.03] border border-white/[0.07]">
              <div className="font-bold text-white">{collectingPlan.companyName}</div>
              <div className="text-[11px] text-[#C4B5FD] mt-0.5">{collectingPlan.planName}</div>
              <div className="text-[10px] font-mono text-white/50 mt-1">
                Cycle Amount: {formatMoney(collectingPlan.amount, collectingPlan.currency)} · Due {collectingPlan.nextDueDate}
              </div>
            </div>

            <div>
              <label className="text-[10px] font-mono uppercase text-white/55 block mb-2">
                Payment Method Collected
              </label>
              <div className="grid grid-cols-2 gap-2 mb-2">
                {(['cash', 'upi'] as PaymentMethod[]).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setCollectMethod(m)}
                    className={`py-2.5 rounded-xl font-bold uppercase tracking-wider border transition-all ${
                      collectMethod === m
                        ? 'bg-emerald-500 border-emerald-400 text-[#08120C]'
                        : 'bg-white/[0.04] border-white/[0.1] text-white/75 hover:bg-white/[0.08]'
                    }`}
                  >
                    {m === 'cash' ? 'Cash Collected' : 'UPI Received'}
                  </button>
                ))}
              </div>
              <select
                value={collectMethod}
                onChange={(e) => setCollectMethod(e.target.value as PaymentMethod)}
                className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-white"
              >
                <option value="cash">Cash</option>
                <option value="upi">UPI</option>
                <option value="bank_transfer">Bank Transfer</option>
                <option value="neft">NEFT</option>
                <option value="imps">IMPS</option>
                <option value="cheque">Cheque</option>
                <option value="other">Other</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] font-mono uppercase text-white/55 block mb-1">
                  Amount ({collectingPlan.currency})
                </label>
                <input
                  type="number"
                  required
                  min="1"
                  step="0.01"
                  value={collectAmount}
                  onChange={(e) => setCollectAmount(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-white font-mono"
                />
              </div>
              <div>
                <label className="text-[10px] font-mono uppercase text-white/55 block mb-1">
                  Collection Date
                </label>
                <input
                  type="date"
                  required
                  value={collectDate}
                  onChange={(e) => setCollectDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-white"
                />
              </div>
            </div>

            <div>
              <label className="text-[10px] font-mono uppercase text-white/55 block mb-1">
                {collectMethod === 'upi' ? 'UPI UTR / Transaction Ref (Optional)' : 'Receipt / Reference Note (Optional)'}
              </label>
              <input
                value={collectRef}
                onChange={(e) => setCollectRef(e.target.value)}
                placeholder={collectMethod === 'upi' ? 'e.g. 435891204812' : 'e.g. Collected in person'}
                className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-white"
              />
            </div>

            <p className="text-[11px] text-emerald-300/90 bg-emerald-500/10 border border-emerald-500/25 rounded-xl p-2.5 leading-relaxed">
              Confirming marks the maintenance paid, generates an official receipt, advances the next due date, and <strong>immediately stops daily reminder emails</strong>.
            </p>

            <div className="flex justify-end gap-2 pt-2 border-t border-white/[0.08]">
              <button
                type="button"
                onClick={() => setCollectingPlan(null)}
                className="px-4 py-2 rounded-xl bg-white/[0.06] text-white/70"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={collectingSaving}
                className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-[#08120C] font-extrabold"
              >
                {collectingSaving ? 'Recording...' : `Confirm ${collectMethod.toUpperCase()} & Stop Reminders`}
              </button>
            </div>
          </form>
        </div>
      )}
    </PlatformLayout>
  );
}
