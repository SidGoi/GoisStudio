import { NextRequest, NextResponse, connection } from "next/server";
import { runAutomatedOverdueReminders } from "@/lib/reminders";

function isAuthorized(request: NextRequest): boolean {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) return true;
  const authHeader = request.headers.get("authorization");
  if (authHeader === `Bearer ${secret}`) return true;
  const querySecret = request.nextUrl.searchParams.get("secret");
  return querySecret === secret;
}

export async function GET(request: NextRequest) {
  await connection();
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const summary = await runAutomatedOverdueReminders({ force: false });
    return NextResponse.json({ ok: true, ...summary });
  } catch (err) {
    console.error("CRON /api/cron/reminders error:", err);
    return NextResponse.json(
      { error: "Cron reminder execution failed" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  return GET(request);
}
