
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => {
  const tx = {
    aiUsageDaily: {
      upsert: vi.fn(),
      updateMany: vi.fn(),
    },
    aiUsageReservation: {
      create: vi.fn(),
      updateMany: vi.fn(),
    },
  };

  return {
    tx,
    transaction: vi.fn(),
  };
});

vi.mock("@/lib/prisma", () => ({
  prisma: {
    $transaction: mocks.transaction,
  },
}));

import {
  getUtcDay,
  reserveAiBudget,
  reconcileAiBudget,
  releaseAiBudget,
  type AiBudgetReservation,
} from "../ai-usage";

const reservation: AiBudgetReservation = {
  id: "reservation-1",
  day: new Date("2026-12-19T00:00:00.000Z"),
  amountUsd: 0.02,
};

describe("AI usage budget", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    mocks.transaction.mockImplementation(
      async (
        callback: (tx: typeof mocks.tx) => Promise<unknown>,
      ) => callback(mocks.tx),
    );

    mocks.tx.aiUsageDaily.upsert.mockResolvedValue({});
    mocks.tx.aiUsageDaily.updateMany.mockResolvedValue({
      count: 1,
    });

    mocks.tx.aiUsageReservation.create.mockResolvedValue({
      id: reservation.id,
      day: reservation.day,
    });

    mocks.tx.aiUsageReservation.updateMany.mockResolvedValue({
      count: 1,
    });
  });

  describe("getUtcDay", () => {
    it("returns midnight UTC for the current UTC date", () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date("2026-12-19T23:45:30.000Z"));

      try {
        expect(getUtcDay()).toEqual(
          new Date("2026-12-19T00:00:00.000Z"),
        );
      } finally {
        vi.useRealTimers();
      }
    });
  });

  describe("reserveAiBudget", () => {
    it("creates a reservation when daily budget is available", async () => {
      const result = await reserveAiBudget();

      expect(result).toEqual({
        id: reservation.id,
        day: expect.any(Date),
        amountUsd: 0.02,
      });

      expect(mocks.tx.aiUsageDaily.upsert).toHaveBeenCalledOnce();
      expect(mocks.tx.aiUsageDaily.updateMany).toHaveBeenCalledOnce();
      expect(mocks.tx.aiUsageReservation.create).toHaveBeenCalledOnce();
    });

    it("returns null when the daily budget is exhausted", async () => {
      mocks.tx.aiUsageDaily.updateMany.mockResolvedValue({
        count: 0,
      });

      const result = await reserveAiBudget();

      expect(result).toBeNull();
      expect(mocks.tx.aiUsageReservation.create).not.toHaveBeenCalled();
    });
  });

  describe("reconcileAiBudget", () => {
    it("records actual token usage and cost", async () => {
      await reconcileAiBudget(reservation, 1000, 2000);

      expect(
        mocks.tx.aiUsageReservation.updateMany,
      ).toHaveBeenCalledWith({
        where: {
          id: reservation.id,
          status: "PENDING",
        },
        data: {
          status: "RECONCILED",
          inputTokens: BigInt(1000),
          outputTokens: BigInt(2000),
          actualCost: 0.00825,
        },
      });

      expect(
        mocks.tx.aiUsageDaily.updateMany,
      ).toHaveBeenCalledOnce();
    });

    it("does not update daily usage if reservation is already settled", async () => {
      mocks.tx.aiUsageReservation.updateMany.mockResolvedValue({
        count: 0,
      });

      await reconcileAiBudget(reservation, 1000, 2000);

      expect(
        mocks.tx.aiUsageDaily.updateMany,
      ).not.toHaveBeenCalled();
    });

    it("rejects negative token counts", async () => {
      await expect(
        reconcileAiBudget(reservation, -1, 100),
      ).rejects.toThrow(
        "Token usage must contain non-negative safe integers.",
      );

      expect(mocks.transaction).not.toHaveBeenCalled();
    });

    it("rejects non-integer token counts", async () => {
      await expect(
        reconcileAiBudget(reservation, 1.5, 100),
      ).rejects.toThrow(
        "Token usage must contain non-negative safe integers.",
      );

      expect(mocks.transaction).not.toHaveBeenCalled();
    });

    it("rejects unsafe integer token counts", async () => {
      await expect(
        reconcileAiBudget(
          reservation,
          Number.MAX_SAFE_INTEGER + 1,
          100,
        ),
      ).rejects.toThrow(
        "Token usage must contain non-negative safe integers.",
      );

      expect(mocks.transaction).not.toHaveBeenCalled();
    });
  });

  describe("releaseAiBudget", () => {
    it("releases a pending reservation and adjusts daily usage", async () => {
      await releaseAiBudget(reservation);

      expect(
        mocks.tx.aiUsageReservation.updateMany,
      ).toHaveBeenCalledWith({
        where: {
          id: reservation.id,
          status: "PENDING",
        },
        data: {
          status: "RELEASED",
        },
      });

      expect(
        mocks.tx.aiUsageDaily.updateMany,
      ).toHaveBeenCalledOnce();
    });

    it("does not adjust daily usage if reservation is already settled", async () => {
      mocks.tx.aiUsageReservation.updateMany.mockResolvedValue({
        count: 0,
      });

      await releaseAiBudget(reservation);

      expect(
        mocks.tx.aiUsageDaily.updateMany,
      ).not.toHaveBeenCalled();
    });
  });
});
