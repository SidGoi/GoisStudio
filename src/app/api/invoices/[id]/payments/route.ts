import { NextRequest, NextResponse } from "next/server";
import { recordInvoicePayment } from "@/lib/store";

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
    const body = await request.json();
    const updated = await recordInvoicePayment({
      invoiceId: numericId,
      amount: Number(body.amount),
      paymentDate: body.paymentDate,
      method: body.method,
      referenceId: body.referenceId,
      notes: body.notes,
    });
    if (!updated) {
      return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
    }
    return NextResponse.json(updated);
  } catch (err) {
    console.error("POST /api/invoices/[id]/payments error:", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to record payment",
      },
      { status: 400 }
    );
  }
}
