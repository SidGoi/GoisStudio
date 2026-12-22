import { Suspense } from "react";
import { connection } from "next/server";
import { AppShell } from "@/components/AppShell";
import { PageSkeleton } from "@/components/PageSkeleton";
import { SettingsClient } from "@/components/SettingsClient";
import { isNeonConfigured } from "@/db";
import { getStudioSettings } from "@/lib/store";

async function SettingsContent() {
  await connection();
  const settings = await getStudioSettings();
  const storageMode = isNeonConfigured() ? "neon" : "demo";
  return (
    <SettingsClient initialSettings={settings} storageMode={storageMode} />
  );
}

export default function SettingsPage() {
  return (
    <AppShell storageMode={isNeonConfigured() ? "neon" : "demo"}>
      <Suspense fallback={<PageSkeleton />}>
        <SettingsContent />
      </Suspense>
    </AppShell>
  );
}
