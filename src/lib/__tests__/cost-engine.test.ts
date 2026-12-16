
import { describe, expect, it } from "vitest";
import {
  applyMeterlineDiscount,
  calculateWorkloadCost,
  getModelAlternatives,
} from "../cost-engine";
import { modelCatalog, type ModelOption } from "../model-catalog";
import type { Workload } from "../workload-schema";

const cachedModel = modelCatalog.find(
  (model) =>
    model.status === "active" &&
    model.cachedInputPricePerMillion !== null,
);

const uncachedModel = modelCatalog.find(
  (model) =>
    model.status === "active" &&
    model.cachedInputPricePerMillion === null,
);

const flagshipModel = modelCatalog.find(
  (model) =>
    model.status === "active" &&
    model.tier === "flagship",
);

const unverifiedModel = modelCatalog.find(
  (model) => model.status === "verify",
);

function makeWorkload(model: ModelOption): Workload {
  return {
    name: "Test workload",
    provider: model.provider,
    modelId: model.id,
    monthlyRequests: 1000,
    avgInputTokens: 1000,
    avgOutputTokens: 500,
    taskType: "chat",
    qualityRequirement: "balanced",
    repeatedPrefixShare: 50,
    batchEligibleShare: 40,
  };
}

describe("cost engine", () => {
  it("calculates input and output token costs", () => {
    expect(uncachedModel).toBeDefined();

    const model = uncachedModel!;
    const result = calculateWorkloadCost(makeWorkload(model));

    const expectedInput =
      (1000 * 1000 / 1_000_000) *
      model.inputPricePerMillion!;

    const expectedOutput =
      (1000 * 500 / 1_000_000) *
      model.outputPricePerMillion!;

    expect(result.inputCost).toBeCloseTo(expectedInput, 2);
    expect(result.outputCost).toBeCloseTo(expectedOutput, 1);
    expect(result.total).toBeCloseTo(
      expectedInput + expectedOutput,
      2,
    );
  });

  it("calculates cached and uncached input costs", () => {
    expect(cachedModel).toBeDefined();

    const model = cachedModel!;
    const result = calculateWorkloadCost(makeWorkload(model));

    const totalInputTokens = 1000 * 1000;
    const cachedTokens = totalInputTokens * 0.5;
    const uncachedTokens = totalInputTokens - cachedTokens;

    const expectedCached =
      (cachedTokens / 1_000_000) *
      model.cachedInputPricePerMillion!;

    const expectedUncached =
      (uncachedTokens / 1_000_000) *
      model.inputPricePerMillion!;

    expect(result.cachedInputCost).toBeCloseTo(expectedCached, 2);
    expect(result.uncachedInputCost).toBeCloseTo(expectedUncached, 2);
    expect(result.cachingSavings).toBeGreaterThanOrEqual(0);
  });

  it("does not claim caching savings without cache pricing", () => {
    expect(uncachedModel).toBeDefined();

    const result = calculateWorkloadCost(
      makeWorkload(uncachedModel!),
    );

    expect(result.cachedInputCost).toBe(0);
    expect(result.cachingSavings).toBe(0);
    expect(result.cachingAssumption).toContain(
      "Caching savings excluded",
    );
  });

  it("does not report negative caching savings when cache pricing is higher", () => {
    expect(cachedModel).toBeDefined();

    const model = cachedModel!;
    const originalPrice = model.cachedInputPricePerMillion;

    model.cachedInputPricePerMillion =
      model.inputPricePerMillion! * 2;

    try {
      const result = calculateWorkloadCost(makeWorkload(model));

      expect(result.cachingSavings).toBe(0);
    } finally {
      model.cachedInputPricePerMillion = originalPrice;
    }
  });

  it("calculates lower-tier model alternatives", () => {
    expect(flagshipModel).toBeDefined();

    const workload = makeWorkload(flagshipModel!);
    const alternatives = getModelAlternatives(workload);
    const currentCost = calculateWorkloadCost(workload);

    for (const alternative of alternatives) {
      expect(alternative.potentialSavings).toBeGreaterThan(0);
      expect(alternative.monthlyCost).toBeLessThan(currentCost.total);
    }
  });

  it("does not recommend lower tiers for high-quality workloads", () => {
    expect(flagshipModel).toBeDefined();

    const workload = {
      ...makeWorkload(flagshipModel!),
      qualityRequirement: "high" as const,
    };

    expect(getModelAlternatives(workload)).toEqual([]);
  });

  it("rejects a model from a different provider", () => {
    expect(cachedModel).toBeDefined();
    expect(uncachedModel).toBeDefined();

    const workload = makeWorkload(cachedModel!);

    expect(() =>
      calculateWorkloadCost(workload, uncachedModel!.id),
    ).toThrow("Selected model does not belong to the workload provider.");
  });

  it("rejects models without verified pricing or API details", () => {
    expect(unverifiedModel).toBeDefined();

    const workload = makeWorkload(unverifiedModel!);

    expect(() => calculateWorkloadCost(workload)).toThrow(
      "Pricing or API details are not verified",
    );
  });

  it("applies the Meterline 20 percent discount only when eligible", () => {
    const eligible = applyMeterlineDiscount(100, true);
    const ineligible = applyMeterlineDiscount(100, false);

    expect(eligible.discountPercent).toBe(20);
    expect(eligible.discountAmount).toBe(20);
    expect(eligible.finalCost).toBe(80);

    expect(ineligible.discountPercent).toBe(0);
    expect(ineligible.discountAmount).toBe(0);
    expect(ineligible.finalCost).toBe(100);
  });

  it("does not double-count batch savings when batch pricing is unavailable", () => {
    expect(uncachedModel).toBeDefined();

    const result = calculateWorkloadCost(
      makeWorkload(uncachedModel!),
    );

    expect(result.batchSavings).toBe(0);
    expect(result.total).toBe(result.subtotal);
  });

  it("rejects invalid optimized costs for Meterline discount", () => {
    expect(() => applyMeterlineDiscount(-10, true)).toThrow(
      "Optimized cost must be a valid non-negative number.",
    );

    expect(() => applyMeterlineDiscount(Number.NaN, true)).toThrow(
      "Optimized cost must be a valid non-negative number.",
    );
  });

  it("rejects invalid workload token counts", () => {
    expect(uncachedModel).toBeDefined();

    const workload = makeWorkload(uncachedModel!);

    expect(() =>
      calculateWorkloadCost({
        ...workload,
        avgInputTokens: -1,
      }),
    ).toThrow("Token counts must be non-negative safe integers.");
  });
});
