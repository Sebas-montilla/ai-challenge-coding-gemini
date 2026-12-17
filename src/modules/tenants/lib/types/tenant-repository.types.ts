import type { TenantId } from "@/common/lib/types/shared.types";
import type {
  ApiKeyRecord,
  OrganizationProfile,
  WorkspaceMember,
} from "./tenant.types";

export interface TenantsRepository {
  findOrganization(tenantId: TenantId): Promise<OrganizationProfile | null>;
  listMembers(tenantId: TenantId): Promise<WorkspaceMember[]>;
  listApiKeys(tenantId: TenantId): Promise<ApiKeyRecord[]>;
  saveApiKey(record: ApiKeyRecord): Promise<ApiKeyRecord>;
  revokeApiKey(tenantId: TenantId, keyId: string): Promise<ApiKeyRecord | null>;
}
