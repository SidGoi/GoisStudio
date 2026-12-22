import { Suspense } from "react";
import { connection } from "next/server";
import { AppShell } from "@/components/AppShell";
import { InvoicesListClient } from "@/components/InvoicesListClient";
import { PageSkeleton } from "@/components/PageSkeleton";
import { isNeonConfigured } from "@/db";
import { listInvoices } from "@/lib/store";

async function InvoicesContent() {
  await connection();
  const invoices = await listInvoices();
  return <InvoicesListClient initialInvoices={invoices} />;
}

export default function InvoicesPage() {
  return (
    <AppShell storageMode={isNeonConfigured() ? "neon" : "demo"}>
      <Suspense fallback={<PageSkeleton />}>
        <InvoicesContent />
      </Suspense>
    </AppShell>
  );
}
