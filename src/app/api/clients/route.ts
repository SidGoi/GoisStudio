import { NextRequest, NextResponse, connection } from "next/server";
import { createClient, listClients } from "@/lib/store";

export async function GET() {
  await connection();
  try {
    const clients = await listClients();
    return NextResponse.json(clients);
  } catch (err) {
    console.error("GET /api/clients error:", err);
    return NextResponse.json(
      { error: "Failed to load clients" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    if (!body?.name || !body?.email) {
      return NextResponse.json(
        { error: "Client name and email are required." },
        { status: 400 }
      );
    }
    const client = await createClient({
      name: body.name,
      company: body.company,
      email: body.email,
      phone: body.phone,
      whatsapp: body.whatsapp,
      address: body.address,
      gstin: body.gstin,
      notes: body.notes,
    });
    return NextResponse.json(client, { status: 201 });
  } catch (err) {
    console.error("POST /api/clients error:", err);
    return NextResponse.json(
      { error: "Failed to create client" },
      { status: 500 }
    );
  }
}
