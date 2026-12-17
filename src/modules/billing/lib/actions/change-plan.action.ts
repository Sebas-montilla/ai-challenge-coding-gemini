"use server";

import { revalidatePath } from "next/cache";
import type { ActionResult } from "@/common/lib/types/shared.types";
import { registerUsageEventHandlers } from "@/modules/usage-metering";
import { changePlanSchema } from "../schemas/change-plan.schema";
import { changeSubscriptionPlan } from "../services/billing.service";
import type { Invoice, ProrationPreview } from "../types/billing.types";

export async function changePlanAction(
  input: unknown
): Promise<ActionResult<{ proration: ProrationPreview; adjustmentInvoice: Invoice | null }>> {
  const parsed = changePlanSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: "Invalid plan change request",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  try {
    registerUsageEventHandlers();
    const result = await changeSubscriptionPlan(parsed.data);
    revalidatePath("/billing");
    revalidatePath("/usage-metering");
    revalidatePath("/tenants");
    revalidatePath("/", "layout");
    return { ok: true, data: result };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Failed to change subscription plan",
    };
  }
}
