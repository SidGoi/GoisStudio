"use client";

import Link from "next/link";
import { useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  BellRing,
  CheckCircle2,
  Clock,
  FolderKanban,
  IndianRupee,
  Plus,
  Send,
  TrendingUp,
} from "lucide-react";
import { formatDateShort, formatMoney } from "@/lib/billing";
import type { DashboardSummary } from "@/lib/types";
import {
  CategoryBadge,
  InvoiceStatusBadge,
  ProjectStatusBadge,
} from "./StatusBadge";

export function DashboardClient({
  initialSummary,
}: {
  initialSummary: DashboardSummary;
}) {
  const [summary, setSummary] = useState(initialSummary);
  const [remindingId, setRemindingId] = useState<number | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const maxChartVal = Math.max(
    1,
    ...summary.monthlySeries.flatMap((m) => [m.invoiced, m.collected])
  );

  const totalCategoryInvoiced = Math.max(
    1,
    summary.categoryBreakdown.reduce((s, c) => s + c.invoiced, 0)
  );

  const handleQuickRemind = async (invoiceId: number, invoiceNumber: string) => {
    setRemindingId(invoiceId);
    try {
      const res = await fetch(`/api/invoices/${invoiceId}/remind`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ channel: "email" }),
      });
      if (!res.ok) throw new Error("Failed");
      const dashRes = await fetch("/api/dashboard");
      if (dashRes.ok) {
        setSummary(await dashRes.json());
      }
      setToast(`Payment reminder logged for ${invoiceNumber}`);
      setTimeout(() => setToast(null), 3500);
    } catch {
      setToast(`Could not send reminder for ${invoiceNumber}`);
    } finally {
      setRemindingId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Studio Overview
          </h1>
          <p className="text-sm text-slate-500">
            {summary.currentMonthLabel} · Track clients, projects, invoices &
            Paytm QR settlements
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/reports"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
          >
            Monthly Report
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
          <Link
            href="/invoices/new"
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-slate-800 transition"
          >
            <Plus className="h-3.5 w-3.5" />
            Create Invoice
          </Link>
        </div>
      </div>

      {toast && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-medium text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {toast}
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Collected This Month</span>
            <IndianRupee className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="mt-2 text-xl sm:text-2xl font-bold text-slate-900 tabular-nums">
            {formatMoney(summary.monthlyCollected, summary.currency)}
          </div>
          <p className="mt-1 text-xs text-slate-500 tabular-nums">
            Invoiced: {formatMoney(summary.monthlyInvoiced, summary.currency)}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Pending Receivables</span>
            <Clock className="h-4 w-4 text-sky-600" />
          </div>
          <div className="mt-2 text-xl sm:text-2xl font-bold text-slate-900 tabular-nums">
            {formatMoney(summary.totalPending, summary.currency)}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Open client balances
          </p>
        </div>

        <div className="rounded-2xl border border-rose-200 bg-rose-50/40 p-4 sm:p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-medium text-rose-700">
            <span>Overdue Balance</span>
            <AlertTriangle className="h-4 w-4 text-rose-600" />
          </div>
          <div className="mt-2 text-xl sm:text-2xl font-bold text-rose-900 tabular-nums">
            {formatMoney(summary.totalOverdue, summary.currency)}
          </div>
          <p className="mt-1 text-xs text-rose-700">
            {summary.overdueCount} invoice{summary.overdueCount === 1 ? "" : "s"}{" "}
            overdue
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Active Projects</span>
            <FolderKanban className="h-4 w-4 text-indigo-600" />
          </div>
          <div className="mt-2 text-xl sm:text-2xl font-bold text-slate-900 tabular-nums">
            {summary.activeProjectsCount}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            {summary.totalClientsCount} active clients
          </p>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Monthly Income Trend */}
        <div className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-indigo-600" />
                Monthly Income (Last 6 Months)
              </h2>
              <p className="text-xs text-slate-500">
                Invoiced vs collected revenue
              </p>
            </div>
            <div className="flex items-center gap-3 text-xs">
              <span className="inline-flex items-center gap-1.5 text-slate-600">
                <span className="h-2.5 w-2.5 rounded-sm bg-slate-200" />
                Invoiced
              </span>
              <span className="inline-flex items-center gap-1.5 text-slate-700 font-medium">
                <span className="h-2.5 w-2.5 rounded-sm bg-slate-900" />
                Collected
              </span>
            </div>
          </div>

          <div className="grid grid-cols-6 gap-2 sm:gap-4 items-end h-48 pt-4">
            {summary.monthlySeries.map((bar) => {
              const invPct = Math.round((bar.invoiced / maxChartVal) * 100);
              const colPct = Math.round((bar.collected / maxChartVal) * 100);
              return (
                <div
                  key={bar.month}
                  className="flex flex-col items-center h-full justify-end gap-2"
                >
                  <div className="w-full flex items-end justify-center gap-1 h-36">
                    <div
                      title={`Invoiced: ${formatMoney(bar.invoiced, summary.currency)}`}
                      className="w-3 sm:w-5 rounded-t-md bg-slate-200 transition-all"
                      style={{ height: `${Math.max(4, invPct)}%` }}
                    />
                    <div
                      title={`Collected: ${formatMoney(bar.collected, summary.currency)}`}
                      className="w-3 sm:w-5 rounded-t-md bg-slate-900 transition-all"
                      style={{ height: `${Math.max(4, colPct)}%` }}
                    />
                  </div>
                  <div className="text-center">
                    <div className="text-xs font-semibold text-slate-700">
                      {bar.label}
                    </div>
                    <div className="hidden sm:block text-[10px] text-slate-400 tabular-nums">
                      {formatMoney(bar.collected, summary.currency)}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Category Breakdown */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs flex flex-col justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Revenue by Category
            </h2>
            <p className="text-xs text-slate-500">
              Web, App & Graphic Design split
            </p>

            <div className="mt-5 space-y-4">
              {summary.categoryBreakdown.map((cat) => {
                const share = Math.round(
                  (cat.invoiced / totalCategoryInvoiced) * 100
                );
                const barColors: Record<string, string> = {
                  web_development: "bg-indigo-600",
                  app_development: "bg-emerald-600",
                  graphic_design: "bg-amber-500",
                };
                return (
                  <div key={cat.category} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-800">
                        {cat.label} ({cat.projectCount})
                      </span>
                      <span className="font-bold text-slate-900 tabular-nums">
                        {formatMoney(cat.invoiced, summary.currency)}
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          barColors[cat.category] ?? "bg-slate-800"
                        }`}
                        style={{ width: `${Math.max(4, share)}%` }}
                      />
                    </div>
                    <div className="flex justify-between text-[11px] text-slate-500 tabular-nums">
                      <span>{share}% of total billed</span>
                      <span>
                        Collected: {formatMoney(cat.collected, summary.currency)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <Link
            href="/projects"
            className="mt-5 inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition"
          >
            Manage Projects
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      {/* Overdue Balances & Active Projects */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Overdue Reminders Box */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <BellRing className="h-4 w-4 text-rose-600" />
                Overdue Balances
              </h2>
              <p className="text-xs text-slate-500">
                1-click payment reminders with Paytm QR checkout link
              </p>
            </div>
            <Link
              href="/reminders"
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
            >
              Automation →
            </Link>
          </div>

          {summary.overdueInvoices.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-sm text-slate-500">
              All caught up — zero overdue invoices right now.
            </div>
          ) : (
            <div className="space-y-3">
              {summary.overdueInvoices.map((inv) => (
                <div
                  key={inv.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-rose-100 bg-rose-50/40 p-3.5"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <Link
                        href={`/invoices/${inv.id}`}
                        className="text-sm font-bold text-slate-900 hover:underline font-mono"
                      >
                        {inv.invoiceNumber}
                      </Link>
                      <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-semibold text-rose-700">
                        {inv.daysOverdue}d overdue
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 truncate mt-0.5">
                      {inv.client?.name}
                      {inv.client?.company ? ` · ${inv.client.company}` : ""}
                    </p>
                    <p className="text-xs font-bold text-rose-800 tabular-nums mt-1">
                      Due: {formatMoney(inv.balanceDue, inv.currency)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={remindingId === inv.id}
                      onClick={() =>
                        handleQuickRemind(inv.id, inv.invoiceNumber)
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
                    >
                      <Send className="h-3.5 w-3.5" />
                      {remindingId === inv.id ? "Sending..." : "Remind"}
                    </button>
                    <Link
                      href={`/invoices/${inv.id}`}
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      View
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Active Projects */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Active Projects
              </h2>
              <p className="text-xs text-slate-500">
                Ongoing Web, App & Graphic Design work
              </p>
            </div>
            <Link
              href="/projects"
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
            >
              All projects →
            </Link>
          </div>

          <div className="space-y-2.5">
            {summary.activeProjects.map((project) => (
              <div
                key={project.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/60 p-3"
              >
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 truncate">
                    {project.title}
                  </p>
                  <div className="flex flex-wrap items-center gap-1.5 mt-1">
                    <span className="text-xs text-slate-500">
                      {project.clientCompany || project.clientName}
                    </span>
                    <CategoryBadge category={project.category} />
                  </div>
                </div>
                <div className="text-right shrink-0 space-y-1">
                  <ProjectStatusBadge status={project.status} />
                  <div className="text-xs font-bold text-slate-800 tabular-nums">
                    {formatMoney(project.budget, summary.currency)}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Invoices */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Recent Invoices
            </h2>
            <p className="text-xs text-slate-500">
              Latest Gois Studio invoices & payment status
            </p>
          </div>
          <Link
            href="/invoices"
            className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
          >
            View all →
          </Link>
        </div>

        <div className="hidden sm:block overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="py-2 pr-4">Invoice #</th>
                <th className="py-2 px-3">Client</th>
                <th className="py-2 px-3">Due Date</th>
                <th className="py-2 px-3">Status</th>
                <th className="py-2 px-3 text-right">Total</th>
                <th className="py-2 pl-3 text-right">Balance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {summary.recentInvoices.map((inv) => (
                <tr key={inv.id} className="hover:bg-slate-50/70">
                  <td className="py-3 pr-4 font-mono font-semibold text-slate-900">
                    <Link href={`/invoices/${inv.id}`} className="hover:underline">
                      {inv.invoiceNumber}
                    </Link>
                  </td>
                  <td className="py-3 px-3 text-slate-700">
                    {inv.client?.company || inv.client?.name}
                  </td>
                  <td className="py-3 px-3 text-xs text-slate-500 tabular-nums">
                    {formatDateShort(inv.dueDate)}
                  </td>
                  <td className="py-3 px-3">
                    <InvoiceStatusBadge status={inv.computedStatus} />
                  </td>
                  <td className="py-3 px-3 text-right font-medium tabular-nums">
                    {formatMoney(inv.totalAmount, inv.currency)}
                  </td>
                  <td className="py-3 pl-3 text-right font-bold tabular-nums text-slate-900">
                    {formatMoney(inv.balanceDue, inv.currency)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Mobile Invoice List */}
        <div className="sm:hidden space-y-2.5">
          {summary.recentInvoices.map((inv) => (
            <Link
              key={inv.id}
              href={`/invoices/${inv.id}`}
              className="block rounded-xl border border-slate-100 bg-slate-50/60 p-3"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-sm font-bold text-slate-900">
                  {inv.invoiceNumber}
                </span>
                <InvoiceStatusBadge status={inv.computedStatus} />
              </div>
              <div className="mt-1 flex items-center justify-between text-xs text-slate-600">
                <span>{inv.client?.company || inv.client?.name}</span>
                <span className="font-bold text-slate-900 tabular-nums">
                  {formatMoney(inv.totalAmount, inv.currency)}
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
