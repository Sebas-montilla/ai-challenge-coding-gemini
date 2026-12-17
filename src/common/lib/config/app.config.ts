import type { CurrencyCode, TenantId } from "@/common/lib/types/shared.types";

export interface AppConfig {
  appName: string;
  tagline: string;
  defaultTenantId: TenantId;
  defaultCurrency: CurrencyCode;
}

export const APP_CONFIG: AppConfig = {
  appName: "PulseLedger",
  tagline: "Multi-tenant subscription billing & usage metering",
  defaultTenantId: "ten_acme_cloud",
  defaultCurrency: "USD",
};
