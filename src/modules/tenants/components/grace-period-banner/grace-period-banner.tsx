"use client";

import { useState, useTransition } from "react";
import { AlertTriangle, ArrowUpRight, ShieldAlert } from "lucide-react";
import StatusPill from "@/common/components/status-pill";
import Button from "@/common/components/ui/button";
import type { ActionResult, TenantId } from "@/common/lib/types/shared.types";
import { cn } from "@/common/lib/utils/cn.util";
import GracePeriodBannerCountdown from "./grace-period-banner-countdown";

export interface GracePeriodUpgradeOption {
  targetPlanTier: "GROWTH" | "ENTERPRISE";
  planName: string;
  monthlyPriceLabel: string;
}

export interface GracePeriodBannerProps {
  tenantId: TenantId;
  status: "IN_GRACE_PERIOD" | "THROTTLED";
  metricLabel: string;
  utilizationPct: number;
  overageUnits: number;
  expiresAt: string;
  serverNowIso: string;
  upgradeOption: GracePeriodUpgradeOption | null;
  onQuickUpgrade: (input: {
    tenantId: string;
    targetPlanTier: "GROWTH" | "ENTERPRISE";
  }) => Promise<ActionResult<unknown>>;
}

const GracePeriodBanner = ({
  tenantId,
  status,
  metricLabel,
  utilizationPct,
  overageUnits,
  expiresAt,
  serverNowIso,
  upgradeOption,
  onQuickUpgrade,
}: GracePeriodBannerProps) => {
  const [feedback, setFeedback] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const isThrottled = status === "THROTTLED";

  const handleQuickUpgrade = () => {
    if (!upgradeOption) return;
    setFeedback(null);

    startTransition(async () => {
      const result = await onQuickUpgrade({
        tenantId,
        targetPlanTier: upgradeOption.targetPlanTier,
      });

      if (!result.ok) {
        setFeedback(result.error);
        return;
      }

      setFeedback(`Upgraded to ${upgradeOption.planName}. Quota limit expanded.`);
    });
  };

  return (
    <div
      role="status"
      className={cn(
        "rounded-lg border px-4 py-3 flex flex-wrap items-center justify-between gap-3",
        isThrottled
          ? "border-rose-500/40 bg-rose-950/40 text-rose-100"
          : "border-amber-500/40 bg-amber-950/35 text-amber-100"
      )}
    >
      <div className="flex items-start gap-3">
        {isThrottled ? (
          <ShieldAlert className="h-5 w-5 text-rose-400 shrink-0 mt-0.5" />
        ) : (
          <AlertTriangle className="h-5 w-5 text-amber-400 shrink-0 mt-0.5" />
        )}
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <StatusPill
              label={isThrottled ? "Hard-Throttled" : "48h Grace Period Active"}
              tone={isThrottled ? "danger" : "warning"}
            />
            <span className="text-xs font-semibold">
              {metricLabel} at {utilizationPct.toFixed(1)}% (+
              {overageUnits.toLocaleString("en-US")} overage units)
            </span>
          </div>
          <p className="text-xs text-slate-300">
            {isThrottled ? (
              "48-hour grace period expired. Non-critical API requests are rejected (429); critical requests continue."
            ) : (
              <>
                Non-critical API requests will be hard-throttled in{" "}
                <GracePeriodBannerCountdown
                  expiresAt={expiresAt}
                  serverNowIso={serverNowIso}
                />{" "}
                unless you upgrade or reduce volume.
              </>
            )}
          </p>
          {feedback && (
            <p className="text-xs font-medium text-emerald-300">{feedback}</p>
          )}
        </div>
      </div>

      {upgradeOption && (
        <Button
          size="sm"
          variant={isThrottled ? "primary" : "secondary"}
          disabled={isPending}
          onClick={handleQuickUpgrade}
          className="shrink-0"
        >
          <span>
            {isPending
              ? "Upgrading..."
              : `Quick Upgrade to ${upgradeOption.planName} (${upgradeOption.monthlyPriceLabel}/mo)`}
          </span>
          <ArrowUpRight className="h-3.5 w-3.5" />
        </Button>
      )}
    </div>
  );
};

export default GracePeriodBanner;
