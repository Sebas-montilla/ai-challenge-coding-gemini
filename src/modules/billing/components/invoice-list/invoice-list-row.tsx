"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import Button from "@/common/components/ui/button";
import { formatShortDate } from "@/common/lib/utils/format-date.util";
import { updateInvoiceStatusAction } from "../../lib/actions/update-invoice-status.action";
import type { Invoice, PaymentStatus } from "../../lib/types/billing.types";
import { formatCurrencyCents } from "../../lib/utils/format-currency.util";
import PaymentStatusBadge from "../payment-status-badge";

interface InvoiceListRowProps {
  invoice: Invoice;
}

const InvoiceListRow = ({ invoice }: InvoiceListRowProps) => {
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleTransition = (nextStatus: PaymentStatus) => {
    setError(null);
    startTransition(async () => {
      const result = await updateInvoiceStatusAction({
        tenantId: invoice.tenantId,
        invoiceId: invoice.id,
        nextStatus,
      });
      if (!result.ok) {
        setError(result.error);
      }
    });
  };

  const canPay = invoice.status === "OPEN" || invoice.status === "PAST_DUE";

  return (
    <tr className="border-b border-slate-800/70 last:border-b-0 hover:bg-slate-900/60">
      <td className="px-4 py-3 font-mono text-xs text-white">
        <Link
          href={`/billing/invoices/${invoice.id}`}
          className="text-indigo-300 hover:text-indigo-200 underline-offset-4 hover:underline"
        >
          {invoice.invoiceNumber}
        </Link>
        {error && <p className="mt-1 text-[11px] text-rose-400">{error}</p>}
      </td>
      <td className="px-4 py-3 text-xs text-slate-300">
        {formatShortDate(invoice.periodStart)} – {formatShortDate(invoice.periodEnd)}
      </td>
      <td className="px-4 py-3">
        <PaymentStatusBadge status={invoice.status} />
      </td>
      <td className="px-4 py-3 text-xs text-slate-400">
        {formatShortDate(invoice.dueAt)}
      </td>
      <td className="px-4 py-3 text-right font-mono text-xs font-semibold text-white">
        {formatCurrencyCents(invoice.totalCents, invoice.currency)}
      </td>
      <td className="px-4 py-3 text-right">
        <div className="inline-flex items-center gap-1.5">
          {canPay && (
            <>
              <Button
                size="sm"
                variant="secondary"
                disabled={isPending}
                onClick={() => handleTransition("PAID")}
              >
                Mark Paid
              </Button>
              <Button
                size="sm"
                variant="ghost"
                disabled={isPending}
                onClick={() => handleTransition("VOID")}
              >
                Void
              </Button>
            </>
          )}
          <Link
            href={`/billing/invoices/${invoice.id}`}
            className="text-xs text-slate-300 hover:text-white px-2 py-1 rounded hover:bg-slate-800"
          >
            Inspect
          </Link>
        </div>
      </td>
    </tr>
  );
};

export default InvoiceListRow;
