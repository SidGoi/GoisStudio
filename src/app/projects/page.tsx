import { Suspense } from "react";
import { connection } from "next/server";
import { AppShell } from "@/components/AppShell";
import { PageSkeleton } from "@/components/PageSkeleton";
import { ProjectsManager } from "@/components/ProjectsManager";
import { isNeonConfigured } from "@/db";
import { getStudioSettings, listClients, listProjects } from "@/lib/store";

async function ProjectsContent() {
  await connection();
  const [projects, clients, settings] = await Promise.all([
    listProjects(),
    listClients(),
    getStudioSettings(),
  ]);
  return (
    <ProjectsManager
      initialProjects={projects}
      clients={clients}
      currency={settings.defaultCurrency}
    />
  );
}

export default function ProjectsPage() {
  return (
    <AppShell storageMode={isNeonConfigured() ? "neon" : "demo"}>
      <Suspense fallback={<PageSkeleton />}>
        <ProjectsContent />
      </Suspense>
    </AppShell>
  );
}
