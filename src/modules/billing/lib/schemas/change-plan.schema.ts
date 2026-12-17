import { z } from "zod";

export const planTierSchema = z.enum(["STARTER", "GROWTH", "ENTERPRISE"]);

export const paymentStatusSchema = z.enum(["DRAFT", "OPEN", "PAID", "PAST_DUE", "VOID"]);

export const changePlanSchema = z.object({
  tenantId: z.string().min(1, "Tenant ID is required"),
  targetPlanTier: planTierSchema,
  effectiveDate: z.string().datetime({ message: "Valid ISO effective date is required" }).optional(),
});

export const updateInvoiceStatusSchema = z.object({
  tenantId: z.string().min(1, "Tenant ID is required"),
  invoiceId: z.string().min(1, "Invoice ID is required"),
  nextStatus: paymentStatusSchema,
});

export type ChangePlanSchemaInput = z.infer<typeof changePlanSchema>;
export type UpdateInvoiceStatusSchemaInput = z.infer<typeof updateInvoiceStatusSchema>;
