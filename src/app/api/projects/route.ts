import { NextRequest, NextResponse, connection } from "next/server";
import { createProject, listProjects } from "@/lib/store";

export async function GET() {
  await connection();
  try {
    const projects = await listProjects();
    return NextResponse.json(projects);
  } catch (err) {
    console.error("GET /api/projects error:", err);
    return NextResponse.json(
      { error: "Failed to load projects" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    if (!body?.title || !body?.clientId || !body?.category) {
      return NextResponse.json(
        { error: "Title, client, and category are required." },
        { status: 400 }
      );
    }
    const project = await createProject({
      clientId: Number(body.clientId),
      title: body.title,
      category: body.category,
      status: body.status,
      billingType: body.billingType,
      budget: Number(body.budget) || 0,
      hourlyRate: Number(body.hourlyRate) || 0,
      hoursLogged: Number(body.hoursLogged) || 0,
      startDate: body.startDate,
      dueDate: body.dueDate,
      description: body.description,
    });
    return NextResponse.json(project, { status: 201 });
  } catch (err) {
    console.error("POST /api/projects error:", err);
    return NextResponse.json(
      { error: "Failed to create project" },
      { status: 500 }
    );
  }
}
