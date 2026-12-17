"use client";

import { useState, useTransition } from "react";
import StatusPill from "@/common/components/status-pill";
import Button from "@/common/components/ui/button";
import { formatDateTimeUtc } from "@/common/lib/utils/format-date.util";
import { acknowledgeAlertAction } from "../../lib/actions/acknowledge-alert.action";
import { METER_DEFINITIONS } from "../../lib/constants/usage-metering.constants";
import type { OverageAlert } from "../../lib/types/usage-metering.types";
import AlertSeverityBadge from "../alert-severity-badge";

interface OverageAlertFeedItemProps {
  alert: OverageAlert;
}

const OverageAlertFeedItem = ({ alert }: OverageAlertFeedItemProps) => {
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const def = METER_DEFINITIONS[alert.metricCode];

  const handleAcknowledge = () => {
    setError(null);
    startTransition(async () => {
      const res = await acknowledgeAlertAction({
        tenantId: alert.tenantId,
        alertId: alert.id,
      });
      if (!res.ok) setError(res.error);
    });
  };

  return (
    <div className="p-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/70 last:border-b-0">
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <AlertSeverityBadge severity={alert.severity} />
          <span className="text-sm font-medium text-white">{def.label}</span>
          <span className="text-xs font-mono text-slate-400">
            ({alert.utilizationPct}% of {alert.includedUnits.toLocaleString("en-US")})
          </span>
        </div>
        <p className="text-xs text-slate-400">
          Triggered {formatDateTimeUtc(alert.triggeredAt)} • Threshold {alert.thresholdPct}%
        </p>
        {error && <p className="text-xs text-rose-400">{error}</p>}
      </div>

      <div>
        {alert.status === "ACTIVE" ? (
          <Button
            size="sm"
            variant="secondary"
            disabled={isPending}
            onClick={handleAcknowledge}
          >
            {isPending ? "Saving..." : "Acknowledge"}
          </Button>
        ) : (
          <StatusPill label="Acknowledged" tone="neutral" />
        )}
      </div>
    </div>
  );
};

export default OverageAlertFeedItem;
