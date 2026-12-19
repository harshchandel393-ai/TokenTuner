# TokenTuner — Architecture

## 1. Overview

TokenTuner is a Next.js application for estimating LLM workload costs and identifying supported optimization opportunities.

The architecture separates user input, validation, model metadata, deterministic cost calculations and AI-assisted workload extraction.

AI is used to interpret natural-language workload descriptions. It does not calculate final workload costs.

## 2. High-Level Components

### Frontend

- Next.js and React provide the application interface.
- TypeScript provides static type checking.
- Tailwind CSS handles styling.
- Workload configuration is validated before cost analysis.
- Browser storage persists workload configuration locally.

### Validation Layer

Zod schemas validate:

- Workload configuration.
- AI-generated intake responses.
- Provider and model selections.
- Numeric workload assumptions.

AI-generated values are treated as suggestions and remain subject to user review.

### Model Catalog

The model catalog stores:

- Provider.
- Model display name.
- API model identifier, where configured.
- Input token price.
- Output token price.
- Cached-input price, where available.
- Model tier.
- Verification and availability status.

Only eligible active models with verified pricing are used in cost calculations and alternative recommendations.

### Cost Engine

The cost engine performs deterministic calculations using:

- Monthly request volume.
- Average input tokens.
- Average output tokens.
- Input and output pricing.
- Cache assumptions.
- Eligible model alternatives.

The engine does not depend on Gemini or another LLM provider to calculate costs.

## 3. AI Intake Flow

The AI intake endpoint is:

`POST /api/ai-intake`

Processing flow:

1. Validate the incoming request.
2. Enforce input-length constraints.
3. Apply best-effort in-memory IP rate limiting.
4. Check Gemini API configuration.
5. Reserve estimated daily AI budget in PostgreSQL.
6. Send the workload description to Gemini.
7. Handle provider errors and retry only explicit HTTP 429 responses, within the configured attempt limit.
8. Validate provider usage metadata.
9. Reconcile the reservation when valid usage metadata is available.
10. Parse the generated response.
11. Validate the structured result using Zod.
12. Check model selections against the active catalog.
13. Return suggestions for human review.

The current implementation uses a maximum input length of 3,000 characters and a maximum generated output of 512 tokens.

### Provider Failure Handling

Provider failures are handled according to whether the request outcome is known.

| Outcome | Reservation behavior |
|---|---|
| Successful response with valid usage metadata | Reconcile actual estimated usage |
| Definitive provider rejection | Release reservation |
| Explicit HTTP 429 | Retry within the configured limit |
| Network failure | Retain reservation |
| Timeout | Retain reservation |
| HTTP 408 | Retain reservation |
| HTTP 5xx | Retain reservation |

Network failures and certain server responses can leave the actual provider-side outcome uncertain. Releasing the reservation in those cases could undercount usage if the provider processed the request.

Retained reservations can therefore consume daily budget capacity until reviewed or reconciled.

## 4. AI Usage Budgeting

AI usage budgeting is implemented separately from the deterministic workload cost engine.

### Current Application-Level Limits

- Daily estimated budget: $5.
- Reservation per request: $0.02.
- Input limit: 3,000 characters.
- Output limit: 512 tokens.
- Best-effort rate limit: 5 requests per IP per hour.

These are application-side safeguards, not provider-enforced billing limits.

### Reservation Lifecycle

```text
Request received
      |
      v
Reserve estimated budget
      |
      v
Call Gemini API
      |
      +--------------------------+
      |                          |
      v                          v
Successful response        Ambiguous outcome
with valid usage            (network/timeout/408/5xx)
      |                          |
      v                          v
Reconcile reservation       Retain reservation
      |
      v
Store token counts
and estimated cost
```

Definitive failures release their pending reservation.

### Database Models

`AiUsageDaily` stores daily aggregated usage information:

- UTC day.
- Reserved spend.
- Request count.
- Input tokens.
- Output tokens.
- Last update timestamp.

`AiUsageReservation` stores individual request reservations:

- Reservation identifier.
- Associated UTC day.
- Reserved amount.
- Reservation status.
- Input token count.
- Output token count.
- Reconciled estimated cost.
- Creation and update timestamps.

The reservation status tracks whether a request is pending, reconciled or released.

Database transactions and conditional updates protect reservation settlement from duplicate reconciliation or release operations.

## 5. Database

PostgreSQL is accessed through Prisma ORM.

The schema includes:

- `Report`
- `Lead`
- `PriceAlertSubscriber`
- `AiUsageDaily`
- `AiUsageReservation`

Prisma migrations maintain database schema changes.

The AI usage tests mock Prisma operations. Automated tests currently do not constitute live PostgreSQL integration tests.

## 6. Pricing and Model Recommendations

Pricing data is maintained in the model catalog and documented in `PRICING_SOURCES.md`.

The application distinguishes verified active entries from entries that require verification.

Alternative recommendations use configured pricing and model-tier metadata. They are heuristic suggestions, not guaranteed equivalent replacements.

Provider pricing, model identifiers and availability must be rechecked before production use.

## 7. Testing and Quality

The automated suite currently contains 45 tests across five test files:

- Cost-engine tests.
- Model-catalog tests.
- AI-intake schema tests.
- AI usage-budget tests.
- AI-intake API route tests.

Quality checks include:

```bash
npx tsc --noEmit
npm test
npm run lint
npm run build
```

The GitHub Actions workflow runs the project quality checks on pushes and pull requests targeting the configured main branches.

External Gemini billing, live provider behavior and real PostgreSQL integration require separate verification.

## 8. Current Limitations

- IP rate limiting is in-memory and not shared across instances.
- Daily budget values are application-side estimates.
- Ambiguous provider outcomes can leave reservations pending.
- No automated pending-reservation expiry or recovery process is implemented.
- AI intake depends on Gemini availability.
- Pricing and model metadata can become outdated.
- No automatic model routing is implemented.
- Batch discounts and cache-write charges are excluded from current calculations.
- Production billing accuracy has not been established.