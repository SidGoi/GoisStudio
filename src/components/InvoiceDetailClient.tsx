"use client";

import Link from "next/link";
import { useState } from "react";
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  IndianRupee,
  MessageCircle,
  Printer,
  Send,
  X,
} from "lucide-react";
import {
  buildWhatsAppLink,
  formatDateShort,
  formatMoney,
} from "@/lib/billing";
import type {
  InvoiceWithRelations,
  PaymentMethod,
  StudioSettings,
} from "@/lib/types";
import { InvoiceDocument } from "./InvoiceDocument";

export function InvoiceDetailClient({
  initialInvoice,
  settings,
}: {
  initialInvoice: InvoiceWithRelations;
  settings: StudioSettings;
}) {
  const [invoice, setInvoice] = useState<InvoiceWithRelations>(initialInvoice);
  const [copiedLink, setCopiedLink] = useState(false);
  const [paymentModal, setPaymentModal] = useState(false);
  const [paymentAmount, setPaymentAmount] = useState(
    initialInvoice.balanceDue > 0 ? initialInvoice.balanceDue : 0
  );
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("paytm_qr");
  const [paymentRef, setPaymentRef] = useState("");
  const [paymentDate, setPaymentDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const sharePath = `/i/${invoice.shareToken}`;

  const handleCopyShareLink = async () => {
    const fullUrl = `${window.location.origin}${sharePath}`;
    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // ignore
    }
  };

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch(`/api/invoices/${invoice.id}/payments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: Number(paymentAmount),
          method: paymentMethod,
          referenceId: paymentRef,
          paymentDate,
        }),
      });
      const updated = await res.json();
      if (!res.ok) throw new Error(updated.error || "Failed to record payment");
      setInvoice(updated);
      setPaymentAmount(updated.balanceDue);
      setPaymentRef("");
      setPaymentModal(false);
      setToast("Payment recorded and invoice updated.");
      setTimeout(() => setToast(null), 3500);
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to record payment");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendReminder = async () => {
    setSubmitting(true);
    try {
      const res = await fetch(`/api/invoices/${invoice.id}/remind`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ channel: "email" }),
      });
      const result = await res.json();
      if (!res.ok) throw new Error(result.error || "Failed to send reminder");
      const invRes = await fetch(`/api/invoices/${invoice.id}`);
      if (invRes.ok) setInvoice(await invRes.json());
      setToast(
        result.emailDispatched
          ? "Payment reminder email dispatched!"
          : "Reminder logged (configure SMTP_* in .env for live email delivery)."
      );
      setTimeout(() => setToast(null), 4000);
    } finally {
      setSubmitting(false);
    }
  };

  const whatsappMessage = `Hi ${
    invoice.client?.name || ""
  }, here is invoice ${invoice.invoiceNumber} from Gois Studio for ${formatMoney(
    invoice.balanceDue,
    invoice.currency
  )}. View & pay via Paytm QR here: ${
    typeof window !== "undefined" ? window.location.origin : ""
  }${sharePath}`;

  const whatsappHref = buildWhatsAppLink(
    invoice.client?.whatsapp || invoice.client?.phone || "",
    whatsappMessage
  );

  return (
    <div className="space-y-5">
      {/* Action Bar */}
      <div className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Link
            href="/invoices"
            className="rounded-xl border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <h1 className="text-lg sm:text-xl font-bold text-slate-900 font-mono">
              {invoice.invoiceNumber}
            </h1>
            <p className="text-xs text-slate-500">
              {invoice.client?.company || invoice.client?.name}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Printer className="h-3.5 w-3.5" />
            Print / PDF
          </button>

          <button
            type="button"
            onClick={handleCopyShareLink}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            {copiedLink ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600" />
                Copied Link
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                Copy Checkout Link
              </>
            )}
          </button>

          <Link
            href={sharePath}
            target="_blank"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            Client View
          </Link>

          {invoice.balanceDue > 0 && (
            <>
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-100"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                WhatsApp
              </a>

              <button
                type="button"
                disabled={submitting}
                onClick={handleSendReminder}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" />
                Remind
              </button>

              <button
                type="button"
                onClick={() => {
                  setPaymentAmount(invoice.balanceDue);
                  setPaymentModal(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-slate-800"
              >
                <IndianRupee className="h-3.5 w-3.5" />
                Record Payment
              </button>
            </>
          )}
        </div>
      </div>

      {toast && (
        <div className="no-print flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-medium text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {toast}
        </div>
      )}

      {/* Branded Printable Invoice */}
      <InvoiceDocument invoice={invoice} settings={settings} />

      {/* Payments & Reminders Logs */}
      <div className="no-print grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <h3 className="text-sm font-bold text-slate-900 mb-3">
            Recorded Payments ({invoice.payments.length})
          </h3>
          {invoice.payments.length === 0 ? (
            <p className="text-xs text-slate-500">No payments recorded yet.</p>
          ) : (
            <div className="space-y-2">
              {invoice.payments.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-xs"
                >
                  <div>
                    <span className="font-semibold text-slate-900 uppercase">
                      {p.method.replace("_", " ")}
                    </span>
                    <span className="text-slate-500 ml-2">
                      {formatDateShort(p.paymentDate)}
                    </span>
                    {p.referenceId && (
                      <p className="font-mono text-[11px] text-slate-500">
                        Ref: {p.referenceId}
                      </p>
                    )}
                  </div>
                  <span className="font-bold text-emerald-700 tabular-nums">
                    {formatMoney(p.amount, invoice.currency)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <h3 className="text-sm font-bold text-slate-900 mb-3">
            Reminder Activity ({invoice.reminders.length})
          </h3>
          {invoice.reminders.length === 0 ? (
            <p className="text-xs text-slate-500">
              No payment reminders sent for this invoice.
            </p>
          ) : (
            <div className="space-y-2">
              {invoice.reminders.map((r) => (
                <div
                  key={r.id}
                  className="rounded-xl bg-slate-50 px-3 py-2 text-xs space-y-0.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-900">
                      {r.recipient}
                    </span>
                    <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[10px] font-semibold uppercase text-slate-700">
                      {r.status}
                    </span>
                  </div>
                  <p className="text-slate-500">
                    {formatDateShort(r.sentAt)} · {r.subject}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Record Payment Modal */}
      {paymentModal && (
        <div className="no-print fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 p-0 sm:p-4">
          <div className="w-full max-w-md rounded-t-2xl sm:rounded-2xl bg-white p-5 sm:p-6 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h2 className="text-base font-bold text-slate-900">
                Record Payment — {invoice.invoiceNumber}
              </h2>
              <button
                type="button"
                onClick={() => setPaymentModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleRecordPayment} className="mt-4 space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Amount Received ({invoice.currency})
                </label>
                <input
                  type="number"
                  required
                  min="1"
                  max={invoice.balanceDue}
                  step="0.01"
                  value={paymentAmount}
                  onChange={(e) => setPaymentAmount(Number(e.target.value))}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-bold tabular-nums"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Method
                  </label>
                  <select
                    value={paymentMethod}
                    onChange={(e) =>
                      setPaymentMethod(e.target.value as PaymentMethod)
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                  >
                    <option value="paytm_qr">Paytm QR</option>
                    <option value="upi">UPI</option>
                    <option value="bank_transfer">Bank Transfer</option>
                    <option value="card">Card</option>
                    <option value="cash">Cash</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Payment Date
                  </label>
                  <input
                    type="date"
                    required
                    value={paymentDate}
                    onChange={(e) => setPaymentDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  UTR / Transaction Ref (Optional)
                </label>
                <input
                  value={paymentRef}
                  onChange={(e) => setPaymentRef(e.target.value)}
                  placeholder="e.g. PTM-UPI-402918"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-mono"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPaymentModal(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
                >
                  {submitting ? "Saving..." : "Save Payment"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
