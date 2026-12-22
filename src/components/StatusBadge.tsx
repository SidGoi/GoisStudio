"use client";

import {
  INVOICE_STATUS_META,
  PROJECT_CATEGORY_META,
  PROJECT_STATUS_META,
} from "@/lib/billing";
import type {
  InvoiceStatus,
  ProjectCategory,
  ProjectStatus,
} from "@/lib/types";

export function CategoryBadge({ category }: { category: ProjectCategory }) {
  const meta = PROJECT_CATEGORY_META[category] ?? PROJECT_CATEGORY_META.web_development;
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${meta.bg} ${meta.color}`}
    >
      {meta.label}
    </span>
  );
}

export function ProjectStatusBadge({ status }: { status: ProjectStatus }) {
  const meta = PROJECT_STATUS_META[status] ?? PROJECT_STATUS_META.active;
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${meta.badgeClass}`}
    >
      {meta.label}
    </span>
  );
}

export function InvoiceStatusBadge({ status }: { status: InvoiceStatus }) {
  const meta = INVOICE_STATUS_META[status] ?? INVOICE_STATUS_META.sent;
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${meta.badgeClass}`}
    >
      {meta.label}
    </span>
  );
}
