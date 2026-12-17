import type { CurrencyCode, IsoDateString, MoneyCents, TenantId } from "@/common/lib/types/shared.types";
import {
  DEFAULT_TAX_RATE_BPS,
  INVOICE_NET_TERMS_DAYS,
  PAYMENT_STATUS_TRANSITIONS,
} from "../constants/billing.constants";
import type {
  Invoice,
  InvoiceLineItem,
  OverageChargeLineInput,
  PaymentStatus,
} from "../types/billing.types";

export interface BuildInvoiceParams {
  id: string;
  invoiceNumber: string;
  tenantId: TenantId;
  subscriptionId: string;
  currency: CurrencyCode;
  periodStart: IsoDateString;
  periodEnd: IsoDateString;
  issuedAt: IsoDateString;
  baseSubscriptionLine?: {
    description: string;
    amountCents: MoneyCents;
  };
  prorationLines?: InvoiceLineItem[];
  overageCharges?: OverageChargeLineInput[];
  taxRateBps?: number;
}

export function canTransitionPaymentStatus(
  current: PaymentStatus,
  next: PaymentStatus
): boolean {
  return PAYMENT_STATUS_TRANSITIONS[current].includes(next);
}

export function buildInvoice(params: BuildInvoiceParams): Invoice {
  const lineItems: InvoiceLineItem[] = [];

  if (params.baseSubscriptionLine) {
    lineItems.push({
      id: `${params.id}_sub`,
      description: params.baseSubscriptionLine.description,
      kind: "SUBSCRIPTION",
      quantity: 1,
      unitAmountCents: params.baseSubscriptionLine.amountCents,
      totalAmountCents: params.baseSubscriptionLine.amountCents,
    });
  }

  if (params.prorationLines && params.prorationLines.length > 0) {
    for (const [index, line] of params.prorationLines.entries()) {
      lineItems.push({
        ...line,
        id: `${params.id}_pro_${index + 1}`,
      });
    }
  }

  if (params.overageCharges && params.overageCharges.length > 0) {
    for (const [index, overage] of params.overageCharges.entries()) {
      lineItems.push({
        id: `${params.id}_ovg_${index + 1}`,
        description: overage.description,
        kind: "OVERAGE",
        quantity: overage.quantity,
        unitAmountCents: overage.unitAmountCents,
        totalAmountCents: overage.totalAmountCents,
      });
    }
  }

  const subtotalCents = lineItems.reduce(
    (sum, item) => sum + item.totalAmountCents,
    0
  );

  const taxRateBps = params.taxRateBps ?? DEFAULT_TAX_RATE_BPS;
  // Credit invoices (negative subtotal) do not accrue positive sales tax.
  const taxCents =
    subtotalCents > 0 ? Math.round((subtotalCents * taxRateBps) / 10_000) : 0;
  const totalCents = subtotalCents + taxCents;

  const issuedDate = new Date(params.issuedAt);
  const dueDate = new Date(
    issuedDate.getTime() + INVOICE_NET_TERMS_DAYS * 24 * 60 * 60 * 1000
  );

  return {
    id: params.id,
    invoiceNumber: params.invoiceNumber,
    tenantId: params.tenantId,
    subscriptionId: params.subscriptionId,
    status: "OPEN",
    currency: params.currency,
    periodStart: params.periodStart,
    periodEnd: params.periodEnd,
    lineItems,
    subtotalCents,
    taxCents,
    totalCents,
    issuedAt: params.issuedAt,
    dueAt: dueDate.toISOString(),
  };
}
