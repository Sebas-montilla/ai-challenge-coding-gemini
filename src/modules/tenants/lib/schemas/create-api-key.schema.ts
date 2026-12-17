import { z } from "zod";

export const createApiKeySchema = z.object({
  tenantId: z.string().min(1, "Tenant ID is required"),
  label: z.string().trim().min(2, "Key label must be at least 2 characters").max(64),
  scopes: z.array(z.string().min(1)).min(1, "At least one scope is required"),
});

export type CreateApiKeySchemaInput = z.infer<typeof createApiKeySchema>;
