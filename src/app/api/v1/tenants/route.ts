import { NextRequest, NextResponse } from "next/server";
import { APP_CONFIG } from "@/common/lib/config/app.config";
import { getTenantWorkspace } from "@/modules/tenants";

export async function GET(request: NextRequest) {
  const tenantId =
    request.nextUrl.searchParams.get("tenantId") ?? APP_CONFIG.defaultTenantId;

  try {
    const workspace = await getTenantWorkspace(tenantId);
    return NextResponse.json(workspace);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Tenant not found" },
      { status: 404 }
    );
  }
}
