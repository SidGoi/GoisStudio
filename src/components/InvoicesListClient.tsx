"use client";

import Link from "next/link";
import { useState } from "react";
import {
  Check,
  Copy,
  Eye,
  Plus,
  Search,
  Send,
  Trash2,
} from "lucide-react";
import { formatDateShort, formatMoney } from "@/lib/billing";
import type { InvoiceStatus, InvoiceWithRelations } from "@/lib/types";
import { InvoiceStatusBadge } from "./StatusBadge";

const STATUS_FILTERS: Array<{ value: InvoiceStatus | "all"; label: string }> = [
  { value: "all", label: "All" },
  { value: "overdue", label: "Overdue" },
  { value: "sent", label: "Sent" },
  { value: "partially_paid", label: "Partial" },
  { value: "paid", label: "Paid" },
  { value: "draft", label: "Draft" },
];

export function InvoicesListClient({
  initialInvoices,
}: {
  initialInvoices: InvoiceWithRelations[];
}) {
  const [invoices, setInvoices] =
    useState<InvoiceWithRelations[]>(initialInvoices);
  const [statusFilter, setStatusFilter] = useState<InvoiceStatus | "all">(
    "all"
  );
  const [query, setQuery] = useState("");
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [remindingId, setRemindingId] = useState<number | null>(null);

  const filtered = invoices.filter((inv) => {
    if (statusFilter !== "all" && inv.computedStatus !== statusFilter) {
      return false;
    }
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      inv.invoiceNumber.toLowerCase().includes(q) ||
      (inv.client?.name ?? "").toLowerCase().includes(q) ||
      (inv.client?.company ?? "").toLowerCase().includes(q)
    );
  });

  const handleCopyLink = async (inv: InvoiceWithRelations) => {
    const url = `${window.location.origin}/i/${inv.shareToken}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(inv.id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // ignore
    }
  };

  const handleRemind = async (inv: InvoiceWithRelations) => {
    setRemindingId(inv.id);
    try {
      await fetch(`/api/invoices/${inv.id}/remind`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ channel: "email" }),
      });
      const res = await fetch("/api/invoices");
      if (res.ok) setInvoices(await res.json());
    } finally {
      setRemindingId(null);
    }
  };

  const handleDelete = async (id: number, num: string) => {
    if (!confirm(`Delete invoice ${num}?`)) return;
    const res = await fetch(`/api/invoices/${id}`, { method: "DELETE" });
    if (res.ok) {
      setInvoices((prev) => prev.filter((i) => i.id !== id));
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Invoices
          </h1>
          <p className="text-sm text-slate-500">
            Generate Gois Studio GST invoices with Paytm QR checkout links
          </p>
        </div>
        <Link
          href="/invoices/new"
          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white shadow-xs hover:bg-slate-800 transition"
        >
          <Plus className="h-4 w-4" />
          New Invoice
        </Link>
      </div>

      {/* Filters */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {STATUS_FILTERS.map((f) => (
            <button
              key={f.value}
              type="button"
              onClick={() => setStatusFilter(f.value)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                statusFilter === f.value
                  ? "bg-slate-900 text-white"
                  : "bg-white border border-slate-200 text-slate-700 hover:bg-slate-50"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search invoice # or client..."
            className="w-full rounded-xl border border-slate-200 bg-white pl-9 pr-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none"
          />
        </div>
      </div>

      {/* Desktop Table */}
      <div className="hidden md:block rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <th className="py-3 px-4">Invoice</th>
              <th className="py-3 px-3">Client</th>
              <th className="py-3 px-3">Issued / Due</th>
              <th className="py-3 px-3">Status</th>
              <th className="py-3 px-3 text-right">Total</th>
              <th className="py-3 px-3 text-right">Balance</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm">
            {filtered.map((inv) => (
              <tr key={inv.id} className="hover:bg-slate-50/70">
                <td className="py-3.5 px-4 font-mono font-bold text-slate-900">
                  <Link href={`/invoices/${inv.id}`} className="hover:underline">
                    {inv.invoiceNumber}
                  </Link>
                </td>
                <td className="py-3.5 px-3">
                  <div className="font-medium text-slate-900">
                    {inv.client?.company || inv.client?.name}
                  </div>
                  <div className="text-xs text-slate-500">
                    {inv.project?.title ?? "General"}
                  </div>
                </td>
                <td className="py-3.5 px-3 text-xs text-slate-600 tabular-nums">
                  <div>{formatDateShort(inv.issueDate)}</div>
                  <div className="text-slate-400">
                    Due {formatDateShort(inv.dueDate)}
                  </div>
                </td>
                <td className="py-3.5 px-3">
                  <InvoiceStatusBadge status={inv.computedStatus} />
                </td>
                <td className="py-3.5 px-3 text-right font-medium tabular-nums">
                  {formatMoney(inv.totalAmount, inv.currency)}
                </td>
                <td className="py-3.5 px-3 text-right font-bold tabular-nums text-slate-900">
                  {formatMoney(inv.balanceDue, inv.currency)}
                </td>
                <td className="py-3.5 px-4">
                  <div className="flex items-center justify-end gap-1">
                    <Link
                      href={`/invoices/${inv.id}`}
                      title="Open invoice"
                      className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                    >
                      <Eye className="h-4 w-4" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleCopyLink(inv)}
                      title="Copy Paytm checkout link"
                      className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                    >
                      {copiedId === inv.id ? (
                        <Check className="h-4 w-4 text-emerald-600" />
                      ) : (
                        <Copy className="h-4 w-4" />
                      )}
                    </button>
                    {inv.balanceDue > 0 && inv.computedStatus !== "draft" && (
                      <button
                        type="button"
                        disabled={remindingId === inv.id}
                        onClick={() => handleRemind(inv)}
                        title="Send payment reminder"
                        className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-50"
                      >
                        <Send className="h-4 w-4" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDelete(inv.id, inv.invoiceNumber)}
                      title="Delete invoice"
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Mobile Cards */}
      <div className="md:hidden space-y-3">
        {filtered.map((inv) => (
          <div
            key={inv.id}
            className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs space-y-3"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <Link
                  href={`/invoices/${inv.id}`}
                  className="font-mono text-sm font-bold text-slate-900"
                >
                  {inv.invoiceNumber}
                </Link>
                <p className="text-xs font-medium text-slate-600 mt-0.5">
                  {inv.client?.company || inv.client?.name}
                </p>
              </div>
              <InvoiceStatusBadge status={inv.computedStatus} />
            </div>

            <div className="flex items-center justify-between text-xs border-t border-slate-100 pt-2.5">
              <div>
                <span className="text-slate-400">Due </span>
                <span className="text-slate-700 tabular-nums">
                  {formatDateShort(inv.dueDate)}
                </span>
              </div>
              <div className="text-right">
                <span className="text-slate-400">Balance: </span>
                <span className="font-bold text-slate-900 tabular-nums">
                  {formatMoney(inv.balanceDue, inv.currency)}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 pt-1">
              <Link
                href={`/invoices/${inv.id}`}
                className="flex-1 text-center rounded-xl bg-slate-900 py-2 text-xs font-semibold text-white"
              >
                Open & Pay QR
              </Link>
              <button
                type="button"
                onClick={() => handleCopyLink(inv)}
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700"
              >
                {copiedId === inv.id ? "Copied" : "Share Link"}
              </button>
            </div>
          </div>
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
          No invoices match your filters.
        </div>
      )}
    </div>
  );
}
