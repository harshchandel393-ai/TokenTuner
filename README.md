# TokenTuner — LLM Cost Intelligence

TokenTuner helps teams understand and optimize their Large Language Model (LLM) API spending. Configure AI workloads manually or describe them in plain English using AI-powered intake, then analyze estimated costs and supported optimization opportunities.

## Features

- **Multi-provider workload configuration:** Configure workloads across OpenAI, Anthropic, Google, Mistral, DeepSeek, and Together.
- **AI-powered intake:** Convert plain-English descriptions into structured workload suggestions using Google Gemini.
- **Human review:** Review, edit, and validate AI-inferred fields before saving workloads.
- **Model catalog:** Organize model options by provider, pricing metadata, availability, and model tier.
- **Cost engine:** Calculate estimated monthly input and output token costs deterministically.
- **Caching estimates:** Estimate potential savings using configured cached-input pricing and user-provided cache assumptions.
- **Model alternatives:** Identify cheaper, lower-tier alternatives from the same provider when applicable.
- **Meterline discount helper:** Apply a separate 20% discount calculation for eligible optimized costs.
- **Local persistence:** Save workload configuration in the browser without requiring an account.

> Batch savings and automatic model routing are not currently included in the calculated optimization results.

## Tech Stack

- Next.js
- React
- TypeScript
- Tailwind CSS
- Prisma ORM
- PostgreSQL
- Zod
- Vitest
- Google Gemini API

## Getting Started

### Prerequisites

- Node.js 22 or compatible version
- npm
- PostgreSQL
- Google Gemini API key (required for AI-powered intake)

### Installation

```bash
git clone https://github.com/harshchandel393-ai/TokenTuner.git
cd TokenTuner
npm install
```

### Environment Variables

Create a `.env` file in the project root:

```env
DATABASE_URL="postgresql://USER:PASSWORD@localhost:5432/tokentuner_db"
GEMINI_API_KEY="your-gemini-api-key"
```

Replace the database credentials with your local PostgreSQL configuration.

Keep `.env` private. Never commit API keys or database credentials.

### Database Setup

Generate the Prisma client and apply migrations:

```bash
npx prisma generate
npx prisma migrate deploy
```

Ensure PostgreSQL is running and the configured database exists before applying migrations.

### Run Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Testing

Run the automated test suite:

```bash
npm test
```

Run lint:

```bash
npm run lint
```

Run TypeScript checks:

```bash
npx tsc --noEmit
```

The current automated suite covers:

- Cost-engine calculations and validation.
- Model-catalog integrity.
- AI-intake response-schema validation.

## AI Intake and Validation

The `POST /api/ai-intake` endpoint converts natural-language workload descriptions into structured suggestions.

The application:

1. Validates the incoming description.
2. Sends the description to the Gemini API.
3. Parses the structured response.
4. Validates the response using Zod.
5. Checks selected models against the active model catalog.
6. Returns suggestions for user review.

AI-generated values are not automatically approved. Users can edit suggestions before validating and saving workloads.

AI is used for workload extraction, not cost calculations. Cost calculations remain deterministic in the application.

### AI Usage Safeguards

The application tracks estimated daily AI usage in PostgreSQL and applies request reservations and best-effort per-instance IP rate limiting.

These are application-level safeguards, not guaranteed provider-side spending limits. The rate limiter is not shared across multiple server instances.

## Cost Calculation Assumptions

- Costs are estimates based on configured model pricing and workload assumptions.
- Input and output token usage are calculated separately.
- Caching estimates depend on configured cached-input pricing and the assumed repeated-prefix share.
- Cache-write charges are not currently included.
- Batch savings are disabled until pricing and discount assumptions are verified.
- Model alternatives are heuristic suggestions based on provider, tier, and estimated cost.
- Meterline discount calculations are separate from the underlying workload cost calculation.

## Project Structure

```text
src/
  app/
    api/
      ai-intake/
  components/
  lib/
    __tests__/
    ai-intake-schema.ts
    ai-usage.ts
    cost-engine.ts
    model-catalog.ts
    workload-schema.ts
prisma/
  migrations/
  schema.prisma
```

## Important Notes

- Review AI-generated workload values before using them.
- Model availability, identifiers, and pricing can change.
- Verify provider documentation before relying on pricing data in production.
- Unverified catalog entries are not eligible for cost calculations.
- AI usage budgets and rate limits are application-level estimates and safeguards.
- Do not treat estimated savings as guaranteed savings.

## License

This project is developed as an internship assignment. Licensing terms have not yet been specified.
