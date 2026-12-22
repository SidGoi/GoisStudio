"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowLeft, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import {
  calculateInvoiceTotals,
  formatMoney,
  PROJECT_CATEGORY_META,
} from "@/lib/billing";
import type {
  Client,
  DiscountType,
  Project,
  ProjectCategory,
  StudioSettings,
} from "@/lib/types";
import { PaytmQrCard } from "./PaytmQrCard";

interface InvoiceBuilderProps {
  clients: Client[];
  projects: Project[];
  settings: StudioSettings;
  defaultInvoiceNumber: string;
  initialClientId?: number | null;
  initialProjectId?: number | null;
}

interface LineItemDraft {
  description: string;
  category: ProjectCategory;
  quantity: number;
  unitPrice: number;
}

function addDaysIso(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export function InvoiceBuilder({
  clients,
  projects,
  settings,
  defaultInvoiceNumber,
  initialClientId,
  initialProjectId,
}: InvoiceBuilderProps) {
  const router = useRouter();
  const matchedProject = initialProjectId
    ? projects.find((p) => p.id === initialProjectId) ?? null
    : null;

  const [invoiceNumber, setInvoiceNumber] = useState(defaultInvoiceNumber);
  const [clientId, setClientId] = useState<number>(
    matchedProject?.clientId || initialClientId || clients[0]?.id || 0
  );
  const [projectId, setProjectId] = useState<number | "">(
    matchedProject?.id ?? ""
  );
  const [issueDate, setIssueDate] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [dueDate, setDueDate] = useState(
    addDaysIso(settings.paymentTermsDays || 14)
  );
  const [currency, setCurrency] = useState(settings.defaultCurrency || "INR");
  const [status, setStatus] = useState<"draft" | "sent">("sent");

  const [items, setItems] = useState<LineItemDraft[]>([
    matchedProject
      ? {
          description: matchedProject.title,
          category: matchedProject.category,
          quantity: 1,
          unitPrice: matchedProject.budget || 25000,
        }
      : {
          description: "Web Design & Development Milestone",
          category: "web_development",
          quantity: 1,
          unitPrice: 35000,
        },
  ]);

  const [discountType, setDiscountType] = useState<DiscountType>("percentage");
  const [discountValue, setDiscountValue] = useState<number>(0);
  const [taxLabel, setTaxLabel] = useState(settings.defaultTaxLabel || "GST");
  const [taxRate, setTaxRate] = useState<number>(settings.defaultTaxRate ?? 18);
  const [includePaytmQr, setIncludePaytmQr] = useState(true);
  const [upiId, setUpiId] = useState(settings.upiId || "goisstudio@paytm");
  const [notes, setNotes] = useState("");
  const [terms, setTerms] = useState(
    `Payment due within ${settings.paymentTermsDays || 14} days. Instant payment supported via Paytm QR / UPI.`
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const clientProjects = projects.filter((p) => p.clientId === clientId);

  const totals = calculateInvoiceTotals({
    items,
    discountType,
    discountValue,
    taxRate,
  });

  const handleProjectChange = (nextProjectId: string) => {
    const numId = nextProjectId ? Number(nextProjectId) : "";
    setProjectId(numId);
    if (numId) {
      const proj = projects.find((p) => p.id === numId);
      if (proj) {
        setClientId(proj.clientId);
        if (items.length === 1 && items[0].unitPrice === 35000) {
          setItems([
            {
              description: proj.title,
              category: proj.category,
              quantity: 1,
              unitPrice: proj.budget || 25000,
            },
          ]);
        }
      }
    }
  };

  const updateItem = (idx: number, patch: Partial<LineItemDraft>) => {
    setItems((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, ...patch } : item))
    );
  };

  const addItem = () => {
    setItems((prev) => [
      ...prev,
      {
        description: "",
        category: "web_development",
        quantity: 1,
        unitPrice: 0,
      },
    ]);
  };

  const removeItem = (idx: number) => {
    if (items.length === 1) return;
    setItems((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientId) {
      setError("Please select a client.");
      return;
    }
    if (items.some((it) => !it.description.trim())) {
      setError("Each line item needs a description.");
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/invoices", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          invoiceNumber,
          clientId,
          projectId: projectId === "" ? null : projectId,
          issueDate,
          dueDate,
          status,
          currency,
          discountType,
          discountValue,
          taxRate,
          taxLabel,
          notes,
          terms,
          includePaytmQr,
          upiId,
          items,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create invoice");
      router.push(`/invoices/${data.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create invoice");
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            href="/invoices"
            className="rounded-xl border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
              Create Gois Studio Invoice
            </h1>
            <p className="text-xs sm:text-sm text-slate-500">
              Itemized billing, discounts, GST calculation & instant Paytm QR
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as "draft" | "sent")}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700"
          >
            <option value="sent">Mark as Sent</option>
            <option value="draft">Save as Draft</option>
          </select>
          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-slate-900 px-5 py-2.5 text-xs font-semibold text-white shadow-xs hover:bg-slate-800 disabled:opacity-50"
          >
            {saving ? "Generating..." : "Generate Invoice"}
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Form Column */}
        <div className="lg:col-span-2 space-y-5">
          {/* Client & Invoice Metadata */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
            <h2 className="text-sm font-bold text-slate-900">
              Client & Invoice Details
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Client *
                </label>
                <select
                  required
                  value={clientId}
                  onChange={(e) => {
                    setClientId(Number(e.target.value));
                    setProjectId("");
                  }}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                >
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.company ? `${c.company} (${c.name})` : c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Linked Project (Optional)
                </label>
                <select
                  value={projectId}
                  onChange={(e) => handleProjectChange(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                >
                  <option value="">— General / No specific project —</option>
                  {clientProjects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Invoice #
                </label>
                <input
                  required
                  value={invoiceNumber}
                  onChange={(e) => setInvoiceNumber(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-mono font-semibold"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Currency
                </label>
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm"
                >
                  <option value="INR">INR (₹)</option>
                  <option value="USD">USD ($)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Issue Date
                </label>
                <input
                  type="date"
                  required
                  value={issueDate}
                  onChange={(e) => setIssueDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Due Date
                </label>
                <input
                  type="date"
                  required
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
            </div>
          </div>

          {/* Itemized Costs */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">
                Itemized Line Items
              </h2>
              <button
                type="button"
                onClick={addItem}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Item
              </button>
            </div>

            <div className="space-y-3">
              {items.map((item, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-slate-200 bg-slate-50/60 p-3 space-y-2.5"
                >
                  <div className="flex items-start gap-2">
                    <input
                      required
                      value={item.description}
                      onChange={(e) =>
                        updateItem(idx, { description: e.target.value })
                      }
                      placeholder="Service or deliverable description..."
                      className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
                    />
                    {items.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeItem(idx)}
                        className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 items-center">
                    <select
                      value={item.category}
                      onChange={(e) =>
                        updateItem(idx, {
                          category: e.target.value as ProjectCategory,
                        })
                      }
                      className="col-span-3 sm:col-span-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                    >
                      {Object.entries(PROJECT_CATEGORY_META).map(([k, m]) => (
                        <option key={k} value={k}>
                          {m.shortLabel}
                        </option>
                      ))}
                    </select>

                    <div>
                      <label className="block text-[10px] text-slate-500">
                        Qty / Hrs
                      </label>
                      <input
                        type="number"
                        min="0.1"
                        step="0.1"
                        value={item.quantity}
                        onChange={(e) =>
                          updateItem(idx, {
                            quantity: Number(e.target.value) || 0,
                          })
                        }
                        className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs tabular-nums"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] text-slate-500">
                        Unit Rate
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={item.unitPrice}
                        onChange={(e) =>
                          updateItem(idx, {
                            unitPrice: Number(e.target.value) || 0,
                          })
                        }
                        className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs tabular-nums"
                      />
                    </div>

                    <div className="text-right">
                      <span className="block text-[10px] text-slate-500">
                        Line Total
                      </span>
                      <span className="text-sm font-bold text-slate-900 tabular-nums">
                        {formatMoney(totals.lineAmounts[idx] ?? 0, currency)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Discounts, Taxes & Notes */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
            <h2 className="text-sm font-bold text-slate-900">
              Discounts, Tax & Notes
            </h2>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Discount Type
                </label>
                <select
                  value={discountType}
                  onChange={(e) =>
                    setDiscountType(e.target.value as DiscountType)
                  }
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
                >
                  <option value="percentage">Percentage (%)</option>
                  <option value="fixed">Flat ({currency})</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Discount Value
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.5"
                  value={discountValue}
                  onChange={(e) =>
                    setDiscountValue(Number(e.target.value) || 0)
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Tax Label
                </label>
                <input
                  value={taxLabel}
                  onChange={(e) => setTaxLabel(e.target.value)}
                  placeholder="GST"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Tax Rate (%)
                </label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="0.5"
                  value={taxRate}
                  onChange={(e) => setTaxRate(Number(e.target.value) || 0)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm tabular-nums"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Notes for Client
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Thank you for choosing Gois Studio!"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Payment Terms
                </label>
                <textarea
                  rows={2}
                  value={terms}
                  onChange={(e) => setTerms(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Right Live Summary & Paytm QR Preview */}
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
            <h2 className="text-sm font-bold text-slate-900">
              Live Calculation
            </h2>

            <div className="space-y-2 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span className="font-medium tabular-nums">
                  {formatMoney(totals.subtotal, currency)}
                </span>
              </div>
              {totals.discountAmount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Discount</span>
                  <span className="font-medium tabular-nums">
                    −{formatMoney(totals.discountAmount, currency)}
                  </span>
                </div>
              )}
              <div className="flex justify-between text-slate-600">
                <span>Taxable Amount</span>
                <span className="font-medium tabular-nums">
                  {formatMoney(totals.taxableAmount, currency)}
                </span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>
                  {taxLabel || "Tax"} ({taxRate}%)
                </span>
                <span className="font-medium tabular-nums">
                  {formatMoney(totals.taxAmount, currency)}
                </span>
              </div>
              <div className="border-t border-slate-200 pt-2 flex justify-between text-lg font-bold text-slate-900">
                <span>Grand Total</span>
                <span className="tabular-nums">
                  {formatMoney(totals.totalAmount, currency)}
                </span>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs space-y-3">
            <label className="flex items-center justify-between cursor-pointer">
              <span className="text-xs font-bold text-slate-900">
                Embed Paytm UPI QR on Invoice
              </span>
              <input
                type="checkbox"
                checked={includePaytmQr}
                onChange={(e) => setIncludePaytmQr(e.target.checked)}
                className="h-4 w-4 accent-slate-900"
              />
            </label>

            {includePaytmQr && (
              <>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Paytm / UPI ID
                  </label>
                  <input
                    value={upiId}
                    onChange={(e) => setUpiId(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-mono"
                  />
                </div>
                <PaytmQrCard
                  upiId={upiId}
                  payeeName={settings.studioName}
                  amount={totals.totalAmount}
                  currency={currency}
                  invoiceNumber={invoiceNumber}
                  customQrImage={settings.paytmQrImage}
                  compact
                />
              </>
            )}
          </div>
        </div>
      </div>
    </form>
  );
}
