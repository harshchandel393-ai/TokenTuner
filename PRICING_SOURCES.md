# TokenTuner — Model Tiers

## Purpose

This document describes the internal model-tier classification used by TokenTuner to organize models and identify potential lower-cost alternatives.

These tiers are application-level classifications. They are not official provider rankings or guarantees of equivalent model quality.

## Tier Definitions

### Flagship

Models classified for demanding workloads where higher capability is generally prioritized.

- OpenAI GPT-6.3 Astra
- Anthropic Claude Fable 5.2
- Mistral Large 4
- DeepSeek V4 Pro

### Mid-Tier

Models classified for general-purpose workloads where cost and capability are balanced.

- OpenAI GPT-6.2 Sol
- OpenAI GPT-6.1 Terra
- Anthropic Claude Opus 5.5
- Anthropic Claude Sonnet 5.5
- Mistral Small 4

### Smallest / Cost-Focused

Models classified for workloads where lower estimated API cost is a priority.

- OpenAI GPT-6 Luna
- Anthropic Claude Haiku 5.5
- Mistral Ministral 3 3B
- DeepSeek V4.1 Flash
- Together Qwen3.5 9B

## Catalog Eligibility

A model's tier classification does not automatically make it eligible for cost calculations.

The current catalog distinguishes between:

- **Active and verified:** Eligible for calculations and recommendations.
- **Verify:** Pricing or model identifier requires further confirmation; excluded from active calculations.
- **Candidate:** Not yet sufficiently verified for active recommendations.

Current entries requiring verification include:

- Anthropic Claude Haiku 5.5, due to pricing variations for prompts above 100K tokens.
- Mistral Large 4, Mistral Small 4 and Ministral 3 3B, pending confirmation of exact API identifiers and pricing configuration.
- Google model candidates, which are not currently active for cost calculations.

Refer to `MODEL_TIERS.md` alongside the actual catalog in `src/lib/model-catalog.ts`. The catalog's verification and availability fields are authoritative for application behavior.

## Recommendation Rules

TokenTuner's alternative-model recommendations follow these rules:

1. Consider only active models with verified pricing.
2. Prefer alternatives from the same provider.
3. Require a positive estimated cost reduction.
4. Use the internal tier classification as a heuristic.
5. Avoid suggesting a lower-tier alternative when the configured quality requirement would be violated.
6. Present alternatives as suggestions for user evaluation, not guaranteed replacements.

## Limitations

- Tier classifications are heuristic and maintained by the project.
- Model quality cannot be established from price or tier alone.
- Provider model names, identifiers, availability and pricing can change.
- No live benchmark or independent quality-equivalence test is currently performed by the recommendation engine.
- Unverified models must not be treated as eligible merely because they appear in this document.

Pricing references and verification notes are maintained in `PRICING_SOURCES.md`.