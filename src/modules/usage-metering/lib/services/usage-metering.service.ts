import { randomUUID } from "node:crypto";
import type { IsoDateString, TenantId } from "@/common/lib/types/shared.types";
import { domainEventBus } from "@/common/lib/utils/domain-event-bus.util";
import {
  IDEMPOTENCY_WINDOW_MS,
  METER_DEFINITIONS,
  THROTTLED_METRIC_CODE,
} from "../constants/usage-metering.constants";
import type {
  GracePeriodStatusSummary,
  IngestUsageBatchInput,
  IngestUsageResult,
  OverageAlert,
  ThrottleStatus,
  UsageOverview,
} from "../types/usage-metering.types";
import type { UsageMeteringRepository } from "../types/usage-repository.types";
import {
  deduplicateBatchEvents,
  sumUsageByMetric,
} from "../utils/aggregate-usage-events.util";
import {
  evaluateQuota,
  shouldTriggerAlert,
  thresholdForSeverity,
} from "../utils/evaluate-quota.util";
import {
  createGracePeriodRecord,
  evaluateGracePeriodStatus,
  partitionThrottledEvents,
} from "../utils/evaluate-throttle.util";
import { withTenantLock } from "../utils/tenant-lock.util";
import { createUsageRepository } from "./usage-repository.service";

const defaultUsageRepository = createUsageRepository();

export async function getTenantGracePeriodSummary(
  tenantId: TenantId,
  nowIso: IsoDateString = new Date().toISOString(),
  repo: UsageMeteringRepository = defaultUsageRepository
): Promise<GracePeriodStatusSummary> {
  const [events, policies, activeGrace] = await Promise.all([
    repo.listUsageEventsByTenant(tenantId, THROTTLED_METRIC_CODE),
    repo.listQuotaPoliciesByTenant(tenantId),
    repo.findActiveGracePeriod(tenantId, THROTTLED_METRIC_CODE),
  ]);

  const apiPolicy = policies.find((p) => p.metricCode === THROTTLED_METRIC_CODE);
  const totals = sumUsageByMetric(events);
  const evaluation = apiPolicy
    ? evaluateQuota(apiPolicy, totals[THROTTLED_METRIC_CODE])
    : null;

  return evaluateGracePeriodStatus(activeGrace, evaluation, nowIso);
}

export async function ingestUsageEvents(
  input: IngestUsageBatchInput,
  repo: UsageMeteringRepository = defaultUsageRepository,
  nowIso?: IsoDateString
): Promise<IngestUsageResult> {
  return withTenantLock(input.tenantId, async () => {
    const effectiveNowIso = nowIso ?? new Date().toISOString();
    const effectiveNowMs = new Date(effectiveNowIso).getTime();

    const [preEvents, policies, existingGracePeriod] = await Promise.all([
      repo.listUsageEventsByTenant(input.tenantId),
      repo.listQuotaPoliciesByTenant(input.tenantId),
      repo.findActiveGracePeriod(input.tenantId, THROTTLED_METRIC_CODE),
    ]);

    const preTotals = sumUsageByMetric(preEvents);
    const apiPolicy = policies.find((p) => p.metricCode === THROTTLED_METRIC_CODE);
    const preApiEval = apiPolicy
      ? evaluateQuota(apiPolicy, preTotals[THROTTLED_METRIC_CODE])
      : null;

    const preThrottleStatus: ThrottleStatus = existingGracePeriod
      ? evaluateGracePeriodStatus(existingGracePeriod, preApiEval, effectiveNowIso).status
      : "NONE";

    // 1. Intra-batch deduplication within the 5-minute idempotency window
    const { accepted: batchUnique, duplicateCount: intraBatchDuplicates } =
      deduplicateBatchEvents(
        input.tenantId,
        input.events,
        new Set<string>(),
        effectiveNowIso,
        IDEMPOTENCY_WINDOW_MS
      );

    // 2. Atomic ledger claim within the 5-minute window under per-tenant lock
    const { claimedIds, duplicateIds } = await repo.claimEventIds(
      input.tenantId,
      batchUnique.map((evt) => ({
        eventId: evt.eventId,
        timestampMs: new Date(evt.timestamp).getTime(),
      })),
      IDEMPOTENCY_WINDOW_MS,
      effectiveNowMs
    );

    const freshEvents = batchUnique.filter((evt) => claimedIds.has(evt.eventId));
    const totalDuplicateCount = intraBatchDuplicates + duplicateIds.size;

    // 3. Enforce hard-throttling once the 48h grace period has expired
    const { allowed, throttled } = partitionThrottledEvents(
      freshEvents,
      preThrottleStatus
    );

    if (throttled.length > 0) {
      // Release rejected eventIds so retries succeed if the tenant upgrades.
      await repo.releaseEventIds(
        input.tenantId,
        throttled.map((evt) => evt.eventId)
      );
    }

    if (allowed.length > 0) {
      try {
        await repo.appendUsageEvents(allowed);
      } catch (error) {
        await repo.releaseEventIds(
          input.tenantId,
          allowed.map((evt) => evt.eventId)
        );
        throw error;
      }
    }

    const allEvents = [...allowed, ...preEvents];
    const usageTotals = sumUsageByMetric(allEvents);
    const existingAlerts = await repo.listAlertsByTenant(input.tenantId);
    const affectedMetrics = new Set(allowed.map((evt) => evt.metricCode));
    const triggeredAlerts: OverageAlert[] = [];

    let latestGracePeriod = existingGracePeriod;

    for (const policy of policies) {
      if (!affectedMetrics.has(policy.metricCode)) continue;

      const evaluation = evaluateQuota(policy, usageTotals[policy.metricCode]);

      if (
        evaluation.alertSeverity &&
        shouldTriggerAlert(evaluation, existingAlerts)
      ) {
        const newAlert: OverageAlert = {
          id: `alt_${randomUUID().slice(0, 8)}`,
          tenantId: input.tenantId,
          metricCode: policy.metricCode,
          severity: evaluation.alertSeverity,
          status: "ACTIVE",
          thresholdPct: thresholdForSeverity(evaluation.alertSeverity),
          utilizationPct: evaluation.utilizationPct,
          consumedUnits: evaluation.consumedUnits,
          includedUnits: evaluation.includedUnits,
          triggeredAt: effectiveNowIso,
        };
        const savedAlert = await repo.saveAlert(newAlert);
        triggeredAlerts.push(savedAlert);
        existingAlerts.push(savedAlert);
      }

      // 4. Trigger 48h grace period & publish cross-domain event when API quota > 100%
      if (
        policy.metricCode === THROTTLED_METRIC_CODE &&
        evaluation.overageUnits > 0
      ) {
        if (!latestGracePeriod) {
          latestGracePeriod = await repo.saveGracePeriod(
            createGracePeriodRecord(
              input.tenantId,
              THROTTLED_METRIC_CODE,
              policy,
              effectiveNowIso
            )
          );
        }

        const billableThousands = Math.ceil(evaluation.overageUnits / 1000);
        const unitPriceUsd = (policy.overageUnitPriceCentsPerThousand / 100).toFixed(2);
        await domainEventBus.publish("usage.quota_overage_detected", {
          sourceKey: `${input.tenantId}:${policy.metricCode}:${policy.periodStart}`,
          tenantId: input.tenantId,
          metricCode: policy.metricCode,
          description: `${METER_DEFINITIONS[policy.metricCode].label} Overage (${evaluation.overageUnits.toLocaleString("en-US")} units @ $${unitPriceUsd} / 1k)`,
          overageUnits: evaluation.overageUnits,
          billableThousands,
          unitAmountCents: policy.overageUnitPriceCentsPerThousand,
          totalAmountCents: evaluation.estimatedOverageCents,
          periodStart: policy.periodStart,
          periodEnd: policy.periodEnd,
          gracePeriodStartedAt: latestGracePeriod.startedAt,
          gracePeriodEndsAt: latestGracePeriod.expiresAt,
          occurredAt: effectiveNowIso,
        });
      }
    }

    const postApiEval = apiPolicy
      ? evaluateQuota(apiPolicy, usageTotals[THROTTLED_METRIC_CODE])
      : null;
    const gracePeriodSummary = evaluateGracePeriodStatus(
      latestGracePeriod,
      postApiEval,
      effectiveNowIso
    );

    return {
      tenantId: input.tenantId,
      acceptedCount: allowed.length,
      duplicateCount: totalDuplicateCount,
      throttledCount: throttled.length,
      throttleStatus: gracePeriodSummary.status,
      gracePeriod: gracePeriodSummary,
      triggeredAlerts,
    };
  });
}

export async function getTenantUsageOverview(
  tenantId: TenantId,
  repo: UsageMeteringRepository = defaultUsageRepository
): Promise<UsageOverview> {
  const [events, policies, alerts, gracePeriod] = await Promise.all([
    repo.listUsageEventsByTenant(tenantId),
    repo.listQuotaPoliciesByTenant(tenantId),
    repo.listAlertsByTenant(tenantId),
    getTenantGracePeriodSummary(tenantId, new Date().toISOString(), repo),
  ]);

  const totals = sumUsageByMetric(events);
  const quotas = policies.map((policy) =>
    evaluateQuota(policy, totals[policy.metricCode])
  );

  const totalEstimatedOverageCents = quotas.reduce(
    (sum, quota) => sum + quota.estimatedOverageCents,
    0
  );

  return {
    tenantId,
    quotas,
    alerts,
    recentEvents: events.slice(0, 12),
    totalEstimatedOverageCents,
    gracePeriod,
  };
}

export async function acknowledgeOverageAlert(
  tenantId: TenantId,
  alertId: string,
  repo: UsageMeteringRepository = defaultUsageRepository
): Promise<OverageAlert> {
  const updated = await repo.acknowledgeAlert(
    tenantId,
    alertId,
    new Date().toISOString()
  );
  if (!updated) {
    throw new Error(`Alert "${alertId}" not found for tenant "${tenantId}"`);
  }
  return updated;
}
