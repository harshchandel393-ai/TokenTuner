

\# TokenTuner – Model Tier Classification



\## Purpose



TokenTuner groups models into three tiers to make cost comparisons easier.



These tiers are product-level classifications. They are not official provider rankings or standardized benchmark results.



\## 1. Flagship



Flagship models represent the higher-cost, premium category in the current catalog.



Typical use cases:

\- Complex reasoning

\- Challenging coding tasks

\- High-quality content generation

\- Workloads where output quality is a priority



Examples:

\- GPT-6.3 Astra

\- Claude Fable 5.2

\- Mistral Large 4

\- DeepSeek V4 Pro



\## 2. Mid-tier



Mid-tier models represent the middle-cost category.



Typical use cases:

\- General-purpose chat

\- Everyday coding assistance

\- Summarization

\- Structured extraction

\- Balanced workloads



Examples:

\- GPT-6.2 Sol

\- GPT-6.1 Terra

\- Claude Opus 5.5

\- Claude Sonnet 5.5

\- Mistral Small 4



\## 3. Smallest



Smallest models represent the lower-cost category in the current catalog.



Typical use cases:

\- Classification

\- Simple extraction

\- Short summaries

\- High-volume, relatively straightforward requests



Examples:

\- GPT-6 Luna

\- Claude Haiku 5.5

\- Ministral 3 3B

\- DeepSeek V4.1 Flash

\- Qwen3.5 9B



\## 4. How recommendations work



TokenTuner uses the following rules:



1\. Only active models with verified catalog pricing are considered.

2\. Alternatives are restricted to the same provider.

3\. Only models in a lower-cost tier are considered as alternatives.

4\. Alternatives must produce a positive estimated cost saving.

5\. High-quality requirements do not receive automatic lower-tier alternatives.



\## 5. Important limitations



\- Tier labels are heuristics, not official provider classifications.

\- A lower-cost model is not automatically equivalent in quality to a flagship model.

\- The current system does not run independent quality benchmarks.

\- Recommendations are based on estimated cost, not measured task accuracy.

\- Users should evaluate quality and latency before switching production workloads.

\- Google Gemini candidate entries remain excluded until model IDs and pricing are verified.



\## 6. Future improvements



Potential improvements include:

\- Benchmark-based quality comparisons

\- Latency measurements

\- Task-specific model evaluations

\- User feedback on recommendation quality

\- Dynamic pricing updates from official provider sources
