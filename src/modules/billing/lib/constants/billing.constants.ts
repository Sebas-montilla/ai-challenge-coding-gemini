import type { PaymentStatus, PlanTier, SubscriptionPlan } from "../types/billing.types";

export const PLAN_CATALOG: Record<PlanTier, SubscriptionPlan> = {
  STARTER: {
    tier: "STARTER",
    name: "Starter",
    tagline: "For early-stage API products validating metered billing.",
    monthlyPriceCents: 4900,
    includedApiRequests: 250_000,
    includedSeats: 3,
    features: [
      "250,000 monthly API requests",
      "3 workspace members",
      "Standard webhook retries",
    ],
  },
  GROWTH: {
    tier: "GROWTH",
    name: "Growth",
    tagline: "Predictable quotas and automated proration for scaling teams.",
    monthlyPriceCents: 19900,
    includedApiRequests: 1_000_000,
    includedSeats: 15,
    features: [
      "1,000,000 monthly API requests",
      "15 workspace members",
      "Real-time overage alerts & proration",
    ],
  },
  ENTERPRISE: {
    tier: "ENTERPRISE",
    name: "Enterprise",
    tagline: "High-throughput metering with custom SLAs and audit controls.",
    monthlyPriceCents: 79900,
    includedApiRequests: 5_000_000,
    includedSeats: 100,
    features: [
      "5,000,000 monthly API requests",
      "100 workspace members & RBAC",
      "Dedicated ingestion throughput",
    ],
  },
};

export const PLAN_ORDER: readonly PlanTier[] = ["STARTER", "GROWTH", "ENTERPRISE"] as const;

export const PAYMENT_STATUS_TRANSITIONS: Record<PaymentStatus, readonly PaymentStatus[]> = {
  DRAFT: ["OPEN", "VOID"],
  OPEN: ["PAID", "PAST_DUE", "VOID"],
  PAST_DUE: ["PAID", "VOID"],
  PAID: [],
  VOID: [],
};

/** Default tax rate in basis points (825 = 8.25%). */
export const DEFAULT_TAX_RATE_BPS = 825;

export const INVOICE_NET_TERMS_DAYS = 14;
