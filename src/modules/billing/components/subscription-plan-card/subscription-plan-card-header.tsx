import StatusPill from "@/common/components/status-pill";
import type { SubscriptionPlan } from "../../lib/types/billing.types";
import { formatCurrencyCents } from "../../lib/utils/format-currency.util";

interface SubscriptionPlanCardHeaderProps {
  plan: SubscriptionPlan;
  isCurrent: boolean;
}

const SubscriptionPlanCardHeader = ({
  plan,
  isCurrent,
}: SubscriptionPlanCardHeaderProps) => (
  <div className="space-y-2">
    <div className="flex items-center justify-between gap-2">
      <h3 className="text-base font-semibold text-white">{plan.name}</h3>
      {isCurrent && <StatusPill label="Current Plan" tone="info" />}
    </div>
    <p className="text-xs text-slate-400 min-h-8">{plan.tagline}</p>
    <div className="pt-1 flex items-baseline gap-1">
      <span className="text-2xl font-bold font-mono text-white">
        {formatCurrencyCents(plan.monthlyPriceCents)}
      </span>
      <span className="text-xs text-slate-400">/ month</span>
    </div>
  </div>
);

export default SubscriptionPlanCardHeader;
