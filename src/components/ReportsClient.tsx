"use client";

import { useState } from "react";
import {
  Check,
  Download,
  Printer,
  Share2,
} from "lucide-react";
import { formatMoney, PROJECT_CATEGORY_META } from "@/lib/billing";
import type {
  Client,
  ClientMonthlyReportRow,
  ProjectCategory,
} from "@/lib/types";
import { CategoryBadge } from "./StatusBadge";

interface ReportData {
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
}

interface ReportsClientProps {
  initialReport: ReportData;
  clients: Client[];
}

export function ReportsClient({ initialReport, clients }: ReportsClientProps) {
  const [report, setReport] = useState<ReportData>(initialReport);
  const [month, setMonth] = useState(initialReport.month);
  const [allMonths, setAllMonths] = useState(false);
  const [clientId, setClientId] = useState<string>("");
  const [category, setCategory] = useState<ProjectCategory | "all">("all");
  const [loading, setLoading] = useState(false);
  const [sharedCopied, setSharedCopied] = useState(false);

  const fetchReport = async (params: {
    nextMonth: string;
    nextAll: boolean;
    nextClientId: string;
    nextCategory: ProjectCategory | "all";
  }) => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({
        month: params.nextAll ? "all" : params.nextMonth,
        category: params.nextCategory,
      });
      if (params.nextClientId) qs.set("clientId", params.nextClientId);
      const res = await fetch(`/api/reports/monthly?${qs.toString()}`);
      if (res.ok) {
        setReport(await res.json());
      }
    } finally {
      setLoading(false);
    }
  };

  const buildCsvUrl = () => {
    const qs = new URLSearchParams({
      month: allMonths ? "all" : month,
      category,
      format: "csv",
    });
    if (clientId) qs.set("clientId", clientId);
    return `/api/reports/monthly?${qs.toString()}`;
  };

  const handleShareSummary = async () => {
    const periodLabel = allMonths ? "All Time" : month;
    const lines = [
      `Gois Studio — Monthly Work & Income Report (${periodLabel})`,
      `Total Invoiced: ${formatMoney(report.totals.invoicedTotal, report.currency)}`,
      `Total Collected: ${formatMoney(report.totals.collectedTotal, report.currency)}`,
      `Pending Balance: ${formatMoney(report.totals.pendingBalance, report.currency)}`,
      "",
      ...report.rows.map(
        (r) =>
          `• ${r.company || r.clientName}: Invoiced ${formatMoney(
            r.invoicedTotal,
            report.currency
          )} | Collected ${formatMoney(
            r.collectedTotal,
            report.currency
          )} | Pending ${formatMoney(r.pendingBalance, report.currency)}`
      ),
    ];
    const text = lines.join("\n");

    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({
          title: `Gois Studio Report (${periodLabel})`,
          text,
        });
        return;
      } catch {
        // Fallback to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(text);
      setSharedCopied(true);
      setTimeout(() => setSharedCopied(false), 2200);
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="no-print flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Monthly Reports & Export
          </h1>
          <p className="text-sm text-slate-500">
            Client-wise work, taxes, discounts & income summary
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href={buildCsvUrl()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5" />
            Download CSV
          </a>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50"
          >
            <Printer className="h-3.5 w-3.5" />
            Print / PDF
          </button>

          <button
            type="button"
            onClick={handleShareSummary}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-slate-800"
          >
            {sharedCopied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-400" />
                Summary Copied
              </>
            ) : (
              <>
                <Share2 className="h-3.5 w-3.5" />
                Share Report
              </>
            )}
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="no-print rounded-2xl border border-slate-200 bg-white p-4 shadow-xs grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Month
          </label>
          <input
            type="month"
            disabled={allMonths}
            value={month}
            onChange={(e) => {
              const nextMonth = e.target.value;
              setMonth(nextMonth);
              fetchReport({
                nextMonth,
                nextAll: allMonths,
                nextClientId: clientId,
                nextCategory: category,
              });
            }}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs disabled:opacity-50"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Client
          </label>
          <select
            value={clientId}
            onChange={(e) => {
              const nextClientId = e.target.value;
              setClientId(nextClientId);
              fetchReport({
                nextMonth: month,
                nextAll: allMonths,
                nextClientId,
                nextCategory: category,
              });
            }}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
          >
            <option value="">All Clients</option>
            {clients.map((c) => (
              <option key={c.id} value={c.id}>
                {c.company ? `${c.company} (${c.name})` : c.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Category
          </label>
          <select
            value={category}
            onChange={(e) => {
              const nextCategory = e.target.value as ProjectCategory | "all";
              setCategory(nextCategory);
              fetchReport({
                nextMonth: month,
                nextAll: allMonths,
                nextClientId: clientId,
                nextCategory,
              });
            }}
            className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
          >
            <option value="all">All Categories</option>
            {Object.entries(PROJECT_CATEGORY_META).map(([k, m]) => (
              <option key={k} value={k}>
                {m.label}
              </option>
            ))}
          </select>
        </div>

        <label className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            checked={allMonths}
            onChange={(e) => {
              const nextAll = e.target.checked;
              setAllMonths(nextAll);
              fetchReport({
                nextMonth: month,
                nextAll,
                nextClientId: clientId,
                nextCategory: category,
              });
            }}
            className="h-4 w-4 accent-slate-900"
          />
          Include All Months
        </label>
      </div>

      {/* Printable Report Header */}
      <div className="hidden print:block border-b border-slate-300 pb-3 mb-4">
        <h2 className="text-xl font-bold text-slate-900">
          Gois Studio — Client-Wise Work & Income Report
        </h2>
        <p className="text-xs text-slate-600">
          Period: {allMonths ? "All Months" : month}
        </p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <span className="text-xs text-slate-500">Total Invoiced</span>
          <div className="mt-1 text-lg sm:text-xl font-bold text-slate-900 tabular-nums">
            {formatMoney(report.totals.invoicedTotal, report.currency)}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <span className="text-xs text-slate-500">Total Collected</span>
          <div className="mt-1 text-lg sm:text-xl font-bold text-emerald-700 tabular-nums">
            {formatMoney(report.totals.collectedTotal, report.currency)}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <span className="text-xs text-slate-500">Pending Balance</span>
          <div className="mt-1 text-lg sm:text-xl font-bold text-rose-700 tabular-nums">
            {formatMoney(report.totals.pendingBalance, report.currency)}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <span className="text-xs text-slate-500">Tax Collected / Billed</span>
          <div className="mt-1 text-lg sm:text-xl font-bold text-slate-900 tabular-nums">
            {formatMoney(report.totals.taxTotal, report.currency)}
          </div>
        </div>
      </div>

      {/* Client-wise Breakdown */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">
            Generating report...
          </div>
        ) : report.rows.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            No client activity found for this period. Try toggling &ldquo;Include All Months&rdquo;.
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <th className="py-3 px-4">Client</th>
                    <th className="py-3 px-3">Work & Categories</th>
                    <th className="py-3 px-3 text-right">Invoices</th>
                    <th className="py-3 px-3 text-right">Discount</th>
                    <th className="py-3 px-3 text-right">Tax</th>
                    <th className="py-3 px-3 text-right">Invoiced</th>
                    <th className="py-3 px-3 text-right">Collected</th>
                    <th className="py-3 px-4 text-right">Pending</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {report.rows.map((row) => (
                    <tr key={row.clientId}>
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-slate-900">
                          {row.company || row.clientName}
                        </div>
                        <div className="text-xs text-slate-500">
                          {row.clientName}
                        </div>
                      </td>
                      <td className="py-3.5 px-3 space-y-1">
                        <div className="flex flex-wrap gap-1">
                          {row.categories.map((cat) => (
                            <CategoryBadge key={cat} category={cat} />
                          ))}
                        </div>
                        <p className="text-xs text-slate-500">
                          {row.projectTitles.join(", ") || "General Studio Work"}
                        </p>
                      </td>
                      <td className="py-3.5 px-3 text-right tabular-nums">
                        {row.invoiceCount}
                      </td>
                      <td className="py-3.5 px-3 text-right tabular-nums text-slate-600">
                        {formatMoney(row.discountTotal, report.currency)}
                      </td>
                      <td className="py-3.5 px-3 text-right tabular-nums text-slate-600">
                        {formatMoney(row.taxTotal, report.currency)}
                      </td>
                      <td className="py-3.5 px-3 text-right font-semibold tabular-nums">
                        {formatMoney(row.invoicedTotal, report.currency)}
                      </td>
                      <td className="py-3.5 px-3 text-right font-semibold text-emerald-700 tabular-nums">
                        {formatMoney(row.collectedTotal, report.currency)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-bold text-slate-900 tabular-nums">
                        {formatMoney(row.pendingBalance, report.currency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            <div className="md:hidden divide-y divide-slate-100">
              {report.rows.map((row) => (
                <div key={row.clientId} className="p-4 space-y-2.5">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      {row.company || row.clientName}
                    </h3>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {row.categories.map((cat) => (
                        <CategoryBadge key={cat} category={cat} />
                      ))}
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-xs bg-slate-50 rounded-xl p-2.5">
                    <div>
                      <span className="block text-slate-400">Invoiced</span>
                      <span className="font-bold text-slate-900 tabular-nums">
                        {formatMoney(row.invoicedTotal, report.currency)}
                      </span>
                    </div>
                    <div>
                      <span className="block text-slate-400">Collected</span>
                      <span className="font-bold text-emerald-700 tabular-nums">
                        {formatMoney(row.collectedTotal, report.currency)}
                      </span>
                    </div>
                    <div>
                      <span className="block text-slate-400">Pending</span>
                      <span className="font-bold text-rose-700 tabular-nums">
                        {formatMoney(row.pendingBalance, report.currency)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
