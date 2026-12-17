import { randomUUID } from "node:crypto";
import type { IsoDateString, TenantId } from "@/common/lib/types/shared.types";
import {
  GRACE_PERIOD_DURATION_MS,
  METER_DEFINITIONS,
  THROTTLED_METRIC_CODE,
} from "../constants/usage-metering.constants";
import type {
  GracePeriodRecord,
  GracePeriodStatusSummary,
  MetricCode,
  QuotaEvaluation,
  TenantQuotaPolicy,
  ThrottleStatus,
  UsageEvent,
} from "../types/usage-metering.types";

export function createGracePeriodRecord(
  tenantId: TenantId,
  metricCode: MetricCode,
  policy: TenantQuotaPolicy,
  nowIso: IsoDateString
): GracePeriodRecord {
  const startedMs = new Date(nowIso).getTime();
  const expiresAt = new Date(startedMs + GRACE_PERIOD_DURATION_MS).toISOString();

  return {
    id: `gp_${randomUUID().slice(0, 8)}`,
    tenantId,
    metricCode,
    startedAt: nowIso,
    expiresAt,
    periodStart: policy.periodStart,
    periodEnd: policy.periodEnd,
  };
}

export function evaluateGracePeriodStatus(
  record: GracePeriodRecord | null,
  evaluation: QuotaEvaluation | null,
  nowIso: IsoDateString
): GracePeriodStatusSummary {
  const metricCode = evaluation?.metricCode ?? record?.metricCode ?? THROTTLED_METRIC_CODE;
  const metricLabel = METER_DEFINITIONS[metricCode].label;
  const base = {
    tenantId: evaluation?.tenantId ?? record?.tenantId ?? "",
    metricCode,
    metricLabel,
    utilizationPct: evaluation?.utilizationPct ?? 0,
    overageUnits: evaluation?.overageUnits ?? 0,
    includedUnits: evaluation?.includedUnits ?? 0,
    consumedUnits: evaluation?.consumedUnits ?? 0,
  };

  if (!record || record.resolvedAt) {
    return {
      ...base,
      status: "NONE",
      startedAt: null,
      expiresAt: null,
      remainingMs: 0,
    };
  }

  const nowMs = new Date(nowIso).getTime();
  const expiresMs = new Date(record.expiresAt).getTime();
  const remainingMs = Math.max(0, expiresMs - nowMs);
  const status: ThrottleStatus = remainingMs > 0 ? "IN_GRACE_PERIOD" : "THROTTLED";

  return {
    ...base,
    status,
    startedAt: record.startedAt,
    expiresAt: record.expiresAt,
    remainingMs,
  };
}

export interface PartitionedEvents {
  allowed: UsageEvent[];
  throttled: UsageEvent[];
}

/**
 * Once the 48-hour grace period expires (`THROTTLED`), rejects NON_CRITICAL API_REQUESTS
 * while permitting CRITICAL requests and unaffected meters to continue.
 */
export function partitionThrottledEvents(
  events: UsageEvent[],
  throttleStatus: ThrottleStatus
): PartitionedEvents {
  if (throttleStatus !== "THROTTLED") {
    return { allowed: events, throttled: [] };
  }

  const allowed: UsageEvent[] = [];
  const throttled: UsageEvent[] = [];

  for (const evt of events) {
    if (
      evt.metricCode === THROTTLED_METRIC_CODE &&
      evt.priority === "NON_CRITICAL"
    ) {
      throttled.push(evt);
    } else {
      allowed.push(evt);
    }
  }

  return { allowed, throttled };
}
