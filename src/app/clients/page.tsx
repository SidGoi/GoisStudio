import { Suspense } from "react";
import { connection } from "next/server";
import { AppShell } from "@/components/AppShell";
import { ClientsManager } from "@/components/ClientsManager";
import { PageSkeleton } from "@/components/PageSkeleton";
import { isNeonConfigured } from "@/db";
import {
  getStudioSettings,
  listClients,
  listInvoices,
  listProjects,
} from "@/lib/store";

async function ClientsContent() {
  await connection();
  const [clients, projects, invoices, settings] = await Promise.all([
    listClients(),
    listProjects(),
    listInvoices(),
    getStudioSettings(),
  ]);
  return (
    <ClientsManager
      initialClients={clients}
      projects={projects}
      invoices={invoices}
      currency={settings.defaultCurrency}
    />
  );
}

export default function ClientsPage() {
  return (
    <AppShell storageMode={isNeonConfigured() ? "neon" : "demo"}>
      <Suspense fallback={<PageSkeleton />}>
        <ClientsContent />
      </Suspense>
    </AppShell>
  );
}
