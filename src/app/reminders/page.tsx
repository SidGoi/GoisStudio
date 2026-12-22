import { Suspense } from "react";
import { connection } from "next/server";
import { AppShell } from "@/components/AppShell";
import { PageSkeleton } from "@/components/PageSkeleton";
import { RemindersClient } from "@/components/RemindersClient";
import { isNeonConfigured } from "@/db";
import {
  getStudioSettings,
  listInvoices,
  listReminderLogs,
} from "@/lib/store";

async function RemindersContent() {
  await connection();
  const [invoices, logs, settings] = await Promise.all([
    listInvoices(),
    listReminderLogs(),
    getStudioSettings(),
  ]);
  const overdue = invoices.filter(
    (inv) => inv.computedStatus === "overdue" && inv.balanceDue > 0
  );

  return (
    <RemindersClient
      initialOverdue={overdue}
      initialLogs={logs}
      settings={settings}
    />
  );
}

export default function RemindersPage() {
  return (
    <AppShell storageMode={isNeonConfigured() ? "neon" : "demo"}>
      <Suspense fallback={<PageSkeleton />}>
        <RemindersContent />
      </Suspense>
    </AppShell>
  );
}
