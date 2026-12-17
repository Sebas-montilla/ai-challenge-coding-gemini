import Badge from "@/common/components/ui/badge";
import { cn } from "@/common/lib/utils/cn.util";

export type StatusTone = "neutral" | "success" | "warning" | "danger" | "info";

interface StatusPillProps {
  label: string;
  tone?: StatusTone;
  className?: string;
}

const TONE_CLASSES: Record<StatusTone, string> = {
  neutral: "border-slate-700 bg-slate-800/80 text-slate-300",
  success: "border-emerald-500/30 bg-emerald-500/15 text-emerald-300",
  warning: "border-amber-500/30 bg-amber-500/15 text-amber-300",
  danger: "border-rose-500/30 bg-rose-500/15 text-rose-300",
  info: "border-indigo-500/30 bg-indigo-500/15 text-indigo-300",
};

const StatusPill = ({ label, tone = "neutral", className }: StatusPillProps) => (
  <Badge className={cn(TONE_CLASSES[tone], className)}>{label}</Badge>
);

export default StatusPill;
