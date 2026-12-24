import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Archive,
  ArrowUpRight,
  Building2,
  CalendarClock,
  CreditCard,
  Edit2,
  FileText,
  FolderKanban,
  Lock,
  MessageSquare,
  Plus,
  RotateCcw,
  Search,
  Send,
  Trash2,
  Wallet,
  X,
  BellRing,
  Activity,
  KeyRound,
  Eye,
  EyeOff,
  RefreshCw,
  Copy,
  Check,
} from 'lucide-react';
import { useAuth, generateStrongPassword } from '../auth/AuthContext';
import { usePlatform } from '../platformContext';
import PlatformLayout from '../components/PlatformLayout';
import type { Client } from '../types';
import { formatMoney, getEffectiveInvoiceStatus } from '../utils/billingHelpers';

type ClientProfileTab =
  | 'overview'
  | 'projects'
  | 'maintenance'
  | 'invoices'
  | 'payments'
  | 'files'
  | 'communication'
  | 'internal_notes'
  | 'activity';

export default function AdminClientsPage() {
  const {
    role,
    clients,
    projects,
    maintenancePlans,
    invoices,
    payments,
    clientMessages,
    clientInternalNotes,
    auditLogs,
    addClient,
    updateClient,
    archiveClient,
    restoreClient,
    deleteClient,
    addClientInternalNote,
    deleteClientInternalNote,
    sendClientMessage,
    sendClientReminder,
    setCurrentClientId,
  } = usePlatform();

  const navigate = useNavigate();
  const { provisionUserCredentials, getProvisionedEmails } = useAuth();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<
    'all' | 'active' | 'onboarding' | 'completed' | 'archived'
  >('all');
  const [selectedClientId, setSelectedClientId] = useState<string>(clients[0]?.id || '');
  const [profileTab, setProfileTab] = useState<ClientProfileTab>('overview');

  // Add/Edit Client Modal
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingClient, setEditingClient] = useState<Client | null>(null);
  const [clientToDelete, setClientToDelete] = useState<Client | null>(null);

  const [newClientName, setNewClientName] = useState('');
  const [newCompanyName, setNewCompanyName] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newIndustry, setNewIndustry] = useState('');
  const [newWebsite, setNewWebsite] = useState('');
  const [newAddress, setNewAddress] = useState('');
  const [newGstin, setNewGstin] = useState('');
  const [newTotalValue, setNewTotalValue] = useState('₹40,000');
  const [newNotes, setNewNotes] = useState('');
  const [newPortalPassword, setNewPortalPassword] = useState('');
  const [showNewPortalPassword, setShowNewPortalPassword] = useState(false);

  // Portal Credentials Provisioning Modal (Admin Only)
  const [passwordModalClient, setPasswordModalClient] = useState<Client | null>(null);
  const [portalEmailInput, setPortalEmailInput] = useState('');
  const [portalPasswordInput, setPortalPasswordInput] = useState('');
  const [showPortalPassword, setShowPortalPassword] = useState(false);
  const [savingCredentials, setSavingCredentials] = useState(false);
  const [credentialError, setCredentialError] = useState<string | null>(null);
  const [copiedCreds, setCopiedCreds] = useState(false);

  // Quick Communication & Internal Note inputs
  const [msgSubject, setMsgSubject] = useState('');
  const [msgBody, setMsgBody] = useState('');
  const [internalNoteInput, setInternalNoteInput] = useState('');
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);

  const filteredClients = useMemo(
    () =>
      clients.filter((c) => {
        if (statusFilter === 'all' && c.status === 'archived') return false;
        if (statusFilter !== 'all' && c.status !== statusFilter) return false;
        if (search.trim()) {
          const q = search.toLowerCase();
          return (
            c.name.toLowerCase().includes(q) ||
            c.company.toLowerCase().includes(q) ||
            c.email.toLowerCase().includes(q) ||
            (c.industry && c.industry.toLowerCase().includes(q))
          );
        }
        return true;
      }),
    [clients, statusFilter, search]
  );

  const selectedClient =
    clients.find((c) => c.id === selectedClientId) || filteredClients[0] || null;

  const clientProjects = useMemo(
    () => (selectedClient ? projects.filter((p) => p.clientId === selectedClient.id) : []),
    [projects, selectedClient]
  );
  const clientContracts = useMemo(
    () =>
      selectedClient
        ? maintenancePlans.filter((m) => m.clientId === selectedClient.id)
        : [],
    [maintenancePlans, selectedClient]
  );
  const clientInvoices = useMemo(
    () => (selectedClient ? invoices.filter((i) => i.clientId === selectedClient.id) : []),
    [invoices, selectedClient]
  );
  const clientPayments = useMemo(
    () => (selectedClient ? payments.filter((p) => p.clientId === selectedClient.id) : []),
    [payments, selectedClient]
  );
  const clientFiles = useMemo(
    () => clientProjects.flatMap((p) => p.files.map((f) => ({ ...f, projectTitle: p.title }))),
    [clientProjects]
  );
  const scopedMessages = useMemo(
    () =>
      selectedClient
        ? clientMessages.filter((m) => m.clientId === selectedClient.id)
        : [],
    [clientMessages, selectedClient]
  );
  const scopedNotes = useMemo(
    () =>
      selectedClient
        ? clientInternalNotes.filter((n) => n.clientId === selectedClient.id)
        : [],
    [clientInternalNotes, selectedClient]
  );
  const scopedAudit = useMemo(
    () =>
      selectedClient
        ? auditLogs.filter(
            (l) =>
              l.clientId === selectedClient.id ||
              l.details.toLowerCase().includes(selectedClient.company.toLowerCase())
          )
        : [],
    [auditLogs, selectedClient]
  );

  const openCreateModal = () => {
    setEditingClient(null);
    setNewClientName('');
    setNewCompanyName('');
    setNewEmail('');
    setNewPhone('');
    setNewIndustry('');
    setNewWebsite('');
    setNewAddress('');
    setNewGstin('');
    setNewTotalValue('₹40,000');
    setNewNotes('');
    setNewPortalPassword('');
    setShowNewPortalPassword(false);
    setShowAddModal(true);
  };

  const openEditModal = (client: Client) => {
    setEditingClient(client);
    setNewClientName(client.name);
    setNewCompanyName(client.company);
    setNewEmail(client.email);
    setNewPhone(client.phone);
    setNewIndustry(client.industry || '');
    setNewWebsite(client.website || '');
    setNewAddress(client.billingAddress || '');
    setNewGstin(client.gstin || '');
    setNewTotalValue(client.totalValue);
    setNewNotes(client.notes || '');
    setShowAddModal(true);
  };

  const openPasswordModal = (client: Client) => {
    setPasswordModalClient(client);
    setPortalEmailInput(client.email || '');
    setPortalPasswordInput('');
    setShowPortalPassword(false);
    setCredentialError(null);
    setCopiedCreds(false);
  };

  const handleSavePortalCredentials = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passwordModalClient) return;
    setCredentialError(null);
    const trimmedEmail = portalEmailInput.trim().toLowerCase();
    if (!trimmedEmail || portalPasswordInput.trim().length < 6) {
      setCredentialError('Provide a valid email and a password of at least 6 characters.');
      return;
    }

    setSavingCredentials(true);
    try {
      if (trimmedEmail !== (passwordModalClient.email || '').trim().toLowerCase()) {
        updateClient(passwordModalClient.id, { email: trimmedEmail });
      }
      const res = await provisionUserCredentials({
        email: trimmedEmail,
        password: portalPasswordInput.trim(),
        fullName: passwordModalClient.company || passwordModalClient.name,
        role: 'client',
        clientId: passwordModalClient.id,
      });
      if (!res.ok) {
        setCredentialError(res.message);
        return;
      }
      setActionFeedback(res.message);
      setPasswordModalClient(null);
    } finally {
      setSavingCredentials(false);
    }
  };

  const handleCopyCredentials = async () => {
    if (!portalEmailInput.trim() || !portalPasswordInput.trim()) return;
    const text = `Optenary Client Portal Login\nEmail: ${portalEmailInput.trim()}\nPassword: ${portalPasswordInput.trim()}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedCreds(true);
      setTimeout(() => setCopiedCreds(false), 2500);
    } catch {
      // Clipboard blocked
    }
  };

  const handleSaveClient = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newClientName.trim() || !newCompanyName.trim()) return;

    if (editingClient) {
      updateClient(editingClient.id, {
        name: newClientName.trim(),
        company: newCompanyName.trim(),
        email: newEmail.trim(),
        phone: newPhone.trim(),
        industry: newIndustry.trim(),
        website: newWebsite.trim(),
        billingAddress: newAddress.trim(),
        gstin: newGstin.trim(),
        totalValue: newTotalValue.trim(),
        notes: newNotes.trim(),
      });
    } else {
      const created = addClient({
        name: newClientName.trim(),
        company: newCompanyName.trim(),
        email: newEmail.trim(),
        phone: newPhone.trim(),
        industry: newIndustry.trim() || 'Technology & Digital',
        website: newWebsite.trim(),
        billingAddress: newAddress.trim(),
        gstin: newGstin.trim(),
        totalValue: newTotalValue.trim(),
        notes: newNotes.trim(),
        status: 'active',
      });
      setSelectedClientId(created.id);

      if (role === 'admin' && newEmail.trim() && newPortalPassword.trim().length >= 6) {
        const res = await provisionUserCredentials({
          email: newEmail.trim(),
          password: newPortalPassword.trim(),
          fullName: newCompanyName.trim() || newClientName.trim(),
          role: 'client',
          clientId: created.id,
        });
        setActionFeedback(res.message);
      }
    }

    setShowAddModal(false);
  };

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClient || !msgBody.trim()) return;
    sendClientMessage({
      clientId: selectedClient.id,
      senderRole: role === 'team' ? 'team' : 'admin',
      senderName: 'Optenary Team',
      subject: msgSubject.trim() || 'Direct Message from Optenary',
      body: msgBody.trim(),
    });
    setMsgSubject('');
    setMsgBody('');
  };

  const handleAddInternalNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClient || !internalNoteInput.trim()) return;
    addClientInternalNote(selectedClient.id, internalNoteInput);
    setInternalNoteInput('');
  };

  const handleQuickReminder = async () => {
    if (!selectedClient) return;
    const unpaidInv = clientInvoices.find((i) => {
      const s = getEffectiveInvoiceStatus(i);
      return s === 'unpaid' || s === 'overdue' || s === 'partially_paid' || s === 'sent';
    });
    const log = await sendClientReminder({
      clientId: selectedClient.id,
      invoiceId: unpaidInv?.id,
      channel: 'both',
      templateType:
        unpaidInv && getEffectiveInvoiceStatus(unpaidInv) === 'overdue'
          ? 'overdue'
          : unpaidInv
          ? 'due_soon'
          : 'maintenance_renewal',
      launchBrowserFallback: false,
    });
    setActionFeedback(
      log
        ? `${log.status.toUpperCase()}: ${log.providerNote || `Reminder sent to ${selectedClient.email}`}`
        : 'Unable to dispatch reminder for settled invoice.'
    );
  };

  const tabs: Array<{ id: ClientProfileTab; label: string; count?: number }> = [
    { id: 'overview', label: 'Overview' },
    { id: 'projects', label: 'Projects', count: clientProjects.length },
    { id: 'maintenance', label: 'Maintenance', count: clientContracts.length },
    { id: 'invoices', label: 'Invoices', count: clientInvoices.length },
    { id: 'payments', label: 'Payments', count: clientPayments.length },
    { id: 'files', label: 'Files & Documents', count: clientFiles.length },
    { id: 'communication', label: 'Communication', count: scopedMessages.length },
    { id: 'internal_notes', label: 'Internal Notes', count: scopedNotes.length },
    { id: 'activity', label: 'Activity History', count: scopedAudit.length },
  ];

  return (
    <PlatformLayout
      title="Client Management & 360° Profiles"
      subtitle="Full client lifecycle: contacts, projects, maintenance contracts, GST/non-GST invoices, payments, notes & client portal preview."
      actions={
        <button
          onClick={openCreateModal}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#7C3AED] text-white text-xs font-bold shadow-[0_6px_20px_rgba(139,92,246,0.3)]"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add Client</span>
        </button>
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Directory */}
        <div className="lg:col-span-4 space-y-4">
          <div className="p-4 rounded-2xl bg-[#110F1C] border border-white/[0.08] space-y-3 text-xs">
            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-white/40" />
              <input
                type="text"
                placeholder="Search company, contact, email..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full bg-black/30 border border-white/[0.1] rounded-xl pl-9 pr-3 py-2 text-white placeholder-white/40 focus:outline-none focus:border-[#8B5CF6]"
              />
            </div>

            <div className="flex flex-wrap gap-1 font-mono text-[10px]">
              {(['all', 'active', 'onboarding', 'completed', 'archived'] as const).map((st) => (
                <button
                  key={st}
                  onClick={() => setStatusFilter(st)}
                  className={`px-2.5 py-1 rounded-lg uppercase transition-all ${
                    statusFilter === st
                      ? 'bg-[#8B5CF6] text-white font-bold'
                      : 'text-white/55 hover:text-white bg-white/[0.03]'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2.5 max-h-[calc(100vh-270px)] overflow-y-auto pr-1">
            {filteredClients.length === 0 ? (
              <div className="p-8 rounded-2xl bg-[#110F1C] border border-white/[0.06] text-center text-white/45 text-xs">
                No client accounts found.
              </div>
            ) : (
              filteredClients.map((c) => {
                const isSel = selectedClient?.id === c.id;
                return (
                  <button
                    key={c.id}
                    onClick={() => setSelectedClientId(c.id)}
                    className={`w-full text-left p-4 rounded-2xl border transition-all ${
                      isSel
                        ? 'bg-[#8B5CF6]/15 border-[#8B5CF6]/50 shadow-[0_0_24px_rgba(139,92,246,0.12)]'
                        : 'bg-[#110F1C] border-white/[0.07] hover:border-white/[0.16]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-bold text-sm text-white truncate">{c.company}</div>
                        <div className="text-xs text-white/55 truncate">{c.name}</div>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[9px] font-mono uppercase ${
                          c.status === 'active'
                            ? 'bg-emerald-500/15 text-emerald-300'
                            : c.status === 'archived'
                            ? 'bg-white/10 text-white/45'
                            : 'bg-[#8B5CF6]/20 text-[#C4B5FD]'
                        }`}
                      >
                        {c.status}
                      </span>
                    </div>
                    <div className="mt-2 flex items-center justify-between text-[11px] font-mono text-white/45">
                      <span>{c.email}</span>
                      <span className="text-[#C4B5FD]">{c.totalValue}</span>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right 360 Detail Panel */}
        <div className="lg:col-span-8">
          {!selectedClient ? (
            <div className="p-12 rounded-2xl bg-[#110F1C] border border-white/[0.08] text-center space-y-3">
              <Building2 className="w-10 h-10 text-[#C4B5FD] mx-auto opacity-60" />
              <div className="text-sm font-bold text-white">Select or Add a Client</div>
              <p className="text-xs text-white/50">
                Choose a client from the directory to view their projects, maintenance retainers, invoices, payments, and private notes.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              {/* Client Header & Quick Actions */}
              <div className="p-6 rounded-2xl bg-[#110F1C] border border-white/[0.08] space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-xl font-bold text-white">{selectedClient.company}</h2>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-mono uppercase bg-[#8B5CF6]/20 text-[#C4B5FD]">
                        {selectedClient.status}
                      </span>
                    </div>
                    <div className="text-xs text-white/60 mt-1">
                      {selectedClient.name} • {selectedClient.email}
                      {selectedClient.phone ? ` • ${selectedClient.phone}` : ''}
                    </div>
                    {selectedClient.gstin && (
                      <div className="text-[11px] font-mono text-white/50 mt-1">
                        GSTIN: {selectedClient.gstin}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => openEditModal(selectedClient)}
                      className="p-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.08] text-white/80"
                      title="Edit Client"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>

                    {selectedClient.status === 'archived' ? (
                      <button
                        onClick={() => restoreClient(selectedClient.id)}
                        className="p-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300"
                        title="Restore Client"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                      </button>
                    ) : (
                      <button
                        onClick={() => archiveClient(selectedClient.id)}
                        className="p-2 rounded-xl bg-white/[0.05] hover:bg-amber-500/20 border border-white/[0.08] text-white/75 hover:text-amber-300"
                        title="Archive Client Safely"
                      >
                        <Archive className="w-3.5 h-3.5" />
                      </button>
                    )}

                    <button
                      onClick={() => setClientToDelete(selectedClient)}
                      className="p-2 rounded-xl bg-white/[0.05] hover:bg-red-500/20 border border-white/[0.08] text-white/55 hover:text-red-400"
                      title="Delete Client"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Quick Actions Bar */}
                <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-white/[0.06]">
                  {role === 'admin' && (
                    <>
                      <button
                        onClick={() => {
                          setCurrentClientId(selectedClient.id);
                          navigate('/admin/invoices');
                        }}
                        className="px-3 py-1.5 rounded-xl bg-[#8B5CF6]/20 hover:bg-[#8B5CF6]/30 border border-[#8B5CF6]/40 text-[#C4B5FD] text-xs font-semibold flex items-center gap-1.5"
                      >
                        <CreditCard className="w-3.5 h-3.5" />
                        <span>Create Invoice</span>
                      </button>
                      <button
                        onClick={() => {
                          setCurrentClientId(selectedClient.id);
                          navigate('/admin/maintenance');
                        }}
                        className="px-3 py-1.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.08] text-white text-xs font-semibold flex items-center gap-1.5"
                      >
                        <CalendarClock className="w-3.5 h-3.5 text-[#C4B5FD]" />
                        <span>Add Maintenance Plan</span>
                      </button>
                      <button
                        onClick={() => {
                          setCurrentClientId(selectedClient.id);
                          navigate('/admin/payments');
                        }}
                        className="px-3 py-1.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.08] text-white text-xs font-semibold flex items-center gap-1.5"
                      >
                        <Wallet className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Record Payment</span>
                      </button>
                      <button
                        onClick={handleQuickReminder}
                        className="px-3 py-1.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.08] text-white text-xs font-semibold flex items-center gap-1.5"
                      >
                        <BellRing className="w-3.5 h-3.5 text-amber-300" />
                        <span>Send Reminder</span>
                      </button>
                      <button
                        onClick={() => openPasswordModal(selectedClient)}
                        className="px-3 py-1.5 rounded-xl bg-[#8B5CF6]/15 hover:bg-[#8B5CF6]/25 border border-[#8B5CF6]/35 text-[#E9D5FF] text-xs font-semibold flex items-center gap-1.5"
                      >
                        <KeyRound className="w-3.5 h-3.5 text-[#C4B5FD]" />
                        <span>
                          {getProvisionedEmails().includes(
                            (selectedClient.email || '').trim().toLowerCase()
                          )
                            ? 'Reset Portal Password'
                            : 'Create Portal Password'}
                        </span>
                      </button>
                    </>
                  )}
                  <button
                    onClick={() => navigate('/admin/projects')}
                    className="px-3 py-1.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.08] text-white text-xs font-semibold flex items-center gap-1.5"
                  >
                    <FolderKanban className="w-3.5 h-3.5" />
                    <span>Add Project</span>
                  </button>
                  <button
                    onClick={() => navigate('/admin/updates')}
                    className="px-3 py-1.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.08] text-white text-xs font-semibold flex items-center gap-1.5"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>Publish Update</span>
                  </button>
                  <button
                    onClick={() => {
                      setCurrentClientId(selectedClient.id);
                      navigate('/portal');
                    }}
                    className="px-3 py-1.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-emerald-300 text-xs font-semibold flex items-center gap-1.5 ml-auto"
                  >
                    <span>Open Client Portal</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                {actionFeedback && (
                  <div className="p-2.5 rounded-xl bg-[#8B5CF6]/15 border border-[#8B5CF6]/30 text-xs text-[#E9D5FF] flex items-center justify-between">
                    <span>{actionFeedback}</span>
                    <button onClick={() => setActionFeedback(null)} className="text-white/60">
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>

              {/* 9-Tab Switcher */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 border-b border-white/[0.08]">
                {tabs.map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setProfileTab(tab.id)}
                    className={`px-3 py-2 rounded-t-xl text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-1.5 ${
                      profileTab === tab.id
                        ? 'bg-[#8B5CF6]/20 text-white border-b-2 border-[#8B5CF6]'
                        : 'text-white/55 hover:text-white'
                    }`}
                  >
                    <span>{tab.label}</span>
                    {typeof tab.count === 'number' && (
                      <span className="px-1.5 py-0.5 rounded-md bg-white/[0.06] text-[10px] font-mono">
                        {tab.count}
                      </span>
                    )}
                  </button>
                ))}
              </div>

              {/* Tab Content */}
              <div className="p-6 rounded-2xl bg-[#110F1C] border border-white/[0.08]">
                {profileTab === 'overview' && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                    <div className="p-4 rounded-xl bg-white/[0.02] border border-white/[0.06] space-y-2">
                      <div className="text-[10px] font-mono uppercase text-white/45">
                        Account & Tax Profile
                      </div>
                      <div><span className="text-white/50">Industry:</span> {selectedClient.industry || 'General'}</div>
                      <div><span className="text-white/50">Website:</span> {selectedClient.website || 'Not specified'}</div>
                      <div><span className="text-white/50">Billing Address:</span> {selectedClient.billingAddress || 'Not specified'}</div>
                      <div><span className="text-white/50">GSTIN:</span> {selectedClient.gstin || 'Not provided'}</div>
                      <div><span className="text-white/50">Joined:</span> {selectedClient.joinedDate}</div>
                    </div>

                    <div className="p-4 rounded-xl bg-white/[0.02] border border-white/[0.06] space-y-2">
                      <div className="text-[10px] font-mono uppercase text-white/45">
                        Financial & Engagement Snapshot
                      </div>
                      <div>
                        <span className="text-white/50">Invoiced Total:</span>{' '}
                        <strong className="text-white">
                          {formatMoney(clientInvoices.reduce((s, i) => s + i.totalAmount, 0), 'INR')}
                        </strong>
                      </div>
                      <div>
                        <span className="text-white/50">Collected Revenue:</span>{' '}
                        <strong className="text-emerald-300">
                          {formatMoney(clientPayments.reduce((s, p) => s + p.amount, 0), 'INR')}
                        </strong>
                      </div>
                      <div>
                        <span className="text-white/50">Outstanding Balance:</span>{' '}
                        <strong className="text-amber-300">
                          {formatMoney(clientInvoices.reduce((s, i) => s + i.balanceDue, 0), 'INR')}
                        </strong>
                      </div>
                      <div>
                        <span className="text-white/50">Active Maintenance Contracts:</span>{' '}
                        {clientContracts.length}
                      </div>
                    </div>
                  </div>
                )}

                {profileTab === 'projects' && (
                  <div className="space-y-3">
                    {clientProjects.length === 0 ? (
                      <div className="text-xs text-white/45 text-center py-6">No projects assigned yet.</div>
                    ) : (
                      clientProjects.map((p) => (
                        <div key={p.id} className="p-4 rounded-xl bg-white/[0.02] border border-white/[0.06] flex items-center justify-between text-xs">
                          <div>
                            <div className="font-bold text-white">{p.title}</div>
                            <div className="text-white/50">{p.service} • Due {p.targetDeliveryDate}</div>
                          </div>
                          <span className="font-mono font-bold text-[#C4B5FD]">{p.progress}%</span>
                        </div>
                      ))
                    )}
                  </div>
                )}

                {profileTab === 'maintenance' && (
                  <div className="space-y-3">
                    {clientContracts.length === 0 ? (
                      <div className="text-xs text-white/45 text-center py-6">No maintenance contracts for this client.</div>
                    ) : (
                      clientContracts.map((m) => (
                        <div key={m.id} className="p-4 rounded-xl bg-white/[0.02] border border-white/[0.06] flex flex-wrap items-center justify-between gap-3 text-xs">
                          <div>
                            <div className="font-bold text-white">{m.planName}</div>
                            <div className="text-white/50">
                              {m.billingCycle} • Next Pay: {m.nextDueDate} • Status: {m.status}
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                            <div className="font-bold text-white">{formatMoney(m.amount, m.currency)}</div>
                            {role === 'admin' && (
                              <button
                                onClick={async () => {
                                  const log = await sendClientReminder({
                                    clientId: selectedClient.id,
                                    maintenancePlanId: m.id,
                                    channel: 'both',
                                    templateType: 'maintenance_renewal',
                                    launchBrowserFallback: false,
                                  });
                                  if (log) {
                                    setActionFeedback(
                                      `${log.status.toUpperCase()}: ${log.providerNote || `Notice sent to ${selectedClient.email}`}`
                                    );
                                  }
                                }}
                                className="px-3 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-emerald-300 font-semibold flex items-center gap-1"
                              >
                                <BellRing className="w-3 h-3" />
                                <span>Send Pay Notice</span>
                              </button>
                            )}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                )}

                {profileTab === 'invoices' && (
                  <div className="space-y-3">
                    {clientInvoices.length === 0 ? (
                      <div className="text-xs text-white/45 text-center py-6">No invoices issued yet.</div>
                    ) : (
                      clientInvoices.map((inv) => (
                        <div key={inv.id} className="p-4 rounded-xl bg-white/[0.02] border border-white/[0.06] flex items-center justify-between text-xs">
                          <div>
                            <div className="font-bold text-white">{inv.invoiceNumber} — {inv.title}</div>
                            <div className="text-white/50">
                              Status: {getEffectiveInvoiceStatus(inv).toUpperCase()} • Due {inv.dueDate}
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="font-bold text-white">{formatMoney(inv.totalAmount, inv.currency)}</div>
                            <div className="text-[11px] text-amber-300">Bal: {formatMoney(inv.balanceDue, inv.currency)}</div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                )}

                {profileTab === 'payments' && (
                  <div className="space-y-3">
                    {clientPayments.length === 0 ? (
                      <div className="text-xs text-white/45 text-center py-6">No payments recorded yet.</div>
                    ) : (
                      clientPayments.map((pay) => (
                        <div key={pay.id} className="p-4 rounded-xl bg-white/[0.02] border border-white/[0.06] flex items-center justify-between text-xs">
                          <div>
                            <div className="font-bold text-white">
                              {pay.paymentMethod.toUpperCase()} ({pay.isManual ? 'Admin Manual' : 'Razorpay Verified'})
                            </div>
                            <div className="text-white/50">
                              {new Date(pay.paymentDate).toLocaleString()} · Ref: {pay.transactionReference || '-'}
                            </div>
                          </div>
                          <div className="font-bold text-emerald-300">
                            {formatMoney(pay.amount, pay.currency)}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                )}

                {profileTab === 'files' && (
                  <div className="space-y-3">
                    {clientFiles.length === 0 ? (
                      <div className="text-xs text-white/45 text-center py-6">No shared deliverables uploaded yet.</div>
                    ) : (
                      clientFiles.map((f) => (
                        <div key={f.id} className="p-3 rounded-xl bg-white/[0.02] border border-white/[0.06] flex items-center justify-between text-xs">
                          <div className="flex items-center gap-2">
                            <FileText className="w-4 h-4 text-[#C4B5FD]" />
                            <div>
                              <div className="font-semibold text-white">{f.name}</div>
                              <div className="text-[11px] text-white/45">{f.projectTitle} • {f.size}</div>
                            </div>
                          </div>
                          <a href={f.url} target="_blank" rel="noopener noreferrer" className="text-[#C4B5FD] hover:underline">
                            Open
                          </a>
                        </div>
                      ))
                    )}
                  </div>
                )}

                {profileTab === 'communication' && (
                  <div className="space-y-4">
                    <form onSubmit={handleSendMessage} className="space-y-2.5 p-4 rounded-xl bg-black/25 border border-white/[0.07]">
                      <input
                        type="text"
                        value={msgSubject}
                        onChange={(e) => setMsgSubject(e.target.value)}
                        placeholder="Message subject..."
                        className="w-full px-3 py-2 rounded-lg bg-black/40 border border-white/[0.1] text-xs text-white"
                      />
                      <textarea
                        rows={3}
                        value={msgBody}
                        onChange={(e) => setMsgBody(e.target.value)}
                        placeholder="Write a direct message visible in the client's portal..."
                        required
                        className="w-full px-3 py-2 rounded-lg bg-black/40 border border-white/[0.1] text-xs text-white"
                      />
                      <button
                        type="submit"
                        className="px-4 py-2 rounded-xl bg-[#8B5CF6] text-white text-xs font-bold inline-flex items-center gap-1.5"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>Send to Client Portal</span>
                      </button>
                    </form>

                    <div className="space-y-2.5">
                      {scopedMessages.map((m) => (
                        <div key={m.id} className="p-3.5 rounded-xl bg-white/[0.02] border border-white/[0.06] text-xs space-y-1">
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-white">{m.subject}</span>
                            <span className="text-[10px] font-mono text-[#C4B5FD]">
                              {m.senderName} ({m.senderRole})
                            </span>
                          </div>
                          <p className="text-white/70">{m.body}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {profileTab === 'internal_notes' && (
                  <div className="space-y-4">
                    <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/25 text-xs text-amber-200 flex items-center gap-2">
                      <Lock className="w-4 h-4 flex-none" />
                      <span>Internal Optenary notes are never exposed to the Client Portal.</span>
                    </div>

                    <form onSubmit={handleAddInternalNote} className="flex gap-2">
                      <input
                        type="text"
                        value={internalNoteInput}
                        onChange={(e) => setInternalNoteInput(e.target.value)}
                        placeholder="Add private operational note for internal team..."
                        className="flex-1 px-3 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-xs text-white"
                      />
                      <button type="submit" className="px-4 py-2 rounded-xl bg-[#8B5CF6] text-white text-xs font-bold">
                        Save Note
                      </button>
                    </form>

                    <div className="space-y-2">
                      {scopedNotes.map((n) => (
                        <div key={n.id} className="p-3 rounded-xl bg-white/[0.02] border border-white/[0.06] flex items-start justify-between gap-3 text-xs">
                          <div>
                            <div className="text-white/90">{n.note}</div>
                            <div className="text-[10px] font-mono text-white/40 mt-1">
                              {n.authorName} · {new Date(n.createdAt).toLocaleString()}
                            </div>
                          </div>
                          <button
                            onClick={() => deleteClientInternalNote(n.id)}
                            className="text-white/40 hover:text-red-400"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {profileTab === 'activity' && (
                  <div className="space-y-2.5">
                    {scopedAudit.length === 0 ? (
                      <div className="text-xs text-white/45 text-center py-6">No history logged for this client yet.</div>
                    ) : (
                      scopedAudit.map((l) => (
                        <div key={l.id} className="p-3 rounded-xl bg-white/[0.02] border border-white/[0.06] flex items-center justify-between text-xs">
                          <div className="flex items-start gap-2.5">
                            <Activity className="w-3.5 h-3.5 text-[#C4B5FD] mt-0.5" />
                            <div>
                              <div className="font-semibold text-white">{l.action}</div>
                              <div className="text-[11px] text-white/55">{l.details}</div>
                            </div>
                          </div>
                          <span className="text-[10px] font-mono text-white/40">{l.timestamp}</span>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Add / Edit Client Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveClient}
            className="w-full max-w-lg bg-[#110F1C] border border-white/[0.12] rounded-2xl p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">
                {editingClient ? 'Edit Client Profile' : 'Add New Client'}
              </h3>
              <button type="button" onClick={() => setShowAddModal(false)} className="text-white/50 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="text-[10px] font-mono uppercase text-white/50 block mb-1">Contact Name</label>
                <input required value={newClientName} onChange={(e) => setNewClientName(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-white" />
              </div>
              <div>
                <label className="text-[10px] font-mono uppercase text-white/50 block mb-1">Company Name</label>
                <input required value={newCompanyName} onChange={(e) => setNewCompanyName(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-white" />
              </div>
              <div>
                <label className="text-[10px] font-mono uppercase text-white/50 block mb-1">Email</label>
                <input required type="email" value={newEmail} onChange={(e) => setNewEmail(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-white" />
              </div>
              <div>
                <label className="text-[10px] font-mono uppercase text-white/50 block mb-1">WhatsApp / Phone</label>
                <input value={newPhone} onChange={(e) => setNewPhone(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-white" />
              </div>
              <div>
                <label className="text-[10px] font-mono uppercase text-white/50 block mb-1">Industry</label>
                <input value={newIndustry} onChange={(e) => setNewIndustry(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-white" />
              </div>
              <div>
                <label className="text-[10px] font-mono uppercase text-white/50 block mb-1">Client GSTIN (Optional)</label>
                <input value={newGstin} onChange={(e) => setNewGstin(e.target.value)} placeholder="Leave blank if N/A" className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-white" />
              </div>
              <div className="sm:col-span-2">
                <label className="text-[10px] font-mono uppercase text-white/50 block mb-1">Billing Address</label>
                <input value={newAddress} onChange={(e) => setNewAddress(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-white" />
              </div>
              <div>
                <label className="text-[10px] font-mono uppercase text-white/50 block mb-1">Website</label>
                <input value={newWebsite} onChange={(e) => setNewWebsite(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-white" />
              </div>
              <div>
                <label className="text-[10px] font-mono uppercase text-white/50 block mb-1">Estimated Account Value</label>
                <input value={newTotalValue} onChange={(e) => setNewTotalValue(e.target.value)} className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-white" />
              </div>
              {!editingClient && role === 'admin' && (
                <div className="sm:col-span-2 pt-2 border-t border-white/[0.08] space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="text-[10px] font-mono uppercase text-[#C4B5FD]">
                      Initial Client Portal Password (Optional)
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setNewPortalPassword(generateStrongPassword());
                        setShowNewPortalPassword(true);
                      }}
                      className="text-[10px] font-mono text-[#C4B5FD] hover:underline flex items-center gap-1"
                    >
                      <RefreshCw className="w-3 h-3" />
                      Generate Password
                    </button>
                  </div>
                  <div className="relative">
                    <input
                      type={showNewPortalPassword ? 'text' : 'password'}
                      value={newPortalPassword}
                      onChange={(e) => setNewPortalPassword(e.target.value)}
                      placeholder="Min 6 characters (can also be set later)"
                      className="w-full px-3 py-2 pr-9 rounded-xl bg-black/40 border border-white/[0.1] text-white font-mono"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPortalPassword(!showNewPortalPassword)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-white/45 hover:text-white"
                    >
                      {showNewPortalPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setShowAddModal(false)} className="px-4 py-2 rounded-xl bg-white/[0.06] text-xs text-white/70">Cancel</button>
              <button type="submit" className="px-5 py-2 rounded-xl bg-[#8B5CF6] text-white text-xs font-bold">
                {editingClient ? 'Save Changes' : 'Create Client'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Client Portal Password Provisioning Modal */}
      {passwordModalClient && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <form
            onSubmit={handleSavePortalCredentials}
            className="w-full max-w-md bg-[#110F1C] border border-[#8B5CF6]/35 rounded-2xl p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-[#C4B5FD]" />
                <h3 className="text-base font-bold text-white">Client Portal Credentials</h3>
              </div>
              <button
                type="button"
                onClick={() => setPasswordModalClient(null)}
                className="text-white/50 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-white/60">
              Set or reset the login email and password for <strong>{passwordModalClient.company}</strong>. Only administrators can issue or change client portal passwords.
            </p>

            {credentialError && (
              <div className="p-2.5 rounded-xl bg-red-500/15 border border-red-500/35 text-xs text-red-200">
                {credentialError}
              </div>
            )}

            <div className="space-y-3 text-xs">
              <div>
                <label className="text-[10px] font-mono uppercase text-white/50 block mb-1">
                  Client Login Email
                </label>
                <input
                  required
                  type="email"
                  value={portalEmailInput}
                  onChange={(e) => setPortalEmailInput(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/[0.1] text-white"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[10px] font-mono uppercase text-white/50">
                    New Portal Password
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setPortalPasswordInput(generateStrongPassword());
                      setShowPortalPassword(true);
                    }}
                    className="text-[10px] font-mono text-[#C4B5FD] hover:underline flex items-center gap-1"
                  >
                    <RefreshCw className="w-3 h-3" />
                    Generate Strong
                  </button>
                </div>
                <div className="relative">
                  <input
                    required
                    type={showPortalPassword ? 'text' : 'password'}
                    value={portalPasswordInput}
                    onChange={(e) => setPortalPasswordInput(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="w-full px-3 py-2 pr-9 rounded-xl bg-black/40 border border-white/[0.1] text-white font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPortalPassword(!showPortalPassword)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-white/45 hover:text-white"
                  >
                    {showPortalPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 pt-2">
              <button
                type="button"
                onClick={handleCopyCredentials}
                disabled={!portalEmailInput.trim() || portalPasswordInput.trim().length < 6}
                className="px-3 py-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.09] disabled:opacity-40 text-xs text-white/80 flex items-center gap-1.5"
              >
                {copiedCreds ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedCreds ? 'Copied' : 'Copy Login'}</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPasswordModalClient(null)}
                  className="px-4 py-2 rounded-xl bg-white/[0.06] text-xs text-white/70"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingCredentials}
                  className="px-5 py-2 rounded-xl bg-[#8B5CF6] hover:bg-[#7C3AED] disabled:opacity-50 text-white text-xs font-bold"
                >
                  {savingCredentials ? 'Saving...' : 'Save Password'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* Safe Delete Confirmation */}
      {clientToDelete && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#110F1C] border border-red-500/30 rounded-2xl p-6 space-y-4">
            <h3 className="text-base font-bold text-white">Delete Client Account?</h3>
            <p className="text-xs text-white/65">
              Deleting <strong>{clientToDelete.company}</strong> removes linked projects permanently. You can archive the client instead to keep full historical financial & audit records.
            </p>
            <div className="flex justify-end gap-2">
              <button onClick={() => setClientToDelete(null)} className="px-4 py-2 rounded-xl bg-white/[0.06] text-xs text-white">Cancel</button>
              <button
                onClick={() => {
                  archiveClient(clientToDelete.id);
                  setClientToDelete(null);
                }}
                className="px-4 py-2 rounded-xl bg-amber-500/20 text-amber-300 text-xs font-bold"
              >
                Archive Instead
              </button>
              <button
                onClick={() => {
                  deleteClient(clientToDelete.id);
                  setClientToDelete(null);
                }}
                className="px-4 py-2 rounded-xl bg-red-600 text-white text-xs font-bold"
              >
                Delete Permanently
              </button>
            </div>
          </div>
        </div>
      )}
    </PlatformLayout>
  );
}
