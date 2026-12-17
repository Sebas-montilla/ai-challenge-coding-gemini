export const USAGE_METERING_QUERY_KEYS = {
  ALL: ["USAGE_METERING"] as const,
  OVERVIEW: (tenantId: string) => ["USAGE_METERING", "OVERVIEW", tenantId] as const,
  QUOTAS: (tenantId: string) => ["USAGE_METERING", "QUOTAS", tenantId] as const,
  ALERTS: (tenantId: string) => ["USAGE_METERING", "ALERTS", tenantId] as const,
  EVENTS: (tenantId: string) => ["USAGE_METERING", "EVENTS", tenantId] as const,
} as const;
