import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Plus,
  Printer,
  Search,
  ShieldCheck,
  UserCheck,
  Wallet,
  X,
} from 'lucide-react';
import PlatformLayout from '../components/PlatformLayout';
import { usePlatform } from '../platformContext';
import type { PaymentMethod } from '../types';
import {
  formatMoney,
  getEffectiveInvoiceStatus,
  printReceiptDocument,
} from '../utils/billingHelpers';

export default function AdminPaymentsPage() {
  const {
    invoices,
    payments,
    receipts,
    billingSettings,
    recordManualPayment,
  } = usePlatform();

  const [search, setSearch] = useState('');
  const [sourceFilter, setSourceFilter] = useState<'all' | 'razorpay_verified' | 'admin_manual'>('all');
  const [showModal, setShowModal] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const payableInvoices = useMemo(
    () =>
      invoices.filter((inv) => {
        const st = getEffectiveInvoiceStatus(inv);
        return st !== 'paid' && st !== 'cancelled' && st !== 'draft';
      }),
    [invoices]
  );

  const [selectedInvoiceId, setSelectedInvoiceId] = useState<string>(payableInvoices[0]?.id || '');
  const selectedInvoice =
    invoices.find((i) => i.id === selectedInvoiceId) || payableInvoices[0];

  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState<PaymentMethod>('upi');
  const [paymentDate, setPaymentDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [txRef, setTxRef] = useState('');
  const [proofUrl, setProofUrl] = useState('');
  const [notes, setNotes] = useState('');
  const [sendReceipt, setSendReceipt] = useState(true);

  const openModal = () => {
    const first = payableInvoices[0];
    setSelectedInvoiceId(first?.id || '');
    setAmount(first ? String(first.balanceDue || first.totalAmount) : '');
    setMethod('upi');
    setTxRef('');
    setProofUrl('');
    setNotes('');
    setShowModal(true);
  };

  const handleInvoiceSelect = (invId: string) => {
    setSelectedInvoiceId(invId);
    const inv = invoices.find((i) => i.id === invId);
    if (inv) {
      setAmount(String(inv.balanceDue || inv.totalAmount));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedInvoice) {
      setFeedback('Select an unpaid or partially paid invoice to record a payment.');
      return;
    }
    const numericAmt = Math.max(0, Number(amount) || 0);
    if (numericAmt <= 0) return;

    const p = await recordManualPayment({
      invoiceId: selectedInvoice.id,
      amount: numericAmt,
      method,
      paymentDate,
      transactionRef: txRef.trim() || undefined,
      proofUrl: proofUrl.trim() || undefined,
      notes: notes.trim() || undefined,
      sendReceipt,
    });

    setShowModal(false);
    if (p) {
      setFeedback(
        `Recorded ${formatMoney(p.amount, p.currency)} manual ${p.paymentMethod.toUpperCase()} payment for ${selectedInvoice.invoiceNumber}. Official receipt generated.`
      );
    }
  };

  const filteredPayments = useMemo(() => {
    const q = search.trim().toLowerCase();
    return payments.filter((p) => {
      if (sourceFilter !== 'all' && p.paymentSource !== sourceFilter) return false;
      if (!q) return true;
      return (
        p.companyName.toLowerCase().includes(q) ||
        p.invoiceNumber.toLowerCase().includes(q) ||
        (p.transactionReference || '').toLowerCase().includes(q) ||
        p.paymentMethod.toLowerCase().includes(q)
      );
    });
  }, [payments, sourceFilter, search]);

  return (
    <PlatformLayout
      title="Payments & Receipts Ledger"
      subtitle="Distinguishes Razorpay gateway-verified payments from admin-recorded manual Cash, UPI, Bank Transfer, NEFT, IMPS & Cheque settlements."
      actions={
        <button
          onClick={openModal}
          className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#7C3AED] text-white text-xs font-bold flex items-center gap-1.5 shadow-[0_6px_20px_rgba(139,92,246,0.3)]"
        >
          <Plus className="w-4 h-4" />
          <span>Record Manual Payment</span>
        </button>
      }
    >
      {feedback && (
        <div className="p-3.5 rounded-2xl bg-emerald-500/15 border border-emerald-500/35 text-xs text-emerald-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>{feedback}</span>
          </div>
          <button onClick={() => setFeedback(null)}><X className="w-4 h-4" /></button>
        </div>
      )}

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5 text-[11px] font-mono">
          {[
            { id: 'all' as const, label: `All (${payments.length})` },
            {
              id: 'razorpay_verified' as const,
              label: `Razorpay Verified (${payments.filter((p) => !p.isManual).length})`,
            },
            {
              id: 'admin_manual' as const,
              label: `Admin Manual (${payments.filter((p) => p.isManual).length})`,
            },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setSourceFilter(tab.id)}
              className={`px-3 py-1.5 rounded-xl border transition-all ${
                sourceFilter === tab.id
                  ? 'bg-[#8B5CF6] border-[#8B5CF6] text-white font-bold'
                  : 'bg-[#110F1C] border-white/[0.08] text-white/60'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-64">
          <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-white/40" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search client, UTR, method..."
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#110F1C] border border-white/[0.08] text-xs text-white"
          />
        </div>
      </div>

      {filteredPayments.length === 0 ? (
        <div className="p-12 rounded-2xl bg-[#110F1C] border border-white/[0.08] text-center space-y-3">
          <Wallet className="w-9 h-9 text-[#C4B5FD] mx-auto opacity-75" />
          <div className="text-sm font-bold text-white">No payments recorded yet</div>
          <p className="text-xs text-white/50">
            Completed Razorpay online transactions and manual payments recorded by admins appear here with downloadable official receipts.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredPayments.map((p) => {
            const receipt = receipts.find((r) => r.paymentId === p.id);
            const inv = invoices.find((i) => i.id === p.invoiceId);
            return (
              <div
                key={p.id}
                className="p-4 sm:p-5 rounded-2xl bg-[#110F1C] border border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-sm text-white">{p.companyName || p.clientName}</span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-mono uppercase inline-flex items-center gap-1 ${
                        p.isManual
                          ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                          : 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                      }`}
                    >
                      {p.isManual ? <UserCheck className="w-3 h-3" /> : <ShieldCheck className="w-3 h-3" />}
                      {p.isManual ? 'Admin Manual' : 'Razorpay Verified'}
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-mono uppercase bg-white/[0.06] text-white/75">
                      {p.paymentMethod.replace('_', ' ')}
                    </span>
                  </div>
                  <div className="text-white/60">
                    Invoice: <strong className="text-[#C4B5FD]">{inv?.invoiceNumber || p.invoiceNumber || p.invoiceId.slice(0, 8)}</strong>
                    {p.transactionReference ? ` · Ref: ${p.transactionReference}` : ''}
                    {p.recordedBy ? ` · Recorded by: ${p.recordedBy}` : ''}
                  </div>
                  {p.notes && <div className="text-[11px] text-white/45">{p.notes}</div>}
                </div>

                <div className="flex items-center gap-3 justify-between sm:justify-end">
                  <div className="text-left sm:text-right">
                    <div className="text-base font-extrabold text-emerald-300">
                      {formatMoney(p.amount, p.currency)}
                    </div>
                    <div className="text-[10px] font-mono text-white/45">
                      {new Date(p.paymentDate).toLocaleString()}
                    </div>
                  </div>

                  {receipt && (
                    <button
                      onClick={() => printReceiptDocument(receipt, inv, billingSettings)}
                      className="px-3 py-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.08] text-white font-semibold flex items-center gap-1.5"
                    >
                      <Printer className="w-3.5 h-3.5 text-[#C4B5FD]" />
                      <span>Receipt</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Manual Payment Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmit}
            className="w-full max-w-lg bg-[#110F1C] border border-white/[0.14] rounded-2xl p-6 space-y-4 text-xs"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">Record Manual Payment</h3>
              <button type="button" onClick={() => setShowModal(false)}><X className="w-4 h-4 text-white/60" /></button>
            </div>

            <div>
              <label className="text-[10px] font-mono uppercase text-white/50 block mb-1">Invoice</label>
              <select
                required
                value={selectedInvoiceId}
                onChange={(e) => handleInvoiceSelect(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-white"
              >
                {payableInvoices.length === 0 && <option value="">No unpaid invoices available</option>}
                {payableInvoices.map((inv) => (
                  <option key={inv.id} value={inv.id}>
                    {inv.invoiceNumber} — {inv.companyName} (Bal: {formatMoney(inv.balanceDue, inv.currency)})
                  </option>
                ))}
              </select>
            </div>

            {selectedInvoice && (
              <div className="p-3 rounded-xl bg-white/[0.03] border border-white/[0.07] flex justify-between">
                <div>
                  <div className="font-bold text-white">{selectedInvoice.title}</div>
                  <div className="text-white/50">Total: {formatMoney(selectedInvoice.totalAmount, selectedInvoice.currency)}</div>
                </div>
                <div className="text-right">
                  <div className="text-[10px] font-mono uppercase text-amber-300">Balance Due</div>
                  <div className="font-bold text-amber-300">{formatMoney(selectedInvoice.balanceDue, selectedInvoice.currency)}</div>
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] font-mono uppercase text-white/50 block mb-1">
                  Amount Received (Partial or Full)
                </label>
                <input
                  required
                  type="number"
                  step="0.01"
                  min={1}
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-white"
                />
              </div>

              <div>
                <label className="text-[10px] font-mono uppercase text-white/50 block mb-1">Payment Method</label>
                <select
                  value={method}
                  onChange={(e) => setMethod(e.target.value as PaymentMethod)}
                  className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-white"
                >
                  <option value="upi">UPI</option>
                  <option value="cash">Cash</option>
                  <option value="bank_transfer">Bank Transfer</option>
                  <option value="neft">NEFT</option>
                  <option value="imps">IMPS</option>
                  <option value="cheque">Cheque</option>
                  <option value="razorpay">Razorpay</option>
                  <option value="other">Other</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] font-mono uppercase text-white/50 block mb-1">Payment Date</label>
                <input type="date" value={paymentDate} onChange={(e) => setPaymentDate(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-white" />
              </div>
              <div>
                <label className="text-[10px] font-mono uppercase text-white/50 block mb-1">Transaction / UTR / Cheque Ref</label>
                <input value={txRef} onChange={(e) => setTxRef(e.target.value)} placeholder="e.g. UTR89421001" className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-white" />
              </div>
            </div>

            <div>
              <label className="text-[10px] font-mono uppercase text-white/50 block mb-1">Payment Proof URL (Optional)</label>
              <input type="url" value={proofUrl} onChange={(e) => setProofUrl(e.target.value)} placeholder="https://..." className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-white" />
            </div>

            <div>
              <label className="text-[10px] font-mono uppercase text-white/50 block mb-1">Notes</label>
              <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-white" />
            </div>

            <label className="flex items-center gap-2 text-white/80 cursor-pointer">
              <input type="checkbox" checked={sendReceipt} onChange={(e) => setSendReceipt(e.target.checked)} className="accent-[#8B5CF6]" />
              <span>Dispatch payment receipt email notification if configured</span>
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 rounded-xl bg-white/[0.06] text-white/70">Cancel</button>
              <button type="submit" className="px-5 py-2 rounded-xl bg-emerald-500 text-slate-950 font-bold">
                Record Payment & Issue Receipt
              </button>
            </div>
          </form>
        </div>
      )}
    </PlatformLayout>
  );
}
