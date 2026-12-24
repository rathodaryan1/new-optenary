import { useMemo } from 'react';
import { Download, FileSpreadsheet, Printer } from 'lucide-react';
import PlatformLayout from '../components/PlatformLayout';
import { usePlatform } from '../platformContext';
import {
  downloadCsvFile,
  formatMoney,
  getEffectiveInvoiceStatus,
  printFinancialReport,
} from '../utils/billingHelpers';

export default function AdminReportsPage() {
  const { clients, invoices, payments, expenses, billingSettings } = usePlatform();

  const report = useMemo(() => {
    const activeInvs = invoices.filter((i) => i.status !== 'cancelled' && i.status !== 'draft');
    const totalInvoiced = activeInvs.reduce((s, i) => s + i.totalAmount, 0);
    const validPayments = payments.filter((p) => p.status === 'captured' || p.status === 'verified');
    const totalCollected = validPayments.reduce((s, p) => s + p.amount, 0);
    const outstanding = activeInvs.reduce((s, i) => s + i.balanceDue, 0);
    const overdue = activeInvs
      .filter((i) => getEffectiveInvoiceStatus(i) === 'overdue')
      .reduce((s, i) => s + i.balanceDue, 0);

    const maintenanceRevenue = activeInvs
      .filter((i) => i.type === 'maintenance')
      .reduce((s, i) => s + i.paidAmount, 0);
    const projectRevenue = activeInvs
      .filter((i) => i.type !== 'maintenance')
      .reduce((s, i) => s + i.paidAmount, 0);

    const totalExpenses = expenses.reduce((s, e) => s + e.amount, 0);
    const netCashFlow = totalCollected - totalExpenses;

    // Monthly Revenue vs Expenses (last 6 months)
    const months: Array<{ month: string; revenue: number; expenses: number; net: number }> = [];
    const now = new Date();
    for (let i = 5; i >= 0; i -= 1) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleString('en-US', { month: 'short', year: 'numeric' });
      const rev = validPayments
        .filter((p) => p.paymentDate.startsWith(key))
        .reduce((s, p) => s + p.amount, 0);
      const exp = expenses
        .filter((e) => e.expenseDate.startsWith(key))
        .reduce((s, e) => s + e.amount, 0);
      months.push({ month: label, revenue: rev, expenses: exp, net: rev - exp });
    }

    // Client-wise breakdown
    const clientRows = clients.map((c) => {
      const cInvs = activeInvs.filter((i) => i.clientId === c.id);
      const invoiced = cInvs.reduce((s, i) => s + i.totalAmount, 0);
      const collected = validPayments
        .filter((p) => p.clientId === c.id)
        .reduce((s, p) => s + p.amount, 0);
      const pending = cInvs.reduce((s, i) => s + i.balanceDue, 0);
      return {
        client: `${c.company} (${c.name})`,
        invoiced,
        collected,
        pending,
      };
    });

    // Payment method breakdown
    const methodMap = new Map<string, number>();
    validPayments.forEach((p) => {
      const key = `${p.paymentMethod.toUpperCase()} (${p.isManual ? 'Manual' : 'Razorpay'})`;
      methodMap.set(key, (methodMap.get(key) || 0) + p.amount);
    });

    return {
      totalInvoiced,
      totalCollected,
      outstanding,
      overdue,
      maintenanceRevenue,
      projectRevenue,
      totalExpenses,
      netCashFlow,
      months,
      clientRows,
      methods: Array.from(methodMap.entries()),
    };
  }, [clients, invoices, payments, expenses]);

  const handleExportCsv = () => {
    downloadCsvFile(
      `optenary-financial-report-${new Date().toISOString().split('T')[0]}.csv`,
      ['Client', 'Invoiced (INR)', 'Collected (INR)', 'Outstanding (INR)'],
      report.clientRows.map((r) => [r.client, r.invoiced, r.collected, r.pending])
    );
  };

  const handleExportPdf = () => {
    printFinancialReport({
      title: 'Optenary Financial Performance & Cash Flow Report',
      generatedAt: new Date().toLocaleString(),
      kpis: [
        { label: 'Total Invoiced', value: formatMoney(report.totalInvoiced, 'INR') },
        { label: 'Collected Revenue', value: formatMoney(report.totalCollected, 'INR') },
        { label: 'Outstanding', value: formatMoney(report.outstanding, 'INR') },
        { label: 'Overdue', value: formatMoney(report.overdue, 'INR') },
        { label: 'Total Expenses', value: formatMoney(report.totalExpenses, 'INR') },
        { label: 'Net Cash Flow', value: formatMoney(report.netCashFlow, 'INR') },
      ],
      monthlyBreakdown: report.months.map((m) => ({
        month: m.month,
        revenue: formatMoney(m.revenue, 'INR'),
        expenses: formatMoney(m.expenses, 'INR'),
        net: formatMoney(m.net, 'INR'),
      })),
      clientBreakdown: report.clientRows.map((c) => ({
        client: c.client,
        invoiced: formatMoney(c.invoiced, 'INR'),
        collected: formatMoney(c.collected, 'INR'),
        pending: formatMoney(c.pending, 'INR'),
      })),
      settings: billingSettings,
    });
  };

  return (
    <PlatformLayout
      title="Financial Reports & Exports"
      subtitle="Verified Profit & Loss, client-wise collections, maintenance vs project revenue split, and CSV / PDF exports."
      actions={
        <div className="flex flex-wrap gap-2">
          <button
            onClick={handleExportCsv}
            className="px-3.5 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] border border-white/[0.1] text-xs font-semibold text-white flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5 text-[#C4B5FD]" />
            <span>Export CSV</span>
          </button>
          <button
            onClick={handleExportPdf}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#7C3AED] text-white text-xs font-bold flex items-center gap-1.5"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Export PDF Report</span>
          </button>
        </div>
      }
    >
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-[#110F1C] border border-white/[0.08]">
          <div className="text-[10px] font-mono uppercase text-white/45">Total Invoiced</div>
          <div className="text-xl font-extrabold text-white mt-1">{formatMoney(report.totalInvoiced, 'INR')}</div>
        </div>
        <div className="p-4 rounded-2xl bg-[#110F1C] border border-emerald-500/20">
          <div className="text-[10px] font-mono uppercase text-emerald-300/80">Collected Revenue</div>
          <div className="text-xl font-extrabold text-emerald-300 mt-1">{formatMoney(report.totalCollected, 'INR')}</div>
        </div>
        <div className="p-4 rounded-2xl bg-[#110F1C] border border-amber-500/20">
          <div className="text-[10px] font-mono uppercase text-amber-300/80">Outstanding / Overdue</div>
          <div className="text-xl font-extrabold text-amber-300 mt-1">{formatMoney(report.outstanding, 'INR')}</div>
          <div className="text-[11px] font-mono text-red-300">Overdue: {formatMoney(report.overdue, 'INR')}</div>
        </div>
        <div className="p-4 rounded-2xl bg-[#110F1C] border border-[#8B5CF6]/30">
          <div className="text-[10px] font-mono uppercase text-[#C4B5FD]">Net Cash Flow</div>
          <div className="text-xl font-extrabold text-white mt-1">{formatMoney(report.netCashFlow, 'INR')}</div>
          <div className="text-[11px] font-mono text-rose-300">Expenses: {formatMoney(report.totalExpenses, 'INR')}</div>
        </div>
      </div>

      {/* Revenue Split & Methods */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-6 rounded-2xl bg-[#110F1C] border border-white/[0.08] space-y-3 text-xs">
          <div className="font-bold text-white uppercase font-mono">Maintenance vs Project Collections</div>
          <div className="grid grid-cols-2 gap-3">
            <div className="p-4 rounded-xl bg-white/[0.02] border border-white/[0.06]">
              <div className="text-white/50">Maintenance Revenue</div>
              <div className="text-lg font-extrabold text-[#C4B5FD] mt-1">{formatMoney(report.maintenanceRevenue, 'INR')}</div>
            </div>
            <div className="p-4 rounded-xl bg-white/[0.02] border border-white/[0.06]">
              <div className="text-white/50">Project / Retainer Revenue</div>
              <div className="text-lg font-extrabold text-emerald-300 mt-1">{formatMoney(report.projectRevenue, 'INR')}</div>
            </div>
          </div>
        </div>

        <div className="p-6 rounded-2xl bg-[#110F1C] border border-white/[0.08] space-y-3 text-xs">
          <div className="font-bold text-white uppercase font-mono">Payment Method Breakdown</div>
          {report.methods.length === 0 ? (
            <div className="text-white/45 py-4">No payments settled yet.</div>
          ) : (
            <div className="grid grid-cols-2 gap-2.5">
              {report.methods.map(([m, amt]) => (
                <div key={m} className="p-3 rounded-xl bg-white/[0.02] border border-white/[0.06] flex justify-between">
                  <span className="text-white/70">{m}</span>
                  <strong className="text-white">{formatMoney(amt, 'INR')}</strong>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Monthly P&L Table */}
      <div className="p-6 rounded-2xl bg-[#110F1C] border border-white/[0.08] space-y-4">
        <div className="flex items-center gap-2 text-xs font-bold uppercase font-mono text-white">
          <FileSpreadsheet className="w-4 h-4 text-[#C4B5FD]" />
          <span>Monthly Cash Flow Summary</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-white/[0.08] text-white/45 font-mono uppercase text-[10px]">
              <tr>
                <th className="py-2">Month</th>
                <th className="py-2 text-right">Collected Revenue</th>
                <th className="py-2 text-right">Expenses</th>
                <th className="py-2 text-right">Net Cash Flow</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {report.months.map((m) => (
                <tr key={m.month}>
                  <td className="py-2.5 font-semibold text-white">{m.month}</td>
                  <td className="py-2.5 text-right text-emerald-300 font-mono">{formatMoney(m.revenue, 'INR')}</td>
                  <td className="py-2.5 text-right text-rose-300 font-mono">{formatMoney(m.expenses, 'INR')}</td>
                  <td className="py-2.5 text-right text-white font-bold font-mono">{formatMoney(m.net, 'INR')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Client-wise Breakdown */}
      <div className="p-6 rounded-2xl bg-[#110F1C] border border-white/[0.08] space-y-4">
        <div className="text-xs font-bold uppercase font-mono text-white">Client-Wise Revenue Summary</div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-white/[0.08] text-white/45 font-mono uppercase text-[10px]">
              <tr>
                <th className="py-2">Client</th>
                <th className="py-2 text-right">Invoiced</th>
                <th className="py-2 text-right">Collected</th>
                <th className="py-2 text-right">Outstanding</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {report.clientRows.map((c, idx) => (
                <tr key={idx}>
                  <td className="py-2.5 font-semibold text-white">{c.client}</td>
                  <td className="py-2.5 text-right font-mono text-white">{formatMoney(c.invoiced, 'INR')}</td>
                  <td className="py-2.5 text-right font-mono text-emerald-300">{formatMoney(c.collected, 'INR')}</td>
                  <td className="py-2.5 text-right font-mono text-amber-300">{formatMoney(c.pending, 'INR')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </PlatformLayout>
  );
}
