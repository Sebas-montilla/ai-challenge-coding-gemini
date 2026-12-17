import { Check } from "lucide-react";

interface SubscriptionPlanCardFeaturesProps {
  features: string[];
}

const SubscriptionPlanCardFeatures = ({
  features,
}: SubscriptionPlanCardFeaturesProps) => (
  <ul className="space-y-2 pt-3 border-t border-slate-800/80 text-xs text-slate-300">
    {features.map((feature) => (
      <li key={feature} className="flex items-center gap-2">
        <Check className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
        <span>{feature}</span>
      </li>
    ))}
  </ul>
);

export default SubscriptionPlanCardFeatures;
