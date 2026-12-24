import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  BadgeIndianRupee,
  BellRing,
  CalendarClock,
  CreditCard,
  Receipt,
  Wallet,
} from 'lucide-react';
import PlatformLayout from '../components/PlatformLayout';
import { usePlatform } from '../platformContext';
import {
  formatMoney,
  getEffectiveContractStatus,
  getEffectiveInvoiceStatus,
} from '../utils/billingHelpers';

export default function AdminFinanceOverviewPage() {
  const { invoices, payments, maintenancePlans, expenses, scheduledReminders } = usePlatform();

  const summary = useMemo(() => {
    const totalInvoiced = invoices
      .filter((i) => i.status !== 'cancelled' && i.status !== 'draft')
      .reduce((s, i) => s + i.totalAmount, 0);
    const totalCollected = payments
      .filter((p) => p.status === 'captured' || p.status === 'verified')
      .reduce((s, p) => s + p.amount, 0);
    const totalPending = invoices
      .filter((i) => {
        const st = getEffectiveInvoiceStatus(i);
        return st === 'unpaid' || st === 'sent' || st === 'partially_paid';
      })
      .reduce((s, i) => s + i.balanceDue, 0);
    const totalOverdue = invoices
      .filter((i) => getEffectiveInvoiceStatus(i) === 'overdue')
      .reduce((s, i) => s + i.balanceDue, 0);
    const totalExpenses = expenses.reduce((s, e) => s + e.amount, 0);
    const activeContracts = maintenancePlans.filter((m) => {
      const st = getEffectiveContractStatus(m);
      return st === 'active' || st === 'payment_due' || st === 'overdue' || st === 'expiring_soon';
    }).length;
    const dueReminders = scheduledReminders.filter((r) => r.status === 'scheduled').length;

    return {
      totalInvoiced,
      totalCollected,
      totalPending,
      totalOverdue,
      totalExpenses,
      netCashFlow: totalCollected - totalExpenses,
      activeContracts,
      dueReminders,
    };
  }, [invoices, payments, maintenancePlans, expenses, scheduledReminders]);

  const modules = [
    {
      title: 'Invoices',
      desc: 'Create GST / Non-GST, advance & credit note invoices with item breakdown and PDF download.',
      href: '/admin/invoices',
      metric: `${invoices.length} Total`,
      icon: CreditCard,
    },
    {
      title: 'Payments & Receipts',
      desc: 'Track Razorpay verified payments and record manual Cash, UPI, NEFT & Cheque settlements.',
      href: '/admin/payments',
      metric: formatMoney(summary.totalCollected, 'INR'),
      icon: Wallet,
    },
    {
      title: 'Maintenance Contracts',
      desc: 'Manage monthly, quarterly, half-yearly & yearly client maintenance plans with renewal automation.',
      href: '/admin/maintenance',
      metric: `${summary.activeContracts} Active`,
      icon: CalendarClock,
    },
    {
      title: 'Payment Reminders',
      desc: 'Automated -7d / -3d / 0d / +3d / +7d reminder queue across Email & In-App portal alerts.',
      href: '/admin/reminders',
      metric: `${summary.dueReminders} Scheduled`,
      icon: BellRing,
    },
    {
      title: 'Expenses',
      desc: 'Track Hosting, Domains, Software, APIs, Infrastructure, Payroll & Marketing spending.',
      href: '/admin/expenses',
      metric: formatMoney(summary.totalExpenses, 'INR'),
      icon: Receipt,
    },
    {
      title: 'Financial Reports',
      desc: 'Profit & Loss, client-wise revenue breakdown, and one-click CSV & PDF exports.',
      href: '/admin/reports',
      metric: `Net ${formatMoney(summary.netCashFlow, 'INR')}`,
      icon: BadgeIndianRupee,
    },
  ];

  return (
    <PlatformLayout
      title="Financial Overview"
      subtitle="Centralized cash flow, invoiced receivables, maintenance recurring revenue & expense tracking."
      actions={
        <div className="flex gap-2">
          <Link
            to="/admin/invoices"
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#7C3AED] text-white text-xs font-bold"
          >
            + New Invoice
          </Link>
        </div>
      }
    >
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
        <div className="p-4 rounded-2xl bg-[#110F1C] border border-white/[0.08]">
          <div className="text-[10px] font-mono uppercase text-white/45">Total Invoiced</div>
          <div className="text-lg font-extrabold text-white mt-1">
            {formatMoney(summary.totalInvoiced, 'INR')}
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-[#110F1C] border border-emerald-500/20">
          <div className="text-[10px] font-mono uppercase text-emerald-300/80">Collected</div>
          <div className="text-lg font-extrabold text-emerald-300 mt-1">
            {formatMoney(summary.totalCollected, 'INR')}
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-[#110F1C] border border-amber-500/20">
          <div className="text-[10px] font-mono uppercase text-amber-300/80">Pending</div>
          <div className="text-lg font-extrabold text-amber-300 mt-1">
            {formatMoney(summary.totalPending, 'INR')}
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-[#110F1C] border border-red-500/20">
          <div className="text-[10px] font-mono uppercase text-red-300/80">Overdue</div>
          <div className="text-lg font-extrabold text-red-300 mt-1">
            {formatMoney(summary.totalOverdue, 'INR')}
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-[#110F1C] border border-white/[0.08]">
          <div className="text-[10px] font-mono uppercase text-white/45">Expenses</div>
          <div className="text-lg font-extrabold text-rose-300 mt-1">
            {formatMoney(summary.totalExpenses, 'INR')}
          </div>
        </div>
        <div className="p-4 rounded-2xl bg-[#110F1C] border border-[#8B5CF6]/30">
          <div className="text-[10px] font-mono uppercase text-[#C4B5FD]">Net Cash Flow</div>
          <div className="text-lg font-extrabold text-white mt-1">
            {formatMoney(summary.netCashFlow, 'INR')}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {modules.map((mod) => {
          const Icon = mod.icon;
          return (
            <Link
              key={mod.href}
              to={mod.href}
              className="p-6 rounded-2xl bg-[#110F1C] border border-white/[0.08] hover:border-[#8B5CF6]/50 transition-all space-y-3 group"
            >
              <div className="flex items-center justify-between">
                <div className="w-10 h-10 rounded-xl bg-[#8B5CF6]/15 border border-[#8B5CF6]/30 flex items-center justify-center text-[#C4B5FD]">
                  <Icon className="w-5 h-5" />
                </div>
                <span className="text-xs font-mono font-bold text-[#C4B5FD]">{mod.metric}</span>
              </div>
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-1.5 group-hover:text-[#C4B5FD]">
                  <span>{mod.title}</span>
                  <ArrowUpRight className="w-4 h-4" />
                </h3>
                <p className="text-xs text-white/55 mt-1 leading-relaxed">{mod.desc}</p>
              </div>
            </Link>
          );
        })}
      </div>
    </PlatformLayout>
  );
}
