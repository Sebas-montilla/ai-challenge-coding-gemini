"use client";

import { useQuery } from "@tanstack/react-query";
import { QUERY_KEYS } from "@/common/lib/constants";
import type { TenantId } from "@/common/lib/types/shared.types";
import { fetchTenantWorkspace } from "../services/tenant-client.service";

export const useTenantWorkspace = (tenantId: TenantId) =>
  useQuery({
    queryKey: QUERY_KEYS.TENANTS.DETAIL(tenantId),
    queryFn: () => fetchTenantWorkspace(tenantId),
  });
