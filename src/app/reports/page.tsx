import { Suspense } from "react";
import { connection } from "next/server";
import { AppShell } from "@/components/AppShell";
import { PageSkeleton } from "@/components/PageSkeleton";
import { ReportsClient } from "@/components/ReportsClient";
import { isNeonConfigured } from "@/db";
import { getMonthlyClientReport, listClients } from "@/lib/store";

async function ReportsContent() {
  await connection();
  const currentMonth = new Date().toISOString().slice(0, 7);
  const [report, clients] = await Promise.all([
    getMonthlyClientReport({ month: currentMonth, category: "all" }),
    listClients(),
  ]);
  return <ReportsClient initialReport={report} clients={clients} />;
}

export default function ReportsPage() {
  return (
    <AppShell storageMode={isNeonConfigured() ? "neon" : "demo"}>
      <Suspense fallback={<PageSkeleton />}>
        <ReportsContent />
      </Suspense>
    </AppShell>
  );
}
