import { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  CreditCard,
  Plus,
  Printer,
  Search,
  Send,
  Trash2,
  Wallet,
  X,
} from 'lucide-react';
import PlatformLayout from '../components/PlatformLayout';
import { usePlatform } from '../platformContext';
import type {
  CurrencyCode,
  GstMode,
  Invoice,
  InvoiceCategory,
  InvoiceDocumentType,
  InvoiceItem,
  InvoiceStatus,
} from '../types';
import {
  calculateInvoiceTotals,
  formatMoney,
  getEffectiveInvoiceStatus,
  printInvoiceDocument,
} from '../utils/billingHelpers';

export default function AdminInvoicesPage() {
  const {
    clients,
    projects,
    invoices,
    payments,
    billingSettings,
    addInvoice,
    updateInvoice,
    deleteInvoice,
    sendClientReminder,
  } = usePlatform();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | InvoiceStatus>('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [historyInvoice, setHistoryInvoice] = useState<Invoice | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Invoice Generator Modal State
  const [showModal, setShowModal] = useState(false);
  const [clientId, setClientId] = useState(clients[0]?.id || '');
  const [projectId, setProjectId] = useState('');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<InvoiceCategory>('project');
  const [docType, setDocType] = useState<InvoiceDocumentType>(
    billingSettings.isGstRegistered ? 'gst' : 'non_gst'
  );
  const [currency, setCurrency] = useState<CurrencyCode>('INR');
  const [issuedDate, setIssuedDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [dueDate, setDueDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    return d.toISOString().split('T')[0];
  });
  const [gstMode, setGstMode] = useState<GstMode>(billingSettings.defaultGstMode || 'none');
  const [gstRate, setGstRate] = useState(String(billingSettings.defaultGstRate || 18));
  const [discountAmount, setDiscountAmount] = useState('0');
  const [paymentTerms, setPaymentTerms] = useState(billingSettings.defaultPaymentTerms);
  const [notes, setNotes] = useState('');
  const [initialStatus, setInitialStatus] = useState<InvoiceStatus>('unpaid');

  const [items, setItems] = useState<InvoiceItem[]>([
    {
      id: 'item-1',
      description: 'Software Engineering / Retainer Deliverable',
      hsnSac: '',
      quantity: 1,
      unitPrice: 15000,
      discountAmount: 0,
      taxRate: 0,
      lineTotal: 15000,
    },
  ]);

  const isGst = docType === 'gst' && gstMode !== 'none';
  const liveTotals = useMemo(
    () =>
      calculateInvoiceTotals({
        items,
        discountAmount: Number(discountAmount) || 0,
        gstMode,
        gstRate: Number(gstRate) || 0,
        isGstInvoice: isGst,
      }),
    [items, discountAmount, gstMode, gstRate, isGst]
  );

  const filteredInvoices = useMemo(() => {
    const q = search.trim().toLowerCase();
    return invoices.filter((inv) => {
      const eff = getEffectiveInvoiceStatus(inv);
      if (statusFilter !== 'all' && eff !== statusFilter) return false;
      if (!q) return true;
      return (
        inv.invoiceNumber.toLowerCase().includes(q) ||
        inv.companyName.toLowerCase().includes(q) ||
        inv.title.toLowerCase().includes(q)
      );
    });
  }, [invoices, statusFilter, search]);

  const updateItem = (idx: number, patch: Partial<InvoiceItem>) => {
    setItems((prev) =>
      prev.map((it, i) => {
        if (i !== idx) return it;
        const next = { ...it, ...patch };
        next.lineTotal = Math.max(0, next.quantity * next.unitPrice - (next.discountAmount || 0));
        return next;
      })
    );
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const client = clients.find((c) => c.id === clientId);
    if (!client) {
      setFeedback('Please add or select a client before creating an invoice.');
      return;
    }

    const created = addInvoice({
      clientId: client.id,
      clientName: client.name,
      clientEmail: client.email,
      clientPhone: client.phone,
      companyName: client.company,
      clientAddress: client.billingAddress,
      clientGstin: client.gstin,
      projectId: projectId || undefined,
      title: title.trim() || items[0]?.description || 'Optenary Services',
      type: category,
      invoiceDocumentType: docType,
      isGstInvoice: isGst,
      items,
      amount: liveTotals.subtotal,
      discountAmount: liveTotals.discountAmount,
      gstMode: isGst ? gstMode : 'none',
      taxPercent: isGst ? Number(gstRate) || 0 : 0,
      currency,
      issuedDate,
      dueDate,
      status: initialStatus,
      paymentTerms,
      notes: notes.trim() || undefined,
    });

    setShowModal(false);
    setFeedback(`Created ${created.invoiceNumber} (${formatMoney(created.totalAmount, currency)}).`);
  };

  const handleCopyShareLink = (inv: Invoice) => {
    const shareUrl = `${window.location.origin}/portal?invoice=${inv.shareToken || inv.id}`;
    navigator.clipboard?.writeText(shareUrl);
    setCopiedId(inv.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const badge = (st: InvoiceStatus) => {
    if (st === 'paid') return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30';
    if (st === 'partially_paid') return 'bg-[#8B5CF6]/20 text-[#C4B5FD] border-[#8B5CF6]/40';
    if (st === 'overdue') return 'bg-red-500/15 text-red-300 border-red-500/30';
    if (st === 'draft' || st === 'cancelled') return 'bg-white/10 text-white/50 border-white/10';
    return 'bg-amber-500/15 text-amber-300 border-amber-500/30';
  };

  return (
    <PlatformLayout
      title="Invoices & GST Billing Generator"
      subtitle="Generate GST & Non-GST invoices, advance bills, credit notes, shareable client links & downloadable PDFs."
      actions={
        <button
          onClick={() => {
            setClientId(clients[0]?.id || '');
            setShowModal(true);
          }}
          className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#7C3AED] text-white text-xs font-bold flex items-center gap-1.5 shadow-[0_6px_20px_rgba(139,92,246,0.3)]"
        >
          <Plus className="w-4 h-4" />
          <span>Create Invoice</span>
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
          {(['all', 'draft', 'sent', 'unpaid', 'partially_paid', 'paid', 'overdue', 'cancelled'] as const).map(
            (st) => (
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
            )
          )}
        </div>

        <div className="relative w-full md:w-64">
          <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-white/40" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search invoice # or company..."
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#110F1C] border border-white/[0.08] text-xs text-white"
          />
        </div>
      </div>

      {/* Invoices List */}
      {filteredInvoices.length === 0 ? (
        <div className="p-12 rounded-2xl bg-[#110F1C] border border-white/[0.08] text-center space-y-3">
          <CreditCard className="w-9 h-9 text-[#C4B5FD] mx-auto opacity-75" />
          <div className="text-sm font-bold text-white">No invoices found</div>
          <p className="text-xs text-white/50">Create an invoice to track collections, tax breakdowns, and client payments.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredInvoices.map((inv) => {
            const eff = getEffectiveInvoiceStatus(inv);
            const invPayments = payments.filter((p) => p.invoiceId === inv.id);
            return (
              <div
                key={inv.id}
                className="p-4 sm:p-5 rounded-2xl bg-[#110F1C] border border-white/[0.08] hover:border-[#8B5CF6]/40 transition-all flex flex-col xl:flex-row xl:items-center justify-between gap-4 text-xs"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono font-bold text-[#C4B5FD]">{inv.invoiceNumber}</span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono uppercase border ${badge(eff)}`}>
                      {eff.replace('_', ' ')}
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-mono uppercase bg-white/[0.05] text-white/65">
                      {inv.isGstInvoice ? 'GST' : inv.invoiceDocumentType.replace('_', '-')}
                    </span>
                    <span className="text-white/45 font-mono">{inv.type}</span>
                  </div>
                  <div className="text-sm font-bold text-white">{inv.title}</div>
                  <div className="text-white/55">
                    {inv.companyName} ({inv.clientName}) • Issued {inv.issuedDate} • Due {inv.dueDate}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between xl:justify-end gap-4 pt-3 xl:pt-0 border-t xl:border-t-0 border-white/[0.06]">
                  <div className="text-left xl:text-right">
                    <div className="text-base font-extrabold text-white">
                      {formatMoney(inv.totalAmount, inv.currency)}
                    </div>
                    <div className="text-[11px] font-mono text-white/50">
                      Paid: {formatMoney(inv.paidAmount, inv.currency)} ·{' '}
                      <span className={inv.balanceDue > 0 ? 'text-amber-300' : 'text-emerald-400'}>
                        Due: {formatMoney(inv.balanceDue, inv.currency)}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      onClick={() => handleCopyShareLink(inv)}
                      className="px-2.5 py-1.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.08] text-white/80 flex items-center gap-1"
                      title="Copy Client Portal Link"
                    >
                      {copiedId === inv.id ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedId === inv.id ? 'Copied' : 'Share'}</span>
                    </button>

                    <button
                      onClick={() => setHistoryInvoice(inv)}
                      className="px-2.5 py-1.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.08] text-white/80 flex items-center gap-1"
                    >
                      <Wallet className="w-3.5 h-3.5 text-[#C4B5FD]" />
                      <span>History ({invPayments.length})</span>
                    </button>

                    {eff !== 'paid' && eff !== 'cancelled' && (
                      <button
                        onClick={async () => {
                          const log = await sendClientReminder({
                            invoiceId: inv.id,
                            clientId: inv.clientId,
                            channel: 'both',
                            templateType: eff === 'overdue' ? 'overdue' : 'due_soon',
                            launchBrowserFallback: false,
                          });
                          if (log) {
                            setFeedback(
                              `${log.status.toUpperCase()}: ${log.providerNote || `Reminder processed for ${inv.companyName}`}`
                            );
                          }
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-[#8B5CF6]/15 hover:bg-[#8B5CF6]/30 border border-[#8B5CF6]/35 text-[#C4B5FD] font-semibold flex items-center gap-1"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>Remind</span>
                      </button>
                    )}

                    <button
                      onClick={() => printInvoiceDocument(inv, billingSettings, invPayments)}
                      className="p-2 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.08] text-white/80"
                      title="Print / Download PDF"
                    >
                      <Printer className="w-3.5 h-3.5" />
                    </button>

                    {eff !== 'cancelled' && eff !== 'paid' && (
                      <button
                        onClick={() => updateInvoice(inv.id, { status: 'cancelled' })}
                        className="px-2.5 py-1.5 rounded-lg bg-white/[0.04] hover:bg-amber-500/20 text-white/60 hover:text-amber-300"
                      >
                        Cancel
                      </button>
                    )}

                    <button
                      onClick={() => deleteInvoice(inv.id)}
                      className="p-2 rounded-lg bg-white/[0.04] hover:bg-red-500/20 text-white/50 hover:text-red-400"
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

      {/* Invoice Generator Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleCreate}
            className="w-full max-w-3xl bg-[#110F1C] border border-white/[0.14] rounded-2xl p-6 space-y-4 max-h-[92vh] overflow-y-auto text-xs"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">Generate Invoice</h3>
              <button type="button" onClick={() => setShowModal(false)}><X className="w-4 h-4 text-white/60" /></button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="text-[10px] font-mono uppercase text-white/50 block mb-1">Client</label>
                <select required value={clientId} onChange={(e) => setClientId(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-white">
                  {clients.length === 0 && <option value="">No clients available</option>}
                  {clients.map((c) => <option key={c.id} value={c.id}>{c.company}</option>)}
                </select>
              </div>
              <div>
                <label className="text-[10px] font-mono uppercase text-white/50 block mb-1">Document Type</label>
                <select value={docType} onChange={(e) => setDocType(e.target.value as InvoiceDocumentType)} className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-white">
                  <option value="non_gst">Non-GST Invoice</option>
                  <option value="gst">GST Tax Invoice</option>
                  <option value="advance">Advance Payment Invoice</option>
                  <option value="credit_note">Credit Note</option>
                </select>
              </div>
              <div>
                <label className="text-[10px] font-mono uppercase text-white/50 block mb-1">Category</label>
                <select value={category} onChange={(e) => setCategory(e.target.value as InvoiceCategory)} className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-white">
                  <option value="project">Project</option>
                  <option value="maintenance">Maintenance</option>
                  <option value="milestone">Milestone</option>
                  <option value="retainer">Retainer</option>
                  <option value="addon">Add-on</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] font-mono uppercase text-white/50 block mb-1">Invoice Title</label>
                <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Q1 Web Platform & API Retainer" className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-white" />
              </div>
              <div>
                <label className="text-[10px] font-mono uppercase text-white/50 block mb-1">Linked Project (Opt)</label>
                <select value={projectId} onChange={(e) => setProjectId(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-white">
                  <option value="">None</option>
                  {projects.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
                </select>
              </div>
            </div>

            {/* Line Items */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono uppercase text-white/55">Line Items</span>
                <button
                  type="button"
                  onClick={() =>
                    setItems((prev) => [
                      ...prev,
                      {
                        id:
                          typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
                            ? crypto.randomUUID()
                            : `item-${Date.now()}`,
                        description: '',
                        quantity: 1,
                        unitPrice: 0,
                        discountAmount: 0,
                        taxRate: 0,
                        lineTotal: 0,
                      },
                    ])
                  }
                  className="text-[#C4B5FD] hover:underline font-semibold"
                >
                  + Add Item Row
                </button>
              </div>

              {items.map((it, idx) => (
                <div key={it.id} className="grid grid-cols-12 gap-2 items-center bg-black/25 p-2.5 rounded-xl border border-white/[0.06]">
                  <input
                    required
                    value={it.description}
                    onChange={(e) => updateItem(idx, { description: e.target.value })}
                    placeholder="Item description"
                    className="col-span-5 px-2.5 py-1.5 rounded-lg bg-black/40 border border-white/[0.1] text-white"
                  />
                  <input
                    value={it.hsnSac || ''}
                    onChange={(e) => updateItem(idx, { hsnSac: e.target.value })}
                    placeholder="SAC/HSN"
                    className="col-span-2 px-2 py-1.5 rounded-lg bg-black/40 border border-white/[0.1] text-white"
                  />
                  <input
                    type="number"
                    min={1}
                    value={it.quantity}
                    onChange={(e) => updateItem(idx, { quantity: Number(e.target.value) || 1 })}
                    className="col-span-2 px-2 py-1.5 rounded-lg bg-black/40 border border-white/[0.1] text-white"
                  />
                  <input
                    type="number"
                    min={0}
                    value={it.unitPrice}
                    onChange={(e) => updateItem(idx, { unitPrice: Number(e.target.value) || 0 })}
                    className="col-span-2 px-2 py-1.5 rounded-lg bg-black/40 border border-white/[0.1] text-white"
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
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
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
                <label className="text-[10px] font-mono uppercase text-white/50 block mb-1">GST Mode</label>
                <select disabled={docType !== 'gst'} value={gstMode} onChange={(e) => setGstMode(e.target.value as GstMode)} className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-white disabled:opacity-40">
                  <option value="none">No Tax</option>
                  <option value="cgst_sgst">CGST + SGST</option>
                  <option value="igst">IGST</option>
                </select>
              </div>
              <div>
                <label className="text-[10px] font-mono uppercase text-white/50 block mb-1">GST %</label>
                <input disabled={!isGst} type="number" min={0} max={28} value={gstRate} onChange={(e) => setGstRate(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-white disabled:opacity-40" />
              </div>
              <div>
                <label className="text-[10px] font-mono uppercase text-white/50 block mb-1">Initial Status</label>
                <select value={initialStatus} onChange={(e) => setInitialStatus(e.target.value as InvoiceStatus)} className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-white">
                  <option value="unpaid">Unpaid</option>
                  <option value="sent">Sent</option>
                  <option value="draft">Draft</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] font-mono uppercase text-white/50 block mb-1">Invoice Date</label>
                <input type="date" value={issuedDate} onChange={(e) => setIssuedDate(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-white" />
              </div>
              <div>
                <label className="text-[10px] font-mono uppercase text-white/50 block mb-1">Due Date</label>
                <input required type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-white" />
              </div>
            </div>

            {/* Live Totals Preview */}
            <div className="p-4 rounded-xl bg-black/35 border border-[#8B5CF6]/30 flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-0.5 text-white/65">
                <div>Subtotal: {formatMoney(liveTotals.subtotal, currency)} · Discount: {formatMoney(liveTotals.discountAmount, currency)}</div>
                <div>
                  Tax Breakdown: CGST {formatMoney(liveTotals.cgstAmount, currency)} · SGST {formatMoney(liveTotals.sgstAmount, currency)} · IGST {formatMoney(liveTotals.igstAmount, currency)}
                </div>
              </div>
              <div className="text-right">
                <div className="text-[10px] font-mono uppercase text-[#C4B5FD]">Final Total</div>
                <div className="text-xl font-extrabold text-white">{formatMoney(liveTotals.totalAmount, currency)}</div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input value={paymentTerms} onChange={(e) => setPaymentTerms(e.target.value)} placeholder="Payment terms" className="px-3 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-white" />
              <input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Notes to client (optional)" className="px-3 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-white" />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 rounded-xl bg-white/[0.06] text-white/70">Cancel</button>
              <button type="submit" className="px-5 py-2 rounded-xl bg-[#8B5CF6] text-white font-bold">Issue Invoice</button>
            </div>
          </form>
        </div>
      )}

      {/* Invoice Payment History Modal */}
      {historyInvoice && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-[#110F1C] border border-white/[0.14] rounded-2xl p-6 space-y-4 text-xs">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">Payment History — {historyInvoice.invoiceNumber}</h3>
              <button onClick={() => setHistoryInvoice(null)}><X className="w-4 h-4 text-white/60" /></button>
            </div>
            {payments.filter((p) => p.invoiceId === historyInvoice.id).length === 0 ? (
              <div className="py-6 text-center text-white/45">No payments recorded against this invoice yet.</div>
            ) : (
              <div className="space-y-2">
                {payments
                  .filter((p) => p.invoiceId === historyInvoice.id)
                  .map((p) => (
                    <div key={p.id} className="p-3 rounded-xl bg-white/[0.03] border border-white/[0.07] flex items-center justify-between">
                      <div>
                        <div className="font-bold text-white">{p.paymentMethod.toUpperCase()} ({p.isManual ? 'Admin Manual' : 'Razorpay Verified'})</div>
                        <div className="text-white/50">{new Date(p.paymentDate).toLocaleString()} · {p.transactionReference || '-'}</div>
                      </div>
                      <div className="font-bold text-emerald-300">{formatMoney(p.amount, p.currency)}</div>
                    </div>
                  ))}
              </div>
            )}
          </div>
        </div>
      )}
    </PlatformLayout>
  );
}
