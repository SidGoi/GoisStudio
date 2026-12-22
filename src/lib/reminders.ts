import nodemailer from "nodemailer";
import {
  buildWhatsAppLink,
  formatDateShort,
  formatMoney,
  renderReminderTemplate,
} from "./billing";
import {
  appendReminderLog,
  getInvoiceById,
  getStudioSettings,
  listInvoices,
} from "./store";
import type { InvoiceWithRelations, ReminderLog } from "./types";

function isSmtpConfigured(): boolean {
  return Boolean(
    process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS
  );
}

function getAppBaseUrl(): string {
  return (
    process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") ||
    "http://localhost:3000"
  );
}

export function buildInvoiceReminderContent(
  invoice: InvoiceWithRelations,
  subjectTemplate: string,
  bodyTemplate: string
): {
  subject: string;
  message: string;
  paymentLink: string;
  whatsappLink: string;
} {
  const paymentLink = `${getAppBaseUrl()}/i/${invoice.shareToken}`;
  const vars = {
    clientName: invoice.client?.name || "Valued Client",
    clientCompany: invoice.client?.company || "",
    invoiceNumber: invoice.invoiceNumber,
    balanceDue: formatMoney(invoice.balanceDue, invoice.currency),
    totalAmount: formatMoney(invoice.totalAmount, invoice.currency),
    dueDate: formatDateShort(invoice.dueDate),
    daysOverdue: invoice.daysOverdue || 0,
    paymentLink,
    upiId: invoice.upiId,
  };

  const subject = renderReminderTemplate(subjectTemplate, vars);
  const message = renderReminderTemplate(bodyTemplate, vars);
  const phone = invoice.client?.whatsapp || invoice.client?.phone || "";
  const whatsappLink = buildWhatsAppLink(phone, message);

  return { subject, message, paymentLink, whatsappLink };
}

export async function sendInvoiceReminder(params: {
  invoiceId: number;
  channel?: "email" | "whatsapp" | "manual";
  customSubject?: string;
  customMessage?: string;
}): Promise<{
  log: ReminderLog;
  whatsappLink: string;
  paymentLink: string;
  emailDispatched: boolean;
}> {
  const invoice = await getInvoiceById(params.invoiceId);
  if (!invoice) {
    throw new Error("Invoice not found");
  }
  if (!invoice.client) {
    throw new Error("Invoice has no associated client");
  }

  const settings = await getStudioSettings();
  const content = buildInvoiceReminderContent(
    invoice,
    params.customSubject || settings.reminderEmailSubject,
    params.customMessage || settings.reminderEmailBody
  );

  const channel = params.channel ?? "email";
  let status: ReminderLog["status"] = "simulated";
  let errorMessage = "";
  let emailDispatched = false;

  if (channel === "email" && isSmtpConfigured()) {
    try {
      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT || 587),
        secure: Number(process.env.SMTP_PORT || 587) === 465,
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
        },
      });
      await transporter.sendMail({
        from:
          process.env.SMTP_FROM ||
          `"${settings.studioName}" <${settings.email}>`,
        to: invoice.client.email,
        subject: content.subject,
        text: content.message,
      });
      status = "sent";
      emailDispatched = true;
    } catch (err) {
      status = "failed";
      errorMessage =
        err instanceof Error ? err.message : "Failed to send email via SMTP";
    }
  } else if (channel === "manual" || channel === "whatsapp") {
    status = "sent";
  }

  const log = await appendReminderLog({
    invoiceId: invoice.id,
    clientId: invoice.client.id,
    channel,
    recipient:
      channel === "whatsapp"
        ? invoice.client.whatsapp || invoice.client.phone || invoice.client.email
        : invoice.client.email,
    subject: content.subject,
    message: content.message,
    status,
    errorMessage,
  });

  return {
    log,
    whatsappLink: content.whatsappLink,
    paymentLink: content.paymentLink,
    emailDispatched,
  };
}

export async function runAutomatedOverdueReminders(options?: {
  force?: boolean;
}): Promise<{
  checkedCount: number;
  triggeredCount: number;
  results: Array<{
    invoiceId: number;
    invoiceNumber: string;
    clientName: string;
    status: ReminderLog["status"];
    whatsappLink: string;
  }>;
}> {
  const [settings, allInvoices] = await Promise.all([
    getStudioSettings(),
    listInvoices(),
  ]);

  if (!settings.autoRemindEnabled && !options?.force) {
    return { checkedCount: 0, triggeredCount: 0, results: [] };
  }

  const overdue = allInvoices.filter(
    (inv) => inv.computedStatus === "overdue" && inv.balanceDue > 0
  );

  const todayMs = new Date(`${new Date().toISOString().slice(0, 10)}T00:00:00Z`).getTime();
  const minIntervalMs = Math.max(1, settings.reminderIntervalDays) * 86_400_000;

  const results: Array<{
    invoiceId: number;
    invoiceNumber: string;
    clientName: string;
    status: ReminderLog["status"];
    whatsappLink: string;
  }> = [];

  for (const inv of overdue) {
    if (!options?.force && inv.lastReminderAt) {
      const lastMs = new Date(`${inv.lastReminderAt}T00:00:00Z`).getTime();
      if (todayMs - lastMs < minIntervalMs) {
        continue;
      }
    }
    const res = await sendInvoiceReminder({
      invoiceId: inv.id,
      channel: "email",
    });
    results.push({
      invoiceId: inv.id,
      invoiceNumber: inv.invoiceNumber,
      clientName: inv.client?.name ?? "Client",
      status: res.log.status,
      whatsappLink: res.whatsappLink,
    });
  }

  return {
    checkedCount: overdue.length,
    triggeredCount: results.length,
    results,
  };
}
