import type { IsoDateString, TenantId } from "@/common/lib/types/shared.types";
import type {
  GracePeriodRecord,
  MetricCode,
  OverageAlert,
  TenantQuotaPolicy,
  UsageEvent,
} from "./usage-metering.types";

export interface EventIdClaimCandidate {
  eventId: string;
  timestampMs: number;
}

export interface EventIdClaimResult {
  claimedIds: Set<string>;
  duplicateIds: Set<string>;
}

/**
 * Data access port for the Usage Metering domain.
 * Services depend on this interface rather than concrete storage mechanics.
 */
export interface UsageMeteringRepository {
  claimEventIds(
    tenantId: TenantId,
    candidates: EventIdClaimCandidate[],
    windowMs: number,
    nowMs?: number
  ): Promise<EventIdClaimResult>;
  releaseEventIds(tenantId: TenantId, eventIds: string[]): Promise<void>;
  appendUsageEvents(events: UsageEvent[]): Promise<number>;
  listUsageEventsByTenant(tenantId: TenantId, metricCode?: MetricCode): Promise<UsageEvent[]>;
  listQuotaPoliciesByTenant(tenantId: TenantId): Promise<TenantQuotaPolicy[]>;
  updateQuotaPolicyLimit(
    tenantId: TenantId,
    metricCode: MetricCode,
    includedUnits: number
  ): Promise<void>;
  listAlertsByTenant(tenantId: TenantId): Promise<OverageAlert[]>;
  saveAlert(alert: OverageAlert): Promise<OverageAlert>;
  acknowledgeAlert(
    tenantId: TenantId,
    alertId: string,
    acknowledgedAt: IsoDateString
  ): Promise<OverageAlert | null>;
  findActiveGracePeriod(
    tenantId: TenantId,
    metricCode: MetricCode
  ): Promise<GracePeriodRecord | null>;
  saveGracePeriod(record: GracePeriodRecord): Promise<GracePeriodRecord>;
  resolveGracePeriod(
    tenantId: TenantId,
    metricCode: MetricCode,
    resolvedAt: IsoDateString
  ): Promise<void>;
}
