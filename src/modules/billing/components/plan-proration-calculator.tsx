"use client";

import { useMemo, useState, useTransition } from "react";
import Button from "@/common/components/ui/button";
import Card from "@/common/components/ui/card";
import { changePlanAction } from "../lib/actions/change-plan.action";
import { PLAN_CATALOG, PLAN_ORDER } from "../lib/constants/billing.constants";
import type { PlanTier, TenantSubscription } from "../lib/types/billing.types";
import { calculateProration } from "../lib/utils/calculate-proration.util";
import { formatCurrencyCents } from "../lib/utils/format-currency.util";

interface PlanProrationCalculatorProps {
  subscription: TenantSubscription;
  referenceDateIso: string;
}

const PlanProrationCalculator = ({
  subscription,
  referenceDateIso,
}: PlanProrationCalculatorProps) => {
  const defaultTarget =
    PLAN_ORDER.find((tier) => tier !== subscription.planTier) ?? subscription.planTier;
  const [targetTier, setTargetTier] = useState<PlanTier>(defaultTarget);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const preview = useMemo(() => {
    const currentPlan = PLAN_CATALOG[subscription.planTier];
    const targetPlan = PLAN_CATALOG[targetTier];
    return calculateProration({
      currentPlanTier: subscription.planTier,
      targetPlanTier: targetTier,
      currentPriceCents: currentPlan.monthlyPriceCents,
      targetPriceCents: targetPlan.monthlyPriceCents,
      periodStart: subscription.currentPeriodStart,
      periodEnd: subscription.currentPeriodEnd,
      effectiveDate: referenceDateIso,
      currency: subscription.currency,
    });
  }, [subscription, targetTier, referenceDateIso]);

  const handleApplyPlanChange = () => {
    setFeedback(null);
    startTransition(async () => {
      const res = await changePlanAction({
        tenantId: subscription.tenantId,
        targetPlanTier: targetTier,
        effectiveDate: referenceDateIso,
      });

      if (!res.ok) {
        setFeedback(res.error);
        return;
      }

      setFeedback(
        res.data.adjustmentInvoice
          ? `Switched to ${targetTier}. Generated proration invoice ${res.data.adjustmentInvoice.invoiceNumber}.`
          : `Subscription updated to ${targetTier}.`
      );
    });
  };

  return (
    <Card className="p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-white">
            Mid-Cycle Proration Simulator
          </h3>
          <p className="text-xs text-slate-400">
            Preview unused credit and remaining-period charge before switching tiers.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {PLAN_ORDER.map((tier) => (
            <Button
              key={tier}
              size="sm"
              variant={targetTier === tier ? "primary" : "secondary"}
              onClick={() => setTargetTier(tier)}
            >
              {PLAN_CATALOG[tier].name}
            </Button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 rounded-lg border border-slate-800 bg-slate-950/70 p-3.5 text-xs">
        <div>
          <span className="text-slate-400 block">Unused Plan Credit</span>
          <span className="mt-1 block font-mono text-sm font-semibold text-emerald-300">
            {formatCurrencyCents(preview.unusedCreditCents, preview.currency)}
          </span>
        </div>
        <div>
          <span className="text-slate-400 block">New Plan Prorated Charge</span>
          <span className="mt-1 block font-mono text-sm font-semibold text-slate-100">
            {formatCurrencyCents(preview.newPlanChargeCents, preview.currency)}
          </span>
        </div>
        <div>
          <span className="text-slate-400 block">Net Adjustment</span>
          <span className="mt-1 block font-mono text-sm font-semibold text-indigo-300">
            {formatCurrencyCents(preview.netAmountCents, preview.currency)}
          </span>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-slate-400">
          {preview.direction === "NO_CHANGE"
            ? "Select a different tier to compute a proration adjustment."
            : `${Math.round(preview.remainingRatio * 100)}% of current cycle remaining (${preview.direction.toLowerCase()}).`}
        </p>
        <Button
          size="sm"
          disabled={isPending || preview.direction === "NO_CHANGE"}
          onClick={handleApplyPlanChange}
        >
          {isPending ? "Applying..." : `Switch to ${PLAN_CATALOG[targetTier].name}`}
        </Button>
      </div>

      {feedback && (
        <p className="text-xs text-indigo-300 bg-indigo-500/10 border border-indigo-500/30 rounded-md px-3 py-2">
          {feedback}
        </p>
      )}
    </Card>
  );
};

export default PlanProrationCalculator;
