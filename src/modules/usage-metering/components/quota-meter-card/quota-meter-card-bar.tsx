import { cn } from "@/common/lib/utils/cn.util";
import type { AlertSeverity } from "../../lib/types/usage-metering.types";

interface QuotaMeterCardBarProps {
  utilizationPct: number;
  severity: AlertSeverity | null;
}

const BAR_COLOR: Record<AlertSeverity, string> = {
  WARNING: "bg-amber-400",
  EXCEEDED: "bg-rose-500",
  CRITICAL: "bg-rose-600",
};

const QuotaMeterCardBar = ({
  utilizationPct,
  severity,
}: QuotaMeterCardBarProps) => {
  const clampedWidth = Math.min(100, Math.max(0, utilizationPct));
  const barClass = severity ? BAR_COLOR[severity] : "bg-emerald-400";

  return (
    <div className="space-y-1.5">
      <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
        <div
          className={cn("h-full rounded-full transition-all", barClass)}
          style={{ width: `${clampedWidth}%` }}
        />
      </div>
      <div className="flex justify-between text-[11px] text-slate-400 font-mono">
        <span>{utilizationPct.toFixed(1)}% used</span>
        <span>80% warn / 100% cap</span>
      </div>
    </div>
  );
};

export default QuotaMeterCardBar;
