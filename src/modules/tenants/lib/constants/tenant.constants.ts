import type { MemberRole } from "../types/tenant.types";

export const MEMBER_ROLE_PERMISSIONS: Record<MemberRole, string[]> = {
  OWNER: ["billing:manage", "members:manage", "keys:manage", "usage:read"],
  ADMIN: ["billing:read", "members:invite", "keys:manage", "usage:read"],
  VIEWER: ["billing:read", "usage:read"],
};

export const API_KEY_PREFIX = "pl_live_";
