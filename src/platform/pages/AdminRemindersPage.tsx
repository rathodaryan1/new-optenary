import { useMemo, useState } from 'react';
import {
  BellRing,
  CalendarClock,
  CheckCircle2,
  Mail,
  MessageCircle,
  PhoneCall,
  RefreshCw,
  Send,
  X,
  XCircle,
} from 'lucide-react';
import PlatformLayout from '../components/PlatformLayout';
import { usePlatform } from '../platformContext';
import type { ReminderChannel, ReminderTemplateType } from '../types';
import { formatMoney, getEffectiveInvoiceStatus } from '../utils/billingHelpers';

export default function AdminRemindersPage() {
  const {
    clients,
    invoices,
    scheduledReminders,
    reminderLogs,
    billingSettings,
    rescheduleReminder,
    cancelReminder,
    markReminderContacted,
    sendClientReminder,
    runAutoRemindersScan,
  } = usePlatform();

  const [tab, setTab] = useState<'schedule' | 'logs'>('schedule');
  const [rescheduleTargetId, setRescheduleTargetId] = useState<string | null>(null);
  const [newDate, setNewDate] = useState('');
  const [scanning, setScanning] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  // Manual reminder composer
  const [showManual, setShowManual] = useState(false);
  const [manualClientId, setManualClientId] = useState(clients[0]?.id || '');
  const [manualInvoiceId, setManualInvoiceId] = useState('');
  const [manualChannel, setManualChannel] = useState<ReminderChannel>('both');
  const [manualTemplate, setManualTemplate] = useState<ReminderTemplateType>('due_soon');
  const [manualCustom, setManualCustom] = useState('');
  const [launchBrowserDraft, setLaunchBrowserDraft] = useState(false);

  const clientInvoices = useMemo(
    () =>
      invoices.filter(
        (i) =>
          i.clientId === manualClientId &&
          getEffectiveInvoiceStatus(i) !== 'paid' &&
          getEffectiveInvoiceStatus(i) !== 'cancelled'
      ),
    [invoices, manualClientId]
  );

  const handleBatchScan = async () => {
    setScanning(true);
    const res = await runAutoRemindersScan(false);
    setScanning(false);
    setFeedback(
      res.processedCount === 0
        ? 'No unpaid/overdue invoices matched the reminder window.'
        : `Processed ${res.processedCount} reminder dispatch(es). Delivery status reflects actual Email & In-App provider confirmation.`
    );
  };

  const handleManualSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualClientId) return;
    const log = await sendClientReminder({
      clientId: manualClientId,
      invoiceId: manualInvoiceId || undefined,
      channel: manualChannel,
      templateType: manualTemplate,
      customMessage: manualCustom.trim() || undefined,
      launchBrowserFallback: launchBrowserDraft,
    });
    setShowManual(false);
    setManualCustom('');
    if (log) {
      setFeedback(
        `Reminder result for ${log.clientName}: ${log.status.toUpperCase()} — ${log.providerNote || ''}`
      );
    }
  };

  return (
    <PlatformLayout
      title="Automated Payment Reminders"
      subtitle={`Default schedule: ${billingSettings.reminderOffsets.join(', ')} days relative to invoice due date. Automatically halts when invoices are paid or cancelled.`}
      actions={
        <div className="flex flex-wrap gap-2">
          <button
            onClick={handleBatchScan}
            disabled={scanning}
            className="px-3.5 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] border border-white/[0.1] text-xs font-semibold text-white flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-[#C4B5FD] ${scanning ? 'animate-spin' : ''}`} />
            <span>Run Scheduled Scan</span>
          </button>
          <button
            onClick={() => {
              setManualClientId(clients[0]?.id || '');
              setShowManual(true);
            }}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#7C3AED] text-white text-xs font-bold flex items-center gap-1.5"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Send Manual Reminder</span>
          </button>
        </div>
      }
    >
      {feedback && (
        <div className="p-3.5 rounded-2xl bg-[#8B5CF6]/15 border border-[#8B5CF6]/35 text-xs text-[#E9D5FF] flex items-center justify-between">
          <span>{feedback}</span>
          <button onClick={() => setFeedback(null)}><X className="w-4 h-4" /></button>
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-2">
        <button
          onClick={() => setTab('schedule')}
          className={`px-4 py-2 rounded-xl text-xs font-semibold ${
            tab === 'schedule'
              ? 'bg-[#8B5CF6] text-white'
              : 'bg-[#110F1C] border border-white/[0.08] text-white/60'
          }`}
        >
          Scheduled Reminder Queue ({scheduledReminders.length})
        </button>
        <button
          onClick={() => setTab('logs')}
          className={`px-4 py-2 rounded-xl text-xs font-semibold ${
            tab === 'logs'
              ? 'bg-[#8B5CF6] text-white'
              : 'bg-[#110F1C] border border-white/[0.08] text-white/60'
          }`}
        >
          Provider Delivery History ({reminderLogs.length})
        </button>
      </div>

      {tab === 'schedule' && (
        <div className="space-y-3">
          {scheduledReminders.length === 0 ? (
            <div className="p-12 rounded-2xl bg-[#110F1C] border border-white/[0.08] text-center space-y-2">
              <BellRing className="w-8 h-8 text-[#C4B5FD] mx-auto opacity-75" />
              <div className="text-sm font-bold text-white">No Scheduled Reminders Yet</div>
              <p className="text-xs text-white/50">
                When you issue an invoice, Optenary automatically schedules 5 reminder checkpoints (-7d, -3d, due date, +3d, +7d).
              </p>
            </div>
          ) : (
            scheduledReminders.map((rem) => {
              const inv = invoices.find((i) => i.id === rem.invoiceId);
              return (
                <div
                  key={rem.id}
                  className="p-4 rounded-2xl bg-[#110F1C] border border-white/[0.08] flex flex-col lg:flex-row lg:items-center justify-between gap-3 text-xs"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono font-bold text-[#C4B5FD]">
                        {inv?.invoiceNumber || rem.invoiceNumber}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-mono uppercase ${
                          rem.status === 'sent'
                            ? 'bg-emerald-500/15 text-emerald-300'
                            : rem.status === 'failed'
                            ? 'bg-red-500/15 text-red-300'
                            : rem.status === 'contacted'
                            ? 'bg-blue-500/15 text-blue-300'
                            : rem.status === 'cancelled'
                            ? 'bg-white/10 text-white/40'
                            : 'bg-amber-500/15 text-amber-300'
                        }`}
                      >
                        {rem.status}
                      </span>
                      <span className="text-white/75 font-semibold">{rem.ruleLabel}</span>
                    </div>
                    <div className="text-white/55">
                      {rem.companyName} ({rem.clientName}) • Scheduled for{' '}
                      <strong className="text-white">{rem.scheduledFor}</strong>
                      {inv ? ` • Balance: ${formatMoney(inv.balanceDue, inv.currency)}` : ''}
                    </div>
                    {rem.notes && <div className="text-[11px] text-white/45">{rem.notes}</div>}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {rem.status === 'scheduled' && (
                      <>
                        <button
                          onClick={async () => {
                            const log = await sendClientReminder({
                              invoiceId: rem.invoiceId,
                              maintenancePlanId: rem.contractId,
                              reminderId: rem.id,
                              clientId: rem.clientId,
                              channel: 'both',
                              templateType: rem.scheduleOffsetDays > 0 ? 'overdue' : 'due_soon',
                              launchBrowserFallback: false,
                            });
                            if (log) {
                              setFeedback(`${log.status.toUpperCase()}: ${log.providerNote || ''}`);
                            }
                          }}
                          className="px-2.5 py-1.5 rounded-lg bg-[#8B5CF6] text-white font-semibold flex items-center gap-1"
                        >
                          <Send className="w-3 h-3" />
                          <span>Send Now</span>
                        </button>

                        <button
                          onClick={() => {
                            setRescheduleTargetId(rem.id);
                            setNewDate(rem.scheduledFor);
                          }}
                          className="px-2.5 py-1.5 rounded-lg bg-white/[0.05] border border-white/[0.09] text-white/80 flex items-center gap-1"
                        >
                          <CalendarClock className="w-3 h-3" />
                          <span>Reschedule</span>
                        </button>

                        <button
                          onClick={() => markReminderContacted(rem.id)}
                          className="px-2.5 py-1.5 rounded-lg bg-blue-500/15 border border-blue-500/30 text-blue-300 flex items-center gap-1"
                        >
                          <PhoneCall className="w-3 h-3" />
                          <span>Contacted</span>
                        </button>

                        <button
                          onClick={() => cancelReminder(rem.id)}
                          className="px-2.5 py-1.5 rounded-lg bg-white/[0.04] hover:bg-red-500/20 text-white/60 hover:text-red-300 flex items-center gap-1"
                        >
                          <XCircle className="w-3 h-3" />
                          <span>Cancel</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {tab === 'logs' && (
        <div className="space-y-3">
          {reminderLogs.length === 0 ? (
            <div className="p-12 rounded-2xl bg-[#110F1C] border border-white/[0.08] text-center text-xs text-white/45">
              No reminder dispatches recorded yet.
            </div>
          ) : (
            reminderLogs.map((log) => (
              <div
                key={log.id}
                className="p-4 rounded-2xl bg-[#110F1C] border border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-white">{log.clientName}</span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-mono uppercase bg-[#8B5CF6]/20 text-[#C4B5FD] inline-flex items-center gap-1">
                      {log.channel === 'email' ? (
                        <Mail className="w-3 h-3" />
                      ) : (
                        <MessageCircle className="w-3 h-3" />
                      )}
                      {log.channel}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-mono uppercase ${
                        log.status === 'delivered'
                          ? 'bg-emerald-500/15 text-emerald-300'
                          : log.status === 'failed'
                          ? 'bg-red-500/15 text-red-300'
                          : 'bg-amber-500/15 text-amber-300'
                      }`}
                    >
                      {log.status.replace('_', ' ')}
                    </span>
                  </div>
                  <div className="font-semibold text-white/85">{log.subject}</div>
                  <p className="text-[11px] text-white/55">{log.message}</p>
                  {log.providerNote && (
                    <div className="text-[10px] font-mono text-white/40">{log.providerNote}</div>
                  )}
                </div>
                <div className="text-[11px] font-mono text-white/45 shrink-0">
                  {new Date(log.sentAt).toLocaleString()}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Reschedule Modal */}
      {rescheduleTargetId && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-[#110F1C] border border-white/[0.14] rounded-2xl p-6 space-y-4 text-xs">
            <h3 className="text-base font-bold text-white">Reschedule Reminder</h3>
            <input
              type="date"
              value={newDate}
              onChange={(e) => setNewDate(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-white"
            />
            <div className="flex justify-end gap-2">
              <button onClick={() => setRescheduleTargetId(null)} className="px-4 py-2 rounded-xl bg-white/[0.06] text-white/70">Cancel</button>
              <button
                onClick={() => {
                  rescheduleReminder(rescheduleTargetId, newDate);
                  setRescheduleTargetId(null);
                  setFeedback(`Reminder rescheduled to ${newDate}.`);
                }}
                className="px-4 py-2 rounded-xl bg-[#8B5CF6] text-white font-bold"
              >
                Save Date
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Send Manual Reminder Modal */}
      {showManual && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleManualSend}
            className="w-full max-w-lg bg-[#110F1C] border border-white/[0.14] rounded-2xl p-6 space-y-4 text-xs"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">Send Payment Reminder</h3>
              <button type="button" onClick={() => setShowManual(false)}><X className="w-4 h-4 text-white/60" /></button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] font-mono uppercase text-white/50 block mb-1">Client</label>
                <select required value={manualClientId} onChange={(e) => setManualClientId(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-white">
                  {clients.map((c) => <option key={c.id} value={c.id}>{c.company}</option>)}
                </select>
              </div>
              <div>
                <label className="text-[10px] font-mono uppercase text-white/50 block mb-1">Invoice (Optional)</label>
                <select value={manualInvoiceId} onChange={(e) => setManualInvoiceId(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-white">
                  <option value="">General Reminder</option>
                  {clientInvoices.map((i) => <option key={i.id} value={i.id}>{i.invoiceNumber} ({formatMoney(i.balanceDue, i.currency)})</option>)}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] font-mono uppercase text-white/50 block mb-1">Channel</label>
                <select value={manualChannel} onChange={(e) => setManualChannel(e.target.value as ReminderChannel)} className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-white">
                  <option value="both">Email + In-App Portal</option>
                  <option value="email">Email Only</option>
                  <option value="in_app">In-App Portal Alert</option>
                </select>
              </div>
              <div>
                <label className="text-[10px] font-mono uppercase text-white/50 block mb-1">Template</label>
                <select value={manualTemplate} onChange={(e) => setManualTemplate(e.target.value as ReminderTemplateType)} className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-white">
                  <option value="due_soon">Due Soon</option>
                  <option value="overdue">Overdue Alert</option>
                  <option value="maintenance_renewal">Maintenance Renewal</option>
                  <option value="custom">Custom Message</option>
                </select>
              </div>
            </div>

            <textarea
              rows={3}
              value={manualCustom}
              onChange={(e) => setManualCustom(e.target.value)}
              placeholder="Optional custom message override..."
              className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-white"
            />

            <label className="flex items-center gap-2 text-white/80 cursor-pointer">
              <input type="checkbox" checked={launchBrowserDraft} onChange={(e) => setLaunchBrowserDraft(e.target.checked)} className="accent-[#8B5CF6]" />
              <span>Launch mailto manual draft if server Email provider isn't configured</span>
            </label>

            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setShowManual(false)} className="px-4 py-2 rounded-xl bg-white/[0.06] text-white/70">Cancel</button>
              <button type="submit" className="px-5 py-2 rounded-xl bg-[#8B5CF6] text-white font-bold flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Send Reminder</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </PlatformLayout>
  );
}
