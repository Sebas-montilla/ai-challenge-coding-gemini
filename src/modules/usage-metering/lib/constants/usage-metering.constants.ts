import type { AlertSeverity, MetricCode } from "../types/usage-metering.types";

export interface MeterDefinition {
  code: MetricCode;
  label: string;
  unitLabel: string;
  defaultOverageCentsPerThousand: number;
}

export const METER_DEFINITIONS: Record<MetricCode, MeterDefinition> = {
  API_REQUESTS: {
    code: "API_REQUESTS",
    label: "API Requests",
    unitLabel: "requests",
    defaultOverageCentsPerThousand: 40,
  },
  WEBHOOK_DELIVERIES: {
    code: "WEBHOOK_DELIVERIES",
    label: "Webhook Deliveries",
    unitLabel: "deliveries",
    defaultOverageCentsPerThousand: 25,
  },
  COMPUTE_SECONDS: {
    code: "COMPUTE_SECONDS",
    label: "Compute Seconds",
    unitLabel: "seconds",
    defaultOverageCentsPerThousand: 120,
  },
};

export const OVERAGE_THRESHOLDS = {
  WARNING_PCT: 80,
  EXCEEDED_PCT: 100,
  CRITICAL_PCT: 120,
} as const;

export const SEVERITY_RANK: Record<AlertSeverity, number> = {
  WARNING: 1,
  EXCEEDED: 2,
  CRITICAL: 3,
};

export const MAX_INGEST_BATCH_SIZE = 500;

export const GRACE_PERIOD_DURATION_HOURS = 48;

export const GRACE_PERIOD_DURATION_MS = GRACE_PERIOD_DURATION_HOURS * 60 * 60 * 1000;

/** 5-minute deduplication window for eventId idempotency. */
export const IDEMPOTENCY_WINDOW_MS = 5 * 60 * 1000;

export const THROTTLED_METRIC_CODE: MetricCode = "API_REQUESTS";
