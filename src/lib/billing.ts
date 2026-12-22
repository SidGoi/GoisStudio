import type {
  DiscountType,
  Invoice,
  InvoiceItem,
  InvoiceStatus,
  ProjectCategory,
  ProjectStatus,
} from "./types";

export const PROJECT_CATEGORY_META: Record<
  ProjectCategory,
  { label: string; shortLabel: string; color: string; bg: string }
> = {
  web_development: {
    label: "Web Development",
    shortLabel: "Web Dev",
    color: "text-indigo-700",
    bg: "bg-indigo-50 border-indigo-200",
  },
  app_development: {
    label: "App Development",
    shortLabel: "App Dev",
    color: "text-emerald-700",
    bg: "bg-emerald-50 border-emerald-200",
  },
  graphic_design: {
    label: "Graphic Design",
    shortLabel: "Design",
    color: "text-amber-700",
    bg: "bg-amber-50 border-amber-200",
  },
};

export const PROJECT_STATUS_META: Record<
  ProjectStatus,
  { label: string; badgeClass: string }
> = {
  active: {
    label: "Active",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  in_review: {
    label: "In Review",
    badgeClass: "bg-sky-50 text-sky-700 border-sky-200",
  },
  completed: {
    label: "Completed",
    badgeClass: "bg-slate-100 text-slate-700 border-slate-200",
  },
  on_hold: {
    label: "On Hold",
    badgeClass: "bg-amber-50 text-amber-700 border-amber-200",
  },
};

export const INVOICE_STATUS_META: Record<
  InvoiceStatus,
  { label: string; badgeClass: string }
> = {
  draft: {
    label: "Draft",
    badgeClass: "bg-slate-100 text-slate-700 border-slate-200",
  },
  sent: {
    label: "Sent",
    badgeClass: "bg-sky-50 text-sky-700 border-sky-200",
  },
  partially_paid: {
    label: "Partial",
    badgeClass: "bg-amber-50 text-amber-700 border-amber-200",
  },
  paid: {
    label: "Paid",
    badgeClass: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  overdue: {
    label: "Overdue",
    badgeClass: "bg-rose-50 text-rose-700 border-rose-200",
  },
  cancelled: {
    label: "Cancelled",
    badgeClass: "bg-zinc-100 text-zinc-500 border-zinc-200",
  },
};

export function roundCurrency(value: number): number {
  return Math.round((Number(value) + Number.EPSILON) * 100) / 100;
}

export function calculateInvoiceTotals(params: {
  items: Array<Pick<InvoiceItem, "quantity" | "unitPrice">>;
  discountType: DiscountType;
  discountValue: number;
  taxRate: number;
}): {
  lineAmounts: number[];
  subtotal: number;
  discountAmount: number;
  taxableAmount: number;
  taxAmount: number;
  totalAmount: number;
} {
  const lineAmounts = params.items.map((item) =>
    roundCurrency(Math.max(0, Number(item.quantity) || 0) * Math.max(0, Number(item.unitPrice) || 0))
  );
  const subtotal = roundCurrency(lineAmounts.reduce((sum, amt) => sum + amt, 0));

  const rawDiscount = Math.max(0, Number(params.discountValue) || 0);
  const discountAmount =
    params.discountType === "percentage"
      ? roundCurrency(Math.min(subtotal, (subtotal * Math.min(rawDiscount, 100)) / 100))
      : roundCurrency(Math.min(subtotal, rawDiscount));

  const taxableAmount = roundCurrency(Math.max(0, subtotal - discountAmount));
  const safeTaxRate = Math.max(0, Number(params.taxRate) || 0);
  const taxAmount = roundCurrency((taxableAmount * safeTaxRate) / 100);
  const totalAmount = roundCurrency(taxableAmount + taxAmount);

  return {
    lineAmounts,
    subtotal,
    discountAmount,
    taxableAmount,
    taxAmount,
    totalAmount,
  };
}

export function computeInvoiceStatus(
  invoice: Pick<Invoice, "status" | "dueDate" | "totalAmount" | "amountPaid">,
  todayIso = new Date().toISOString().slice(0, 10)
): { computedStatus: InvoiceStatus; balanceDue: number; daysOverdue: number } {
  const total = roundCurrency(invoice.totalAmount);
  const paid = roundCurrency(invoice.amountPaid);
  const balanceDue = roundCurrency(Math.max(0, total - paid));

  if (invoice.status === "cancelled" || invoice.status === "draft") {
    return {
      computedStatus: invoice.status,
      balanceDue: invoice.status === "cancelled" ? 0 : balanceDue,
      daysOverdue: 0,
    };
  }

  if (balanceDue <= 0 && total > 0) {
    return { computedStatus: "paid", balanceDue: 0, daysOverdue: 0 };
  }

  if (invoice.dueDate && invoice.dueDate < todayIso && balanceDue > 0) {
    const dueMs = new Date(`${invoice.dueDate}T00:00:00Z`).getTime();
    const todayMs = new Date(`${todayIso}T00:00:00Z`).getTime();
    const daysOverdue = Math.max(1, Math.floor((todayMs - dueMs) / 86_400_000));
    return { computedStatus: "overdue", balanceDue, daysOverdue };
  }

  if (paid > 0 && balanceDue > 0) {
    return { computedStatus: "partially_paid", balanceDue, daysOverdue: 0 };
  }

  return {
    computedStatus: invoice.status === "paid" ? "paid" : "sent",
    balanceDue,
    daysOverdue: 0,
  };
}

export function formatMoney(amount: number, currency = "INR"): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  const locale = currency === "INR" ? "en-IN" : "en-US";
  try {
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
      minimumFractionDigits: safeAmount % 1 === 0 ? 0 : 2,
    }).format(safeAmount);
  } catch {
    return `${currency} ${safeAmount.toFixed(2)}`;
  }
}

export function formatDateShort(isoDate: string): string {
  if (!isoDate) return "—";
  const parsed = new Date(
    isoDate.includes("T") ? isoDate : `${isoDate}T00:00:00`
  );
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function buildUpiPaymentUri(params: {
  upiId: string;
  payeeName: string;
  amount: number;
  currency?: string;
  invoiceNumber: string;
}): string {
  const upiId = params.upiId.trim();
  const payeeName = params.payeeName.trim() || "Gois Studio";
  const search = new URLSearchParams({
    pa: upiId,
    pn: payeeName,
    cu: params.currency || "INR",
    tn: `Invoice ${params.invoiceNumber} - ${payeeName}`,
  });
  if (params.amount > 0) {
    search.set("am", roundCurrency(params.amount).toFixed(2));
  }
  return `upi://pay?${search.toString()}`;
}

export function buildPaytmDeepLink(upiUri: string): string {
  return upiUri.replace(/^upi:\/\/pay\?/, "paytmmp://pay?");
}

export function renderReminderTemplate(
  template: string,
  vars: Record<string, string | number>
): string {
  return template.replace(/\{\{(\w+)\}\}/g, (_, key: string) =>
    vars[key] !== undefined ? String(vars[key]) : ""
  );
}

export function buildWhatsAppLink(phone: string, message: string): string {
  const digits = phone.replace(/[^\d]/g, "");
  const normalized =
    digits.length === 10 ? `91${digits}` : digits;
  const encoded = encodeURIComponent(message);
  return normalized
    ? `https://wa.me/${normalized}?text=${encoded}`
    : `https://wa.me/?text=${encoded}`;
}
