"use client";

import { useTenantSessionStore } from "@/common/lib/stores/tenant-session.store";

export function useActiveTenant() {
  const activeTenantId = useTenantSessionStore((state) => state.activeTenantId);
  const setActiveTenantId = useTenantSessionStore(
    (state) => state.setActiveTenantId
  );

  return { activeTenantId, setActiveTenantId };
}
