import { domainEventBus } from "@/common/lib/utils/domain-event-bus.util";
import type { BillingRepository } from "../types/billing-repository.types";
import { recordPendingOverageLineItem } from "./billing.service";
import { createBillingRepository } from "./billing-repository.service";

const globalForBillingEvents = globalThis as typeof globalThis & {
  __pulseLedgerBillingHandlersRegistered?: boolean;
};

const defaultBillingRepository = createBillingRepository();

/**
 * Subscribes Billing & Invoices to `usage.quota_overage_detected` domain events
 * so pending overage line items are recorded strictly through Billing's own repository.
 */
export function registerBillingEventHandlers(
  repo: BillingRepository = defaultBillingRepository
): void {
  if (
    repo === defaultBillingRepository &&
    globalForBillingEvents.__pulseLedgerBillingHandlersRegistered
  ) {
    return;
  }

  domainEventBus.subscribe("usage.quota_overage_detected", async (event) => {
    await recordPendingOverageLineItem(
      {
        tenantId: event.tenantId,
        sourceKey: event.sourceKey,
        metricCode: event.metricCode,
        description: event.description,
        overageUnits: event.overageUnits,
        quantity: event.billableThousands,
        unitAmountCents: event.unitAmountCents,
        totalAmountCents: event.totalAmountCents,
        periodStart: event.periodStart,
        periodEnd: event.periodEnd,
        updatedAt: event.occurredAt,
      },
      repo
    );
  });

  if (repo === defaultBillingRepository) {
    globalForBillingEvents.__pulseLedgerBillingHandlersRegistered = true;
  }
}
