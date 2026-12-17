import type {
  InvoiceLineItem,
  ProrationDirection,
  ProrationInput,
  ProrationPreview,
} from "../types/billing.types";

/**
 * Calculates mid-cycle subscription proration in integer cents.
 * Clamps effectiveDate to [periodStart, periodEnd] to avoid division by zero or negative ratios.
 */
export function calculateProration(input: ProrationInput): ProrationPreview {
  const startMs = new Date(input.periodStart).getTime();
  const endMs = new Date(input.periodEnd).getTime();
  const effectiveMs = new Date(input.effectiveDate).getTime();

  const totalPeriodSeconds = Math.max(0, Math.floor((endMs - startMs) / 1000));
  const clampedEffectiveMs = Math.min(Math.max(effectiveMs, startMs), endMs);
  const remainingSeconds =
    totalPeriodSeconds > 0
      ? Math.max(0, Math.floor((endMs - clampedEffectiveMs) / 1000))
      : 0;

  const remainingRatio =
    totalPeriodSeconds > 0 ? remainingSeconds / totalPeriodSeconds : 0;

  if (input.currentPlanTier === input.targetPlanTier) {
    return {
      direction: "NO_CHANGE",
      currency: input.currency,
      totalPeriodSeconds,
      remainingSeconds,
      remainingRatio,
      unusedCreditCents: 0,
      newPlanChargeCents: 0,
      netAmountCents: 0,
      lineItems: [],
    };
  }

  const unusedCreditCents = -Math.round(input.currentPriceCents * remainingRatio);
  const newPlanChargeCents = Math.round(input.targetPriceCents * remainingRatio);
  const netAmountCents = newPlanChargeCents + unusedCreditCents;

  const direction: ProrationDirection =
    input.targetPriceCents >= input.currentPriceCents ? "UPGRADE" : "DOWNGRADE";

  const pctRemaining = Math.round(remainingRatio * 100);

  const lineItems: InvoiceLineItem[] = [
    {
      id: `proration_credit_${input.currentPlanTier.toLowerCase()}`,
      description: `Unused time on ${input.currentPlanTier} (${pctRemaining}% remaining)`,
      kind: "PRORATION_CREDIT",
      quantity: 1,
      unitAmountCents: unusedCreditCents,
      totalAmountCents: unusedCreditCents,
    },
    {
      id: `proration_charge_${input.targetPlanTier.toLowerCase()}`,
      description: `Remaining time on ${input.targetPlanTier} (${pctRemaining}% remaining)`,
      kind: "PRORATION_CHARGE",
      quantity: 1,
      unitAmountCents: newPlanChargeCents,
      totalAmountCents: newPlanChargeCents,
    },
  ];

  return {
    direction,
    currency: input.currency,
    totalPeriodSeconds,
    remainingSeconds,
    remainingRatio,
    unusedCreditCents,
    newPlanChargeCents,
    netAmountCents,
    lineItems,
  };
}
