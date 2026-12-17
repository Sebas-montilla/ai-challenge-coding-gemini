"use client";

import { create } from "zustand";
import { APP_CONFIG } from "@/common/lib/config/app.config";
import type { TenantId } from "@/common/lib/types/shared.types";

interface TenantSessionState {
  activeTenantId: TenantId;
  setActiveTenantId: (tenantId: TenantId) => void;
}

export const useTenantSessionStore = create<TenantSessionState>((set) => ({
  activeTenantId: APP_CONFIG.defaultTenantId,
  setActiveTenantId: (activeTenantId) => set({ activeTenantId }),
}));
