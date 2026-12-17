import StatusPill, { type StatusTone } from "@/common/components/status-pill";
import type { PaymentStatus } from "../lib/types/billing.types";

interface PaymentStatusBadgeProps {
  status: PaymentStatus;
}

const STATUS_TONE_MAP: Record<PaymentStatus, StatusTone> = {
  DRAFT: "neutral",
  OPEN: "info",
  PAID: "success",
  PAST_DUE: "danger",
  VOID: "neutral",
};

const STATUS_LABEL_MAP: Record<PaymentStatus, string> = {
  DRAFT: "Draft",
  OPEN: "Open",
  PAID: "Paid",
  PAST_DUE: "Past Due",
  VOID: "Void",
};

const PaymentStatusBadge = ({ status }: PaymentStatusBadgeProps) => (
  <StatusPill label={STATUS_LABEL_MAP[status]} tone={STATUS_TONE_MAP[status]} />
);

export default PaymentStatusBadge;
