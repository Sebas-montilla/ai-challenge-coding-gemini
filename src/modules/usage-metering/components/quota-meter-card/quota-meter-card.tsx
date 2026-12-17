import Card from "@/common/components/ui/card";
import type { QuotaEvaluation } from "../../lib/types/usage-metering.types";
import QuotaMeterCardBar from "./quota-meter-card-bar";
import QuotaMeterCardHeader from "./quota-meter-card-header";

interface QuotaMeterCardProps {
  evaluation: QuotaEvaluation;
}

const formatUsdCents = (cents: number): string =>
  new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(
    cents / 100
  );

const QuotaMeterCard = ({ evaluation }: QuotaMeterCardProps) => (
  <Card className="p-5 space-y-4">
    <QuotaMeterCardHeader evaluation={evaluation} />
    <QuotaMeterCardBar
      utilizationPct={evaluation.utilizationPct}
      severity={evaluation.alertSeverity}
    />
    <div className="pt-2 border-t border-slate-800/70 flex items-center justify-between text-xs">
      <span className="text-slate-400">Overage Units</span>
      <span className="font-mono text-slate-200">
        {evaluation.overageUnits.toLocaleString("en-US")} (
        {formatUsdCents(evaluation.estimatedOverageCents)})
      </span>
    </div>
  </Card>
);

export default QuotaMeterCard;
