
import { describe, expect, it } from "vitest";
import { modelCatalog } from "../model-catalog";
import type { ModelTier } from "../model-catalog";
import { providers } from "../workload-schema";

describe("model catalog", () => {
  it("contains unique model IDs", () => {
    const ids = modelCatalog.map((model) => model.id);

    expect(new Set(ids).size).toBe(ids.length);
  });

  it("contains every configured provider", () => {
    const catalogProviders = new Set(
      modelCatalog.map((model) => model.provider),
    );

    for (const provider of providers) {
      expect(catalogProviders.has(provider)).toBe(true);
    }
  });

  it("uses valid model tiers", () => {
    const validTiers: ModelTier[] = [
      "flagship",
      "mid-tier",
      "smallest",
    ];

    for (const model of modelCatalog) {
      expect(validTiers).toContain(model.tier);
    }
  });

  it("does not allow active models without pricing", () => {
    const activeModels = modelCatalog.filter(
      (model) => model.status === "active",
    );

    for (const model of activeModels) {
      expect(model.inputPricePerMillion).not.toBeNull();
      expect(model.outputPricePerMillion).not.toBeNull();
      expect(model.pricingVerifiedAt).not.toBeNull();
    }
  });

  it("does not contain negative prices", () => {
    for (const model of modelCatalog) {
      if (model.inputPricePerMillion !== null) {
        expect(model.inputPricePerMillion).toBeGreaterThanOrEqual(0);
      }

      if (model.outputPricePerMillion !== null) {
        expect(model.outputPricePerMillion).toBeGreaterThanOrEqual(0);
      }
    }
  });

  it("contains a source URL for every model", () => {
    for (const model of modelCatalog) {
      expect(model.sourceUrl).toMatch(/^https:\/\//);
    }
  });

  it("has all three tiers for providers with verified tier coverage", () => {
    const expectedTiers: ModelTier[] = [
      "flagship",
      "mid-tier",
      "smallest",
    ];

    const providersWithCompleteTiers = [
      "openai",
      "anthropic",
    ] as const;

    for (const provider of providersWithCompleteTiers) {
      const tiers = new Set(
        modelCatalog
          .filter(
            (model) =>
              model.provider === provider &&
              model.status === "active",
          )
          .map((model) => model.tier),
      );

      for (const tier of expectedTiers) {
        expect(tiers.has(tier)).toBe(true);
      }
    }
  });

  it("does not allow active models without a verified API ID", () => {
    const activeModels = modelCatalog.filter(
      (model) => model.status === "active",
    );

    for (const model of activeModels) {
      expect(model.apiModelId).not.toBeNull();
      expect(model.apiModelId?.trim()).toBeTruthy();
    }
  });
});
