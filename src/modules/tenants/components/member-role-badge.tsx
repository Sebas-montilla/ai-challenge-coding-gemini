import StatusPill, { type StatusTone } from "@/common/components/status-pill";
import type { MemberRole } from "../lib/types/tenant.types";

interface MemberRoleBadgeProps {
  role: MemberRole;
}

const ROLE_TONE: Record<MemberRole, StatusTone> = {
  OWNER: "info",
  ADMIN: "warning",
  VIEWER: "neutral",
};

const MemberRoleBadge = ({ role }: MemberRoleBadgeProps) => (
  <StatusPill label={role} tone={ROLE_TONE[role]} />
);

export default MemberRoleBadge;
