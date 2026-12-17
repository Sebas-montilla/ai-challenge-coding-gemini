import type { CurrencyCode, IsoDateString, MoneyCents, TenantId } from "@/common/lib/types/shared.types";

/**
 * Raw persistence rows stored in the singleton client.
 * Kept structurally independent from domain modules so `src/common` never imports from `src/modules`.
 */
export interface SubscriptionRow {
  id: string;
  tenantId: TenantId;
  planTier: "STARTER" | "GROWTH" | "ENTERPRISE";
  interval: "MONTHLY" | "ANNUAL";
  currency: CurrencyCode;
  unitPriceCents: MoneyCents;
  currentPeriodStart: IsoDateString;
  currentPeriodEnd: IsoDateString;
  status: "ACTIVE" | "PAST_DUE" | "CANCELED";
  updatedAt: IsoDateString;
}

export interface InvoiceLineItemRow {
  id: string;
  description: string;
  kind: "SUBSCRIPTION" | "PRORATION_CREDIT" | "PRORATION_CHARGE" | "OVERAGE" | "TAX";
  quantity: number;
  unitAmountCents: MoneyCents;
  totalAmountCents: MoneyCents;
}

export interface InvoiceRow {
  id: string;
  invoiceNumber: string;
  tenantId: TenantId;
  subscriptionId: string;
  status: "DRAFT" | "OPEN" | "PAID" | "PAST_DUE" | "VOID";
  currency: CurrencyCode;
  periodStart: IsoDateString;
  periodEnd: IsoDateString;
  lineItems: InvoiceLineItemRow[];
  subtotalCents: MoneyCents;
  taxCents: MoneyCents;
  totalCents: MoneyCents;
  issuedAt: IsoDateString;
  dueAt: IsoDateString;
  paidAt?: IsoDateString;
}

export interface PendingOverageItemRow {
  id: string;
  tenantId: TenantId;
  sourceKey: string;
  metricCode: string;
  description: string;
  overageUnits: number;
  quantity: number;
  unitAmountCents: MoneyCents;
  totalAmountCents: MoneyCents;
  status: "PENDING" | "INVOICED";
  periodStart: IsoDateString;
  periodEnd: IsoDateString;
  updatedAt: IsoDateString;
}

export interface UsageEventRow {
  id: string;
  tenantId: TenantId;
  eventId: string;
  idempotencyKey: string;
  metricCode: "API_REQUESTS" | "WEBHOOK_DELIVERIES" | "COMPUTE_SECONDS";
  quantity: number;
  priority: "CRITICAL" | "NON_CRITICAL";
  timestamp: IsoDateString;
  metadata?: Record<string, string>;
}

export interface QuotaPolicyRow {
  id: string;
  tenantId: TenantId;
  metricCode: "API_REQUESTS" | "WEBHOOK_DELIVERIES" | "COMPUTE_SECONDS";
  includedUnits: number;
  overageUnitPriceCentsPerThousand: MoneyCents;
  periodStart: IsoDateString;
  periodEnd: IsoDateString;
}

export interface OverageAlertRow {
  id: string;
  tenantId: TenantId;
  metricCode: "API_REQUESTS" | "WEBHOOK_DELIVERIES" | "COMPUTE_SECONDS";
  severity: "WARNING" | "EXCEEDED" | "CRITICAL";
  status: "ACTIVE" | "ACKNOWLEDGED";
  thresholdPct: number;
  utilizationPct: number;
  consumedUnits: number;
  includedUnits: number;
  triggeredAt: IsoDateString;
  acknowledgedAt?: IsoDateString;
}

export interface GracePeriodRow {
  id: string;
  tenantId: TenantId;
  metricCode: "API_REQUESTS" | "WEBHOOK_DELIVERIES" | "COMPUTE_SECONDS";
  startedAt: IsoDateString;
  expiresAt: IsoDateString;
  periodStart: IsoDateString;
  periodEnd: IsoDateString;
  resolvedAt?: IsoDateString;
}

export interface IdempotencyLedgerRow {
  tenantId: TenantId;
  eventId: string;
  recordedAtMs: number;
  eventTimestampMs: number;
}

export interface OrganizationRow {
  tenantId: TenantId;
  name: string;
  slug: string;
  billingEmail: string;
  region: string;
  createdAt: IsoDateString;
}

export interface MemberRow {
  id: string;
  tenantId: TenantId;
  name: string;
  email: string;
  role: "OWNER" | "ADMIN" | "VIEWER";
  joinedAt: IsoDateString;
}

export interface ApiKeyRow {
  id: string;
  tenantId: TenantId;
  label: string;
  prefix: string;
  lastFour: string;
  scopes: string[];
  status: "ACTIVE" | "REVOKED";
  createdAt: IsoDateString;
  lastUsedAt?: IsoDateString;
}

export interface PulseLedgerStore {
  subscriptions: SubscriptionRow[];
  invoices: InvoiceRow[];
  pendingOverageItems: PendingOverageItemRow[];
  usageEvents: UsageEventRow[];
  quotaPolicies: QuotaPolicyRow[];
  overageAlerts: OverageAlertRow[];
  gracePeriods: GracePeriodRow[];
  idempotencyLedger: IdempotencyLedgerRow[];
  organizations: OrganizationRow[];
  members: MemberRow[];
  apiKeys: ApiKeyRow[];
}

function createSeedStore(): PulseLedgerStore {
  const seedNowMs = Date.now();
  const graceStartedIso = new Date(seedNowMs - 12 * 60 * 60 * 1000).toISOString();
  const graceExpiresIso = new Date(seedNowMs + 36 * 60 * 60 * 1000).toISOString();

  const seededUsageEvents: UsageEventRow[] = [
    {
      id: "evt_acme_01",
      tenantId: "ten_acme_cloud",
      eventId: "req_batch_20261215_001",
      idempotencyKey: "req_batch_20261215_001",
      metricCode: "API_REQUESTS",
      quantity: 620000,
      priority: "NON_CRITICAL",
      timestamp: "2026-12-14T18:10:00.000Z",
      metadata: { region: "us-east-1", endpoint: "/v1/tokens" },
    },
    {
      id: "evt_acme_02",
      tenantId: "ten_acme_cloud",
      eventId: "req_batch_20261215_002",
      idempotencyKey: "req_batch_20261215_002",
      metricCode: "API_REQUESTS",
      quantity: 422500,
      priority: "NON_CRITICAL",
      timestamp: "2026-12-15T10:40:00.000Z",
      metadata: { region: "us-east-1", endpoint: "/v1/events" },
    },
    {
      id: "evt_acme_03",
      tenantId: "ten_acme_cloud",
      eventId: "wh_batch_20261215_001",
      idempotencyKey: "wh_batch_20261215_001",
      metricCode: "WEBHOOK_DELIVERIES",
      quantity: 84000,
      priority: "NON_CRITICAL",
      timestamp: "2026-12-15T11:15:00.000Z",
      metadata: { topic: "invoice.paid" },
    },
    {
      id: "evt_acme_04",
      tenantId: "ten_acme_cloud",
      eventId: "cmp_batch_20261215_001",
      idempotencyKey: "cmp_batch_20261215_001",
      metricCode: "COMPUTE_SECONDS",
      quantity: 18500,
      priority: "CRITICAL",
      timestamp: "2026-12-15T12:00:00.000Z",
      metadata: { cluster: "worker-pool-a" },
    },
    {
      id: "evt_ns_01",
      tenantId: "ten_northstar_ai",
      eventId: "ns_api_20261215_001",
      idempotencyKey: "ns_api_20261215_001",
      metricCode: "API_REQUESTS",
      quantity: 3100000,
      priority: "NON_CRITICAL",
      timestamp: "2026-12-15T09:00:00.000Z",
    },
  ];

  return {
    subscriptions: [
      {
        id: "sub_acme_01",
        tenantId: "ten_acme_cloud",
        planTier: "GROWTH",
        interval: "MONTHLY",
        currency: "USD",
        unitPriceCents: 19900,
        currentPeriodStart: "2026-12-01T00:00:00.000Z",
        currentPeriodEnd: "2026-12-31T00:00:00.000Z",
        status: "ACTIVE",
        updatedAt: "2026-12-01T00:00:00.000Z",
      },
      {
        id: "sub_northstar_01",
        tenantId: "ten_northstar_ai",
        planTier: "ENTERPRISE",
        interval: "MONTHLY",
        currency: "USD",
        unitPriceCents: 79900,
        currentPeriodStart: "2026-12-01T00:00:00.000Z",
        currentPeriodEnd: "2026-12-31T00:00:00.000Z",
        status: "ACTIVE",
        updatedAt: "2026-12-01T00:00:00.000Z",
      },
    ],
    invoices: [
      {
        id: "inv_2026_1201",
        invoiceNumber: "PL-2026-1201",
        tenantId: "ten_acme_cloud",
        subscriptionId: "sub_acme_01",
        status: "OPEN",
        currency: "USD",
        periodStart: "2026-12-01T00:00:00.000Z",
        periodEnd: "2026-12-31T00:00:00.000Z",
        lineItems: [
          {
            id: "li_101",
            description: "Growth Plan — Monthly Base",
            kind: "SUBSCRIPTION",
            quantity: 1,
            unitAmountCents: 19900,
            totalAmountCents: 19900,
          },
          {
            id: "li_102",
            description: "API Requests Overage (42,500 units @ $0.40 / 1k)",
            kind: "OVERAGE",
            quantity: 43,
            unitAmountCents: 40,
            totalAmountCents: 1720,
          },
        ],
        subtotalCents: 21620,
        taxCents: 1784,
        totalCents: 23404,
        issuedAt: "2026-12-01T00:05:00.000Z",
        dueAt: "2026-12-15T00:00:00.000Z",
      },
      {
        id: "inv_2026_1101",
        invoiceNumber: "PL-2026-1101",
        tenantId: "ten_acme_cloud",
        subscriptionId: "sub_acme_01",
        status: "PAID",
        currency: "USD",
        periodStart: "2026-11-01T00:00:00.000Z",
        periodEnd: "2026-11-30T00:00:00.000Z",
        lineItems: [
          {
            id: "li_091",
            description: "Growth Plan — Monthly Base",
            kind: "SUBSCRIPTION",
            quantity: 1,
            unitAmountCents: 19900,
            totalAmountCents: 19900,
          },
        ],
        subtotalCents: 19900,
        taxCents: 1642,
        totalCents: 21542,
        issuedAt: "2026-11-01T00:05:00.000Z",
        dueAt: "2026-11-15T00:00:00.000Z",
        paidAt: "2026-11-04T14:22:00.000Z",
      },
      {
        id: "inv_2026_1202",
        invoiceNumber: "PL-2026-1202",
        tenantId: "ten_northstar_ai",
        subscriptionId: "sub_northstar_01",
        status: "PAID",
        currency: "USD",
        periodStart: "2026-12-01T00:00:00.000Z",
        periodEnd: "2026-12-31T00:00:00.000Z",
        lineItems: [
          {
            id: "li_201",
            description: "Enterprise Plan — Monthly Base",
            kind: "SUBSCRIPTION",
            quantity: 1,
            unitAmountCents: 79900,
            totalAmountCents: 79900,
          },
        ],
        subtotalCents: 79900,
        taxCents: 6592,
        totalCents: 86492,
        issuedAt: "2026-12-01T00:05:00.000Z",
        dueAt: "2026-12-15T00:00:00.000Z",
        paidAt: "2026-12-02T09:15:00.000Z",
      },
    ],
    pendingOverageItems: [
      {
        id: "pov_acme_api_202612",
        tenantId: "ten_acme_cloud",
        sourceKey: "ten_acme_cloud:API_REQUESTS:2026-12-01T00:00:00.000Z",
        metricCode: "API_REQUESTS",
        description: "API Requests Overage (42,500 units @ $0.40 / 1k)",
        overageUnits: 42500,
        quantity: 43,
        unitAmountCents: 40,
        totalAmountCents: 1720,
        status: "PENDING",
        periodStart: "2026-12-01T00:00:00.000Z",
        periodEnd: "2026-12-31T00:00:00.000Z",
        updatedAt: graceStartedIso,
      },
    ],
    usageEvents: seededUsageEvents,
    quotaPolicies: [
      {
        id: "qp_acme_api",
        tenantId: "ten_acme_cloud",
        metricCode: "API_REQUESTS",
        includedUnits: 1000000,
        overageUnitPriceCentsPerThousand: 40,
        periodStart: "2026-12-01T00:00:00.000Z",
        periodEnd: "2026-12-31T00:00:00.000Z",
      },
      {
        id: "qp_acme_wh",
        tenantId: "ten_acme_cloud",
        metricCode: "WEBHOOK_DELIVERIES",
        includedUnits: 100000,
        overageUnitPriceCentsPerThousand: 25,
        periodStart: "2026-12-01T00:00:00.000Z",
        periodEnd: "2026-12-31T00:00:00.000Z",
      },
      {
        id: "qp_acme_cmp",
        tenantId: "ten_acme_cloud",
        metricCode: "COMPUTE_SECONDS",
        includedUnits: 50000,
        overageUnitPriceCentsPerThousand: 120,
        periodStart: "2026-12-01T00:00:00.000Z",
        periodEnd: "2026-12-31T00:00:00.000Z",
      },
      {
        id: "qp_ns_api",
        tenantId: "ten_northstar_ai",
        metricCode: "API_REQUESTS",
        includedUnits: 5000000,
        overageUnitPriceCentsPerThousand: 20,
        periodStart: "2026-12-01T00:00:00.000Z",
        periodEnd: "2026-12-31T00:00:00.000Z",
      },
    ],
    overageAlerts: [
      {
        id: "alt_acme_01",
        tenantId: "ten_acme_cloud",
        metricCode: "API_REQUESTS",
        severity: "EXCEEDED",
        status: "ACTIVE",
        thresholdPct: 100,
        utilizationPct: 104.25,
        consumedUnits: 1042500,
        includedUnits: 1000000,
        triggeredAt: "2026-12-15T10:40:00.000Z",
      },
      {
        id: "alt_acme_02",
        tenantId: "ten_acme_cloud",
        metricCode: "WEBHOOK_DELIVERIES",
        severity: "WARNING",
        status: "ACTIVE",
        thresholdPct: 80,
        utilizationPct: 84.0,
        consumedUnits: 84000,
        includedUnits: 100000,
        triggeredAt: "2026-12-15T11:15:00.000Z",
      },
    ],
    gracePeriods: [
      {
        id: "gp_acme_api_01",
        tenantId: "ten_acme_cloud",
        metricCode: "API_REQUESTS",
        startedAt: graceStartedIso,
        expiresAt: graceExpiresIso,
        periodStart: "2026-12-01T00:00:00.000Z",
        periodEnd: "2026-12-31T00:00:00.000Z",
      },
    ],
    idempotencyLedger: seededUsageEvents.map((evt) => ({
      tenantId: evt.tenantId,
      eventId: evt.eventId,
      recordedAtMs: seedNowMs - 60 * 60 * 1000,
      eventTimestampMs: new Date(evt.timestamp).getTime(),
    })),
    organizations: [
      {
        tenantId: "ten_acme_cloud",
        name: "Acme Cloud Systems",
        slug: "acme-cloud",
        billingEmail: "finance@acmecloud.io",
        region: "us-east-1",
        createdAt: "2025-06-14T10:00:00.000Z",
      },
      {
        tenantId: "ten_northstar_ai",
        name: "Northstar AI Labs",
        slug: "northstar-ai",
        billingEmail: "ap@northstar.ai",
        region: "eu-west-1",
        createdAt: "2025-09-02T08:30:00.000Z",
      },
    ],
    members: [
      {
        id: "mem_01",
        tenantId: "ten_acme_cloud",
        name: "Elena Rostova",
        email: "elena@acmecloud.io",
        role: "OWNER",
        joinedAt: "2025-06-14T10:00:00.000Z",
      },
      {
        id: "mem_02",
        tenantId: "ten_acme_cloud",
        name: "Marcus Vance",
        email: "marcus@acmecloud.io",
        role: "ADMIN",
        joinedAt: "2025-08-03T12:15:00.000Z",
      },
      {
        id: "mem_03",
        tenantId: "ten_acme_cloud",
        name: "Sora Takahashi",
        email: "sora@acmecloud.io",
        role: "VIEWER",
        joinedAt: "2026-01-19T09:45:00.000Z",
      },
    ],
    apiKeys: [
      {
        id: "key_live_01",
        tenantId: "ten_acme_cloud",
        label: "Production Ingestion Gateway",
        prefix: "pl_live_",
        lastFour: "8f3a",
        scopes: ["usage:write", "billing:read"],
        status: "ACTIVE",
        createdAt: "2025-11-10T16:00:00.000Z",
        lastUsedAt: "2026-12-15T12:00:00.000Z",
      },
      {
        id: "key_live_02",
        tenantId: "ten_acme_cloud",
        label: "Analytics Read-Only Sync",
        prefix: "pl_live_",
        lastFour: "19c4",
        scopes: ["usage:read", "invoices:read"],
        status: "ACTIVE",
        createdAt: "2026-03-22T11:20:00.000Z",
        lastUsedAt: "2026-12-14T22:10:00.000Z",
      },
    ],
  };
}

const globalForDb = globalThis as typeof globalThis & {
  __pulseLedgerDb?: PulseLedgerStore;
};

export const dbClient: PulseLedgerStore =
  globalForDb.__pulseLedgerDb ?? (globalForDb.__pulseLedgerDb = createSeedStore());
