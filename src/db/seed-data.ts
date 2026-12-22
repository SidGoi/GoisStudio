import type {
  Client,
  Invoice,
  InvoiceItem,
  Payment,
  Project,
  ReminderLog,
  StudioSettings,
} from "@/lib/types";
import { calculateInvoiceTotals } from "@/lib/billing";

function isoDaysOffset(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

function isoMonthDay(monthsAgo: number, day: number): string {
  const now = new Date();
  const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - monthsAgo, day));
  return d.toISOString().slice(0, 10);
}

export interface DemoStoreState {
  settings: StudioSettings;
  clients: Client[];
  projects: Project[];
  invoices: Invoice[];
  invoiceItems: InvoiceItem[];
  payments: Payment[];
  reminderLogs: ReminderLog[];
}

export function createInitialSeedData(): DemoStoreState {
  const nowIso = new Date().toISOString();

  const settings: StudioSettings = {
    id: 1,
    studioName: "Gois Studio",
    tagline: "Web Development · App Development · Graphic Design",
    ownerName: "Aarav Gois",
    email: "billing@goisstudio.in",
    phone: "+91 98765 43210",
    address: "Studio 402, Indiranagar 100ft Rd, Bengaluru, Karnataka 560038",
    gstin: "29AABCG4821K1Z9",
    defaultCurrency: "INR",
    defaultTaxRate: 18,
    defaultTaxLabel: "GST",
    invoicePrefix: "GS",
    paymentTermsDays: 14,
    bankName: "HDFC Bank",
    accountName: "Gois Studio",
    accountNumber: "50200048192011",
    ifscCode: "HDFC0001204",
    upiId: "goisstudio@paytm",
    paytmQrImage: "",
    autoRemindEnabled: true,
    reminderIntervalDays: 3,
    reminderEmailSubject:
      "Payment Reminder: Invoice {{invoiceNumber}} from Gois Studio",
    reminderEmailBody:
      "Hi {{clientName}},\n\nThis is a friendly reminder that invoice {{invoiceNumber}} with a balance due of {{balanceDue}} was due on {{dueDate}} ({{daysOverdue}} days overdue).\n\nView your itemized invoice and pay instantly via Paytm QR / UPI here:\n{{paymentLink}}\n\nThank you,\nGois Studio",
    updatedAt: nowIso,
  };

  const clients: Client[] = [
    {
      id: 1,
      name: "Rohan Mehta",
      company: "Kala Commerce Pvt Ltd",
      email: "rohan@kalacommerce.in",
      phone: "+91 98201 55410",
      whatsapp: "+91 98201 55410",
      address: "Bandra West, Mumbai, Maharashtra 400050",
      gstin: "27AAACK9120M1Z4",
      notes: "Retainer + seasonal e-commerce campaigns.",
      status: "active",
      createdAt: nowIso,
    },
    {
      id: 2,
      name: "Ananya Rao",
      company: "Veda HealthTech",
      email: "finance@vedahealth.io",
      phone: "+91 99002 31876",
      whatsapp: "+91 99002 31876",
      address: "HSR Layout Sector 2, Bengaluru, Karnataka 560102",
      gstin: "29AAACV7721Q1Z1",
      notes: "Mobile patient portal & design system client.",
      status: "active",
      createdAt: nowIso,
    },
    {
      id: 3,
      name: "Kabir Malhotra",
      company: "Brew & Bean Roasters",
      email: "kabir@brewandbean.co.in",
      phone: "+91 98111 76234",
      whatsapp: "+91 98111 76234",
      address: "Khan Market, New Delhi 110003",
      gstin: "07AAACB5512P1Z2",
      notes: "Brand identity, packaging & Shopify storefront.",
      status: "active",
      createdAt: nowIso,
    },
    {
      id: 4,
      name: "Sneha Nair",
      company: "FinEdge Advisory",
      email: "sneha@finedge.in",
      phone: "+91 97450 88219",
      whatsapp: "+91 97450 88219",
      address: "Kakkanad, Kochi, Kerala 682030",
      gstin: "",
      notes: "Corporate website & investor deck graphics.",
      status: "active",
      createdAt: nowIso,
    },
  ];

  const projects: Project[] = [
    {
      id: 1,
      clientId: 1,
      title: "Kala Headless Storefront v2",
      category: "web_development",
      status: "active",
      billingType: "fixed",
      budget: 145000,
      hourlyRate: 0,
      hoursLogged: 68,
      startDate: isoMonthDay(2, 4),
      dueDate: isoDaysOffset(12),
      description: "Next.js storefront, Razorpay checkout, and CMS migration.",
      createdAt: nowIso,
    },
    {
      id: 2,
      clientId: 2,
      title: "Veda Care Patient Mobile App",
      category: "app_development",
      status: "active",
      billingType: "fixed",
      budget: 220000,
      hourlyRate: 0,
      hoursLogged: 94,
      startDate: isoMonthDay(2, 12),
      dueDate: isoDaysOffset(20),
      description: "React Native iOS & Android app with teleconsult booking.",
      createdAt: nowIso,
    },
    {
      id: 3,
      clientId: 3,
      title: "Brew & Bean Packaging & Brand Kit",
      category: "graphic_design",
      status: "completed",
      billingType: "fixed",
      budget: 65000,
      hourlyRate: 0,
      hoursLogged: 32,
      startDate: isoMonthDay(1, 5),
      dueDate: isoMonthDay(0, 8),
      description: "Coffee pouch dielines, logo refresh, social launch templates.",
      createdAt: nowIso,
    },
    {
      id: 4,
      clientId: 4,
      title: "FinEdge Marketing Site & Deck",
      category: "web_development",
      status: "in_review",
      billingType: "hourly",
      budget: 84000,
      hourlyRate: 2400,
      hoursLogged: 35,
      startDate: isoMonthDay(1, 14),
      dueDate: isoDaysOffset(-5),
      description: "Responsive marketing site and Series-A graphic design kit.",
      createdAt: nowIso,
    },
    {
      id: 5,
      clientId: 1,
      title: "Festive Campaign Creatives",
      category: "graphic_design",
      status: "completed",
      billingType: "fixed",
      budget: 38000,
      hourlyRate: 0,
      hoursLogged: 18,
      startDate: isoMonthDay(0, 2),
      dueDate: isoMonthDay(0, 14),
      description: "30+ performance ad banners and email newsletter visuals.",
      createdAt: nowIso,
    },
  ];

  interface RawInvoiceSeed {
    id: number;
    invoiceNumber: string;
    clientId: number;
    projectId: number | null;
    issueDate: string;
    dueDate: string;
    status: Invoice["status"];
    discountType: Invoice["discountType"];
    discountValue: number;
    taxRate: number;
    amountPaid: number;
    paidAt: string;
    shareToken: string;
    notes: string;
    items: Array<{
      description: string;
      category: InvoiceItem["category"];
      quantity: number;
      unitPrice: number;
    }>;
  }

  const rawInvoices: RawInvoiceSeed[] = [
    {
      id: 1,
      invoiceNumber: "GS-2026-001",
      clientId: 1,
      projectId: 1,
      issueDate: isoMonthDay(3, 6),
      dueDate: isoMonthDay(3, 20),
      status: "paid",
      discountType: "percentage",
      discountValue: 0,
      taxRate: 18,
      amountPaid: 82600,
      paidAt: isoMonthDay(3, 18),
      shareToken: "gs-inv-001-kala",
      notes: "Phase 1 architecture & storefront UI milestone.",
      items: [
        {
          description: "Next.js Storefront Architecture & Design System",
          category: "web_development",
          quantity: 1,
          unitPrice: 70000,
        },
      ],
    },
    {
      id: 2,
      invoiceNumber: "GS-2026-002",
      clientId: 2,
      projectId: 2,
      issueDate: isoMonthDay(2, 10),
      dueDate: isoMonthDay(2, 24),
      status: "paid",
      discountType: "fixed",
      discountValue: 5000,
      taxRate: 18,
      amountPaid: 123900,
      paidAt: isoMonthDay(2, 21),
      shareToken: "gs-inv-002-veda",
      notes: "Mobile app sprint 1 & 2 delivery.",
      items: [
        {
          description: "React Native Core App & Auth Flows",
          category: "app_development",
          quantity: 1,
          unitPrice: 85000,
        },
        {
          description: "App UI/UX Component Kit",
          category: "graphic_design",
          quantity: 1,
          unitPrice: 25000,
        },
      ],
    },
    {
      id: 3,
      invoiceNumber: "GS-2026-003",
      clientId: 3,
      projectId: 3,
      issueDate: isoMonthDay(1, 8),
      dueDate: isoMonthDay(1, 22),
      status: "paid",
      discountType: "percentage",
      discountValue: 5,
      taxRate: 18,
      amountPaid: 72865,
      paidAt: isoMonthDay(1, 20),
      shareToken: "gs-inv-003-brew",
      notes: "Complete packaging & brand identity suite.",
      items: [
        {
          description: "Brand Logo Refresh & Visual Guidelines",
          category: "graphic_design",
          quantity: 1,
          unitPrice: 35000,
        },
        {
          description: "3x Coffee Pouch Print-Ready Dielines",
          category: "graphic_design",
          quantity: 3,
          unitPrice: 10000,
        },
      ],
    },
    {
      id: 4,
      invoiceNumber: "GS-2026-004",
      clientId: 4,
      projectId: 4,
      issueDate: isoMonthDay(0, 1),
      dueDate: isoDaysOffset(-6),
      status: "sent",
      discountType: "percentage",
      discountValue: 10,
      taxRate: 18,
      amountPaid: 0,
      paidAt: "",
      shareToken: "gs-inv-004-finedge",
      notes: "Website development + investor presentation graphics.",
      items: [
        {
          description: "Responsive Corporate Website (Next.js)",
          category: "web_development",
          quantity: 25,
          unitPrice: 2400,
        },
        {
          description: "Series-A Pitch Deck & Infographics",
          category: "graphic_design",
          quantity: 10,
          unitPrice: 2400,
        },
      ],
    },
    {
      id: 5,
      invoiceNumber: "GS-2026-005",
      clientId: 2,
      projectId: 2,
      issueDate: isoMonthDay(0, 4),
      dueDate: isoDaysOffset(-3),
      status: "partially_paid",
      discountType: "fixed",
      discountValue: 0,
      taxRate: 18,
      amountPaid: 50000,
      paidAt: "",
      shareToken: "gs-inv-005-veda",
      notes: "Teleconsult video module & push notifications.",
      items: [
        {
          description: "Teleconsult Video & Appointment Engine",
          category: "app_development",
          quantity: 1,
          unitPrice: 95000,
        },
        {
          description: "Firebase Push & Offline Sync",
          category: "app_development",
          quantity: 1,
          unitPrice: 25000,
        },
      ],
    },
    {
      id: 6,
      invoiceNumber: "GS-2026-006",
      clientId: 1,
      projectId: 5,
      issueDate: isoMonthDay(0, 10),
      dueDate: isoMonthDay(0, 16),
      status: "paid",
      discountType: "percentage",
      discountValue: 0,
      taxRate: 18,
      amountPaid: 44840,
      paidAt: isoMonthDay(0, 14),
      shareToken: "gs-inv-006-kala",
      notes: "Festive campaign banner suite delivered & approved.",
      items: [
        {
          description: "Festive Social & Meta Ad Creatives (30 pack)",
          category: "graphic_design",
          quantity: 1,
          unitPrice: 38000,
        },
      ],
    },
    {
      id: 7,
      invoiceNumber: "GS-2026-007",
      clientId: 1,
      projectId: 1,
      issueDate: isoDaysOffset(-2),
      dueDate: isoDaysOffset(12),
      status: "sent",
      discountType: "fixed",
      discountValue: 5000,
      taxRate: 18,
      amountPaid: 0,
      paidAt: "",
      shareToken: "gs-inv-007-kala",
      notes: "Phase 2 checkout & analytics integration.",
      items: [
        {
          description: "Custom Checkout & UPI Payment Integration",
          category: "web_development",
          quantity: 1,
          unitPrice: 55000,
        },
        {
          description: "Performance Optimization & SEO Audit",
          category: "web_development",
          quantity: 1,
          unitPrice: 20000,
        },
      ],
    },
  ];

  const invoices: Invoice[] = [];
  const invoiceItems: InvoiceItem[] = [];
  let itemIdCounter = 1;

  for (const seed of rawInvoices) {
    const totals = calculateInvoiceTotals({
      items: seed.items,
      discountType: seed.discountType,
      discountValue: seed.discountValue,
      taxRate: seed.taxRate,
    });

    const amountPaid =
      seed.status === "paid" ? totals.totalAmount : seed.amountPaid;

    invoices.push({
      id: seed.id,
      invoiceNumber: seed.invoiceNumber,
      clientId: seed.clientId,
      projectId: seed.projectId,
      issueDate: seed.issueDate,
      dueDate: seed.dueDate,
      status: seed.status,
      currency: "INR",
      subtotal: totals.subtotal,
      discountType: seed.discountType,
      discountValue: seed.discountValue,
      discountAmount: totals.discountAmount,
      taxRate: seed.taxRate,
      taxLabel: "GST",
      taxAmount: totals.taxAmount,
      totalAmount: totals.totalAmount,
      amountPaid,
      notes: seed.notes,
      terms:
        "Payment due within 14 days. Instant payment supported via Paytm QR / UPI.",
      includePaytmQr: true,
      upiId: settings.upiId,
      shareToken: seed.shareToken,
      paidAt: seed.paidAt,
      lastReminderAt: seed.id === 4 ? isoDaysOffset(-2) : "",
      reminderCount: seed.id === 4 ? 1 : 0,
      createdAt: nowIso,
    });

    seed.items.forEach((item, idx) => {
      invoiceItems.push({
        id: itemIdCounter++,
        invoiceId: seed.id,
        description: item.description,
        category: item.category,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        amount: totals.lineAmounts[idx],
        sortOrder: idx,
      });
    });
  }

  const payments: Payment[] = [
    {
      id: 1,
      invoiceId: 1,
      amount: invoices[0].totalAmount,
      paymentDate: invoices[0].paidAt,
      method: "bank_transfer",
      referenceId: "NEFT-HDFC-88120",
      notes: "Phase 1 settled",
      createdAt: nowIso,
    },
    {
      id: 2,
      invoiceId: 2,
      amount: invoices[1].totalAmount,
      paymentDate: invoices[1].paidAt,
      method: "paytm_qr",
      referenceId: "PTM-UPI-334910",
      notes: "Paid via Paytm QR",
      createdAt: nowIso,
    },
    {
      id: 3,
      invoiceId: 3,
      amount: invoices[2].totalAmount,
      paymentDate: invoices[2].paidAt,
      method: "upi",
      referenceId: "UPI-40912831",
      notes: "Settled in full",
      createdAt: nowIso,
    },
    {
      id: 4,
      invoiceId: 5,
      amount: 50000,
      paymentDate: isoMonthDay(0, 12),
      method: "paytm_qr",
      referenceId: "PTM-UPI-771204",
      notes: "Initial advance via Paytm QR",
      createdAt: nowIso,
    },
    {
      id: 5,
      invoiceId: 6,
      amount: invoices[5].totalAmount,
      paymentDate: invoices[5].paidAt,
      method: "paytm_qr",
      referenceId: "PTM-UPI-992140",
      notes: "Instant QR checkout",
      createdAt: nowIso,
    },
  ];

  const reminderLogs: ReminderLog[] = [
    {
      id: 1,
      invoiceId: 4,
      clientId: 4,
      channel: "email",
      recipient: "sneha@finedge.in",
      subject: "Payment Reminder: Invoice GS-2026-004 from Gois Studio",
      message:
        "Hi Sneha Nair,\n\nFriendly reminder that invoice GS-2026-004 is overdue. Pay instantly via Paytm QR or UPI.",
      status: "simulated",
      errorMessage: "",
      sentAt: isoDaysOffset(-2),
    },
  ];

  return {
    settings,
    clients,
    projects,
    invoices,
    invoiceItems,
    payments,
    reminderLogs,
  };
}
