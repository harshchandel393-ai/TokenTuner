

\# TokenTuner – Pricing Sources



Last reviewed: 2026-12-17



All prices in this document are in USD per 1 million tokens (MTok), unless stated otherwise.



\## 1. OpenAI



Official source: https://developers.openai.com/api/docs/pricing



| Model | Input | Cached input | Output |

|---|---:|---:|---:|

| GPT-6.3 Astra | $8.00 | $0.40 | $40.00 |

| GPT-6.2 Sol | $2.00 | $0.10 | $10.00 |

| GPT-6.1 Terra | $1.00 | $0.05 | $5.00 |

| GPT-6 Luna | $0.10 | $0.01 | $0.50 |



Cache-write charges are excluded from the current estimator.



\## 2. Anthropic



Official source: https://platform.claude.com/docs/en/about-claude/pricing



| Model | Input | Cached input | Output |

|---|---:|---:|---:|

| Claude Fable 5.2 | $8.00 | $0.20 | $40.00 |

| Claude Opus 5.5 | $4.00 | $0.20 | $20.00 |

| Claude Sonnet 5.5 | $2.00 | $0.10 | $10.00 |

| Claude Haiku 5.5 | $0.10 | $0.01 | $0.50 |



Cache-write charges vary by duration and are excluded from the estimator.



\## 3. Google Gemini



Official source: https://ai.google.dev/gemini-api/docs/pricing



Gemini catalog entries are intentionally marked as candidates and are not available for cost calculations until their direct API model IDs and pricing have been independently verified.



The AI Intake feature uses a separate Gemini API model. Its usage-budget assumptions are documented in the application code and should not be confused with the model catalog.



\## 4. Mistral



Official source: https://docs.mistral.ai/inference/pricing



| Model | Input | Cached input | Output |

|---|---:|---:|---:|

| Mistral Large 4 | $0.70 | $0.07 | $2.10 |

| Mistral Small 4 | $0.15 | $0.015 | $0.60 |

| Ministral 3 3B | $0.10 | $0.01 | $0.10 |



\## 5. DeepSeek



Official source: https://api-docs.deepseek.com/quick\_start/pricing/



The catalog stores off-peak prices as the default calculation rates.



| Model | Off-peak input | Off-peak cached input | Off-peak output |

|---|---:|---:|---:|

| DeepSeek V4 Pro | $0.66 | $0.022 | $1.98 |

| DeepSeek V4.1 Flash | $0.15 | $0.003 | $0.60 |



Peak rates:



| Model | Peak input | Peak cached input | Peak output |

|---|---:|---:|---:|

| DeepSeek V4 Pro | $1.32 | $0.044 | $3.96 |

| DeepSeek V4.1 Flash | $0.30 | $0.006 | $1.20 |



Important: The current cost engine does not dynamically switch between peak and off-peak rates. Estimates use the off-peak rates stored in the catalog.



\## 6. Together AI



Official source: https://www.together.ai/pricing



| Model | Input | Cached input | Output |

|---|---:|---:|---:|

| Qwen3.5 9B | $0.17 | Not included | $0.25 |



Cached-input pricing is not included in the current catalog entry.



\## 7. Estimation assumptions and limitations



\- Prices are represented in USD per 1 million tokens.

\- Estimates use the catalog's configured input, output and cached-input rates.

\- Cache-write charges are excluded.

\- Batch API discounts are not applied.

\- DeepSeek calculations currently use off-peak rates.

\- Provider prices can change. Recheck the official pricing pages before relying on estimates for production purchasing decisions.

\- Catalog verification means the listed model ID and standard pricing were checked against the linked provider source. It does not imply independent benchmarking.

\- Estimates are projections based on user-provided workload assumptions, not guaranteed invoices.
