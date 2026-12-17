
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

  it("has complete verified tier coverage for OpenAI", () => {
    const expectedTiers: ModelTier[] = [
      "flagship",
      "mid-tier",
      "smallest",
    ];

    const tiers = new Set(
      modelCatalog
        .filter(
          (model) =>
            model.provider === "openai" &&
            model.status === "active",
        )
        .map((model) => model.tier),
    );

    for (const tier of expectedTiers) {
      expect(tiers.has(tier)).toBe(true);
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

  it("keeps unverified models unavailable", () => {
    const unverifiedModels = modelCatalog.filter(
      (model) => model.status === "verify",
    );

    for (const model of unverifiedModels) {
      expect(model.pricingVerifiedAt).toBeNull();
    }
  });

  it("keeps Google candidate models out of active pricing", () => {
    const googleModels = modelCatalog.filter(
      (model) => model.provider === "google",
    );

    expect(googleModels.length).toBeGreaterThan(0);

    for (const model of googleModels) {
      expect(model.status).toBe("verify");
      expect(model.apiModelId).toBeNull();
      expect(model.inputPricePerMillion).toBeNull();
      expect(model.outputPricePerMillion).toBeNull();
    }
  });

  it("does not assign a cached-input price to Mistral Small 4", () => {
    const model = modelCatalog.find(
      (item) => item.id === "mistral-small-4",
    );

    expect(model).toBeDefined();
    expect(model?.cachedInputPricePerMillion).toBeNull();
  });

  it("keeps Haiku unavailable until prompt-length pricing is supported", () => {
    const model = modelCatalog.find(
      (item) => item.id === "anthropic-haiku",
    );

    expect(model).toBeDefined();
    expect(model?.status).toBe("verify");
  });
});
