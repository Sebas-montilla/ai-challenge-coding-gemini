import { describe, expect, it } from "vitest";
import { buildInvoice, canTransitionPaymentStatus } from "./build-invoice.util";
import { calculateProration } from "./calculate-proration.util";

describe("calculateProration", () => {
  const periodStart = "2026-12-01T00:00:00.000Z";
  const periodEnd = "2026-12-31T00:00:00.000Z";

  it("computes positive net proration on mid-cycle upgrade", () => {
    const result = calculateProration({
      currentPlanTier: "GROWTH",
      targetPlanTier: "ENTERPRISE",
      currentPriceCents: 19900,
      targetPriceCents: 79900,
      periodStart,
      periodEnd,
      effectiveDate: "2026-12-16T00:00:00.000Z", // 15 of 30 days remaining
      currency: "USD",
    });

    expect(result.direction).toBe("UPGRADE");
    expect(result.remainingRatio).toBeCloseTo(0.5, 5);
    expect(result.unusedCreditCents).toBe(-9950);
    expect(result.newPlanChargeCents).toBe(39950);
    expect(result.netAmountCents).toBe(30000);
    expect(result.lineItems).toHaveLength(2);
  });

  it("computes negative net proration credit on mid-cycle downgrade", () => {
    const result = calculateProration({
      currentPlanTier: "GROWTH",
      targetPlanTier: "STARTER",
      currentPriceCents: 19900,
      targetPriceCents: 4900,
      periodStart,
      periodEnd,
      effectiveDate: "2026-12-16T00:00:00.000Z",
      currency: "USD",
    });

    expect(result.direction).toBe("DOWNGRADE");
    expect(result.unusedCreditCents).toBe(-9950);
    expect(result.newPlanChargeCents).toBe(2450);
    expect(result.netAmountCents).toBe(-7500);
  });

  it("returns NO_CHANGE with zero line items for identical tier", () => {
    const result = calculateProration({
      currentPlanTier: "GROWTH",
      targetPlanTier: "GROWTH",
      currentPriceCents: 19900,
      targetPriceCents: 19900,
      periodStart,
      periodEnd,
      effectiveDate: "2026-12-16T00:00:00.000Z",
      currency: "USD",
    });

    expect(result.direction).toBe("NO_CHANGE");
    expect(result.netAmountCents).toBe(0);
    expect(result.lineItems).toHaveLength(0);
  });

  it("clamps effective dates outside period boundaries without division by zero", () => {
    const atEnd = calculateProration({
      currentPlanTier: "STARTER",
      targetPlanTier: "GROWTH",
      currentPriceCents: 4900,
      targetPriceCents: 19900,
      periodStart,
      periodEnd,
      effectiveDate: "2027-01-05T00:00:00.000Z",
      currency: "USD",
    });

    expect(atEnd.remainingRatio).toBe(0);
    expect(atEnd.netAmountCents).toBe(0);

    const zeroSpan = calculateProration({
      currentPlanTier: "STARTER",
      targetPlanTier: "GROWTH",
      currentPriceCents: 4900,
      targetPriceCents: 19900,
      periodStart,
      periodEnd: periodStart,
      effectiveDate: periodStart,
      currency: "USD",
    });

    expect(zeroSpan.totalPeriodSeconds).toBe(0);
    expect(zeroSpan.netAmountCents).toBe(0);
  });
});

describe("buildInvoice and payment status transitions", () => {
  it("calculates subtotal, tax, and total in integer cents", () => {
    const invoice = buildInvoice({
      id: "inv_test_1",
      invoiceNumber: "PL-2026-9999",
      tenantId: "ten_acme_cloud",
      subscriptionId: "sub_acme_01",
      currency: "USD",
      periodStart: "2026-12-01T00:00:00.000Z",
      periodEnd: "2026-12-31T00:00:00.000Z",
      issuedAt: "2026-12-01T00:00:00.000Z",
      baseSubscriptionLine: {
        description: "Growth Plan — Monthly Base",
        amountCents: 19900,
      },
      overageCharges: [
        {
          description: "API Requests Overage",
          quantity: 10,
          unitAmountCents: 40,
          totalAmountCents: 400,
        },
      ],
      taxRateBps: 1000,
    });

    expect(invoice.subtotalCents).toBe(20300);
    expect(invoice.taxCents).toBe(2030);
    expect(invoice.totalCents).toBe(22330);
    expect(invoice.status).toBe("OPEN");
  });

  it("enforces valid payment status transitions", () => {
    expect(canTransitionPaymentStatus("OPEN", "PAID")).toBe(true);
    expect(canTransitionPaymentStatus("OPEN", "VOID")).toBe(true);
    expect(canTransitionPaymentStatus("PAID", "OPEN")).toBe(false);
    expect(canTransitionPaymentStatus("VOID", "PAID")).toBe(false);
  });
});
