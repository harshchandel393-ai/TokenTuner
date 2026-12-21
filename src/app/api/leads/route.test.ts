import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

const mocks = vi.hoisted(() => ({
  findReport: vi.fn(),
  createLead: vi.fn(),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    report: {
      findUnique: mocks.findReport,
    },
    lead: {
      create: mocks.createLead,
    },
  },
}));

import { POST } from "./route";

function createRequest(body: unknown) {
  return new NextRequest("http://localhost/api/leads", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });
}

describe("POST /api/leads", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    mocks.createLead.mockResolvedValue({
      id: "lead_test_123",
      createdAt: new Date("2026-12-20T10:00:00.000Z"),
    });

    mocks.findReport.mockResolvedValue({
      id: "report_test_123",
    });
  });

  it("rejects an invalid email", async () => {
    const response = await POST(
      createRequest({ email: "not-an-email" }),
    );

    expect(response.status).toBe(400);
    expect(mocks.createLead).not.toHaveBeenCalled();
  });

  it("rejects unexpected request fields", async () => {
    const response = await POST(
      createRequest({
        email: "test@example.com",
        unexpected: "value",
      }),
    );

    expect(response.status).toBe(400);
    expect(mocks.createLead).not.toHaveBeenCalled();
  });

  it("creates a lead and normalizes the email", async () => {
    const response = await POST(
      createRequest({
        email: "  TEST@Example.com  ",
        company: "Example Inc",
        role: "Engineering",
        spendBand: "$1,000-$5,000",
      }),
    );

    const data = await response.json();

    expect(response.status).toBe(201);
    expect(data.success).toBe(true);

    expect(mocks.createLead).toHaveBeenCalledWith({
      data: {
        email: "test@example.com",
        company: "Example Inc",
        role: "Engineering",
        spendBand: "$1,000-$5,000",
      },
      select: {
        id: true,
        createdAt: true,
      },
    });
  });

  it("associates a lead with an existing report", async () => {
    const response = await POST(
      createRequest({
        email: "test@example.com",
        reportSlug: "abcdefghijklmnopqrstuvwx",
      }),
    );

    expect(response.status).toBe(201);
    expect(mocks.findReport).toHaveBeenCalledOnce();
    expect(mocks.createLead).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          email: "test@example.com",
          reportId: "report_test_123",
        }),
      }),
    );
  });

  it("rejects an unknown report slug", async () => {
    mocks.findReport.mockResolvedValue(null);

    const response = await POST(
      createRequest({
        email: "test@example.com",
        reportSlug: "abcdefghijklmnopqrstuvwx",
      }),
    );

    expect(response.status).toBe(404);
    expect(mocks.createLead).not.toHaveBeenCalled();
  });

  it("returns 500 when database saving fails", async () => {
    mocks.createLead.mockRejectedValue(
      new Error("Database connection failed"),
    );

    const response = await POST(
      createRequest({ email: "test@example.com" }),
    );

    expect(response.status).toBe(500);
  });
});
