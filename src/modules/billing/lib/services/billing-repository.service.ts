import { dbClient } from "@/common/lib/db/client";
import type { IsoDateString, TenantId } from "@/common/lib/types/shared.types";
import type { BillingRepository } from "../types/billing-repository.types";
import type {
  Invoice,
  PaymentStatus,
  PendingOverageLineItem,
  TenantSubscription,
} from "../types/billing.types";

export function createBillingRepository(): BillingRepository {
  return {
    async findSubscriptionByTenant(tenantId: TenantId): Promise<TenantSubscription | null> {
      const row = dbClient.subscriptions.find((sub) => sub.tenantId === tenantId);
      return row ? { ...row } : null;
    },

    async saveSubscription(subscription: TenantSubscription): Promise<TenantSubscription> {
      const idx = dbClient.subscriptions.findIndex(
        (sub) => sub.tenantId === subscription.tenantId
      );
      const record = { ...subscription };
      if (idx >= 0) {
        dbClient.subscriptions[idx] = record;
      } else {
        dbClient.subscriptions.push(record);
      }
      return { ...record };
    },

    async listInvoicesByTenant(tenantId: TenantId): Promise<Invoice[]> {
      return dbClient.invoices
        .filter((inv) => inv.tenantId === tenantId)
        .map((inv) => ({
          ...inv,
          lineItems: inv.lineItems.map((item) => ({ ...item })),
        }))
        .sort((a, b) => b.issuedAt.localeCompare(a.issuedAt));
    },

    async findInvoiceById(tenantId: TenantId, invoiceId: string): Promise<Invoice | null> {
      const row = dbClient.invoices.find(
        (inv) => inv.tenantId === tenantId && inv.id === invoiceId
      );
      if (!row) return null;
      return {
        ...row,
        lineItems: row.lineItems.map((item) => ({ ...item })),
      };
    },

    async saveInvoice(invoice: Invoice): Promise<Invoice> {
      const record = {
        ...invoice,
        lineItems: invoice.lineItems.map((item) => ({ ...item })),
      };
      dbClient.invoices.unshift(record);
      return {
        ...record,
        lineItems: record.lineItems.map((item) => ({ ...item })),
      };
    },

    async updateInvoicePaymentStatus(
      tenantId: TenantId,
      invoiceId: string,
      status: PaymentStatus,
      paidAt?: IsoDateString
    ): Promise<Invoice | null> {
      const target = dbClient.invoices.find(
        (inv) => inv.tenantId === tenantId && inv.id === invoiceId
      );
      if (!target) return null;

      target.status = status;
      if (paidAt) {
        target.paidAt = paidAt;
      }

      return {
        ...target,
        lineItems: target.lineItems.map((item) => ({ ...item })),
      };
    },

    async listPendingOverageItems(
      tenantId: TenantId
    ): Promise<PendingOverageLineItem[]> {
      return dbClient.pendingOverageItems
        .filter((item) => item.tenantId === tenantId && item.status === "PENDING")
        .map((item) => ({ ...item }))
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    },

    async upsertPendingOverageItem(
      item: PendingOverageLineItem
    ): Promise<PendingOverageLineItem> {
      const existing = dbClient.pendingOverageItems.find(
        (row) =>
          row.tenantId === item.tenantId &&
          row.sourceKey === item.sourceKey &&
          row.status === "PENDING"
      );

      if (existing) {
        existing.description = item.description;
        existing.overageUnits = item.overageUnits;
        existing.quantity = item.quantity;
        existing.unitAmountCents = item.unitAmountCents;
        existing.totalAmountCents = item.totalAmountCents;
        existing.periodStart = item.periodStart;
        existing.periodEnd = item.periodEnd;
        existing.updatedAt = item.updatedAt;
        return { ...existing };
      }

      const record = { ...item };
      dbClient.pendingOverageItems.unshift(record);
      return { ...record };
    },

    async markPendingOverageItemsInvoiced(
      tenantId: TenantId,
      itemIds: string[]
    ): Promise<void> {
      const idSet = new Set(itemIds);
      for (const row of dbClient.pendingOverageItems) {
        if (row.tenantId === tenantId && idSet.has(row.id)) {
          row.status = "INVOICED";
        }
      }
    },
  };
}
