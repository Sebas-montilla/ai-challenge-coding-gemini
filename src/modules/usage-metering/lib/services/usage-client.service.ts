import type { TenantId } from "@/common/lib/types/shared.types";
import type { UsageOverview } from "../types/usage-metering.types";

export async function fetchTenantUsageOverview(
  tenantId: TenantId
): Promise<UsageOverview> {
  const response = await fetch(
    `/api/v1/usage/events?tenantId=${encodeURIComponent(tenantId)}`
  );

  if (!response.ok) {
    throw new Error(`Failed to fetch usage overview (${response.status})`);
  }

  return (await response.json()) as UsageOverview;
}
