import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Building2,
  FolderKanban,
  Wallet,
  Clock,
  AlertTriangle,
  CalendarClock,
  TrendingUp,
  Receipt,
  RefreshCw,
  ArrowUpRight,
  CheckCircle2,
  Activity,
  MessageSquare,
} from 'lucide-react';
import { usePlatform } from '../platformContext';
import PlatformLayout from '../components/PlatformLayout';
import {
  daysUntilDate,
  formatMoney,
  getEffectiveContractStatus,
  getEffectiveInvoiceStatus,
} from '../utils/billingHelpers';

function parseNumericBudget(raw: string | undefined): number {
  if (!raw) return 0;
  const cleaned = raw.replace(/[^\d.]/g, '');
  const val = Number(cleaned);
  return Number.isFinite(val) ? val : 0;
}

export default function AdminDashboardPage() {
  const {
    role,
    clients,
    projects,
    maintenancePlans,
    invoices,
    payments,
    expenses,
    auditLogs,
    runAutoRemindersScan,
  } = usePlatform();

  const [scanMsg, setScanMsg] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);

  const stats = useMemo(() => {
    const nonArchivedClients = clients.filter((c) => c.status !== 'archived');
    const activeClients = nonArchivedClients.filter((c) => c.status === 'active');
    const activeProjects = projects.filter(
      (p) => p.status === 'in_progress' || p.status === 'review' || p.status === 'planning'
    );
    const totalProjectValue = projects.reduce((sum, p) => sum + parseNumericBudget(p.budget), 0);

    const validPayments = payments.filter((p) => p.status === 'captured' || p.status === 'verified');
    const totalRevenueCollected = validPayments.reduce((sum, p) => sum + p.amount, 0);

    const pendingInvs = invoices.filter((i) => {
      const s = getEffectiveInvoiceStatus(i);
      return s === 'unpaid' || s === 'sent' || s === 'partially_paid';
    });
    const overdueInvs = invoices.filter((i) => getEffectiveInvoiceStatus(i) === 'overdue');

    const pendingPaymentsTotal = pendingInvs.reduce((s, i) => s + (i.balanceDue ?? i.totalAmount), 0);
    const overduePaymentsTotal = overdueInvs.reduce((s, i) => s + (i.balanceDue ?? i.totalAmount), 0);

    const activeContracts = maintenancePlans.filter((m) => {
      const eff = getEffectiveContractStatus(m);
      return eff === 'active' || eff === 'payment_due' || eff === 'overdue' || eff === 'expiring_soon';
    });

    const monthlyMaintenanceRevenue = activeContracts.reduce((sum, m) => {
      if (m.billingCycle === 'monthly') return sum + m.amount;
      if (m.billingCycle === 'quarterly') return sum + Math.round(m.amount / 3);
      if (m.billingCycle === 'half_yearly') return sum + Math.round(m.amount / 6);
      if (m.billingCycle === 'yearly') return sum + Math.round(m.amount / 12);
      return sum + m.amount;
    }, 0);

    const upcomingRenewals = activeContracts.filter((m) => {
      const d = daysUntilDate(m.renewalDate || m.nextDueDate);
      return d <= 14;
    });

    const now = new Date();
    const monthPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const monthlyExpenses = expenses
      .filter((e) => e.expenseDate?.startsWith(monthPrefix))
      .reduce((sum, e) => sum + e.amount, 0);
    const totalExpenses = expenses.reduce((sum, e) => sum + e.amount, 0);
    const netRevenue = totalRevenueCollected - totalExpenses;

    return {
      totalClients: nonArchivedClients.length,
      activeClients: activeClients.length,
      totalProjects: projects.length,
      activeProjects: activeProjects.length,
      totalProjectValue,
      totalRevenueCollected,
      pendingPaymentsTotal,
      pendingCount: pendingInvs.length,
      overduePaymentsTotal,
      overdueCount: overdueInvs.length,
      monthlyMaintenanceRevenue,
      upcomingRenewals,
      overdueInvs,
      monthlyExpenses,
      netRevenue,
    };
  }, [clients, projects, maintenancePlans, invoices, payments, expenses]);

  // Real last-6-months Revenue vs Expense chart data
  const monthlySeries = useMemo(() => {
    const months: Array<{ key: string; label: string; revenue: number; expenses: number }> = [];
    const now = new Date();
    for (let i = 5; i >= 0; i -= 1) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleString('en-US', { month: 'short' });
      const rev = payments
        .filter((p) => (p.status === 'captured' || p.status === 'verified') && p.paymentDate.startsWith(key))
        .reduce((s, p) => s + p.amount, 0);
      const exp = expenses
        .filter((e) => e.expenseDate.startsWith(key))
        .reduce((s, e) => s + e.amount, 0);
      months.push({ key, label, revenue: rev, expenses: exp });
    }
    return months;
  }, [payments, expenses]);

  const maxChartVal = Math.max(
    1,
    ...monthlySeries.map((m) => Math.max(m.revenue, m.expenses))
  );

  const recentUpdates = useMemo(
    () =>
      projects
        .flatMap((p) =>
          p.updates.map((u) => ({ ...u, projectTitle: p.title, companyName: p.companyName }))
        )
        .slice(0, 5),
    [projects]
  );

  const handleRunReminders = async () => {
    setScanning(true);
    const res = await runAutoRemindersScan(false);
    setScanning(false);
    setScanMsg(
      res.processedCount === 0
        ? 'No due invoices eligible for reminder dispatch right now.'
        : `Processed ${res.processedCount} reminder dispatch(es). Check Payment Reminders for provider status.`
    );
  };

  return (
    <PlatformLayout
      title="Optenary Executive Command Center"
      subtitle="Live financial metrics, client engagements, maintenance renewals & delivery operations."
      actions={
        role === 'admin' ? (
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 w-full sm:w-auto">
            <button
              onClick={handleRunReminders}
              disabled={scanning}
              className="justify-center px-3 sm:px-3.5 py-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.1] text-xs font-semibold text-white flex items-center gap-1.5"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-[#C4B5FD] shrink-0 ${scanning ? 'animate-spin' : ''}`} />
              <span className="truncate">Scan Reminders</span>
            </button>
            <Link
              to="/admin/invoices"
              className="justify-center px-3 sm:px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#7C3AED] text-white text-xs font-bold flex items-center gap-1.5 shadow-[0_6px_20px_rgba(139,92,246,0.3)]"
            >
              <span className="truncate">Create Invoice</span>
              <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
            </Link>
          </div>
        ) : undefined
      }
    >
      <div className="space-y-6">
        {scanMsg && (
          <div className="p-3.5 rounded-2xl bg-[#8B5CF6]/15 border border-[#8B5CF6]/35 text-xs text-[#E9D5FF] flex items-center justify-between">
            <span>{scanMsg}</span>
            <button onClick={() => setScanMsg(null)} className="text-white/60 hover:text-white">
              Dismiss
            </button>
          </div>
        )}

        {/* 12 Database-Derived Real-Time KPIs */}
        <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-2.5 sm:gap-3.5">
          <Link to="/admin/clients" className="p-3.5 sm:p-4 rounded-2xl bg-[#110F1C] border border-white/[0.08] hover:border-[#8B5CF6]/40 transition-all space-y-1">
            <div className="flex items-center justify-between gap-1 text-[10px] sm:text-[11px] font-mono text-white/45 uppercase">
              <span className="truncate">Clients</span>
              <Building2 className="w-3.5 h-3.5 text-[#C4B5FD] shrink-0" />
            </div>
            <div className="text-xl sm:text-2xl font-extrabold text-white">
              {stats.totalClients} <span className="text-xs sm:text-sm font-normal text-emerald-400">/ {stats.activeClients} active</span>
            </div>
          </Link>

          <Link to="/admin/projects" className="p-3.5 sm:p-4 rounded-2xl bg-[#110F1C] border border-white/[0.08] hover:border-[#8B5CF6]/40 transition-all space-y-1">
            <div className="flex items-center justify-between gap-1 text-[10px] sm:text-[11px] font-mono text-white/45 uppercase">
              <span className="truncate">Projects</span>
              <FolderKanban className="w-3.5 h-3.5 text-[#C4B5FD] shrink-0" />
            </div>
            <div className="text-xl sm:text-2xl font-extrabold text-white">
              {stats.totalProjects} <span className="text-xs sm:text-sm font-normal text-[#C4B5FD]">/ {stats.activeProjects} active</span>
            </div>
          </Link>

          {role === 'admin' && (
            <>
              <div className="p-4 rounded-2xl bg-[#110F1C] border border-white/[0.08] space-y-1">
                <div className="flex items-center justify-between text-[11px] font-mono text-white/45 uppercase">
                  <span>Total Project Value</span>
                  <TrendingUp className="w-3.5 h-3.5 text-[#C4B5FD]" />
                </div>
                <div className="text-2xl font-extrabold text-white">
                  {formatMoney(stats.totalProjectValue, 'INR')}
                </div>
              </div>

              <Link to="/admin/payments" className="p-4 rounded-2xl bg-[#110F1C] border border-emerald-500/20 hover:border-emerald-500/40 transition-all space-y-1">
                <div className="flex items-center justify-between text-[11px] font-mono text-emerald-300/80 uppercase">
                  <span>Total Revenue Collected</span>
                  <Wallet className="w-3.5 h-3.5 text-emerald-400" />
                </div>
                <div className="text-2xl font-extrabold text-emerald-300">
                  {formatMoney(stats.totalRevenueCollected, 'INR')}
                </div>
              </Link>

              <Link to="/admin/invoices" className="p-4 rounded-2xl bg-[#110F1C] border border-amber-500/20 hover:border-amber-500/40 transition-all space-y-1">
                <div className="flex items-center justify-between text-[11px] font-mono text-amber-300/80 uppercase">
                  <span>Pending Payments ({stats.pendingCount})</span>
                  <Clock className="w-3.5 h-3.5 text-amber-400" />
                </div>
                <div className="text-2xl font-extrabold text-amber-300">
                  {formatMoney(stats.pendingPaymentsTotal, 'INR')}
                </div>
              </Link>

              <Link to="/admin/invoices" className="p-4 rounded-2xl bg-[#110F1C] border border-red-500/20 hover:border-red-500/40 transition-all space-y-1">
                <div className="flex items-center justify-between text-[11px] font-mono text-red-300/80 uppercase">
                  <span>Overdue Payments ({stats.overdueCount})</span>
                  <AlertTriangle className="w-3.5 h-3.5 text-red-400" />
                </div>
                <div className="text-2xl font-extrabold text-red-300">
                  {formatMoney(stats.overduePaymentsTotal, 'INR')}
                </div>
              </Link>

              <Link to="/admin/maintenance" className="p-4 rounded-2xl bg-[#110F1C] border border-[#8B5CF6]/25 hover:border-[#8B5CF6]/50 transition-all space-y-1">
                <div className="flex items-center justify-between text-[11px] font-mono text-[#C4B5FD] uppercase">
                  <span>Monthly Maintenance Rev</span>
                  <CalendarClock className="w-3.5 h-3.5 text-[#8B5CF6]" />
                </div>
                <div className="text-2xl font-extrabold text-white">
                  {formatMoney(stats.monthlyMaintenanceRevenue, 'INR')}
                </div>
                <div className="text-[11px] text-white/45">
                  {stats.upcomingRenewals.length} upcoming renewal(s)
                </div>
              </Link>

              <Link to="/admin/expenses" className="p-4 rounded-2xl bg-[#110F1C] border border-white/[0.08] hover:border-[#8B5CF6]/40 transition-all space-y-1">
                <div className="flex items-center justify-between text-[11px] font-mono text-white/45 uppercase">
                  <span>Monthly Expenses / Net Rev</span>
                  <Receipt className="w-3.5 h-3.5 text-rose-400" />
                </div>
                <div className="text-xl font-extrabold text-white">
                  {formatMoney(stats.monthlyExpenses, 'INR')}
                </div>
                <div className="text-[11px] font-mono text-emerald-400">
                  Net: {formatMoney(stats.netRevenue, 'INR')}
                </div>
              </Link>
            </>
          )}
        </div>

        {/* Revenue vs Expense & Monthly Payment Charts (Admin Only) */}
        {role === 'admin' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="p-6 rounded-2xl bg-[#110F1C] border border-white/[0.08] space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-white">Revenue vs Expenses (Last 6 Months)</h3>
                  <p className="text-xs text-white/45">Derived directly from verified payments & expense entries</p>
                </div>
                <div className="flex items-center gap-3 text-[11px] font-mono">
                  <span className="flex items-center gap-1.5 text-[#C4B5FD]">
                    <span className="w-2.5 h-2.5 rounded-sm bg-[#8B5CF6]" /> Revenue
                  </span>
                  <span className="flex items-center gap-1.5 text-rose-300">
                    <span className="w-2.5 h-2.5 rounded-sm bg-rose-500/80" /> Expenses
                  </span>
                </div>
              </div>

              <div className="h-44 flex items-end justify-between gap-3 pt-4">
                {monthlySeries.map((m) => {
                  const revH = Math.round((m.revenue / maxChartVal) * 100);
                  const expH = Math.round((m.expenses / maxChartVal) * 100);
                  return (
                    <div key={m.key} className="flex-1 flex flex-col items-center gap-2">
                      <div className="w-full h-32 flex items-end justify-center gap-1.5">
                        <div
                          className="w-4 sm:w-5 rounded-t-md bg-gradient-to-t from-[#7C3AED] to-[#C4B5FD] transition-all"
                          style={{ height: `${Math.max(4, revH)}%` }}
                          title={`Revenue: ${formatMoney(m.revenue, 'INR')}`}
                        />
                        <div
                          className="w-4 sm:w-5 rounded-t-md bg-rose-500/75 transition-all"
                          style={{ height: `${Math.max(4, expH)}%` }}
                          title={`Expenses: ${formatMoney(m.expenses, 'INR')}`}
                        />
                      </div>
                      <span className="text-[11px] font-mono text-white/55">{m.label}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="p-6 rounded-2xl bg-[#110F1C] border border-white/[0.08] space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-white">Recent Transactions</h3>
                  <p className="text-xs text-white/45">Latest Razorpay & admin-recorded payments</p>
                </div>
                <Link to="/admin/payments" className="text-xs text-[#C4B5FD] hover:underline font-mono">
                  All Payments
                </Link>
              </div>

              {payments.length === 0 ? (
                <div className="py-10 text-center text-xs text-white/45">
                  No payments recorded yet.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {payments.slice(0, 5).map((p) => (
                    <div
                      key={p.id}
                      className="p-3 rounded-xl bg-white/[0.02] border border-white/[0.06] flex items-center justify-between text-xs"
                    >
                      <div>
                        <div className="font-semibold text-white">{p.companyName || p.clientName}</div>
                        <div className="text-[11px] font-mono text-white/45">
                          {p.paymentMethod.toUpperCase()} • {p.isManual ? 'Manual' : 'Razorpay Verified'}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-bold text-emerald-300">{formatMoney(p.amount, p.currency)}</div>
                        <div className="text-[10px] font-mono text-white/40">
                          {new Date(p.paymentDate).toLocaleDateString()}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Overdue Invoices + Upcoming Renewals */}
        {role === 'admin' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="p-6 rounded-2xl bg-[#110F1C] border border-white/[0.08] space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-white/[0.06]">
                <span className="text-xs font-bold uppercase font-mono text-red-300">
                  Overdue Invoices ({stats.overdueInvs.length})
                </span>
                <Link to="/admin/invoices" className="text-xs text-[#C4B5FD] hover:underline font-mono">
                  Manage
                </Link>
              </div>
              {stats.overdueInvs.length === 0 ? (
                <div className="py-6 text-center text-xs text-white/45 flex items-center justify-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  <span>Zero overdue invoices</span>
                </div>
              ) : (
                stats.overdueInvs.slice(0, 5).map((inv) => (
                  <div
                    key={inv.id}
                    className="p-3 rounded-xl bg-red-500/5 border border-red-500/20 flex items-center justify-between text-xs"
                  >
                    <div>
                      <div className="font-bold text-white">{inv.invoiceNumber} — {inv.companyName}</div>
                      <div className="text-[11px] text-white/50">Due {inv.dueDate}</div>
                    </div>
                    <div className="font-mono font-bold text-red-300">
                      {formatMoney(inv.balanceDue, inv.currency)}
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="p-6 rounded-2xl bg-[#110F1C] border border-white/[0.08] space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-white/[0.06]">
                <span className="text-xs font-bold uppercase font-mono text-[#C4B5FD]">
                  Upcoming Maintenance Renewals ({stats.upcomingRenewals.length})
                </span>
                <Link to="/admin/maintenance" className="text-xs text-[#C4B5FD] hover:underline font-mono">
                  Contracts
                </Link>
              </div>
              {stats.upcomingRenewals.length === 0 ? (
                <div className="py-6 text-center text-xs text-white/45">
                  No contracts due or renewing within the next 14 days.
                </div>
              ) : (
                stats.upcomingRenewals.slice(0, 5).map((c) => (
                  <div
                    key={c.id}
                    className="p-3 rounded-xl bg-white/[0.02] border border-white/[0.06] flex items-center justify-between text-xs"
                  >
                    <div>
                      <div className="font-bold text-white">{c.planName}</div>
                      <div className="text-[11px] text-white/50">
                        {c.companyName} • Next pay: {c.nextDueDate}
                      </div>
                    </div>
                    <div className="font-mono font-bold text-[#C4B5FD]">
                      {formatMoney(c.amount, c.currency)}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* Recent Client Activity & Latest Client Updates */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="p-6 rounded-2xl bg-[#110F1C] border border-white/[0.08] space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-white/[0.06]">
              <span className="text-xs font-bold uppercase font-mono text-white flex items-center gap-2">
                <Activity className="w-3.5 h-3.5 text-[#C4B5FD]" />
                Recent Operations Activity
              </span>
              <Link to="/admin/activity-logs" className="text-xs text-[#C4B5FD] hover:underline font-mono">
                Audit Log
              </Link>
            </div>
            {auditLogs.length === 0 ? (
              <div className="py-6 text-center text-xs text-white/45">No activity recorded yet.</div>
            ) : (
              auditLogs.slice(0, 6).map((log) => (
                <div
                  key={log.id}
                  className="p-3 rounded-xl bg-white/[0.02] border border-white/[0.05] flex items-start justify-between gap-2 text-xs"
                >
                  <div>
                    <div className="font-semibold text-white">{log.action}</div>
                    <div className="text-[11px] text-white/55">{log.details}</div>
                  </div>
                  <span className="text-[10px] font-mono text-white/40 whitespace-nowrap">
                    {log.timestamp}
                  </span>
                </div>
              ))
            )}
          </div>

          <div className="p-6 rounded-2xl bg-[#110F1C] border border-white/[0.08] space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-white/[0.06]">
              <span className="text-xs font-bold uppercase font-mono text-white flex items-center gap-2">
                <MessageSquare className="w-3.5 h-3.5 text-[#C4B5FD]" />
                Latest Client Updates
              </span>
              <Link to="/admin/updates" className="text-xs text-[#C4B5FD] hover:underline font-mono">
                Publish Update
              </Link>
            </div>
            {recentUpdates.length === 0 ? (
              <div className="py-6 text-center text-xs text-white/45">No project updates published yet.</div>
            ) : (
              recentUpdates.map((u) => (
                <div
                  key={u.id}
                  className="p-3 rounded-xl bg-white/[0.02] border border-white/[0.05] space-y-1 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-white">{u.title}</span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/[0.06] text-white/60">
                      {u.isPublicToClient ? 'Client Visible' : 'Internal'}
                    </span>
                  </div>
                  <div className="text-[11px] text-white/55 line-clamp-2">{u.content}</div>
                  <div className="text-[10px] font-mono text-white/40">
                    {u.companyName} • {u.date}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </PlatformLayout>
  );
}
