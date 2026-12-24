import { useMemo, useState } from 'react';
import { ArrowRightCircle, FileSpreadsheet, Plus, Trash2, X } from 'lucide-react';
import PlatformLayout from '../components/PlatformLayout';
import { usePlatform } from '../platformContext';
import type { CurrencyCode, InvoiceItem, Quotation } from '../types';
import { formatMoney } from '../utils/billingHelpers';

export default function AdminQuotationsPage() {
  const {
    clients,
    quotations,
    addQuotation,
    updateQuotation,
    deleteQuotation,
    convertQuotationToInvoice,
  } = usePlatform();

  const [showModal, setShowModal] = useState(false);
  const [clientId, setClientId] = useState(clients[0]?.id || '');
  const [title, setTitle] = useState('');
  const [currency, setCurrency] = useState<CurrencyCode>('INR');
  const [issueDate, setIssueDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [validUntil, setValidUntil] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 14);
    return d.toISOString().split('T')[0];
  });
  const [discountAmount, setDiscountAmount] = useState('0');
  const [notes, setNotes] = useState('');
  const [items, setItems] = useState<InvoiceItem[]>([
    {
      id: 'q-1',
      description: 'Custom Web / Software Development Scope',
      quantity: 1,
      unitPrice: 45000,
      discountAmount: 0,
      taxRate: 0,
      lineTotal: 45000,
    },
  ]);
  const [feedback, setFeedback] = useState<string | null>(null);

  const subtotal = useMemo(
    () => items.reduce((s, i) => s + i.quantity * i.unitPrice, 0),
    [items]
  );
  const totalAmount = Math.max(0, subtotal - (Number(discountAmount) || 0));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cl = clients.find((c) => c.id === clientId);
    addQuotation({
      clientId: cl?.id,
      clientName: cl?.name || 'Prospective Client',
      companyName: cl?.company || 'External Lead',
      title: title.trim() || items[0]?.description || 'Software Proposal',
      issueDate,
      validUntil,
      currency,
      items,
      subtotal,
      discountAmount: Number(discountAmount) || 0,
      taxAmount: 0,
      totalAmount,
      status: 'sent',
      notes: notes.trim() || undefined,
    });
    setShowModal(false);
    setTitle('');
    setNotes('');
  };

  return (
    <PlatformLayout
      title="Quotations & Commercial Proposals"
      subtitle="Draft itemized software & maintenance quotations and convert accepted quotes directly into invoices."
      actions={
        <button
          onClick={() => setShowModal(true)}
          className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#7C3AED] text-white text-xs font-bold flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          <span>New Quotation</span>
        </button>
      }
    >
      {feedback && (
        <div className="p-3.5 rounded-2xl bg-[#8B5CF6]/15 border border-[#8B5CF6]/35 text-xs text-[#E9D5FF] flex items-center justify-between">
          <span>{feedback}</span>
          <button onClick={() => setFeedback(null)}><X className="w-4 h-4" /></button>
        </div>
      )}

      {quotations.length === 0 ? (
        <div className="p-12 rounded-2xl bg-[#110F1C] border border-white/[0.08] text-center space-y-2">
          <FileSpreadsheet className="w-9 h-9 text-[#C4B5FD] mx-auto opacity-75" />
          <div className="text-sm font-bold text-white">No Quotations Created Yet</div>
          <p className="text-xs text-white/50">Build commercial quotes and convert approved estimates directly into client invoices.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {quotations.map((q) => (
            <div key={q.id} className="p-5 rounded-2xl bg-[#110F1C] border border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-[#C4B5FD]">{q.quotationNumber}</span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-mono uppercase bg-white/[0.06] text-white/75">
                    {q.status}
                  </span>
                </div>
                <div className="text-sm font-bold text-white">{q.title}</div>
                <div className="text-white/55">
                  {q.companyName} ({q.clientName}) • Valid until {q.validUntil}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="text-right mr-2">
                  <div className="text-base font-extrabold text-white">{formatMoney(q.totalAmount, q.currency)}</div>
                </div>

                {q.status !== 'converted' && (
                  <>
                    <select
                      value={q.status}
                      onChange={(e) => updateQuotation(q.id, { status: e.target.value as Quotation['status'] })}
                      className="px-2.5 py-1.5 rounded-lg bg-black/40 border border-white/[0.1] text-white"
                    >
                      <option value="draft">Draft</option>
                      <option value="sent">Sent</option>
                      <option value="accepted">Accepted</option>
                      <option value="rejected">Rejected</option>
                    </select>
                    <button
                      onClick={() => {
                        const inv = convertQuotationToInvoice(q.id);
                        if (inv) setFeedback(`Converted ${q.quotationNumber} into Invoice ${inv.invoiceNumber}.`);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-[#8B5CF6] text-white font-bold flex items-center gap-1"
                    >
                      <ArrowRightCircle className="w-3.5 h-3.5" />
                      <span>Convert to Invoice</span>
                    </button>
                  </>
                )}

                <button
                  onClick={() => deleteQuotation(q.id)}
                  className="p-2 rounded-lg bg-white/[0.04] hover:bg-red-500/20 text-white/50 hover:text-red-400"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={handleSubmit} className="w-full max-w-2xl bg-[#110F1C] border border-white/[0.14] rounded-2xl p-6 space-y-4 text-xs">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">Create Commercial Quotation</h3>
              <button type="button" onClick={() => setShowModal(false)}><X className="w-4 h-4 text-white/60" /></button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] font-mono uppercase text-white/50 block mb-1">Client</label>
                <select value={clientId} onChange={(e) => setClientId(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-white">
                  <option value="">General Prospect</option>
                  {clients.map((c) => <option key={c.id} value={c.id}>{c.company} ({c.name})</option>)}
                </select>
              </div>
              <div>
                <label className="text-[10px] font-mono uppercase text-white/50 block mb-1">Title</label>
                <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Custom ERP & Mobile Application" className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-white" />
              </div>
            </div>

            <div className="space-y-2">
              {items.map((it, idx) => (
                <div key={it.id} className="grid grid-cols-12 gap-2 items-center bg-black/25 p-2 rounded-xl border border-white/[0.06]">
                  <input
                    required
                    value={it.description}
                    onChange={(e) =>
                      setItems((prev) =>
                        prev.map((x, i) => (i === idx ? { ...x, description: e.target.value } : x))
                      )
                    }
                    className="col-span-6 px-2.5 py-1.5 rounded-lg bg-black/40 border border-white/[0.1] text-white"
                  />
                  <input
                    type="number"
                    min={1}
                    value={it.quantity}
                    onChange={(e) =>
                      setItems((prev) =>
                        prev.map((x, i) =>
                          i === idx
                            ? {
                                ...x,
                                quantity: Number(e.target.value) || 1,
                                lineTotal: (Number(e.target.value) || 1) * x.unitPrice,
                              }
                            : x
                        )
                      )
                    }
                    className="col-span-2 px-2 py-1.5 rounded-lg bg-black/40 border border-white/[0.1] text-white"
                  />
                  <input
                    type="number"
                    min={0}
                    value={it.unitPrice}
                    onChange={(e) =>
                      setItems((prev) =>
                        prev.map((x, i) =>
                          i === idx
                            ? {
                                ...x,
                                unitPrice: Number(e.target.value) || 0,
                                lineTotal: x.quantity * (Number(e.target.value) || 0),
                              }
                            : x
                        )
                      )
                    }
                    className="col-span-3 px-2 py-1.5 rounded-lg bg-black/40 border border-white/[0.1] text-white"
                  />
                  <button
                    type="button"
                    onClick={() => items.length > 1 && setItems((prev) => prev.filter((_, i) => i !== idx))}
                    className="col-span-1 text-white/40 hover:text-red-400 flex justify-center"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={() =>
                  setItems((prev) => [
                    ...prev,
                    { id: `q-${Date.now()}`, description: '', quantity: 1, unitPrice: 0, discountAmount: 0, taxRate: 0, lineTotal: 0 },
                  ])
                }
                className="text-[#C4B5FD] hover:underline font-semibold"
              >
                + Add Line Item
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="text-[10px] font-mono uppercase text-white/50 block mb-1">Currency</label>
                <select value={currency} onChange={(e) => setCurrency(e.target.value as CurrencyCode)} className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-white">
                  <option value="INR">INR</option>
                  <option value="USD">USD</option>
                </select>
              </div>
              <div>
                <label className="text-[10px] font-mono uppercase text-white/50 block mb-1">Discount</label>
                <input type="number" min={0} value={discountAmount} onChange={(e) => setDiscountAmount(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-white" />
              </div>
              <div>
                <label className="text-[10px] font-mono uppercase text-white/50 block mb-1">Issue Date</label>
                <input type="date" value={issueDate} onChange={(e) => setIssueDate(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-white" />
              </div>
              <div>
                <label className="text-[10px] font-mono uppercase text-white/50 block mb-1">Valid Until</label>
                <input type="date" value={validUntil} onChange={(e) => setValidUntil(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-white" />
              </div>
            </div>

            <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Notes & assumptions..." className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-white" />

            <div className="flex items-center justify-between pt-2">
              <div className="font-bold text-white">Estimated Total: {formatMoney(totalAmount, currency)}</div>
              <div className="flex gap-2">
                <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 rounded-xl bg-white/[0.06] text-white/70">Cancel</button>
                <button type="submit" className="px-5 py-2 rounded-xl bg-[#8B5CF6] text-white font-bold">Save Quotation</button>
              </div>
            </div>
          </form>
        </div>
      )}
    </PlatformLayout>
  );
}
