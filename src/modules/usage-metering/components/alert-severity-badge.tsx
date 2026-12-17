import StatusPill, { type StatusTone } from "@/common/components/status-pill";
import type { AlertSeverity } from "../lib/types/usage-metering.types";

interface AlertSeverityBadgeProps {
  severity: AlertSeverity | null;
}

const SEVERITY_TONE: Record<AlertSeverity, StatusTone> = {
  WARNING: "warning",
  EXCEEDED: "danger",
  CRITICAL: "danger",
};

const AlertSeverityBadge = ({ severity }: AlertSeverityBadgeProps) => {
  if (!severity) {
    return <StatusPill label="Healthy" tone="success" />;
  }

  return <StatusPill label={severity} tone={SEVERITY_TONE[severity]} />;
};

export default AlertSeverityBadge;
