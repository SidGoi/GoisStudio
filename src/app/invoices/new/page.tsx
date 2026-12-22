import { Suspense } from "react";
import { connection } from "next/server";
import { AppShell } from "@/components/AppShell";
import { InvoiceBuilder } from "@/components/InvoiceBuilder";
import { PageSkeleton } from "@/components/PageSkeleton";
import { isNeonConfigured } from "@/db";
import {
  getNextInvoiceNumber,
  getStudioSettings,
  listClients,
  listProjects,
} from "@/lib/store";

async function NewInvoiceContent({
  searchParams,
}: {
  searchParams: Promise<{ clientId?: string; projectId?: string }>;
}) {
  await connection();
  const sp = await searchParams;
  const [clients, projects, settings, nextNumber] = await Promise.all([
    listClients(),
    listProjects(),
    getStudioSettings(),
    getNextInvoiceNumber(),
  ]);

  return (
    <InvoiceBuilder
      clients={clients}
      projects={projects}
      settings={settings}
      defaultInvoiceNumber={nextNumber}
      initialClientId={sp.clientId ? Number(sp.clientId) : null}
      initialProjectId={sp.projectId ? Number(sp.projectId) : null}
    />
  );
}

export default function NewInvoicePage({
  searchParams,
}: {
  searchParams: Promise<{ clientId?: string; projectId?: string }>;
}) {
  return (
    <AppShell storageMode={isNeonConfigured() ? "neon" : "demo"}>
      <Suspense fallback={<PageSkeleton />}>
        <NewInvoiceContent searchParams={searchParams} />
      </Suspense>
    </AppShell>
  );
}
