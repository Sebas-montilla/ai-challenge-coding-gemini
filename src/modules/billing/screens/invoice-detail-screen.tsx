import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import Card from "@/common/components/ui/card";
import type { TenantId } from "@/common/lib/types/shared.types";
import { formatDateTimeUtc, formatShortDate } from "@/common/lib/utils/format-date.util";
import PaymentStatusBadge from "../components/payment-status-badge";
import { getInvoiceDetail } from "../lib/services/billing.service";
import { formatCurrencyCents } from "../lib/utils/format-currency.util";

interface InvoiceDetailScreenProps {
  tenantId: TenantId;
  invoiceId: string;
}

const InvoiceDetailScreen = async ({
  tenantId,
  invoiceId,
}: InvoiceDetailScreenProps) => {
  const invoice = await getInvoiceDetail(tenantId, invoiceId);

  if (!invoice) {
    return (
      <Card className="p-8 space-y-3">
        <h2 className="text-lg font-semibold text-white">Invoice Not Found</h2>
        <p className="text-sm text-slate-400">
          No invoice matching <span className="font-mono text-slate-200">{invoiceId}</span> exists for tenant{" "}
          <span className="font-mono text-slate-200">{tenantId}</span>.
        </p>
        <Link
          href="/billing"
          className="inline-flex items-center gap-1.5 text-sm text-indigo-300 hover:text-indigo-200"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Billing
        </Link>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Link
        href="/billing"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-white"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Billing &amp; Invoices
      </Link>

      <Card className="p-6 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-800 pb-5">
          <div>
            <p className="text-xs uppercase tracking-wider text-slate-400">
              Invoice Statement
            </p>
            <h2 className="mt-1 text-xl font-semibold font-mono text-white">
              {invoice.invoiceNumber}
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Period: {formatShortDate(invoice.periodStart)} – {formatShortDate(invoice.periodEnd)}
            </p>
          </div>
          <div className="text-right space-y-1.5">
            <PaymentStatusBadge status={invoice.status} />
            <p className="text-xs text-slate-400">
              Issued {formatDateTimeUtc(invoice.issuedAt)}
            </p>
            {invoice.paidAt && (
              <p className="text-xs text-emerald-300">
                Paid {formatDateTimeUtc(invoice.paidAt)}
              </p>
            )}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 text-[11px] uppercase tracking-wider text-slate-400">
                <th className="py-2 font-medium">Description</th>
                <th className="py-2 font-medium">Kind</th>
                <th className="py-2 font-medium text-right">Qty</th>
                <th className="py-2 font-medium text-right">Unit</th>
                <th className="py-2 font-medium text-right">Amount</th>
              </tr>
            </thead>
            <tbody>
              {invoice.lineItems.map((item) => (
                <tr key={item.id} className="border-b border-slate-800/60 text-sm">
                  <td className="py-3 text-slate-200">{item.description}</td>
                  <td className="py-3 text-xs font-mono text-slate-400">{item.kind}</td>
                  <td className="py-3 text-right font-mono text-slate-300">
                    {item.quantity}
                  </td>
                  <td className="py-3 text-right font-mono text-slate-300">
                    {formatCurrencyCents(item.unitAmountCents, invoice.currency)}
                  </td>
                  <td className="py-3 text-right font-mono font-medium text-white">
                    {formatCurrencyCents(item.totalAmountCents, invoice.currency)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex justify-end">
          <div className="w-full max-w-xs space-y-2 text-sm">
            <div className="flex justify-between text-slate-400">
              <span>Subtotal</span>
              <span className="font-mono">
                {formatCurrencyCents(invoice.subtotalCents, invoice.currency)}
              </span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>Tax</span>
              <span className="font-mono">
                {formatCurrencyCents(invoice.taxCents, invoice.currency)}
              </span>
            </div>
            <div className="flex justify-between border-t border-slate-800 pt-2 font-semibold text-white">
              <span>Total Due</span>
              <span className="font-mono">
                {formatCurrencyCents(invoice.totalCents, invoice.currency)}
              </span>
            </div>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default InvoiceDetailScreen;
