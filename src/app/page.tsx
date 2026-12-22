import { Suspense } from "react";
import { connection } from "next/server";
import { AppShell } from "@/components/AppShell";
import { DashboardClient } from "@/components/DashboardClient";
import { PageSkeleton } from "@/components/PageSkeleton";
import { isNeonConfigured } from "@/db";
import { getDashboardSummary } from "@/lib/store";

async function DashboardContent() {
  await connection();
  const summary = await getDashboardSummary();
  return <DashboardClient initialSummary={summary} />;
}

export default function HomePage() {
  const storageMode = isNeonConfigured() ? "neon" : "demo";
  return (
    <AppShell storageMode={storageMode}>
      <Suspense fallback={<PageSkeleton />}>
        <DashboardContent />
      </Suspense>
    </AppShell>
  );
}
