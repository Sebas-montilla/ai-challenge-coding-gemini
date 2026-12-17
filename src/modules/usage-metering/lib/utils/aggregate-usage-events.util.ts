import { randomUUID } from "node:crypto";
import type { TenantId } from "@/common/lib/types/shared.types";
import { IDEMPOTENCY_WINDOW_MS } from "../constants/usage-metering.constants";
import type {
  MetricCode,
  UsageEvent,
  UsageEventInput,
} from "../types/usage-metering.types";

export interface DeduplicateResult {
  accepted: UsageEvent[];
  duplicateCount: number;
}

/**
 * Eliminates duplicate eventIds within the incoming batch (inside the 5-minute
 * idempotency window) and normalizes priority & eventId fields.
 */
export function deduplicateBatchEvents(
  tenantId: TenantId,
  events: UsageEventInput[],
  existingKeys: Set<string>,
  nowIso: string = new Date().toISOString(),
  windowMs: number = IDEMPOTENCY_WINDOW_MS
): DeduplicateResult {
  const seenInWindow = new Map<string, number[]>();
  const accepted: UsageEvent[] = [];
  let duplicateCount = 0;

  for (const raw of events) {
    const resolvedEventId = raw.eventId || raw.idempotencyKey || "";
    const timestampIso = raw.timestamp ?? nowIso;
    const timestampMs = new Date(timestampIso).getTime();

    if (existingKeys.has(resolvedEventId)) {
      duplicateCount += 1;
      continue;
    }

    const previousTimestamps = seenInWindow.get(resolvedEventId) ?? [];
    const isDuplicateInWindow = previousTimestamps.some(
      (seenMs) => Math.abs(timestampMs - seenMs) <= windowMs
    );

    if (isDuplicateInWindow) {
      duplicateCount += 1;
      continue;
    }

    previousTimestamps.push(timestampMs);
    seenInWindow.set(resolvedEventId, previousTimestamps);

    accepted.push({
      id: `evt_${randomUUID().slice(0, 8)}`,
      tenantId,
      eventId: resolvedEventId,
      idempotencyKey: resolvedEventId,
      metricCode: raw.metricCode,
      quantity: raw.quantity,
      priority: raw.priority ?? "NON_CRITICAL",
      timestamp: timestampIso,
      metadata: raw.metadata,
    });
  }

  return { accepted, duplicateCount };
}

export function sumUsageByMetric(events: UsageEvent[]): Record<MetricCode, number> {
  const totals: Record<MetricCode, number> = {
    API_REQUESTS: 0,
    WEBHOOK_DELIVERIES: 0,
    COMPUTE_SECONDS: 0,
  };

  for (const event of events) {
    totals[event.metricCode] += event.quantity;
  }

  return totals;
}
