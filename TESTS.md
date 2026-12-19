# TokenTuner Test Plan

## Test Setup

- Test runner: Vitest
- Language: TypeScript
- Environment: Node
- Test command: `npm test`

## Automated Test Summary

The current automated test suite contains 45 tests across 5 test files.

| Test Suite | Test Cases |
|---|---:|
| Cost engine | 12 |
| Model catalog | 12 |
| AI intake schema | 7 |
| AI usage budgeting | 10 |
| AI intake API route | 4 |
| **Total** | **45** |

## Cost Engine Tests

1. Input and output token cost calculations.
2. Cached and uncached input cost calculations.
3. No caching savings without cache pricing.
4. No negative caching savings when cached pricing is higher.
5. Lower-tier model alternatives.
6. No downgrade suggestions for high-quality workloads.
7. Rejects models from another provider.
8. Rejects models without verified pricing or API details.
9. Meterline discount for eligible and ineligible workloads.
10. No batch savings without verified pricing.
11. Rejects invalid optimized costs.
12. Rejects negative token counts.

## Model Catalog Tests

The tests cover:

1. Unique model IDs.
2. Provider representation.
3. Supported model tiers.
4. Active models having pricing metadata.
5. No negative prices.
6. HTTPS pricing source URLs.
7. Expected provider tier coverage.
8. Active models having API identifiers.
9. Catalog integrity and availability constraints.

## AI Intake Validation Tests

1. Valid structured responses are accepted.
2. Unsupported providers are rejected.
3. Invalid monthly request values are rejected.
4. Unsupported inferred fields are rejected.
5. Empty workload responses are rejected.
6. Unexpected response properties are rejected.
7. Empty inference reasons are rejected.

## AI Usage Budget Tests

1. UTC daily boundary calculation.
2. Creates a reservation when budget is available.
3. Rejects a reservation when the daily budget is exhausted.
4. Reconciles token usage and estimated cost.
5. Does not reconcile an already settled reservation again.
6. Rejects negative token counts.
7. Rejects fractional token counts.
8. Rejects unsafe integer token counts.
9. Releases an unsettled reservation.
10. Does not release an already settled reservation again.

These tests mock the Prisma client. They verify application logic and transaction interactions, not actual PostgreSQL integration.

## AI Intake API Route Tests

1. Network failure returns an error and retains the reservation because provider processing may be unknown.
2. Request timeout returns an error and retains the reservation.
3. HTTP 503 is treated as an ambiguous provider outcome and is not retried.
4. HTTP 429 is retried; a successful response is reconciled using provider usage metadata.

The API route tests mock external provider requests and database usage functions. They do not make live Gemini API calls.

## Manual Verification

AI intake was manually tested using a customer-support chatbot description. Suggestions were generated, reviewed, edited, and successfully validated and saved.

## Static Quality Checks

Run these commands before committing:

```bash
npx tsc --noEmit
npm run lint
npm test
npm run build
```

## Test Boundaries

- Live Gemini API calls are not part of automated tests.
- AI usage tests use mocked Prisma operations; actual PostgreSQL integration tests remain future work.
- API route tests mock provider requests and usage-budget operations.
- Model pricing and availability require independent verification against official provider sources.
- A passing automated test suite does not guarantee production provider billing accuracy or deployment reliability.
