
import { NextRequest, NextResponse } from "next/server";

import { prisma } from "@/lib/prisma";


type RouteContext = {
  params: Promise<{
    slug: string;
  }>;
};

export async function GET(
  _request: NextRequest,
  context: RouteContext,
) {
  const { slug } = await context.params;

  if (
    typeof slug !== "string" ||
    !/^[A-Za-z0-9_-]{20,30}$/.test(slug)
  ) {
    return NextResponse.json(
      { error: "Report not found." },
      { status: 404 },
    );
  }

  try {
    const report = await prisma.report.findUnique({
      where: {
        publicSlug: slug,
      },
      select: {
        publicSlug: true,
        resultData: true,
        currentSpend: true,
        optimizedSpend: true,
        annualSavings: true,
        createdAt: true,
      },
    });

    if (!report) {
      return NextResponse.json(
        { error: "Report not found." },
        { status: 404 },
      );
    }

    return NextResponse.json(
      {
        success: true,
        report: {
          slug: report.publicSlug,
          result: report.resultData,
          currentSpend: Number(report.currentSpend),
          optimizedSpend: Number(report.optimizedSpend),
          annualSavings: Number(report.annualSavings),
          createdAt: report.createdAt.toISOString(),
        },
      },
      {
        status: 200,
        headers: {
          "Cache-Control": "public, max-age=60, stale-while-revalidate=300",
        },
      },
    );
  } catch (error) {
    console.error("Report retrieval failed:", error);

    return NextResponse.json(
      { error: "Unable to retrieve the report. Please try again later." },
      { status: 500 },
    );
  }
}
