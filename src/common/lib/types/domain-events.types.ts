import type {
  IsoDateString,
  MoneyCents,
  TenantId,
} from "@/common/lib/types/shared.types";

export interface QuotaOverageDetectedEvent {
  sourceKey: string;
  tenantId: TenantId;
  metricCode: string;
  description: string;
  overageUnits: number;
  billableThousands: number;
  unitAmountCents: MoneyCents;
  totalAmountCents: MoneyCents;
  periodStart: IsoDateString;
  periodEnd: IsoDateString;
  gracePeriodStartedAt: IsoDateString;
  gracePeriodEndsAt: IsoDateString;
  occurredAt: IsoDateString;
}

export interface PlanUpgradedEvent {
  tenantId: TenantId;
  previousPlanTier: string;
  newPlanTier: string;
  includedApiRequests: number;
  occurredAt: IsoDateString;
}

export interface DomainEventMap {
  "usage.quota_overage_detected": QuotaOverageDetectedEvent;
  "billing.plan_upgraded": PlanUpgradedEvent;
}

export type DomainEventName = keyof DomainEventMap;
