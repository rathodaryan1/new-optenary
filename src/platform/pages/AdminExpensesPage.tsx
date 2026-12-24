import { useMemo, useState } from 'react';
import { Plus, Receipt, Search, Trash2, X } from 'lucide-react';
import PlatformLayout from '../components/PlatformLayout';
import { usePlatform } from '../platformContext';
import type { CurrencyCode, ExpenseCategory, PaymentMethod } from '../types';
import { formatMoney } from '../utils/billingHelpers';

const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'Hosting',
  'Domains',
  'Software',
  'API Services',
  'Infrastructure',
  'Employee Payments',
  'Marketing',
  'Hardware',
  'Other',
];

export default function AdminExpensesPage() {
  const { expenses, payments, addExpense, deleteExpense } = usePlatform();

  const [categoryFilter, setCategoryFilter] = useState<'all' | ExpenseCategory>('all');
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('Hosting');
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState<CurrencyCode>('INR');
  const [expenseDate, setExpenseDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('bank_transfer');
  const [vendor, setVendor] = useState('');
  const [notes, setNotes] = useState('');
  const [receiptUrl, setReceiptUrl] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return expenses.filter((e) => {
      if (categoryFilter !== 'all' && e.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        e.title.toLowerCase().includes(q) ||
        e.vendor.toLowerCase().includes(q) ||
        e.category.toLowerCase().includes(q)
      );
    });
  }, [expenses, categoryFilter, search]);

  const totalExpenses = useMemo(
    () => expenses.reduce((s, e) => s + e.amount, 0),
    [expenses]
  );
  const totalRevenue = useMemo(
    () =>
      payments
        .filter((p) => p.status === 'captured' || p.status === 'verified')
        .reduce((s, p) => s + p.amount, 0),
    [payments]
  );

  const categoryBreakdown = useMemo(() => {
    const map = new Map<ExpenseCategory, number>();
    EXPENSE_CATEGORIES.forEach((c) => map.set(c, 0));
    expenses.forEach((e) => map.set(e.category, (map.get(e.category) || 0) + e.amount));
    return Array.from(map.entries()).filter(([, v]) => v > 0);
  }, [expenses]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    addExpense({
      title: title.trim(),
      category,
      amount: Math.max(0, Number(amount) || 0),
      currency,
      expenseDate,
      paymentMethod,
      vendor: vendor.trim() || 'Direct Vendor',
      notes: notes.trim() || undefined,
      receiptUrl: receiptUrl.trim() || undefined,
    });
    setTitle('');
    setAmount('');
    setVendor('');
    setNotes('');
    setReceiptUrl('');
    setShowModal(false);
  };

  return (
    <PlatformLayout
      title="Business Expenses & Cost Ledger"
      subtitle="Track hosting, domains, software, AI APIs, payroll & hardware spending against collected revenue."
      actions={
        <button
          onClick={() => setShowModal(true)}
          className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#7C3AED] text-white text-xs font-bold flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          <span>Record Expense</span>
        </button>
      }
    >
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-5 rounded-2xl bg-[#110F1C] border border-white/[0.08]">
          <div className="text-[11px] font-mono uppercase text-white/45">Total Collected Revenue</div>
          <div className="text-2xl font-extrabold text-emerald-300 mt-1">{formatMoney(totalRevenue, 'INR')}</div>
        </div>
        <div className="p-5 rounded-2xl bg-[#110F1C] border border-rose-500/20">
          <div className="text-[11px] font-mono uppercase text-rose-300/80">Total Expenses</div>
          <div className="text-2xl font-extrabold text-rose-300 mt-1">{formatMoney(totalExpenses, 'INR')}</div>
        </div>
        <div className="p-5 rounded-2xl bg-[#110F1C] border border-[#8B5CF6]/30">
          <div className="text-[11px] font-mono uppercase text-[#C4B5FD]">Net Margin</div>
          <div className="text-2xl font-extrabold text-white mt-1">{formatMoney(totalRevenue - totalExpenses, 'INR')}</div>
        </div>
      </div>

      {/* Category Breakdown */}
      {categoryBreakdown.length > 0 && (
        <div className="p-5 rounded-2xl bg-[#110F1C] border border-white/[0.08] space-y-3">
          <div className="text-xs font-bold uppercase font-mono text-white/75">Expense Category Distribution</div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            {categoryBreakdown.map(([cat, amt]) => (
              <div key={cat} className="p-3 rounded-xl bg-white/[0.02] border border-white/[0.06]">
                <div className="text-white/55">{cat}</div>
                <div className="font-bold text-white mt-0.5">{formatMoney(amt, 'INR')}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Filter & Search */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          <button
            onClick={() => setCategoryFilter('all')}
            className={`px-2.5 py-1.5 rounded-lg text-[10px] font-mono uppercase border ${
              categoryFilter === 'all' ? 'bg-[#8B5CF6] border-[#8B5CF6] text-white' : 'bg-[#110F1C] border-white/[0.08] text-white/55'
            }`}
          >
            All
          </button>
          {EXPENSE_CATEGORIES.map((c) => (
            <button
              key={c}
              onClick={() => setCategoryFilter(c)}
              className={`px-2.5 py-1.5 rounded-lg text-[10px] font-mono uppercase border ${
                categoryFilter === c ? 'bg-[#8B5CF6] border-[#8B5CF6] text-white' : 'bg-[#110F1C] border-white/[0.08] text-white/55'
              }`}
            >
              {c}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-64">
          <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-white/40" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search vendor or title..."
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#110F1C] border border-white/[0.08] text-xs text-white"
          />
        </div>
      </div>

      {/* Expense List */}
      {filtered.length === 0 ? (
        <div className="p-12 rounded-2xl bg-[#110F1C] border border-white/[0.08] text-center space-y-2">
          <Receipt className="w-9 h-9 text-[#C4B5FD] mx-auto opacity-75" />
          <div className="text-sm font-bold text-white">No Expenses Logged Yet</div>
          <p className="text-xs text-white/50">Log operational expenses to calculate real net profit & monthly P&L.</p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {filtered.map((exp) => (
            <div key={exp.id} className="p-4 rounded-2xl bg-[#110F1C] border border-white/[0.08] flex items-center justify-between gap-4 text-xs">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-sm text-white">{exp.title}</span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-mono uppercase bg-[#8B5CF6]/20 text-[#C4B5FD]">
                    {exp.category}
                  </span>
                </div>
                <div className="text-white/55">
                  Vendor: {exp.vendor} • Date: {exp.expenseDate} • Method: {exp.paymentMethod.replace('_', ' ').toUpperCase()}
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="font-extrabold text-rose-300 text-sm">{formatMoney(exp.amount, exp.currency)}</div>
                <button
                  onClick={() => deleteExpense(exp.id)}
                  className="p-2 rounded-xl bg-white/[0.04] hover:bg-red-500/20 text-white/50 hover:text-red-400"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={handleSubmit} className="w-full max-w-lg bg-[#110F1C] border border-white/[0.14] rounded-2xl p-6 space-y-4 text-xs">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">Record Business Expense</h3>
              <button type="button" onClick={() => setShowModal(false)}><X className="w-4 h-4 text-white/60" /></button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] font-mono uppercase text-white/50 block mb-1">Expense Title</label>
                <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Vercel Pro & Supabase" className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-white" />
              </div>
              <div>
                <label className="text-[10px] font-mono uppercase text-white/50 block mb-1">Category</label>
                <select value={category} onChange={(e) => setCategory(e.target.value as ExpenseCategory)} className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-white">
                  {EXPENSE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label className="text-[10px] font-mono uppercase text-white/50 block mb-1">Amount</label>
                <input required type="number" step="0.01" min={0} value={amount} onChange={(e) => setAmount(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-white" />
              </div>
              <div>
                <label className="text-[10px] font-mono uppercase text-white/50 block mb-1">Currency</label>
                <select value={currency} onChange={(e) => setCurrency(e.target.value as CurrencyCode)} className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-white">
                  <option value="INR">INR</option>
                  <option value="USD">USD</option>
                </select>
              </div>
              <div>
                <label className="text-[10px] font-mono uppercase text-white/50 block mb-1">Date</label>
                <input type="date" value={expenseDate} onChange={(e) => setExpenseDate(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-white" />
              </div>
              <div>
                <label className="text-[10px] font-mono uppercase text-white/50 block mb-1">Vendor</label>
                <input value={vendor} onChange={(e) => setVendor(e.target.value)} placeholder="e.g. AWS / Hostinger" className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-white" />
              </div>
              <div>
                <label className="text-[10px] font-mono uppercase text-white/50 block mb-1">Payment Method</label>
                <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)} className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-white">
                  <option value="bank_transfer">Bank Transfer</option>
                  <option value="upi">UPI</option>
                  <option value="cash">Cash</option>
                  <option value="neft">NEFT</option>
                  <option value="other">Corporate Card / Other</option>
                </select>
              </div>
              <div>
                <label className="text-[10px] font-mono uppercase text-white/50 block mb-1">Receipt URL (Opt)</label>
                <input type="url" value={receiptUrl} onChange={(e) => setReceiptUrl(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-white" />
              </div>
            </div>

            <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Notes (optional)" className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-white" />

            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 rounded-xl bg-white/[0.06] text-white/70">Cancel</button>
              <button type="submit" className="px-5 py-2 rounded-xl bg-[#8B5CF6] text-white font-bold">Save Expense</button>
            </div>
          </form>
        </div>
      )}
    </PlatformLayout>
  );
}
