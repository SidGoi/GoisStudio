import {
  boolean,
  doublePrecision,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

export const studioSettings = pgTable("studio_settings", {
  id: integer("id").primaryKey().default(1),
  studioName: text("studio_name").notNull().default("Gois Studio"),
  tagline: text("tagline")
    .notNull()
    .default("Web Development · App Development · Graphic Design"),
  ownerName: text("owner_name").notNull().default("Gois Studio"),
  email: text("email").notNull().default("billing@goisstudio.in"),
  phone: text("phone").notNull().default("+91 98765 43210"),
  address: text("address")
    .notNull()
    .default("Studio 402, Creative Hub, Bengaluru, Karnataka 560001"),
  gstin: text("gstin").notNull().default("29AABCG1234F1Z5"),
  defaultCurrency: text("default_currency").notNull().default("INR"),
  defaultTaxRate: doublePrecision("default_tax_rate").notNull().default(18),
  defaultTaxLabel: text("default_tax_label").notNull().default("GST"),
  invoicePrefix: text("invoice_prefix").notNull().default("GS"),
  paymentTermsDays: integer("payment_terms_days").notNull().default(14),
  bankName: text("bank_name").notNull().default("HDFC Bank"),
  accountName: text("account_name").notNull().default("Gois Studio"),
  accountNumber: text("account_number").notNull().default("50200048192011"),
  ifscCode: text("ifsc_code").notNull().default("HDFC0001204"),
  upiId: text("upi_id").notNull().default("goisstudio@paytm"),
  paytmQrImage: text("paytm_qr_image").notNull().default(""),
  autoRemindEnabled: boolean("auto_remind_enabled").notNull().default(true),
  reminderIntervalDays: integer("reminder_interval_days").notNull().default(3),
  reminderEmailSubject: text("reminder_email_subject")
    .notNull()
    .default("Payment Reminder: Invoice {{invoiceNumber}} from Gois Studio"),
  reminderEmailBody: text("reminder_email_body")
    .notNull()
    .default(
      "Hi {{clientName}},\n\nThis is a friendly reminder that invoice {{invoiceNumber}} for {{balanceDue}} was due on {{dueDate}} ({{daysOverdue}} days overdue).\n\nYou can view the itemized invoice and pay instantly via Paytm QR / UPI here:\n{{paymentLink}}\n\nThank you for working with Gois Studio!"
    ),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const clients = pgTable("clients", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  company: text("company").notNull().default(""),
  email: text("email").notNull(),
  phone: text("phone").notNull().default(""),
  whatsapp: text("whatsapp").notNull().default(""),
  address: text("address").notNull().default(""),
  gstin: text("gstin").notNull().default(""),
  notes: text("notes").notNull().default(""),
  status: text("status").notNull().default("active"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const projects = pgTable("projects", {
  id: serial("id").primaryKey(),
  clientId: integer("client_id")
    .notNull()
    .references(() => clients.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  category: text("category").notNull().default("web_development"),
  status: text("status").notNull().default("active"),
  billingType: text("billing_type").notNull().default("fixed"),
  budget: doublePrecision("budget").notNull().default(0),
  hourlyRate: doublePrecision("hourly_rate").notNull().default(0),
  hoursLogged: doublePrecision("hours_logged").notNull().default(0),
  startDate: text("start_date").notNull(),
  dueDate: text("due_date").notNull().default(""),
  description: text("description").notNull().default(""),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const invoices = pgTable("invoices", {
  id: serial("id").primaryKey(),
  invoiceNumber: text("invoice_number").notNull().unique(),
  clientId: integer("client_id")
    .notNull()
    .references(() => clients.id, { onDelete: "cascade" }),
  projectId: integer("project_id").references(() => projects.id, {
    onDelete: "set null",
  }),
  issueDate: text("issue_date").notNull(),
  dueDate: text("due_date").notNull(),
  status: text("status").notNull().default("sent"),
  currency: text("currency").notNull().default("INR"),
  subtotal: doublePrecision("subtotal").notNull().default(0),
  discountType: text("discount_type").notNull().default("percentage"),
  discountValue: doublePrecision("discount_value").notNull().default(0),
  discountAmount: doublePrecision("discount_amount").notNull().default(0),
  taxRate: doublePrecision("tax_rate").notNull().default(18),
  taxLabel: text("tax_label").notNull().default("GST"),
  taxAmount: doublePrecision("tax_amount").notNull().default(0),
  totalAmount: doublePrecision("total_amount").notNull().default(0),
  amountPaid: doublePrecision("amount_paid").notNull().default(0),
  notes: text("notes").notNull().default(""),
  terms: text("terms").notNull().default(""),
  includePaytmQr: boolean("include_paytm_qr").notNull().default(true),
  upiId: text("upi_id").notNull().default("goisstudio@paytm"),
  shareToken: text("share_token").notNull().unique(),
  paidAt: text("paid_at").notNull().default(""),
  lastReminderAt: text("last_reminder_at").notNull().default(""),
  reminderCount: integer("reminder_count").notNull().default(0),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const invoiceItems = pgTable("invoice_items", {
  id: serial("id").primaryKey(),
  invoiceId: integer("invoice_id")
    .notNull()
    .references(() => invoices.id, { onDelete: "cascade" }),
  description: text("description").notNull(),
  category: text("category").notNull().default("web_development"),
  quantity: doublePrecision("quantity").notNull().default(1),
  unitPrice: doublePrecision("unit_price").notNull().default(0),
  amount: doublePrecision("amount").notNull().default(0),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const payments = pgTable("payments", {
  id: serial("id").primaryKey(),
  invoiceId: integer("invoice_id")
    .notNull()
    .references(() => invoices.id, { onDelete: "cascade" }),
  amount: doublePrecision("amount").notNull(),
  paymentDate: text("payment_date").notNull(),
  method: text("method").notNull().default("paytm_qr"),
  referenceId: text("reference_id").notNull().default(""),
  notes: text("notes").notNull().default(""),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const reminderLogs = pgTable("reminder_logs", {
  id: serial("id").primaryKey(),
  invoiceId: integer("invoice_id")
    .notNull()
    .references(() => invoices.id, { onDelete: "cascade" }),
  clientId: integer("client_id")
    .notNull()
    .references(() => clients.id, { onDelete: "cascade" }),
  channel: text("channel").notNull().default("email"),
  recipient: text("recipient").notNull(),
  subject: text("subject").notNull(),
  message: text("message").notNull(),
  status: text("status").notNull().default("sent"),
  errorMessage: text("error_message").notNull().default(""),
  sentAt: timestamp("sent_at").defaultNow().notNull(),
});
