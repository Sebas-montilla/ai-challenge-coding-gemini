import StatusPill from "@/common/components/status-pill";
import type { CurrencyCode } from "@/common/lib/types/shared.types";
import { formatDateTimeUtc } from "@/common/lib/utils/format-date.util";
import type { PendingOverageLineItem } from "../../lib/types/billing.types";
import { formatCurrencyCents } from "../../lib/utils/format-currency.util";

interface PendingOverageListRowProps {
  item: PendingOverageLineItem;
  currency: CurrencyCode;
}

const PendingOverageListRow = ({ item, currency }: PendingOverageListRowProps) => (
  <tr className="border-b border-slate-800/70 last:border-b-0 text-xs">
    <td className="px-4 py-3 text-slate-200">{item.description}</td>
    <td className="px-4 py-3 font-mono text-slate-300">
      {item.overageUnits.toLocaleString("en-US")} units ({item.quantity} × 1k)
    </td>
    <td className="px-4 py-3">
      <StatusPill label="Pending Next Invoice" tone="warning" />
    </td>
    <td className="px-4 py-3 text-slate-400">
      {formatDateTimeUtc(item.updatedAt)}
    </td>
    <td className="px-4 py-3 text-right font-mono font-semibold text-amber-300">
      {formatCurrencyCents(item.totalAmountCents, currency)}
    </td>
  </tr>
);

export default PendingOverageListRow;
