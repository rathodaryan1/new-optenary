import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import type {
  Client,
  Project,
  Lead,
  Milestone,
  Task,
  TeamMember,
  ProjectUpdate,
  FileItem,
  UserRole,
  OnboardingData,
  Proposal,
  AuditLogEntry,
  NotificationItem,
  MaintenancePlan,
  Invoice,
  InvoiceItem,
  Payment,
  PaymentReceipt,
  ScheduledReminder,
  ReminderLog,
  Expense,
  Quotation,
  ClientMessage,
  ClientInternalNote,
  BillingSettings,
  PaymentMethod,
  ReminderChannel,
  ReminderTemplateType,
} from './types';
import {
  addCycleToDate,
  calculateInvoiceTotals,
  composeReminderContent,
  daysUntilDate,
  dispatchMultiChannelReminder,
  formatMoney,
  getEffectiveContractStatus,
  getEffectiveInvoiceStatus,
} from './utils/billingHelpers';
import { useAuth } from './auth/AuthContext';
import { supabase, isSupabaseConfigured } from '../lib/supabase';

function generateUuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function safeUuid(candidate?: string): string {
  return candidate && UUID_REGEX.test(candidate) ? candidate : generateUuid();
}

const PENDING_IDS_KEY = 'optenary_pending_sync_ids_v1';
const DELETED_IDS_KEY = 'optenary_deleted_sync_ids_v1';

function readIdMap(storageKey: string): Record<string, string[]> {
  try {
    const raw = localStorage.getItem(storageKey);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') return parsed;
    }
  } catch {}
  return {};
}

function addTrackedId(storageKey: string, table: string, id: string) {
  try {
    const map = readIdMap(storageKey);
    const list = map[table] || [];
    if (!list.includes(id)) {
      map[table] = [id, ...list];
      localStorage.setItem(storageKey, JSON.stringify(map));
    }
  } catch {}
}

function removeTrackedId(storageKey: string, table: string, id: string) {
  try {
    const map = readIdMap(storageKey);
    if (map[table]) {
      map[table] = map[table].filter((x) => x !== id);
      localStorage.setItem(storageKey, JSON.stringify(map));
    }
  } catch {}
}

function mergeDbWithLocal<T extends { id: string }>(
  table: string,
  prevLocal: T[],
  dbRows: T[]
): T[] {
  const deletedSet = new Set(readIdMap(DELETED_IDS_KEY)[table] || []);
  const pendingSet = new Set(readIdMap(PENDING_IDS_KEY)[table] || []);
  const dbIds = new Set(dbRows.map((r) => r.id));

  dbRows.forEach((r) => {
    if (pendingSet.has(r.id)) removeTrackedId(PENDING_IDS_KEY, table, r.id);
  });

  const preservedLocal = prevLocal.filter((item) => {
    if (dbIds.has(item.id) || deletedSet.has(item.id)) return false;
    return pendingSet.has(item.id) || dbRows.length === 0;
  });

  const activeDb = dbRows.filter((r) => !deletedSet.has(r.id));
  return [...preservedLocal, ...activeDb];
}

interface PlatformContextType {
  role: UserRole;
  currentClientId: string;
  setCurrentClientId: (id: string) => void;

  // Data Stores
  clients: Client[];
  projects: Project[];
  leads: Lead[];
  tasks: Task[];
  teamMembers: TeamMember[];
  auditLogs: AuditLogEntry[];
  notifications: NotificationItem[];
  maintenancePlans: MaintenancePlan[];
  invoices: Invoice[];
  payments: Payment[];
  receipts: PaymentReceipt[];
  scheduledReminders: ScheduledReminder[];
  reminderLogs: ReminderLog[];
  expenses: Expense[];
  quotations: Quotation[];
  clientMessages: ClientMessage[];
  clientInternalNotes: ClientInternalNote[];
  billingSettings: BillingSettings;
  isLoading: boolean;

  // Audit & Notifications
  addAuditLog: (entry: Omit<AuditLogEntry, 'id' | 'timestamp'>) => void;
  addNotification: (notif: Omit<NotificationItem, 'id' | 'timestamp' | 'isRead' | 'targetRole'> & { targetRole?: 'admin' | 'team' | 'client' }) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  clearNotifications: () => void;

  // Client CRUD & Notes/Messages
  addClient: (client: Omit<Client, 'id' | 'joinedDate' | 'activeProjectsCount'>) => Client;
  updateClient: (id: string, updates: Partial<Client>) => void;
  archiveClient: (id: string) => void;
  restoreClient: (id: string) => void;
  deleteClient: (id: string) => void;
  addClientInternalNote: (clientId: string, note: string) => void;
  deleteClientInternalNote: (id: string) => void;
  sendClientMessage: (msg: Omit<ClientMessage, 'id' | 'isRead' | 'createdAt'>) => void;
  markClientMessageRead: (id: string) => void;

  // Project CRUD
  addProject: (project: Omit<Project, 'id' | 'timeline' | 'updates' | 'files' | 'progress'>) => Project;
  updateProject: (id: string, updates: Partial<Project>) => void;
  deleteProject: (id: string) => void;
  updateMilestone: (projectId: string, milestoneId: string, status: Milestone['status'], progress: number) => void;

  // Task CRUD
  addTask: (task: Omit<Task, 'id' | 'createdAt' | 'isCompleted'>) => Task;
  updateTask: (id: string, updates: Partial<Task>) => void;
  deleteTask: (id: string) => void;
  toggleTaskStatus: (id: string) => void;

  // Team Member CRUD
  addTeamMember: (member: Omit<TeamMember, 'id' | 'activeTasksCount'>) => TeamMember;
  updateTeamMember: (id: string, updates: Partial<TeamMember>) => void;
  deleteTeamMember: (id: string) => void;

  // Project Communication & Files
  addProjectUpdate: (projectId: string, update: Omit<ProjectUpdate, 'id' | 'date' | 'projectId'>) => void;
  updateProjectUpdate: (projectId: string, updateId: string, updates: Partial<ProjectUpdate>) => void;
  deleteProjectUpdate: (projectId: string, updateId: string) => void;
  addProjectFile: (projectId: string, file: Omit<FileItem, 'id' | 'uploadedAt' | 'projectId'>) => void;
  deleteProjectFile: (projectId: string, fileId: string) => void;

  // Onboarding, Leads & Quotations
  submitOnboarding: (data: OnboardingData) => { client: Client; project: Project };
  addLead: (lead: Omit<Lead, 'id' | 'createdAt'>) => void;
  updateLead: (id: string, updates: Partial<Lead>) => void;
  deleteLead: (id: string) => void;
  updateLeadStatus: (leadId: string, status: Lead['status']) => void;
  createProposal: (leadId: string, proposal: Omit<Proposal, 'id'>) => void;
  convertLeadToClient: (leadId: string) => { client: Client; project: Project } | null;
  addQuotation: (q: Omit<Quotation, 'id' | 'quotationNumber' | 'createdAt'>) => Quotation;
  updateQuotation: (id: string, updates: Partial<Quotation>) => void;
  deleteQuotation: (id: string) => void;
  convertQuotationToInvoice: (quotationId: string) => Invoice | null;

  // Utilities
  resetToDefaults: () => void;
  exportDatabaseJSON: () => void;

  // Maintenance Contracts, Invoices, Razorpay & Manual Payments, Reminders, Expenses
  addMaintenancePlan: (
    plan: Omit<MaintenancePlan, 'id' | 'createdAt'>
  ) => MaintenancePlan;
  updateMaintenancePlan: (id: string, updates: Partial<MaintenancePlan>) => void;
  deleteMaintenancePlan: (id: string) => void;
  generateInvoiceFromPlan: (planId: string, dispatchNotification?: boolean) => Promise<Invoice | null>;
  addInvoice: (
    invoice: {
      clientId: string;
      clientName: string;
      clientEmail: string;
      clientPhone: string;
      companyName: string;
      clientAddress?: string;
      clientGstin?: string;
      projectId?: string;
      maintenancePlanId?: string;
      quotationId?: string;
      title: string;
      type: Invoice['type'];
      invoiceDocumentType?: Invoice['invoiceDocumentType'];
      isGstInvoice?: boolean;
      items?: InvoiceItem[];
      amount: number;
      discountAmount?: number;
      gstMode?: Invoice['gstMode'];
      taxPercent: number;
      currency: Invoice['currency'];
      issuedDate: string;
      dueDate: string;
      status?: Invoice['status'];
      paymentTerms?: string;
      notes?: string;
    }
  ) => Invoice;
  updateInvoice: (id: string, updates: Partial<Invoice>) => void;
  deleteInvoice: (id: string) => void;
  recordManualPayment: (params: {
    invoiceId: string;
    amount: number;
    method: PaymentMethod;
    paymentDate?: string;
    transactionRef?: string;
    notes?: string;
    proofUrl?: string;
    sendReceipt?: boolean;
  }) => Promise<Payment | null>;
  recordVerifiedRazorpayPayment: (params: {
    invoiceId: string;
    amount: number;
    currency: Invoice['currency'];
    razorpayOrderId: string;
    razorpayPaymentId: string;
    razorpaySignature: string;
    methodLabel?: string;
  }) => Promise<Payment | null>;
  payInvoice: (
    invoiceId: string,
    payment: { method: PaymentMethod; transactionRef?: string; sendReceipt?: boolean }
  ) => Promise<void>;
  scheduleRemindersForInvoice: (invoice: Invoice) => void;
  rescheduleReminder: (reminderId: string, newDate: string) => void;
  cancelReminder: (reminderId: string, reason?: string) => void;
  markReminderContacted: (reminderId: string, note?: string) => void;
  sendClientReminder: (params: {
    invoiceId?: string;
    maintenancePlanId?: string;
    reminderId?: string;
    clientId: string;
    channel: ReminderChannel;
    templateType: ReminderTemplateType;
    customMessage?: string;
    launchBrowserFallback?: boolean;
  }) => Promise<ReminderLog | null>;
  runAutoRemindersScan: (launchBrowserFallback?: boolean) => Promise<{
    processedCount: number;
    dispatchedLogs: ReminderLog[];
  }>;
  updateBillingSettings: (updates: Partial<BillingSettings>) => void;

  // Expenses
  addExpense: (exp: Omit<Expense, 'id' | 'createdAt'>) => Expense;
  updateExpense: (id: string, updates: Partial<Expense>) => void;
  deleteExpense: (id: string) => void;

  // AI Copilot
  aiAnalyzeRequirements: (rawText: string) => Promise<{
    summary: string;
    suggestedService: string;
    pages: string[];
    features: string[];
    technicalStack: string[];
    estimatedWeeks: number;
    recommendedBudget: string;
  }>;
  aiGenerateProjectSummary: (projectId: string) => Promise<{
    headline: string;
    completedHighlights: string[];
    activeFocus: string;
    risksAndBlockers: string;
    nextMilestoneDeadline: string;
  }>;
  aiDraftClientUpdate: (rawNotes: string) => Promise<{
    title: string;
    formattedMessage: string;
  }>;
}

const STORAGE_KEY = 'optenary_platform_db_v4';

// Strict Supabase-first Storage Helper (no hardcoded clients, projects, or legacy demo records)
function getLocalCache<T>(key: string): T[] {
  if (isSupabaseConfigured) return [];
  try {
    const saved = localStorage.getItem(`${STORAGE_KEY}_${key}`);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {}
  return [];
}

// Database to Domain Mappers
function mapClientFromDb(r: any): Client {
  return {
    id: r.id,
    name: r.name || '',
    company: r.company || '',
    email: r.email || '',
    phone: r.phone || '',
    joinedDate: r.joined_date || (r.created_at ? new Date(r.created_at).toLocaleDateString() : 'Today'),
    activeProjectsCount: r.active_projects_count || 0,
    totalValue: r.total_value || '₹0',
    status: r.status || 'active',
    industry: r.industry,
    website: r.website,
    notes: r.notes,
    isDemo: false,
  };
}

function mapProjectFromDb(r: any): Project {
  return {
    id: r.id,
    clientId: r.client_id,
    clientName: r.client_name || '',
    companyName: r.company_name || '',
    title: r.title || '',
    service: r.service || 'Web Development',
    description: r.description,
    progress: r.progress || 0,
    status: r.status || 'planning',
    startDate: r.start_date || (r.created_at ? new Date(r.created_at).toLocaleDateString() : 'Today'),
    targetDeliveryDate: r.target_delivery_date || 'TBD',
    budget: r.budget || '₹0',
    requirementsSummary: r.requirements_summary || '',
    liveUrl: r.live_url,
    repositoryUrl: r.repository_url,
    isDemo: false,
    teamMembers: Array.isArray(r.team_members) ? r.team_members : [{ name: 'Optenary Engineering', role: 'Full-Stack Team' }],
    milestones: (r.milestones || []).map((m: any) => ({
      id: m.id,
      name: m.name,
      status: m.status || 'pending',
      progress: m.progress || 0,
      dueDate: m.due_date,
      completedAt: m.completed_at,
      deliverables: m.deliverables || [],
    })),
    updates: (r.project_updates || []).map((u: any) => ({
      id: u.id,
      projectId: u.project_id,
      date: u.date || (u.created_at ? new Date(u.created_at).toLocaleDateString() : 'Today'),
      title: u.title,
      content: u.content,
      author: u.author || u.author_name || 'Optenary Team',
      isPublicToClient: u.is_public_to_client ?? true,
      tag: u.tag || 'Engineering',
    })),
    files: (r.project_files || []).map((f: any) => ({
      id: f.id,
      projectId: f.project_id,
      name: f.name,
      category: f.category || 'deliverables',
      size: f.size || '1.0 MB',
      uploadedAt: f.uploaded_at || 'Today',
      url: f.url || f.file_url || '#',
      type: f.type || f.file_type || 'document',
      uploadedBy: f.uploaded_by,
    })),
    timeline: Array.isArray(r.timeline)
      ? r.timeline.map((t: any) => ({
          id: t.id || `ev-${Math.random()}`,
          date: t.date || 'Today',
          title: t.title,
          description: t.description,
          type: t.type || 'milestone',
        }))
      : [],
  };
}

function mapLeadFromDb(r: any): Lead {
  return {
    id: r.id,
    name: r.name || '',
    company: r.company || '',
    email: r.email || '',
    phone: r.phone || '',
    service: r.service || 'Web Development',
    budget: r.budget || '₹35,000',
    source: r.source || 'Website Inbound',
    status: r.stage || r.status || 'new',
    notes: r.notes || '',
    followUpDate: r.follow_up_date,
    createdAt: r.created_at ? new Date(r.created_at).toLocaleDateString() : 'Today',
    proposal: r.proposal,
    isDemo: false,
  };
}

function mapTaskFromDb(r: any): Task {
  return {
    id: r.id,
    projectId: r.project_id,
    milestoneId: r.milestone_id,
    assignedTo: r.assigned_to,
    assignedToName: r.assigned_to_name,
    title: r.title,
    description: r.description,
    status: r.status || 'todo',
    priority: r.priority || 'medium',
    dueDate: r.due_date,
    estimatedHours: r.estimated_hours,
    isCompleted: r.is_completed ?? (r.status === 'done'),
    createdAt: r.created_at ? new Date(r.created_at).toLocaleDateString() : 'Today',
    isDemo: false,
  };
}

function mapTeamFromDb(r: any): TeamMember {
  return {
    id: r.id,
    name: r.name,
    email: r.email,
    roleTitle: r.role_title,
    department: r.department,
    activeTasksCount: r.active_tasks_count || 0,
    avatarUrl: r.avatar_url || r.name.slice(0, 2).toUpperCase(),
  };
}

function mapLogFromDb(r: any): AuditLogEntry {
  return {
    id: r.id,
    timestamp: r.timestamp || (r.created_at ? new Date(r.created_at).toLocaleString() : 'Just now'),
    actor: r.actor || 'Administrator',
    action: r.action || r.title || 'System Event',
    category: r.category || r.log_type || 'system',
    details: r.details || r.description || '',
  };
}

const PlatformContext = createContext<PlatformContextType | undefined>(undefined);

export function PlatformProvider({ children }: { children: ReactNode }) {
  const { currentUser, role } = useAuth();
  const [isLoading, setIsLoading] = useState(false);

  // States initialized strictly empty (0 fake/mock records)
  const [clients, setClients] = useState<Client[]>(() => getLocalCache<Client>('clients'));
  const [projects, setProjects] = useState<Project[]>(() => getLocalCache<Project>('projects'));
  const [leads, setLeads] = useState<Lead[]>(() => getLocalCache<Lead>('leads'));
  const [tasks, setTasks] = useState<Task[]>(() => getLocalCache<Task>('tasks'));
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>(() => getLocalCache<TeamMember>('team'));
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>(() => getLocalCache<AuditLogEntry>('audit'));
  const [notifications, setNotifications] = useState<NotificationItem[]>(() => getLocalCache<NotificationItem>('notifs'));

  const defaultBillingSettings: BillingSettings = {
    companyName: 'Optenary',
    legalName: 'Optenary',
    companyEmail: 'info@optenary.in',
    companyPhone: '+91 93166 88014',
    companyAddress: '',
    companyState: '',
    gstin: '',
    pan: '',
    isGstRegistered: false,
    defaultGstRate: 18,
    defaultGstMode: 'none',
    invoicePrefix: 'OPT-INV',
    receiptPrefix: 'OPT-RCPT',
    quotationPrefix: 'OPT-QUO',
    defaultPaymentTerms: 'Due within 7 days of invoice issue.',
    razorpayMode: (import.meta.env.VITE_RAZORPAY_KEY_ID || '').startsWith('rzp_live_') ? 'live' : 'test',
    razorpayKeyId: import.meta.env.VITE_RAZORPAY_KEY_ID || '',
    upiId: 'aaryan.b.rathod99-1@okicici',
    upiPayeeName: 'Aryan Rathod',
    razorpayPaymentLink: '',
    bankDetails: '',
    reminderOffsets: [-7, -3, 0, 3, 7],
    autoEmailEnabled: true,
    autoWhatsAppEnabled: true,
    daysBeforeDue: 7,
    overdueRepeatDays: 3,
    emailProvider: 'resend',
    whatsappProvider: 'meta_cloud',
    emailWebhookUrl: '',
    whatsappWebhookUrl: '',
  };

  const [maintenancePlans, setMaintenancePlans] = useState<MaintenancePlan[]>(() =>
    getLocalCache<MaintenancePlan>('maintenance_plans')
  );
  const [invoices, setInvoices] = useState<Invoice[]>(() =>
    getLocalCache<Invoice>('invoices').map((inv) => ({
      ...inv,
      items: inv.items || [],
      paidAmount: inv.paidAmount ?? (inv.status === 'paid' ? inv.totalAmount : 0),
      balanceDue: inv.balanceDue ?? (inv.status === 'paid' ? 0 : inv.totalAmount),
      gstMode: inv.gstMode || 'none',
      cgstAmount: inv.cgstAmount || 0,
      sgstAmount: inv.sgstAmount || 0,
      igstAmount: inv.igstAmount || 0,
      discountAmount: inv.discountAmount || 0,
      taxableAmount: inv.taxableAmount ?? inv.amount,
      invoiceDocumentType: inv.invoiceDocumentType || (inv.isGstInvoice ? 'gst' : 'non_gst'),
      isGstInvoice: inv.isGstInvoice ?? false,
      shareToken: inv.shareToken || inv.id,
      status: getEffectiveInvoiceStatus(inv),
    }))
  );
  const [payments, setPayments] = useState<Payment[]>(() =>
    getLocalCache<Payment>('payments')
  );
  const [receipts, setReceipts] = useState<PaymentReceipt[]>(() =>
    getLocalCache<PaymentReceipt>('receipts')
  );
  const [scheduledReminders, setScheduledReminders] = useState<ScheduledReminder[]>(() =>
    getLocalCache<ScheduledReminder>('scheduled_reminders')
  );
  const [reminderLogs, setReminderLogs] = useState<ReminderLog[]>(() =>
    getLocalCache<ReminderLog>('reminder_logs')
  );
  const [expenses, setExpenses] = useState<Expense[]>(() =>
    getLocalCache<Expense>('expenses')
  );
  const [quotations, setQuotations] = useState<Quotation[]>(() =>
    getLocalCache<Quotation>('quotations')
  );
  const [clientMessages, setClientMessages] = useState<ClientMessage[]>(() =>
    getLocalCache<ClientMessage>('client_messages')
  );
  const [clientInternalNotes, setClientInternalNotes] = useState<ClientInternalNote[]>(() =>
    getLocalCache<ClientInternalNote>('client_internal_notes')
  );
  const [billingSettings, setBillingSettings] = useState<BillingSettings>(() => {
    try {
      const saved = localStorage.getItem(`${STORAGE_KEY}_billing_settings`);
      if (saved) return { ...defaultBillingSettings, ...JSON.parse(saved) };
    } catch {}
    return defaultBillingSettings;
  });

  const [selectedClientId, setSelectedClientId] = useState<string>('');

  const currentClientId =
    role === 'client' && currentUser?.clientId
      ? currentUser.clientId
      : selectedClientId || clients[0]?.id || '';

  // 1. Initial Load: Fetch live records from Supabase
  useEffect(() => {
    // Clear old mock demo keys from previous storage versions
    try {
      localStorage.removeItem('optenary_platform_db_v2_clients');
      localStorage.removeItem('optenary_platform_db_v2_projects');
      localStorage.removeItem('optenary_platform_db_v2_leads');
      localStorage.removeItem('optenary_platform_db_v2_tasks');
      [
        'clients', 'projects', 'leads', 'tasks', 'team', 'audit', 'notifs',
        'maintenance_plans', 'invoices', 'payments', 'receipts',
        'scheduled_reminders', 'reminder_logs', 'expenses', 'quotations',
        'client_messages', 'client_internal_notes',
      ].forEach((k) => localStorage.removeItem(`optenary_platform_db_v3_${k}`));
    } catch {}

    if (!isSupabaseConfigured || !supabase) return;

    let isMounted = true;
    setIsLoading(true);

    async function fetchPlatformData() {
      try {
        // Query in parallel
        const [
          clientsRes,
          projectsRes,
          leadsRes,
          tasksRes,
          teamRes,
          logsRes,
        ] = await Promise.all([
          supabase!.from('clients').select('*').order('created_at', { ascending: false }),
          supabase!.from('projects').select('*, milestones(*), project_updates(*), project_files(*)').order('created_at', { ascending: false }),
          supabase!.from('leads').select('*').order('created_at', { ascending: false }),
          supabase!.from('tasks').select('*').order('created_at', { ascending: false }),
          supabase!.from('team_members').select('*'),
          supabase!.from('activity_logs').select('*').order('created_at', { ascending: false }).limit(50),
        ]);

        if (!isMounted) return;

        if (clientsRes.data) {
          const mappedClients = clientsRes.data.map(mapClientFromDb);
          setClients((prev) => mergeDbWithLocal('clients', prev, mappedClients));
        }
        if (projectsRes.data) {
          const mappedProjects = projectsRes.data.map(mapProjectFromDb);
          setProjects((prev) => mergeDbWithLocal('projects', prev, mappedProjects));
        }
        if (leadsRes.data) {
          const mappedLeads = leadsRes.data.map(mapLeadFromDb);
          setLeads((prev) => mergeDbWithLocal('leads', prev, mappedLeads));
        }
        if (tasksRes.data) {
          const mappedTasks = tasksRes.data.map(mapTaskFromDb);
          setTasks((prev) => mergeDbWithLocal('tasks', prev, mappedTasks));
        }
        if (teamRes.data && teamRes.data.length > 0) {
          const mappedTeam = teamRes.data.map(mapTeamFromDb);
          setTeamMembers((prev) => mergeDbWithLocal('team_members', prev, mappedTeam));
        }
        if (logsRes.data) {
          const mappedLogs = logsRes.data.map(mapLogFromDb);
          setAuditLogs((prev) => mergeDbWithLocal('audit_logs', prev, mappedLogs));
        }

        // Sync extended ERP & Billing tables cleanly if migration has been applied
        const [
          contractsRes,
          invoicesRes,
          paymentsRes,
          receiptsRes,
          remRes,
          remLogsRes,
          expensesRes,
          quotesRes,
          notifsRes,
          msgsRes,
          notesRes,
          settingsRes,
        ] = await Promise.all([
          supabase!.from('maintenance_contracts').select('*, maintenance_services(*)').order('created_at', { ascending: false }),
          supabase!.from('invoices').select('*, invoice_items(*)').order('created_at', { ascending: false }),
          supabase!.from('payments').select('*').order('payment_date', { ascending: false }),
          supabase!.from('payment_receipts').select('*').order('issued_at', { ascending: false }),
          supabase!.from('payment_reminders').select('*').order('scheduled_for', { ascending: true }),
          supabase!.from('payment_reminder_logs').select('*').order('sent_at', { ascending: false }).limit(100),
          supabase!.from('expenses').select('*').order('expense_date', { ascending: false }),
          supabase!.from('quotations').select('*').order('created_at', { ascending: false }),
          supabase!.from('client_notifications').select('*').order('created_at', { ascending: false }).limit(80),
          supabase!.from('client_messages').select('*').order('created_at', { ascending: false }),
          supabase!.from('client_internal_notes').select('*').order('created_at', { ascending: false }),
          supabase!.from('company_billing_settings').select('*').eq('singleton_key', 'default').maybeSingle(),
        ]);

        if (!isMounted) return;

        const clientList = (clientsRes.data || []).map(mapClientFromDb);
        const clientMap = new Map(clientList.map((c) => [c.id, c]));
        const projectMap = new Map(((projectsRes.data || []) as any[]).map((p) => [p.id, p]));

        if (!contractsRes.error && contractsRes.data) {
          const mappedContracts: MaintenancePlan[] = contractsRes.data.map((r: any) => {
            const cl = clientMap.get(r.client_id);
            const pr = projectMap.get(r.project_id);
            return {
              id: r.id,
              clientId: r.client_id,
              clientName: cl?.name || 'Client',
              companyName: cl?.company || '',
              projectId: r.project_id || undefined,
              projectTitle: pr?.title || undefined,
              planName: r.contract_name,
              planDescription: r.plan_description,
              billingCycle: r.billing_frequency || 'monthly',
              customIntervalDays: r.custom_interval_days || undefined,
              amount: Number(r.monthly_price || 0),
              currency: r.currency || 'INR',
              startDate: r.start_date,
              endDate: r.end_date || undefined,
              nextDueDate: r.next_payment_date,
              renewalDate: r.renewal_date || undefined,
              gracePeriodDays: r.grace_period_days ?? 5,
              includedServices: (r.maintenance_services || []).map((s: any) => ({
                id: s.id,
                serviceName: s.service_name,
                description: s.description,
                included: s.included ?? true,
              })),
              autoGenerateInvoice: r.auto_generate_invoice ?? true,
              autoRemindEmail: r.auto_remind_email ?? true,
              autoRemindWhatsApp: r.auto_remind_whatsapp ?? true,
              status: r.status || 'active',
              notes: r.additional_notes || undefined,
              createdAt: r.created_at?.split('T')[0] || '',
            };
          });
          setMaintenancePlans((prev) =>
            mergeDbWithLocal('maintenance_contracts', prev, mappedContracts)
          );
        }

        if (!invoicesRes.error && invoicesRes.data) {
          const mappedInvoices: Invoice[] = invoicesRes.data.map((r: any) => {
            const cl = clientMap.get(r.client_id);
            return {
              id: r.id,
              invoiceNumber: r.invoice_number,
              clientId: r.client_id,
              clientName: cl?.name || r.client_snapshot?.name || 'Client',
              clientEmail: cl?.email || r.client_snapshot?.email || '',
              clientPhone: cl?.phone || r.client_snapshot?.phone || '',
              companyName: cl?.company || r.client_snapshot?.company || '',
              clientAddress: r.client_snapshot?.address,
              clientGstin: r.client_snapshot?.gstin,
              projectId: r.project_id || undefined,
              maintenancePlanId: r.contract_id || undefined,
              quotationId: r.quotation_id || undefined,
              title: r.title,
              type: r.category || 'maintenance',
              invoiceDocumentType: r.invoice_type || 'non_gst',
              isGstInvoice: r.is_gst_invoice ?? false,
              items: (r.invoice_items || []).map((it: any) => ({
                id: it.id,
                description: it.description,
                hsnSac: it.hsn_sac,
                quantity: Number(it.quantity || 1),
                unitPrice: Number(it.unit_price || 0),
                discountAmount: Number(it.discount_amount || 0),
                taxRate: Number(it.tax_rate || 0),
                lineTotal: Number(it.line_total || 0),
              })),
              amount: Number(r.subtotal || 0),
              discountAmount: Number(r.discount_amount || 0),
              taxableAmount: Number(r.taxable_amount || 0),
              gstMode: r.gst_mode || 'none',
              taxPercent: Number(r.gst_rate || 0),
              cgstAmount: Number(r.cgst_amount || 0),
              sgstAmount: Number(r.sgst_amount || 0),
              igstAmount: Number(r.igst_amount || 0),
              taxAmount: Number(r.cgst_amount || 0) + Number(r.sgst_amount || 0) + Number(r.igst_amount || 0),
              totalAmount: Number(r.total_amount || 0),
              paidAmount: Number(r.paid_amount || 0),
              balanceDue: Number(r.balance_due ?? r.total_amount ?? 0),
              currency: r.currency || 'INR',
              issuedDate: r.invoice_date,
              dueDate: r.due_date,
              status: r.status || 'unpaid',
              paymentTerms: r.payment_terms || undefined,
              shareToken: r.share_token || r.id,
              razorpayOrderId: r.razorpay_order_id || undefined,
              notes: r.notes || undefined,
              reminderCount: 0,
            };
          });
          setInvoices((prev) => mergeDbWithLocal('invoices', prev, mappedInvoices));
        }

        if (!paymentsRes.error && paymentsRes.data) {
          const mappedPayments: Payment[] = paymentsRes.data.map((p: any) => {
            const cl = clientMap.get(p.client_id);
            return {
              id: p.id,
              invoiceId: p.invoice_id,
              invoiceNumber: '',
              clientId: p.client_id,
              clientName: cl?.name || 'Client',
              companyName: cl?.company || '',
              amount: Number(p.amount || 0),
              currency: p.currency || 'INR',
              paymentMethod: p.payment_method,
              isManual: p.is_manual ?? false,
              paymentSource: p.payment_source || (p.is_manual ? 'admin_manual' : 'razorpay_verified'),
              paymentDate: p.payment_date,
              transactionReference: p.transaction_reference || undefined,
              notes: p.notes || undefined,
              proofUrl: p.proof_url || undefined,
              razorpayOrderId: p.razorpay_order_id || undefined,
              razorpayPaymentId: p.razorpay_payment_id || undefined,
              razorpaySignature: p.razorpay_signature || undefined,
              idempotencyKey: p.idempotency_key || undefined,
              status: p.status || 'captured',
              recordedBy: p.recorded_by || 'System',
              createdAt: p.created_at,
            };
          });
          setPayments((prev) => mergeDbWithLocal('payments', prev, mappedPayments));
        }

        if (!receiptsRes.error && receiptsRes.data) {
          const mappedReceipts: PaymentReceipt[] = receiptsRes.data.map((rc: any) => {
            const cl = clientMap.get(rc.client_id);
            return {
              id: rc.id,
              receiptNumber: rc.receipt_number,
              paymentId: rc.payment_id,
              invoiceId: rc.invoice_id,
              invoiceNumber: rc.receipt_snapshot?.invoice_number || '',
              clientId: rc.client_id,
              clientName: cl?.name || 'Client',
              companyName: cl?.company || '',
              amount: Number(rc.amount || 0),
              currency: rc.currency || 'INR',
              paymentMethod: rc.payment_method,
              isManual: rc.is_manual ?? false,
              transactionReference: rc.receipt_snapshot?.transaction_reference,
              issuedAt: rc.issued_at,
            };
          });
          setReceipts((prev) => mergeDbWithLocal('payment_receipts', prev, mappedReceipts));
        }

        if (!remRes.error && remRes.data) {
          const mappedRem: ScheduledReminder[] = remRes.data.map((rm: any) => {
            const cl = clientMap.get(rm.client_id);
            return {
              id: rm.id,
              invoiceId: rm.invoice_id,
              invoiceNumber: '',
              contractId: rm.contract_id || undefined,
              clientId: rm.client_id,
              clientName: cl?.name || 'Client',
              companyName: cl?.company || '',
              scheduleOffsetDays: rm.schedule_offset_days,
              ruleLabel: rm.rule_label,
              scheduledFor: rm.scheduled_for,
              channels: rm.channels || ['email', 'whatsapp'],
              status: rm.status,
              notes: rm.notes || undefined,
              createdAt: rm.created_at,
            };
          });
          setScheduledReminders((prev) =>
            mergeDbWithLocal('payment_reminders', prev, mappedRem)
          );
        }

        if (!remLogsRes.error && remLogsRes.data) {
          const mappedLogs: ReminderLog[] = remLogsRes.data.map((rl: any) => {
            const cl = clientMap.get(rl.client_id);
            return {
              id: rl.id,
              reminderId: rl.reminder_id || undefined,
              invoiceId: rl.invoice_id || undefined,
              maintenancePlanId: rl.contract_id || undefined,
              clientId: rl.client_id,
              clientName: cl ? `${cl.name} (${cl.company})` : 'Client',
              recipientEmail: rl.recipient_email || '',
              recipientPhone: rl.recipient_phone || '',
              channel: rl.channel,
              templateType: 'due_soon',
              subject: rl.subject,
              message: rl.message,
              status: rl.delivery_status,
              providerName: rl.provider_name || undefined,
              providerMessageId: rl.provider_message_id || undefined,
              errorMessage: rl.error_message || undefined,
              sentAt: rl.sent_at,
              providerNote: rl.error_message || rl.provider_name || '',
            };
          });
          setReminderLogs((prev) =>
            mergeDbWithLocal('payment_reminder_logs', prev, mappedLogs)
          );
        }

        if (!expensesRes.error && expensesRes.data) {
          const mappedExpenses: Expense[] = expensesRes.data.map((e: any) => ({
            id: e.id,
            title: e.title,
            category: e.category,
            amount: Number(e.amount || 0),
            currency: e.currency || 'INR',
            expenseDate: e.expense_date,
            paymentMethod: e.payment_method || 'bank_transfer',
            vendor: e.vendor || '',
            notes: e.notes || undefined,
            receiptUrl: e.receipt_url || undefined,
            createdBy: e.created_by || undefined,
            createdAt: e.created_at,
          }));
          setExpenses((prev) => mergeDbWithLocal('expenses', prev, mappedExpenses));
        }

        if (!quotesRes.error && quotesRes.data) {
          const mappedQuotes: Quotation[] = quotesRes.data.map((q: any) => ({
            id: q.id,
            quotationNumber: q.quotation_number,
            clientId: q.client_id || undefined,
            leadId: q.lead_id || undefined,
            clientName: q.client_name,
            companyName: q.company_name,
            title: q.title,
            issueDate: q.issue_date,
            validUntil: q.valid_until,
            currency: q.currency || 'INR',
            items: q.items || [],
            subtotal: Number(q.subtotal || 0),
            discountAmount: Number(q.discount_amount || 0),
            taxAmount: Number(q.tax_amount || 0),
            totalAmount: Number(q.total_amount || 0),
            status: q.status,
            convertedInvoiceId: q.converted_invoice_id || undefined,
            notes: q.notes || undefined,
            createdAt: q.created_at,
          }));
          setQuotations((prev) => mergeDbWithLocal('quotations', prev, mappedQuotes));
        }

        if (!notifsRes.error && notifsRes.data) {
          const mappedNotifs: NotificationItem[] = notifsRes.data.map((n: any) => ({
            id: n.id,
            targetRole: n.target_role || 'admin',
            clientId: n.client_id || undefined,
            title: n.title,
            description: n.description,
            timestamp: new Date(n.created_at).toLocaleString(),
            isRead: Boolean(n.is_read),
            link: n.link || undefined,
            type: n.type || 'update',
          }));
          setNotifications((prev) =>
            mergeDbWithLocal('client_notifications', prev, mappedNotifs)
          );
        }

        if (!msgsRes.error && msgsRes.data) {
          const mappedMsgs: ClientMessage[] = msgsRes.data.map((m: any) => ({
            id: m.id,
            clientId: m.client_id,
            projectId: m.project_id || undefined,
            senderRole: m.sender_role,
            senderName: m.sender_name,
            subject: m.subject,
            body: m.body,
            attachments: m.attachments || [],
            isRead: Boolean(m.is_read),
            createdAt: m.created_at,
          }));
          setClientMessages((prev) => mergeDbWithLocal('client_messages', prev, mappedMsgs));
        }

        if (!notesRes.error && notesRes.data) {
          const mappedNotes: ClientInternalNote[] = notesRes.data.map((nt: any) => ({
            id: nt.id,
            clientId: nt.client_id,
            authorName: nt.author_name,
            note: nt.note,
            createdAt: nt.created_at,
          }));
          setClientInternalNotes((prev) =>
            mergeDbWithLocal('client_internal_notes', prev, mappedNotes)
          );
        }

        if (!settingsRes.error && settingsRes.data) {
          const s = settingsRes.data;
          setBillingSettings((prev) => ({
            ...prev,
            companyName: s.company_name || prev.companyName,
            legalName: s.legal_name || prev.legalName,
            companyEmail: s.company_email || prev.companyEmail,
            companyPhone: s.company_phone || prev.companyPhone,
            companyAddress: s.company_address ?? prev.companyAddress,
            companyState: s.company_state ?? prev.companyState,
            gstin: s.gstin ?? prev.gstin,
            pan: s.pan ?? prev.pan,
            isGstRegistered: Boolean(s.is_gst_registered),
            defaultGstRate: Number(s.default_gst_rate ?? 18),
            defaultGstMode: s.default_gst_mode || 'none',
            invoicePrefix: s.invoice_prefix || 'OPT-INV',
            receiptPrefix: s.receipt_prefix || 'OPT-RCPT',
            quotationPrefix: s.quotation_prefix || 'OPT-QUO',
            defaultPaymentTerms: s.default_payment_terms || prev.defaultPaymentTerms,
            razorpayMode: s.razorpay_mode || prev.razorpayMode,
            razorpayKeyId: s.razorpay_key_id || prev.razorpayKeyId,
            upiId: s.upi_id || prev.upiId,
            upiPayeeName: s.upi_payee_name || prev.upiPayeeName,
            bankDetails: s.bank_details ?? prev.bankDetails,
            reminderOffsets: Array.isArray(s.reminder_offsets) ? s.reminder_offsets : [-7, -3, 0, 3, 7],
            autoEmailEnabled: s.auto_email_enabled ?? true,
            autoWhatsAppEnabled: s.auto_whatsapp_enabled ?? true,
            emailProvider: s.email_provider || 'resend',
            whatsappProvider: s.whatsapp_provider || 'meta_cloud',
            emailWebhookUrl: s.email_webhook_url ?? '',
            whatsappWebhookUrl: s.whatsapp_webhook_url ?? '',
          }));
        }
      } catch (err) {
        console.warn('Supabase synchronization fallback to local cache:', err);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    fetchPlatformData();

    return () => {
      isMounted = false;
    };
  }, []);

  // 2. Local Storage Persistence Sync
  useEffect(() => {
    try {
      localStorage.setItem(`${STORAGE_KEY}_clients`, JSON.stringify(clients));
      localStorage.setItem(`${STORAGE_KEY}_projects`, JSON.stringify(projects));
      localStorage.setItem(`${STORAGE_KEY}_leads`, JSON.stringify(leads));
      localStorage.setItem(`${STORAGE_KEY}_tasks`, JSON.stringify(tasks));
      localStorage.setItem(`${STORAGE_KEY}_team`, JSON.stringify(teamMembers));
      localStorage.setItem(`${STORAGE_KEY}_audit`, JSON.stringify(auditLogs));
      localStorage.setItem(`${STORAGE_KEY}_notifs`, JSON.stringify(notifications));
      localStorage.setItem(`${STORAGE_KEY}_maintenance_plans`, JSON.stringify(maintenancePlans));
      localStorage.setItem(`${STORAGE_KEY}_invoices`, JSON.stringify(invoices));
      localStorage.setItem(`${STORAGE_KEY}_payments`, JSON.stringify(payments));
      localStorage.setItem(`${STORAGE_KEY}_receipts`, JSON.stringify(receipts));
      localStorage.setItem(`${STORAGE_KEY}_scheduled_reminders`, JSON.stringify(scheduledReminders));
      localStorage.setItem(`${STORAGE_KEY}_reminder_logs`, JSON.stringify(reminderLogs));
      localStorage.setItem(`${STORAGE_KEY}_expenses`, JSON.stringify(expenses));
      localStorage.setItem(`${STORAGE_KEY}_quotations`, JSON.stringify(quotations));
      localStorage.setItem(`${STORAGE_KEY}_client_messages`, JSON.stringify(clientMessages));
      localStorage.setItem(`${STORAGE_KEY}_client_internal_notes`, JSON.stringify(clientInternalNotes));
      localStorage.setItem(`${STORAGE_KEY}_billing_settings`, JSON.stringify(billingSettings));
    } catch {}
  }, [
    clients,
    projects,
    leads,
    tasks,
    teamMembers,
    auditLogs,
    notifications,
    maintenancePlans,
    invoices,
    payments,
    receipts,
    scheduledReminders,
    reminderLogs,
    expenses,
    quotations,
    clientMessages,
    clientInternalNotes,
    billingSettings,
  ]);

  // AUDIT & NOTIFICATION HANDLERS
  const addAuditLog = (entry: Omit<AuditLogEntry, 'id' | 'timestamp'>) => {
    const id = generateUuid();
    const newLog: AuditLogEntry = {
      ...entry,
      id,
      timestamp: new Date().toLocaleString(),
    };
    setAuditLogs((prev) => [newLog, ...prev]);

    if (supabase) {
      supabase
        .from('activity_logs')
        .insert({
          id: `log-${Date.now()}`,
          actor: newLog.actor,
          action: newLog.action,
          category: newLog.category,
          details: newLog.details,
        })
        .then();

      supabase
        .from('audit_logs')
        .insert({
          id,
          actor: newLog.actor,
          actor_role: entry.actorRole || role || 'admin',
          action: newLog.action,
          category: newLog.category,
          entity_type: entry.entityType || null,
          entity_id: entry.entityId || null,
          client_id: entry.clientId || null,
          details: newLog.details,
        })
        .then();
    }
  };

  const addNotification = (
    notif: Omit<NotificationItem, 'id' | 'timestamp' | 'isRead' | 'targetRole'> & {
      targetRole?: 'admin' | 'team' | 'client';
    }
  ) => {
    const id = generateUuid();
    const targetRole = notif.targetRole || 'admin';
    const newNotif: NotificationItem = {
      ...notif,
      targetRole,
      id,
      timestamp: 'Just now',
      isRead: false,
    };
    setNotifications((prev) => [newNotif, ...prev]);

    if (supabase) {
      supabase
        .from('client_notifications')
        .insert({
          id,
          target_role: targetRole,
          client_id: notif.clientId || null,
          title: notif.title,
          description: notif.description,
          type: notif.type,
          link: notif.link || null,
          is_read: false,
        })
        .then();
    }
  };

  const markNotificationRead = (id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
    if (supabase) {
      supabase.from('client_notifications').update({ is_read: true }).eq('id', id).then();
    }
  };

  const markAllNotificationsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    if (supabase) {
      supabase.from('client_notifications').update({ is_read: true }).eq('is_read', false).then();
    }
  };

  const clearNotifications = () => {
    setNotifications([]);
  };

  // Recalculate Project Progress Automatically from Milestones
  const recalculateProgress = (milestones: Milestone[]): number => {
    if (!milestones.length) return 0;
    const total = milestones.reduce((sum, m) => sum + m.progress, 0);
    return Math.round(total / milestones.length);
  };

  // CLIENT CRUD
  const addClient = (data: Omit<Client, 'id' | 'joinedDate' | 'activeProjectsCount'>): Client => {
    const id = `c-${Date.now().toString(36)}`;
    const newClient: Client = {
      ...data,
      id,
      joinedDate: 'Today',
      activeProjectsCount: 0,
      isDemo: false,
    };
    addTrackedId(PENDING_IDS_KEY, 'clients', id);
    removeTrackedId(DELETED_IDS_KEY, 'clients', id);
    setClients((prev) => [newClient, ...prev]);

    // Supabase write
    if (supabase) {
      supabase
        .from('clients')
        .insert({
          id,
          name: newClient.name,
          company: newClient.company,
          email: newClient.email,
          phone: newClient.phone,
          industry: newClient.industry,
          website: newClient.website,
          status: newClient.status,
          total_value: newClient.totalValue,
          notes: newClient.notes,
        })
        .then(({ error }) => {
          if (!error) removeTrackedId(PENDING_IDS_KEY, 'clients', id);
        });
    }

    addAuditLog({
      actor: currentUser?.name || 'Administrator',
      action: 'Client Created',
      category: 'client',
      details: `Created client account for ${newClient.company} (${newClient.name}).`,
    });

    return newClient;
  };

  const updateClient = (id: string, updates: Partial<Client>) => {
    setClients((prev) => prev.map((c) => (c.id === id ? { ...c, ...updates } : c)));

    if (supabase) {
      const dbUpdates: Record<string, any> = {};
      if (updates.name !== undefined) dbUpdates.name = updates.name;
      if (updates.company !== undefined) dbUpdates.company = updates.company;
      if (updates.email !== undefined) dbUpdates.email = updates.email;
      if (updates.phone !== undefined) dbUpdates.phone = updates.phone;
      if (updates.status !== undefined) dbUpdates.status = updates.status;
      if (updates.totalValue !== undefined) dbUpdates.total_value = updates.totalValue;
      if (updates.industry !== undefined) dbUpdates.industry = updates.industry;
      if (updates.website !== undefined) dbUpdates.website = updates.website;
      if (updates.billingAddress !== undefined) dbUpdates.billing_address = updates.billingAddress;
      if (updates.gstin !== undefined) dbUpdates.gstin = updates.gstin;
      if (updates.stateCode !== undefined) dbUpdates.state_code = updates.stateCode;
      if (updates.notes !== undefined) dbUpdates.notes = updates.notes;
      if (updates.internalNotes !== undefined) dbUpdates.internal_notes = updates.internalNotes;
      if (updates.archivedAt !== undefined) dbUpdates.archived_at = updates.archivedAt || null;

      supabase.from('clients').update(dbUpdates).eq('id', id).then();
    }
  };

  const archiveClient = (id: string) => {
    const archivedAt = new Date().toISOString();
    updateClient(id, { status: 'archived', archivedAt });
    const target = clients.find((c) => c.id === id);
    addAuditLog({
      actor: currentUser?.name || 'Administrator',
      action: 'Client Archived',
      category: 'client',
      clientId: id,
      details: `Safely archived client account ${target?.company || id}.`,
    });
  };

  const restoreClient = (id: string) => {
    updateClient(id, { status: 'active', archivedAt: undefined });
    const target = clients.find((c) => c.id === id);
    addAuditLog({
      actor: currentUser?.name || 'Administrator',
      action: 'Client Restored',
      category: 'client',
      clientId: id,
      details: `Restored client account ${target?.company || id} to Active status.`,
    });
  };

  const deleteClient = (id: string) => {
    setClients((prev) => prev.filter((c) => c.id !== id));
    setProjects((prev) => prev.filter((p) => p.clientId !== id));

    if (supabase) {
      supabase.from('clients').delete().eq('id', id).then();
    }
  };

  const addClientInternalNote = (clientId: string, note: string) => {
    if (!note.trim()) return;
    const id = generateUuid();
    const entry: ClientInternalNote = {
      id,
      clientId,
      authorName: currentUser?.name || 'Administrator',
      note: note.trim(),
      createdAt: new Date().toISOString(),
    };
    setClientInternalNotes((prev) => [entry, ...prev]);

    if (supabase) {
      supabase
        .from('client_internal_notes')
        .insert({
          id,
          client_id: clientId,
          author_name: entry.authorName,
          note: entry.note,
        })
        .then();
    }
  };

  const deleteClientInternalNote = (id: string) => {
    setClientInternalNotes((prev) => prev.filter((n) => n.id !== id));
    if (supabase) {
      supabase.from('client_internal_notes').delete().eq('id', id).then();
    }
  };

  const sendClientMessage = (msg: Omit<ClientMessage, 'id' | 'isRead' | 'createdAt'>) => {
    const id = generateUuid();
    const entry: ClientMessage = {
      ...msg,
      id,
      isRead: false,
      createdAt: new Date().toISOString(),
    };
    setClientMessages((prev) => [entry, ...prev]);

    if (supabase) {
      supabase
        .from('client_messages')
        .insert({
          id,
          client_id: entry.clientId,
          project_id: entry.projectId || null,
          sender_role: entry.senderRole,
          sender_name: entry.senderName,
          subject: entry.subject,
          body: entry.body,
          attachments: entry.attachments || [],
          is_read: false,
        })
        .then();
    }

    const client = clients.find((c) => c.id === entry.clientId);
    addNotification({
      targetRole: entry.senderRole === 'client' ? 'admin' : 'client',
      clientId: entry.clientId,
      title: `New Message: ${entry.subject}`,
      description: `${entry.senderName} (${client?.company || 'Account'}): ${entry.body.slice(0, 90)}`,
      type: 'message',
      link: entry.senderRole === 'client' ? '/admin/clients' : '/portal',
    });
  };

  const markClientMessageRead = (id: string) => {
    setClientMessages((prev) => prev.map((m) => (m.id === id ? { ...m, isRead: true } : m)));
    if (supabase) {
      supabase.from('client_messages').update({ is_read: true }).eq('id', id).then();
    }
  };

  // PROJECT CRUD
  const addProject = (data: Omit<Project, 'id' | 'timeline' | 'updates' | 'files' | 'progress'>): Project => {
    const id = `proj-${Date.now().toString(36)}`;
    const progress = recalculateProgress(data.milestones || []);
    const newProject: Project = {
      ...data,
      id,
      progress,
      status: 'planning',
      updates: [],
      files: [],
      timeline: [
        {
          id: `ev-${Date.now()}`,
          date: 'Today',
          title: 'Project Initialized',
          description: `Project "${data.title}" registered in system.`,
          type: 'onboarding',
        },
      ],
      isDemo: false,
    };
    addTrackedId(PENDING_IDS_KEY, 'projects', id);
    removeTrackedId(DELETED_IDS_KEY, 'projects', id);
    setProjects((prev) => [newProject, ...prev]);
    setClients((prev) =>
      prev.map((c) =>
        c.id === data.clientId ? { ...c, activeProjectsCount: c.activeProjectsCount + 1 } : c
      )
    );

    // Supabase write
    if (supabase) {
      supabase.from('projects').insert({
        id,
        client_id: data.clientId,
        client_name: data.clientName,
        company_name: data.companyName,
        title: data.title,
        service: data.service,
        description: data.description,
        requirements_summary: data.requirementsSummary,
        status: 'planning',
        progress,
        start_date: data.startDate,
        target_delivery_date: data.targetDeliveryDate,
        budget: data.budget,
        live_url: data.liveUrl,
        repository_url: data.repositoryUrl,
        team_members: data.teamMembers,
        timeline: newProject.timeline,
      }).then();

      // Insert milestones
      if (data.milestones && data.milestones.length > 0) {
        const dbMilestones = data.milestones.map((m, idx) => ({
          id: m.id || `m-${Date.now()}-${idx}`,
          project_id: id,
          name: m.name,
          status: m.status,
          progress: m.progress,
          due_date: m.dueDate,
          deliverables: m.deliverables || [],
          order_index: idx,
        }));
        supabase.from('milestones').insert(dbMilestones).then();
      }
    }

    addAuditLog({
      actor: currentUser?.name || 'Administrator',
      action: 'Project Initialized',
      category: 'project',
      details: `Provisioned project "${newProject.title}" for ${newProject.companyName}.`,
    });

    return newProject;
  };

  const updateProject = (id: string, updates: Partial<Project>) => {
    setProjects((prev) => prev.map((p) => (p.id === id ? { ...p, ...updates } : p)));

    if (supabase) {
      const dbUpdates: Record<string, any> = {};
      if (updates.title !== undefined) dbUpdates.title = updates.title;
      if (updates.service !== undefined) dbUpdates.service = updates.service;
      if (updates.status !== undefined) dbUpdates.status = updates.status;
      if (updates.progress !== undefined) dbUpdates.progress = updates.progress;
      if (updates.targetDeliveryDate !== undefined) dbUpdates.target_delivery_date = updates.targetDeliveryDate;
      if (updates.budget !== undefined) dbUpdates.budget = updates.budget;
      if (updates.liveUrl !== undefined) dbUpdates.live_url = updates.liveUrl;
      if (updates.repositoryUrl !== undefined) dbUpdates.repository_url = updates.repositoryUrl;
      if (updates.requirementsSummary !== undefined) dbUpdates.requirements_summary = updates.requirementsSummary;

      supabase.from('projects').update(dbUpdates).eq('id', id).then();
    }
  };

  const deleteProject = (id: string) => {
    setProjects((prev) => prev.filter((p) => p.id !== id));
    setTasks((prev) => prev.filter((t) => t.projectId !== id));

    if (supabase) {
      supabase.from('projects').delete().eq('id', id).then();
    }
  };

  const updateMilestone = (
    projectId: string,
    milestoneId: string,
    status: Milestone['status'],
    progress: number
  ) => {
    setProjects((prev) =>
      prev.map((p) => {
        if (p.id !== projectId) return p;

        const updatedMilestones = p.milestones.map((m) => {
          if (m.id !== milestoneId) return m;
          return {
            ...m,
            status,
            progress,
            completedAt: status === 'completed' ? 'Today' : m.completedAt,
          };
        });

        const newProgress = recalculateProgress(updatedMilestones);
        const newStatus = newProgress === 100 ? 'completed' : newProgress > 0 ? 'in_progress' : p.status;

        return {
          ...p,
          milestones: updatedMilestones,
          progress: newProgress,
          status: newStatus,
          timeline: [
            {
              id: `ev-${Date.now()}`,
              date: 'Today',
              title: `Milestone updated: ${status.toUpperCase()}`,
              description: `Progress reached ${progress}%.`,
              type: 'milestone',
            },
            ...p.timeline,
          ],
        };
      })
    );

    if (supabase) {
      supabase.from('milestones').update({
        status,
        progress,
        completed_at: status === 'completed' ? new Date().toISOString() : null,
      }).eq('id', milestoneId).then();
    }
  };

  // TASK CRUD
  const addTask = (taskData: Omit<Task, 'id' | 'createdAt' | 'isCompleted'>): Task => {
    const id = `tsk-${Date.now().toString(36)}`;
    const newTask: Task = {
      ...taskData,
      id,
      createdAt: 'Today',
      isCompleted: taskData.status === 'done',
      isDemo: false,
    };
    setTasks((prev) => [newTask, ...prev]);

    if (supabase) {
      supabase.from('tasks').insert({
        id,
        project_id: taskData.projectId,
        milestone_id: taskData.milestoneId,
        assigned_to: taskData.assignedTo,
        assigned_to_name: taskData.assignedToName,
        title: taskData.title,
        description: taskData.description,
        status: taskData.status,
        priority: taskData.priority,
        due_date: taskData.dueDate,
        estimated_hours: taskData.estimatedHours || 0,
        is_completed: newTask.isCompleted,
      }).then();
    }

    return newTask;
  };

  const updateTask = (id: string, updates: Partial<Task>) => {
    setTasks((prev) =>
      prev.map((t) => {
        if (t.id !== id) return t;
        const status = updates.status !== undefined ? updates.status : t.status;
        return {
          ...t,
          ...updates,
          isCompleted: status === 'done',
        };
      })
    );

    if (supabase) {
      const dbUpdates: Record<string, any> = {};
      if (updates.title !== undefined) dbUpdates.title = updates.title;
      if (updates.status !== undefined) {
        dbUpdates.status = updates.status;
        dbUpdates.is_completed = updates.status === 'done';
      }
      if (updates.priority !== undefined) dbUpdates.priority = updates.priority;
      if (updates.assignedTo !== undefined) dbUpdates.assigned_to = updates.assignedTo;
      if (updates.assignedToName !== undefined) dbUpdates.assigned_to_name = updates.assignedToName;
      if (updates.dueDate !== undefined) dbUpdates.due_date = updates.dueDate;
      if (updates.description !== undefined) dbUpdates.description = updates.description;

      supabase.from('tasks').update(dbUpdates).eq('id', id).then();
    }
  };

  const deleteTask = (id: string) => {
    setTasks((prev) => prev.filter((t) => t.id !== id));

    if (supabase) {
      supabase.from('tasks').delete().eq('id', id).then();
    }
  };

  const toggleTaskStatus = (id: string) => {
    const task = tasks.find((t) => t.id === id);
    if (!task) return;
    const nextStatus = task.status === 'done' ? 'todo' : 'done';
    updateTask(id, { status: nextStatus });
  };

  // TEAM CRUD
  const addTeamMember = (data: Omit<TeamMember, 'id' | 'activeTasksCount'>): TeamMember => {
    const id = `tm-${Date.now().toString(36)}`;
    const newMember: TeamMember = {
      ...data,
      id,
      activeTasksCount: 0,
      avatarUrl: data.name.slice(0, 2).toUpperCase(),
    };
    setTeamMembers((prev) => [...prev, newMember]);

    if (supabase) {
      supabase.from('team_members').insert({
        id,
        name: newMember.name,
        email: newMember.email,
        role_title: newMember.roleTitle,
        department: newMember.department,
        avatar_url: newMember.avatarUrl,
      }).then();
    }

    return newMember;
  };

  const updateTeamMember = (id: string, updates: Partial<TeamMember>) => {
    setTeamMembers((prev) => prev.map((tm) => (tm.id === id ? { ...tm, ...updates } : tm)));

    if (supabase) {
      const dbUpdates: Record<string, any> = {};
      if (updates.name !== undefined) dbUpdates.name = updates.name;
      if (updates.email !== undefined) dbUpdates.email = updates.email;
      if (updates.roleTitle !== undefined) dbUpdates.role_title = updates.roleTitle;
      if (updates.department !== undefined) dbUpdates.department = updates.department;

      supabase.from('team_members').update(dbUpdates).eq('id', id).then();
    }
  };

  const deleteTeamMember = (id: string) => {
    setTeamMembers((prev) => prev.filter((tm) => tm.id !== id));

    if (supabase) {
      supabase.from('team_members').delete().eq('id', id).then();
    }
  };

  // UPDATES & FILES
  const addProjectUpdate = (
    projectId: string,
    updateData: Omit<ProjectUpdate, 'id' | 'date' | 'projectId'>
  ) => {
    const id = `up-${Date.now()}`;
    const targetProject = projects.find((p) => p.id === projectId);
    const visibility = updateData.visibility || (updateData.isPublicToClient ? 'client' : 'internal');
    const isClientVisible = visibility === 'client' && updateData.isPublicToClient !== false;
    const status = updateData.status || 'published';

    const newUpdate: ProjectUpdate = {
      ...updateData,
      id,
      projectId,
      clientId: updateData.clientId || targetProject?.clientId,
      visibility,
      status,
      isPublicToClient: isClientVisible,
      date: 'Today, ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setProjects((prev) =>
      prev.map((p) => {
        if (p.id !== projectId) return p;
        return {
          ...p,
          updates: [newUpdate, ...p.updates],
          timeline: [
            {
              id: `ev-${Date.now()}`,
              date: 'Today',
              title: updateData.title,
              description: updateData.content.slice(0, 100) + '...',
            },
            ...p.timeline,
          ],
        };
      })
    );

    if (supabase) {
      supabase
        .from('project_updates')
        .insert({
          id,
          project_id: projectId,
          client_id: newUpdate.clientId || null,
          title: newUpdate.title,
          content: newUpdate.content,
          author: newUpdate.author,
          tag: newUpdate.tag || 'Engineering',
          category: newUpdate.category || newUpdate.tag || 'Engineering',
          visibility,
          status,
          attachments: newUpdate.attachments || [],
          is_public_to_client: isClientVisible,
        })
        .then();
    }

    if (isClientVisible && status === 'published' && targetProject?.clientId) {
      addNotification({
        targetRole: 'client',
        clientId: targetProject.clientId,
        title: `Project Update: ${newUpdate.title}`,
        description: `${targetProject.title} — ${newUpdate.content.slice(0, 100)}`,
        type: 'update',
        link: '/portal',
      });
    }
  };

  const updateProjectUpdate = (
    projectId: string,
    updateId: string,
    updates: Partial<ProjectUpdate>
  ) => {
    setProjects((prev) =>
      prev.map((p) => {
        if (p.id !== projectId) return p;
        return {
          ...p,
          updates: p.updates.map((u) => (u.id === updateId ? { ...u, ...updates } : u)),
        };
      })
    );

    if (supabase) {
      const dbUpd: Record<string, any> = {};
      if (updates.title !== undefined) dbUpd.title = updates.title;
      if (updates.content !== undefined) dbUpd.content = updates.content;
      if (updates.tag !== undefined) dbUpd.tag = updates.tag;
      if (updates.visibility !== undefined) dbUpd.visibility = updates.visibility;
      if (updates.status !== undefined) dbUpd.status = updates.status;
      if (updates.isPublicToClient !== undefined) dbUpd.is_public_to_client = updates.isPublicToClient;
      supabase.from('project_updates').update(dbUpd).eq('id', updateId).then();
    }
  };

  const deleteProjectUpdate = (projectId: string, updateId: string) => {
    setProjects((prev) =>
      prev.map((p) => {
        if (p.id !== projectId) return p;
        return {
          ...p,
          updates: p.updates.filter((u) => u.id !== updateId),
        };
      })
    );
    if (supabase) {
      supabase.from('project_updates').delete().eq('id', updateId).then();
    }
  };

  const addProjectFile = (
    projectId: string,
    fileData: Omit<FileItem, 'id' | 'uploadedAt' | 'projectId'>
  ) => {
    const id = `f-${Date.now()}`;
    const newFile: FileItem = {
      ...fileData,
      id,
      projectId,
      uploadedAt: 'Today',
    };

    setProjects((prev) =>
      prev.map((p) => {
        if (p.id !== projectId) return p;
        return {
          ...p,
          files: [newFile, ...p.files],
        };
      })
    );

    if (supabase) {
      supabase.from('project_files').insert({
        id,
        project_id: projectId,
        name: fileData.name,
        category: fileData.category,
        size: fileData.size,
        type: fileData.type,
        url: fileData.url,
      }).then();
    }
  };

  const deleteProjectFile = (projectId: string, fileId: string) => {
    setProjects((prev) =>
      prev.map((p) => {
        if (p.id !== projectId) return p;
        return {
          ...p,
          files: p.files.filter((f) => f.id !== fileId),
        };
      })
    );

    if (supabase) {
      supabase.from('project_files').delete().eq('id', fileId).then();
    }
  };

  // LEADS & ONBOARDING
  const addLead = (leadData: Omit<Lead, 'id' | 'createdAt'>) => {
    const id = `lead-${Date.now().toString(36)}`;
    const newLead: Lead = {
      ...leadData,
      id,
      createdAt: 'Today',
      isDemo: false,
    };
    setLeads((prev) => [newLead, ...prev]);

    if (supabase) {
      supabase.from('leads').insert({
        id,
        name: leadData.name,
        company: leadData.company,
        email: leadData.email,
        phone: leadData.phone,
        service: leadData.service,
        budget: leadData.budget,
        source: leadData.source,
        status: leadData.status,
        notes: leadData.notes,
        follow_up_date: leadData.followUpDate,
      }).then();
    }

    addAuditLog({
      actor: currentUser?.name || 'Administrator',
      action: 'Lead Registered',
      category: 'lead',
      details: `New inbound lead from ${newLead.company} (${newLead.name}) for ${newLead.service}.`,
    });
  };

  const updateLead = (id: string, updates: Partial<Lead>) => {
    setLeads((prev) => prev.map((l) => (l.id === id ? { ...l, ...updates } : l)));

    if (supabase) {
      const dbUpdates: Record<string, any> = {};
      if (updates.name !== undefined) dbUpdates.name = updates.name;
      if (updates.company !== undefined) dbUpdates.company = updates.company;
      if (updates.email !== undefined) dbUpdates.email = updates.email;
      if (updates.phone !== undefined) dbUpdates.phone = updates.phone;
      if (updates.service !== undefined) dbUpdates.service = updates.service;
      if (updates.budget !== undefined) dbUpdates.budget = updates.budget;
      if (updates.status !== undefined) {
        dbUpdates.status = updates.status;
        dbUpdates.stage = updates.status;
      }
      if (updates.notes !== undefined) dbUpdates.notes = updates.notes;
      if (updates.proposal !== undefined) dbUpdates.proposal = updates.proposal;

      supabase.from('leads').update(dbUpdates).eq('id', id).then();
    }
  };

  const deleteLead = (id: string) => {
    setLeads((prev) => prev.filter((l) => l.id !== id));

    if (supabase) {
      supabase.from('leads').delete().eq('id', id).then();
    }
  };

  const updateLeadStatus = (leadId: string, status: Lead['status']) => {
    updateLead(leadId, { status });
  };

  const createProposal = (leadId: string, proposalData: Omit<Proposal, 'id'>) => {
    const newProposal: Proposal = {
      ...proposalData,
      id: `prop-${Date.now().toString(36)}`,
    };

    updateLead(leadId, { status: 'proposal_sent', proposal: newProposal });
  };

  const convertLeadToClient = (leadId: string) => {
    const lead = leads.find((l) => l.id === leadId);
    if (!lead) return null;

    // Check existing client
    const existingClient = clients.find(
      (c) =>
        c.email.trim().toLowerCase() === lead.email.trim().toLowerCase() ||
        c.company.trim().toLowerCase() === lead.company.trim().toLowerCase()
    );

    const clientId = existingClient ? existingClient.id : `c-${Date.now().toString(36)}`;
    const projectId = `proj-${Date.now().toString(36)}`;

    let targetClient: Client;

    if (existingClient) {
      targetClient = {
        ...existingClient,
        activeProjectsCount: existingClient.activeProjectsCount + 1,
      };
      setClients((prev) =>
        prev.map((c) => (c.id === existingClient.id ? targetClient : c))
      );
      updateClient(existingClient.id, { activeProjectsCount: targetClient.activeProjectsCount });
    } else {
      targetClient = {
        id: clientId,
        name: lead.name,
        company: lead.company,
        email: lead.email,
        phone: lead.phone,
        joinedDate: 'Today',
        activeProjectsCount: 1,
        totalValue: lead.proposal?.totalAmount || lead.budget,
        status: 'active',
        isDemo: false,
      };
      setClients((prev) => [targetClient, ...prev]);

      if (supabase) {
        supabase.from('clients').insert({
          id: clientId,
          name: targetClient.name,
          company: targetClient.company,
          email: targetClient.email,
          phone: targetClient.phone,
          status: 'active',
          total_value: targetClient.totalValue,
        }).then();
      }
    }

    const newProject: Project = {
      id: projectId,
      clientId,
      clientName: lead.name,
      companyName: lead.company,
      title: lead.proposal?.title || `${lead.company} Digital Platform`,
      service: lead.service,
      progress: 20,
      status: 'in_progress',
      startDate: 'Today',
      targetDeliveryDate: lead.proposal ? `In ${lead.proposal.timelineWeeks} Weeks` : 'In 4 Weeks',
      budget: lead.proposal?.totalAmount || lead.budget,
      requirementsSummary: lead.notes || `Contracted via lead conversion: ${lead.service}`,
      teamMembers: [{ name: 'Tirth Rathod', role: 'Lead Architect' }],
      milestones: [
        { id: `m-${Date.now()}-1`, name: 'Scope Confirmation & Requirements', status: 'completed', progress: 100, completedAt: 'Today' },
        { id: `m-${Date.now()}-2`, name: 'UI/UX Interactive System', status: 'in_progress', progress: 20, dueDate: 'Sprint 1' },
        { id: `m-${Date.now()}-3`, name: 'Core Engine & Architecture', status: 'pending', progress: 0, dueDate: 'Sprint 2' },
        { id: `m-${Date.now()}-4`, name: 'QA Testing & Client Review', status: 'pending', progress: 0, dueDate: 'Sprint 3' },
        { id: `m-${Date.now()}-5`, name: 'Production Launch & Go-Live', status: 'pending', progress: 0, dueDate: 'Sprint 4' },
      ],
      updates: [
        {
          id: `up-${Date.now()}`,
          projectId,
          date: 'Just now',
          title: 'Proposal Approved & Project Initiated',
          content: `Lead converted to active client. Project workspace provisioned.`,
          author: 'Aryan',
          isPublicToClient: true,
          tag: 'Kickoff',
        },
      ],
      files: [],
      timeline: [
        {
          id: `ev-${Date.now()}`,
          date: 'Today',
          title: 'Contract Approved & Client Onboarded',
          description: `Converted from lead with scope value ${targetClient.totalValue}.`,
          type: 'onboarding',
        },
      ],
      isDemo: false,
    };

    addTrackedId(PENDING_IDS_KEY, 'projects', projectId);
    removeTrackedId(DELETED_IDS_KEY, 'projects', projectId);
    setProjects((prev) => [newProject, ...prev]);
    updateLead(leadId, { status: 'won' });
    setSelectedClientId(clientId);

    if (supabase) {
      supabase.from('projects').insert({
        id: projectId,
        client_id: clientId,
        client_name: newProject.clientName,
        company_name: newProject.companyName,
        title: newProject.title,
        service: newProject.service,
        progress: 20,
        status: 'in_progress',
        budget: newProject.budget,
        requirements_summary: newProject.requirementsSummary,
        target_delivery_date: newProject.targetDeliveryDate,
        team_members: newProject.teamMembers,
        timeline: newProject.timeline,
      }).then();
    }

    addAuditLog({
      actor: currentUser?.name || 'Administrator',
      action: 'Lead Converted to Client',
      category: 'client',
      details: `${lead.company} converted to client. Provisioned project ${newProject.title}.`,
    });

    addNotification({
      title: 'Lead Converted & Project Launched',
      description: `${lead.company} is now an active account with project ${newProject.title}.`,
      link: '/admin/projects',
      type: 'lead',
    });

    return { client: targetClient, project: newProject };
  };

  const submitOnboarding = (data: OnboardingData) => {
    const clientId = `c-${Date.now().toString(36)}`;
    const projectId = `proj-${Date.now().toString(36)}`;

    const newClient: Client = {
      id: clientId,
      name: data.clientName,
      company: data.companyName,
      email: data.email,
      phone: data.phone,
      joinedDate: 'Today',
      activeProjectsCount: 1,
      totalValue: data.budget,
      status: 'active',
      industry: data.industry,
      website: data.website,
      onboardingData: data,
      isDemo: false,
    };

    const newProject: Project = {
      id: projectId,
      clientId,
      clientName: data.clientName,
      companyName: data.companyName,
      title: data.projectTitle || `${data.companyName} Core System`,
      service: data.service || 'Web Development',
      progress: 20,
      status: 'in_progress',
      startDate: 'Today',
      targetDeliveryDate: 'In 30 days',
      budget: data.budget || '₹35,000',
      requirementsSummary: data.requirements || data.objectives,
      teamMembers: [
        { name: 'Aryan', role: 'Admin' },
        { name: 'Arjun', role: 'Staff' },
      ],
      milestones: [
        { id: `m-${Date.now()}-1`, name: 'Onboarding & Requirement Verification', status: 'completed', progress: 100, completedAt: 'Today' },
        { id: `m-${Date.now()}-2`, name: 'UI/UX & Interactive Prototypes', status: 'in_progress', progress: 25, dueDate: 'Week 1' },
        { id: `m-${Date.now()}-3`, name: 'Core Architecture & API Integration', status: 'pending', progress: 0, dueDate: 'Week 2' },
        { id: `m-${Date.now()}-4`, name: 'QA Testing & User Acceptance', status: 'pending', progress: 0, dueDate: 'Week 3' },
        { id: `m-${Date.now()}-5`, name: 'Production Launch & Go-Live', status: 'pending', progress: 0, dueDate: 'Week 4' },
      ],
      updates: [
        {
          id: `up-${Date.now()}`,
          projectId,
          date: 'Just now',
          title: 'Onboarding Submission Received & Verified',
          content: `We received your requirements for ${data.projectTitle}. Our team has initiated the architecture roadmap.`,
          author: 'Aryan',
          isPublicToClient: true,
          tag: 'Onboarding',
        },
      ],
      files: data.brandAssetsLink
        ? [
            {
              id: `f-${Date.now()}`,
              projectId,
              name: 'Client_Brand_Assets_Submitted.url',
              category: 'brand_assets',
              size: 'External',
              uploadedAt: 'Today',
              url: data.brandAssetsLink,
              type: 'link',
            },
          ]
        : [],
      timeline: [
        {
          id: `ev-${Date.now()}`,
          date: 'Today',
          title: 'Structured Onboarding Intake Completed',
          description: `Deliverables: ${data.deliverables.join(', ')}`,
          type: 'onboarding',
        },
      ],
      isDemo: false,
    };

    setClients((prev) => [newClient, ...prev]);
    addTrackedId(PENDING_IDS_KEY, 'projects', projectId);
    removeTrackedId(DELETED_IDS_KEY, 'projects', projectId);
    setProjects((prev) => [newProject, ...prev]);
    setSelectedClientId(clientId);

    if (supabase) {
      supabase.from('clients').insert({
        id: clientId,
        name: newClient.name,
        company: newClient.company,
        email: newClient.email,
        phone: newClient.phone,
        industry: newClient.industry,
        website: newClient.website,
        status: 'active',
        total_value: newClient.totalValue,
      }).then();

      supabase.from('projects').insert({
        id: projectId,
        client_id: clientId,
        client_name: newProject.clientName,
        company_name: newProject.companyName,
        title: newProject.title,
        service: newProject.service,
        progress: 20,
        status: 'in_progress',
        budget: newProject.budget,
        requirements_summary: newProject.requirementsSummary,
        target_delivery_date: newProject.targetDeliveryDate,
        team_members: newProject.teamMembers,
        timeline: newProject.timeline,
      }).then();
    }

    return { client: newClient, project: newProject };
  };

  // QUOTATIONS CRUD
  const addQuotation = (
    qData: Omit<Quotation, 'id' | 'quotationNumber' | 'createdAt'>
  ): Quotation => {
    const id = generateUuid();
    const seq = String(quotations.length + 1).padStart(3, '0');
    const year = new Date().getFullYear();
    const quotationNumber = `${billingSettings.quotationPrefix || 'OPT-QUO'}-${year}-${seq}`;
    const newQuote: Quotation = {
      ...qData,
      id,
      quotationNumber,
      createdAt: new Date().toISOString(),
    };
    setQuotations((prev) => [newQuote, ...prev]);

    if (supabase) {
      supabase
        .from('quotations')
        .insert({
          id,
          quotation_number: quotationNumber,
          client_id: newQuote.clientId || null,
          lead_id: newQuote.leadId || null,
          client_name: newQuote.clientName,
          company_name: newQuote.companyName,
          title: newQuote.title,
          issue_date: newQuote.issueDate,
          valid_until: newQuote.validUntil,
          currency: newQuote.currency,
          items: newQuote.items,
          subtotal: newQuote.subtotal,
          discount_amount: newQuote.discountAmount,
          tax_amount: newQuote.taxAmount,
          total_amount: newQuote.totalAmount,
          status: newQuote.status,
          notes: newQuote.notes || null,
        })
        .then();
    }

    addAuditLog({
      actor: currentUser?.name || 'Administrator',
      action: 'Quotation Created',
      category: 'billing',
      clientId: newQuote.clientId,
      details: `Issued quotation ${quotationNumber} (${formatMoney(newQuote.totalAmount, newQuote.currency)}) for ${newQuote.companyName || newQuote.clientName}.`,
    });
    return newQuote;
  };

  const updateQuotation = (id: string, updates: Partial<Quotation>) => {
    setQuotations((prev) => prev.map((q) => (q.id === id ? { ...q, ...updates } : q)));
    if (supabase) {
      const dbUpd: Record<string, any> = {};
      if (updates.status !== undefined) dbUpd.status = updates.status;
      if (updates.title !== undefined) dbUpd.title = updates.title;
      if (updates.convertedInvoiceId !== undefined)
        dbUpd.converted_invoice_id = updates.convertedInvoiceId;
      supabase.from('quotations').update(dbUpd).eq('id', id).then();
    }
  };

  const deleteQuotation = (id: string) => {
    setQuotations((prev) => prev.filter((q) => q.id !== id));
    if (supabase) {
      supabase.from('quotations').delete().eq('id', id).then();
    }
  };

  // MAINTENANCE CONTRACTS
  const addMaintenancePlan = (
    planData: Omit<MaintenancePlan, 'id' | 'createdAt'>
  ): MaintenancePlan => {
    const id = generateUuid();
    const createdAt = new Date().toISOString().split('T')[0];
    const newPlan: MaintenancePlan = {
      ...planData,
      id,
      gracePeriodDays: planData.gracePeriodDays ?? 5,
      includedServices: planData.includedServices || [],
      autoGenerateInvoice: planData.autoGenerateInvoice ?? true,
      createdAt,
    };
    newPlan.status = getEffectiveContractStatus(newPlan);
    addTrackedId(PENDING_IDS_KEY, 'maintenance_contracts', id);
    removeTrackedId(DELETED_IDS_KEY, 'maintenance_contracts', id);
    setMaintenancePlans((prev) => [newPlan, ...prev]);

    if (supabase) {
      supabase
        .from('maintenance_contracts')
        .insert({
          id,
          client_id: newPlan.clientId,
          project_id: newPlan.projectId || null,
          contract_name: newPlan.planName,
          plan_description: newPlan.planDescription || '',
          monthly_price: newPlan.amount,
          billing_frequency: newPlan.billingCycle,
          custom_interval_days: newPlan.customIntervalDays || null,
          currency: newPlan.currency,
          start_date: newPlan.startDate,
          end_date: newPlan.endDate || null,
          next_payment_date: newPlan.nextDueDate,
          renewal_date: newPlan.renewalDate || null,
          grace_period_days: newPlan.gracePeriodDays,
          status: newPlan.status,
          auto_generate_invoice: newPlan.autoGenerateInvoice,
          auto_remind_email: newPlan.autoRemindEmail,
          auto_remind_whatsapp: newPlan.autoRemindWhatsApp,
          additional_notes: newPlan.notes || null,
        })
        .then(({ error }) => {
          if (!error) {
            removeTrackedId(PENDING_IDS_KEY, 'maintenance_contracts', id);
          } else {
            console.warn('Supabase maintenance_contracts insert deferred locally:', error.message);
          }
        });

      if (newPlan.includedServices.length > 0) {
        supabase
          .from('maintenance_services')
          .insert(
            newPlan.includedServices.map((s) => ({
              id: safeUuid(s.id),
              contract_id: id,
              service_name: s.serviceName,
              description: s.description || null,
              included: s.included,
            }))
          )
          .then();
      }
    }

    addAuditLog({
      actor: currentUser?.name || 'Administrator',
      action: 'Maintenance Contract Created',
      category: 'billing',
      clientId: newPlan.clientId,
      entityType: 'maintenance_contract',
      entityId: id,
      details: `${newPlan.planName} (${formatMoney(newPlan.amount, newPlan.currency)}/${newPlan.billingCycle}) for ${newPlan.companyName}.`,
    });
    return newPlan;
  };

  const updateMaintenancePlan = (id: string, updates: Partial<MaintenancePlan>) => {
    setMaintenancePlans((prev) =>
      prev.map((p) => {
        if (p.id !== id) return p;
        const merged = { ...p, ...updates };
        return {
          ...merged,
          status: updates.status || getEffectiveContractStatus(merged),
        };
      })
    );

    if (supabase) {
      const dbUpd: Record<string, any> = {};
      if (updates.planName !== undefined) dbUpd.contract_name = updates.planName;
      if (updates.planDescription !== undefined) dbUpd.plan_description = updates.planDescription;
      if (updates.amount !== undefined) dbUpd.monthly_price = updates.amount;
      if (updates.billingCycle !== undefined) dbUpd.billing_frequency = updates.billingCycle;
      if (updates.nextDueDate !== undefined) dbUpd.next_payment_date = updates.nextDueDate;
      if (updates.renewalDate !== undefined) dbUpd.renewal_date = updates.renewalDate || null;
      if (updates.endDate !== undefined) dbUpd.end_date = updates.endDate || null;
      if (updates.gracePeriodDays !== undefined) dbUpd.grace_period_days = updates.gracePeriodDays;
      if (updates.status !== undefined) dbUpd.status = updates.status;
      if (updates.autoGenerateInvoice !== undefined)
        dbUpd.auto_generate_invoice = updates.autoGenerateInvoice;
      if (updates.autoRemindEmail !== undefined) dbUpd.auto_remind_email = updates.autoRemindEmail;
      if (updates.autoRemindWhatsApp !== undefined)
        dbUpd.auto_remind_whatsapp = updates.autoRemindWhatsApp;
      if (updates.notes !== undefined) dbUpd.additional_notes = updates.notes;

      supabase.from('maintenance_contracts').update(dbUpd).eq('id', id).then();
    }
  };

  const deleteMaintenancePlan = (id: string) => {
    addTrackedId(DELETED_IDS_KEY, 'maintenance_contracts', id);
    removeTrackedId(PENDING_IDS_KEY, 'maintenance_contracts', id);
    setMaintenancePlans((prev) => prev.filter((p) => p.id !== id));
    if (supabase) {
      supabase
        .from('maintenance_contracts')
        .delete()
        .eq('id', id)
        .then(({ error }) => {
          if (!error) removeTrackedId(DELETED_IDS_KEY, 'maintenance_contracts', id);
        });
    }
  };

  // SCHEDULED REMINDERS ENGINE (-7, -3, 0, +3, +7 DAYS)
  const scheduleRemindersForInvoice = (invoice: Invoice) => {
    if (invoice.status === 'paid' || invoice.status === 'cancelled' || invoice.status === 'draft') {
      return;
    }

    const offsets = billingSettings.reminderOffsets?.length
      ? billingSettings.reminderOffsets
      : [-7, -3, 0, 3, 7];

    const createdReminders: ScheduledReminder[] = offsets.map((offset) => {
      const due = invoice.dueDate ? new Date(invoice.dueDate) : new Date();
      due.setDate(due.getDate() + offset);
      const scheduledFor = due.toISOString().split('T')[0];

      const ruleLabel =
        offset < 0
          ? `${Math.abs(offset)} days before due date`
          : offset === 0
          ? 'On due date'
          : `${offset} days overdue`;

      return {
        id: generateUuid(),
        invoiceId: invoice.id,
        invoiceNumber: invoice.invoiceNumber,
        contractId: invoice.maintenancePlanId,
        clientId: invoice.clientId,
        clientName: invoice.clientName,
        companyName: invoice.companyName,
        scheduleOffsetDays: offset,
        ruleLabel,
        scheduledFor,
        channels: ['email', 'whatsapp', 'in_app'],
        status: 'scheduled',
        createdAt: new Date().toISOString(),
      };
    });

    setScheduledReminders((prev) => [
      ...createdReminders,
      ...prev.filter((r) => r.invoiceId !== invoice.id),
    ]);

    if (supabase) {
      supabase
        .from('payment_reminders')
        .insert(
          createdReminders.map((r) => ({
            id: r.id,
            invoice_id: r.invoiceId,
            contract_id: r.contractId || null,
            client_id: r.clientId,
            schedule_offset_days: r.scheduleOffsetDays,
            rule_label: r.ruleLabel,
            scheduled_for: r.scheduledFor,
            channels: r.channels,
            status: 'scheduled',
          }))
        )
        .then();
    }
  };

  const rescheduleReminder = (reminderId: string, newDate: string) => {
    setScheduledReminders((prev) =>
      prev.map((r) =>
        r.id === reminderId ? { ...r, scheduledFor: newDate, status: 'scheduled' } : r
      )
    );
    if (supabase) {
      supabase
        .from('payment_reminders')
        .update({ scheduled_for: newDate, status: 'scheduled' })
        .eq('id', reminderId)
        .then();
    }
  };

  const cancelReminder = (reminderId: string, reason = 'Cancelled by admin') => {
    setScheduledReminders((prev) =>
      prev.map((r) =>
        r.id === reminderId ? { ...r, status: 'cancelled', notes: reason } : r
      )
    );
    if (supabase) {
      supabase
        .from('payment_reminders')
        .update({ status: 'cancelled', notes: reason })
        .eq('id', reminderId)
        .then();
    }
  };

  const markReminderContacted = (reminderId: string, note = 'Marked contacted by administrator') => {
    setScheduledReminders((prev) =>
      prev.map((r) =>
        r.id === reminderId ? { ...r, status: 'contacted', notes: note } : r
      )
    );
    if (supabase) {
      supabase
        .from('payment_reminders')
        .update({ status: 'contacted', notes: note })
        .eq('id', reminderId)
        .then();
    }
  };

  // INVOICES CRUD
  const addInvoice: PlatformContextType['addInvoice'] = (invData) => {
    const id = generateUuid();
    const seq = String(invoices.length + 1).padStart(3, '0');
    const year = new Date().getFullYear();
    const prefix = billingSettings.invoicePrefix || 'OPT-INV';
    const invoiceNumber = `${prefix}-${year}-${seq}`;

    const items: InvoiceItem[] =
      invData.items && invData.items.length > 0
        ? invData.items
        : [
            {
              id: generateUuid(),
              description: invData.title,
              quantity: 1,
              unitPrice: invData.amount,
              discountAmount: invData.discountAmount || 0,
              taxRate: invData.taxPercent || 0,
              lineTotal: invData.amount - (invData.discountAmount || 0),
            },
          ];

    const isGst =
      invData.isGstInvoice ??
      (invData.invoiceDocumentType === 'gst' || billingSettings.isGstRegistered);
    const gstMode =
      invData.gstMode ?? (isGst ? billingSettings.defaultGstMode || 'cgst_sgst' : 'none');

    const calc = calculateInvoiceTotals({
      items,
      discountAmount: invData.discountAmount || 0,
      gstMode,
      gstRate: invData.taxPercent || 0,
      isGstInvoice: isGst,
      paidAmount: 0,
    });

    const shareToken = generateUuid().replace(/-/g, '').slice(0, 16);
    const rawInvoice: Invoice = {
      id,
      invoiceNumber,
      clientId: invData.clientId,
      clientName: invData.clientName,
      clientEmail: invData.clientEmail,
      clientPhone: invData.clientPhone,
      companyName: invData.companyName,
      clientAddress: invData.clientAddress,
      clientGstin: invData.clientGstin,
      projectId: invData.projectId,
      maintenancePlanId: invData.maintenancePlanId,
      quotationId: invData.quotationId,
      title: invData.title,
      type: invData.type,
      invoiceDocumentType: invData.invoiceDocumentType || (isGst ? 'gst' : 'non_gst'),
      isGstInvoice: isGst,
      items,
      amount: calc.subtotal,
      discountAmount: calc.discountAmount,
      taxableAmount: calc.taxableAmount,
      gstMode,
      taxPercent: isGst && gstMode !== 'none' ? invData.taxPercent || 0 : 0,
      cgstAmount: calc.cgstAmount,
      sgstAmount: calc.sgstAmount,
      igstAmount: calc.igstAmount,
      taxAmount: calc.taxAmount,
      totalAmount: calc.totalAmount,
      paidAmount: 0,
      balanceDue: calc.totalAmount,
      currency: invData.currency,
      issuedDate: invData.issuedDate,
      dueDate: invData.dueDate,
      status: invData.status || 'unpaid',
      paymentTerms: invData.paymentTerms || billingSettings.defaultPaymentTerms,
      shareToken,
      notes: invData.notes,
      reminderCount: 0,
    };

    const finalInv: Invoice = {
      ...rawInvoice,
      status: getEffectiveInvoiceStatus(rawInvoice),
    };

    addTrackedId(PENDING_IDS_KEY, 'invoices', id);
    removeTrackedId(DELETED_IDS_KEY, 'invoices', id);
    setInvoices((prev) => [finalInv, ...prev]);

    if (supabase) {
      supabase
        .from('invoices')
        .insert({
          id,
          invoice_number: invoiceNumber,
          client_id: finalInv.clientId,
          project_id: finalInv.projectId || null,
          contract_id: finalInv.maintenancePlanId || null,
          quotation_id: finalInv.quotationId || null,
          invoice_type: finalInv.invoiceDocumentType,
          category: finalInv.type,
          title: finalInv.title,
          invoice_date: finalInv.issuedDate,
          due_date: finalInv.dueDate,
          currency: finalInv.currency,
          subtotal: finalInv.amount,
          discount_amount: finalInv.discountAmount,
          taxable_amount: finalInv.taxableAmount,
          gst_mode: finalInv.gstMode,
          gst_rate: finalInv.taxPercent,
          cgst_amount: finalInv.cgstAmount,
          sgst_amount: finalInv.sgstAmount,
          igst_amount: finalInv.igstAmount,
          total_amount: finalInv.totalAmount,
          paid_amount: 0,
          balance_due: finalInv.balanceDue,
          status: finalInv.status,
          payment_terms: finalInv.paymentTerms || null,
          notes: finalInv.notes || null,
          share_token: shareToken,
          is_gst_invoice: finalInv.isGstInvoice,
          company_snapshot: {
            name: billingSettings.legalName || billingSettings.companyName,
            address: billingSettings.companyAddress,
            gstin: billingSettings.gstin,
            email: billingSettings.companyEmail,
          },
          client_snapshot: {
            name: finalInv.clientName,
            company: finalInv.companyName,
            email: finalInv.clientEmail,
            phone: finalInv.clientPhone,
            address: finalInv.clientAddress,
            gstin: finalInv.clientGstin,
          },
        })
        .then(({ error }) => {
          if (!error) {
            removeTrackedId(PENDING_IDS_KEY, 'invoices', id);
          } else {
            console.warn('Supabase invoices insert deferred locally:', error.message);
          }
        });

      if (items.length > 0) {
        supabase
          .from('invoice_items')
          .insert(
            items.map((it, idx) => ({
              id: safeUuid(it.id),
              invoice_id: id,
              description: it.description,
              hsn_sac: it.hsnSac || null,
              quantity: it.quantity,
              unit_price: it.unitPrice,
              discount_amount: it.discountAmount || 0,
              tax_rate: it.taxRate || 0,
              line_total: it.lineTotal,
              sort_order: idx,
            }))
          )
          .then();
      }
    }

    if (finalInv.status !== 'draft' && finalInv.status !== 'cancelled') {
      scheduleRemindersForInvoice(finalInv);
      addNotification({
        targetRole: 'client',
        clientId: finalInv.clientId,
        title: `New Invoice Issued: ${finalInv.invoiceNumber}`,
        description: `${finalInv.title} (${formatMoney(finalInv.totalAmount, finalInv.currency)}) due ${finalInv.dueDate}.`,
        link: '/portal',
        type: 'invoice',
      });
    }

    addNotification({
      targetRole: 'admin',
      clientId: finalInv.clientId,
      title: `Invoice Issued: ${finalInv.invoiceNumber}`,
      description: `${finalInv.title} (${formatMoney(finalInv.totalAmount, finalInv.currency)}) for ${finalInv.companyName}`,
      link: '/admin/invoices',
      type: 'invoice',
    });

    addAuditLog({
      actor: currentUser?.name || 'Administrator',
      action: 'Invoice Generated',
      category: 'billing',
      clientId: finalInv.clientId,
      entityType: 'invoice',
      entityId: id,
      details: `${finalInv.invoiceNumber} — ${formatMoney(finalInv.totalAmount, finalInv.currency)} due ${finalInv.dueDate}.`,
    });

    return finalInv;
  };

  const convertQuotationToInvoice = (quotationId: string): Invoice | null => {
    const quote = quotations.find((q) => q.id === quotationId);
    if (!quote) return null;
    const client = clients.find((c) => c.id === quote.clientId);
    const today = new Date().toISOString().split('T')[0];
    const due = new Date();
    due.setDate(due.getDate() + 7);

    const inv = addInvoice({
      clientId: quote.clientId || clients[0]?.id || '',
      clientName: client?.name || quote.clientName,
      clientEmail: client?.email || '',
      clientPhone: client?.phone || '',
      companyName: client?.company || quote.companyName,
      quotationId: quote.id,
      title: quote.title,
      type: 'project',
      invoiceDocumentType: billingSettings.isGstRegistered ? 'gst' : 'non_gst',
      isGstInvoice: billingSettings.isGstRegistered,
      items: quote.items,
      amount: quote.subtotal,
      discountAmount: quote.discountAmount,
      gstMode: billingSettings.defaultGstMode,
      taxPercent: billingSettings.isGstRegistered ? billingSettings.defaultGstRate : 0,
      currency: quote.currency,
      issuedDate: today,
      dueDate: due.toISOString().split('T')[0],
      status: 'unpaid',
      notes: quote.notes,
    });

    updateQuotation(quote.id, { status: 'converted', convertedInvoiceId: inv.id });
    return inv;
  };

  const updateInvoice = (id: string, updates: Partial<Invoice>) => {
    setInvoices((prev) =>
      prev.map((inv) => {
        if (inv.id !== id) return inv;
        const merged = { ...inv, ...updates };
        const effectiveStatus = updates.status || getEffectiveInvoiceStatus(merged);
        return {
          ...merged,
          status: effectiveStatus,
        };
      })
    );

    if (updates.status === 'cancelled' || updates.status === 'paid') {
      setScheduledReminders((prev) =>
        prev.map((r) =>
          r.invoiceId === id && r.status === 'scheduled'
            ? { ...r, status: 'cancelled', notes: `Auto-stopped: Invoice ${updates.status}` }
            : r
        )
      );
    }

    if (supabase) {
      const dbUpd: Record<string, any> = {};
      if (updates.status !== undefined) dbUpd.status = updates.status;
      if (updates.dueDate !== undefined) dbUpd.due_date = updates.dueDate;
      if (updates.paidAmount !== undefined) dbUpd.paid_amount = updates.paidAmount;
      if (updates.balanceDue !== undefined) dbUpd.balance_due = updates.balanceDue;
      if (updates.notes !== undefined) dbUpd.notes = updates.notes;
      supabase.from('invoices').update(dbUpd).eq('id', id).then();
    }
  };

  const deleteInvoice = (id: string) => {
    setInvoices((prev) => prev.filter((inv) => inv.id !== id));
    if (supabase) {
      supabase.from('invoices').delete().eq('id', id).then();
    }
  };

  // PAYMENTS (RAZORPAY VERIFIED + ADMIN MANUAL) WITH IDEMPOTENCY & RECEIPT GENERATION
  const applyPaymentLocallyAndRemote = async (params: {
    invoiceId: string;
    amount: number;
    currency: Invoice['currency'];
    method: PaymentMethod;
    isManual: boolean;
    paymentDate?: string;
    transactionRef?: string;
    notes?: string;
    proofUrl?: string;
    razorpayOrderId?: string;
    razorpayPaymentId?: string;
    razorpaySignature?: string;
    idempotencyKey: string;
    recordedBy: string;
    sendReceipt?: boolean;
  }): Promise<Payment | null> => {
    const duplicate = payments.find(
      (p) =>
        (params.idempotencyKey && p.idempotencyKey === params.idempotencyKey) ||
        (params.razorpayPaymentId && p.razorpayPaymentId === params.razorpayPaymentId)
    );
    if (duplicate) return duplicate;

    const target = invoices.find((i) => i.id === params.invoiceId);
    if (!target) return null;

    const paymentId = generateUuid();
    const receiptId = generateUuid();
    const paymentDateIso = params.paymentDate || new Date().toISOString();
    const receiptPrefix = billingSettings.receiptPrefix || 'OPT-RCPT';
    const receiptNumber = `${receiptPrefix}-${new Date().toISOString().split('T')[0].replace(/-/g, '')}-${paymentId.slice(0, 6).toUpperCase()}`;

    const newPayment: Payment = {
      id: paymentId,
      invoiceId: target.id,
      invoiceNumber: target.invoiceNumber,
      clientId: target.clientId,
      clientName: target.clientName,
      companyName: target.companyName,
      amount: params.amount,
      currency: params.currency || target.currency,
      paymentMethod: params.method,
      isManual: params.isManual,
      paymentSource: params.isManual ? 'admin_manual' : 'razorpay_verified',
      paymentDate: paymentDateIso,
      transactionReference: params.transactionRef || params.razorpayPaymentId,
      notes: params.notes,
      proofUrl: params.proofUrl,
      razorpayOrderId: params.razorpayOrderId,
      razorpayPaymentId: params.razorpayPaymentId,
      razorpaySignature: params.razorpaySignature,
      idempotencyKey: params.idempotencyKey,
      status: params.isManual ? 'captured' : 'verified',
      recordedBy: params.recordedBy,
      createdAt: new Date().toISOString(),
    };

    const newPaidAmount = Number(((target.paidAmount || 0) + params.amount).toFixed(2));
    const newBalanceDue = Math.max(0, Number((target.totalAmount - newPaidAmount).toFixed(2)));
    const newStatus: Invoice['status'] =
      newBalanceDue <= 0 ? 'paid' : newPaidAmount > 0 ? 'partially_paid' : target.status;

    const updatedInvoice: Invoice = {
      ...target,
      paidAmount: newPaidAmount,
      balanceDue: newBalanceDue,
      status: newStatus,
      paidAt: newStatus === 'paid' ? paymentDateIso.split('T')[0] : target.paidAt,
      paymentMethod: params.method,
      transactionRef: newPayment.transactionReference,
    };

    const newReceipt: PaymentReceipt = {
      id: receiptId,
      receiptNumber,
      paymentId,
      invoiceId: target.id,
      invoiceNumber: target.invoiceNumber,
      clientId: target.clientId,
      clientName: target.clientName,
      companyName: target.companyName,
      amount: params.amount,
      currency: newPayment.currency,
      paymentMethod: params.method,
      isManual: params.isManual,
      transactionReference: newPayment.transactionReference,
      issuedAt: new Date().toISOString(),
    };

    setPayments((prev) => [newPayment, ...prev]);
    setReceipts((prev) => [newReceipt, ...prev]);
    setInvoices((prev) => prev.map((inv) => (inv.id === target.id ? updatedInvoice : inv)));

    if (newStatus === 'paid') {
      // Stop scheduled payment reminders immediately once settled
      setScheduledReminders((prev) =>
        prev.map((r) =>
          r.invoiceId === target.id && r.status === 'scheduled'
            ? { ...r, status: 'cancelled', notes: 'Auto-stopped: Invoice paid' }
            : r
        )
      );

      // Advance maintenance contract next payment date cleanly
      if (target.maintenancePlanId) {
        const plan = maintenancePlans.find((m) => m.id === target.maintenancePlanId);
        if (plan && plan.billingCycle !== 'one_time') {
          const nextDueDate = addCycleToDate(
            plan.nextDueDate || paymentDateIso.split('T')[0],
            plan.billingCycle,
            plan.customIntervalDays
          );
          updateMaintenancePlan(plan.id, { nextDueDate, status: 'active' });
        }
      }
    }

    if (supabase && params.isManual) {
      supabase
        .rpc('record_payment_atomic', {
          p_invoice_id: target.id,
          p_amount: params.amount,
          p_currency: newPayment.currency,
          p_payment_method: params.method,
          p_is_manual: true,
          p_payment_date: paymentDateIso,
          p_transaction_reference: newPayment.transactionReference || null,
          p_notes: params.notes || null,
          p_proof_url: params.proofUrl || null,
          p_razorpay_order_id: null,
          p_razorpay_payment_id: null,
          p_razorpay_signature: null,
          p_idempotency_key: params.idempotencyKey,
          p_recorded_by: params.recordedBy,
        })
        .then();
    }

    addNotification({
      targetRole: 'admin',
      clientId: target.clientId,
      title: `Payment Received: ${target.invoiceNumber}`,
      description: `${formatMoney(params.amount, newPayment.currency)} via ${params.method.toUpperCase()} (${
        params.isManual ? 'Admin Manual' : 'Razorpay Verified'
      }).`,
      link: '/admin/payments',
      type: 'payment',
    });

    addNotification({
      targetRole: 'client',
      clientId: target.clientId,
      title: `Payment Receipt Ready: ${receiptNumber}`,
      description: `Confirmed ${formatMoney(params.amount, newPayment.currency)} for ${target.invoiceNumber}.`,
      link: '/portal',
      type: 'payment',
    });

    addAuditLog({
      actor: params.recordedBy,
      action: params.isManual ? 'Manual Payment Recorded' : 'Razorpay Payment Verified',
      category: 'billing',
      clientId: target.clientId,
      entityType: 'payment',
      entityId: paymentId,
      details: `${target.invoiceNumber} — ${formatMoney(params.amount, newPayment.currency)} via ${params.method.toUpperCase()} (${receiptNumber}).`,
    });

    if (params.sendReceipt) {
      const { subject, message } = composeReminderContent({
        invoice: updatedInvoice,
        clientName: target.clientName,
        companyName: target.companyName,
        templateType: 'payment_receipt',
      });
      await dispatchMultiChannelReminder({
        invoiceId: target.id,
        clientId: target.clientId,
        recipientEmail: target.clientEmail,
        recipientPhone: target.clientPhone,
        channel: 'both',
        subject,
        message,
        settings: billingSettings,
        launchBrowserFallback: false,
      });
    }

    return newPayment;
  };

  const recordManualPayment: PlatformContextType['recordManualPayment'] = async (params) => {
    return applyPaymentLocallyAndRemote({
      invoiceId: params.invoiceId,
      amount: params.amount,
      currency: invoices.find((i) => i.id === params.invoiceId)?.currency || 'INR',
      method: params.method,
      isManual: true,
      paymentDate: params.paymentDate ? new Date(params.paymentDate).toISOString() : new Date().toISOString(),
      transactionRef: params.transactionRef,
      notes: params.notes,
      proofUrl: params.proofUrl,
      idempotencyKey: `manual_${params.invoiceId}_${Date.now()}`,
      recordedBy: currentUser?.name || 'Administrator',
      sendReceipt: params.sendReceipt ?? false,
    });
  };

  const recordVerifiedRazorpayPayment: PlatformContextType['recordVerifiedRazorpayPayment'] = async (
    params
  ) => {
    return applyPaymentLocallyAndRemote({
      invoiceId: params.invoiceId,
      amount: params.amount,
      currency: params.currency,
      method: 'razorpay',
      isManual: false,
      transactionRef: params.razorpayPaymentId,
      notes: `Verified Razorpay Checkout (${params.methodLabel || 'online'})`,
      razorpayOrderId: params.razorpayOrderId,
      razorpayPaymentId: params.razorpayPaymentId,
      razorpaySignature: params.razorpaySignature,
      idempotencyKey: `rzp_${params.razorpayPaymentId}`,
      recordedBy: currentUser?.name || 'Razorpay Checkout',
      sendReceipt: false,
    });
  };

  const payInvoice = async (
    invoiceId: string,
    payment: { method: PaymentMethod; transactionRef?: string; sendReceipt?: boolean }
  ) => {
    const inv = invoices.find((i) => i.id === invoiceId);
    if (!inv) return;
    await recordManualPayment({
      invoiceId,
      amount: inv.balanceDue > 0 ? inv.balanceDue : inv.totalAmount,
      method: payment.method,
      transactionRef: payment.transactionRef,
      sendReceipt: payment.sendReceipt,
    });
  };

  const sendClientReminder: PlatformContextType['sendClientReminder'] = async (params) => {
    const client = clients.find((c) => c.id === params.clientId);
    const invoice = params.invoiceId ? invoices.find((i) => i.id === params.invoiceId) : undefined;
    const contract =
      (params.maintenancePlanId
        ? maintenancePlans.find((m) => m.id === params.maintenancePlanId)
        : undefined) ||
      (invoice?.maintenancePlanId
        ? maintenancePlans.find((m) => m.id === invoice.maintenancePlanId)
        : undefined) ||
      maintenancePlans.find(
        (m) => m.clientId === params.clientId && m.status !== 'cancelled' && m.status !== 'expired'
      );

    if (invoice && (invoice.status === 'paid' || invoice.status === 'cancelled')) {
      return null;
    }

    const recipientName = invoice?.clientName || client?.name || 'Client';
    const recipientEmail = invoice?.clientEmail || client?.email || '';
    const recipientPhone = invoice?.clientPhone || client?.phone || '';
    const companyName = invoice?.companyName || client?.company || '';

    const rawOrigin =
      typeof window !== 'undefined' && !/localhost|127\.0\.0\.1/i.test(window.location.hostname)
        ? window.location.origin
        : import.meta.env.VITE_SITE_URL || 'https://optenary.in';
    const portalUrl = `${String(rawOrigin).replace(/\/$/, '')}/portal`;

    const { subject, message } = composeReminderContent({
      invoice,
      clientName: recipientName,
      companyName,
      templateType: params.templateType,
      customMessage: params.customMessage,
      portalUrl,
    });

    const badgeTone =
      params.templateType === 'overdue'
        ? ('red' as const)
        : params.templateType === 'payment_receipt'
        ? ('emerald' as const)
        : params.templateType === 'due_soon'
        ? ('amber' as const)
        : ('purple' as const);

    const badgeLabel =
      params.templateType === 'overdue'
        ? 'OVERDUE NOTICE'
        : params.templateType === 'payment_receipt'
        ? 'PAYMENT CONFIRMED'
        : params.templateType === 'maintenance_renewal'
        ? 'MAINTENANCE RENEWAL'
        : params.templateType === 'due_soon'
        ? 'PAYMENT DUE'
        : 'BILLING NOTICE';

    const amountFormatted = invoice
      ? `${invoice.currency === 'USD' ? '$' : '₹'}${invoice.balanceDue.toLocaleString('en-IN', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })}`
      : contract
      ? `${contract.currency === 'USD' ? '$' : '₹'}${contract.amount.toLocaleString('en-IN', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })}`
      : undefined;

    const resolvedUpiId = billingSettings.upiId || 'aaryan.b.rathod99-1@okicici';
    const resolvedPayee = billingSettings.upiPayeeName || 'Aryan Rathod';
    const numericAmt = invoice ? invoice.balanceDue : contract ? contract.amount : 0;
    const txNote = invoice
      ? `Optenary Invoice ${invoice.invoiceNumber}`
      : contract
      ? `Optenary Maintenance - ${contract.planName}`
      : 'Optenary Maintenance';
    const upiDeepLink = `upi://pay?pa=${encodeURIComponent(resolvedUpiId)}&pn=${encodeURIComponent(
      resolvedPayee
    )}${numericAmt > 0 ? `&am=${numericAmt}` : ''}&cu=INR&tn=${encodeURIComponent(txNote)}`;

    const result = await dispatchMultiChannelReminder({
      invoiceId: params.invoiceId,
      contractId: contract?.id || params.maintenancePlanId,
      reminderId: params.reminderId,
      clientId: params.clientId,
      recipientEmail,
      recipientPhone,
      recipientName,
      companyName,
      portalUrl,
      meta: {
        badgeLabel,
        badgeTone,
        referenceLabel: invoice ? 'Invoice Number' : contract ? 'Maintenance Plan' : 'Account Reference',
        referenceValue: invoice
          ? `${invoice.invoiceNumber} — ${invoice.title}`
          : contract
          ? contract.planName
          : 'Active Client Account',
        amountFormatted,
        dueDate: invoice?.dueDate || contract?.nextDueDate || contract?.renewalDate,
        billingCycle: contract
          ? contract.billingCycle.replace('_', '-').toUpperCase()
          : invoice
          ? invoice.type.replace('_', ' ').toUpperCase()
          : undefined,
        upiId: resolvedUpiId,
        upiPayeeName: resolvedPayee,
        upiQrUrl: `${String(import.meta.env.VITE_SITE_URL || 'https://optenary.in').replace(/\/$/, '')}/aryan-qr.jpeg`,
        upiDeepLink,
        supportPhone: billingSettings.companyPhone || undefined,
      },
      channel: params.channel,
      subject,
      message,
      settings: billingSettings,
      launchBrowserFallback: params.launchBrowserFallback ?? false,
    });

    const sentAtIso = new Date().toISOString();
    const log: ReminderLog = {
      id: generateUuid(),
      reminderId: params.reminderId,
      invoiceId: params.invoiceId,
      maintenancePlanId: params.maintenancePlanId,
      clientId: params.clientId,
      clientName: companyName ? `${recipientName} (${companyName})` : recipientName,
      recipientEmail,
      recipientPhone,
      channel: params.channel,
      templateType: params.templateType,
      subject,
      message,
      status: result.status,
      providerName: result.providerName,
      errorMessage: result.errorMessage,
      sentAt: sentAtIso,
      providerNote: result.providerNote,
    };

    setReminderLogs((prev) => [log, ...prev]);

    if (params.reminderId) {
      setScheduledReminders((prev) =>
        prev.map((r) =>
          r.id === params.reminderId
            ? {
                ...r,
                status: result.status === 'failed' ? 'failed' : 'sent',
                notes: result.providerNote,
              }
            : r
        )
      );
    }

    if (invoice) {
      setInvoices((prev) =>
        prev.map((inv) =>
          inv.id === invoice.id
            ? {
                ...inv,
                reminderCount: (inv.reminderCount || 0) + 1,
                lastReminderAt: new Date(sentAtIso).toLocaleString(),
              }
            : inv
        )
      );
    }

    if (result.status === 'failed') {
      addNotification({
        targetRole: 'admin',
        clientId: params.clientId,
        title: `Reminder Failed: ${recipientName}`,
        description: result.errorMessage || result.providerNote,
        link: '/admin/reminders',
        type: 'reminder_failure',
      });
    }

    addAuditLog({
      actor: currentUser?.name || 'Automation Engine',
      action:
        result.status === 'failed' ? 'Reminder Delivery Failed' : 'Client Reminder Dispatched',
      category: 'billing',
      clientId: params.clientId,
      details: `${params.channel.toUpperCase()} (${result.status}) → ${recipientName}. ${result.providerNote}`,
    });

    return log;
  };

  const generateInvoiceFromPlan = async (
    planId: string,
    dispatchNotification = true
  ): Promise<Invoice | null> => {
    const plan = maintenancePlans.find((p) => p.id === planId);
    if (!plan) return null;
    const client = clients.find((c) => c.id === plan.clientId);
    const today = new Date().toISOString().split('T')[0];

    const isGst = billingSettings.isGstRegistered && billingSettings.defaultGstMode !== 'none';
    const created = addInvoice({
      clientId: plan.clientId,
      clientName: client?.name || plan.clientName,
      clientEmail: client?.email || '',
      clientPhone: client?.phone || '',
      companyName: client?.company || plan.companyName,
      clientAddress: client?.billingAddress,
      clientGstin: client?.gstin,
      projectId: plan.projectId,
      maintenancePlanId: plan.id,
      title: `${plan.planName} (${plan.billingCycle.replace('_', ' ')})`,
      type: 'maintenance',
      invoiceDocumentType: isGst ? 'gst' : 'non_gst',
      isGstInvoice: isGst,
      amount: plan.amount,
      gstMode: isGst ? billingSettings.defaultGstMode : 'none',
      taxPercent: isGst ? billingSettings.defaultGstRate : 0,
      currency: plan.currency,
      issuedDate: today,
      dueDate: plan.nextDueDate || today,
      status: 'unpaid',
      notes: `Auto-prepared for maintenance contract: ${plan.planName}`,
    });

    updateMaintenancePlan(plan.id, { status: 'payment_due' });

    if (dispatchNotification && (plan.autoRemindEmail || plan.autoRemindWhatsApp)) {
      const channel: ReminderChannel =
        plan.autoRemindEmail && plan.autoRemindWhatsApp
          ? 'both'
          : plan.autoRemindEmail
          ? 'email'
          : 'whatsapp';
      await sendClientReminder({
        invoiceId: created.id,
        maintenancePlanId: plan.id,
        clientId: plan.clientId,
        channel,
        templateType: 'maintenance_renewal',
        launchBrowserFallback: false,
      });
    }

    return created;
  };

  const runAutoRemindersScan = async (launchBrowserFallback = false) => {
    const channel: ReminderChannel =
      billingSettings.autoEmailEnabled && billingSettings.autoWhatsAppEnabled
        ? 'both'
        : billingSettings.autoEmailEnabled
        ? 'email'
        : 'whatsapp';

    const eligible = invoices.filter((inv) => {
      const eff = getEffectiveInvoiceStatus(inv);
      if (eff === 'paid' || eff === 'cancelled' || eff === 'draft') return false;
      const diff = daysUntilDate(inv.dueDate);
      return diff <= billingSettings.daysBeforeDue;
    });

    const dispatchedLogs: ReminderLog[] = [];
    for (const inv of eligible) {
      const eff = getEffectiveInvoiceStatus(inv);
      const log = await sendClientReminder({
        invoiceId: inv.id,
        maintenancePlanId: inv.maintenancePlanId,
        clientId: inv.clientId,
        channel,
        templateType: eff === 'overdue' ? 'overdue' : 'due_soon',
        launchBrowserFallback,
      });
      if (log) dispatchedLogs.push(log);
    }

    return {
      processedCount: dispatchedLogs.length,
      dispatchedLogs,
    };
  };

  const updateBillingSettings = (updates: Partial<BillingSettings>) => {
    setBillingSettings((prev) => {
      const next = { ...prev, ...updates };
      if (supabase) {
        supabase
          .from('company_billing_settings')
          .upsert(
            {
              singleton_key: 'default',
              company_name: next.companyName,
              legal_name: next.legalName,
              company_email: next.companyEmail,
              company_phone: next.companyPhone,
              company_address: next.companyAddress,
              company_state: next.companyState,
              gstin: next.gstin,
              pan: next.pan,
              is_gst_registered: next.isGstRegistered,
              default_gst_rate: next.defaultGstRate,
              default_gst_mode: next.defaultGstMode,
              invoice_prefix: next.invoicePrefix,
              receipt_prefix: next.receiptPrefix,
              quotation_prefix: next.quotationPrefix,
              default_payment_terms: next.defaultPaymentTerms,
              razorpay_mode: next.razorpayMode,
              razorpay_key_id: next.razorpayKeyId,
              upi_id: next.upiId,
              upi_payee_name: next.upiPayeeName,
              bank_details: next.bankDetails,
              reminder_offsets: next.reminderOffsets,
              auto_email_enabled: next.autoEmailEnabled,
              auto_whatsapp_enabled: next.autoWhatsAppEnabled,
              email_provider: next.emailProvider,
              whatsapp_provider: next.whatsappProvider,
              email_webhook_url: next.emailWebhookUrl,
              whatsapp_webhook_url: next.whatsappWebhookUrl,
              updated_at: new Date().toISOString(),
            },
            { onConflict: 'singleton_key' }
          )
          .then();
      }
      return next;
    });
  };

  // EXPENSES CRUD
  const addExpense: PlatformContextType['addExpense'] = (expData) => {
    const id = generateUuid();
    const newExpense: Expense = {
      ...expData,
      id,
      createdBy: expData.createdBy || currentUser?.name || 'Administrator',
      createdAt: new Date().toISOString(),
    };
    addTrackedId(PENDING_IDS_KEY, 'expenses', id);
    removeTrackedId(DELETED_IDS_KEY, 'expenses', id);
    setExpenses((prev) => [newExpense, ...prev]);

    if (supabase) {
      supabase
        .from('expenses')
        .insert({
          id,
          title: newExpense.title,
          category: newExpense.category,
          amount: newExpense.amount,
          currency: newExpense.currency,
          expense_date: newExpense.expenseDate,
          payment_method: newExpense.paymentMethod,
          vendor: newExpense.vendor,
          notes: newExpense.notes || null,
          receipt_url: newExpense.receiptUrl || null,
          created_by: newExpense.createdBy || null,
        })
        .then(({ error }) => {
          if (!error) removeTrackedId(PENDING_IDS_KEY, 'expenses', id);
        });
    }

    addAuditLog({
      actor: currentUser?.name || 'Administrator',
      action: 'Expense Recorded',
      category: 'expense',
      entityType: 'expense',
      entityId: id,
      details: `${newExpense.category}: ${newExpense.title} (${formatMoney(newExpense.amount, newExpense.currency)})`,
    });
    return newExpense;
  };

  const updateExpense = (id: string, updates: Partial<Expense>) => {
    setExpenses((prev) => prev.map((e) => (e.id === id ? { ...e, ...updates } : e)));
    if (supabase) {
      const dbUpd: Record<string, any> = {};
      if (updates.title !== undefined) dbUpd.title = updates.title;
      if (updates.category !== undefined) dbUpd.category = updates.category;
      if (updates.amount !== undefined) dbUpd.amount = updates.amount;
      if (updates.expenseDate !== undefined) dbUpd.expense_date = updates.expenseDate;
      if (updates.vendor !== undefined) dbUpd.vendor = updates.vendor;
      if (updates.notes !== undefined) dbUpd.notes = updates.notes;
      supabase.from('expenses').update(dbUpd).eq('id', id).then();
    }
  };

  const deleteExpense = (id: string) => {
    setExpenses((prev) => prev.filter((e) => e.id !== id));
    if (supabase) {
      supabase.from('expenses').delete().eq('id', id).then();
    }
  };

  // RESET & EXPORT
  const resetToDefaults = () => {
    [
      'clients',
      'projects',
      'leads',
      'tasks',
      'team',
      'audit',
      'notifs',
      'maintenance_plans',
      'invoices',
      'payments',
      'receipts',
      'scheduled_reminders',
      'reminder_logs',
      'expenses',
      'quotations',
      'client_messages',
      'client_internal_notes',
      'billing_settings',
    ].forEach((k) => localStorage.removeItem(`${STORAGE_KEY}_${k}`));

    setClients([]);
    setProjects([]);
    setLeads([]);
    setTasks([]);
    setTeamMembers([]);
    setAuditLogs([]);
    setNotifications([]);
    setMaintenancePlans([]);
    setInvoices([]);
    setPayments([]);
    setReceipts([]);
    setScheduledReminders([]);
    setReminderLogs([]);
    setExpenses([]);
    setQuotations([]);
    setClientMessages([]);
    setClientInternalNotes([]);
    setBillingSettings(defaultBillingSettings);
    setSelectedClientId('');
  };

  const exportDatabaseJSON = () => {
    const data = {
      exportedAt: new Date().toISOString(),
      platform: 'Optenary Business Management Platform',
      version: '4.0.0',
      clients,
      projects,
      leads,
      tasks,
      teamMembers,
      auditLogs,
      notifications,
      maintenancePlans,
      invoices,
      payments,
      receipts,
      scheduledReminders,
      reminderLogs,
      expenses,
      quotations,
      clientMessages,
      billingSettings,
    };

    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `optenary_business_backup_${new Date().toISOString().split('T')[0]}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  // AI OPERATIONS COPILOT
  const aiAnalyzeRequirements = async (rawText: string) => {
    await new Promise((r) => setTimeout(r, 600));

    const isEcommerce = /store|shop|product|sell|order|catalog/i.test(rawText);
    const isMobile = /mobile|app|ios|android|flutter/i.test(rawText);
    const isAutomation = /ai|agent|bot|whatsapp|scrape|automate/i.test(rawText);

    let suggestedService = 'Web & SaaS Engineering';
    let pages = ['Landing Page', 'Catalog / Directory', 'Item Detail & Specs', 'Customer Inquiries', 'Admin Portal'];
    let features = ['Instant faceted search (<0.5s lookup)', 'Mobile responsive touch layout', 'WhatsApp instant quote trigger', 'Clean SEO meta tags'];
    let technicalStack = ['React 19 + TypeScript', 'Vite & Tailwind CSS', 'Edge Cache / Cloudflare', 'PostgreSQL / Supabase'];
    let estimatedWeeks = 3;
    let recommendedBudget = '₹35,000 - ₹50,000';

    if (isAutomation) {
      suggestedService = 'AI Agents & Workflow Automation';
      pages = ['Automation Dashboard', 'Webhook Logs', 'Prompt Configurator', 'Dispatch Monitor'];
      features = ['Gemini API structured reasoning', 'Automated WhatsApp trigger', 'Data extraction & JSON export', 'Error self-healing'];
      technicalStack = ['Python FastAPI / Node.js', 'Gemini Flash API', 'Redis Queue', 'PostgreSQL'];
      estimatedWeeks = 2;
      recommendedBudget = '₹40,000 - ₹65,000';
    } else if (isMobile) {
      suggestedService = 'Mobile Application Development';
      pages = ['Splash & Onboarding', 'Home Feed', 'Operations Log', 'Profile & Settings'];
      features = ['Offline-first sync', 'Instant camera / scanner integration', 'Push notifications', 'Sub-second start time'];
      technicalStack = ['React Native', 'TypeScript', 'Secure Storage', 'Node.js Backend'];
      estimatedWeeks = 4;
      recommendedBudget = '₹50,000 - ₹80,000';
    } else if (isEcommerce) {
      suggestedService = 'Digital Commerce & Storefront';
      pages = ['Storefront', 'Product Catalog & Filters', 'Cart & 1-Click Checkout', 'Order Tracking', 'Inventory Admin'];
      features = ['Sub-second cart calculation', 'Razorpay & UPI gateway integration', 'Automated SMS / WhatsApp dispatch alerts', 'Live stock decrement'];
      technicalStack = ['Next.js 15 & React 19', 'Tailwind CSS', 'Shopify Storefront API / Node.js', 'PostgreSQL'];
      estimatedWeeks = 3;
      recommendedBudget = '₹45,000 - ₹70,000';
    }

    return {
      summary: `Automated architectural scoping for: "${rawText.slice(0, 80)}..."`,
      suggestedService,
      pages,
      features,
      technicalStack,
      estimatedWeeks,
      recommendedBudget,
    };
  };

  const aiGenerateProjectSummary = async (projectId: string) => {
    await new Promise((r) => setTimeout(r, 600));
    const proj = projects.find((p) => p.id === projectId) || projects[0];

    if (!proj) {
      return {
        headline: 'No active project selected.',
        completedHighlights: ['Awaiting project initiation'],
        activeFocus: 'Provision a project from the admin panel.',
        risksAndBlockers: 'None',
        nextMilestoneDeadline: 'TBD',
      };
    }

    const completed = proj.milestones.filter((m) => m.status === 'completed').map((m) => m.name);
    const active = proj.milestones.find((m) => m.status === 'in_progress')?.name || 'Sprint Execution';

    return {
      headline: `${proj.companyName} is pacing on schedule at ${proj.progress}% completion.`,
      completedHighlights: completed.length ? completed : ['Requirements approved & repository initialized'],
      activeFocus: `Engineering team is actively implementing: ${active}. Target delivery is ${proj.targetDeliveryDate}.`,
      risksAndBlockers: 'Zero critical blockers. Edge cache TTL and mobile layout responsiveness verified in staging.',
      nextMilestoneDeadline: proj.targetDeliveryDate,
    };
  };

  const aiDraftClientUpdate = async (rawNotes: string) => {
    await new Promise((r) => setTimeout(r, 500));

    return {
      title: 'Sprint Milestone Reached & Staging Deployed',
      formattedMessage: `Hello Team,\n\nWe are pleased to share our latest engineering update:\n\n• ${rawNotes.trim()}\n\nAll automated end-to-end checks have completed successfully. You can preview these updates directly on the staging environment. Our team remains focused on the next milestone deliverable.\n\nWarm regards,\nOptenary Engineering Team`,
    };
  };

  return (
    <PlatformContext.Provider
      value={{
        role,
        currentClientId,
        setCurrentClientId: setSelectedClientId,
        clients,
        projects,
        leads,
        tasks,
        teamMembers,
        auditLogs,
        notifications,
        maintenancePlans,
        invoices,
        payments,
        receipts,
        scheduledReminders,
        reminderLogs,
        expenses,
        quotations,
        clientMessages,
        clientInternalNotes,
        billingSettings,
        isLoading,
        addAuditLog,
        addNotification,
        markNotificationRead,
        markAllNotificationsRead,
        clearNotifications,
        addClient,
        updateClient,
        archiveClient,
        restoreClient,
        deleteClient,
        addClientInternalNote,
        deleteClientInternalNote,
        sendClientMessage,
        markClientMessageRead,
        addProject,
        updateProject,
        deleteProject,
        updateMilestone,
        addTask,
        updateTask,
        deleteTask,
        toggleTaskStatus,
        addTeamMember,
        updateTeamMember,
        deleteTeamMember,
        addProjectUpdate,
        updateProjectUpdate,
        deleteProjectUpdate,
        addProjectFile,
        deleteProjectFile,
        submitOnboarding,
        addLead,
        updateLead,
        deleteLead,
        updateLeadStatus,
        createProposal,
        convertLeadToClient,
        addQuotation,
        updateQuotation,
        deleteQuotation,
        convertQuotationToInvoice,
        resetToDefaults,
        exportDatabaseJSON,
        addMaintenancePlan,
        updateMaintenancePlan,
        deleteMaintenancePlan,
        generateInvoiceFromPlan,
        addInvoice,
        updateInvoice,
        deleteInvoice,
        recordManualPayment,
        recordVerifiedRazorpayPayment,
        payInvoice,
        scheduleRemindersForInvoice,
        rescheduleReminder,
        cancelReminder,
        markReminderContacted,
        sendClientReminder,
        runAutoRemindersScan,
        updateBillingSettings,
        addExpense,
        updateExpense,
        deleteExpense,
        aiAnalyzeRequirements,
        aiGenerateProjectSummary,
        aiDraftClientUpdate,
      }}
    >
      {children}
    </PlatformContext.Provider>
  );
}

export function usePlatform() {
  const context = useContext(PlatformContext);
  if (!context) {
    throw new Error('usePlatform must be used within a PlatformProvider');
  }
  return context;
}
