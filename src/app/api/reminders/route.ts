import { NextRequest, NextResponse, connection } from "next/server";
import { runAutomatedOverdueReminders } from "@/lib/reminders";
import { listInvoices, listReminderLogs } from "@/lib/store";

export async function GET() {
  await connection();
  try {
    const [logs, invoices] = await Promise.all([
      listReminderLogs(),
      listInvoices(),
    ]);
    const overdue = invoices.filter(
      (inv) => inv.computedStatus === "overdue" && inv.balanceDue > 0
    );
    return NextResponse.json({ overdue, logs });
  } catch (err) {
    console.error("GET /api/reminders error:", err);
    return NextResponse.json(
      { error: "Failed to load reminders" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const result = await runAutomatedOverdueReminders({
      force: Boolean(body.force),
    });
    return NextResponse.json(result);
  } catch (err) {
    console.error("POST /api/reminders error:", err);
    return NextResponse.json(
      { error: "Failed to run automated reminders" },
      { status: 500 }
    );
  }
}
