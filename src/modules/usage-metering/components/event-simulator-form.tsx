"use client";

import { useState, useTransition } from "react";
import Button from "@/common/components/ui/button";
import Card from "@/common/components/ui/card";
import type { TenantId } from "@/common/lib/types/shared.types";
import { ingestUsageEventAction } from "../lib/actions/ingest-usage-event.action";
import { METER_DEFINITIONS } from "../lib/constants/usage-metering.constants";
import type { MetricCode, RequestPriority } from "../lib/types/usage-metering.types";

interface EventSimulatorFormProps {
  tenantId: TenantId;
}

const METRIC_OPTIONS: MetricCode[] = [
  "API_REQUESTS",
  "WEBHOOK_DELIVERIES",
  "COMPUTE_SECONDS",
];

const EventSimulatorForm = ({ tenantId }: EventSimulatorFormProps) => {
  const [metricCode, setMetricCode] = useState<MetricCode>("API_REQUESTS");
  const [quantity, setQuantity] = useState<string>("25000");
  const [priority, setPriority] = useState<RequestPriority>("NON_CRITICAL");
  const [eventId, setEventId] = useState<string>(() => `evt_sim_${Date.now()}`);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setStatusMessage(null);

    const parsedQuantity = Number.parseInt(quantity, 10);
    startTransition(async () => {
      const result = await ingestUsageEventAction({
        tenantId,
        events: [
          {
            eventId,
            metricCode,
            quantity: Number.isNaN(parsedQuantity) ? 0 : parsedQuantity,
            priority,
            metadata: { source: "simulator" },
          },
        ],
      });

      if (!result.ok) {
        setStatusMessage(result.error);
        return;
      }

      const alertNotice =
        result.data.triggeredAlerts.length > 0
          ? ` Triggered ${result.data.triggeredAlerts.length} overage alert(s).`
          : "";
      const throttleNotice =
        result.data.throttledCount > 0
          ? ` Hard-throttled ${result.data.throttledCount} non-critical event(s).`
          : "";
      setStatusMessage(
        `Accepted ${result.data.acceptedCount}, deduplicated ${result.data.duplicateCount}.${throttleNotice}${alertNotice}`
      );
      setEventId(`evt_sim_${Date.now()}`);
    });
  };

  return (
    <Card className="p-5 space-y-4">
      <div>
        <h3 className="text-sm font-semibold text-white">
          High-Frequency Event Ingestion Simulator
        </h3>
        <p className="text-xs text-slate-400">
          Test 5-minute window idempotency, 48h grace periods, and priority-aware throttling.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-5 gap-3 items-end">
        <label className="space-y-1 text-xs text-slate-300">
          <span className="block text-slate-400">Metric</span>
          <select
            value={metricCode}
            onChange={(e) => setMetricCode(e.target.value as MetricCode)}
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
          >
            {METRIC_OPTIONS.map((code) => (
              <option key={code} value={code}>
                {METER_DEFINITIONS[code].label}
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-1 text-xs text-slate-300">
          <span className="block text-slate-400">Priority</span>
          <select
            value={priority}
            onChange={(e) => setPriority(e.target.value as RequestPriority)}
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
          >
            <option value="NON_CRITICAL">Non-Critical</option>
            <option value="CRITICAL">Critical (Bypass Throttle)</option>
          </select>
        </label>

        <label className="space-y-1 text-xs text-slate-300">
          <span className="block text-slate-400">Units</span>
          <input
            type="number"
            min={1}
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-indigo-500"
          />
        </label>

        <label className="space-y-1 text-xs text-slate-300">
          <span className="block text-slate-400">Event ID (5m Window)</span>
          <input
            type="text"
            value={eventId}
            onChange={(e) => setEventId(e.target.value)}
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-mono text-white focus:outline-none focus:border-indigo-500"
          />
        </label>

        <Button type="submit" disabled={isPending}>
          {isPending ? "Ingesting..." : "Ingest Event"}
        </Button>
      </form>

      {statusMessage && (
        <p className="text-xs text-indigo-300 bg-indigo-500/10 border border-indigo-500/30 rounded-md px-3 py-2">
          {statusMessage}
        </p>
      )}
    </Card>
  );
};

export default EventSimulatorForm;
