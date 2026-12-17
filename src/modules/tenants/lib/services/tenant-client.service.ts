import type { TenantId } from "@/common/lib/types/shared.types";
import type { TenantWorkspaceOverview } from "../types/tenant.types";

export async function fetchTenantWorkspace(
  tenantId: TenantId
): Promise<TenantWorkspaceOverview> {
  const response = await fetch(
    `/api/v1/tenants?tenantId=${encodeURIComponent(tenantId)}`
  );

  if (!response.ok) {
    throw new Error(`Failed to fetch workspace (${response.status})`);
  }

  return (await response.json()) as TenantWorkspaceOverview;
}
