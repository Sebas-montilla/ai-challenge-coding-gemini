"use server";

import { revalidatePath } from "next/cache";
import type { ActionResult } from "@/common/lib/types/shared.types";
import { registerBillingEventHandlers } from "@/modules/billing";
import { ingestUsageBatchSchema } from "../schemas/ingest-usage-event.schema";
import { ingestUsageEvents } from "../services/usage-metering.service";
import type { IngestUsageResult } from "../types/usage-metering.types";

export async function ingestUsageEventAction(
  input: unknown
): Promise<ActionResult<IngestUsageResult>> {
  const parsed = ingestUsageBatchSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: "Invalid usage event payload",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  try {
    registerBillingEventHandlers();
    const result = await ingestUsageEvents(parsed.data);
    revalidatePath("/usage-metering");
    revalidatePath("/billing");
    revalidatePath("/", "layout");
    return { ok: true, data: result };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Failed to ingest usage events",
    };
  }
}
