import { z } from "zod";
import { MAX_INGEST_BATCH_SIZE } from "../constants/usage-metering.constants";

export const metricCodeSchema = z.enum([
  "API_REQUESTS",
  "WEBHOOK_DELIVERIES",
  "COMPUTE_SECONDS",
]);

export const requestPrioritySchema = z.enum(["CRITICAL", "NON_CRITICAL"]);

export const usageEventInputSchema = z
  .object({
    eventId: z.string().trim().min(3, "eventId must be at least 3 chars").max(128).optional(),
    idempotencyKey: z.string().trim().min(3).max(128).optional(),
    metricCode: metricCodeSchema,
    quantity: z.number().int().positive("Quantity must be a positive integer"),
    priority: requestPrioritySchema.default("NON_CRITICAL"),
    timestamp: z.string().datetime().optional(),
    metadata: z.record(z.string(), z.string()).optional(),
  })
  .refine((val) => Boolean(val.eventId ?? val.idempotencyKey), {
    message: "eventId is required",
    path: ["eventId"],
  })
  .transform((val) => {
    const resolvedId = val.eventId ?? val.idempotencyKey ?? "";
    return {
      eventId: resolvedId,
      idempotencyKey: resolvedId,
      metricCode: val.metricCode,
      quantity: val.quantity,
      priority: val.priority,
      timestamp: val.timestamp,
      metadata: val.metadata,
    };
  });

export const ingestUsageBatchSchema = z.object({
  tenantId: z.string().min(1, "Tenant ID is required"),
  events: z
    .array(usageEventInputSchema)
    .min(1, "At least one event is required")
    .max(MAX_INGEST_BATCH_SIZE, `Batch cannot exceed ${MAX_INGEST_BATCH_SIZE} events`),
});

export type IngestUsageBatchSchemaInput = z.infer<typeof ingestUsageBatchSchema>;
