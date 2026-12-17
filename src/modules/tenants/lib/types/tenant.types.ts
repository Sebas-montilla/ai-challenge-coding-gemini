import type { IsoDateString, TenantId } from "@/common/lib/types/shared.types";

export type MemberRole = "OWNER" | "ADMIN" | "VIEWER";

export interface OrganizationProfile {
  tenantId: TenantId;
  name: string;
  slug: string;
  billingEmail: string;
  region: string;
  createdAt: IsoDateString;
}

export interface WorkspaceMember {
  id: string;
  tenantId: TenantId;
  name: string;
  email: string;
  role: MemberRole;
  joinedAt: IsoDateString;
}

export interface ApiKeyRecord {
  id: string;
  tenantId: TenantId;
  label: string;
  prefix: string;
  lastFour: string;
  scopes: string[];
  status: "ACTIVE" | "REVOKED";
  createdAt: IsoDateString;
  lastUsedAt?: IsoDateString;
}

export interface TenantWorkspaceOverview {
  organization: OrganizationProfile;
  members: WorkspaceMember[];
  apiKeys: ApiKeyRecord[];
}
