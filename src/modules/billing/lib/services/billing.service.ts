import { randomUUID } from "node:crypto";
import type { IsoDateString, MoneyCents, TenantId } from "@/common/lib/types/shared.types";
import { domainEventBus } from "@/common/lib/utils/domain-event-bus.util";
import { PLAN_CATALOG, PLAN_ORDER } from "../constants/billing.constants";
import type { BillingRepository } from "../types/billing-repository.types";
import type {
  BillingOverview,
  GenerateInvoiceInput,
  Invoice,
  OverageChargeLineInput,
  PaymentStatus,
  PendingOverageLineItem,
  PlanTier,
  ProrationPreview,
} from "../types/billing.types";
import { buildInvoice, canTransitionPaymentStatus } from "../utils/build-invoice.util";
import { calculateProration } from "../utils/calculate-proration.util";
import { createBillingRepository } from "./billing-repository.service";

const defaultBillingRepository = createBillingRepository();

export async function getTenantBillingOverview(
  tenantId: TenantId,
  repo: BillingRepository = defaultBillingRepository
): Promise<BillingOverview> {
  const subscription = await repo.findSubscriptionByTenant(tenantId);
  if (!subscription) {
    throw new Error(`No active subscription found for tenant "${tenantId}"`);
  }

  const [invoices, pendingOverageItems] = await Promise.all([
    repo.listInvoicesByTenant(tenantId),
    repo.listPendingOverageItems(tenantId),
  ]);

  const activePlan = PLAN_CATALOG[subscription.planTier];
  const plans = PLAN_ORDER.map((tier) => PLAN_CATALOG[tier]);

  const outstandingBalanceCents = invoices
    .filter((inv) => inv.status === "OPEN" || inv.status === "PAST_DUE")
    .reduce((sum, inv) => sum + inv.totalCents, 0);

  return {
    tenantId,
    subscription,
    activePlan,
    plans,
    invoices,
    pendingOverageItems,
    outstandingBalanceCents,
  };
}

export async function getInvoiceDetail(
  tenantId: TenantId,
  invoiceId: string,
  repo: BillingRepository = defaultBillingRepository
): Promise<Invoice | null> {
  return repo.findInvoiceById(tenantId, invoiceId);
}

export async function previewPlanProration(
  tenantId: TenantId,
  targetPlanTier: PlanTier,
  effectiveDate: IsoDateString = new Date().toISOString(),
  repo: BillingRepository = defaultBillingRepository
): Promise<ProrationPreview> {
  const subscription = await repo.findSubscriptionByTenant(tenantId);
  if (!subscription) {
    throw new Error(`No active subscription found for tenant "${tenantId}"`);
  }

  const currentPlan = PLAN_CATALOG[subscription.planTier];
  const targetPlan = PLAN_CATALOG[targetPlanTier];

  return calculateProration({
    currentPlanTier: subscription.planTier,
    targetPlanTier,
    currentPriceCents: currentPlan.monthlyPriceCents,
    targetPriceCents: targetPlan.monthlyPriceCents,
    periodStart: subscription.currentPeriodStart,
    periodEnd: subscription.currentPeriodEnd,
    effectiveDate,
    currency: subscription.currency,
  });
}

export async function recordPendingOverageLineItem(
  input: {
    tenantId: TenantId;
    sourceKey: string;
    metricCode: string;
    description: string;
    overageUnits: number;
    quantity: number;
    unitAmountCents: MoneyCents;
    totalAmountCents: MoneyCents;
    periodStart: IsoDateString;
    periodEnd: IsoDateString;
    updatedAt?: IsoDateString;
  },
  repo: BillingRepository = defaultBillingRepository
): Promise<PendingOverageLineItem> {
  return repo.upsertPendingOverageItem({
    id: `pov_${randomUUID().slice(0, 8)}`,
    tenantId: input.tenantId,
    sourceKey: input.sourceKey,
    metricCode: input.metricCode,
    description: input.description,
    overageUnits: input.overageUnits,
    quantity: input.quantity,
    unitAmountCents: input.unitAmountCents,
    totalAmountCents: input.totalAmountCents,
    status: "PENDING",
    periodStart: input.periodStart,
    periodEnd: input.periodEnd,
    updatedAt: input.updatedAt ?? new Date().toISOString(),
  });
}

export async function changeSubscriptionPlan(
  input: {
    tenantId: TenantId;
    targetPlanTier: PlanTier;
    effectiveDate?: IsoDateString;
  },
  repo: BillingRepository = defaultBillingRepository
): Promise<{ proration: ProrationPreview; adjustmentInvoice: Invoice | null }> {
  const subscription = await repo.findSubscriptionByTenant(input.tenantId);
  if (!subscription) {
    throw new Error(`No active subscription found for tenant "${input.tenantId}"`);
  }

  const effectiveDate = input.effectiveDate ?? new Date().toISOString();
  const proration = await previewPlanProration(
    input.tenantId,
    input.targetPlanTier,
    effectiveDate,
    repo
  );

  if (proration.direction === "NO_CHANGE") {
    return { proration, adjustmentInvoice: null };
  }

  const previousPlanTier = subscription.planTier;
  const targetPlan = PLAN_CATALOG[input.targetPlanTier];
  await repo.saveSubscription({
    ...subscription,
    planTier: input.targetPlanTier,
    unitPriceCents: targetPlan.monthlyPriceCents,
    updatedAt: effectiveDate,
  });

  if (proration.direction === "UPGRADE") {
    await domainEventBus.publish("billing.plan_upgraded", {
      tenantId: input.tenantId,
      previousPlanTier,
      newPlanTier: input.targetPlanTier,
      includedApiRequests: targetPlan.includedApiRequests,
      occurredAt: effectiveDate,
    });
  }

  if (proration.netAmountCents === 0) {
    return { proration, adjustmentInvoice: null };
  }

  const suffix = randomUUID().slice(0, 6).toUpperCase();
  const adjustmentInvoice = buildInvoice({
    id: `inv_pro_${suffix.toLowerCase()}`,
    invoiceNumber: `PL-PRO-${suffix}`,
    tenantId: input.tenantId,
    subscriptionId: subscription.id,
    currency: subscription.currency,
    periodStart: effectiveDate,
    periodEnd: subscription.currentPeriodEnd,
    issuedAt: effectiveDate,
    prorationLines: proration.lineItems,
  });

  const savedInvoice = await repo.saveInvoice(adjustmentInvoice);
  return { proration, adjustmentInvoice: savedInvoice };
}

export async function generateTenantInvoice(
  input: GenerateInvoiceInput,
  repo: BillingRepository = defaultBillingRepository
): Promise<Invoice> {
  const subscription = await repo.findSubscriptionByTenant(input.tenantId);
  if (!subscription) {
    throw new Error(`No active subscription found for tenant "${input.tenantId}"`);
  }

  const pendingItems = await repo.listPendingOverageItems(input.tenantId);
  const pendingCharges: OverageChargeLineInput[] = pendingItems.map((item) => ({
    description: item.description,
    quantity: item.quantity,
    unitAmountCents: item.unitAmountCents,
    totalAmountCents: item.totalAmountCents,
  }));

  const combinedOverages = [...pendingCharges, ...(input.overageCharges ?? [])];

  const activePlan = PLAN_CATALOG[subscription.planTier];
  const suffix = randomUUID().slice(0, 6).toUpperCase();
  const invoice = buildInvoice({
    id: `inv_${suffix.toLowerCase()}`,
    invoiceNumber: `PL-2026-${suffix}`,
    tenantId: input.tenantId,
    subscriptionId: subscription.id,
    currency: subscription.currency,
    periodStart: input.periodStart,
    periodEnd: input.periodEnd,
    issuedAt: new Date().toISOString(),
    baseSubscriptionLine: {
      description: `${activePlan.name} Plan — Monthly Base`,
      amountCents: subscription.unitPriceCents,
    },
    overageCharges: combinedOverages,
  });

  const saved = await repo.saveInvoice(invoice);
  if (pendingItems.length > 0) {
    await repo.markPendingOverageItemsInvoiced(
      input.tenantId,
      pendingItems.map((item) => item.id)
    );
  }
  return saved;
}

export async function recordInvoicePaymentStatus(
  tenantId: TenantId,
  invoiceId: string,
  nextStatus: PaymentStatus,
  repo: BillingRepository = defaultBillingRepository
): Promise<Invoice> {
  const existing = await repo.findInvoiceById(tenantId, invoiceId);
  if (!existing) {
    throw new Error(`Invoice "${invoiceId}" not found for tenant "${tenantId}"`);
  }

  if (!canTransitionPaymentStatus(existing.status, nextStatus)) {
    throw new Error(
      `Invalid payment status transition from "${existing.status}" to "${nextStatus}"`
    );
  }

  const paidAt = nextStatus === "PAID" ? new Date().toISOString() : undefined;
  const updated = await repo.updateInvoicePaymentStatus(
    tenantId,
    invoiceId,
    nextStatus,
    paidAt
  );
  if (!updated) {
    throw new Error(`Failed to update invoice "${invoiceId}"`);
  }
  return updated;
}
