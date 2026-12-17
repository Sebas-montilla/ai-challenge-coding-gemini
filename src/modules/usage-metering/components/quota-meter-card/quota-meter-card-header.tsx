import { METER_DEFINITIONS } from "../../lib/constants/usage-metering.constants";
import type { QuotaEvaluation } from "../../lib/types/usage-metering.types";
import AlertSeverityBadge from "../alert-severity-badge";

interface QuotaMeterCardHeaderProps {
  evaluation: QuotaEvaluation;
}

const QuotaMeterCardHeader = ({ evaluation }: QuotaMeterCardHeaderProps) => {
  const def = METER_DEFINITIONS[evaluation.metricCode];

  return (
    <div className="flex items-start justify-between gap-2">
      <div>
        <h3 className="text-sm font-semibold text-white">{def.label}</h3>
        <p className="text-xs text-slate-400 font-mono">
          {evaluation.consumedUnits.toLocaleString("en-US")} /{" "}
          {evaluation.includedUnits.toLocaleString("en-US")} {def.unitLabel}
        </p>
      </div>
      <AlertSeverityBadge severity={evaluation.alertSeverity} />
    </div>
  );
};

export default QuotaMeterCardHeader;
