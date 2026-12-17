"use client";

import { useQuery } from "@tanstack/react-query";
import { QUERY_KEYS } from "@/common/lib/constants";
import type { TenantId } from "@/common/lib/types/shared.types";
import { fetchTenantBillingOverview } from "../services/billing-client.service";

export const useBillingOverview = (tenantId: TenantId) =>
  useQuery({
    queryKey: QUERY_KEYS.BILLING.INVOICES(tenantId),
    queryFn: () => fetchTenantBillingOverview(tenantId),
  });
