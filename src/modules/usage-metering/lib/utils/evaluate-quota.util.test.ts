import { describe, expect, it } from "vitest";
import type { OverageAlert, TenantQuotaPolicy } from "../types/usage-metering.types";
import { deduplicateBatchEvents, sumUsageByMetric } from "./aggregate-usage-events.util";
import { evaluateQuota, shouldTriggerAlert } from "./evaluate-quota.util";

const SAMPLE_POLICY: TenantQuotaPolicy = {
  id: "qp_test",
  tenantId: "ten_acme_cloud",
  metricCode: "API_REQUESTS",
  includedUnits: 1_000_000,
  overageUnitPriceCentsPerThousand: 40,
  periodStart: "2026-12-01T00:00:00.000Z",
  periodEnd: "2026-12-31T00:00:00.000Z",
};

describe("evaluateQuota", () => {
  it("reports healthy status below 80% threshold", () => {
    const res = evaluateQuota(SAMPLE_POLICY, 790_000);
    expect(res.utilizationPct).toBe(79);
    expect(res.remainingUnits).toBe(210_000);
    expect(res.overageUnits).toBe(0);
    expect(res.estimatedOverageCents).toBe(0);
    expect(res.alertSeverity).toBeNull();
  });

  it("triggers WARNING at 80%, EXCEEDED at 100%, and CRITICAL at 120%", () => {
    expect(evaluateQuota(SAMPLE_POLICY, 800_000).alertSeverity).toBe("WARNING");
    expect(evaluateQuota(SAMPLE_POLICY, 1_000_000).alertSeverity).toBe("EXCEEDED");
    expect(evaluateQuota(SAMPLE_POLICY, 1_200_000).alertSeverity).toBe("CRITICAL");
  });

  it("computes overage units and integer-cent cost accurately", () => {
    const res = evaluateQuota(SAMPLE_POLICY, 1_042_500);
    expect(res.overageUnits).toBe(42_500);
    // 42,500 -> ceil(42.5) = 43 * 40 cents = 1,720 cents ($17.20)
    expect(res.estimatedOverageCents).toBe(1720);
  });

  it("suppresses duplicate active alerts at equal or lower severity", () => {
    const existing: OverageAlert[] = [
      {
        id: "alt_1",
        tenantId: "ten_acme_cloud",
        metricCode: "API_REQUESTS",
        severity: "EXCEEDED",
        status: "ACTIVE",
        thresholdPct: 100,
        utilizationPct: 105,
        consumedUnits: 1_050_000,
        includedUnits: 1_000_000,
        triggeredAt: "2026-12-15T00:00:00.000Z",
      },
    ];

    const stillExceeded = evaluateQuota(SAMPLE_POLICY, 1_100_000);
    expect(shouldTriggerAlert(stillExceeded, existing)).toBe(false);

    const escalatedCritical = evaluateQuota(SAMPLE_POLICY, 1_250_000);
    expect(shouldTriggerAlert(escalatedCritical, existing)).toBe(true);
  });
});

describe("deduplicateBatchEvents and sumUsageByMetric", () => {
  it("drops both persisted and intra-batch duplicate eventIds within the 5-min window", () => {
    const existingKeys = new Set(["k_persisted"]);
    const result = deduplicateBatchEvents(
      "ten_acme_cloud",
      [
        { eventId: "k_persisted", metricCode: "API_REQUESTS", quantity: 100 },
        { eventId: "k_fresh_1", metricCode: "API_REQUESTS", quantity: 250 },
        { eventId: "k_fresh_1", metricCode: "API_REQUESTS", quantity: 250 },
        { eventId: "k_fresh_2", metricCode: "WEBHOOK_DELIVERIES", quantity: 50 },
      ],
      existingKeys,
      "2026-12-15T12:00:00.000Z"
    );

    expect(result.accepted).toHaveLength(2);
    expect(result.duplicateCount).toBe(2);

    const sums = sumUsageByMetric(result.accepted);
    expect(sums.API_REQUESTS).toBe(250);
    expect(sums.WEBHOOK_DELIVERIES).toBe(50);
    expect(sums.COMPUTE_SECONDS).toBe(0);
  });
});
