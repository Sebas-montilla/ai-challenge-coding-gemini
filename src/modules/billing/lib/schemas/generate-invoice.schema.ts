import { z } from "zod";

export const overageChargeLineSchema = z.object({
  description: z.string().min(1),
  quantity: z.number().int().nonnegative(),
  unitAmountCents: z.number().int().nonnegative(),
  totalAmountCents: z.number().int().nonnegative(),
});

export const generateInvoiceSchema = z.object({
  tenantId: z.string().min(1, "Tenant ID is required"),
  periodStart: z.string().datetime({ message: "Valid ISO periodStart is required" }),
  periodEnd: z.string().datetime({ message: "Valid ISO periodEnd is required" }),
  overageCharges: z.array(overageChargeLineSchema).optional(),
});

export type GenerateInvoiceSchemaInput = z.infer<typeof generateInvoiceSchema>;
