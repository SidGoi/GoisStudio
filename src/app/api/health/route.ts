import { NextResponse, connection } from "next/server";
import { isNeonConfigured } from "@/db";

export async function GET() {
  await connection();
  return NextResponse.json({
    ok: true,
    studio: "Gois Studio",
    storageMode: isNeonConfigured() ? "neon" : "demo",
    timestamp: new Date().toISOString(),
  });
}
