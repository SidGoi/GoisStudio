export type ProjectCategory =
  | "web_development"
  | "app_development"
  | "graphic_design";

export type ProjectStatus = "active" | "in_review" | "completed" | "on_hold";
export type BillingType = "fixed" | "hourly" | "retainer";

export type InvoiceStatus =
  | "draft"
  | "sent"
  | "partially_paid"
  | "paid"
  | "overdue"
  | "cancelled";

export type DiscountType = "percentage" | "fixed";

export type PaymentMethod =
  | "paytm_qr"
  | "upi"
  | "bank_transfer"
  | "card"
  | "cash";

export interface StudioSettings {
  id: number;
  studioName: string;
  tagline: string;
  ownerName: string;
  email: string;
  phone: string;
  address: string;
  gstin: string;
  defaultCurrency: string;
  defaultTaxRate: number;
  defaultTaxLabel: string;
  invoicePrefix: string;
  paymentTermsDays: number;
  bankName: string;
  accountName: string;
  accountNumber: string;
  ifscCode: string;
  upiId: string;
  paytmQrImage: string;
  autoRemindEnabled: boolean;
  reminderIntervalDays: number;
  reminderEmailSubject: string;
  reminderEmailBody: string;
  updatedAt: string;
}

export interface Client {
  id: number;
  name: string;
  company: string;
  email: string;
  phone: string;
  whatsapp: string;
  address: string;
  gstin: string;
  notes: string;
  status: "active" | "archived";
  createdAt: string;
}

export interface Project {
  id: number;
  clientId: number;
  title: string;
  category: ProjectCategory;
  status: ProjectStatus;
  billingType: BillingType;
  budget: number;
  hourlyRate: number;
  hoursLogged: number;
  startDate: string;
  dueDate: string;
  description: string;
  createdAt: string;
}

export interface InvoiceItem {
  id: number;
  invoiceId: number;
  description: string;
  category: ProjectCategory;
  quantity: number;
  unitPrice: number;
  amount: number;
  sortOrder: number;
}

export interface Payment {
  id: number;
  invoiceId: number;
  amount: number;
  paymentDate: string;
  method: PaymentMethod;
  referenceId: string;
  notes: string;
  createdAt: string;
}

export interface ReminderLog {
  id: number;
  invoiceId: number;
  clientId: number;
  channel: "email" | "whatsapp" | "manual";
  recipient: string;
  subject: string;
  message: string;
  status: "sent" | "simulated" | "failed";
  errorMessage: string;
  sentAt: string;
}

export interface Invoice {
  id: number;
  invoiceNumber: string;
  clientId: number;
  projectId: number | null;
  issueDate: string;
  dueDate: string;
  status: InvoiceStatus;
  currency: string;
  subtotal: number;
  discountType: DiscountType;
  discountValue: number;
  discountAmount: number;
  taxRate: number;
  taxLabel: string;
  taxAmount: number;
  totalAmount: number;
  amountPaid: number;
  notes: string;
  terms: string;
  includePaytmQr: boolean;
  upiId: string;
  shareToken: string;
  paidAt: string;
  lastReminderAt: string;
  reminderCount: number;
  createdAt: string;
}

export interface InvoiceWithRelations extends Invoice {
  client: Client | null;
  project: Project | null;
  items: InvoiceItem[];
  payments: Payment[];
  reminders: ReminderLog[];
  computedStatus: InvoiceStatus;
  balanceDue: number;
  daysOverdue: number;
}

export interface DashboardSummary {
  storageMode: "neon" | "demo";
  currency: string;
  currentMonthLabel: string;
  monthlyCollected: number;
  monthlyInvoiced: number;
  totalPending: number;
  totalOverdue: number;
  overdueCount: number;
  activeProjectsCount: number;
  totalClientsCount: number;
  monthlySeries: Array<{
    month: string;
    label: string;
    invoiced: number;
    collected: number;
  }>;
  categoryBreakdown: Array<{
    category: ProjectCategory;
    label: string;
    invoiced: number;
    collected: number;
    projectCount: number;
  }>;
  overdueInvoices: InvoiceWithRelations[];
  recentInvoices: InvoiceWithRelations[];
  activeProjects: Array<Project & { clientName: string; clientCompany: string }>;
}

export interface ClientMonthlyReportRow {
  clientId: number;
  clientName: string;
  company: string;
  email: string;
  projectCount: number;
  projectTitles: string[];
  categories: ProjectCategory[];
  invoiceCount: number;
  subtotal: number;
  discountTotal: number;
  taxTotal: number;
  invoicedTotal: number;
  collectedTotal: number;
  pendingBalance: number;
  invoices: Array<{
    id: number;
    invoiceNumber: string;
    issueDate: string;
    dueDate: string;
    status: InvoiceStatus;
    totalAmount: number;
    amountPaid: number;
    balanceDue: number;
    projectTitle: string;
  }>;
}
