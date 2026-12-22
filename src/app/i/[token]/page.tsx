import { notFound } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { InvoiceDocument } from "@/components/InvoiceDocument";
import { PageSkeleton } from "@/components/PageSkeleton";
import { PrintButton } from "@/components/PrintButton";
import { getInvoiceByShareToken, getStudioSettings } from "@/lib/store";

async function PublicInvoiceContent({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  await connection();
  const { token } = await params;
  const [invoice, settings] = await Promise.all([
    getInvoiceByShareToken(token),
    getStudioSettings(),
  ]);
  if (!invoice) notFound();

  return (
    <div className="min-h-screen bg-slate-100 py-6 px-4 sm:px-6">
      <div className="mx-auto max-w-4xl space-y-4">
        <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-xs">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-white font-bold text-xs">
              GS
            </div>
            <div>
              <p className="text-sm font-bold text-slate-900">
                {settings.studioName} Client Checkout
              </p>
              <p className="text-xs text-slate-500">
                Scan Paytm QR below or print invoice PDF
              </p>
            </div>
          </div>
          <PrintButton label="Download / Print PDF" />
        </div>

        <InvoiceDocument invoice={invoice} settings={settings} />
      </div>
    </div>
  );
}

export default function PublicInvoicePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-4xl p-6">
          <PageSkeleton />
        </div>
      }
    >
      <PublicInvoiceContent params={params} />
    </Suspense>
  );
}
