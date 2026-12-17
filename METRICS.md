

\# TokenTuner – Product Metrics



\## 1. Objective



The goal of product measurement is to understand whether developers can successfully estimate their LLM workload costs and find the model comparison experience useful.



No production analytics results are claimed in this document.



\## 2. North Star Metric



\*\*Weekly Successful Workload Analyses\*\*



A successful analysis occurs when a user completes a workload configuration and receives a valid cost estimate.



This metric represents the product's core value rather than simple page visits.



\## 3. Activation Metrics



| Metric | Definition |

|---|---|

| Landing page visits | Number of visits to the landing page |

| Analysis started | User begins configuring a workload |

| Analysis completed | User receives a valid cost estimate |

| Activation rate | Completed analyses / analysis starts |

| AI Intake usage | Number of AI-assisted workload extraction attempts |



\## 4. Engagement Metrics



| Metric | Definition |

|---|---|

| Workloads per session | Number of workloads analyzed in a session |

| Alternative views | Number of times model alternatives are viewed |

| AI Intake edits | Number of AI-generated configurations edited |

| Repeat usage | Users returning to analyze workloads again |



\## 5. Reliability Metrics



| Metric | Definition |

|---|---|

| AI Intake success rate | Valid AI responses / AI Intake attempts |

| Validation failure rate | AI responses rejected by schema validation |

| API error rate | Failed AI Intake requests / total requests |

| Average response time | Time taken to complete an AI Intake request |

| Budget utilization | Estimated daily AI usage budget consumed |



\## 6. Cost Metrics



\- Average Gemini input tokens per request.

\- Average Gemini output tokens per request.

\- Estimated AI Intake cost per successful request.

\- Total daily AI Intake cost estimate.

\- Hosting and database operating expenses.



The AI Intake cost figures should be reconciled with actual provider billing when available.



\## 7. Quality Metrics



\- Percentage of AI-generated fields edited by users.

\- User-reported accuracy of extracted workloads.

\- User satisfaction with model recommendations.

\- Number of incorrect or unavailable model selections.

\- Feedback about cost estimate accuracy.



\## 8. Suggested Measurement Events



Potential event names for future analytics:



\- `workload\_analysis\_started`

\- `workload\_analysis\_completed`

\- `model\_alternatives\_viewed`

\- `ai\_intake\_started`

\- `ai\_intake\_completed`

\- `ai\_intake\_failed`

\- `ai\_generated\_workload\_edited`



These are proposed event names, not confirmation that analytics tracking is implemented.



\## 9. Measurement Principles



\- Do not count page visits as successful product usage.

\- Separate AI-generated assumptions from user-confirmed data.

\- Avoid collecting unnecessary personal information.

\- Do not report fabricated customer or usage metrics.

\- Review reliability and cost alongside engagement.

\- Use real user feedback to guide product improvements.



\## 10. Current Status



The project has implemented workload configuration, deterministic cost calculations, model alternatives and AI Intake.



A production analytics integration has not been established as part of the current implementation.



Actual product metrics should be added only after reliable tracking is implemented.
