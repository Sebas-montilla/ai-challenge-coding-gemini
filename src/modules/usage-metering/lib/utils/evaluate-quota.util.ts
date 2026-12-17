import {
  OVERAGE_THRESHOLDS,
  SEVERITY_RANK,
} from "../constants/usage-metering.constants";
import type {
  AlertSeverity,
  OverageAlert,
  QuotaEvaluation,
  TenantQuotaPolicy,
} from "../types/usage-metering.types";

export function determineAlertSeverity(utilizationPct: number): AlertSeverity | null {
  if (utilizationPct >= OVERAGE_THRESHOLDS.CRITICAL_PCT) return "CRITICAL";
  if (utilizationPct >= OVERAGE_THRESHOLDS.EXCEEDED_PCT) return "EXCEEDED";
  if (utilizationPct >= OVERAGE_THRESHOLDS.WARNING_PCT) return "WARNING";
  return null;
}

export function thresholdForSeverity(severity: AlertSeverity): number {
  switch (severity) {
    case "CRITICAL":
      return OVERAGE_THRESHOLDS.CRITICAL_PCT;
    case "EXCEEDED":
      return OVERAGE_THRESHOLDS.EXCEEDED_PCT;
    case "WARNING":
      return OVERAGE_THRESHOLDS.WARNING_PCT;
  }
}

export function evaluateQuota(
  policy: TenantQuotaPolicy,
  consumedUnits: number
): QuotaEvaluation {
  const safeConsumed = Math.max(0, consumedUnits);
  const remainingUnits = Math.max(0, policy.includedUnits - safeConsumed);
  const overageUnits = Math.max(0, safeConsumed - policy.includedUnits);

  const utilizationPct =
    policy.includedUnits > 0
      ? Number(((safeConsumed / policy.includedUnits) * 100).toFixed(2))
      : safeConsumed > 0
        ? 100
        : 0;

  // Billable in 1,000-unit blocks (ceiling) at integer cents per 1k units.
  const billableThousands = overageUnits > 0 ? Math.ceil(overageUnits / 1000) : 0;
  const estimatedOverageCents =
    billableThousands * policy.overageUnitPriceCentsPerThousand;

  return {
    tenantId: policy.tenantId,
    metricCode: policy.metricCode,
    includedUnits: policy.includedUnits,
    consumedUnits: safeConsumed,
    remainingUnits,
    overageUnits,
    utilizationPct,
    estimatedOverageCents,
    alertSeverity: determineAlertSeverity(utilizationPct),
  };
}

/**
 * Prevents alert fatigue by suppressing a new alert if an active alert of equal
 * or higher severity already exists for the same tenant and metric.
 */
export function shouldTriggerAlert(
  evaluation: QuotaEvaluation,
  existingAlerts: OverageAlert[]
): boolean {
  if (!evaluation.alertSeverity) return false;

  const targetRank = SEVERITY_RANK[evaluation.alertSeverity];
  const hasEqualOrHigherActive = existingAlerts.some(
    (alert) =>
      alert.tenantId === evaluation.tenantId &&
      alert.metricCode === evaluation.metricCode &&
      alert.status === "ACTIVE" &&
      SEVERITY_RANK[alert.severity] >= targetRank
  );

  return !hasEqualOrHigherActive;
}
