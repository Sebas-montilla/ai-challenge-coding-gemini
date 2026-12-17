import type { IsoDateString, MoneyCents, TenantId } from "@/common/lib/types/shared.types";

export type MetricCode = "API_REQUESTS" | "WEBHOOK_DELIVERIES" | "COMPUTE_SECONDS";

export type RequestPriority = "CRITICAL" | "NON_CRITICAL";

export type ThrottleStatus = "NONE" | "IN_GRACE_PERIOD" | "THROTTLED";

export type AlertSeverity = "WARNING" | "EXCEEDED" | "CRITICAL";

export type AlertStatus = "ACTIVE" | "ACKNOWLEDGED";

export interface UsageEvent {
  id: string;
  tenantId: TenantId;
  eventId: string;
  idempotencyKey: string;
  metricCode: MetricCode;
  quantity: number;
  priority: RequestPriority;
  timestamp: IsoDateString;
  metadata?: Record<string, string>;
}

export interface UsageEventInput {
  eventId: string;
  idempotencyKey?: string;
  metricCode: MetricCode;
  quantity: number;
  priority?: RequestPriority;
  timestamp?: IsoDateString;
  metadata?: Record<string, string>;
}

export interface IngestUsageBatchInput {
  tenantId: TenantId;
  events: UsageEventInput[];
}

export interface GracePeriodRecord {
  id: string;
  tenantId: TenantId;
  metricCode: MetricCode;
  startedAt: IsoDateString;
  expiresAt: IsoDateString;
  periodStart: IsoDateString;
  periodEnd: IsoDateString;
  resolvedAt?: IsoDateString;
}

export interface GracePeriodStatusSummary {
  tenantId: TenantId;
  metricCode: MetricCode;
  metricLabel: string;
  status: ThrottleStatus;
  startedAt: IsoDateString | null;
  expiresAt: IsoDateString | null;
  remainingMs: number;
  utilizationPct: number;
  overageUnits: number;
  includedUnits: number;
  consumedUnits: number;
}

export interface IngestUsageResult {
  tenantId: TenantId;
  acceptedCount: number;
  duplicateCount: number;
  throttledCount: number;
  throttleStatus: ThrottleStatus;
  gracePeriod: GracePeriodStatusSummary | null;
  triggeredAlerts: OverageAlert[];
}

export interface TenantQuotaPolicy {
  id: string;
  tenantId: TenantId;
  metricCode: MetricCode;
  includedUnits: number;
  overageUnitPriceCentsPerThousand: MoneyCents;
  periodStart: IsoDateString;
  periodEnd: IsoDateString;
}

export interface QuotaEvaluation {
  tenantId: TenantId;
  metricCode: MetricCode;
  includedUnits: number;
  consumedUnits: number;
  remainingUnits: number;
  overageUnits: number;
  utilizationPct: number;
  estimatedOverageCents: MoneyCents;
  alertSeverity: AlertSeverity | null;
}

export interface OverageAlert {
  id: string;
  tenantId: TenantId;
  metricCode: MetricCode;
  severity: AlertSeverity;
  status: AlertStatus;
  thresholdPct: number;
  utilizationPct: number;
  consumedUnits: number;
  includedUnits: number;
  triggeredAt: IsoDateString;
  acknowledgedAt?: IsoDateString;
}

export interface UsageOverview {
  tenantId: TenantId;
  quotas: QuotaEvaluation[];
  alerts: OverageAlert[];
  recentEvents: UsageEvent[];
  totalEstimatedOverageCents: MoneyCents;
  gracePeriod: GracePeriodStatusSummary;
}
