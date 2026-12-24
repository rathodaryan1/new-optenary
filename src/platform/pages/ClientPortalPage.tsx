import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  CalendarClock,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  Download,
  ExternalLink,
  FileText,
  FolderKanban,
  LayoutDashboard,
  Mail,
  MessageSquare,
  Printer,
  QrCode,
  Receipt as ReceiptIcon,
  Send,
  Settings,
  ShieldCheck,
  Wallet,
  X,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';
import { usePlatform } from '../platformContext';
import PlatformLayout from '../components/PlatformLayout';
import MilestoneTracker from '../components/MilestoneTracker';
import type { CurrencyCode, Invoice } from '../types';
import {
  createRazorpayOrderApi,
  formatMoney,
  getEffectiveContractStatus,
  getEffectiveInvoiceStatus,
  loadRazorpayCheckoutScript,
  printInvoiceDocument,
  printReceiptDocument,
  verifyRazorpayPaymentApi,
} from '../utils/billingHelpers';

type PortalSection =
  | 'dashboard'
  | 'projects'
  | 'updates'
  | 'maintenance'
  | 'invoices'
  | 'payments'
  | 'receipts'
  | 'files'
  | 'messages'
  | 'profile';

interface RazorpayWindow extends Window {
  Razorpay?: new (options: Record<string, unknown>) => {
    open: () => void;
    on: (event: string, cb: (resp: unknown) => void) => void;
  };
}

export default function ClientPortalPage() {
  const { currentUser, role, updateCurrentUser } = useAuth();
  const {
    currentClientId,
    clients,
    projects,
    maintenancePlans,
    invoices,
    payments,
    receipts,
    notifications,
    clientMessages,
    billingSettings,
    updateMaintenancePlan,
    recordVerifiedRazorpayPayment,
    sendClientMessage,
    markNotificationRead,
  } = usePlatform();

  // Strict client isolation: when logged in as 'client', match only their linked clientId/email
  const effectiveClientId = useMemo(() => {
    if (role === 'client') {
      if (currentUser?.clientId) return currentUser.clientId;
      const emailMatch = clients.find(
        (c) => c.email.toLowerCase() === (currentUser?.email || '').toLowerCase()
      );
      return emailMatch?.id || '';
    }
    return currentClientId || clients[0]?.id || '';
  }, [role, currentUser, clients, currentClientId]);

  const client = useMemo(
    () => clients.find((c) => c.id === effectiveClientId) || null,
    [clients, effectiveClientId]
  );

  const clientProjects = useMemo(
    () => (effectiveClientId ? projects.filter((p) => p.clientId === effectiveClientId) : []),
    [projects, effectiveClientId]
  );
  const clientContracts = useMemo(
    () =>
      effectiveClientId
        ? maintenancePlans.filter((m) => m.clientId === effectiveClientId)
        : [],
    [maintenancePlans, effectiveClientId]
  );
  const clientInvoices = useMemo(
    () => (effectiveClientId ? invoices.filter((i) => i.clientId === effectiveClientId) : []),
    [invoices, effectiveClientId]
  );
  const clientPayments = useMemo(
    () => (effectiveClientId ? payments.filter((p) => p.clientId === effectiveClientId) : []),
    [payments, effectiveClientId]
  );
  const clientReceipts = useMemo(
    () => (effectiveClientId ? receipts.filter((r) => r.clientId === effectiveClientId) : []),
    [receipts, effectiveClientId]
  );
  const clientNotifications = useMemo(
    () =>
      notifications.filter(
        (n) => n.targetRole === 'client' && n.clientId === effectiveClientId
      ),
    [notifications, effectiveClientId]
  );
  const clientUpdates = useMemo(
    () =>
      clientProjects.flatMap((p) =>
        p.updates
          .filter(
            (u) =>
              u.isPublicToClient !== false &&
              u.visibility !== 'internal' &&
              u.status !== 'draft' &&
              u.status !== 'archived'
          )
          .map((u) => ({ ...u, projectTitle: p.title }))
      ),
    [clientProjects]
  );
  const clientFiles = useMemo(
    () => clientProjects.flatMap((p) => p.files.map((f) => ({ ...f, projectTitle: p.title }))),
    [clientProjects]
  );
  const scopedMessages = useMemo(
    () =>
      effectiveClientId
        ? clientMessages.filter((m) => m.clientId === effectiveClientId)
        : [],
    [clientMessages, effectiveClientId]
  );

  const pendingOrOverdue = useMemo(
    () =>
      clientInvoices.filter((inv) => {
        const eff = getEffectiveInvoiceStatus(inv);
        return eff === 'unpaid' || eff === 'sent' || eff === 'partially_paid' || eff === 'overdue';
      }),
    [clientInvoices]
  );

  const [section, setSection] = useState<PortalSection>('dashboard');
  const [payingInvoiceId, setPayingInvoiceId] = useState<string | null>(null);
  const [paymentFeedback, setPaymentFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  // Message composer
  const [msgSubject, setMsgSubject] = useState('');
  const [msgBody, setMsgBody] = useState('');

  // UPI QR Payment Modal
  const [upiModalTarget, setUpiModalTarget] = useState<{
    title: string;
    amount: number;
    currency: CurrencyCode;
    invoiceNumber?: string;
  } | null>(null);
  const [upiRefInput, setUpiRefInput] = useState('');
  const [copiedUpiId, setCopiedUpiId] = useState(false);

  const activeUpiId = billingSettings.upiId || 'aaryan.b.rathod99-1@okicici';
  const activeUpiPayee = billingSettings.upiPayeeName || 'Aryan Rathod';

  const handleCopyUpi = async () => {
    try {
      await navigator.clipboard.writeText(activeUpiId);
      setCopiedUpiId(true);
      setTimeout(() => setCopiedUpiId(false), 2500);
    } catch {
      // Clipboard blocked
    }
  };

  const handleSubmitUpiReference = (e: React.FormEvent) => {
    e.preventDefault();
    if (!effectiveClientId || !upiModalTarget || !upiRefInput.trim()) return;
    sendClientMessage({
      clientId: effectiveClientId,
      senderRole: 'client',
      senderName: client?.company || currentUser?.name || 'Client',
      subject: `UPI Payment Submitted: ${upiModalTarget.invoiceNumber || upiModalTarget.title}`,
      body: `Paid ${formatMoney(upiModalTarget.amount, upiModalTarget.currency)} via UPI QR (${activeUpiId}). UTR / Reference ID: ${upiRefInput.trim()}`,
    });
    setPaymentFeedback({
      type: 'success',
      text: `Payment reference (${upiRefInput.trim()}) submitted for verification! Your receipt will appear once verified.`,
    });
    setUpiRefInput('');
    setUpiModalTarget(null);
  };

  // Profile form
  const [profileName, setProfileName] = useState(currentUser?.name || client?.name || '');

  const handlePayWithRazorpay = async (inv: Invoice) => {
    setPayingInvoiceId(inv.id);
    setPaymentFeedback(null);
    try {
      const scriptLoaded = await loadRazorpayCheckoutScript();
      if (!scriptLoaded || !(window as RazorpayWindow).Razorpay) {
        throw new Error('Unable to load Razorpay Checkout SDK. Check your internet connection.');
      }

      const order = await createRazorpayOrderApi({
        invoiceId: inv.id,
        invoiceNumber: inv.invoiceNumber,
        amount: inv.balanceDue > 0 ? inv.balanceDue : inv.totalAmount,
        currency: inv.currency,
        clientId: inv.clientId,
      });

      const RazorpayCtor = (window as RazorpayWindow).Razorpay!;
      const rzp = new RazorpayCtor({
        key: order.keyId,
        amount: order.amount,
        currency: order.currency,
        name: billingSettings.companyName || 'Optenary',
        description: `${inv.invoiceNumber} — ${inv.title}`,
        order_id: order.orderId,
        prefill: {
          name: inv.clientName,
          email: inv.clientEmail,
          contact: inv.clientPhone,
        },
        theme: { color: '#8B5CF6' },
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          try {
            const verified = await verifyRazorpayPaymentApi({
              invoiceId: inv.id,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });

            await recordVerifiedRazorpayPayment({
              invoiceId: inv.id,
              amount: verified.amount,
              currency: verified.currency,
              razorpayOrderId: verified.orderId,
              razorpayPaymentId: verified.paymentId,
              razorpaySignature: response.razorpay_signature,
              methodLabel: verified.method,
            });

            setPaymentFeedback({
              type: 'success',
              text: `Payment verified (${verified.paymentId})! Invoice updated and receipt generated.`,
            });
          } catch (verifyErr) {
            setPaymentFeedback({
              type: 'error',
              text:
                verifyErr instanceof Error
                  ? verifyErr.message
                  : 'Payment signature verification failed.',
            });
          } finally {
            setPayingInvoiceId(null);
          }
        },
        modal: {
          ondismiss: () => setPayingInvoiceId(null),
        },
      });

      rzp.on('payment.failed', (failEvent: unknown) => {
        const desc =
          (failEvent as { error?: { description?: string } })?.error?.description ||
          'Razorpay payment was cancelled or declined.';
        setPaymentFeedback({ type: 'error', text: desc });
        setPayingInvoiceId(null);
      });

      rzp.open();
    } catch (err) {
      setPaymentFeedback({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'Unable to initiate Razorpay payment.',
      });
      setPayingInvoiceId(null);
    }
  };

  const handleSendClientMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!effectiveClientId || !msgBody.trim()) return;
    sendClientMessage({
      clientId: effectiveClientId,
      senderRole: 'client',
      senderName: client?.name || currentUser?.name || 'Client',
      subject: msgSubject.trim() || 'Client Support Inquiry',
      body: msgBody.trim(),
    });
    setMsgSubject('');
    setMsgBody('');
  };

  const navItems: Array<{ id: PortalSection; label: string; icon: typeof LayoutDashboard; count?: number }> = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'projects', label: 'My Projects', icon: FolderKanban, count: clientProjects.length },
    { id: 'updates', label: 'Project Updates', icon: MessageSquare, count: clientUpdates.length },
    { id: 'maintenance', label: 'Maintenance Plans', icon: CalendarClock, count: clientContracts.length },
    { id: 'invoices', label: 'Invoices', icon: CreditCard, count: pendingOrOverdue.length || undefined },
    { id: 'payments', label: 'Payments', icon: Wallet, count: clientPayments.length },
    { id: 'receipts', label: 'Receipts', icon: ReceiptIcon, count: clientReceipts.length },
    { id: 'files', label: 'Files & Documents', icon: FileText, count: clientFiles.length },
    { id: 'messages', label: 'Messages', icon: Send, count: scopedMessages.length },
    { id: 'profile', label: 'Profile & Settings', icon: Settings },
  ];

  if (!effectiveClientId) {
    return (
      <PlatformLayout
        title="Optenary Client Portal"
        subtitle="Secure project & maintenance portal."
      >
        <div className="p-12 rounded-2xl bg-[#110F1C] border border-white/[0.08] text-center space-y-4">
          <ShieldCheck className="w-10 h-10 text-[#C4B5FD] mx-auto" />
          <h3 className="text-lg font-bold text-white">No Client Account Linked</h3>
          <p className="text-xs text-white/55 max-w-md mx-auto">
            Your signed-in email ({currentUser?.email}) is not linked to an active client account yet. Contact Optenary support or complete project onboarding.
          </p>
          <Link
            to="/portal/onboarding"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#7C3AED] text-white text-xs font-bold"
          >
            Submit Project Onboarding
          </Link>
        </div>
      </PlatformLayout>
    );
  }

  return (
    <PlatformLayout
      title={client ? `${client.company} — Client Portal` : 'Client Portal'}
      subtitle="Verified project tracking, maintenance contracts, GST/non-GST invoices, Razorpay payments & official receipts."
      actions={
        pendingOrOverdue.length > 0 ? (
          <button
            onClick={() => setSection('invoices')}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#7C3AED] text-white text-xs font-bold flex items-center gap-1.5"
          >
            <CreditCard className="w-3.5 h-3.5" />
            <span>{pendingOrOverdue.length} Invoice(s) Due</span>
          </button>
        ) : undefined
      }
    >
      {/* Feedback Banner */}
      {paymentFeedback && (
        <div
          className={`p-4 rounded-2xl border text-xs flex items-center justify-between gap-3 ${
            paymentFeedback.type === 'success'
              ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-200'
              : 'bg-red-500/15 border-red-500/35 text-red-200'
          }`}
        >
          <div className="flex items-center gap-2">
            {paymentFeedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-red-400" />
            )}
            <span>{paymentFeedback.text}</span>
          </div>
          <button onClick={() => setPaymentFeedback(null)} className="text-white/60 hover:text-white">
            Dismiss
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* 10-Section Client Navigation */}
        <aside className="lg:col-span-3 space-y-1.5 p-3 rounded-2xl bg-[#110F1C] border border-white/[0.08] h-fit">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setSection(item.id)}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                  active
                    ? 'bg-gradient-to-r from-[#8B5CF6] to-[#7C3AED] text-white shadow-[0_6px_18px_rgba(139,92,246,0.3)]'
                    : 'text-white/65 hover:text-white hover:bg-white/[0.04]'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </span>
                {typeof item.count === 'number' && item.count > 0 && (
                  <span
                    className={`px-1.5 py-0.5 rounded-md text-[10px] font-mono ${
                      active ? 'bg-black/25 text-white' : 'bg-white/[0.07] text-white/65'
                    }`}
                  >
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </aside>

        {/* Client Main Content */}
        <div className="lg:col-span-9 space-y-6">
          {/* 1. DASHBOARD */}
          {section === 'dashboard' && (
            <div className="space-y-6">
              {pendingOrOverdue.length > 0 && (
                <div className="p-5 rounded-2xl bg-gradient-to-r from-[#8B5CF6]/20 via-[#151128] to-[#110F1C] border border-[#8B5CF6]/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="text-xs font-bold text-white flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 text-amber-300" />
                      <span>Pending Payment: {pendingOrOverdue[0].invoiceNumber}</span>
                    </div>
                    <p className="text-xs text-white/70">
                      {pendingOrOverdue[0].title} — Balance due{' '}
                      <strong className="text-white">
                        {formatMoney(pendingOrOverdue[0].balanceDue, pendingOrOverdue[0].currency)}
                      </strong>{' '}
                      (Due {pendingOrOverdue[0].dueDate})
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      onClick={() =>
                        setUpiModalTarget({
                          title: pendingOrOverdue[0].title,
                          amount: pendingOrOverdue[0].balanceDue,
                          currency: pendingOrOverdue[0].currency,
                          invoiceNumber: pendingOrOverdue[0].invoiceNumber,
                        })
                      }
                      className="px-4 py-2.5 rounded-xl bg-white text-[#151320] text-xs font-bold flex items-center gap-1.5 hover:bg-[#F4F2FA]"
                    >
                      <QrCode className="w-3.5 h-3.5 text-[#7C3AED]" />
                      <span>Pay via UPI QR</span>
                    </button>
                    <button
                      onClick={() => handlePayWithRazorpay(pendingOrOverdue[0])}
                      disabled={payingInvoiceId === pendingOrOverdue[0].id}
                      className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#7C3AED] text-white text-xs font-bold shrink-0"
                    >
                      {payingInvoiceId === pendingOrOverdue[0].id
                        ? 'Opening Razorpay...'
                        : 'Pay via Razorpay'}
                    </button>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="p-4 rounded-2xl bg-[#110F1C] border border-white/[0.08]">
                  <div className="text-[10px] font-mono uppercase text-white/45">Active Projects</div>
                  <div className="text-2xl font-extrabold text-white mt-1">{clientProjects.length}</div>
                </div>
                <div className="p-4 rounded-2xl bg-[#110F1C] border border-white/[0.08]">
                  <div className="text-[10px] font-mono uppercase text-white/45">Maintenance Plans</div>
                  <div className="text-2xl font-extrabold text-[#C4B5FD] mt-1">{clientContracts.length}</div>
                </div>
                <div className="p-4 rounded-2xl bg-[#110F1C] border border-amber-500/20">
                  <div className="text-[10px] font-mono uppercase text-amber-300/80">Pending Invoices</div>
                  <div className="text-2xl font-extrabold text-amber-300 mt-1">{pendingOrOverdue.length}</div>
                </div>
                <div className="p-4 rounded-2xl bg-[#110F1C] border border-emerald-500/20">
                  <div className="text-[10px] font-mono uppercase text-emerald-300/80">Total Paid</div>
                  <div className="text-2xl font-extrabold text-emerald-300 mt-1">
                    {formatMoney(clientPayments.reduce((s, p) => s + p.amount, 0), 'INR')}
                  </div>
                </div>
              </div>

              {/* Notifications + Updates Preview */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-5 rounded-2xl bg-[#110F1C] border border-white/[0.08] space-y-3">
                  <div className="text-xs font-bold uppercase font-mono text-white flex items-center gap-2">
                    <Bell className="w-3.5 h-3.5 text-[#C4B5FD]" />
                    <span>Recent Notifications</span>
                  </div>
                  {clientNotifications.length === 0 ? (
                    <div className="text-xs text-white/45 py-4">No notifications right now.</div>
                  ) : (
                    clientNotifications.slice(0, 4).map((n) => (
                      <div
                        key={n.id}
                        onClick={() => markNotificationRead(n.id)}
                        className="p-3 rounded-xl bg-white/[0.02] border border-white/[0.06] text-xs cursor-pointer"
                      >
                        <div className="font-semibold text-white">{n.title}</div>
                        <div className="text-[11px] text-white/55">{n.description}</div>
                      </div>
                    ))
                  )}
                </div>

                <div className="p-5 rounded-2xl bg-[#110F1C] border border-white/[0.08] space-y-3">
                  <div className="text-xs font-bold uppercase font-mono text-white flex items-center gap-2">
                    <MessageSquare className="w-3.5 h-3.5 text-[#C4B5FD]" />
                    <span>Latest Project Updates</span>
                  </div>
                  {clientUpdates.length === 0 ? (
                    <div className="text-xs text-white/45 py-4">No updates published yet.</div>
                  ) : (
                    clientUpdates.slice(0, 4).map((u) => (
                      <div key={u.id} className="p-3 rounded-xl bg-white/[0.02] border border-white/[0.06] text-xs">
                        <div className="font-semibold text-white">{u.title}</div>
                        <div className="text-[11px] text-white/55 line-clamp-2">{u.content}</div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {/* 2. MY PROJECTS */}
          {section === 'projects' && (
            <div className="space-y-4">
              {clientProjects.length === 0 ? (
                <div className="p-10 rounded-2xl bg-[#110F1C] border border-white/[0.08] text-center text-xs text-white/45">
                  No projects linked yet.
                </div>
              ) : (
                clientProjects.map((proj) => (
                  <div key={proj.id} className="p-6 rounded-2xl bg-[#110F1C] border border-white/[0.08] space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded-full bg-[#8B5CF6]/20 text-[#C4B5FD]">
                          {proj.status.replace('_', ' ')}
                        </span>
                        <h3 className="text-lg font-bold text-white mt-1">{proj.title}</h3>
                        <div className="text-xs text-white/55">{proj.service} • Due {proj.targetDeliveryDate}</div>
                      </div>
                      <div className="text-right">
                        <div className="text-xl font-extrabold text-[#C4B5FD] font-mono">{proj.progress}%</div>
                        {proj.liveUrl && (
                          <a href={proj.liveUrl} target="_blank" rel="noopener noreferrer" className="text-xs text-[#C4B5FD] inline-flex items-center gap-1 hover:underline">
                            <span>Live URL</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    </div>
                    <MilestoneTracker milestones={proj.milestones} editable={false} />
                  </div>
                ))
              )}
            </div>
          )}

          {/* 3. PROJECT UPDATES */}
          {section === 'updates' && (
            <div className="p-6 rounded-2xl bg-[#110F1C] border border-white/[0.08] space-y-3">
              <h3 className="text-sm font-bold text-white uppercase font-mono">Published Engineering & Project Updates</h3>
              {clientUpdates.length === 0 ? (
                <div className="py-8 text-center text-xs text-white/45">No client-visible updates yet.</div>
              ) : (
                clientUpdates.map((u) => (
                  <div key={u.id} className="p-4 rounded-xl bg-white/[0.02] border border-white/[0.06] space-y-1.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-sm text-white">{u.title}</span>
                      <span className="text-[10px] font-mono text-white/45">{u.date}</span>
                    </div>
                    <div className="text-[11px] text-[#C4B5FD]">{u.projectTitle} · {u.tag || u.category}</div>
                    <p className="text-white/75 leading-relaxed">{u.content}</p>
                  </div>
                ))
              )}
            </div>
          )}

          {/* 4. MAINTENANCE PLANS */}
          {section === 'maintenance' && (
            <div className="space-y-4">
              {clientContracts.length === 0 ? (
                <div className="p-10 rounded-2xl bg-[#110F1C] border border-white/[0.08] text-center text-xs text-white/45">
                  No maintenance retainers active for your account.
                </div>
              ) : (
                clientContracts.map((plan) => {
                  const st = getEffectiveContractStatus(plan);
                  return (
                    <div key={plan.id} className="p-6 rounded-2xl bg-[#110F1C] border border-white/[0.08] space-y-4 text-xs">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-mono uppercase bg-[#8B5CF6]/20 text-[#C4B5FD]">
                            {plan.billingCycle.replace('_', ' ')} • {st.replace('_', ' ')}
                          </span>
                          <h3 className="text-base font-bold text-white mt-1.5">{plan.planName}</h3>
                          {plan.planDescription && <p className="text-white/60 mt-1">{plan.planDescription}</p>}
                        </div>
                        <div className="text-right">
                          <div className="text-xl font-extrabold text-white">{formatMoney(plan.amount, plan.currency)}</div>
                          <div className="text-[11px] font-mono text-white/45">Next Pay: {plan.nextDueDate}</div>
                        </div>
                      </div>

                      {plan.includedServices && plan.includedServices.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {plan.includedServices.map((s) => (
                            <span key={s.id} className="px-2.5 py-1 rounded-lg bg-white/[0.04] border border-white/[0.07] inline-flex items-center gap-1 text-white/80">
                              <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                              {s.serviceName}
                            </span>
                          ))}
                        </div>
                      )}

                      <div className="pt-3 border-t border-white/[0.06] flex flex-wrap items-center justify-between gap-2">
                        <button
                          onClick={() =>
                            setUpiModalTarget({
                              title: plan.planName,
                              amount: plan.amount,
                              currency: plan.currency,
                            })
                          }
                          className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#7C3AED] text-white font-bold flex items-center gap-1.5"
                        >
                          <QrCode className="w-3.5 h-3.5" />
                          <span>Pay Maintenance via UPI QR</span>
                        </button>
                        <div className="flex gap-2">
                          <button
                            onClick={() => updateMaintenancePlan(plan.id, { autoRemindEmail: !plan.autoRemindEmail })}
                            className={`px-3 py-1.5 rounded-lg border flex items-center gap-1 ${
                              plan.autoRemindEmail ? 'bg-[#8B5CF6]/20 border-[#8B5CF6]/40 text-[#C4B5FD]' : 'bg-white/[0.03] border-white/[0.08] text-white/45'
                            }`}
                          >
                            <Mail className="w-3.5 h-3.5" />
                            <span>Email Reminders: {plan.autoRemindEmail ? 'ON' : 'OFF'}</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* 5. INVOICES */}
          {section === 'invoices' && (
            <div className="space-y-3">
              {clientInvoices.length === 0 ? (
                <div className="p-10 rounded-2xl bg-[#110F1C] border border-white/[0.08] text-center text-xs text-white/45">
                  No invoices issued to your account yet.
                </div>
              ) : (
                clientInvoices.map((inv) => {
                  const eff = getEffectiveInvoiceStatus(inv);
                  const invPays = clientPayments.filter((p) => p.invoiceId === inv.id);
                  return (
                    <div key={inv.id} className="p-5 rounded-2xl bg-[#110F1C] border border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-[#C4B5FD]">{inv.invoiceNumber}</span>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-mono uppercase bg-white/[0.06] text-white/80">
                            {eff.replace('_', ' ')}
                          </span>
                        </div>
                        <div className="text-sm font-bold text-white">{inv.title}</div>
                        <div className="text-white/50">
                          Issued {inv.issuedDate} • Due {inv.dueDate} • Paid {formatMoney(inv.paidAmount, inv.currency)}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <div className="text-right mr-2">
                          <div className="text-base font-extrabold text-white">{formatMoney(inv.totalAmount, inv.currency)}</div>
                          {inv.balanceDue > 0 && (
                            <div className="text-[11px] font-mono text-amber-300">
                              Due: {formatMoney(inv.balanceDue, inv.currency)}
                            </div>
                          )}
                        </div>

                        {eff !== 'paid' && eff !== 'cancelled' && eff !== 'draft' && (
                          <>
                            <button
                              onClick={() =>
                                setUpiModalTarget({
                                  title: inv.title,
                                  amount: inv.balanceDue > 0 ? inv.balanceDue : inv.totalAmount,
                                  currency: inv.currency,
                                  invoiceNumber: inv.invoiceNumber,
                                })
                              }
                              className="px-3.5 py-2 rounded-xl bg-white text-[#151320] font-bold flex items-center gap-1.5 hover:bg-[#F4F2FA]"
                            >
                              <QrCode className="w-3.5 h-3.5 text-[#7C3AED]" />
                              <span>Pay via UPI QR</span>
                            </button>
                            <button
                              onClick={() => handlePayWithRazorpay(inv)}
                              disabled={payingInvoiceId === inv.id}
                              className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#7C3AED] text-white font-bold flex items-center gap-1.5"
                            >
                              <CreditCard className="w-3.5 h-3.5" />
                              <span>{payingInvoiceId === inv.id ? 'Processing...' : 'Pay via Razorpay'}</span>
                            </button>
                          </>
                        )}

                        <button
                          onClick={() => printInvoiceDocument(inv, billingSettings, invPays)}
                          className="px-3 py-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.09] text-white font-semibold flex items-center gap-1.5"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          <span>PDF / Print</span>
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* 6. PAYMENTS */}
          {section === 'payments' && (
            <div className="p-6 rounded-2xl bg-[#110F1C] border border-white/[0.08] space-y-3">
              <h3 className="text-sm font-bold text-white uppercase font-mono">Payment History</h3>
              {clientPayments.length === 0 ? (
                <div className="py-8 text-center text-xs text-white/45">No payments recorded yet.</div>
              ) : (
                clientPayments.map((p) => (
                  <div key={p.id} className="p-4 rounded-xl bg-white/[0.02] border border-white/[0.06] flex items-center justify-between text-xs">
                    <div>
                      <div className="font-bold text-white">{p.paymentMethod.toUpperCase()} ({p.isManual ? 'Admin Recorded' : 'Razorpay Verified'})</div>
                      <div className="text-white/50">{new Date(p.paymentDate).toLocaleString()} · Ref: {p.transactionReference || '-'}</div>
                    </div>
                    <div className="font-extrabold text-emerald-300">{formatMoney(p.amount, p.currency)}</div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* 7. RECEIPTS */}
          {section === 'receipts' && (
            <div className="p-6 rounded-2xl bg-[#110F1C] border border-white/[0.08] space-y-3">
              <h3 className="text-sm font-bold text-white uppercase font-mono">Official Payment Receipts</h3>
              {clientReceipts.length === 0 ? (
                <div className="py-8 text-center text-xs text-white/45">No receipts available yet.</div>
              ) : (
                clientReceipts.map((r) => {
                  const inv = clientInvoices.find((i) => i.id === r.invoiceId);
                  return (
                    <div key={r.id} className="p-4 rounded-xl bg-white/[0.02] border border-white/[0.06] flex items-center justify-between text-xs">
                      <div>
                        <div className="font-mono font-bold text-[#C4B5FD]">{r.receiptNumber}</div>
                        <div className="text-white/75">{r.invoiceNumber} • {new Date(r.issuedAt).toLocaleString()}</div>
                      </div>
                      <div className="flex items-center gap-3">
                        <strong className="text-emerald-300">{formatMoney(r.amount, r.currency)}</strong>
                        <button
                          onClick={() => printReceiptDocument(r, inv, billingSettings)}
                          className="px-3 py-1.5 rounded-lg bg-[#8B5CF6] text-white font-semibold flex items-center gap-1"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Download</span>
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* 8. FILES & DOCUMENTS */}
          {section === 'files' && (
            <div className="p-6 rounded-2xl bg-[#110F1C] border border-white/[0.08] space-y-3">
              <h3 className="text-sm font-bold text-white uppercase font-mono">Files & Shared Deliverables</h3>
              {clientFiles.length === 0 ? (
                <div className="py-8 text-center text-xs text-white/45">No shared files yet.</div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {clientFiles.map((f) => (
                    <div key={f.id} className="p-4 rounded-xl bg-white/[0.02] border border-white/[0.07] flex items-center justify-between text-xs">
                      <div>
                        <div className="font-bold text-white">{f.name}</div>
                        <div className="text-white/45">{f.projectTitle} • {f.size}</div>
                      </div>
                      <a href={f.url} target="_blank" rel="noopener noreferrer" className="p-2 rounded-lg bg-white/[0.06] text-[#C4B5FD]">
                        <Download className="w-4 h-4" />
                      </a>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 9. MESSAGES */}
          {section === 'messages' && (
            <div className="p-6 rounded-2xl bg-[#110F1C] border border-white/[0.08] space-y-4 text-xs">
              <h3 className="text-sm font-bold text-white uppercase font-mono">Direct Communication with Optenary</h3>
              <form onSubmit={handleSendClientMessage} className="space-y-3 p-4 rounded-xl bg-black/25 border border-white/[0.06]">
                <input
                  value={msgSubject}
                  onChange={(e) => setMsgSubject(e.target.value)}
                  placeholder="Subject..."
                  className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-white"
                />
                <textarea
                  required
                  rows={3}
                  value={msgBody}
                  onChange={(e) => setMsgBody(e.target.value)}
                  placeholder="Message your engineering or billing team..."
                  className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-white"
                />
                <button type="submit" className="px-4 py-2 rounded-xl bg-[#8B5CF6] text-white font-bold flex items-center gap-1.5">
                  <Send className="w-3.5 h-3.5" />
                  <span>Send Message</span>
                </button>
              </form>

              <div className="space-y-2.5">
                {scopedMessages.map((m) => (
                  <div key={m.id} className="p-3.5 rounded-xl bg-white/[0.02] border border-white/[0.06] space-y-1">
                    <div className="flex justify-between">
                      <span className="font-bold text-white">{m.subject}</span>
                      <span className="text-[10px] font-mono text-[#C4B5FD]">{m.senderName} ({m.senderRole})</span>
                    </div>
                    <p className="text-white/75">{m.body}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 10. PROFILE & SETTINGS */}
          {section === 'profile' && (
            <div className="p-6 rounded-2xl bg-[#110F1C] border border-white/[0.08] space-y-4 text-xs">
              <h3 className="text-sm font-bold text-white uppercase font-mono">Client Account Profile</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-mono uppercase text-white/50 block mb-1">Display Name</label>
                  <input value={profileName} onChange={(e) => setProfileName(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-white" />
                </div>
                <div>
                  <label className="text-[10px] font-mono uppercase text-white/50 block mb-1">Company</label>
                  <input disabled value={client?.company || ''} className="w-full px-3 py-2 rounded-xl bg-black/25 border border-white/[0.07] text-white/60" />
                </div>
                <div>
                  <label className="text-[10px] font-mono uppercase text-white/50 block mb-1">Email</label>
                  <input disabled value={client?.email || currentUser?.email || ''} className="w-full px-3 py-2 rounded-xl bg-black/25 border border-white/[0.07] text-white/60" />
                </div>
                <div>
                  <label className="text-[10px] font-mono uppercase text-white/50 block mb-1">Phone / WhatsApp</label>
                  <input disabled value={client?.phone || '-'} className="w-full px-3 py-2 rounded-xl bg-black/25 border border-white/[0.07] text-white/60" />
                </div>
              </div>
              <button
                onClick={() => updateCurrentUser({ name: profileName })}
                className="px-4 py-2 rounded-xl bg-[#8B5CF6] text-white font-bold"
              >
                Save Display Name
              </button>
            </div>
          )}
        </div>
      </div>

      {/* UPI QR Payment Modal */}
      {upiModalTarget && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#110F1C] border border-[#8B5CF6]/35 rounded-2xl p-6 space-y-4 shadow-2xl text-xs max-h-[92vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-white/[0.08]">
              <div className="flex items-center gap-2">
                <QrCode className="w-4 h-4 text-[#C4B5FD]" />
                <h3 className="text-base font-bold text-white">Scan &amp; Pay via UPI QR</h3>
              </div>
              <button
                type="button"
                onClick={() => setUpiModalTarget(null)}
                className="p-1 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] text-white/60"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3.5 rounded-xl bg-white/[0.03] border border-white/[0.07] flex items-center justify-between">
              <div>
                <div className="text-[10px] font-mono uppercase text-white/45">
                  {upiModalTarget.invoiceNumber || 'Maintenance Retainer'}
                </div>
                <div className="font-bold text-white mt-0.5">{upiModalTarget.title}</div>
              </div>
              <div className="text-lg font-extrabold text-[#C4B5FD]">
                {formatMoney(upiModalTarget.amount, upiModalTarget.currency)}
              </div>
            </div>

            <div className="bg-white rounded-2xl p-4 flex flex-col items-center space-y-2">
              <img
                src="/aryan-qr.jpeg"
                alt={`UPI QR Code for ${activeUpiPayee}`}
                className="w-56 max-w-full rounded-xl object-contain"
              />
              <div className="text-xs font-bold text-[#151320]">{activeUpiPayee}</div>
              <div className="flex items-center gap-2">
                <span className="font-mono text-[11px] text-[#4B4760]">{activeUpiId}</span>
                <button
                  type="button"
                  onClick={handleCopyUpi}
                  className="px-2 py-1 rounded-md bg-[#F4F2FA] hover:bg-[#EAE6F6] text-[#6D28D9] text-[10px] font-bold flex items-center gap-1"
                >
                  {copiedUpiId ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedUpiId ? 'Copied' : 'Copy'}</span>
                </button>
              </div>
            </div>

            <a
              href={`upi://pay?pa=${encodeURIComponent(activeUpiId)}&pn=${encodeURIComponent(
                activeUpiPayee
              )}&am=${upiModalTarget.amount}&cu=INR&tn=${encodeURIComponent(
                upiModalTarget.invoiceNumber || upiModalTarget.title
              )}`}
              className="w-full py-2.5 rounded-xl bg-white/[0.07] hover:bg-white/[0.12] border border-white/[0.12] text-white font-bold flex items-center justify-center gap-1.5"
            >
              <span>Open Installed UPI App on Mobile</span>
              <ExternalLink className="w-3.5 h-3.5 text-[#C4B5FD]" />
            </a>

            <form onSubmit={handleSubmitUpiReference} className="pt-3 border-t border-white/[0.08] space-y-2.5">
              <label className="block text-[10px] font-mono uppercase text-white/55">
                Already paid? Enter UTR / Transaction ID for receipt verification
              </label>
              <div className="flex gap-2">
                <input
                  required
                  value={upiRefInput}
                  onChange={(e) => setUpiRefInput(e.target.value)}
                  placeholder="e.g. 435891204812"
                  className="flex-1 px-3 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-white font-mono"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#8B5CF6] hover:bg-[#7C3AED] text-white font-bold"
                >
                  Submit UTR
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </PlatformLayout>
  );
}
