
import {
  modelCatalog,
  type ModelOption,
} from "./model-catalog";
import type { Workload } from "./workload-schema";

const TOKENS_PER_MILLION = 1_000_000;
const METERLINE_DISCOUNT_PERCENT = 20;

export interface CostBreakdown {
  modelId: string;
  modelName: string;
  currency: "USD";
  inputCost: number;
  outputCost: number;
  uncachedInputCost: number;
  cachedInputCost: number;
  cachingSavings: number;
  cachingAssumption: string;
  batchSavings: number;
  subtotal: number;
  total: number;
}

export interface ModelAlternative {
  modelId: string;
  modelName: string;
  tier: ModelOption["tier"];
  monthlyCost: number;
  potentialSavings: number;
  savingsPercent: number;
  pricingNotes?: string;
}

export interface MeterlineDiscount {
  eligible: boolean;
  discountPercent: number;
  discountAmount: number;
  finalCost: number;
}

function roundCurrency(value: number): number {
  if (!Number.isFinite(value)) {
    throw new Error("Cost calculation produced a non-finite value.");
  }

  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function getVerifiedModel(modelId: string): ModelOption {
  const model = modelCatalog.find(
    (item) => item.id === modelId,
  );

  if (!model) {
    throw new Error(`Model not found: ${modelId}`);
  }

  if (
    model.status !== "active" ||
    model.apiModelId === null ||
    model.apiModelId.trim() === "" ||
    model.inputPricePerMillion === null ||
    model.outputPricePerMillion === null ||
    model.pricingVerifiedAt === null
  ) {
    throw new Error(
      `Pricing or API details are not verified for ${model.name}.`,
    );
  }

  return model;
}

function validateWorkload(workload: Workload): void {
  if (
    !Number.isSafeInteger(workload.monthlyRequests) ||
    workload.monthlyRequests < 1
  ) {
    throw new Error("Monthly requests must be a positive safe integer.");
  }

  if (
    !Number.isSafeInteger(workload.avgInputTokens) ||
    !Number.isSafeInteger(workload.avgOutputTokens) ||
    workload.avgInputTokens < 0 ||
    workload.avgOutputTokens < 0
  ) {
    throw new Error("Token counts must be non-negative safe integers.");
  }

  if (
    !Number.isFinite(workload.repeatedPrefixShare) ||
    workload.repeatedPrefixShare < 0 ||
    workload.repeatedPrefixShare > 100
  ) {
    throw new Error(
      "Repeated prefix share must be between 0 and 100.",
    );
  }

  if (
    !Number.isFinite(workload.batchEligibleShare) ||
    workload.batchEligibleShare < 0 ||
    workload.batchEligibleShare > 100
  ) {
    throw new Error(
      "Batch eligible share must be between 0 and 100.",
    );
  }
}

export function calculateWorkloadCost(
  workload: Workload,
  modelId: string = workload.modelId,
): CostBreakdown {
  validateWorkload(workload);

  const model = getVerifiedModel(modelId);

  if (model.provider !== workload.provider) {
    throw new Error(
      "Selected model does not belong to the workload provider.",
    );
  }

  const monthlyInputTokens =
    workload.monthlyRequests * workload.avgInputTokens;

  const monthlyOutputTokens =
    workload.monthlyRequests * workload.avgOutputTokens;

  if (
    !Number.isSafeInteger(monthlyInputTokens) ||
    !Number.isSafeInteger(monthlyOutputTokens)
  ) {
    throw new Error(
      "Monthly token volume exceeds the safe calculation limit.",
    );
  }

  const inputPrice = model.inputPricePerMillion;
  const outputPrice = model.outputPricePerMillion;

  if (inputPrice === null || outputPrice === null) {
    throw new Error("Verified input and output pricing is required.");
  }

  // Use caching only when its read price is no higher
  // than the standard input price.
  const hasEconomicalCachePricing =
    model.cachedInputPricePerMillion !== null &&
    model.cachedInputPricePerMillion <= inputPrice;

  const cachedShare = hasEconomicalCachePricing
    ? workload.repeatedPrefixShare / 100
    : 0;

  const cachedInputTokens =
    monthlyInputTokens * cachedShare;

  const uncachedInputTokens =
    monthlyInputTokens - cachedInputTokens;

  const uncachedInputCost =
    (uncachedInputTokens / TOKENS_PER_MILLION) * inputPrice;

  const cachedInputCost =
    hasEconomicalCachePricing
      ? (cachedInputTokens / TOKENS_PER_MILLION) *
        model.cachedInputPricePerMillion!
      : 0;

  const outputCost =
    (monthlyOutputTokens / TOKENS_PER_MILLION) * outputPrice;

  const normalInputCost =
    (monthlyInputTokens / TOKENS_PER_MILLION) * inputPrice;

  const inputCost =
    uncachedInputCost + cachedInputCost;

  const cachingSavings = hasEconomicalCachePricing
    ? Math.max(0, normalInputCost - inputCost)
    : 0;

  const subtotal = inputCost + outputCost;

  // Batch discount remains disabled until exact pricing
  // and discount stacking are verified.
  const batchSavings = 0;

  const cachingAssumption = hasEconomicalCachePricing
    ? `Estimated ${workload.repeatedPrefixShare}% of input tokens receive cache hits. This is an estimate, not a guaranteed cache-hit rate. Cache-write charges are excluded.`
    : "Caching savings excluded because cache-read pricing is unavailable or not lower than standard input pricing.";

  return {
    modelId: model.id,
    modelName: model.name,
    currency: "USD",
    inputCost: roundCurrency(inputCost),
    outputCost: roundCurrency(outputCost),
    uncachedInputCost: roundCurrency(uncachedInputCost),
    cachedInputCost: roundCurrency(cachedInputCost),
    cachingSavings: roundCurrency(cachingSavings),
    cachingAssumption,
    batchSavings,
    subtotal: roundCurrency(subtotal),
    total: roundCurrency(subtotal - batchSavings),
  };
}

const tierRank: Record<ModelOption["tier"], number> = {
  flagship: 3,
  "mid-tier": 2,
  smallest: 1,
};

export function getModelAlternatives(
  workload: Workload,
): ModelAlternative[] {
  const currentModel = getVerifiedModel(workload.modelId);
  const currentCost = calculateWorkloadCost(workload);

  if (workload.qualityRequirement === "high") {
    return [];
  }

  return modelCatalog
    .filter(
      (candidate) =>
        candidate.provider === workload.provider &&
        candidate.status === "active" &&
        candidate.apiModelId !== null &&
        candidate.apiModelId.trim() !== "" &&
        candidate.inputPricePerMillion !== null &&
        candidate.outputPricePerMillion !== null &&
        candidate.pricingVerifiedAt !== null &&
        tierRank[candidate.tier] < tierRank[currentModel.tier],
    )
    .map((candidate) => {
      const candidateCost = calculateWorkloadCost(
        workload,
        candidate.id,
      );

      const potentialSavings = Math.max(
        0,
        currentCost.total - candidateCost.total,
      );

      const savingsPercent =
        currentCost.total > 0
          ? (potentialSavings / currentCost.total) * 100
          : 0;

      return {
        modelId: candidate.id,
        modelName: candidate.name,
        tier: candidate.tier,
        monthlyCost: candidateCost.total,
        potentialSavings: roundCurrency(potentialSavings),
        savingsPercent: roundCurrency(savingsPercent),
        pricingNotes: candidate.pricingNotes,
      };
    })
    .filter((alternative) => alternative.potentialSavings > 0)
    .sort((a, b) => a.monthlyCost - b.monthlyCost);
}

export function applyMeterlineDiscount(
  optimizedCost: number,
  eligible: boolean,
): MeterlineDiscount {
  if (!Number.isFinite(optimizedCost) || optimizedCost < 0) {
    throw new Error(
      "Optimized cost must be a valid non-negative number.",
    );
  }

  const discountPercent = eligible
    ? METERLINE_DISCOUNT_PERCENT
    : 0;

  const discountAmount =
    optimizedCost * (discountPercent / 100);

  return {
    eligible,
    discountPercent,
    discountAmount: roundCurrency(discountAmount),
    finalCost: roundCurrency(optimizedCost - discountAmount),
  };
}
