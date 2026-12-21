import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const mocks = vi.hoisted(() => ({
  findUnique: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    report: {
      findUnique: mocks.findUnique,
    },
  },
}));

import { GET } from "./route";

const validSlug = "abcdefghijklmnopqrstuvwx";

function createRequest(slug: string) {
  return new NextRequest(
    `http://localhost/api/reports/${slug}`,
  );
}

function createContext(slug: string) {
  return {
    params: Promise.resolve({ slug }),
  };
}

describe("GET /api/reports/[slug]", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    mocks.findUnique.mockResolvedValue({
      publicSlug: validSlug,
      resultData: {
        summary: {
          currency: "USD",
          currentMonthlySpend: 100,
          optimizedMonthlySpend: 80,
          potentialMonthlySavings: 20,
          annualSavings: 240,
        },
      },
      currentSpend: "100.0000",
      optimizedSpend: "80.0000",
      annualSavings: "240.0000",
      createdAt: new Date("2026-12-20T10:00:00.000Z"),
    });
  });

  it("rejects an invalid slug without querying the database", async () => {
    const response = await GET(
      createRequest("invalid"),
      createContext("invalid"),
    );

    expect(response.status).toBe(404);
    expect(mocks.findUnique).not.toHaveBeenCalled();
  });

  it("returns 404 when the report does not exist", async () => {
    mocks.findUnique.mockResolvedValue(null);

    const response = await GET(
      createRequest(validSlug),
      createContext(validSlug),
    );

    expect(response.status).toBe(404);
    expect(mocks.findUnique).toHaveBeenCalledOnce();
  });

  it("returns a saved report with numeric spend values", async () => {
    const response = await GET(
      createRequest(validSlug),
      createContext(validSlug),
    );

    const data = await response.json();

    expect(response.status).toBe(200);
    expect(data.success).toBe(true);
    expect(data.report.slug).toBe(validSlug);
    expect(data.report.currentSpend).toBe(100);
    expect(data.report.optimizedSpend).toBe(80);
    expect(data.report.annualSavings).toBe(240);
    expect(data.report.result.summary.currency).toBe("USD");
    expect(response.headers.get("Cache-Control")).toContain(
      "max-age=60",
    );
  });

  it("returns 500 when database retrieval fails", async () => {
    mocks.findUnique.mockRejectedValue(
      new Error("Database connection failed"),
    );

    const response = await GET(
      createRequest(validSlug),
      createContext(validSlug),
    );

    const data = await response.json();

    expect(response.status).toBe(500);
    expect(data.error).toBe(
      "Unable to retrieve the report. Please try again later.",
    );
  });
});
