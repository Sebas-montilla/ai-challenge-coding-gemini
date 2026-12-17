"use server";

import { revalidatePath } from "next/cache";
import type { ActionResult } from "@/common/lib/types/shared.types";
import { updateInvoiceStatusSchema } from "../schemas/change-plan.schema";
import { recordInvoicePaymentStatus } from "../services/billing.service";
import type { Invoice } from "../types/billing.types";

export async function updateInvoiceStatusAction(
  input: unknown
): Promise<ActionResult<Invoice>> {
  const parsed = updateInvoiceStatusSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: "Invalid invoice status update request",
      fieldErrors: parsed.error.flatten().fieldErrors,
    };
  }

  try {
    const updated = await recordInvoicePaymentStatus(
      parsed.data.tenantId,
      parsed.data.invoiceId,
      parsed.data.nextStatus
    );
    revalidatePath("/billing");
    revalidatePath(`/billing/invoices/${parsed.data.invoiceId}`);
    return { ok: true, data: updated };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Failed to update invoice status",
    };
  }
}
