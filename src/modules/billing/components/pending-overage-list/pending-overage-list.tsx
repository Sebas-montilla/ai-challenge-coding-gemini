import Card from "@/common/components/ui/card";
import type { CurrencyCode } from "@/common/lib/types/shared.types";
import type { PendingOverageLineItem } from "../../lib/types/billing.types";
import { formatCurrencyCents } from "../../lib/utils/format-currency.util";
import PendingOverageListRow from "./pending-overage-list-row";

interface PendingOverageListProps {
  items: PendingOverageLineItem[];
  currency: CurrencyCode;
}

const PendingOverageList = ({ items, currency }: PendingOverageListProps) => {
  if (items.length === 0) {
    return null;
  }

  const totalCents = items.reduce((sum, item) => sum + item.totalAmountCents, 0);

  return (
    <Card className="overflow-hidden border-amber-500/30">
      <div className="px-5 py-3.5 border-b border-slate-800 flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-white">
            Pending Metered Overage Line Items
          </h3>
          <p className="text-xs text-slate-400">
            Accrued from quota overage events and queued for the next cycle invoice.
          </p>
        </div>
        <span className="font-mono text-xs font-semibold text-amber-300">
          {formatCurrencyCents(totalCents, currency)} accrued
        </span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-800 text-[11px] uppercase tracking-wider text-slate-400 bg-slate-950/40">
              <th className="px-4 py-2.5 font-medium">Description</th>
              <th className="px-4 py-2.5 font-medium">Billable Overage</th>
              <th className="px-4 py-2.5 font-medium">State</th>
              <th className="px-4 py-2.5 font-medium">Last Synced</th>
              <th className="px-4 py-2.5 font-medium text-right">Accrued</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <PendingOverageListRow key={item.id} item={item} currency={currency} />
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
};

export default PendingOverageList;
