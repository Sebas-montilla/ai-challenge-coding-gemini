import { NextRequest, NextResponse } from "next/server";
import { APP_CONFIG } from "@/common/lib/config/app.config";
import {
  generateInvoiceSchema,
  generateTenantInvoice,
  getTenantBillingOverview,
} from "@/modules/billing";

export async function GET(request: NextRequest) {
  const tenantId =
    request.nextUrl.searchParams.get("tenantId") ?? APP_CONFIG.defaultTenantId;

  try {
    const overview = await getTenantBillingOverview(tenantId);
    return NextResponse.json(overview);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to fetch invoices" },
      { status: 404 }
    );
  }
}

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = generateInvoiceSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  try {
    const invoice = await generateTenantInvoice(parsed.data);
    return NextResponse.json(invoice, { status: 201 });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to generate invoice" },
      { status: 422 }
    );
  }
}
