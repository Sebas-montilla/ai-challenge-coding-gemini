import type { CurrencyCode, IsoDateString, MoneyCents, TenantId } from "@/common/lib/types/shared.types";

export type PlanTier = "STARTER" | "GROWTH" | "ENTERPRISE";

export type BillingInterval = "MONTHLY" | "ANNUAL";

export type PaymentStatus = "DRAFT" | "OPEN" | "PAID" | "PAST_DUE" | "VOID";

export interface SubscriptionPlan {
  tier: PlanTier;
  name: string;
  tagline: string;
  monthlyPriceCents: MoneyCents;
  includedApiRequests: number;
  includedSeats: number;
  features: string[];
}

export interface TenantSubscription {
  id: string;
  tenantId: TenantId;
  planTier: PlanTier;
  interval: BillingInterval;
  currency: CurrencyCode;
  unitPriceCents: MoneyCents;
  currentPeriodStart: IsoDateString;
  currentPeriodEnd: IsoDateString;
  status: "ACTIVE" | "PAST_DUE" | "CANCELED";
  updatedAt: IsoDateString;
}

export type InvoiceLineItemKind =
  | "SUBSCRIPTION"
  | "PRORATION_CREDIT"
  | "PRORATION_CHARGE"
  | "OVERAGE"
  | "TAX";

export interface InvoiceLineItem {
  id: string;
  description: string;
  kind: InvoiceLineItemKind;
  quantity: number;
  unitAmountCents: MoneyCents;
  totalAmountCents: MoneyCents;
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  tenantId: TenantId;
  subscriptionId: string;
  status: PaymentStatus;
  currency: CurrencyCode;
  periodStart: IsoDateString;
  periodEnd: IsoDateString;
  lineItems: InvoiceLineItem[];
  subtotalCents: MoneyCents;
  taxCents: MoneyCents;
  totalCents: MoneyCents;
  issuedAt: IsoDateString;
  dueAt: IsoDateString;
  paidAt?: IsoDateString;
}

export interface PendingOverageLineItem {
  id: string;
  tenantId: TenantId;
  sourceKey: string;
  metricCode: string;
  description: string;
  overageUnits: number;
  quantity: number;
  unitAmountCents: MoneyCents;
  totalAmountCents: MoneyCents;
  status: "PENDING" | "INVOICED";
  periodStart: IsoDateString;
  periodEnd: IsoDateString;
  updatedAt: IsoDateString;
}

export interface ProrationInput {
  currentPlanTier: PlanTier;
  targetPlanTier: PlanTier;
  currentPriceCents: MoneyCents;
  targetPriceCents: MoneyCents;
  periodStart: IsoDateString;
  periodEnd: IsoDateString;
  effectiveDate: IsoDateString;
  currency: CurrencyCode;
}

export type ProrationDirection = "UPGRADE" | "DOWNGRADE" | "NO_CHANGE";

export interface ProrationPreview {
  direction: ProrationDirection;
  currency: CurrencyCode;
  totalPeriodSeconds: number;
  remainingSeconds: number;
  remainingRatio: number;
  unusedCreditCents: MoneyCents;
  newPlanChargeCents: MoneyCents;
  netAmountCents: MoneyCents;
  lineItems: InvoiceLineItem[];
}

/**
 * Self-contained overage input contract owned by the billing domain so billing
 * never imports internal types from usage-metering.
 */
export interface OverageChargeLineInput {
  description: string;
  quantity: number;
  unitAmountCents: MoneyCents;
  totalAmountCents: MoneyCents;
}

export interface GenerateInvoiceInput {
  tenantId: TenantId;
  periodStart: IsoDateString;
  periodEnd: IsoDateString;
  overageCharges?: OverageChargeLineInput[];
}

export interface BillingOverview {
  tenantId: TenantId;
  subscription: TenantSubscription;
  activePlan: SubscriptionPlan;
  plans: SubscriptionPlan[];
  invoices: Invoice[];
  pendingOverageItems: PendingOverageLineItem[];
  outstandingBalanceCents: MoneyCents;
}
