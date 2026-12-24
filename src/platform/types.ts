// Optenary Complete Business & Client Management Platform Data Types

export type UserRole = 'admin' | 'team' | 'client';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  clientId?: string;
  companyName?: string;
  avatar?: string;
}

export type ProjectStatus = 'planning' | 'in_progress' | 'on_hold' | 'review' | 'completed';
export type MilestoneStatus = 'completed' | 'in_progress' | 'pending';
export type LeadStatus =
  | 'new'
  | 'contacted'
  | 'qualified'
  | 'proposal_sent'
  | 'negotiation'
  | 'won'
  | 'lost';
export type TaskStatus = 'todo' | 'in_progress' | 'review' | 'done';
export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';

export interface Milestone {
  id: string;
  name: string;
  status: MilestoneStatus;
  progress: number;
  dueDate?: string;
  completedAt?: string;
  deliverables?: string[];
}

export interface Task {
  id: string;
  projectId: string;
  milestoneId?: string;
  assignedTo?: string;
  assignedToName?: string;
  title: string;
  description?: string;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate?: string;
  estimatedHours?: number;
  isCompleted: boolean;
  createdAt: string;
  isDemo?: boolean;
}

export interface TeamMember {
  id: string;
  name: string;
  email: string;
  roleTitle: string;
  department: string;
  activeTasksCount: number;
  avatarUrl?: string;
}

export interface ProjectUpdate {
  id: string;
  projectId: string;
  clientId?: string;
  date: string;
  title: string;
  content: string;
  author: string;
  isPublicToClient: boolean;
  visibility?: 'internal' | 'client';
  status?: 'draft' | 'published' | 'archived';
  category?: string;
  tag?: string;
  attachments?: Array<{ name: string; url: string }>;
}

export interface FileItem {
  id: string;
  projectId: string;
  name: string;
  category: 'requirements' | 'brand_assets' | 'designs' | 'documents' | 'deliverables';
  size: string;
  uploadedAt: string;
  url: string;
  type: string;
  uploadedBy?: string;
}

export interface ActivityEvent {
  id: string;
  date: string;
  title: string;
  description: string;
  type?: string;
}

export interface Project {
  id: string;
  clientId: string;
  clientName: string;
  companyName: string;
  title: string;
  service: string;
  description?: string;
  progress: number;
  status: ProjectStatus;
  startDate: string;
  targetDeliveryDate: string;
  budget: string;
  teamMembers: Array<{ id?: string; name: string; role: string; email?: string }>;
  milestones: Milestone[];
  updates: ProjectUpdate[];
  files: FileItem[];
  timeline: ActivityEvent[];
  requirementsSummary: string;
  liveUrl?: string;
  repositoryUrl?: string;
  isDemo?: boolean;
}

export interface OnboardingData {
  clientName: string;
  companyName: string;
  email: string;
  phone: string;
  industry: string;
  website?: string;
  projectTitle: string;
  service: string;
  budget: string;
  requirements: string;
  objectives: string;
  deliverables: string[];
  referenceLinks?: string;
  brandAssetsLink?: string;
  additionalNotes?: string;
  submittedAt: string;
}

export interface Client {
  id: string;
  name: string;
  company: string;
  email: string;
  phone: string;
  joinedDate: string;
  activeProjectsCount: number;
  totalValue: string;
  status: 'active' | 'onboarding' | 'completed' | 'archived';
  industry?: string;
  website?: string;
  billingAddress?: string;
  gstin?: string;
  stateCode?: string;
  notes?: string;
  internalNotes?: string;
  archivedAt?: string;
  onboardingData?: OnboardingData;
  isDemo?: boolean;
}

export interface Proposal {
  id: string;
  title: string;
  totalAmount: string;
  scopeItems: string[];
  timelineWeeks: number;
  status: 'draft' | 'sent' | 'accepted' | 'declined';
  validUntil: string;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  actor: string;
  actorRole?: UserRole;
  action: string;
  category:
    | 'lead'
    | 'client'
    | 'project'
    | 'task'
    | 'file'
    | 'system'
    | 'billing'
    | 'expense'
    | 'security';
  entityType?: string;
  entityId?: string;
  clientId?: string;
  details: string;
}

export interface NotificationItem {
  id: string;
  targetRole: 'admin' | 'team' | 'client';
  clientId?: string;
  title: string;
  description: string;
  timestamp: string;
  isRead: boolean;
  link?: string;
  type:
    | 'lead'
    | 'task'
    | 'milestone'
    | 'update'
    | 'invoice'
    | 'payment'
    | 'reminder'
    | 'reminder_failure'
    | 'maintenance'
    | 'client'
    | 'message';
}

export interface Lead {
  id: string;
  name: string;
  company: string;
  email: string;
  phone: string;
  service: string;
  budget: string;
  source: string;
  status: LeadStatus;
  notes: string;
  followUpDate?: string;
  createdAt: string;
  proposal?: Proposal;
  isDemo?: boolean;
}

// ─── Maintenance Contracts & Included Services ───────────────────────────────
export type BillingFrequency =
  | 'monthly'
  | 'quarterly'
  | 'half_yearly'
  | 'yearly'
  | 'one_time'
  | 'custom';
export type BillingCycle = BillingFrequency;
export type CurrencyCode = 'INR' | 'USD';

export type MaintenanceContractStatus =
  | 'active'
  | 'payment_due'
  | 'overdue'
  | 'expiring_soon'
  | 'expired'
  | 'paused'
  | 'cancelled';

export interface MaintenanceServiceItem {
  id: string;
  serviceName: string;
  description?: string;
  included: boolean;
}

export interface MaintenancePlan {
  id: string;
  clientId: string;
  clientName: string;
  companyName: string;
  projectId?: string;
  projectTitle?: string;
  planName: string; // contract_name
  planDescription?: string;
  billingCycle: BillingFrequency;
  customIntervalDays?: number;
  amount: number; // monthly / cycle price
  currency: CurrencyCode;
  startDate: string; // YYYY-MM-DD
  endDate?: string;
  nextDueDate: string; // next_payment_date YYYY-MM-DD
  renewalDate?: string;
  gracePeriodDays: number;
  includedServices: MaintenanceServiceItem[];
  autoGenerateInvoice: boolean;
  autoRemindEmail: boolean;
  autoRemindWhatsApp: boolean;
  status: MaintenanceContractStatus;
  notes?: string;
  createdAt: string;
}

export type MaintenanceContract = MaintenancePlan;

// ─── GST / Non-GST Invoices & Line Items ─────────────────────────────────────
export type InvoiceCategory = 'maintenance' | 'project' | 'milestone' | 'retainer' | 'addon';
export type InvoiceDocumentType = 'gst' | 'non_gst' | 'advance' | 'credit_note';
export type InvoiceType = InvoiceCategory;
export type GstMode = 'cgst_sgst' | 'igst' | 'none';
export type InvoiceStatus =
  | 'draft'
  | 'sent'
  | 'unpaid'
  | 'partially_paid'
  | 'paid'
  | 'overdue'
  | 'cancelled';

export interface InvoiceItem {
  id: string;
  description: string;
  hsnSac?: string;
  quantity: number;
  unitPrice: number;
  discountAmount: number;
  taxRate: number;
  lineTotal: number;
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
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
  type: InvoiceCategory;
  invoiceDocumentType: InvoiceDocumentType;
  isGstInvoice: boolean;
  items: InvoiceItem[];
  amount: number; // subtotal
  discountAmount: number;
  taxableAmount: number;
  gstMode: GstMode;
  taxPercent: number;
  cgstAmount: number;
  sgstAmount: number;
  igstAmount: number;
  taxAmount: number;
  totalAmount: number;
  paidAmount: number;
  balanceDue: number;
  currency: CurrencyCode;
  issuedDate: string; // YYYY-MM-DD
  dueDate: string; // YYYY-MM-DD
  status: InvoiceStatus;
  paymentTerms?: string;
  shareToken: string;
  razorpayOrderId?: string;
  paidAt?: string;
  paymentMethod?: PaymentMethod;
  transactionRef?: string;
  notes?: string;
  reminderCount: number;
  lastReminderAt?: string;
}

// ─── Payments & Official Receipts ────────────────────────────────────────────
export type PaymentMethod =
  | 'razorpay'
  | 'cash'
  | 'upi'
  | 'bank_transfer'
  | 'neft'
  | 'imps'
  | 'cheque'
  | 'other';

export interface Payment {
  id: string;
  invoiceId: string;
  invoiceNumber: string;
  clientId: string;
  clientName: string;
  companyName: string;
  amount: number;
  currency: CurrencyCode;
  paymentMethod: PaymentMethod;
  isManual: boolean;
  paymentSource: 'razorpay_verified' | 'admin_manual';
  paymentDate: string;
  transactionReference?: string;
  notes?: string;
  proofUrl?: string;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  razorpaySignature?: string;
  idempotencyKey?: string;
  status: 'pending' | 'captured' | 'verified' | 'failed' | 'refunded';
  recordedBy: string;
  createdAt: string;
}

export interface PaymentReceipt {
  id: string;
  receiptNumber: string;
  paymentId: string;
  invoiceId: string;
  invoiceNumber: string;
  clientId: string;
  clientName: string;
  companyName: string;
  amount: number;
  currency: CurrencyCode;
  paymentMethod: PaymentMethod;
  isManual: boolean;
  transactionReference?: string;
  issuedAt: string;
}

// ─── Automated Payment Reminders & Provider Logs ─────────────────────────────
export type ReminderChannel = 'email' | 'whatsapp' | 'both' | 'in_app';
export type ReminderTemplateType =
  | 'due_soon'
  | 'overdue'
  | 'payment_receipt'
  | 'maintenance_renewal'
  | 'custom';

export interface ScheduledReminder {
  id: string;
  invoiceId: string;
  invoiceNumber: string;
  contractId?: string;
  clientId: string;
  clientName: string;
  companyName: string;
  scheduleOffsetDays: number; // e.g., -7, -3, 0, +3, +7
  ruleLabel: string;
  scheduledFor: string; // YYYY-MM-DD
  channels: Array<'email' | 'whatsapp' | 'in_app'>;
  status: 'scheduled' | 'sent' | 'cancelled' | 'failed' | 'contacted';
  notes?: string;
  createdAt: string;
}

export interface ReminderLog {
  id: string;
  reminderId?: string;
  invoiceId?: string;
  maintenancePlanId?: string;
  clientId: string;
  clientName: string;
  recipientEmail: string;
  recipientPhone: string;
  channel: ReminderChannel;
  templateType: ReminderTemplateType;
  subject: string;
  message: string;
  status: 'delivered' | 'failed' | 'dispatched_manual' | 'contacted';
  providerName?: string;
  providerMessageId?: string;
  errorMessage?: string;
  sentAt: string;
  providerNote?: string;
}

// ─── Expenses ────────────────────────────────────────────────────────────────
export type ExpenseCategory =
  | 'Hosting'
  | 'Domains'
  | 'Software'
  | 'API Services'
  | 'Infrastructure'
  | 'Employee Payments'
  | 'Marketing'
  | 'Hardware'
  | 'Other';

export interface Expense {
  id: string;
  title: string;
  category: ExpenseCategory;
  amount: number;
  currency: CurrencyCode;
  expenseDate: string; // YYYY-MM-DD
  paymentMethod: PaymentMethod;
  vendor: string;
  notes?: string;
  receiptUrl?: string;
  createdBy?: string;
  createdAt: string;
}

// ─── Quotations ──────────────────────────────────────────────────────────────
export interface Quotation {
  id: string;
  quotationNumber: string;
  clientId?: string;
  leadId?: string;
  clientName: string;
  companyName: string;
  title: string;
  issueDate: string;
  validUntil: string;
  currency: CurrencyCode;
  items: InvoiceItem[];
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  totalAmount: number;
  status: 'draft' | 'sent' | 'accepted' | 'rejected' | 'expired' | 'converted';
  convertedInvoiceId?: string;
  notes?: string;
  createdAt: string;
}

// ─── Client Communication & Internal Notes ───────────────────────────────────
export interface ClientMessage {
  id: string;
  clientId: string;
  projectId?: string;
  senderRole: UserRole;
  senderName: string;
  subject: string;
  body: string;
  attachments?: Array<{ name: string; url: string }>;
  isRead: boolean;
  createdAt: string;
}

export interface ClientInternalNote {
  id: string;
  clientId: string;
  authorName: string;
  note: string;
  createdAt: string;
}

// ─── Company Billing, Tax, Razorpay & Reminder Configuration ────────────────
export interface BillingSettings {
  companyName: string;
  legalName: string;
  companyEmail: string;
  companyPhone: string;
  companyAddress: string;
  companyState: string;
  gstin: string;
  pan: string;
  isGstRegistered: boolean;
  defaultGstRate: number;
  defaultGstMode: GstMode;
  invoicePrefix: string;
  receiptPrefix: string;
  quotationPrefix: string;
  defaultPaymentTerms: string;
  razorpayMode: 'test' | 'live';
  razorpayKeyId: string;
  upiId: string;
  upiPayeeName: string;
  razorpayPaymentLink: string;
  bankDetails: string;
  reminderOffsets: number[];
  autoEmailEnabled: boolean;
  autoWhatsAppEnabled: boolean;
  daysBeforeDue: number;
  overdueRepeatDays: number;
  emailProvider: string;
  whatsappProvider: string;
  emailWebhookUrl: string;
  whatsappWebhookUrl: string;
}
