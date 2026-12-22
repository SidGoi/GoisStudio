import { NextRequest, NextResponse } from "next/server";
import { sendInvoiceReminder } from "@/lib/reminders";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const numericId = Number(id);
    if (!Number.isInteger(numericId)) {
      return NextResponse.json({ error: "Invalid invoice ID" }, { status: 400 });
    }
    const body = await request.json().catch(() => ({}));
    const result = await sendInvoiceReminder({
      invoiceId: numericId,
      channel: body.channel ?? "email",
      customSubject: body.subject,
      customMessage: body.message,
    });
    return NextResponse.json(result);
  } catch (err) {
    console.error("POST /api/invoices/[id]/remind error:", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to send reminder",
      },
      { status: 400 }
    );
  }
}
