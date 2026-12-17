import { dbClient } from "@/common/lib/db/client";
import type { IsoDateString, TenantId } from "@/common/lib/types/shared.types";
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

export function createUsageRepository(): UsageMeteringRepository {
  return {
    async claimEventIds(
      tenantId: TenantId,
      candidates: EventIdClaimCandidate[],
      windowMs: number,
      nowMs: number = Date.now()
    ): Promise<EventIdClaimResult> {
      const claimedIds = new Set<string>();
      const duplicateIds = new Set<string>();

      for (const candidate of candidates) {
        const existing = dbClient.idempotencyLedger.find(
          (entry) =>
            entry.tenantId === tenantId &&
            entry.eventId === candidate.eventId &&
            (Math.abs(candidate.timestampMs - entry.eventTimestampMs) <= windowMs ||
              Math.abs(nowMs - entry.recordedAtMs) <= windowMs)
        );

        if (existing) {
          duplicateIds.add(candidate.eventId);
          continue;
        }

        dbClient.idempotencyLedger.push({
          tenantId,
          eventId: candidate.eventId,
          recordedAtMs: nowMs,
          eventTimestampMs: candidate.timestampMs,
        });
        claimedIds.add(candidate.eventId);
      }

      return { claimedIds, duplicateIds };
    },

    async releaseEventIds(tenantId: TenantId, eventIds: string[]): Promise<void> {
      const targetSet = new Set(eventIds);
      dbClient.idempotencyLedger = dbClient.idempotencyLedger.filter(
        (entry) => !(entry.tenantId === tenantId && targetSet.has(entry.eventId))
      );
    },

    async appendUsageEvents(events: UsageEvent[]): Promise<number> {
      for (const evt of events) {
        dbClient.usageEvents.unshift({
          ...evt,
          metadata: evt.metadata ? { ...evt.metadata } : undefined,
        });
      }
      return events.length;
    },

    async listUsageEventsByTenant(
      tenantId: TenantId,
      metricCode?: MetricCode
    ): Promise<UsageEvent[]> {
      return dbClient.usageEvents
        .filter(
          (evt) =>
            evt.tenantId === tenantId &&
            (metricCode ? evt.metricCode === metricCode : true)
        )
        .map((evt) => ({
          ...evt,
          metadata: evt.metadata ? { ...evt.metadata } : undefined,
        }))
        .sort((a, b) => b.timestamp.localeCompare(a.timestamp));
    },

    async listQuotaPoliciesByTenant(
      tenantId: TenantId
    ): Promise<TenantQuotaPolicy[]> {
      return dbClient.quotaPolicies
        .filter((policy) => policy.tenantId === tenantId)
        .map((policy) => ({ ...policy }));
    },

    async updateQuotaPolicyLimit(
      tenantId: TenantId,
      metricCode: MetricCode,
      includedUnits: number
    ): Promise<void> {
      const policy = dbClient.quotaPolicies.find(
        (item) => item.tenantId === tenantId && item.metricCode === metricCode
      );
      if (policy) {
        policy.includedUnits = includedUnits;
      }
    },

    async listAlertsByTenant(tenantId: TenantId): Promise<OverageAlert[]> {
      return dbClient.overageAlerts
        .filter((alert) => alert.tenantId === tenantId)
        .map((alert) => ({ ...alert }))
        .sort((a, b) => b.triggeredAt.localeCompare(a.triggeredAt));
    },

    async saveAlert(alert: OverageAlert): Promise<OverageAlert> {
      const record = { ...alert };
      dbClient.overageAlerts.unshift(record);
      return { ...record };
    },

    async acknowledgeAlert(
      tenantId: TenantId,
      alertId: string,
      acknowledgedAt: IsoDateString
    ): Promise<OverageAlert | null> {
      const target = dbClient.overageAlerts.find(
        (alert) => alert.tenantId === tenantId && alert.id === alertId
      );
      if (!target) return null;

      target.status = "ACKNOWLEDGED";
      target.acknowledgedAt = acknowledgedAt;
      return { ...target };
    },

    async findActiveGracePeriod(
      tenantId: TenantId,
      metricCode: MetricCode
    ): Promise<GracePeriodRecord | null> {
      const found = dbClient.gracePeriods.find(
        (gp) =>
          gp.tenantId === tenantId &&
          gp.metricCode === metricCode &&
          !gp.resolvedAt
      );
      return found ? { ...found } : null;
    },

    async saveGracePeriod(record: GracePeriodRecord): Promise<GracePeriodRecord> {
      const copy = { ...record };
      dbClient.gracePeriods.unshift(copy);
      return { ...copy };
    },

    async resolveGracePeriod(
      tenantId: TenantId,
      metricCode: MetricCode,
      resolvedAt: IsoDateString
    ): Promise<void> {
      for (const gp of dbClient.gracePeriods) {
        if (
          gp.tenantId === tenantId &&
          gp.metricCode === metricCode &&
          !gp.resolvedAt
        ) {
          gp.resolvedAt = resolvedAt;
        }
      }
    },
  };
}
