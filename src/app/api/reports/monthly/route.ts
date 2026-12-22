import { NextRequest, NextResponse, connection } from "next/server";
import { PROJECT_CATEGORY_META } from "@/lib/billing";
import { getMonthlyClientReport } from "@/lib/store";
import type { ProjectCategory } from "@/lib/types";

function escapeCsv(val: string | number): string {
  const str = String(val);
  if (/[",\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export async function GET(request: NextRequest) {
  await connection();
  try {
    const sp = request.nextUrl.searchParams;
    const month = sp.get("month") || new Date().toISOString().slice(0, 7);
    const clientIdParam = sp.get("clientId");
    const clientId = clientIdParam ? Number(clientIdParam) : null;
    const category = (sp.get("category") || "all") as ProjectCategory | "all";
    const format = sp.get("format") || "json";

    const report = await getMonthlyClientReport({
      month,
      clientId: clientId && !Number.isNaN(clientId) ? clientId : null,
      category,
    });

    if (format === "csv") {
      const headers = [
        "Client Name",
        "Company",
        "Email",
        "Categories",
        "Projects",
        "Invoices Count",
        "Subtotal",
        "Discount",
        "Tax",
        "Total Invoiced",
        "Total Collected",
        "Pending Balance",
      ];
      const lines = [headers.map(escapeCsv).join(",")];
      for (const row of report.rows) {
        lines.push(
          [
            row.clientName,
            row.company,
            row.email,
            row.categories
              .map((c) => PROJECT_CATEGORY_META[c]?.label ?? c)
              .join("; "),
            row.projectTitles.join("; "),
            row.invoiceCount,
            row.subtotal,
            row.discountTotal,
            row.taxTotal,
            row.invoicedTotal,
            row.collectedTotal,
            row.pendingBalance,
          ]
            .map(escapeCsv)
            .join(",")
        );
      }
      const csv = lines.join("\n");
      return new NextResponse(csv, {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="gois-studio-report-${month}.csv"`,
        },
      });
    }

    return NextResponse.json(report);
  } catch (err) {
    console.error("GET /api/reports/monthly error:", err);
    return NextResponse.json(
      { error: "Failed to generate monthly report" },
      { status: 500 }
    );
  }
}
