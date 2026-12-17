import Card from "@/common/components/ui/card";
import type { ApiKeyRecord } from "../../lib/types/tenant.types";
import ApiKeyListRow from "./api-key-list-row";

interface ApiKeyListProps {
  apiKeys: ApiKeyRecord[];
}

const ApiKeyList = ({ apiKeys }: ApiKeyListProps) => (
  <Card className="overflow-hidden">
    <div className="px-5 py-3.5 border-b border-slate-800 flex items-center justify-between">
      <h3 className="text-sm font-semibold text-white">API Keys</h3>
      <span className="text-xs text-slate-400">{apiKeys.length} keys</span>
    </div>
    <div className="overflow-x-auto">
      <table className="w-full text-left border-collapse">
        <thead>
          <tr className="border-b border-slate-800 text-[11px] uppercase tracking-wider text-slate-400 bg-slate-950/40">
            <th className="px-4 py-2.5 font-medium">Label</th>
            <th className="px-4 py-2.5 font-medium">Token</th>
            <th className="px-4 py-2.5 font-medium">Scopes</th>
            <th className="px-4 py-2.5 font-medium">Status</th>
            <th className="px-4 py-2.5 font-medium text-right">Created</th>
          </tr>
        </thead>
        <tbody>
          {apiKeys.map((apiKey) => (
            <ApiKeyListRow key={apiKey.id} apiKey={apiKey} />
          ))}
        </tbody>
      </table>
    </div>
  </Card>
);

export default ApiKeyList;
