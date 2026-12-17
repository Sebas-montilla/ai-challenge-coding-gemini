"use client";

import { useQuery } from "@tanstack/react-query";
import { QUERY_KEYS } from "@/common/lib/constants";
import type { TenantId } from "@/common/lib/types/shared.types";
import { fetchTenantUsageOverview } from "../services/usage-client.service";

export const useUsageOverview = (tenantId: TenantId) =>
  useQuery({
    queryKey: QUERY_KEYS.USAGE_METERING.OVERVIEW(tenantId),
    queryFn: () => fetchTenantUsageOverview(tenantId),
  });
