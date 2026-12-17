export const TENANTS_QUERY_KEYS = {
  ALL: ["TENANTS"] as const,
  DETAIL: (tenantId: string) => ["TENANTS", "DETAIL", tenantId] as const,
  MEMBERS: (tenantId: string) => ["TENANTS", "MEMBERS", tenantId] as const,
  API_KEYS: (tenantId: string) => ["TENANTS", "API_KEYS", tenantId] as const,
} as const;
