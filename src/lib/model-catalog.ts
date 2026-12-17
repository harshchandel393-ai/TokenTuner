
import type { providers } from "./workload-schema";

export type Provider = (typeof providers)[number];
export type ModelTier = "flagship" | "mid-tier" | "smallest";

export interface ModelOption {
  id: string;
  apiModelId: string | null;
  name: string;
  provider: Provider;
  tier: ModelTier;
  inputPricePerMillion: number | null;
  outputPricePerMillion: number | null;
  cachedInputPricePerMillion: number | null;
  peakInputPricePerMillion: number | null;
  peakCachedInputPricePerMillion: number | null;
  peakOutputPricePerMillion: number | null;
  currency: "USD";
  sourceUrl: string;
  pricingVerifiedAt: string | null;
  status: "active" | "verify";
  pricingNotes?: string;
}

const DATE = "2026-12-18";

const URLS = {
  openai: "https://developers.openai.com/api/docs/pricing",
  anthropic: "https://platform.claude.com/docs/en/about-claude/pricing",
  google: "https://ai.google.dev/gemini-api/docs/pricing",
  mistral: "https://docs.mistral.ai/inference/pricing",
  deepseek: "https://api-docs.deepseek.com/quick_start/pricing/",
  together: "https://www.together.ai/models/qwen3-5-9b",
};

interface ModelOptions {
  verified?: boolean;
  cachedInput?: number | null;
  peakInput?: number | null;
  peakCachedInput?: number | null;
  peakOutput?: number | null;
  pricingNotes?: string;
}

function createModel(
  id: string,
  apiModelId: string | null,
  name: string,
  provider: Provider,
  tier: ModelTier,
  input: number | null,
  output: number | null,
  sourceUrl: string,
  options: ModelOptions = {},
): ModelOption {
  const verified =
    options.verified === true &&
    apiModelId !== null &&
    apiModelId.trim().length > 0 &&
    input !== null &&
    output !== null;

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
  // OpenAI — Standard, short-context pricing.
  createModel(
    "openai-astra",
    "gpt-6.3-astra",
    "GPT-6.3 Astra",
    "openai",
    "flagship",
    8,
    40,
    URLS.openai,
    {
      verified: true,
      cachedInput: 0.4,
      pricingNotes:
        "Standard short-context rates per 1M tokens. Cached input is $0.40. Cache-write charges are excluded. Requests above 272K input tokens use different long-context rates.",
    },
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
    {
      verified: true,
      cachedInput: 0.1,
      pricingNotes:
        "Standard short-context rates per 1M tokens. Cached input is $0.10. Cache-write charges are excluded. Requests above 272K input tokens use different long-context rates.",
    },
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
    {
      verified: true,
      cachedInput: 0.05,
      pricingNotes:
        "Standard short-context rates per 1M tokens. Cached input is $0.05. Cache-write charges are excluded. Requests above 272K input tokens use different long-context rates.",
    },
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
    {
      verified: true,
      cachedInput: 0.01,
      pricingNotes:
        "Standard short-context rates per 1M tokens. Cached input is $0.01. Cache-write charges are excluded. Requests above 272K input tokens use different long-context rates.",
    },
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
    {
      verified: true,
      cachedInput: 0.2,
      pricingNotes:
        "Base input/output rates: $8/$40 per MTok. Cache reads: $0.20/MTok. Cache-write charges depend on duration and are excluded.",
    },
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
    {
      verified: true,
      cachedInput: 0.2,
      pricingNotes:
        "Base input/output rates: $4/$20 per MTok. Cache reads: $0.20/MTok. Cache-write charges depend on duration and are excluded.",
    },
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
    {
      verified: true,
      cachedInput: 0.1,
      pricingNotes:
        "Base input/output rates: $2/$10 per MTok. Cache reads: $0.10/MTok. Cache-write charges depend on duration and are excluded.",
    },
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
      verified: false,
      cachedInput: 0.01,
      pricingNotes:
        "IMPORTANT: These base rates apply only to prompts up to 100K tokens. Above 100K tokens, input is $0.50/MTok, output is $2.50/MTok, and cache reads are $0.05/MTok. Kept in verify status until the cost engine supports this threshold.",
    },
  ),

  // Google Gemini
  // Candidates are intentionally unavailable until exact API IDs
  // and their pricing are independently verified.
  createModel(
    "google-gemini-neon-candidate",
    null,
    "Gemini flagship (candidate)",
    "google",
    "flagship",
    null,
    null,
    URLS.google,
    {
      pricingNotes:
        "Candidate only. Exact API model ID and pricing have not been verified. Not available for cost calculations.",
    },
  ),
  createModel(
    "google-gemini-hydrogen-candidate",
    null,
    "Gemini mid-tier (candidate)",
    "google",
    "mid-tier",
    null,
    null,
    URLS.google,
    {
      pricingNotes:
        "Candidate only. Exact API model ID and pricing have not been verified. Not available for cost calculations.",
    },
  ),
  createModel(
    "google-gemini-carbon-candidate",
    null,
    "Gemini smallest (candidate)",
    "google",
    "smallest",
    null,
    null,
    URLS.google,
    {
      pricingNotes:
        "Candidate only. Exact API model ID and pricing have not been verified. Not available for cost calculations.",
    },
  ),

  // Mistral
  // Base prices are documented, but these entries remain in verify
  // until the exact API identifiers are confirmed against model docs.
  createModel(
    "mistral-large-4",
    "mistral-large-4",
    "Mistral Large 4",
    "mistral",
    "flagship",
    0.7,
    2.1,
    URLS.mistral,
    {
      verified: false,
      cachedInput: 0.07,
      pricingNotes:
        "Official listed base rates: $0.70 input and $2.10 output per MTok; cached input $0.07. Exact API model ID still requires independent verification.",
    },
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
    {
      verified: false,
      cachedInput: null,
      pricingNotes:
        "Official listed base rates: $0.15 input and $0.60 output per MTok. Official pricing page currently shows no cached-input rate. Exact API model ID requires independent verification.",
    },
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
    {
      verified: false,
      cachedInput: null,
      pricingNotes:
        "Official listed base rates: $0.10 input and $0.10 output per MTok. No cached-input rate listed. Exact API model ID requires independent verification.",
    },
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
      verified: true,
      cachedInput: 0.022,
      peakInput: 1.32,
      peakCachedInput: 0.044,
      peakOutput: 3.96,
      pricingNotes:
        "Off-peak: input $0.66, cached input $0.022, output $1.98 per MTok. Peak: input $1.32, cached input $0.044, output $3.96. Actual billing depends on provider peak/off-peak schedule.",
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
      verified: true,
      cachedInput: 0.003,
      peakInput: 0.3,
      peakCachedInput: 0.006,
      peakOutput: 1.2,
      pricingNotes:
        "Off-peak: input $0.15, cached input $0.003, output $0.60 per MTok. Peak: input $0.30, cached input $0.006, output $1.20. Actual billing depends on provider peak/off-peak schedule.",
    },
  ),

  // Together AI
  createModel(
    "together-qwen-3-5-9b",
    "Qwen/Qwen3.5-9B",
    "Qwen3.5 9B",
    "together",
    "smallest",
    0.17,
    0.25,
    URLS.together,
    {
      verified: true,
      pricingNotes:
        "Together AI listed input at $0.17/MTok and output at $0.25/MTok. Cached-input pricing is not listed in the model page.",
    },
  ),
];

export const activeModels = modelCatalog.filter(
  (model) => model.status === "active",
);

export function getActiveModelsForProvider(provider: Provider) {
  return activeModels.filter(
    (model) => model.provider === provider,
  );
}
