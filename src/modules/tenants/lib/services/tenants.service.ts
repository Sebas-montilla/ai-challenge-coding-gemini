import { randomUUID } from "node:crypto";
import type { TenantId } from "@/common/lib/types/shared.types";
import { API_KEY_PREFIX } from "../constants/tenant.constants";
import type {
  ApiKeyRecord,
  TenantWorkspaceOverview,
} from "../types/tenant.types";
import type { TenantsRepository } from "../types/tenant-repository.types";
import { createTenantRepository } from "./tenant-repository.service";

const defaultTenantRepository = createTenantRepository();

export async function getTenantWorkspace(
  tenantId: TenantId,
  repo: TenantsRepository = defaultTenantRepository
): Promise<TenantWorkspaceOverview> {
  const [organization, members, apiKeys] = await Promise.all([
    repo.findOrganization(tenantId),
    repo.listMembers(tenantId),
    repo.listApiKeys(tenantId),
  ]);

  if (!organization) {
    throw new Error(`Organization not found for tenant "${tenantId}"`);
  }

  return {
    organization,
    members,
    apiKeys,
  };
}

export async function createTenantApiKey(
  input: {
    tenantId: TenantId;
    label: string;
    scopes: string[];
  },
  repo: TenantsRepository = defaultTenantRepository
): Promise<ApiKeyRecord> {
  const tokenEntropy = randomUUID().replace(/-/g, "");
  const record: ApiKeyRecord = {
    id: `key_${tokenEntropy.slice(0, 8)}`,
    tenantId: input.tenantId,
    label: input.label,
    prefix: API_KEY_PREFIX,
    lastFour: tokenEntropy.slice(-4),
    scopes: input.scopes,
    status: "ACTIVE",
    createdAt: new Date().toISOString(),
  };

  return repo.saveApiKey(record);
}

export async function revokeTenantApiKey(
  tenantId: TenantId,
  keyId: string,
  repo: TenantsRepository = defaultTenantRepository
): Promise<ApiKeyRecord> {
  const revoked = await repo.revokeApiKey(tenantId, keyId);
  if (!revoked) {
    throw new Error(`API key "${keyId}" not found for tenant "${tenantId}"`);
  }
  return revoked;
}
