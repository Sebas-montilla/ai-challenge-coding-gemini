import { NextRequest, NextResponse } from "next/server";
import { APP_CONFIG } from "@/common/lib/config/app.config";
import { registerBillingEventHandlers } from "@/modules/billing";
import {
  getTenantUsageOverview,
  ingestUsageBatchSchema,
  ingestUsageEvents,
} from "@/modules/usage-metering";

export async function GET(request: NextRequest) {
  const tenantId =
    request.nextUrl.searchParams.get("tenantId") ?? APP_CONFIG.defaultTenantId;

  const overview = await getTenantUsageOverview(tenantId);
  return NextResponse.json(overview);
}

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = ingestUsageBatchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten().fieldErrors },
      { status: 400 }
    );
  }

  registerBillingEventHandlers();
  const result = await ingestUsageEvents(parsed.data);

  if (result.throttledCount > 0 && result.acceptedCount === 0) {
    return NextResponse.json(
      {
        error:
          "48-hour quota grace period expired. Non-critical API requests are hard-throttled.",
        ...result,
      },
      {
        status: 429,
        headers: {
          "Retry-After": "3600",
        },
      }
    );
  }

  return NextResponse.json(result, { status: 201 });
}
