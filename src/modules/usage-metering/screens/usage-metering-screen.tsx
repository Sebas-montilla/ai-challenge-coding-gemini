import Card from "@/common/components/ui/card";
import StatusPill from "@/common/components/status-pill";
import type { TenantId } from "@/common/lib/types/shared.types";
import { formatDateTimeUtc } from "@/common/lib/utils/format-date.util";
import EventSimulatorForm from "../components/event-simulator-form";
import OverageAlertFeed from "../components/overage-alert-feed";
import QuotaMeterCard from "../components/quota-meter-card";
import { METER_DEFINITIONS } from "../lib/constants/usage-metering.constants";
import { getTenantUsageOverview } from "../lib/services/usage-metering.service";

interface UsageMeteringScreenProps {
  tenantId: TenantId;
}

const formatUsdCents = (cents: number): string =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(
    cents / 100
  );

const UsageMeteringScreen = async ({ tenantId }: UsageMeteringScreenProps) => {
  const overview = await getTenantUsageOverview(tenantId);
  const graceTone =
    overview.gracePeriod.status === "THROTTLED"
      ? "danger"
      : overview.gracePeriod.status === "IN_GRACE_PERIOD"
        ? "warning"
        : "success";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-white tracking-tight">
            Usage Metering &amp; Quotas
          </h2>
          <p className="text-sm text-slate-400">
            5-minute idempotent ingestion, 48h overage grace periods, and priority-aware throttling.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <StatusPill
            label={`Throttle State: ${overview.gracePeriod.status}`}
            tone={graceTone}
          />
          <StatusPill
            label={`Est. Overage: ${formatUsdCents(overview.totalEstimatedOverageCents)}`}
            tone={overview.totalEstimatedOverageCents > 0 ? "warning" : "success"}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {overview.quotas.map((quota) => (
          <QuotaMeterCard key={quota.metricCode} evaluation={quota} />
        ))}
      </div>

      <EventSimulatorForm tenantId={tenantId} />

      <OverageAlertFeed alerts={overview.alerts} />

      <Card className="overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-800 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-white">Recent Ingested Events</h3>
          <span className="text-xs text-slate-400">
            Showing latest {overview.recentEvents.length}
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 text-[11px] uppercase tracking-wider text-slate-400 bg-slate-950/40">
                <th className="px-4 py-2.5 font-medium">Event ID</th>
                <th className="px-4 py-2.5 font-medium">Metric</th>
                <th className="px-4 py-2.5 font-medium">Priority</th>
                <th className="px-4 py-2.5 font-medium text-right">Units</th>
                <th className="px-4 py-2.5 font-medium text-right">Ingested At</th>
              </tr>
            </thead>
            <tbody>
              {overview.recentEvents.map((evt) => (
                <tr key={evt.id} className="border-b border-slate-800/70 last:border-b-0 text-xs">
                  <td className="px-4 py-2.5 font-mono text-indigo-300">
                    {evt.eventId}
                  </td>
                  <td className="px-4 py-2.5 text-slate-200">
                    {METER_DEFINITIONS[evt.metricCode].label}
                  </td>
                  <td className="px-4 py-2.5">
                    <StatusPill
                      label={evt.priority}
                      tone={evt.priority === "CRITICAL" ? "info" : "neutral"}
                    />
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono text-white">
                    {evt.quantity.toLocaleString("en-US")}
                  </td>
                  <td className="px-4 py-2.5 text-right text-slate-400">
                    {formatDateTimeUtc(evt.timestamp)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
};

export default UsageMeteringScreen;
