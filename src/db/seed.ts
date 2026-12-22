import "dotenv/config";
import { count, sql } from "drizzle-orm";
import { getDb, isNeonConfigured } from "./index";
import {
  clients,
  invoiceItems,
  invoices,
  payments,
  projects,
  reminderLogs,
  studioSettings,
} from "./schema";
import { createInitialSeedData } from "./seed-data";

async function seed() {
  if (!isNeonConfigured()) {
    console.error(
      "DATABASE_URL is not configured. Copy .env.example to .env and add your Neon Postgres URL."
    );
    process.exit(1);
  }

  const db = getDb();
  const data = createInitialSeedData();

  const existingInvoices = await db.select({ value: count() }).from(invoices);
  if ((existingInvoices[0]?.value ?? 0) > 0) {
    console.log("Database already contains invoices — skipping seed.");
    return;
  }

  await db
    .insert(studioSettings)
    .values({
      ...data.settings,
      updatedAt: new Date(),
    })
    .onConflictDoNothing();

  await db
    .insert(clients)
    .values(
      data.clients.map((client) => ({
        id: client.id,
        name: client.name,
        company: client.company,
        email: client.email,
        phone: client.phone,
        whatsapp: client.whatsapp,
        address: client.address,
        gstin: client.gstin,
        notes: client.notes,
        status: client.status,
      }))
    )
    .onConflictDoNothing();

  await db
    .insert(projects)
    .values(
      data.projects.map((project) => ({
        id: project.id,
        clientId: project.clientId,
        title: project.title,
        category: project.category,
        status: project.status,
        billingType: project.billingType,
        budget: project.budget,
        hourlyRate: project.hourlyRate,
        hoursLogged: project.hoursLogged,
        startDate: project.startDate,
        dueDate: project.dueDate,
        description: project.description,
      }))
    )
    .onConflictDoNothing();

  await db
    .insert(invoices)
    .values(
      data.invoices.map((inv) => ({
        id: inv.id,
        invoiceNumber: inv.invoiceNumber,
        clientId: inv.clientId,
        projectId: inv.projectId,
        issueDate: inv.issueDate,
        dueDate: inv.dueDate,
        status: inv.status,
        currency: inv.currency,
        subtotal: inv.subtotal,
        discountType: inv.discountType,
        discountValue: inv.discountValue,
        discountAmount: inv.discountAmount,
        taxRate: inv.taxRate,
        taxLabel: inv.taxLabel,
        taxAmount: inv.taxAmount,
        totalAmount: inv.totalAmount,
        amountPaid: inv.amountPaid,
        notes: inv.notes,
        terms: inv.terms,
        includePaytmQr: inv.includePaytmQr,
        upiId: inv.upiId,
        shareToken: inv.shareToken,
        paidAt: inv.paidAt,
        lastReminderAt: inv.lastReminderAt,
        reminderCount: inv.reminderCount,
      }))
    )
    .onConflictDoNothing();

  await db
    .insert(invoiceItems)
    .values(
      data.invoiceItems.map((item) => ({
        id: item.id,
        invoiceId: item.invoiceId,
        description: item.description,
        category: item.category,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        amount: item.amount,
        sortOrder: item.sortOrder,
      }))
    )
    .onConflictDoNothing();

  await db
    .insert(payments)
    .values(
      data.payments.map((pay) => ({
        id: pay.id,
        invoiceId: pay.invoiceId,
        amount: pay.amount,
        paymentDate: pay.paymentDate,
        method: pay.method,
        referenceId: pay.referenceId,
        notes: pay.notes,
      }))
    )
    .onConflictDoNothing();

  await db
    .insert(reminderLogs)
    .values(
      data.reminderLogs.map((log) => ({
        id: log.id,
        invoiceId: log.invoiceId,
        clientId: log.clientId,
        channel: log.channel,
        recipient: log.recipient,
        subject: log.subject,
        message: log.message,
        status: log.status,
        errorMessage: log.errorMessage,
      }))
    )
    .onConflictDoNothing();

  // Synchronize serial sequences after explicit ID inserts
  const sequenceTables = [
    "clients",
    "projects",
    "invoices",
    "invoice_items",
    "payments",
    "reminder_logs",
  ];
  for (const table of sequenceTables) {
    await db.execute(
      sql.raw(
        `SELECT setval(pg_get_serial_sequence('${table}', 'id'), COALESCE((SELECT MAX(id) FROM ${table}), 1), true);`
      )
    );
  }

  console.log("Seeded Gois Studio Neon Postgres database successfully.");
}

seed().catch((err) => {
  console.error("Failed to seed database:", err);
  process.exit(1);
});
