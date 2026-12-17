import { BILLING_QUERY_KEYS } from "./billing";
import { USAGE_METERING_QUERY_KEYS } from "./usage-metering";
import { TENANTS_QUERY_KEYS } from "./tenants";

export const QUERY_KEYS = {
  BILLING: BILLING_QUERY_KEYS,
  USAGE_METERING: USAGE_METERING_QUERY_KEYS,
  TENANTS: TENANTS_QUERY_KEYS,
} as const;
