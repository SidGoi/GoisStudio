"use client";

import { Building2, Landmark, Mail, Phone } from "lucide-react";
import {
  formatDateShort,
  formatMoney,
  PROJECT_CATEGORY_META,
  roundCurrency,
} from "@/lib/billing";
import type { InvoiceWithRelations, StudioSettings } from "@/lib/types";
import { PaytmQrCard } from "./PaytmQrCard";
import { InvoiceStatusBadge } from "./StatusBadge";

interface InvoiceDocumentProps {
  invoice: InvoiceWithRelations;
  settings: StudioSettings;
}

export function InvoiceDocument({ invoice, settings }: InvoiceDocumentProps) {
  const taxableAmount = roundCurrency(
    Math.max(0, invoice.subtotal - invoice.discountAmount)
  );

  return (
    <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden print-only-full">
      {/* Studio Brand Header */}
      <div className="bg-slate-900 text-white px-5 py-6 sm:px-8 sm:py-7">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-slate-900 font-extrabold text-sm tracking-tight">
                GS
              </div>
              <div>
                <h2 className="text-xl font-bold tracking-tight">
                  {settings.studioName}
                </h2>
                <p className="text-xs text-slate-300">{settings.tagline}</p>
              </div>
            </div>
            <div className="pt-2 text-xs text-slate-300 space-y-0.5">
              <p>{settings.address}</p>
              <div className="flex flex-wrap gap-x-4 gap-y-1">
                <span className="inline-flex items-center gap-1">
                  <Mail className="h-3 w-3" />
                  {settings.email}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Phone className="h-3 w-3" />
                  {settings.phone}
                </span>
              </div>
              {settings.gstin && (
                <p className="font-mono text-[11px] text-slate-300">
                  GSTIN: {settings.gstin}
                </p>
              )}
            </div>
          </div>

          <div className="sm:text-right space-y-1.5">
            <div className="inline-flex items-center gap-2">
              <span className="text-xs uppercase tracking-widest text-slate-400 font-semibold">
                Tax Invoice
              </span>
              <InvoiceStatusBadge status={invoice.computedStatus} />
            </div>
            <div className="text-2xl font-bold tracking-tight font-mono">
              {invoice.invoiceNumber}
            </div>
            <div className="text-xs text-slate-300 space-y-0.5 tabular-nums">
              <p>Issued: {formatDateShort(invoice.issueDate)}</p>
              <p>Due: {formatDateShort(invoice.dueDate)}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Bill To & Project Metadata */}
      <div className="px-5 py-5 sm:px-8 grid grid-cols-1 sm:grid-cols-2 gap-5 border-b border-slate-100">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Billed To
          </div>
          {invoice.client ? (
            <div className="mt-1.5 space-y-0.5 text-sm">
              <p className="font-bold text-slate-900">{invoice.client.name}</p>
              {invoice.client.company && (
                <p className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                  <Building2 className="h-3.5 w-3.5 text-slate-400" />
                  {invoice.client.company}
                </p>
              )}
              {invoice.client.address && (
                <p className="text-xs text-slate-600">{invoice.client.address}</p>
              )}
              <p className="text-xs text-slate-600">{invoice.client.email}</p>
              {invoice.client.phone && (
                <p className="text-xs text-slate-600">{invoice.client.phone}</p>
              )}
              {invoice.client.gstin && (
                <p className="text-[11px] font-mono text-slate-500">
                  GSTIN: {invoice.client.gstin}
                </p>
              )}
            </div>
          ) : (
            <p className="mt-1 text-sm text-slate-500">Client details unavailable</p>
          )}
        </div>

        <div className="sm:text-right">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Project & Summary
          </div>
          <div className="mt-1.5 space-y-1 text-sm">
            <p className="font-semibold text-slate-900">
              {invoice.project?.title ?? "Custom Freelance Engagement"}
            </p>
            {invoice.project && (
              <p className="text-xs text-slate-500">
                Category:{" "}
                {PROJECT_CATEGORY_META[invoice.project.category]?.label ??
                  invoice.project.category}
              </p>
            )}
            <div className="pt-1">
              <span className="text-xs text-slate-500">Balance Due: </span>
              <span className="text-base font-bold text-slate-900 tabular-nums">
                {formatMoney(invoice.balanceDue, invoice.currency)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Itemized Line Items */}
      <div className="px-5 py-5 sm:px-8">
        {/* Desktop Table */}
        <div className="hidden sm:block overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <th className="py-2.5 pr-4">Description</th>
                <th className="py-2.5 px-3">Category</th>
                <th className="py-2.5 px-3 text-right">Qty</th>
                <th className="py-2.5 px-3 text-right">Rate</th>
                <th className="py-2.5 pl-3 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {invoice.items.map((item) => (
                <tr key={item.id}>
                  <td className="py-3 pr-4 font-medium text-slate-900">
                    {item.description}
                  </td>
                  <td className="py-3 px-3 text-xs text-slate-500">
                    {PROJECT_CATEGORY_META[item.category]?.shortLabel ??
                      item.category}
                  </td>
                  <td className="py-3 px-3 text-right tabular-nums text-slate-700">
                    {item.quantity}
                  </td>
                  <td className="py-3 px-3 text-right tabular-nums text-slate-700">
                    {formatMoney(item.unitPrice, invoice.currency)}
                  </td>
                  <td className="py-3 pl-3 text-right font-semibold tabular-nums text-slate-900">
                    {formatMoney(item.amount, invoice.currency)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Mobile Item Cards */}
        <div className="sm:hidden space-y-2.5">
          {invoice.items.map((item) => (
            <div
              key={item.id}
              className="rounded-xl border border-slate-100 bg-slate-50/70 p-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    {item.description}
                  </p>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {PROJECT_CATEGORY_META[item.category]?.label} · {item.quantity} ×{" "}
                    {formatMoney(item.unitPrice, invoice.currency)}
                  </p>
                </div>
                <span className="text-sm font-bold text-slate-900 tabular-nums shrink-0">
                  {formatMoney(item.amount, invoice.currency)}
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* Totals Breakdown */}
        <div className="mt-6 flex justify-end">
          <div className="w-full sm:w-80 space-y-2 rounded-xl bg-slate-50 p-4 border border-slate-100 text-sm">
            <div className="flex justify-between text-slate-600">
              <span>Subtotal</span>
              <span className="font-medium tabular-nums">
                {formatMoney(invoice.subtotal, invoice.currency)}
              </span>
            </div>

            {invoice.discountAmount > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>
                  Discount
                  {invoice.discountType === "percentage"
                    ? ` (${invoice.discountValue}%)`
                    : ""}
                </span>
                <span className="font-medium tabular-nums">
                  −{formatMoney(invoice.discountAmount, invoice.currency)}
                </span>
              </div>
            )}

            <div className="flex justify-between text-slate-600">
              <span>Taxable Amount</span>
              <span className="font-medium tabular-nums">
                {formatMoney(taxableAmount, invoice.currency)}
              </span>
            </div>

            <div className="flex justify-between text-slate-600">
              <span>
                {invoice.taxLabel || "GST"} ({invoice.taxRate}%)
              </span>
              <span className="font-medium tabular-nums">
                {formatMoney(invoice.taxAmount, invoice.currency)}
              </span>
            </div>

            <div className="border-t border-slate-200 pt-2 flex justify-between text-base font-bold text-slate-900">
              <span>Total</span>
              <span className="tabular-nums">
                {formatMoney(invoice.totalAmount, invoice.currency)}
              </span>
            </div>

            {invoice.amountPaid > 0 && (
              <div className="flex justify-between text-xs text-emerald-700">
                <span>Amount Paid</span>
                <span className="font-semibold tabular-nums">
                  −{formatMoney(invoice.amountPaid, invoice.currency)}
                </span>
              </div>
            )}

            <div className="border-t border-slate-200 pt-2 flex justify-between text-sm font-bold text-slate-900">
              <span>Balance Due</span>
              <span className="tabular-nums text-indigo-700">
                {formatMoney(invoice.balanceDue, invoice.currency)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Direct Payment Details & Paytm QR Checkout */}
      <div className="border-t border-slate-100 bg-slate-50/50 px-5 py-5 sm:px-8 grid grid-cols-1 lg:grid-cols-2 gap-5">
        {invoice.includePaytmQr && (
          <PaytmQrCard
            upiId={invoice.upiId || settings.upiId}
            payeeName={settings.studioName}
            amount={invoice.balanceDue}
            currency={invoice.currency}
            invoiceNumber={invoice.invoiceNumber}
            customQrImage={settings.paytmQrImage}
          />
        )}

        <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
          <div className="flex items-center gap-2 border-b border-slate-100 pb-2.5">
            <Landmark className="h-4 w-4 text-slate-700" />
            <h3 className="text-sm font-bold text-slate-900">
              Direct Bank Transfer (NEFT / IMPS / RTGS)
            </h3>
          </div>
          <dl className="grid grid-cols-2 gap-y-2 text-xs">
            <dt className="text-slate-500">Account Name</dt>
            <dd className="font-semibold text-slate-900 text-right">
              {settings.accountName}
            </dd>
            <dt className="text-slate-500">Bank</dt>
            <dd className="font-semibold text-slate-900 text-right">
              {settings.bankName}
            </dd>
            <dt className="text-slate-500">Account Number</dt>
            <dd className="font-mono font-semibold text-slate-900 text-right">
              {settings.accountNumber}
            </dd>
            <dt className="text-slate-500">IFSC Code</dt>
            <dd className="font-mono font-semibold text-slate-900 text-right">
              {settings.ifscCode}
            </dd>
          </dl>

          {(invoice.notes || invoice.terms) && (
            <div className="pt-2 border-t border-slate-100 space-y-1.5 text-xs text-slate-600">
              {invoice.notes && (
                <p>
                  <span className="font-semibold text-slate-800">Notes: </span>
                  {invoice.notes}
                </p>
              )}
              {invoice.terms && (
                <p>
                  <span className="font-semibold text-slate-800">Terms: </span>
                  {invoice.terms}
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
