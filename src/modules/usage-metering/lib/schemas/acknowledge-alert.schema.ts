import { z } from "zod";

export const acknowledgeAlertSchema = z.object({
  tenantId: z.string().min(1, "Tenant ID is required"),
  alertId: z.string().min(1, "Alert ID is required"),
});

export type AcknowledgeAlertSchemaInput = z.infer<typeof acknowledgeAlertSchema>;
