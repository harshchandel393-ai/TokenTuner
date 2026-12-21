
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const mocks = vi.hoisted(() => ({
  createReport: vi.fn(),
  calculateWorkloadCost: vi.fn(),
  getModelAlternatives: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    report: {
      create: mocks.createReport,
    },
  },
}));

vi.mock("@/lib/cost-engine", () => ({
  calculateWorkloadCost: mocks.calculateWorkloadCost,
  getModelAlternatives: mocks.getModelAlternatives,
}));

import { POST } from "./route";

const validWorkload = {
  name: "Customer support chatbot",
  provider: "openai",
  modelId: "openai-luna",
  monthlyRequests: 10000,
  avgInputTokens: 1000,
  avgOutputTokens: 500,
  taskType: "chat",
  qualityRequirement: "balanced",
  repeatedPrefixShare: 0,
  batchEligibleShare: 0,
};

function createRequest(body: unknown) {
  return new NextRequest("http://localhost/api/reports", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
}

describe("POST /api/reports", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    mocks.calculateWorkloadCost.mockReturnValue({
      total: 10,
    });

    mocks.getModelAlternatives.mockReturnValue([]);

    mocks.createReport.mockResolvedValue({
      publicSlug: "abcdefghijklmnopqrstuvwx",
      createdAt: new Date("2026-12-20T10:00:00.000Z"),
    });
  });

  it("rejects a request without workloads", async () => {
    const response = await POST(createRequest({}));

    expect(response.status).toBe(400);
    expect(mocks.createReport).not.toHaveBeenCalled();
  });

  it("rejects invalid workload data", async () => {
    const response = await POST(
      createRequest({
        workloads: [{ name: "Invalid workload" }],
      }),
    );

    expect(response.status).toBe(400);
    expect(mocks.createReport).not.toHaveBeenCalled();
  });

  it("creates and saves a valid report", async () => {
    const response = await POST(
      createRequest({
        workloads: [validWorkload],
      }),
    );

    const data = await response.json();

    expect(response.status).toBe(201);
    expect(data.success).toBe(true);
    expect(data.slug).toBe("abcdefghijklmnopqrstuvwx");
    expect(data.url).toBe(
      "/reports/abcdefghijklmnopqrstuvwx",
    );

    expect(mocks.calculateWorkloadCost).toHaveBeenCalledOnce();
    expect(mocks.createReport).toHaveBeenCalledOnce();
  });

  it("returns 422 when workload calculation fails", async () => {
    mocks.calculateWorkloadCost.mockImplementation(() => {
      throw new Error("Model is not available");
    });

    const response = await POST(
      createRequest({
        workloads: [validWorkload],
      }),
    );

    expect(response.status).toBe(422);
    expect(mocks.createReport).not.toHaveBeenCalled();
  });

  it("returns 500 when database saving fails", async () => {
    mocks.createReport.mockRejectedValue(
      new Error("Database connection failed"),
    );

    const response = await POST(
      createRequest({
        workloads: [validWorkload],
      }),
    );

    const data = await response.json();

    expect(response.status).toBe(500);
    expect(data.error).toBe(
      "Unable to save the report. Please try again later.",
    );
  });
});
