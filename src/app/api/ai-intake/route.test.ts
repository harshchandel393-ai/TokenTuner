
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const mocks = vi.hoisted(() => ({
  reserveAiBudget: vi.fn(),
  reconcileAiBudget: vi.fn(),
  releaseAiBudget: vi.fn(),
}));

vi.mock("@/lib/ai-usage", () => ({
  MAX_AI_INPUT_CHARS: 3000,
  MAX_AI_OUTPUT_TOKENS: 512,
  reserveAiBudget: mocks.reserveAiBudget,
  reconcileAiBudget: mocks.reconcileAiBudget,
  releaseAiBudget: mocks.releaseAiBudget,
}));

vi.mock("@/lib/model-catalog", () => ({
  modelCatalog: [
    {
      id: "openai-luna",
      apiModelId: "gpt-6-luna",
      name: "GPT-6 Luna",
      provider: "openai",
      tier: "smallest",
      inputPricePerMillion: 0.1,
      outputPricePerMillion: 0.5,
      cachedInputPricePerMillion: 0.01,
      peakInputPricePerMillion: null,
      peakCachedInputPricePerMillion: null,
      peakOutputPricePerMillion: null,
      currency: "USD",
      sourceUrl: "https://example.com/pricing",
      pricingVerifiedAt: "2026-12-18",
      status: "active",
    },
  ],
}));

import { POST } from "./route";

const reservation = {
  id: "test-reservation-1",
  day: new Date("2026-12-19T00:00:00.000Z"),
  amountUsd: 0.02,
};

let ipCounter = 0;

function createRequest(description = "A customer support chatbot") {
  ipCounter += 1;

  return new NextRequest("http://localhost/api/ai-intake", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-forwarded-for": `192.0.2.${ipCounter}`,
    },
    body: JSON.stringify({ description }),
  });
}

function createSuccessfulGeminiResponse(): Response {
  const generatedData = {
    workloads: [
      {
        data: {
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
        },
        inferredFields: [],
      },
    ],
  };

  return new Response(
    JSON.stringify({
      usageMetadata: {
        promptTokenCount: 10,
        candidatesTokenCount: 5,
        thoughtsTokenCount: 2,
      },
      candidates: [
        {
          content: {
            parts: [
              {
                text: JSON.stringify(generatedData),
              },
            ],
          },
        },
      ],
    }),
    {
      status: 200,
      headers: {
        "Content-Type": "application/json",
      },
    },
  );
}

describe("POST /api/ai-intake", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    vi.stubEnv("GEMINI_API_KEY", "test-api-key");

    mocks.reserveAiBudget.mockResolvedValue(reservation);
    mocks.reconcileAiBudget.mockResolvedValue(undefined);
    mocks.releaseAiBudget.mockResolvedValue(undefined);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("retains the reservation when the network request fails", async () => {
    const fetchMock = vi.fn().mockRejectedValue(
      new TypeError("Network connection failed"),
    );

    vi.stubGlobal("fetch", fetchMock);

    const response = await POST(createRequest());

    expect(response.status).toBe(502);
    expect(fetchMock).toHaveBeenCalledOnce();

    expect(mocks.reserveAiBudget).toHaveBeenCalledOnce();
    expect(mocks.releaseAiBudget).not.toHaveBeenCalled();
    expect(mocks.reconcileAiBudget).not.toHaveBeenCalled();
  });

  it("retains the reservation when the provider request aborts", async () => {
    const abortError = Object.assign(
      new Error("The operation was aborted"),
      { name: "AbortError" },
    );

    const fetchMock = vi.fn().mockRejectedValue(abortError);

    vi.stubGlobal("fetch", fetchMock);

    const response = await POST(createRequest());

    expect(response.status).toBe(502);
    expect(fetchMock).toHaveBeenCalledOnce();

    expect(mocks.reserveAiBudget).toHaveBeenCalledOnce();
    expect(mocks.releaseAiBudget).not.toHaveBeenCalled();
    expect(mocks.reconcileAiBudget).not.toHaveBeenCalled();
  });

  it("retries HTTP 503 three times and retains one reservation", async () => {
    vi.spyOn(globalThis, "setTimeout").mockImplementation(
      ((callback: TimerHandler) => {
        if (typeof callback === "function") {
          callback();
        }

        return 0 as unknown as ReturnType<typeof setTimeout>;
      }) as unknown as typeof setTimeout,
    );

    const fetchMock = vi.fn().mockResolvedValue(
      new Response("Provider unavailable", {
        status: 503,
      }),
    );

    vi.stubGlobal("fetch", fetchMock);

    const response = await POST(createRequest());

    expect(response.status).toBe(502);
    expect(fetchMock).toHaveBeenCalledTimes(3);

    expect(mocks.reserveAiBudget).toHaveBeenCalledOnce();
    expect(mocks.releaseAiBudget).not.toHaveBeenCalled();
    expect(mocks.reconcileAiBudget).not.toHaveBeenCalled();
  });

  it("retries HTTP 429 and reconciles usage after success", async () => {
    vi.spyOn(globalThis, "setTimeout").mockImplementation(
      ((callback: TimerHandler) => {
        if (typeof callback === "function") {
          callback();
        }

        return 0 as unknown as ReturnType<typeof setTimeout>;
      }) as unknown as typeof setTimeout,
    );

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response("Rate limited", {
          status: 429,
        }),
      )
      .mockResolvedValueOnce(createSuccessfulGeminiResponse());

    vi.stubGlobal("fetch", fetchMock);

    const response = await POST(createRequest());
    const responseData = await response.json();

    expect(response.status).toBe(200);
    expect(responseData.workloads).toHaveLength(1);

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(mocks.reserveAiBudget).toHaveBeenCalledOnce();

    expect(mocks.reconcileAiBudget).toHaveBeenCalledWith(
      reservation,
      10,
      7,
    );

    expect(mocks.releaseAiBudget).not.toHaveBeenCalled();
  });

  it("retries HTTP 503 and succeeds when a later attempt works", async () => {
    vi.spyOn(globalThis, "setTimeout").mockImplementation(
      ((callback: TimerHandler) => {
        if (typeof callback === "function") {
          callback();
        }

        return 0 as unknown as ReturnType<typeof setTimeout>;
      }) as unknown as typeof setTimeout,
    );

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response("Provider unavailable", {
          status: 503,
        }),
      )
      .mockResolvedValueOnce(createSuccessfulGeminiResponse());

    vi.stubGlobal("fetch", fetchMock);

    const response = await POST(createRequest());
    const responseData = await response.json();

    expect(response.status).toBe(200);
    expect(responseData.workloads).toHaveLength(1);

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(mocks.reserveAiBudget).toHaveBeenCalledOnce();

    expect(mocks.reconcileAiBudget).toHaveBeenCalledWith(
      reservation,
      10,
      7,
    );

    expect(mocks.releaseAiBudget).not.toHaveBeenCalled();
  });
});
