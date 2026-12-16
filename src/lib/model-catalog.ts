
import type { providers } from "./workload-schema";

export type Provider = (typeof providers)[number];
export type ModelTier = "flagship" | "mid-tier" | "smallest";

export interface ModelOption {
  // Internal catalog key. Never send this directly to a provider.
  id: string;

  // Actual provider API model ID. Null means not verified.
  apiModelId: string | null;

  name: string;
  provider: Provider;
  tier: ModelTier;

  // Standard/off-peak cache-miss input and output prices.
  inputPricePerMillion: number | null;
  outputPricePerMillion: number | null;

  // Optional provider-specific pricing conditions.
  cachedInputPricePerMillion?: number | null;
  peakInputPricePerMillion?: number | null;
  peakCachedInputPricePerMillion?: number | null;
  peakOutputPricePerMillion?: number | null;

  currency: "USD";
  sourceUrl: string;
  pricingVerifiedAt: string | null;
  status: "active" | "verify";
  pricingNotes?: string;
}

const DATE = "2026-12-16";

const URLS = {
  openai: "https://developers.openai.com/api/docs/models",
  anthropic: "https://platform.claude.com/docs/en/models/overview",
  google: "https://cloud.google.com/model-garden/pricing",
  mistral: "https://docs.mistral.ai/inference/pricing",
  deepseek: "https://api-docs.deepseek.com/quick_start/pricing/",
  together: "https://www.together.ai/pricing",
};

function createModel(
  id: string,
  apiModelId: string | null,
  name: string,
  provider: Provider,
  tier: ModelTier,
  input: number | null,
  output: number | null,
  sourceUrl: string,
  options: {
    cachedInput?: number | null;
    peakInput?: number | null;
    peakCachedInput?: number | null;
    peakOutput?: number | null;
    pricingNotes?: string;
  } = {},
): ModelOption {
  const verified =
    apiModelId !== null && input !== null && output !== null;

  return {
    id,
    apiModelId,
    name,
    provider,
    tier,
    inputPricePerMillion: input,
    outputPricePerMillion: output,
    cachedInputPricePerMillion: options.cachedInput ?? null,
    peakInputPricePerMillion: options.peakInput ?? null,
    peakCachedInputPricePerMillion:
      options.peakCachedInput ?? null,
    peakOutputPricePerMillion: options.peakOutput ?? null,
    currency: "USD",
    sourceUrl,
    pricingVerifiedAt: verified ? DATE : null,
    status: verified ? "active" : "verify",
    pricingNotes: options.pricingNotes,
  };
}

export const modelCatalog: ModelOption[] = [
  // OpenAI
  createModel(
    "openai-astra",
    "gpt-6.3-astra",
    "GPT-6.3 Astra",
    "openai",
    "flagship",
    8,
    40,
    URLS.openai,
  ),
  createModel(
    "openai-sol",
    "gpt-6.2-sol",
    "GPT-6.2 Sol",
    "openai",
    "mid-tier",
    2,
    10,
    URLS.openai,
  ),
  createModel(
    "openai-terra",
    "gpt-6.1-terra",
    "GPT-6.1 Terra",
    "openai",
    "mid-tier",
    1,
    5,
    URLS.openai,
  ),
  createModel(
    "openai-luna",
    "gpt-6-luna",
    "GPT-6 Luna",
    "openai",
    "smallest",
    0.1,
    0.5,
    URLS.openai,
  ),

  // Anthropic
  createModel(
    "anthropic-fable",
    "claude-fable-5-2",
    "Claude Fable 5.2",
    "anthropic",
    "flagship",
    8,
    40,
    URLS.anthropic,
  ),
  createModel(
    "anthropic-opus",
    "claude-opus-5-5",
    "Claude Opus 5.5",
    "anthropic",
    "mid-tier",
    4,
    20,
    URLS.anthropic,
  ),
  createModel(
    "anthropic-sonnet",
    "claude-sonnet-5-5",
    "Claude Sonnet 5.5",
    "anthropic",
    "mid-tier",
    2,
    10,
    URLS.anthropic,
  ),
  createModel(
    "anthropic-haiku",
    "claude-haiku-5-5",
    "Claude Haiku 5.5",
    "anthropic",
    "smallest",
    0.1,
    0.5,
    URLS.anthropic,
    {
      pricingNotes:
        "Starting rates. Higher input-token volumes can have different pricing.",
    },
  ),

  // Google Gemini
  // API IDs are deliberately null until verified against the
  // Gemini API model catalogue. These entries are not calculator-ready.
  createModel(
    "google-gemini-neon-candidate",
    null,
    "Gemini 4 Neon (candidate)",
    "google",
    "flagship",
    null,
    null,
    URLS.google,
    {
      pricingNotes:
        "Google Cloud Model Garden pricing is listed, but the direct Gemini API model ID has not been verified.",
    },
  ),
  createModel(
    "google-gemini-hydrogen-candidate",
    null,
    "Gemini 4 Hydrogen (candidate)",
    "google",
    "mid-tier",
    null,
    null,
    URLS.google,
    {
      pricingNotes:
        "Google Cloud Model Garden pricing is listed, but the direct Gemini API model ID has not been verified.",
    },
  ),
  createModel(
    "google-gemini-carbon-candidate",
    null,
    "Gemini 4 Carbon (candidate)",
    "google",
    "smallest",
    null,
    null,
    URLS.google,
    {
      pricingNotes:
        "Google Cloud Model Garden pricing is listed, but the direct Gemini API model ID has not been verified.",
    },
  ),

  // Mistral
  createModel(
    "mistral-large-4",
    "mistral-large-4-0",
    "Mistral Large 4",
    "mistral",
    "flagship",
    0.7,
    2.1,
    URLS.mistral,
    { cachedInput: 0.07 },
  ),
  createModel(
    "mistral-small-4",
    "mistral-small-2603",
    "Mistral Small 4",
    "mistral",
    "mid-tier",
    0.15,
    0.6,
    URLS.mistral,
    { cachedInput: 0.015 },
  ),
  createModel(
    "ministral-3b",
    "ministral-3b-2512",
    "Ministral 3 3B",
    "mistral",
    "smallest",
    0.1,
    0.1,
    URLS.mistral,
  ),

  // DeepSeek
  createModel(
    "deepseek-v4-pro",
    "deepseek-v4-pro",
    "DeepSeek V4 Pro",
    "deepseek",
    "flagship",
    0.66,
    1.98,
    URLS.deepseek,
    {
      cachedInput: 0.022,
      peakInput: 1.32,
      peakCachedInput: 0.044,
      peakOutput: 3.96,
      pricingNotes:
        "Off-peak rates are the baseline. Peak rates apply Monday-Friday during 01:00-04:00 and 06:00-10:00 UTC, excluding Chinese public holidays.",
    },
  ),
  createModel(
    "deepseek-flash",
    "deepseek-flash",
    "DeepSeek V4.1 Flash",
    "deepseek",
    "smallest",
    0.15,
    0.6,
    URLS.deepseek,
    {
      cachedInput: 0.003,
      peakInput: 0.3,
      peakCachedInput: 0.006,
      peakOutput: 1.2,
      pricingNotes:
        "Off-peak rates are the baseline. Peak rates apply Monday-Friday during 01:00-04:00 and 06:00-10:00 UTC, excluding Chinese public holidays.",
    },
  ),

  // Together AI — hosted open-weight model
  createModel(
    "together-qwen-3-5-9b",
    "Qwen/Qwen3.5-9B",
    "Qwen3.5 9B",
    "together",
    "smallest",
    0.17,
    0.25,
    URLS.together,
  ),
];
