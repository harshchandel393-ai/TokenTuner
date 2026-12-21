import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { prisma } from "@/lib/prisma";

const optionalText = z.preprocess(
  (value) => (typeof value === "string" && value.trim() === "" ? undefined : value),
  z.string().trim().max(120).optional(),
);

const leadSchema = z
  .object({
    email: z.string().trim().email().max(254).transform((value) => value.toLowerCase()),
    company: optionalText,
    role: optionalText,
    spendBand: optionalText,
    reportSlug: z.string().regex(/^[A-Za-z0-9_-]{20,30}$/).optional(),
  })
  .strict();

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

  const parsed = leadSchema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Please provide a valid email and lead details.",
        details: parsed.error.issues.map((issue) => ({
          path: issue.path,
          message: issue.message,
        })),
      },
      { status: 400 },
    );
  }

  try {
    let reportId: string | undefined;

    if (parsed.data.reportSlug) {
      const report = await prisma.report.findUnique({
        where: {
          publicSlug: parsed.data.reportSlug,
        },
        select: {
          id: true,
        },
      });

      if (!report) {
        return NextResponse.json(
          { error: "The associated report could not be found." },
          { status: 404 },
        );
      }

      reportId = report.id;
    }

    const lead = await prisma.lead.create({
      data: {
        email: parsed.data.email,
        company: parsed.data.company,
        role: parsed.data.role,
        spendBand: parsed.data.spendBand,
        ...(reportId ? { reportId } : {}),
      },
      select: {
        id: true,
        createdAt: true,
      },
    });

    return NextResponse.json(
      {
        success: true,
        message: "Thank you. Your details have been submitted.",
        leadId: lead.id,
        createdAt: lead.createdAt.toISOString(),
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("Lead capture failed:", error);

    return NextResponse.json(
      { error: "Unable to submit your details. Please try again later." },
      { status: 500 },
    );
  }
}
