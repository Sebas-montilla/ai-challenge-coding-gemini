import { domainEventBus } from "@/common/lib/utils/domain-event-bus.util";
import { THROTTLED_METRIC_CODE } from "../constants/usage-metering.constants";
import type { UsageMeteringRepository } from "../types/usage-repository.types";
import { sumUsageByMetric } from "../utils/aggregate-usage-events.util";
import { createUsageRepository } from "./usage-repository.service";

const globalForUsageEvents = globalThis as typeof globalThis & {
  __pulseLedgerUsageHandlersRegistered?: boolean;
};

const defaultUsageRepository = createUsageRepository();

/**
 * Subscribes Usage Metering to Billing's `billing.plan_upgraded` domain event
 * to raise quota ceilings and resolve active grace periods without cross-module coupling.
 */
export function registerUsageEventHandlers(
  repo: UsageMeteringRepository = defaultUsageRepository
): void {
  if (repo === defaultUsageRepository && globalForUsageEvents.__pulseLedgerUsageHandlersRegistered) {
    return;
  }

  domainEventBus.subscribe("billing.plan_upgraded", async (event) => {
    await repo.updateQuotaPolicyLimit(
      event.tenantId,
      THROTTLED_METRIC_CODE,
      event.includedApiRequests
    );

    const events = await repo.listUsageEventsByTenant(
      event.tenantId,
      THROTTLED_METRIC_CODE
    );
    const totals = sumUsageByMetric(events);
    if (totals[THROTTLED_METRIC_CODE] <= event.includedApiRequests) {
      await repo.resolveGracePeriod(
        event.tenantId,
        THROTTLED_METRIC_CODE,
        event.occurredAt
      );
    }
  });

  if (repo === defaultUsageRepository) {
    globalForUsageEvents.__pulseLedgerUsageHandlersRegistered = true;
  }
}
