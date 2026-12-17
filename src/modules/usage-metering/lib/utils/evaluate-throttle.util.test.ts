import { beforeEach, describe, expect, it } from "vitest";
import type { QuotaOverageDetectedEvent } from "@/common/lib/types/domain-events.types";
import { domainEventBus } from "@/common/lib/utils/domain-event-bus.util";
import { ingestUsageEvents } from "../services/usage-metering.service";
import type {
  GracePeriodRecord,
  MetricCode,
  OverageAlert,
  TenantQuotaPolicy,
  UsageEvent,
} from "../types/usage-metering.types";
import type {
  EventIdClaimCandidate,
  EventIdClaimResult,
  UsageMeteringRepository,
} from "../types/usage-repository.types";

function createMockUsageRepo(
  options: { includedUnits?: number; asyncDelayMs?: number } = {}
): {
  repo: UsageMeteringRepository;
  events: UsageEvent[];
  gracePeriods: GracePeriodRecord[];
} {
  const events: UsageEvent[] = [];
  const alerts: OverageAlert[] = [];
  const gracePeriods: GracePeriodRecord[] = [];
  const ledger: Array<{
    tenantId: string;
    eventId: string;
    recordedAtMs: number;
    eventTimestampMs: number;
  }> = [];

  const policies: TenantQuotaPolicy[] = [
    {
      id: "qp_mock_api",
      tenantId: "ten_test",
      metricCode: "API_REQUESTS",
      includedUnits: options.includedUnits ?? 1000,
      overageUnitPriceCentsPerThousand: 40,
      periodStart: "2026-12-01T00:00:00.000Z",
      periodEnd: "2026-12-31T00:00:00.000Z",
    },
  ];

  const delay = async () => {
    if (options.asyncDelayMs && options.asyncDelayMs > 0) {
      await new Promise((resolve) => setTimeout(resolve, options.asyncDelayMs));
    }
  };

  const repo: UsageMeteringRepository = {
    async claimEventIds(
      tenantId: string,
      candidates: EventIdClaimCandidate[],
      windowMs: number,
      nowMs: number = Date.now()
    ): Promise<EventIdClaimResult> {
      await delay();
      const claimedIds = new Set<string>();
      const duplicateIds = new Set<string>();

      for (const candidate of candidates) {
        const exists = ledger.find(
          (entry) =>
            entry.tenantId === tenantId &&
            entry.eventId === candidate.eventId &&
            (Math.abs(candidate.timestampMs - entry.eventTimestampMs) <= windowMs ||
              Math.abs(nowMs - entry.recordedAtMs) <= windowMs)
        );
        if (exists) {
          duplicateIds.add(candidate.eventId);
          continue;
        }
        ledger.push({
          tenantId,
          eventId: candidate.eventId,
          recordedAtMs: nowMs,
          eventTimestampMs: candidate.timestampMs,
        });
        claimedIds.add(candidate.eventId);
      }
      return { claimedIds, duplicateIds };
    },

    async releaseEventIds(tenantId: string, eventIds: string[]): Promise<void> {
      const target = new Set(eventIds);
      for (let i = ledger.length - 1; i >= 0; i -= 1) {
        const item = ledger[i];
        if (item && item.tenantId === tenantId && target.has(item.eventId)) {
          ledger.splice(i, 1);
        }
      }
    },

    async appendUsageEvents(newEvents: UsageEvent[]): Promise<number> {
      await delay();
      events.unshift(...newEvents);
      return newEvents.length;
    },

    async listUsageEventsByTenant(
      tenantId: string,
      metricCode?: MetricCode
    ): Promise<UsageEvent[]> {
      await delay();
      return events.filter(
        (e) => e.tenantId === tenantId && (metricCode ? e.metricCode === metricCode : true)
      );
    },

    async listQuotaPoliciesByTenant(tenantId: string): Promise<TenantQuotaPolicy[]> {
      return policies.filter((p) => p.tenantId === tenantId);
    },

    async updateQuotaPolicyLimit(
      tenantId: string,
      metricCode: MetricCode,
      includedUnits: number
    ): Promise<void> {
      const target = policies.find(
        (p) => p.tenantId === tenantId && p.metricCode === metricCode
      );
      if (target) target.includedUnits = includedUnits;
    },

    async listAlertsByTenant(tenantId: string): Promise<OverageAlert[]> {
      return alerts.filter((a) => a.tenantId === tenantId);
    },

    async saveAlert(alert: OverageAlert): Promise<OverageAlert> {
      alerts.push(alert);
      return alert;
    },

    async acknowledgeAlert(): Promise<OverageAlert | null> {
      return null;
    },

    async findActiveGracePeriod(
      tenantId: string,
      metricCode: MetricCode
    ): Promise<GracePeriodRecord | null> {
      return (
        gracePeriods.find(
          (g) => g.tenantId === tenantId && g.metricCode === metricCode && !g.resolvedAt
        ) ?? null
      );
    },

    async saveGracePeriod(record: GracePeriodRecord): Promise<GracePeriodRecord> {
      gracePeriods.push(record);
      return record;
    },

    async resolveGracePeriod(
      tenantId: string,
      metricCode: MetricCode,
      resolvedAt: string
    ): Promise<void> {
      for (const g of gracePeriods) {
        if (g.tenantId === tenantId && g.metricCode === metricCode && !g.resolvedAt) {
          g.resolvedAt = resolvedAt;
        }
      }
    },
  };

  return { repo, events, gracePeriods };
}

describe("48h grace period, hard-throttling, and 5-min concurrent idempotency", () => {
  beforeEach(() => {
    domainEventBus.clearAll();
  });

  it("triggers a 48h grace period on >100% usage without resetting expiresAt on later overages", async () => {
    const { repo, gracePeriods } = createMockUsageRepo({ includedUnits: 1000 });
    const t0 = "2026-12-15T00:00:00.000Z";
    const t1 = "2026-12-15T06:00:00.000Z";

    const first = await ingestUsageEvents(
      {
        tenantId: "ten_test",
        events: [{ eventId: "evt_over_1", metricCode: "API_REQUESTS", quantity: 1200 }],
      },
      repo,
      t0
    );

    expect(first.acceptedCount).toBe(1);
    expect(first.throttleStatus).toBe("IN_GRACE_PERIOD");
    expect(gracePeriods).toHaveLength(1);
    const originalExpiresAt = gracePeriods[0]?.expiresAt;
    expect(originalExpiresAt).toBe("2026-12-17T00:00:00.000Z");

    const second = await ingestUsageEvents(
      {
        tenantId: "ten_test",
        events: [{ eventId: "evt_over_2", metricCode: "API_REQUESTS", quantity: 300 }],
      },
      repo,
      t1
    );

    expect(second.acceptedCount).toBe(1);
    expect(second.throttleStatus).toBe("IN_GRACE_PERIOD");
    expect(gracePeriods).toHaveLength(1);
    expect(gracePeriods[0]?.expiresAt).toBe(originalExpiresAt);
  });

  it("hard-throttles NON_CRITICAL requests after 48h while allowing CRITICAL requests", async () => {
    const { repo } = createMockUsageRepo({ includedUnits: 1000 });
    const t0 = "2026-12-15T00:00:00.000Z";
    const t49h = "2026-12-17T01:00:00.000Z";

    await ingestUsageEvents(
      {
        tenantId: "ten_test",
        events: [{ eventId: "evt_seed", metricCode: "API_REQUESTS", quantity: 1500 }],
      },
      repo,
      t0
    );

    const nonCriticalAfterExpiry = await ingestUsageEvents(
      {
        tenantId: "ten_test",
        events: [
          {
            eventId: "evt_nc_49h",
            metricCode: "API_REQUESTS",
            quantity: 100,
            priority: "NON_CRITICAL",
          },
        ],
      },
      repo,
      t49h
    );

    expect(nonCriticalAfterExpiry.throttleStatus).toBe("THROTTLED");
    expect(nonCriticalAfterExpiry.throttledCount).toBe(1);
    expect(nonCriticalAfterExpiry.acceptedCount).toBe(0);

    const criticalAfterExpiry = await ingestUsageEvents(
      {
        tenantId: "ten_test",
        events: [
          {
            eventId: "evt_crit_49h",
            metricCode: "API_REQUESTS",
            quantity: 100,
            priority: "CRITICAL",
          },
        ],
      },
      repo,
      t49h
    );

    expect(criticalAfterExpiry.throttledCount).toBe(0);
    expect(criticalAfterExpiry.acceptedCount).toBe(1);
  });

  it("deduplicates duplicate eventIds within a 5-minute window and accepts after window expiry", async () => {
    const { repo, events } = createMockUsageRepo({ includedUnits: 1000 });
    const t0 = "2026-12-15T10:00:00.000Z";
    const t4m = "2026-12-15T10:04:00.000Z";
    const t6m = "2026-12-15T10:06:00.000Z";

    const first = await ingestUsageEvents(
      {
        tenantId: "ten_test",
        events: [
          {
            eventId: "evt_dup_check",
            metricCode: "API_REQUESTS",
            quantity: 600,
            timestamp: t0,
          },
        ],
      },
      repo,
      t0
    );
    expect(first.acceptedCount).toBe(1);

    const duplicateInWindow = await ingestUsageEvents(
      {
        tenantId: "ten_test",
        events: [
          {
            eventId: "evt_dup_check",
            metricCode: "API_REQUESTS",
            quantity: 600,
            timestamp: t4m,
          },
        ],
      },
      repo,
      t4m
    );
    expect(duplicateInWindow.acceptedCount).toBe(0);
    expect(duplicateInWindow.duplicateCount).toBe(1);
    expect(duplicateInWindow.throttleStatus).toBe("NONE");
    expect(events).toHaveLength(1);

    const outsideWindow = await ingestUsageEvents(
      {
        tenantId: "ten_test",
        events: [
          {
            eventId: "evt_dup_check",
            metricCode: "API_REQUESTS",
            quantity: 200,
            timestamp: t6m,
          },
        ],
      },
      repo,
      t6m
    );
    expect(outsideWindow.acceptedCount).toBe(1);
    expect(outsideWindow.duplicateCount).toBe(0);
  });

  it("prevents concurrent double-counting race conditions for identical eventId", async () => {
    const { repo, events } = createMockUsageRepo({
      includedUnits: 1000,
      asyncDelayMs: 15,
    });
    const t0 = "2026-12-15T12:00:00.000Z";

    const results = await Promise.all(
      Array.from({ length: 5 }, () =>
        ingestUsageEvents(
          {
            tenantId: "ten_test",
            events: [
              {
                eventId: "evt_race_999",
                metricCode: "API_REQUESTS",
                quantity: 700,
                timestamp: t0,
              },
            ],
          },
          repo,
          t0
        )
      )
    );

    const totalAccepted = results.reduce((sum, r) => sum + r.acceptedCount, 0);
    const totalDuplicates = results.reduce((sum, r) => sum + r.duplicateCount, 0);

    expect(totalAccepted).toBe(1);
    expect(totalDuplicates).toBe(4);
    expect(events).toHaveLength(1);
    // 700 <= 1000 so tenant was NEVER prematurely throttled or put into grace period!
    expect(results.every((r) => r.throttleStatus === "NONE")).toBe(true);
  });

  it("publishes usage.quota_overage_detected on domainEventBus without importing Billing", async () => {
    const { repo } = createMockUsageRepo({ includedUnits: 1000 });
    const captured: QuotaOverageDetectedEvent[] = [];
    domainEventBus.subscribe("usage.quota_overage_detected", (payload) => {
      captured.push(payload);
    });

    await ingestUsageEvents(
      {
        tenantId: "ten_test",
        events: [{ eventId: "evt_bill_1", metricCode: "API_REQUESTS", quantity: 3500 }],
      },
      repo,
      "2026-12-15T14:00:00.000Z"
    );

    expect(captured).toHaveLength(1);
    expect(captured[0]?.overageUnits).toBe(2500);
    expect(captured[0]?.billableThousands).toBe(3);
    expect(captured[0]?.totalAmountCents).toBe(120);
  });
});
