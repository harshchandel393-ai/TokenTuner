# TokenTuner – Unit Economics

## 1. Overview

TokenTuner is currently designed as a free-to-use LLM cost intelligence tool.

Its primary variable API cost comes from AI Intake, which uses the Gemini API to convert natural-language workload descriptions into structured data.

The core cost calculator uses deterministic calculations and does not require an LLM API call.

## 2. Current Cost Components

| Component | Current implementation |
|---|---|
| Workload cost calculation | Local deterministic calculation |
| Model catalog | Static application data |
| AI workload extraction | Gemini API |
| Database | PostgreSQL |
| Hosting | Deployment-provider dependent |
| Authentication | Not required for initial use |

Actual hosting and database expenses depend on the deployment configuration and usage.

## 3. AI Intake Cost Assumptions

The AI Intake budget implementation currently uses:

- Estimated input price: $0.75 per million tokens.
- Estimated output price: $3.75 per million tokens.
- Maximum output tokens: 512.
- Per-request budget reservation: $0.02.
- Application-side daily budget: $5.00.

These are application-side budgeting assumptions, not confirmed provider invoices or guaranteed spending limits.

The actual Gemini API charge may differ based on the model's current pricing and usage. These estimates should be reviewed against the configured model's actual provider pricing before production use.

## 4. Budget Protection

The application implements:

- Database-backed daily budget reservations.
- Usage reconciliation using provider-reported token metadata.
- Release of unsettled reservations after definitive request failures.
- Retention of reservations when provider outcomes are ambiguous, including network failures, timeouts and HTTP 408 or 5xx responses.
- Best-effort rate limiting of five requests per IP per hour.

Ambiguous outcomes are retained because the provider may have processed a request even when the application did not receive a successful response.

Retained reservations can continue consuming available budget capacity until they are reviewed or reconciled.

The daily budget is an application-level control. It is not a hard spending cap enforced by Google.

## 5. Marginal Cost of Core Analysis

The deterministic cost engine calculates estimated AI workload costs using catalog pricing.

It does not call an external AI API for every calculation.

Therefore, normal workload analysis does not create an additional Gemini API charge.

AI Intake is an optional feature and has a separate API usage cost.

## 6. Future Monetization Hypothesis

Potential future revenue models:

| Plan | Possible offering |
|---|---|
| Free | Basic workload analysis and model comparison |
| Pro | Saved workload history and advanced reports |
| Team | Shared workspaces and collaboration |

These are hypotheses only. Paid subscriptions and billing are not currently implemented.

## 7. Important Risks

- Gemini API prices may change.
- Actual usage can exceed estimates.
- Ambiguous provider outcomes can leave budget reservations pending.
- Hosting and database expenses depend on traffic.
- In-memory rate limiting is not sufficient for robust multi-instance production enforcement.
- Application-side budget reservations do not guarantee a provider-level spending cap.
- Users may not be willing to pay for cost-planning tools without additional value.

## 8. Metrics to Track

Future measurements should include:

- AI Intake requests per day.
- Average Gemini input and output tokens per request.
- Average AI Intake cost per successful request.
- Total daily AI Intake cost estimate.
- Number and age of pending usage reservations.
- Total hosting and database expenses.
- Cost per active user.
- Free-to-paid conversion, if monetization is introduced.
- Retention and repeat usage.

The AI Intake cost figures should be reconciled with actual provider billing when available.

No actual revenue, customer acquisition cost, profit margin or conversion figures are claimed because these have not yet been measured.

## 9. Conclusion

TokenTuner currently prioritizes product validation and transparent cost estimation over monetization.

The next step is to collect real usage data, measure operating expenses and validate whether developers find enough ongoing value to support a paid offering.