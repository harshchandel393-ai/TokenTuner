# TokenTuner – Project Retrospective

## 1. What Did I Build?

TokenTuner is an LLM Cost Intelligence application designed to help developers estimate the monthly cost of their AI workloads and compare eligible model alternatives.

The project includes workload configuration, a multi-provider model catalog, deterministic cost calculations, caching assumptions, model alternatives and an AI-assisted workload intake feature.

I also implemented input validation, database-backed AI usage budgeting, request limits and automated tests.

One important learning was that an application like this needs more than a pricing table. It needs a consistent cost calculation process, clear assumptions and safeguards against invalid inputs.

The project also includes architecture documentation, pricing references, model tier explanations, a test plan and a GitHub Actions CI workflow.

Production analytics, verified customer feedback and complete deployment validation remain separate tasks rather than completed achievements.

## 2. What Went Well?

One positive part of the project was building the core cost calculation logic separately from the AI functionality.

This separation means cost estimates are calculated deterministically using workload inputs and catalog prices. The AI feature helps extract workload information, but it does not independently decide the final calculated cost.

I also added schema validation and model catalog checks to reduce the possibility of invalid AI-generated configurations entering the application.

Testing helped identify issues during development. The automated suite now contains 45 tests across five test files, covering the cost engine, model catalog, AI intake schema, AI usage budgeting and AI intake API route behavior.

Another useful improvement was strengthening AI usage-budget handling. Provider outcomes that may be ambiguous, such as network failures, timeouts and HTTP 408 or 5xx responses, are treated differently from definitive failures. Their reservations are retained because the provider may have processed the request.

I also documented limitations explicitly. For example, batch savings are not currently applied, cache-write costs are excluded, and model tiers are heuristic categories rather than benchmark-based rankings.

These decisions made the project's current capabilities easier to understand and reduced the risk of presenting unsupported claims.

## 3. What Were the Biggest Challenges?

One of the main challenges was managing model pricing across multiple providers. Pricing structures are not always directly comparable because providers can have different input, output and cached-token rates.

Another challenge was designing the AI Intake feature safely. AI-generated output cannot be treated as trusted application data. I needed schema validation, catalog checks, request limits and usage budgeting before accepting an extracted workload.

Handling uncertain provider outcomes was another reliability challenge. Releasing a reservation after a network failure or timeout could incorrectly assume that the provider did not process the request.

The project also uses Prisma 7 with a PostgreSQL adapter, which required understanding the newer configuration and generated-client setup.

A remaining challenge is keeping model information and prices accurate over time. Pricing references need periodic review, and models whose information is not sufficiently verified should not be presented as fully active.

## 4. What Would I Do Differently?

If I started the project again, I would establish a more detailed pricing verification process before adding a large number of models.

I would also define a clearer distinction between verified model information, candidate models and assumptions from the beginning.

I would introduce integration tests earlier for database-backed AI usage reservations and budget reconciliation. Current automated tests mock Prisma operations, so they do not replace integration tests against an actual PostgreSQL database.

I would also plan deployment verification and production monitoring earlier rather than treating them as final steps.

Finally, I would speak with developers who regularly use LLM APIs before deciding which features deserve the highest priority. This would help distinguish actual user problems from assumptions made during development.

## 5. What Are the Next Steps?

The next priority is to complete a full application review and verify the complete user journey, from workload configuration to cost estimation and model comparison.

I also need to verify deployment, environment variables, database connectivity and the GitHub Actions workflow in the actual hosted environment.

Pricing and model availability should be reviewed against official provider documentation before presenting the catalog as production-ready.

For reliability, I would add PostgreSQL integration tests for AI usage reservations, reconciliation and failure handling. Production-grade distributed rate limiting and analytics are also future improvements.

On the product side, I plan to collect genuine feedback from developers who work with LLM APIs. Their feedback can help validate whether TokenTuner solves a meaningful problem and which improvements matter most.

The overall lesson from this project is that useful AI products need reliable software engineering, transparent assumptions, validation and real user feedback—not just an AI API integration.