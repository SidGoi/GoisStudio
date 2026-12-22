import { NextRequest, NextResponse, connection } from "next/server";
import {
  createInvoice,
  getNextInvoiceNumber,
  listInvoices,
} from "@/lib/store";

export async function GET(request: NextRequest) {
  await connection();
  try {
    const nextNumberOnly =
      request.nextUrl.searchParams.get("nextNumber") === "true";
    if (nextNumberOnly) {
      const nextNumber = await getNextInvoiceNumber();
      return NextResponse.json({ nextNumber });
    }
    const invoices = await listInvoices();
    return NextResponse.json(invoices);
  } catch (err) {
    console.error("GET /api/invoices error:", err);
    return NextResponse.json(
      { error: "Failed to load invoices" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    if (!body?.clientId || !Array.isArray(body?.items) || body.items.length === 0) {
      return NextResponse.json(
        { error: "Client and at least one invoice line item are required." },
        { status: 400 }
      );
    }
    const created = await createInvoice({
      invoiceNumber: body.invoiceNumber,
      clientId: Number(body.clientId),
      projectId: body.projectId ? Number(body.projectId) : null,
      issueDate: body.issueDate || new Date().toISOString().slice(0, 10),
      dueDate: body.dueDate || new Date().toISOString().slice(0, 10),
      status: body.status,
      currency: body.currency,
      discountType: body.discountType,
      discountValue: Number(body.discountValue) || 0,
      taxRate:
        body.taxRate !== undefined ? Number(body.taxRate) : undefined,
      taxLabel: body.taxLabel,
      notes: body.notes,
      terms: body.terms,
      includePaytmQr: body.includePaytmQr,
      upiId: body.upiId,
      items: body.items,
    });
    return NextResponse.json(created, { status: 201 });
  } catch (err) {
    console.error("POST /api/invoices error:", err);
    return NextResponse.json(
      { error: "Failed to create invoice" },
      { status: 500 }
    );
  }
}
