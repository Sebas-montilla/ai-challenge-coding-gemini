import type { IsoDateString, TenantId } from "@/common/lib/types/shared.types";
import type {
  Invoice,
  PaymentStatus,
  PendingOverageLineItem,
  TenantSubscription,
} from "./billing.types";

/**
 * Data access port for the Billing & Invoices domain.
 * Services depend on this interface rather than a concrete storage driver.
 */
export interface BillingRepository {
  findSubscriptionByTenant(tenantId: TenantId): Promise<TenantSubscription | null>;
  saveSubscription(subscription: TenantSubscription): Promise<TenantSubscription>;
  listInvoicesByTenant(tenantId: TenantId): Promise<Invoice[]>;
  findInvoiceById(tenantId: TenantId, invoiceId: string): Promise<Invoice | null>;
  saveInvoice(invoice: Invoice): Promise<Invoice>;
  updateInvoicePaymentStatus(
    tenantId: TenantId,
    invoiceId: string,
    status: PaymentStatus,
    paidAt?: IsoDateString
  ): Promise<Invoice | null>;
  listPendingOverageItems(tenantId: TenantId): Promise<PendingOverageLineItem[]>;
  upsertPendingOverageItem(
    item: PendingOverageLineItem
  ): Promise<PendingOverageLineItem>;
  markPendingOverageItemsInvoiced(
    tenantId: TenantId,
    itemIds: string[]
  ): Promise<void>;
}
