import { dbClient } from "@/common/lib/db/client";
import type { TenantId } from "@/common/lib/types/shared.types";
import type {
  ApiKeyRecord,
  OrganizationProfile,
  WorkspaceMember,
} from "../types/tenant.types";
import type { TenantsRepository } from "../types/tenant-repository.types";

export function createTenantRepository(): TenantsRepository {
  return {
    async findOrganization(tenantId: TenantId): Promise<OrganizationProfile | null> {
      const org = dbClient.organizations.find((o) => o.tenantId === tenantId);
      return org ? { ...org } : null;
    },

    async listMembers(tenantId: TenantId): Promise<WorkspaceMember[]> {
      return dbClient.members
        .filter((m) => m.tenantId === tenantId)
        .map((m) => ({ ...m }));
    },

    async listApiKeys(tenantId: TenantId): Promise<ApiKeyRecord[]> {
      return dbClient.apiKeys
        .filter((k) => k.tenantId === tenantId)
        .map((k) => ({ ...k, scopes: [...k.scopes] }));
    },

    async saveApiKey(record: ApiKeyRecord): Promise<ApiKeyRecord> {
      const copy = { ...record, scopes: [...record.scopes] };
      dbClient.apiKeys.unshift(copy);
      return { ...copy, scopes: [...copy.scopes] };
    },

    async revokeApiKey(tenantId: TenantId, keyId: string): Promise<ApiKeyRecord | null> {
      const target = dbClient.apiKeys.find(
        (k) => k.tenantId === tenantId && k.id === keyId
      );
      if (!target) return null;
      target.status = "REVOKED";
      return { ...target, scopes: [...target.scopes] };
    },
  };
}
