import { notFound } from "next/navigation";
import { Suspense } from "react";
import { connection } from "next/server";
import { AppShell } from "@/components/AppShell";
import { InvoiceDetailClient } from "@/components/InvoiceDetailClient";
import { PageSkeleton } from "@/components/PageSkeleton";
import { isNeonConfigured } from "@/db";
import { getInvoiceById, getStudioSettings } from "@/lib/store";

async function InvoiceDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();
  const { id } = await params;
  const numericId = Number(id);
  if (!Number.isInteger(numericId)) notFound();

  const [invoice, settings] = await Promise.all([
    getInvoiceById(numericId),
    getStudioSettings(),
  ]);
  if (!invoice) notFound();

  return <InvoiceDetailClient initialInvoice={invoice} settings={settings} />;
}

export default function InvoiceDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <AppShell storageMode={isNeonConfigured() ? "neon" : "demo"}>
      <Suspense fallback={<PageSkeleton />}>
        <InvoiceDetailContent params={params} />
      </Suspense>
    </AppShell>
  );
}
