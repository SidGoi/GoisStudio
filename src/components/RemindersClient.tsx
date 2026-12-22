"use client";

import Link from "next/link";
import { useState } from "react";
import {
  BellRing,
  CheckCircle2,
  Clock,
  MessageCircle,
  Play,
  Send,
} from "lucide-react";
import {
  buildWhatsAppLink,
  formatDateShort,
  formatMoney,
} from "@/lib/billing";
import type {
  InvoiceWithRelations,
  ReminderLog,
  StudioSettings,
} from "@/lib/types";

interface RemindersClientProps {
  initialOverdue: InvoiceWithRelations[];
  initialLogs: Array<
    ReminderLog & {
      invoiceNumber: string;
      clientName: string;
      clientCompany: string;
    }
  >;
  settings: StudioSettings;
}

export function RemindersClient({
  initialOverdue,
  initialLogs,
  settings,
}: RemindersClientProps) {
  const [overdue, setOverdue] =
    useState<InvoiceWithRelations[]>(initialOverdue);
  const [logs, setLogs] = useState(initialLogs);
  const [runningBatch, setRunningBatch] = useState(false);
  const [sendingId, setSendingId] = useState<number | null>(null);
  const [banner, setBanner] = useState<string | null>(null);

  const refresh = async () => {
    const res = await fetch("/api/reminders");
    if (res.ok) {
      const data = await res.json();
      setOverdue(data.overdue);
      setLogs(data.logs);
    }
  };

  const handleRunAutomated = async (force: boolean) => {
    setRunningBatch(true);
    try {
      const res = await fetch("/api/reminders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ force }),
      });
      const data = await res.json();
      await refresh();
      setBanner(
        `Checked ${data.checkedCount} overdue invoice(s) — sent/logged ${data.triggeredCount} reminder(s).`
      );
      setTimeout(() => setBanner(null), 5000);
    } finally {
      setRunningBatch(false);
    }
  };

  const handleSendOne = async (inv: InvoiceWithRelations) => {
    setSendingId(inv.id);
    try {
      const res = await fetch(`/api/invoices/${inv.id}/remind`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ channel: "email" }),
      });
      const result = await res.json();
      await refresh();
      setBanner(
        result.emailDispatched
          ? `Reminder email sent for ${inv.invoiceNumber}.`
          : `Reminder logged for ${inv.invoiceNumber} (set SMTP_* env vars for live SMTP email).`
      );
      setTimeout(() => setBanner(null), 4500);
    } finally {
      setSendingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Automated Reminders
          </h1>
          <p className="text-sm text-slate-500">
            Overdue balance follow-ups with instant Paytm QR checkout links
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={runningBatch}
            onClick={() => handleRunAutomated(false)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50"
          >
            <Clock className="h-3.5 w-3.5" />
            Run Scheduled Rules
          </button>
          <button
            type="button"
            disabled={runningBatch}
            onClick={() => handleRunAutomated(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-slate-800 disabled:opacity-50"
          >
            <Play className="h-3.5 w-3.5" />
            {runningBatch ? "Running..." : "Remind All Overdue"}
          </button>
        </div>
      </div>

      {banner && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-medium text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {banner}
        </div>
      )}

      {/* Automation Config Summary */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <BellRing className="h-4 w-4 text-indigo-600" />
            <span className="text-sm font-bold text-slate-900">
              Auto-Reminder Cadence:{" "}
              {settings.autoRemindEnabled ? "Enabled" : "Paused"}
            </span>
          </div>
          <p className="text-xs text-slate-500">
            Follows up every {settings.reminderIntervalDays} day(s) for overdue
            balances via cron endpoint{" "}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px]">
              GET /api/cron/reminders
            </code>
            .
          </p>
        </div>
        <Link
          href="/settings"
          className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 shrink-0"
        >
          Edit Cadence & Template →
        </Link>
      </div>

      {/* Overdue Invoices List */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
        <h2 className="text-base font-bold text-slate-900">
          Overdue Invoices ({overdue.length})
        </h2>

        {overdue.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-sm text-slate-500">
            No overdue invoices right now.
          </div>
        ) : (
          <div className="space-y-3">
            {overdue.map((inv) => {
              const payLink =
                typeof window !== "undefined"
                  ? `${window.location.origin}/i/${inv.shareToken}`
                  : `/i/${inv.shareToken}`;
              const waMsg = `Hi ${inv.client?.name ?? ""}, reminder that Gois Studio invoice ${inv.invoiceNumber} for ${formatMoney(inv.balanceDue, inv.currency)} is ${inv.daysOverdue} days overdue. Pay instantly via Paytm QR: ${payLink}`;
              const waHref = buildWhatsAppLink(
                inv.client?.whatsapp || inv.client?.phone || "",
                waMsg
              );

              return (
                <div
                  key={inv.id}
                  className="flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-xl border border-rose-200 bg-rose-50/40 p-4"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/invoices/${inv.id}`}
                        className="font-mono text-sm font-bold text-slate-900 hover:underline"
                      >
                        {inv.invoiceNumber}
                      </Link>
                      <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-[11px] font-semibold text-rose-700">
                        {inv.daysOverdue} days overdue
                      </span>
                      <span className="text-xs text-slate-500">
                        Reminders sent: {inv.reminderCount}
                      </span>
                    </div>
                    <p className="text-xs text-slate-700">
                      {inv.client?.name} ({inv.client?.email})
                      {inv.client?.company ? ` · ${inv.client.company}` : ""}
                    </p>
                    <p className="text-xs font-bold text-rose-900 tabular-nums">
                      Balance Due:{" "}
                      {formatMoney(inv.balanceDue, inv.currency)} · Due{" "}
                      {formatDateShort(inv.dueDate)}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <a
                      href={waHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      WhatsApp
                    </a>
                    <button
                      type="button"
                      disabled={sendingId === inv.id}
                      onClick={() => handleSendOne(inv)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
                    >
                      <Send className="h-3.5 w-3.5" />
                      {sendingId === inv.id ? "Sending..." : "Send Email"}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Reminder History Log */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
        <h2 className="text-base font-bold text-slate-900">
          Reminder Log ({logs.length})
        </h2>

        <div className="space-y-2.5">
          {logs.map((log) => (
            <div
              key={log.id}
              className="rounded-xl border border-slate-100 bg-slate-50/70 p-3.5 space-y-1"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs">
                  <span className="font-mono font-bold text-slate-900">
                    {log.invoiceNumber}
                  </span>
                  <span className="text-slate-600">
                    → {log.clientName} ({log.recipient})
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[10px] font-semibold uppercase text-slate-700">
                    {log.status}
                  </span>
                  <span className="text-[11px] text-slate-400 tabular-nums">
                    {formatDateShort(log.sentAt)}
                  </span>
                </div>
              </div>
              <p className="text-xs font-medium text-slate-800">
                {log.subject}
              </p>
              <p className="text-xs text-slate-500 whitespace-pre-line line-clamp-2">
                {log.message}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
