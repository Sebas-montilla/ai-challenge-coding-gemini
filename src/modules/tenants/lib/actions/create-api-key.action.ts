"use server";

import { revalidatePath } from "next/cache";
import type { ActionResult } from "@/common/lib/types/shared.types";
import { createApiKeySchema } from "../schemas/create-api-key.schema";
import { createTenantApiKey } from "../services/tenants.service";
import type { ApiKeyRecord } from "../types/tenant.types";

export async function createApiKeyAction(
  input: unknown
): Promise<ActionResult<ApiKeyRecord>> {
  const parsed = createApiKeySchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: "Invalid API key request",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  try {
    const key = await createTenantApiKey(parsed.data);
    revalidatePath("/tenants");
    return { ok: true, data: key };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Failed to create API key",
    };
  }
}
