import { NextResponse, connection } from "next/server";
import { getDashboardSummary } from "@/lib/store";

export async function GET() {
  await connection();
  try {
    const summary = await getDashboardSummary();
    return NextResponse.json(summary);
  } catch (err) {
    console.error("GET /api/dashboard error:", err);
    return NextResponse.json(
      { error: "Failed to load dashboard summary" },
      { status: 500 }
    );
  }
}
