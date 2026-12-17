import Card from "@/common/components/ui/card";
import { cn } from "@/common/lib/utils/cn.util";
import type { SubscriptionPlan } from "../../lib/types/billing.types";
import SubscriptionPlanCardFeatures from "./subscription-plan-card-features";
import SubscriptionPlanCardHeader from "./subscription-plan-card-header";

interface SubscriptionPlanCardProps {
  plan: SubscriptionPlan;
  isCurrent: boolean;
}

const SubscriptionPlanCard = ({ plan, isCurrent }: SubscriptionPlanCardProps) => (
  <Card
    className={cn(
      "p-5 space-y-4 transition-colors",
      isCurrent ? "border-indigo-500/60 bg-indigo-950/20" : "border-slate-800"
    )}
  >
    <SubscriptionPlanCardHeader plan={plan} isCurrent={isCurrent} />
    <SubscriptionPlanCardFeatures features={plan.features} />
  </Card>
);

export default SubscriptionPlanCard;
