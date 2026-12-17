
import { describe, expect, it } from "vitest";
import {
  aiIntakeResponseSchema,
  inferredFieldSchema,
} from "../ai-intake-schema";

const validWorkload = {
  name: "Customer Support Chatbot",
  provider: "openai",
  modelId: "openai-sol",
  monthlyRequests: 50000,
  avgInputTokens: 1500,
  avgOutputTokens: 400,
  taskType: "chat",
  qualityRequirement: "balanced",
  repeatedPrefixShare: 0,
  batchEligibleShare: 0,
};

const validResponse = {
  workloads: [
    {
      data: validWorkload,
      inferredFields: [
        {
          field: "modelId",
          reason: "Model was not explicitly specified.",
        },
        {
          field: "repeatedPrefixShare",
          reason: "Repeated prefix share was not provided.",
        },
      ],
    },
  ],
};

describe("AI Intake schema validation", () => {
  it("accepts a valid structured AI response", () => {
    expect(aiIntakeResponseSchema.safeParse(validResponse).success).toBe(true);
  });

  it("rejects an unsupported provider", () => {
    const invalid = structuredClone(validResponse);
    invalid.workloads[0].data.provider = "unsupported";

    expect(aiIntakeResponseSchema.safeParse(invalid).success).toBe(false);
  });

  it("rejects an invalid model usage value", () => {
    const invalid = structuredClone(validResponse);
    invalid.workloads[0].data.monthlyRequests = -1;

    expect(aiIntakeResponseSchema.safeParse(invalid).success).toBe(false);
  });

  it("rejects inferred fields that are not allowed", () => {
    const invalid = {
      field: "password",
      reason: "Invalid field.",
    };

    expect(inferredFieldSchema.safeParse(invalid).success).toBe(false);
  });

  it("rejects an empty AI workload response", () => {
    expect(
      aiIntakeResponseSchema.safeParse({ workloads: [] }).success,
    ).toBe(false);
  });

  it("rejects unexpected properties in the AI response", () => {
    const invalid = {
      ...validResponse,
      success: true,
    };

    expect(aiIntakeResponseSchema.safeParse(invalid).success).toBe(false);
  });

  it("rejects inferred fields with an empty reason", () => {
    const invalid = {
      field: "modelId",
      reason: "   ",
    };

    expect(inferredFieldSchema.safeParse(invalid).success).toBe(false);
  });
});
