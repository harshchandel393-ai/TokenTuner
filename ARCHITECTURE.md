# TokenTuner Architecture

## 1. System Overview

TokenTuner is a workload-based LLM cost intelligence application. Users configure AI workloads manually or submit natural-language descriptions for AI-assisted workload extraction.

The application separates AI-assisted data extraction from deterministic cost calculations.

## 2. Main Components

### Frontend
- Next.js App Router and React.
- TypeScript and Tailwind CSS.
- Workload configuration and validation UI.
- AI suggestion review and editing flow.
- Browser-based workload persistence.

### Validation
- Zod schemas define supported providers, task types, quality requirements, and workload fields.
- AI responses are validated independently before being returned to the frontend.
- Invalid providers, models, numeric values, and unexpected properties are rejected.

### Model Catalog
`src/lib/model-catalog.ts` contains:
- Internal model IDs.
- Provider and model tier.
- API model identifiers.
- Input and output prices per million tokens.
- Optional cached-input pricing.
- Pricing source URLs.
- Verification dates and availability status.

Only active models with verified pricing and API identifiers are eligible for cost calculations. Unverified catalog entries remain unavailable.

### Cost Engine
`src/lib/cost-engine.ts` performs deterministic calculations.

For each workload:

1. Calculate monthly input tokens.
2. Calculate monthly output tokens.
3. Split input tokens into cached and uncached portions when economical cache pricing is available.
4. Calculate input and output costs.
5. Calculate estimated caching savings.
6. Return a rounded USD cost breakdown.

Batch savings are currently disabled because exact pricing and discount-stacking assumptions have not been verified.

Model alternatives are restricted to cheaper, lower-tier models from the same provider. High-quality workloads do not receive automatic downgrade suggestions.

Meterline eligibility is handled by a separate helper applying a 20% discount when explicitly marked eligible.

## 3. AI Intake Flow

Endpoint: `POST /api/ai-intake`

1. Validate request size and JSON.
2. Validate the description length (10–3,000 characters).
3. Apply a best-effort per-instance IP rate limit.
4. Check that `GEMINI_API_KEY` is configured.
5. Reserve estimated daily AI budget.
6. Send the description to the Gemini API.
7. Retry selected transient provider failures, with a timeout per attempt.
8. Reconcile estimated usage when valid provider token metadata is available.
9. Parse the generated JSON.
10. Validate the result against `aiIntakeResponseSchema`.
11. Verify each selected model against the active catalog.
12. Return structured suggestions to the frontend.

The AI output is not trusted directly. It must pass schema and catalog validation.

### Human Review

AI suggestions are not automatically treated as approved workloads. Users can inspect and edit generated values before validating and saving their workload configuration.

Manual workload entry remains available if AI intake is unavailable.

## 4. AI Usage Budget Safeguards

`src/lib/ai-usage.ts` tracks daily AI usage in PostgreSQL through the `AiUsageDaily` model.

Current application-level settings:
- Estimated daily budget: $5.
- Per-request reservation: $0.02.
- Maximum description length: 3,000 characters.
- Maximum generated output tokens: 512.
- Maximum requests per IP: 5 per hour, in the current process.

Reservations are reconciled against provider-reported token usage when available. Failed requests release unsettled reservations.

### Limitations

- The budget is based on estimated token prices and is not a guaranteed provider-side billing cap.
- Pricing estimates must be kept aligned with the actual Gemini model and current provider pricing.
- In-memory rate limits are not shared across multiple server instances.
- Provider retries and missing usage metadata can affect cost estimates.
- Production deployment should use shared rate limiting and provider-side spending controls.

## 5. Database

PostgreSQL is accessed through Prisma.

Current models:

- `Report`: Stores public report data, workload inputs, calculated results, and savings.
- `Lead`: Stores lead contact details and optional report association.
- `PriceAlertSubscriber`: Stores unique price-alert email subscribers.
- `AiUsageDaily`: Tracks daily AI requests, token usage, and estimated reserved spend.

Prisma schema: `prisma/schema.prisma`

## 6. Testing

Vitest covers:
- Cost-engine calculations and validation.
- Model catalog integrity.
- AI intake response-schema validation.

TypeScript and ESLint provide additional static checks.

## 7. Key Design Decisions

- AI extracts workload data; application code calculates costs.
- Unverified models cannot enter cost calculations.
- AI-generated values are reviewed by the user.
- Manual configuration remains available.
- Optimization assumptions are exposed rather than silently guaranteed.
- Provider pricing and model availability require periodic verification.

## 8. Known Implementation Boundaries

- Batch optimization is not yet included in calculated savings.
- Cache-write charges are excluded from caching estimates.
- Cache-hit percentages are user-provided assumptions, not measured guarantees.
- Production-grade distributed rate limiting is not implemented.
- AI daily budget controls are application estimates rather than hard provider billing limits.
