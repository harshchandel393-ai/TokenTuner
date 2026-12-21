
import { prisma } from "@/lib/prisma";

const DAILY_LIMIT_USD = 5;
const REQUEST_RESERVATION_USD = 0.02;

// Conservative accounting estimates. Verify against the configured
// Gemini model's actual billing rates before production deployment.
const INPUT_PRICE_PER_MILLION = 0.75;
const OUTPUT_PRICE_PER_MILLION = 3.75;

export const MAX_AI_INPUT_CHARS = 3000;
export const MAX_AI_OUTPUT_TOKENS = 512;

export type AiBudgetReservation = {
  id: string;
  day: Date;
  amountUsd: number;
};

function getActualCost(
  inputTokens: number,
  outputTokens: number,
): number {
  if (
    !Number.isSafeInteger(inputTokens) ||
    !Number.isSafeInteger(outputTokens) ||
    inputTokens < 0 ||
    outputTokens < 0
  ) {
    throw new Error("Token usage must contain non-negative safe integers.");
  }

  const cost =
    (inputTokens / 1_000_000) * INPUT_PRICE_PER_MILLION +
    (outputTokens / 1_000_000) * OUTPUT_PRICE_PER_MILLION;

  if (!Number.isFinite(cost) || cost < 0) {
    throw new Error("Calculated AI usage cost is invalid.");
  }

  return Number(cost.toFixed(6));
}

export function getUtcDay(): Date {
  const now = new Date();

  return new Date(
    Date.UTC(
      now.getUTCFullYear(),
      now.getUTCMonth(),
      now.getUTCDate(),
    ),
  );
}

export async function reserveAiBudget(): Promise<AiBudgetReservation | null> {
  const day = getUtcDay();

  return prisma.$transaction(async (tx) => {
    await tx.aiUsageDaily.upsert({
      where: { day },
      create: { day },
      update: {},
    });

    const updated = await tx.aiUsageDaily.updateMany({
      where: {
        day,
        reservedSpend: {
          lte: DAILY_LIMIT_USD - REQUEST_RESERVATION_USD,
        },
      },
      data: {
        reservedSpend: {
          increment: REQUEST_RESERVATION_USD,
        },
        requestCount: {
          increment: 1,
        },
      },
    });

    if (updated.count !== 1) {
      return null;
    }

    const reservation = await tx.aiUsageReservation.create({
      data: {
        day,
        amountUsd: REQUEST_RESERVATION_USD,
        status: "PENDING",
      },
    });

    return {
      id: reservation.id,
      day: reservation.day,
      amountUsd: REQUEST_RESERVATION_USD,
    };
  });
}

export async function reconcileAiBudget(
  reservation: AiBudgetReservation,
  inputTokens: number,
  outputTokens: number,
): Promise<void> {
  const actualCost = getActualCost(inputTokens, outputTokens);

  const spendDifference = Number(
    (actualCost - reservation.amountUsd).toFixed(6),
  );

  await prisma.$transaction(async (tx) => {
    const updated = await tx.aiUsageReservation.updateMany({
      where: {
        id: reservation.id,
        status: "PENDING",
      },
      data: {
        status: "RECONCILED",
        inputTokens: BigInt(inputTokens),
        outputTokens: BigInt(outputTokens),
        actualCost,
      },
    });

    if (updated.count === 0) {
      return;
    }

    const dailyUpdate = await tx.aiUsageDaily.updateMany({
      where: {
        day: reservation.day,
      },
      data: {
        reservedSpend: {
          increment: spendDifference,
        },
        inputTokens: {
          increment: BigInt(inputTokens),
        },
        outputTokens: {
          increment: BigInt(outputTokens),
        },
      },
    });

    if (dailyUpdate.count !== 1) {
      throw new Error(
        "Daily AI usage record was not found during reconciliation.",
      );
    }
  });
}

export async function releaseAiBudget(
  reservation: AiBudgetReservation,
): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const updated = await tx.aiUsageReservation.updateMany({
      where: {
        id: reservation.id,
        status: "PENDING",
      },
      data: {
        status: "RELEASED",
      },
    });

    if (updated.count === 0) {
      return;
    }

    const dailyUpdate = await tx.aiUsageDaily.updateMany({
      where: {
        day: reservation.day,
      },
      data: {
        reservedSpend: {
          decrement: reservation.amountUsd,
        },
      },
    });

    if (dailyUpdate.count !== 1) {
      throw new Error(
        "Daily AI usage record was not found during reservation release.",
      );
    }
  });
}
