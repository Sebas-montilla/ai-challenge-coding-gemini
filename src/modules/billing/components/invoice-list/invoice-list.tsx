import Card from "@/common/components/ui/card";
import type { Invoice } from "../../lib/types/billing.types";
import InvoiceListEmpty from "./invoice-list-empty";
import InvoiceListRow from "./invoice-list-row";

interface InvoiceListProps {
  invoices: Invoice[];
}

const InvoiceList = ({ invoices }: InvoiceListProps) => {
  if (invoices.length === 0) {
    return <InvoiceListEmpty />;
  }

  return (
    <Card className="overflow-hidden">
      <div className="px-5 py-3.5 border-b border-slate-800 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-white">Invoice Ledger</h3>
        <span className="text-xs text-slate-400">{invoices.length} total</span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-800 text-[11px] uppercase tracking-wider text-slate-400 bg-slate-950/40">
              <th className="px-4 py-2.5 font-medium">Invoice</th>
              <th className="px-4 py-2.5 font-medium">Billing Period</th>
              <th className="px-4 py-2.5 font-medium">Status</th>
              <th className="px-4 py-2.5 font-medium">Due Date</th>
              <th className="px-4 py-2.5 font-medium text-right">Total</th>
              <th className="px-4 py-2.5 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {invoices.map((invoice) => (
              <InvoiceListRow key={invoice.id} invoice={invoice} />
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
};

export default InvoiceList;
