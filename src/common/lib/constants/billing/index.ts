export const BILLING_QUERY_KEYS = {
  ALL: ["BILLING"] as const,
  OVERVIEW: (tenantId: string) => ["BILLING", "OVERVIEW", tenantId] as const,
  PLANS: ["BILLING", "PLANS"] as const,
  INVOICES: (tenantId: string) => ["BILLING", "INVOICES", tenantId] as const,
  INVOICE_DETAIL: (tenantId: string, invoiceId: string) =>
    ["BILLING", "INVOICE_DETAIL", tenantId, invoiceId] as const,
  PRORATION_PREVIEW: (tenantId: string, targetPlanTier: string) =>
    ["BILLING", "PRORATION_PREVIEW", tenantId, targetPlanTier] as const,
} as const;
