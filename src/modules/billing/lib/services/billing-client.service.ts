import type { TenantId } from "@/common/lib/types/shared.types";
import type { BillingOverview } from "../types/billing.types";

export async function fetchTenantBillingOverview(
  tenantId: TenantId
): Promise<BillingOverview> {
  const response = await fetch(
    `/api/v1/billing/invoices?tenantId=${encodeURIComponent(tenantId)}`
  );

  if (!response.ok) {
    throw new Error(`Failed to load billing overview (${response.status})`);
  }

  return (await response.json()) as BillingOverview;
}
