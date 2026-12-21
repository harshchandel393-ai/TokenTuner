
import { randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@/generated/prisma/client";

import { prisma } from "@/lib/prisma";
import { workloadListSchema } from "@/lib/workload-schema";
import {
  calculateWorkloadCost,
  getModelAlternatives,
} from "@/lib/cost-engine";


export async function POST(request: NextRequest) {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 },
    );
  }

  if (
    typeof body !== "object" ||
    body === null ||
    !("workloads" in body) ||
    Object.keys(body).length !== 1
  ) {
    return NextResponse.json(
      { error: "Request must contain only a workloads array." },
      { status: 400 },
    );
  }

  const parsed = workloadListSchema.safeParse(body.workloads);

  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Invalid workload data.",
        details: parsed.error.issues.map((issue) => ({
          path: issue.path,
          message: issue.message,
        })),
      },
      { status: 400 },
    );
  }

  let analysisResults;

  try {
    analysisResults = parsed.data.map((workload) => ({
      workload,
      breakdown: calculateWorkloadCost(workload),
      alternatives: getModelAlternatives(workload),
    }));
  } catch (error) {
    console.error("Report calculation failed:", error);

    return NextResponse.json(
      {
        error:
          "Unable to calculate this workload with the current model catalog.",
      },
      { status: 422 },
    );
  }

  const currentSpend = analysisResults.reduce(
    (total, item) => total + item.breakdown.total,
    0,
  );

  const potentialSavings = analysisResults.reduce(
    (total, item) =>
      total + (item.alternatives[0]?.potentialSavings ?? 0),
    0,
  );

  const optimizedSpend = Math.max(
    0,
    currentSpend - potentialSavings,
  );

  const annualSavings = potentialSavings * 12;
  const publicSlug = randomBytes(18).toString("base64url");

  const resultData = {
    analysisResults,
    summary: {
      currency: "USD",
      currentMonthlySpend: currentSpend,
      optimizedMonthlySpend: optimizedSpend,
      potentialMonthlySavings: potentialSavings,
      annualSavings,
      assumptions: [
        "Costs are estimates based on the TokenTuner model catalog.",
        "Provider prices and actual billing may differ.",
        "Caching estimates assume the configured cache-hit share.",
        "Cache-write charges are excluded.",
        "Batch savings are disabled.",
        "Lower-tier alternatives are not verified quality-equivalent recommendations.",
      ],
    },
  };

  try {
    const report = await prisma.report.create({
      data: {
        publicSlug,
        inputData: JSON.parse(
          JSON.stringify(parsed.data),
        ) as Prisma.InputJsonValue,
        resultData: JSON.parse(
          JSON.stringify(resultData),
        ) as Prisma.InputJsonValue,
        currentSpend,
        optimizedSpend,
        annualSavings,
      },
      select: {
        publicSlug: true,
        createdAt: true,
      },
    });

    return NextResponse.json(
      {
        success: true,
        slug: report.publicSlug,
        url: `/reports/${report.publicSlug}`,
        createdAt: report.createdAt.toISOString(),
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("Report database save failed:", error);

    return NextResponse.json(
      {
        error: "Unable to save the report. Please try again later.",
      },
      { status: 500 },
    );
  }
}
