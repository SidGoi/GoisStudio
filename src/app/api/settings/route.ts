import { NextRequest, NextResponse, connection } from "next/server";
import { getStudioSettings, updateStudioSettings } from "@/lib/store";

export async function GET() {
  await connection();
  try {
    const settings = await getStudioSettings();
    return NextResponse.json(settings);
  } catch (err) {
    console.error("GET /api/settings error:", err);
    return NextResponse.json(
      { error: "Failed to load studio settings" },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const updated = await updateStudioSettings({
      studioName: body.studioName,
      tagline: body.tagline,
      ownerName: body.ownerName,
      email: body.email,
      phone: body.phone,
      address: body.address,
      gstin: body.gstin,
      defaultCurrency: body.defaultCurrency,
      defaultTaxRate:
        body.defaultTaxRate !== undefined
          ? Number(body.defaultTaxRate)
          : undefined,
      defaultTaxLabel: body.defaultTaxLabel,
      invoicePrefix: body.invoicePrefix,
      paymentTermsDays:
        body.paymentTermsDays !== undefined
          ? Number(body.paymentTermsDays)
          : undefined,
      bankName: body.bankName,
      accountName: body.accountName,
      accountNumber: body.accountNumber,
      ifscCode: body.ifscCode,
      upiId: body.upiId,
      paytmQrImage: body.paytmQrImage,
      autoRemindEnabled: body.autoRemindEnabled,
      reminderIntervalDays:
        body.reminderIntervalDays !== undefined
          ? Number(body.reminderIntervalDays)
          : undefined,
      reminderEmailSubject: body.reminderEmailSubject,
      reminderEmailBody: body.reminderEmailBody,
    });
    return NextResponse.json(updated);
  } catch (err) {
    console.error("PUT /api/settings error:", err);
    return NextResponse.json(
      { error: "Failed to save studio settings" },
      { status: 500 }
    );
  }
}
