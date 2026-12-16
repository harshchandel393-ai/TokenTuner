
import { z } from "zod";

export const providers = [
  "openai",
  "anthropic",
  "google",
  "mistral",
  "deepseek",
  "together",
] as const;

export const taskTypes = [
  "chat",
  "coding",
  "summarization",
  "extraction",
  "classification",
  "reasoning",
  "other",
] as const;

export const qualityRequirements = [
  "budget",
  "balanced",
  "high",
] as const;

export const workloadSchema = z.object({
  name: z.string().trim().min(1).max(60),

  provider: z.enum(providers),

  modelId: z.string().trim().min(1).max(120),

  monthlyRequests: z.number().int().min(1).max(100_000_000),

  avgInputTokens: z.number().int().min(0).max(10_000_000),

  avgOutputTokens: z.number().int().min(0).max(10_000_000),

  taskType: z.enum(taskTypes),

  qualityRequirement: z.enum(qualityRequirements),

  repeatedPrefixShare: z.number().min(0).max(100),

  batchEligibleShare: z.number().min(0).max(100),
}).strict();

export const workloadListSchema = z
  .array(workloadSchema)
  .min(1, "Add at least one workload.")
  .max(20, "You can add up to 20 workloads.");

export type Workload = z.infer<typeof workloadSchema>;

export type WorkloadList = z.infer<typeof workloadListSchema>;
