import StatusPill from "@/common/components/status-pill";
import { formatShortDate } from "@/common/lib/utils/format-date.util";
import type { ApiKeyRecord } from "../../lib/types/tenant.types";

interface ApiKeyListRowProps {
  apiKey: ApiKeyRecord;
}

const ApiKeyListRow = ({ apiKey }: ApiKeyListRowProps) => (
  <tr className="border-b border-slate-800/70 last:border-b-0 text-xs">
    <td className="px-4 py-3 font-medium text-white">{apiKey.label}</td>
    <td className="px-4 py-3 font-mono text-slate-300">
      {apiKey.prefix}••••{apiKey.lastFour}
    </td>
    <td className="px-4 py-3 font-mono text-slate-400">
      {apiKey.scopes.join(", ")}
    </td>
    <td className="px-4 py-3">
      <StatusPill
        label={apiKey.status}
        tone={apiKey.status === "ACTIVE" ? "success" : "neutral"}
      />
    </td>
    <td className="px-4 py-3 text-right text-slate-400">
      {formatShortDate(apiKey.createdAt)}
    </td>
  </tr>
);

export default ApiKeyListRow;
