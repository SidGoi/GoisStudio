import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { asc, desc, eq } from "drizzle-orm";
import { getDb, isNeonConfigured } from "@/db";
import {
  clients as clientsTable,
  invoiceItems as invoiceItemsTable,
  invoices as invoicesTable,
  payments as paymentsTable,
  projects as projectsTable,
  reminderLogs as reminderLogsTable,
  studioSettings as studioSettingsTable,
} from "@/db/schema";
import {
  createInitialSeedData,
  type DemoStoreState,
} from "@/db/seed-data";
import {
  calculateInvoiceTotals,
  computeInvoiceStatus,
  roundCurrency,
} from "./billing";
import type {
  Client,
  ClientMonthlyReportRow,
  DashboardSummary,
  DiscountType,
  Invoice,
  InvoiceItem,
  InvoiceStatus,
  InvoiceWithRelations,
  Payment,
  PaymentMethod,
  Project,
  ProjectCategory,
  ReminderLog,
  StudioSettings,
} from "./types";

const DEMO_FILE_PATH = path.join(
  process.cwd(),
  ".data",
  "gois-studio-db.json"
);

function readDemoStore(): DemoStoreState {
  if (!fs.existsSync(DEMO_FILE_PATH)) {
    const initial = createInitialSeedData();
    fs.mkdirSync(path.dirname(DEMO_FILE_PATH), { recursive: true });
    fs.writeFileSync(DEMO_FILE_PATH, JSON.stringify(initial, null, 2), "utf8");
    return initial;
  }
  const raw = fs.readFileSync(DEMO_FILE_PATH, "utf8");
  return JSON.parse(raw) as DemoStoreState;
}

function writeDemoStore(state: DemoStoreState): void {
  fs.mkdirSync(path.dirname(DEMO_FILE_PATH), { recursive: true });
  fs.writeFileSync(DEMO_FILE_PATH, JSON.stringify(state, null, 2), "utf8");
}

function nextDemoId<T extends { id: number }>(rows: T[]): number {
  return rows.reduce((max, row) => Math.max(max, row.id), 0) + 1;
}

function toIsoString(val: Date | string | null | undefined): string {
  if (!val) return new Date().toISOString();
  return val instanceof Date ? val.toISOString() : String(val);
}

function enrichInvoice(
  inv: Invoice,
  clientList: Client[],
  projectList: Project[],
  itemList: InvoiceItem[],
  paymentList: Payment[],
  reminderList: ReminderLog[]
): InvoiceWithRelations {
  const client = clientList.find((c) => c.id === inv.clientId) ?? null;
  const project =
    inv.projectId !== null
      ? projectList.find((p) => p.id === inv.projectId) ?? null
      : null;
  const items = itemList
    .filter((it) => it.invoiceId === inv.id)
    .sort((a, b) => a.sortOrder - b.sortOrder);
  const payments = paymentList
    .filter((p) => p.invoiceId === inv.id)
    .sort((a, b) => b.paymentDate.localeCompare(a.paymentDate));
  const reminders = reminderList
    .filter((r) => r.invoiceId === inv.id)
    .sort((a, b) => b.sentAt.localeCompare(a.sentAt));
  const { computedStatus, balanceDue, daysOverdue } = computeInvoiceStatus(inv);

  return {
    ...inv,
    client,
    project,
    items,
    payments,
    reminders,
    computedStatus,
    balanceDue,
    daysOverdue,
  };
}

export async function getStudioSettings(): Promise<StudioSettings> {
  if (!isNeonConfigured()) {
    return readDemoStore().settings;
  }
  const db = getDb();
  const rows = await db
    .select()
    .from(studioSettingsTable)
    .where(eq(studioSettingsTable.id, 1));
  if (rows.length === 0) {
    const defaults = createInitialSeedData().settings;
    await db
      .insert(studioSettingsTable)
      .values({ ...defaults, updatedAt: new Date() })
      .onConflictDoNothing();
    return defaults;
  }
  const row = rows[0];
  return {
    ...row,
    updatedAt: toIsoString(row.updatedAt),
  };
}

export async function updateStudioSettings(
  patch: Partial<Omit<StudioSettings, "id" | "updatedAt">>
): Promise<StudioSettings> {
  if (!isNeonConfigured()) {
    const store = readDemoStore();
    store.settings = {
      ...store.settings,
      ...patch,
      updatedAt: new Date().toISOString(),
    };
    writeDemoStore(store);
    return store.settings;
  }
  const current = await getStudioSettings();
  const db = getDb();
  const updated = {
    ...current,
    ...patch,
    id: 1,
    updatedAt: new Date(),
  };
  await db
    .insert(studioSettingsTable)
    .values(updated)
    .onConflictDoUpdate({
      target: studioSettingsTable.id,
      set: updated,
    });
  return { ...updated, updatedAt: updated.updatedAt.toISOString() };
}

export async function listClients(): Promise<Client[]> {
  if (!isNeonConfigured()) {
    return [...readDemoStore().clients].sort((a, b) => b.id - a.id);
  }
  const db = getDb();
  const rows = await db
    .select()
    .from(clientsTable)
    .orderBy(desc(clientsTable.id));
  return rows.map((r) => ({
    ...r,
    status: r.status === "archived" ? "archived" : "active",
    createdAt: toIsoString(r.createdAt),
  }));
}

export async function createClient(input: {
  name: string;
  company?: string;
  email: string;
  phone?: string;
  whatsapp?: string;
  address?: string;
  gstin?: string;
  notes?: string;
}): Promise<Client> {
  const clean = {
    name: input.name.trim(),
    company: (input.company ?? "").trim(),
    email: input.email.trim(),
    phone: (input.phone ?? "").trim(),
    whatsapp: (input.whatsapp ?? input.phone ?? "").trim(),
    address: (input.address ?? "").trim(),
    gstin: (input.gstin ?? "").trim(),
    notes: (input.notes ?? "").trim(),
    status: "active" as const,
  };

  if (!isNeonConfigured()) {
    const store = readDemoStore();
    const created: Client = {
      id: nextDemoId(store.clients),
      ...clean,
      createdAt: new Date().toISOString(),
    };
    store.clients.push(created);
    writeDemoStore(store);
    return created;
  }

  const db = getDb();
  const [inserted] = await db.insert(clientsTable).values(clean).returning();
  return {
    ...inserted,
    status: inserted.status === "archived" ? "archived" : "active",
    createdAt: toIsoString(inserted.createdAt),
  };
}

export async function updateClient(
  id: number,
  patch: Partial<Omit<Client, "id" | "createdAt">>
): Promise<Client | null> {
  if (!isNeonConfigured()) {
    const store = readDemoStore();
    const idx = store.clients.findIndex((c) => c.id === id);
    if (idx === -1) return null;
    store.clients[idx] = { ...store.clients[idx], ...patch };
    writeDemoStore(store);
    return store.clients[idx];
  }
  const db = getDb();
  const [updated] = await db
    .update(clientsTable)
    .set(patch)
    .where(eq(clientsTable.id, id))
    .returning();
  if (!updated) return null;
  return {
    ...updated,
    status: updated.status === "archived" ? "archived" : "active",
    createdAt: toIsoString(updated.createdAt),
  };
}

export async function deleteClient(id: number): Promise<boolean> {
  if (!isNeonConfigured()) {
    const store = readDemoStore();
    const before = store.clients.length;
    store.clients = store.clients.filter((c) => c.id !== id);
    if (store.clients.length === before) return false;
    const removedInvoiceIds = new Set(
      store.invoices.filter((i) => i.clientId === id).map((i) => i.id)
    );
    store.projects = store.projects.filter((p) => p.clientId !== id);
    store.invoices = store.invoices.filter((i) => i.clientId !== id);
    store.invoiceItems = store.invoiceItems.filter(
      (it) => !removedInvoiceIds.has(it.invoiceId)
    );
    store.payments = store.payments.filter(
      (p) => !removedInvoiceIds.has(p.invoiceId)
    );
    store.reminderLogs = store.reminderLogs.filter((r) => r.clientId !== id);
    writeDemoStore(store);
    return true;
  }
  const db = getDb();
  const deleted = await db
    .delete(clientsTable)
    .where(eq(clientsTable.id, id))
    .returning({ id: clientsTable.id });
  return deleted.length > 0;
}

export async function listProjects(): Promise<Project[]> {
  if (!isNeonConfigured()) {
    return [...readDemoStore().projects].sort((a, b) => b.id - a.id);
  }
  const db = getDb();
  const rows = await db
    .select()
    .from(projectsTable)
    .orderBy(desc(projectsTable.id));
  return rows.map((r) => ({
    ...r,
    category: r.category as Project["category"],
    status: r.status as Project["status"],
    billingType: r.billingType as Project["billingType"],
    createdAt: toIsoString(r.createdAt),
  }));
}

export async function createProject(input: {
  clientId: number;
  title: string;
  category: ProjectCategory;
  status?: Project["status"];
  billingType?: Project["billingType"];
  budget?: number;
  hourlyRate?: number;
  hoursLogged?: number;
  startDate?: string;
  dueDate?: string;
  description?: string;
}): Promise<Project> {
  const clean = {
    clientId: Number(input.clientId),
    title: input.title.trim(),
    category: input.category,
    status: input.status ?? "active",
    billingType: input.billingType ?? "fixed",
    budget: Number(input.budget) || 0,
    hourlyRate: Number(input.hourlyRate) || 0,
    hoursLogged: Number(input.hoursLogged) || 0,
    startDate: input.startDate || new Date().toISOString().slice(0, 10),
    dueDate: input.dueDate ?? "",
    description: (input.description ?? "").trim(),
  };

  if (!isNeonConfigured()) {
    const store = readDemoStore();
    const created: Project = {
      id: nextDemoId(store.projects),
      ...clean,
      createdAt: new Date().toISOString(),
    };
    store.projects.push(created);
    writeDemoStore(store);
    return created;
  }

  const db = getDb();
  const [inserted] = await db.insert(projectsTable).values(clean).returning();
  return {
    ...inserted,
    category: inserted.category as Project["category"],
    status: inserted.status as Project["status"],
    billingType: inserted.billingType as Project["billingType"],
    createdAt: toIsoString(inserted.createdAt),
  };
}

export async function updateProject(
  id: number,
  patch: Partial<Omit<Project, "id" | "createdAt">>
): Promise<Project | null> {
  if (!isNeonConfigured()) {
    const store = readDemoStore();
    const idx = store.projects.findIndex((p) => p.id === id);
    if (idx === -1) return null;
    store.projects[idx] = { ...store.projects[idx], ...patch };
    writeDemoStore(store);
    return store.projects[idx];
  }
  const db = getDb();
  const [updated] = await db
    .update(projectsTable)
    .set(patch)
    .where(eq(projectsTable.id, id))
    .returning();
  if (!updated) return null;
  return {
    ...updated,
    category: updated.category as Project["category"],
    status: updated.status as Project["status"],
    billingType: updated.billingType as Project["billingType"],
    createdAt: toIsoString(updated.createdAt),
  };
}

export async function deleteProject(id: number): Promise<boolean> {
  if (!isNeonConfigured()) {
    const store = readDemoStore();
    const before = store.projects.length;
    store.projects = store.projects.filter((p) => p.id !== id);
    if (store.projects.length === before) return false;
    store.invoices = store.invoices.map((inv) =>
      inv.projectId === id ? { ...inv, projectId: null } : inv
    );
    writeDemoStore(store);
    return true;
  }
  const db = getDb();
  const deleted = await db
    .delete(projectsTable)
    .where(eq(projectsTable.id, id))
    .returning({ id: projectsTable.id });
  return deleted.length > 0;
}

async function fetchAllCoreData(): Promise<{
  settings: StudioSettings;
  clients: Client[];
  projects: Project[];
  invoices: Invoice[];
  invoiceItems: InvoiceItem[];
  payments: Payment[];
  reminderLogs: ReminderLog[];
}> {
  if (!isNeonConfigured()) {
    return readDemoStore();
  }
  const db = getDb();
  const [
    settings,
    clientRows,
    projectRows,
    invoiceRows,
    itemRows,
    paymentRows,
    reminderRows,
  ] = await Promise.all([
    getStudioSettings(),
    db.select().from(clientsTable).orderBy(desc(clientsTable.id)),
    db.select().from(projectsTable).orderBy(desc(projectsTable.id)),
    db.select().from(invoicesTable).orderBy(desc(invoicesTable.id)),
    db.select().from(invoiceItemsTable).orderBy(asc(invoiceItemsTable.sortOrder)),
    db.select().from(paymentsTable).orderBy(desc(paymentsTable.id)),
    db.select().from(reminderLogsTable).orderBy(desc(reminderLogsTable.id)),
  ]);

  return {
    settings,
    clients: clientRows.map((r) => ({
      ...r,
      status: r.status === "archived" ? "archived" : "active",
      createdAt: toIsoString(r.createdAt),
    })),
    projects: projectRows.map((r) => ({
      ...r,
      category: r.category as Project["category"],
      status: r.status as Project["status"],
      billingType: r.billingType as Project["billingType"],
      createdAt: toIsoString(r.createdAt),
    })),
    invoices: invoiceRows.map((r) => ({
      ...r,
      status: r.status as InvoiceStatus,
      discountType: r.discountType as DiscountType,
      createdAt: toIsoString(r.createdAt),
    })),
    invoiceItems: itemRows.map((r) => ({
      ...r,
      category: r.category as ProjectCategory,
    })),
    payments: paymentRows.map((r) => ({
      ...r,
      method: r.method as PaymentMethod,
      createdAt: toIsoString(r.createdAt),
    })),
    reminderLogs: reminderRows.map((r) => ({
      ...r,
      channel: r.channel as ReminderLog["channel"],
      status: r.status as ReminderLog["status"],
      sentAt: toIsoString(r.sentAt),
    })),
  };
}

export async function listInvoices(): Promise<InvoiceWithRelations[]> {
  const data = await fetchAllCoreData();
  return data.invoices.map((inv) =>
    enrichInvoice(
      inv,
      data.clients,
      data.projects,
      data.invoiceItems,
      data.payments,
      data.reminderLogs
    )
  );
}

export async function getInvoiceById(
  id: number
): Promise<InvoiceWithRelations | null> {
  const list = await listInvoices();
  return list.find((inv) => inv.id === id) ?? null;
}

export async function getInvoiceByShareToken(
  token: string
): Promise<InvoiceWithRelations | null> {
  const list = await listInvoices();
  return list.find((inv) => inv.shareToken === token) ?? null;
}

export async function getNextInvoiceNumber(): Promise<string> {
  const [settings, existing] = await Promise.all([
    getStudioSettings(),
    listInvoices(),
  ]);
  const year = new Date().getFullYear();
  const prefix = `${settings.invoicePrefix || "GS"}-${year}-`;
  let maxSeq = 0;
  for (const inv of existing) {
    if (inv.invoiceNumber.startsWith(prefix)) {
      const suffix = parseInt(inv.invoiceNumber.slice(prefix.length), 10);
      if (!Number.isNaN(suffix)) maxSeq = Math.max(maxSeq, suffix);
    }
  }
  return `${prefix}${String(maxSeq + 1).padStart(3, "0")}`;
}

export interface CreateInvoiceInput {
  invoiceNumber?: string;
  clientId: number;
  projectId?: number | null;
  issueDate: string;
  dueDate: string;
  status?: InvoiceStatus;
  currency?: string;
  discountType?: DiscountType;
  discountValue?: number;
  taxRate?: number;
  taxLabel?: string;
  notes?: string;
  terms?: string;
  includePaytmQr?: boolean;
  upiId?: string;
  items: Array<{
    description: string;
    category: ProjectCategory;
    quantity: number;
    unitPrice: number;
  }>;
}

export async function createInvoice(
  input: CreateInvoiceInput
): Promise<InvoiceWithRelations> {
  const settings = await getStudioSettings();
  const invoiceNumber =
    input.invoiceNumber?.trim() || (await getNextInvoiceNumber());
  const discountType: DiscountType = input.discountType ?? "percentage";
  const discountValue = Number(input.discountValue) || 0;
  const taxRate =
    input.taxRate !== undefined ? Number(input.taxRate) : settings.defaultTaxRate;

  const totals = calculateInvoiceTotals({
    items: input.items,
    discountType,
    discountValue,
    taxRate,
  });

  const shareToken = `gs-${crypto.randomBytes(6).toString("hex")}`;
  const cleanInvoice = {
    invoiceNumber,
    clientId: Number(input.clientId),
    projectId: input.projectId ? Number(input.projectId) : null,
    issueDate: input.issueDate,
    dueDate: input.dueDate,
    status: (input.status ?? "sent") as InvoiceStatus,
    currency: input.currency || settings.defaultCurrency || "INR",
    subtotal: totals.subtotal,
    discountType,
    discountValue,
    discountAmount: totals.discountAmount,
    taxRate,
    taxLabel: input.taxLabel?.trim() || settings.defaultTaxLabel || "GST",
    taxAmount: totals.taxAmount,
    totalAmount: totals.totalAmount,
    amountPaid: 0,
    notes: (input.notes ?? "").trim(),
    terms:
      (input.terms ?? "").trim() ||
      `Payment due within ${settings.paymentTermsDays} days. Instant payment supported via Paytm QR / UPI.`,
    includePaytmQr: input.includePaytmQr ?? true,
    upiId: input.upiId?.trim() || settings.upiId,
    shareToken,
    paidAt: "",
    lastReminderAt: "",
    reminderCount: 0,
  };

  if (!isNeonConfigured()) {
    const store = readDemoStore();
    const newId = nextDemoId(store.invoices);
    const createdInv: Invoice = {
      id: newId,
      ...cleanInvoice,
      createdAt: new Date().toISOString(),
    };
    store.invoices.push(createdInv);
    let itemId = nextDemoId(store.invoiceItems);
    input.items.forEach((item, idx) => {
      store.invoiceItems.push({
        id: itemId++,
        invoiceId: newId,
        description: item.description.trim(),
        category: item.category,
        quantity: Number(item.quantity) || 1,
        unitPrice: Number(item.unitPrice) || 0,
        amount: totals.lineAmounts[idx],
        sortOrder: idx,
      });
    });
    writeDemoStore(store);
    return (await getInvoiceById(newId))!;
  }

  const db = getDb();
  const [inserted] = await db
    .insert(invoicesTable)
    .values(cleanInvoice)
    .returning();

  if (input.items.length > 0) {
    await db.insert(invoiceItemsTable).values(
      input.items.map((item, idx) => ({
        invoiceId: inserted.id,
        description: item.description.trim(),
        category: item.category,
        quantity: Number(item.quantity) || 1,
        unitPrice: Number(item.unitPrice) || 0,
        amount: totals.lineAmounts[idx],
        sortOrder: idx,
      }))
    );
  }

  return (await getInvoiceById(inserted.id))!;
}

export async function updateInvoice(
  id: number,
  input: Partial<CreateInvoiceInput> & { amountPaid?: number; paidAt?: string }
): Promise<InvoiceWithRelations | null> {
  const existing = await getInvoiceById(id);
  if (!existing) return null;

  const itemsToUse = input.items ?? existing.items;
  const discountType = input.discountType ?? existing.discountType;
  const discountValue =
    input.discountValue !== undefined
      ? Number(input.discountValue)
      : existing.discountValue;
  const taxRate =
    input.taxRate !== undefined ? Number(input.taxRate) : existing.taxRate;

  const totals = calculateInvoiceTotals({
    items: itemsToUse,
    discountType,
    discountValue,
    taxRate,
  });

  const amountPaid =
    input.amountPaid !== undefined
      ? roundCurrency(input.amountPaid)
      : existing.amountPaid;
  let nextStatus = input.status ?? existing.status;
  let paidAt = input.paidAt ?? existing.paidAt;

  if (amountPaid >= totals.totalAmount && totals.totalAmount > 0) {
    nextStatus = "paid";
    if (!paidAt) paidAt = new Date().toISOString().slice(0, 10);
  } else if (
    amountPaid > 0 &&
    amountPaid < totals.totalAmount &&
    nextStatus !== "cancelled" &&
    nextStatus !== "draft"
  ) {
    nextStatus = "partially_paid";
  }

  const patch = {
    invoiceNumber: input.invoiceNumber?.trim() || existing.invoiceNumber,
    clientId: input.clientId ? Number(input.clientId) : existing.clientId,
    projectId:
      input.projectId !== undefined ? input.projectId : existing.projectId,
    issueDate: input.issueDate ?? existing.issueDate,
    dueDate: input.dueDate ?? existing.dueDate,
    status: nextStatus,
    currency: input.currency ?? existing.currency,
    subtotal: totals.subtotal,
    discountType,
    discountValue,
    discountAmount: totals.discountAmount,
    taxRate,
    taxLabel: input.taxLabel?.trim() || existing.taxLabel,
    taxAmount: totals.taxAmount,
    totalAmount: totals.totalAmount,
    amountPaid,
    notes: input.notes !== undefined ? input.notes.trim() : existing.notes,
    terms: input.terms !== undefined ? input.terms.trim() : existing.terms,
    includePaytmQr:
      input.includePaytmQr !== undefined
        ? input.includePaytmQr
        : existing.includePaytmQr,
    upiId: input.upiId !== undefined ? input.upiId.trim() : existing.upiId,
    paidAt,
  };

  if (!isNeonConfigured()) {
    const store = readDemoStore();
    const idx = store.invoices.findIndex((inv) => inv.id === id);
    if (idx === -1) return null;
    store.invoices[idx] = { ...store.invoices[idx], ...patch };
    if (input.items) {
      store.invoiceItems = store.invoiceItems.filter((it) => it.invoiceId !== id);
      let itemId = nextDemoId(store.invoiceItems);
      input.items.forEach((item, orderIdx) => {
        store.invoiceItems.push({
          id: itemId++,
          invoiceId: id,
          description: item.description.trim(),
          category: item.category,
          quantity: Number(item.quantity) || 1,
          unitPrice: Number(item.unitPrice) || 0,
          amount: totals.lineAmounts[orderIdx],
          sortOrder: orderIdx,
        });
      });
    }
    writeDemoStore(store);
    return getInvoiceById(id);
  }

  const db = getDb();
  await db.update(invoicesTable).set(patch).where(eq(invoicesTable.id, id));
  if (input.items) {
    await db
      .delete(invoiceItemsTable)
      .where(eq(invoiceItemsTable.invoiceId, id));
    if (input.items.length > 0) {
      await db.insert(invoiceItemsTable).values(
        input.items.map((item, orderIdx) => ({
          invoiceId: id,
          description: item.description.trim(),
          category: item.category,
          quantity: Number(item.quantity) || 1,
          unitPrice: Number(item.unitPrice) || 0,
          amount: totals.lineAmounts[orderIdx],
          sortOrder: orderIdx,
        }))
      );
    }
  }
  return getInvoiceById(id);
}

export async function deleteInvoice(id: number): Promise<boolean> {
  if (!isNeonConfigured()) {
    const store = readDemoStore();
    const before = store.invoices.length;
    store.invoices = store.invoices.filter((i) => i.id !== id);
    if (store.invoices.length === before) return false;
    store.invoiceItems = store.invoiceItems.filter((it) => it.invoiceId !== id);
    store.payments = store.payments.filter((p) => p.invoiceId !== id);
    store.reminderLogs = store.reminderLogs.filter((r) => r.invoiceId !== id);
    writeDemoStore(store);
    return true;
  }
  const db = getDb();
  const deleted = await db
    .delete(invoicesTable)
    .where(eq(invoicesTable.id, id))
    .returning({ id: invoicesTable.id });
  return deleted.length > 0;
}

export async function recordInvoicePayment(input: {
  invoiceId: number;
  amount: number;
  paymentDate?: string;
  method?: PaymentMethod;
  referenceId?: string;
  notes?: string;
}): Promise<InvoiceWithRelations | null> {
  const existing = await getInvoiceById(input.invoiceId);
  if (!existing) return null;

  const paymentAmount = roundCurrency(Math.max(0, Number(input.amount) || 0));
  if (paymentAmount <= 0) {
    throw new Error("Payment amount must be greater than zero.");
  }

  const paymentDate =
    input.paymentDate || new Date().toISOString().slice(0, 10);
  const newPaidTotal = roundCurrency(
    Math.min(existing.totalAmount, existing.amountPaid + paymentAmount)
  );
  const isPaidInFull = newPaidTotal >= existing.totalAmount;

  if (!isNeonConfigured()) {
    const store = readDemoStore();
    store.payments.push({
      id: nextDemoId(store.payments),
      invoiceId: input.invoiceId,
      amount: paymentAmount,
      paymentDate,
      method: input.method ?? "paytm_qr",
      referenceId: (input.referenceId ?? "").trim(),
      notes: (input.notes ?? "").trim(),
      createdAt: new Date().toISOString(),
    });
    const invIdx = store.invoices.findIndex((i) => i.id === input.invoiceId);
    if (invIdx !== -1) {
      store.invoices[invIdx] = {
        ...store.invoices[invIdx],
        amountPaid: newPaidTotal,
        status: isPaidInFull ? "paid" : "partially_paid",
        paidAt: isPaidInFull ? paymentDate : store.invoices[invIdx].paidAt,
      };
    }
    writeDemoStore(store);
    return getInvoiceById(input.invoiceId);
  }

  const db = getDb();
  await db.insert(paymentsTable).values({
    invoiceId: input.invoiceId,
    amount: paymentAmount,
    paymentDate,
    method: input.method ?? "paytm_qr",
    referenceId: (input.referenceId ?? "").trim(),
    notes: (input.notes ?? "").trim(),
  });
  await db
    .update(invoicesTable)
    .set({
      amountPaid: newPaidTotal,
      status: isPaidInFull ? "paid" : "partially_paid",
      paidAt: isPaidInFull ? paymentDate : existing.paidAt,
    })
    .where(eq(invoicesTable.id, input.invoiceId));

  return getInvoiceById(input.invoiceId);
}

export async function listReminderLogs(): Promise<
  Array<
    ReminderLog & {
      invoiceNumber: string;
      clientName: string;
      clientCompany: string;
    }
  >
> {
  const data = await fetchAllCoreData();
  return data.reminderLogs
    .map((log) => {
      const inv = data.invoices.find((i) => i.id === log.invoiceId);
      const client = data.clients.find((c) => c.id === log.clientId);
      return {
        ...log,
        invoiceNumber: inv?.invoiceNumber ?? `#${log.invoiceId}`,
        clientName: client?.name ?? "Unknown Client",
        clientCompany: client?.company ?? "",
      };
    })
    .sort((a, b) => b.sentAt.localeCompare(a.sentAt));
}

export async function appendReminderLog(input: {
  invoiceId: number;
  clientId: number;
  channel: ReminderLog["channel"];
  recipient: string;
  subject: string;
  message: string;
  status: ReminderLog["status"];
  errorMessage?: string;
}): Promise<ReminderLog> {
  const nowIso = new Date().toISOString();
  const todayDate = nowIso.slice(0, 10);

  if (!isNeonConfigured()) {
    const store = readDemoStore();
    const created: ReminderLog = {
      id: nextDemoId(store.reminderLogs),
      invoiceId: input.invoiceId,
      clientId: input.clientId,
      channel: input.channel,
      recipient: input.recipient,
      subject: input.subject,
      message: input.message,
      status: input.status,
      errorMessage: input.errorMessage ?? "",
      sentAt: nowIso,
    };
    store.reminderLogs.push(created);
    const invIdx = store.invoices.findIndex((i) => i.id === input.invoiceId);
    if (invIdx !== -1 && input.status !== "failed") {
      store.invoices[invIdx] = {
        ...store.invoices[invIdx],
        lastReminderAt: todayDate,
        reminderCount: store.invoices[invIdx].reminderCount + 1,
      };
    }
    writeDemoStore(store);
    return created;
  }

  const db = getDb();
  const [inserted] = await db
    .insert(reminderLogsTable)
    .values({
      invoiceId: input.invoiceId,
      clientId: input.clientId,
      channel: input.channel,
      recipient: input.recipient,
      subject: input.subject,
      message: input.message,
      status: input.status,
      errorMessage: input.errorMessage ?? "",
    })
    .returning();

  if (input.status !== "failed") {
    const [inv] = await db
      .select({ reminderCount: invoicesTable.reminderCount })
      .from(invoicesTable)
      .where(eq(invoicesTable.id, input.invoiceId));
    await db
      .update(invoicesTable)
      .set({
        lastReminderAt: todayDate,
        reminderCount: (inv?.reminderCount ?? 0) + 1,
      })
      .where(eq(invoicesTable.id, input.invoiceId));
  }

  return {
    ...inserted,
    channel: inserted.channel as ReminderLog["channel"],
    status: inserted.status as ReminderLog["status"],
    sentAt: toIsoString(inserted.sentAt),
  };
}

export async function getDashboardSummary(): Promise<DashboardSummary> {
  const data = await fetchAllCoreData();
  const enriched = data.invoices.map((inv) =>
    enrichInvoice(
      inv,
      data.clients,
      data.projects,
      data.invoiceItems,
      data.payments,
      data.reminderLogs
    )
  );

  const now = new Date();
  const currentMonth = now.toISOString().slice(0, 7);
  const currentMonthLabel = now.toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });

  const monthlyCollected = roundCurrency(
    data.payments
      .filter((p) => p.paymentDate.startsWith(currentMonth))
      .reduce((sum, p) => sum + p.amount, 0)
  );

  const monthlyInvoiced = roundCurrency(
    enriched
      .filter(
        (inv) =>
          inv.computedStatus !== "cancelled" &&
          inv.computedStatus !== "draft" &&
          inv.issueDate.startsWith(currentMonth)
      )
      .reduce((sum, inv) => sum + inv.totalAmount, 0)
  );

  const totalPending = roundCurrency(
    enriched
      .filter(
        (inv) =>
          inv.computedStatus !== "cancelled" &&
          inv.computedStatus !== "draft" &&
          inv.balanceDue > 0
      )
      .reduce((sum, inv) => sum + inv.balanceDue, 0)
  );

  const overdueInvoices = enriched
    .filter((inv) => inv.computedStatus === "overdue")
    .sort((a, b) => b.daysOverdue - a.daysOverdue);

  const totalOverdue = roundCurrency(
    overdueInvoices.reduce((sum, inv) => sum + inv.balanceDue, 0)
  );

  // Build 6-month series
  const monthlySeries: DashboardSummary["monthlySeries"] = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
    const ym = d.toISOString().slice(0, 7);
    const label = d.toLocaleDateString("en-IN", { month: "short" });
    const invoiced = roundCurrency(
      enriched
        .filter(
          (inv) =>
            inv.computedStatus !== "cancelled" &&
            inv.computedStatus !== "draft" &&
            inv.issueDate.startsWith(ym)
        )
        .reduce((sum, inv) => sum + inv.totalAmount, 0)
    );
    const collected = roundCurrency(
      data.payments
        .filter((p) => p.paymentDate.startsWith(ym))
        .reduce((sum, p) => sum + p.amount, 0)
    );
    monthlySeries.push({ month: ym, label, invoiced, collected });
  }

  // Category breakdown (across all non-cancelled, non-draft items)
  const categories: Array<{
    category: ProjectCategory;
    label: string;
  }> = [
    { category: "web_development", label: "Web Development" },
    { category: "app_development", label: "App Development" },
    { category: "graphic_design", label: "Graphic Design" },
  ];

  const categoryBreakdown = categories.map((cat) => {
    const projectCount = data.projects.filter(
      (p) => p.category === cat.category
    ).length;

    let invoiced = 0;
    let collected = 0;

    for (const inv of enriched) {
      if (
        inv.computedStatus === "cancelled" ||
        inv.computedStatus === "draft"
      ) {
        continue;
      }
      const catItemsTotal = inv.items
        .filter((it) => it.category === cat.category)
        .reduce((s, it) => s + it.amount, 0);
      if (catItemsTotal <= 0 || inv.subtotal <= 0) continue;
      const ratio = catItemsTotal / inv.subtotal;
      invoiced += inv.totalAmount * ratio;
      collected += inv.amountPaid * ratio;
    }

    return {
      category: cat.category,
      label: cat.label,
      invoiced: roundCurrency(invoiced),
      collected: roundCurrency(collected),
      projectCount,
    };
  });

  const activeProjects = data.projects
    .filter((p) => p.status === "active" || p.status === "in_review")
    .map((p) => {
      const client = data.clients.find((c) => c.id === p.clientId);
      return {
        ...p,
        clientName: client?.name ?? "Unknown",
        clientCompany: client?.company ?? "",
      };
    });

  return {
    storageMode: isNeonConfigured() ? "neon" : "demo",
    currency: data.settings.defaultCurrency || "INR",
    currentMonthLabel,
    monthlyCollected,
    monthlyInvoiced,
    totalPending,
    totalOverdue,
    overdueCount: overdueInvoices.length,
    activeProjectsCount: activeProjects.length,
    totalClientsCount: data.clients.filter((c) => c.status === "active").length,
    monthlySeries,
    categoryBreakdown,
    overdueInvoices,
    recentInvoices: enriched.slice(0, 6),
    activeProjects: activeProjects.slice(0, 5),
  };
}

export async function getMonthlyClientReport(params: {
  month?: string; // YYYY-MM or "all"
  clientId?: number | null;
  category?: ProjectCategory | "all";
}): Promise<{
  month: string;
  currency: string;
  rows: ClientMonthlyReportRow[];
  totals: {
    invoicedTotal: number;
    collectedTotal: number;
    pendingBalance: number;
    discountTotal: number;
    taxTotal: number;
  };
}> {
  const data = await fetchAllCoreData();
  const enriched = data.invoices.map((inv) =>
    enrichInvoice(
      inv,
      data.clients,
      data.projects,
      data.invoiceItems,
      data.payments,
      data.reminderLogs
    )
  );

  const month = params.month || new Date().toISOString().slice(0, 7);

  const filteredInvoices = enriched.filter((inv) => {
    if (inv.computedStatus === "cancelled" || inv.computedStatus === "draft") {
      return false;
    }
    if (month !== "all" && !inv.issueDate.startsWith(month)) {
      return false;
    }
    if (params.clientId && inv.clientId !== params.clientId) {
      return false;
    }
    if (params.category && params.category !== "all") {
      const hasCat =
        inv.project?.category === params.category ||
        inv.items.some((it) => it.category === params.category);
      if (!hasCat) return false;
    }
    return true;
  });

  const rows: ClientMonthlyReportRow[] = [];

  for (const client of data.clients) {
    if (params.clientId && client.id !== params.clientId) continue;
    const clientInvoices = filteredInvoices.filter(
      (inv) => inv.clientId === client.id
    );
    const clientProjects = data.projects.filter(
      (p) =>
        p.clientId === client.id &&
        (!params.category ||
          params.category === "all" ||
          p.category === params.category)
    );

    if (clientInvoices.length === 0 && month !== "all") {
      continue;
    }
    if (clientInvoices.length === 0 && clientProjects.length === 0) {
      continue;
    }

    const categoriesSet = new Set<ProjectCategory>();
    clientProjects.forEach((p) => categoriesSet.add(p.category));
    clientInvoices.forEach((inv) =>
      inv.items.forEach((it) => categoriesSet.add(it.category))
    );

    const subtotal = roundCurrency(
      clientInvoices.reduce((s, i) => s + i.subtotal, 0)
    );
    const discountTotal = roundCurrency(
      clientInvoices.reduce((s, i) => s + i.discountAmount, 0)
    );
    const taxTotal = roundCurrency(
      clientInvoices.reduce((s, i) => s + i.taxAmount, 0)
    );
    const invoicedTotal = roundCurrency(
      clientInvoices.reduce((s, i) => s + i.totalAmount, 0)
    );
    const collectedTotal = roundCurrency(
      clientInvoices.reduce((s, i) => s + i.amountPaid, 0)
    );
    const pendingBalance = roundCurrency(
      clientInvoices.reduce((s, i) => s + i.balanceDue, 0)
    );

    rows.push({
      clientId: client.id,
      clientName: client.name,
      company: client.company,
      email: client.email,
      projectCount: clientProjects.length,
      projectTitles: clientProjects.map((p) => p.title),
      categories: Array.from(categoriesSet),
      invoiceCount: clientInvoices.length,
      subtotal,
      discountTotal,
      taxTotal,
      invoicedTotal,
      collectedTotal,
      pendingBalance,
      invoices: clientInvoices.map((inv) => ({
        id: inv.id,
        invoiceNumber: inv.invoiceNumber,
        issueDate: inv.issueDate,
        dueDate: inv.dueDate,
        status: inv.computedStatus,
        totalAmount: inv.totalAmount,
        amountPaid: inv.amountPaid,
        balanceDue: inv.balanceDue,
        projectTitle: inv.project?.title ?? "General Studio Work",
      })),
    });
  }

  rows.sort((a, b) => b.invoicedTotal - a.invoicedTotal);

  const totals = {
    invoicedTotal: roundCurrency(
      rows.reduce((s, r) => s + r.invoicedTotal, 0)
    ),
    collectedTotal: roundCurrency(
      rows.reduce((s, r) => s + r.collectedTotal, 0)
    ),
    pendingBalance: roundCurrency(
      rows.reduce((s, r) => s + r.pendingBalance, 0)
    ),
    discountTotal: roundCurrency(
      rows.reduce((s, r) => s + r.discountTotal, 0)
    ),
    taxTotal: roundCurrency(rows.reduce((s, r) => s + r.taxTotal, 0)),
  };

  return {
    month,
    currency: data.settings.defaultCurrency || "INR",
    rows,
    totals,
  };
}
