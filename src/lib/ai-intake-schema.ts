
import { z } from "zod";
import {
  workloadSchema,
  type Workload,
} from "@/lib/workload-schema";

export const inferredFieldNames = [
  "name",
  "provider",
  "modelId",
  "monthlyRequests",
  "avgInputTokens",
  "avgOutputTokens",
  "taskType",
  "qualityRequirement",
  "repeatedPrefixShare",
  "batchEligibleShare",
] as const satisfies readonly (keyof Workload)[];

export const inferredFieldSchema = z.object({
  field: z.enum(inferredFieldNames),
  reason: z.string().trim().min(1).max(160),
}).strict();

export const aiIntakeItemSchema = z.object({
  data: workloadSchema,
  inferredFields: z.array(inferredFieldSchema).max(10),
}).strict();

export const aiIntakeResponseSchema = z.object({
  workloads: z.array(aiIntakeItemSchema).min(1).max(20),
}).strict();

export type InferredField = z.infer<typeof inferredFieldSchema>;

export type AiIntakeItem = z.infer<typeof aiIntakeItemSchema>;

export type AiIntakeResponse = z.infer<
  typeof aiIntakeResponseSchema
>;
