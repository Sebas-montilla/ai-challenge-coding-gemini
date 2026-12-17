"use server";

import { revalidatePath } from "next/cache";
import type { ActionResult } from "@/common/lib/types/shared.types";
import { acknowledgeAlertSchema } from "../schemas/acknowledge-alert.schema";
import { acknowledgeOverageAlert } from "../services/usage-metering.service";
import type { OverageAlert } from "../types/usage-metering.types";

export async function acknowledgeAlertAction(
  input: unknown
): Promise<ActionResult<OverageAlert>> {
  const parsed = acknowledgeAlertSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: "Invalid alert acknowledgement payload",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  try {
    const alert = await acknowledgeOverageAlert(
      parsed.data.tenantId,
      parsed.data.alertId
    );
    revalidatePath("/usage-metering");
    return { ok: true, data: alert };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Failed to acknowledge alert",
    };
  }
}
