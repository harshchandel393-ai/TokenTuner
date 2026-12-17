# TokenTuner Test Plan

## Test Setup
- Test runner: Vitest
- Language: TypeScript
- Environment: Node
- Test command: npm test

## Automated Test Summary
| Test Suite | Test Cases |
|---|---:|
| Cost engine | 12 |
| Model catalog | 8 |
| AI intake schema | 7 |
| **Total** | **27** |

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
1. Unique model IDs.
2. Every configured provider is represented.
3. Supported model tiers.
4. Active models have pricing metadata.
5. No negative prices.
6. HTTPS source URLs.
7. OpenAI and Anthropic have all three tiers.
8. Active models have API identifiers.

## AI Intake Validation Tests
1. Valid structured responses are accepted.
2. Unsupported providers are rejected.
3. Invalid monthly request values are rejected.
4. Unsupported inferred fields are rejected.
5. Empty workload responses are rejected.
6. Unexpected response properties are rejected.
7. Empty inference reasons are rejected.

## Manual Verification
AI intake was manually tested using a customer-support chatbot description. Suggestions were generated, reviewed, edited, and successfully validated and saved.

## Static Quality Checks
Run before committing:
- npx tsc --noEmit
- npm run lint
- npm test
- npm run build

## Test Boundaries
- Live Gemini API calls are not part of automated tests.
- Database usage-reservation behavior needs separate integration tests.
- Model pricing and availability require independent verification against official provider sources.
