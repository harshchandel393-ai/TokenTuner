"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";

import {
  modelCatalog,
  type Provider,
} from "@/lib/model-catalog";

import {
  providers,
  taskTypes,
  qualityRequirements,
  workloadListSchema,
  type Workload,
} from "@/lib/workload-schema";

import {
  aiIntakeResponseSchema,
  type AiIntakeItem,
} from "@/lib/ai-intake-schema";

import {
  calculateWorkloadCost,
  getModelAlternatives,
  type CostBreakdown,
  type ModelAlternative,
} from "@/lib/cost-engine";

const STORAGE_KEY = "tokentuner-workloads";

const activeModels = modelCatalog.filter(
  (model) => model.status === "active",
);

interface WorkloadAnalysis {
  workload: Workload;
  breakdown: CostBreakdown;
  alternatives: ModelAlternative[];
}

function createWorkload(): Workload {
  const provider: Provider = "openai";

  const defaultModel =
    activeModels.find((model) => model.provider === provider) ??
    activeModels[0];

  if (!defaultModel) {
    throw new Error("No active models are available.");
  }

  return {
    name: "Workload 1",
    provider,
    modelId: defaultModel.id,
    monthlyRequests: 10000,
    avgInputTokens: 1000,
    avgOutputTokens: 500,
    taskType: "chat",
    qualityRequirement: "balanced",
    repeatedPrefixShare: 0,
    batchEligibleShare: 0,
  };
}

const providerLabels: Record<Provider, string> = {
  openai: "OpenAI",
  anthropic: "Anthropic",
  google: "Google",
  mistral: "Mistral",
  deepseek: "DeepSeek",
  together: "Together AI",
};

const qualityLabels: Record<Workload["qualityRequirement"], string> = {
  budget: "Budget",
  balanced: "Balanced",
  high: "High",
};

function titleCase(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

const currencyFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function formatCurrency(value: number): string {
  return currencyFormatter.format(value);
}

function formatNumber(value: number): string {
  return value.toLocaleString("en-US");
}

function scrollToSection(id: string) {
  const target = document.getElementById(id);

  if (!target) {
    return;
  }

  const reduceMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;

  target.scrollIntoView({
    behavior: reduceMotion ? "auto" : "smooth",
    block: "start",
  });
}

function CheckIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      className="h-4 w-4 shrink-0"
    >
      <path
        d="M20 6 9 17l-5-5"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function AlertIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      className="h-4 w-4 shrink-0"
    >
      <circle cx="12" cy="12" r="9" strokeWidth="1.75" />
      <path
        d="M12 8v5m0 3h.01"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  );
}

function InfoIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      className="h-4 w-4 shrink-0"
    >
      <circle cx="12" cy="12" r="9" strokeWidth="1.75" />
      <path
        d="M12 11v5m0-8h.01"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  );
}

function SpinnerIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      className="h-4 w-4 shrink-0 animate-spin"
    >
      <circle
        cx="12"
        cy="12"
        r="9"
        stroke="currentColor"
        strokeWidth="3"
        className="opacity-25"
      />
      <path
        d="M21 12a9 9 0 0 0-9-9"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  );
}

function SparklesIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      className="h-5 w-5 shrink-0"
    >
      <path
        d="M12 4.5 13.6 9 18 10.6 13.6 12.2 12 16.7 10.4 12.2 6 10.6 10.4 9 12 4.5Z"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path
        d="M18.5 15.5 19.2 17.3 21 18l-1.8.7-.7 1.8-.7-1.8L16 18l1.8-.7.7-1.8Z"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function PlusIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      className="h-4 w-4 shrink-0"
    >
      <path
        d="M12 5v14M5 12h14"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      className="h-4 w-4 shrink-0"
    >
      <path
        d="M4 7h16M10 11v6M14 11v6M6 7l1 12h10l1-12M9 7V5h6v2"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function WorkloadForm() {
  const [workloads, setWorkloads] = useState<Workload[]>(() => [
    createWorkload(),
  ]);
  const [storageLoaded, setStorageLoaded] = useState(false);

  const [message, setMessage] = useState("");

  const [aiDescription, setAiDescription] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState("");
  const [aiResults, setAiResults] = useState<AiIntakeItem[]>([]);

  const [analysisResults, setAnalysisResults] = useState<
    WorkloadAnalysis[]
  >([]);

  const [shareLoading, setShareLoading] = useState(false);
  const [shareUrl, setShareUrl] = useState("");
  const [shareError, setShareError] = useState("");

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      try {
        const saved = localStorage.getItem(STORAGE_KEY);

        if (saved) {
          const result = workloadListSchema.safeParse(
            JSON.parse(saved),
          );

          if (result.success) {
            setWorkloads(result.data);
          }
        }
      } catch (error) {
        console.error("Failed to load saved workloads:", error);
      } finally {
        setStorageLoaded(true);
      }
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, []);

  useEffect(() => {
    if (!storageLoaded) {
      return;
    }

    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(workloads),
      );
    } catch (error) {
      console.error("Failed to save workloads:", error);
    }
  }, [workloads, storageLoaded]);

  function updateWorkload(
    index: number,
    updates: Partial<Workload>,
  ) {
    setWorkloads((current) =>
      current.map((workload, currentIndex) =>
        currentIndex === index
          ? { ...workload, ...updates }
          : workload,
      ),
    );

    setMessage("");
    setAnalysisResults([]);
  }

  function addWorkload() {
    if (workloads.length >= 20) {
      setMessage("You can add up to 20 workloads.");
      return;
    }

    const nextWorkload = createWorkload();

    setWorkloads((current) => [
      ...current,
      {
        ...nextWorkload,
        name: `Workload ${current.length + 1}`,
      },
    ]);

    setMessage("");
    setAnalysisResults([]);
  }

  function removeWorkload(index: number) {
    setWorkloads((current) =>
      current.filter((_, currentIndex) => currentIndex !== index),
    );

    setMessage("");
    setAnalysisResults([]);
  }

  async function handleAiIntake() {
    setAiError("");
    setAiResults([]);

    if (aiDescription.trim().length < 10) {
      setAiError(
        "Please describe your AI workload in at least 10 characters.",
      );
      return;
    }

    if (aiDescription.length > 3000) {
      setAiError("Description must not exceed 3000 characters.");
      return;
    }

    setAiLoading(true);

    try {
      const response = await fetch("/api/ai-intake", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          description: aiDescription.trim(),
        }),
      });

      const responseData: unknown = await response.json();

      if (!response.ok) {
        const errorMessage =
          typeof responseData === "object" &&
          responseData !== null &&
          "error" in responseData &&
          typeof responseData.error === "string"
            ? responseData.error
            : "AI analysis failed. Please try manual entry.";

        throw new Error(errorMessage);
      }

      const parsed =
        aiIntakeResponseSchema.safeParse(responseData);

      if (!parsed.success) {
        throw new Error(
          "The AI returned an invalid workload format. Please try again.",
        );
      }

      setAiResults(parsed.data.workloads);
    } catch (error) {
      setAiError(
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again.",
      );
    } finally {
      setAiLoading(false);
    }
  }

  function applyAiResults() {
    if (aiResults.length === 0) {
      return;
    }

    const result = workloadListSchema.safeParse(
      aiResults.map((item) => item.data),
    );

    if (!result.success) {
      setAiError(
        result.error.issues[0]?.message ??
          "Please review the generated workloads.",
      );
      return;
    }

    if (workloads.length + result.data.length > 20) {
      setAiError(
        `You already have ${workloads.length} workloads. Remove some workloads to add these ${result.data.length} AI suggestions. The maximum is 20.`,
      );
      return;
    }

    setWorkloads((current) => [
      ...current,
      ...result.data,
    ]);

    setAiResults([]);
    setAiError("");
    setAnalysisResults([]);

    setMessage(
      "AI suggestions added. Review and edit every field before calculating costs.",
    );

    scrollToSection("manual-workload-fields");
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setMessage("");
    setAnalysisResults([]);

    const result = workloadListSchema.safeParse(workloads);

    if (!result.success) {
      setMessage(
        result.error.issues[0]?.message ??
          "Please check your workload details.",
      );
      return;
    }

    try {
      const calculatedResults: WorkloadAnalysis[] =
        result.data.map((workload) => ({
          workload,
          breakdown: calculateWorkloadCost(workload),
          alternatives: getModelAlternatives(workload),
        }));

      setAnalysisResults(calculatedResults);

      setMessage(
        `${calculatedResults.length} workload(s) successfully analyzed.`,
      );

      window.setTimeout(() => {
        scrollToSection("cost-results");
      }, 100);
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Cost calculation failed. Please review your workload details.",
      );
    }
  }

  async function handleSaveReport() {
    setShareLoading(true);
    setShareError("");
    setShareUrl("");

    try {
      const response = await fetch("/api/reports", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ workloads }),
      });

      const data = (await response.json()) as {
        url?: string;
        error?: string;
      };

      if (!response.ok || !data.url) {
        throw new Error(data.error ?? "Unable to save this report.");
      }

      setShareUrl(
        new URL(data.url, window.location.origin).toString(),
      );
    } catch (error) {
      setShareError(
        error instanceof Error
          ? error.message
          : "Unable to save this report. Please try again.",
      );
    } finally {
      setShareLoading(false);
    }
  }

  const totalMonthlySpend = analysisResults.reduce(
    (total, item) => total + item.breakdown.total,
    0,
  );

  const totalAnnualSpend = totalMonthlySpend * 12;

  const totalPotentialSavings = analysisResults.reduce(
    (total, item) => {
      const bestAlternative = item.alternatives[0];

      return (
        total +
        (bestAlternative?.potentialSavings ?? 0)
      );
    },
    0,
  );

  const estimatedOptimizedSpend = Math.max(
    0,
    totalMonthlySpend - totalPotentialSavings,
  );

  const estimatedAnnualSavings =
    totalPotentialSavings * 12;

  // Chart calculations: based entirely on calculated workload results.

  const totalInputCost = analysisResults.reduce(
    (total, item) => total + item.breakdown.inputCost,
    0,
  );

  const totalOutputCost = analysisResults.reduce(
    (total, item) => total + item.breakdown.outputCost,
    0,
  );

  const totalTokenCost = totalInputCost + totalOutputCost;

  const inputShare =
    totalTokenCost > 0
      ? (totalInputCost / totalTokenCost) * 100
      : 0;

  const outputShare =
    totalTokenCost > 0
      ? (totalOutputCost / totalTokenCost) * 100
      : 0;

  const inputDash = (inputShare / 100) * 100;
  const outputDash = (outputShare / 100) * 100;

  const maxComparisonSpend = Math.max(
    1,
    ...analysisResults.map((item) =>
      Math.max(
        item.breakdown.total,
        item.alternatives[0]?.monthlyCost ?? 0,
      ),
    ),
  );

  return (
    <section
      id="workload-analyzer"
      className="page-shell scroll-mt-24 py-16 sm:py-20"
    >
      <div className="max-w-2xl">
        <p className="eyebrow">Workload setup</p>

        <h2 className="mt-3 text-2xl font-bold tracking-tight text-white sm:text-3xl">
          Tell us about your AI workloads
        </h2>

        <p className="mt-3 text-slate-400">
          Describe your usage in plain English, or enter the numbers
          yourself. Every value stays editable, and nothing is applied
          without your review.
        </p>
      </div>

      {/* AI INTAKE */}

      <div className="mt-10 rounded-xl border border-blue-900/50 bg-slate-900 p-6 sm:p-8">
        <div className="flex items-start gap-3">
          <span
            aria-hidden="true"
            className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-blue-900/50 bg-blue-950/40 text-blue-400"
          >
            <SparklesIcon />
          </span>

          <div>
            <p className="eyebrow">AI-powered intake</p>

            <h3 className="mt-2 text-lg font-semibold text-white sm:text-xl">
              Describe your AI usage
            </h3>

            <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-400">
              Tell us what you are building, which AI models you use,
              and roughly how much traffic you receive. TokenTuner
              converts your description into editable workload fields.
            </p>
          </div>
        </div>

        <div className="mt-6">
          <label
            htmlFor="ai-workload-description"
            className="field-label"
          >
            Workload description
          </label>

          <textarea
            id="ai-workload-description"
            value={aiDescription}
            onChange={(event) =>
              setAiDescription(event.target.value)
            }
            maxLength={3000}
            rows={5}
            aria-describedby="ai-workload-description-help"
            placeholder="Example: I run a customer support chatbot using GPT models. It handles around 50,000 requests per month. Each request uses approximately 1,500 input tokens and 300 output tokens."
            className="field-control resize-y"
          />

          <div
            id="ai-workload-description-help"
            className="mt-2 flex flex-wrap justify-between gap-2 text-xs text-slate-400"
          >
            <span>Minimum 10 characters · Maximum 3,000</span>
            <span className="tabular-nums">
              {aiDescription.length}/3000
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={handleAiIntake}
          disabled={
            aiLoading || aiDescription.trim().length < 10
          }
          className="btn btn-primary mt-5"
        >
          {aiLoading ? (
            <>
              <SpinnerIcon />
              Analyzing your workload...
            </>
          ) : (
            "Analyze with AI"
          )}
        </button>

        {aiLoading && (
          <p
            className="mt-3 text-sm text-slate-400"
            role="status"
            aria-live="polite"
          >
            Analyzing your description. This may take a few seconds.
          </p>
        )}

        {aiError && (
          <p role="alert" className="alert alert-error mt-5">
            <AlertIcon />
            <span>
              <span className="font-semibold">Could not analyze. </span>
              {aiError}
            </span>
          </p>
        )}

        {aiResults.length > 0 && (
          <div className="mt-8 border-t border-slate-800 pt-6">
            <p role="status" className="alert alert-success">
              <CheckIcon />
              <span>
                <span className="font-semibold">
                  {aiResults.length} workload suggestion
                  {aiResults.length === 1 ? "" : "s"} detected.
                </span>{" "}
                Review the details below before adding them.
              </span>
            </p>

            <div className="mt-6">
              <h4 className="text-lg font-semibold text-white">
                Review AI suggestions
              </h4>

              <p className="mt-2 text-sm text-slate-400">
                Check the generated values and inferred fields.
                Nothing is added to your workload form until you
                approve these suggestions.
              </p>
            </div>

            <div className="mt-5 space-y-4">
              {aiResults.map((item, index) => (
                <article
                  key={`${item.data.name}-${index}`}
                  className="rounded-xl border border-slate-800 bg-slate-800/40 p-5"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h5 className="font-semibold text-white">
                      {item.data.name}
                    </h5>

                    <span className="badge border-slate-800 bg-slate-800/40 text-slate-400">
                      {item.inferredFields.length} inferred
                    </span>
                  </div>

                  <p className="mt-1 text-sm text-slate-400">
                    {providerLabels[item.data.provider]} ·{" "}
                    {item.data.modelId}
                  </p>

                  <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 text-sm sm:grid-cols-3">
                    <div>
                      <dt className="text-xs text-slate-400">
                        Monthly requests
                      </dt>
                      <dd className="mt-1 tabular-nums text-slate-200">
                        {formatNumber(item.data.monthlyRequests)}
                      </dd>
                    </div>

                    <div>
                      <dt className="text-xs text-slate-400">
                        Input tokens
                      </dt>
                      <dd className="mt-1 tabular-nums text-slate-200">
                        {formatNumber(item.data.avgInputTokens)}
                      </dd>
                    </div>

                    <div>
                      <dt className="text-xs text-slate-400">
                        Output tokens
                      </dt>
                      <dd className="mt-1 tabular-nums text-slate-200">
                        {formatNumber(item.data.avgOutputTokens)}
                      </dd>
                    </div>

                    <div>
                      <dt className="text-xs text-slate-400">
                        Task type
                      </dt>
                      <dd className="mt-1 text-slate-200">
                        {titleCase(item.data.taskType)}
                      </dd>
                    </div>

                    <div>
                      <dt className="text-xs text-slate-400">
                        Quality
                      </dt>
                      <dd className="mt-1 text-slate-200">
                        {qualityLabels[item.data.qualityRequirement]}
                      </dd>
                    </div>
                  </dl>

                  {item.inferredFields.length > 0 && (
                    <div className="mt-5 rounded-lg border border-amber-900/50 bg-amber-950/30 p-4">
                      <p className="text-sm font-semibold text-amber-300">
                        AI-inferred values
                      </p>

                      <ul className="mt-3 space-y-2">
                        {item.inferredFields.map(
                          (field, fieldIndex) => (
                            <li
                              key={`${field.field}-${fieldIndex}`}
                              className="text-sm text-slate-400"
                            >
                              <span className="font-medium text-white">
                                {field.field}
                              </span>

                              <span className="text-slate-400">
                                {" — "}
                                {field.reason}
                              </span>
                            </li>
                          ),
                        )}
                      </ul>
                    </div>
                  )}
                </article>
              ))}
            </div>

            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <button
                type="button"
                onClick={applyAiResults}
                className="btn btn-primary"
              >
                Use suggestions &amp; review fields
              </button>

              <button
                type="button"
                onClick={() => setAiResults([])}
                className="btn btn-secondary"
              >
                Discard suggestions
              </button>
            </div>
          </div>
        )}
      </div>

      {/* MANUAL WORKLOAD FORM */}

      <div id="manual-workload-fields" className="scroll-mt-24">
        <div className="mt-14 max-w-2xl">
          <h3 className="text-xl font-semibold text-white">
            Or configure workloads manually
          </h3>

          <p className="mt-2 text-sm text-slate-400">
            Enter, edit, or correct every value yourself. Up to 20
            workloads are supported.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-6">
          {workloads.map((workload, index) => {
            const availableModels = activeModels.filter(
              (model) => model.provider === workload.provider,
            );

            return (
              <div
                key={index}
                className="surface p-6 sm:p-7"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <span
                      aria-hidden="true"
                      className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-slate-800 bg-slate-800/40 text-sm font-semibold text-slate-400"
                    >
                      {index + 1}
                    </span>

                    <div>
                      <h4 className="text-base font-semibold text-white">
                        {workload.name || `Workload ${index + 1}`}
                      </h4>

                      <p className="mt-0.5 text-sm text-slate-400">
                        {providerLabels[workload.provider]} ·{" "}
                        {availableModels.find(
                          (model) => model.id === workload.modelId,
                        )?.name ?? "No model selected"}
                      </p>
                    </div>
                  </div>

                  {workloads.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeWorkload(index)}
                      aria-label={`Remove workload ${index + 1}`}
                      className="btn btn-ghost btn-sm -mr-2 text-slate-400 hover:text-red-300"
                    >
                      <TrashIcon />
                      <span className="hidden sm:inline">Remove</span>
                    </button>
                  )}
                </div>

                <fieldset className="mt-6">
                  <legend className="text-xs font-semibold uppercase tracking-widest text-slate-400">
                    Model &amp; volume
                  </legend>

                  <div className="mt-4 grid gap-5 sm:grid-cols-2">
                    <label className="block">
                      <span className="field-label">
                        Workload name
                      </span>

                      <input
                        className="field-control"
                        value={workload.name}
                        maxLength={60}
                        onChange={(event) =>
                          updateWorkload(index, {
                            name: event.target.value,
                          })
                        }
                        placeholder="Customer support chatbot"
                        required
                      />
                    </label>

                    <label className="block">
                      <span className="field-label">
                        AI provider
                      </span>

                      <select
                        className="field-control"
                        value={workload.provider}
                        onChange={(event) => {
                          const provider =
                            event.target.value as Provider;

                          const firstModel = activeModels.find(
                            (model) => model.provider === provider,
                          );

                          updateWorkload(index, {
                            provider,
                            modelId: firstModel?.id ?? "",
                          });
                        }}
                      >
                        {providers.map((provider) => (
                          <option
                            key={provider}
                            value={provider}
                          >
                            {providerLabels[provider]}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="block">
                      <span className="field-label">Model</span>

                      <select
                        className="field-control"
                        value={workload.modelId}
                        onChange={(event) =>
                          updateWorkload(index, {
                            modelId: event.target.value,
                          })
                        }
                        required
                      >
                        {availableModels.length === 0 && (
                          <option value="">
                            No verified models available
                          </option>
                        )}

                        {availableModels.map((model) => (
                          <option
                            key={model.id}
                            value={model.id}
                          >
                            {model.name} ({model.tier})
                          </option>
                        ))}
                      </select>

                      <span className="field-hint">
                        Only models with verified pricing are listed.
                      </span>
                    </label>

                    <label className="block">
                      <span className="field-label">
                        Monthly requests
                      </span>

                      <input
                        className="field-control tabular-nums"
                        type="number"
                        inputMode="numeric"
                        min="1"
                        max="100000000"
                        value={workload.monthlyRequests}
                        onChange={(event) =>
                          updateWorkload(index, {
                            monthlyRequests: Number(event.target.value),
                          })
                        }
                        required
                      />
                    </label>

                    <label className="block">
                      <span className="field-label">
                        Average input tokens / request
                      </span>

                      <input
                        className="field-control tabular-nums"
                        type="number"
                        inputMode="numeric"
                        min="0"
                        max="10000000"
                        value={workload.avgInputTokens}
                        onChange={(event) =>
                          updateWorkload(index, {
                            avgInputTokens: Number(event.target.value),
                          })
                        }
                        required
                      />
                    </label>

                    <label className="block">
                      <span className="field-label">
                        Average output tokens / request
                      </span>

                      <input
                        className="field-control tabular-nums"
                        type="number"
                        inputMode="numeric"
                        min="0"
                        max="10000000"
                        value={workload.avgOutputTokens}
                        onChange={(event) =>
                          updateWorkload(index, {
                            avgOutputTokens: Number(event.target.value),
                          })
                        }
                        required
                      />
                    </label>
                  </div>
                </fieldset>

                <fieldset className="mt-7 border-t border-slate-800 pt-6">
                  <legend className="text-xs font-semibold uppercase tracking-widest text-slate-400">
                    Workload profile &amp; cost levers
                  </legend>

                  <div className="mt-4 grid gap-5 sm:grid-cols-2">
                    <label className="block">
                      <span className="field-label">Task type</span>

                      <select
                        className="field-control"
                        value={workload.taskType}
                        onChange={(event) =>
                          updateWorkload(index, {
                            taskType: event.target
                              .value as Workload["taskType"],
                          })
                        }
                      >
                        {taskTypes.map((task) => (
                          <option key={task} value={task}>
                            {titleCase(task)}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="block">
                      <span className="field-label">
                        Quality requirement
                      </span>

                      <select
                        className="field-control"
                        value={workload.qualityRequirement}
                        onChange={(event) =>
                          updateWorkload(index, {
                            qualityRequirement:
                              event.target
                                .value as Workload["qualityRequirement"],
                          })
                        }
                      >
                        {qualityRequirements.map((quality) => (
                          <option key={quality} value={quality}>
                            {qualityLabels[quality]}
                          </option>
                        ))}
                      </select>

                      <span className="field-hint">
                        Choosing “High” disables lower-tier model
                        suggestions for this workload.
                      </span>
                    </label>

                    <label className="block">
                      <span className="field-label">
                        Repeated prefix share (%)
                      </span>

                      <input
                        className="field-control tabular-nums"
                        type="number"
                        inputMode="numeric"
                        min="0"
                        max="100"
                        value={workload.repeatedPrefixShare}
                        onChange={(event) =>
                          updateWorkload(index, {
                            repeatedPrefixShare: Number(
                              event.target.value,
                            ),
                          })
                        }
                        required
                      />

                      <span className="field-hint">
                        Percentage of input tokens repeated across
                        requests — used to estimate caching savings.
                      </span>
                    </label>

                    <label className="block">
                      <span className="field-label">
                        Batch-eligible share (%)
                      </span>

                      <input
                        className="field-control tabular-nums"
                        type="number"
                        inputMode="numeric"
                        min="0"
                        max="100"
                        value={workload.batchEligibleShare}
                        onChange={(event) =>
                          updateWorkload(index, {
                            batchEligibleShare: Number(
                              event.target.value,
                            ),
                          })
                        }
                        required
                      />

                      <span className="field-hint">
                        Percentage of requests that can run in batches.
                        Batch savings are not yet applied.
                      </span>
                    </label>
                  </div>
                </fieldset>
              </div>
            );
          })}

          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={addWorkload}
                disabled={workloads.length >= 20}
                className="btn btn-secondary"
              >
                <PlusIcon />
                Add another workload
              </button>

              <span className="text-xs text-slate-400">
                {workloads.length}/20 workloads
              </span>
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-lg w-full sm:w-auto"
            >
              Calculate AI costs
            </button>
          </div>

          {message && (
            <p role="status" aria-live="polite" className="alert alert-info">
              <InfoIcon />
              <span>{message}</span>
            </p>
          )}

          <p className="text-xs text-slate-400">
            Your workload configuration is saved in this browser. No
            account is required.
          </p>
        </form>
      </div>

      {/* COST RESULTS DASHBOARD */}

      {analysisResults.length > 0 && (
        <section
          id="cost-results"
          className="mt-16 scroll-mt-24"
        >
          <div className="max-w-2xl">
            <p className="eyebrow">Cost intelligence</p>

            <h2 className="mt-3 text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Your AI spending overview
            </h2>

            <p className="mt-3 text-slate-400">
              Estimated monthly costs based on your configured
              workloads and the pricing stored in the model catalog.
            </p>
          </div>

          {/* SUMMARY CARDS */}

          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <article className="stat-card">
              <p className="text-sm text-slate-400">
                Current monthly spend
              </p>

              <p className="mt-3 text-2xl font-bold tabular-nums text-white sm:text-3xl">
                {formatCurrency(totalMonthlySpend)}
              </p>

              <p className="mt-2 text-xs text-slate-400">
                Across {analysisResults.length} workload(s) ·{" "}
                {formatCurrency(totalAnnualSpend)}/yr
              </p>
            </article>

            <article className="stat-card">
              <p className="text-sm text-slate-400">
                Optimized monthly spend
              </p>

              <p className="mt-3 text-2xl font-bold tabular-nums text-white sm:text-3xl">
                {formatCurrency(estimatedOptimizedSpend)}
              </p>

              <p className="mt-2 text-xs text-slate-400">
                If every suggested alternative is selected
              </p>
            </article>

            <article className="stat-card">
              <p className="text-sm text-slate-400">
                Potential monthly savings
              </p>

              <p className="mt-3 text-2xl font-bold tabular-nums text-emerald-400 sm:text-3xl">
                {formatCurrency(totalPotentialSavings)}
              </p>

              <p className="mt-2 text-xs text-slate-400">
                Lowest-cost listed alternative per workload
              </p>
            </article>

            <article className="stat-card">
              <p className="text-sm text-slate-400">
                Potential annual savings
              </p>

              <p className="mt-3 text-2xl font-bold tabular-nums text-emerald-400 sm:text-3xl">
                {formatCurrency(estimatedAnnualSavings)}
              </p>

              <p className="mt-2 text-xs text-slate-400">
                Potential monthly savings × 12
              </p>
            </article>
          </div>

          <p className="mt-4 text-xs leading-5 text-slate-400">
            Projections use the lowest-cost listed alternative for
            each workload. They are not guaranteed savings, and they
            are not verified quality-equivalent recommendations.
          </p>

          {/* CHARTS */}

          <div className="mt-8 grid gap-6 lg:grid-cols-2">
            {/* DONUT CHART */}

            <div className="surface p-6 sm:p-8">
              <p className="eyebrow">Cost composition</p>

              <h3 className="mt-2 text-lg font-semibold text-white">
                Where your AI spend goes
              </h3>

              <p className="mt-2 text-sm text-slate-400">
                Input and output costs across all analyzed workloads.
              </p>

              <div className="mt-7 flex flex-col items-center gap-7 sm:flex-row sm:justify-around">
                <div className="relative h-44 w-44 shrink-0 sm:h-48 sm:w-48">
                  <svg
                    viewBox="0 0 120 120"
                    className="h-full w-full -rotate-90"
                    role="img"
                    aria-label={`Input cost ${inputShare.toFixed(1)} percent and output cost ${outputShare.toFixed(1)} percent`}
                  >
                    <circle
                      cx="60"
                      cy="60"
                      r="46"
                      fill="none"
                      stroke="#1e293b"
                      strokeWidth="15"
                    />

                    {totalTokenCost > 0 && (
                      <>
                        <circle
                          cx="60"
                          cy="60"
                          r="46"
                          fill="none"
                          stroke="#2563eb"
                          strokeWidth="15"
                          strokeDasharray={`${inputDash} 100`}
                          pathLength="100"
                        />

                        <circle
                          cx="60"
                          cy="60"
                          r="46"
                          fill="none"
                          stroke="#6366f1"
                          strokeWidth="15"
                          strokeDasharray={`${outputDash} 100`}
                          strokeDashoffset={-inputDash}
                          pathLength="100"
                        />
                      </>
                    )}
                  </svg>

                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-xs text-slate-400">
                      Total token cost
                    </span>

                    <span className="mt-1 text-xl font-bold tabular-nums text-white">
                      {formatCurrency(totalTokenCost)}
                    </span>
                  </div>
                </div>

                <dl className="w-full space-y-5 sm:max-w-48">
                  <div>
                    <dt className="flex items-center gap-2 text-sm text-slate-400">
                      <span
                        aria-hidden="true"
                        className="h-3 w-3 rounded-sm bg-blue-600"
                      />
                      Input cost
                    </dt>

                    <dd className="mt-1 text-lg font-semibold tabular-nums text-white">
                      {formatCurrency(totalInputCost)}
                    </dd>

                    <dd className="text-xs text-slate-400">
                      {inputShare.toFixed(1)}% of token cost
                    </dd>
                  </div>

                  <div>
                    <dt className="flex items-center gap-2 text-sm text-slate-400">
                      <span
                        aria-hidden="true"
                        className="h-3 w-3 rounded-sm bg-indigo-500"
                      />
                      Output cost
                    </dt>

                    <dd className="mt-1 text-lg font-semibold tabular-nums text-white">
                      {formatCurrency(totalOutputCost)}
                    </dd>

                    <dd className="text-xs text-slate-400">
                      {outputShare.toFixed(1)}% of token cost
                    </dd>
                  </div>
                </dl>
              </div>

              {totalTokenCost === 0 && (
                <p className="mt-5 text-center text-xs text-slate-400">
                  No input or output token cost was calculated.
                </p>
              )}
            </div>

            {/* CURRENT VS OPTIMIZED SPEND */}

            <div className="surface p-6 sm:p-8">
              <p className="eyebrow">Optimization overview</p>

              <h3 className="mt-2 text-lg font-semibold text-white">
                Current vs optimized spend
              </h3>

              <p className="mt-2 text-sm text-slate-400">
                Monthly cost comparison using the lowest-cost listed
                alternative for each workload.
              </p>

              <div className="mt-7 space-y-6">
                <div>
                  <div className="mb-2 flex justify-between gap-3 text-sm">
                    <span className="text-slate-400">
                      Current spend
                    </span>

                    <span className="font-semibold tabular-nums text-white">
                      {formatCurrency(totalMonthlySpend)}
                    </span>
                  </div>

                  <div className="h-3 overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full rounded-full bg-blue-600 transition-[width] duration-500"
                      style={{
                        width: `${
                          (totalMonthlySpend /
                            Math.max(totalMonthlySpend, estimatedOptimizedSpend, 1)) *
                          100
                        }%`,
                      }}
                    />
                  </div>
                </div>

                <div>
                  <div className="mb-2 flex justify-between gap-3 text-sm">
                    <span className="text-slate-400">
                      Optimized spend
                    </span>

                    <span className="font-semibold tabular-nums text-white">
                      {formatCurrency(estimatedOptimizedSpend)}
                    </span>
                  </div>

                  <div className="h-3 overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full rounded-full bg-emerald-500 transition-[width] duration-500"
                      style={{
                        width: `${
                          (estimatedOptimizedSpend /
                            Math.max(totalMonthlySpend, estimatedOptimizedSpend, 1)) *
                          100
                        }%`,
                      }}
                    />
                  </div>
                </div>
              </div>

              <div className="mt-7 rounded-xl border border-emerald-900/50 bg-emerald-950/30 p-4">
                <p className="text-sm text-emerald-400">
                  Potential monthly reduction
                </p>

                <p className="mt-1 text-2xl font-bold tabular-nums text-white">
                  {formatCurrency(totalPotentialSavings)}
                </p>

                <p className="mt-1 text-xs text-slate-400">
                  Estimated reduction:{" "}
                  {totalMonthlySpend > 0
                    ? (
                        (totalPotentialSavings / totalMonthlySpend) *
                        100
                      ).toFixed(1)
                    : "0.0"}
                  %
                </p>
              </div>
            </div>
          </div>

          {/* PER-WORKLOAD COMPARISON */}

          <div className="mt-8 surface p-6 sm:p-8">
            <p className="eyebrow">Workload comparison</p>

            <h3 className="mt-2 text-lg font-semibold text-white">
              Cost by workload
            </h3>

            <p className="mt-2 text-sm text-slate-400">
              Compare current model costs with the lowest-cost listed
              alternative for each workload.
            </p>

            <div className="mt-6 space-y-7">
              {analysisResults.map((item, index) => {
                const bestAlternative = item.alternatives[0];

                const currentCost = item.breakdown.total;
                const optimizedCost =
                  bestAlternative?.monthlyCost ?? currentCost;

                return (
                  <div
                    key={`chart-${item.workload.name}-${index}`}
                    className="border-b border-slate-800 pb-6 last:border-0 last:pb-0"
                  >
                    <div className="mb-4 flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                      <p className="font-semibold text-white">
                        {item.workload.name}
                      </p>

                      <p className="text-xs text-slate-400">
                        {bestAlternative
                          ? `Alternative: ${bestAlternative.modelName}`
                          : "No lower-cost alternative listed"}
                      </p>
                    </div>

                    <div className="space-y-3">
                      <div>
                        <div className="mb-1 flex justify-between gap-3 text-xs">
                          <span className="text-slate-400">
                            Current
                          </span>

                          <span className="tabular-nums text-slate-200">
                            {formatCurrency(currentCost)}
                          </span>
                        </div>

                        <div className="h-3 overflow-hidden rounded-full bg-slate-800">
                          <div
                            className="h-full rounded-full bg-blue-600 transition-[width] duration-500"
                            style={{
                              width: `${
                                (currentCost / maxComparisonSpend) * 100
                              }%`,
                            }}
                          />
                        </div>
                      </div>

                      <div>
                        <div className="mb-1 flex justify-between gap-3 text-xs">
                          <span className="text-slate-400">
                            Best listed alternative
                          </span>

                          <span className="tabular-nums text-slate-200">
                            {formatCurrency(optimizedCost)}
                          </span>
                        </div>

                        <div className="h-3 overflow-hidden rounded-full bg-slate-800">
                          <div
                            className="h-full rounded-full bg-emerald-500 transition-[width] duration-500"
                            style={{
                              width: `${
                                (optimizedCost / maxComparisonSpend) * 100
                              }%`,
                            }}
                          />
                        </div>
                      </div>
                    </div>

                    {bestAlternative && (
                      <p className="mt-3 text-xs text-emerald-400">
                        Potential saving:{" "}
                        <span className="tabular-nums">
                          {formatCurrency(bestAlternative.potentialSavings)}
                        </span>
                      </p>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="mt-6 flex flex-wrap gap-5 border-t border-slate-800 pt-5 text-xs text-slate-400">
              <span className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className="h-2.5 w-2.5 rounded-sm bg-blue-600"
                />
                Current spend
              </span>

              <span className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className="h-2.5 w-2.5 rounded-sm bg-emerald-500"
                />
                Best listed alternative
              </span>
            </div>
          </div>

          {/* WORKLOAD BREAKDOWN */}

          <div className="mt-10">
            <h3 className="text-xl font-semibold text-white">
              Workload cost breakdown
            </h3>

            <div className="mt-5 space-y-6">
              {analysisResults.map((item, index) => {
                const { workload, breakdown, alternatives } = item;

                const bestAlternative = alternatives[0];

                const workloadTotal =
                  breakdown.total || 0;

                const inputPercentage =
                  workloadTotal > 0
                    ? (breakdown.inputCost / workloadTotal) * 100
                    : 0;

                const outputPercentage =
                  workloadTotal > 0
                    ? (breakdown.outputCost / workloadTotal) * 100
                    : 0;

                return (
                  <div
                    key={`${workload.name}-${index}`}
                    className="surface p-6 sm:p-8"
                  >
                    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-widest text-blue-400">
                          Workload {index + 1}
                        </p>

                        <h4 className="mt-2 text-lg font-semibold text-white">
                          {workload.name}
                        </h4>

                        <p className="mt-1 text-sm text-slate-400">
                          {breakdown.modelName} ·{" "}
                          {providerLabels[workload.provider]}
                        </p>
                      </div>

                      <div className="sm:text-right">
                        <p className="text-xs text-slate-400">
                          Estimated monthly cost
                        </p>

                        <p className="mt-1 text-2xl font-bold tabular-nums text-white">
                          {formatCurrency(breakdown.total)}
                        </p>
                      </div>
                    </div>

                    {/* TOKEN VOLUME */}

                    <dl className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-3">
                      <div className="rounded-lg bg-slate-800/40 p-4">
                        <dt className="text-xs text-slate-400">
                          Monthly requests
                        </dt>

                        <dd className="mt-2 font-semibold tabular-nums text-white">
                          {formatNumber(workload.monthlyRequests)}
                        </dd>
                      </div>

                      <div className="rounded-lg bg-slate-800/40 p-4">
                        <dt className="text-xs text-slate-400">
                          Monthly input tokens
                        </dt>

                        <dd className="mt-2 font-semibold tabular-nums text-white">
                          {formatNumber(
                            workload.monthlyRequests *
                              workload.avgInputTokens,
                          )}
                        </dd>
                      </div>

                      <div className="rounded-lg bg-slate-800/40 p-4">
                        <dt className="text-xs text-slate-400">
                          Monthly output tokens
                        </dt>

                        <dd className="mt-2 font-semibold tabular-nums text-white">
                          {formatNumber(
                            workload.monthlyRequests *
                              workload.avgOutputTokens,
                          )}
                        </dd>
                      </div>
                    </dl>

                    {/* COST COMPONENTS */}

                    <div className="mt-7">
                      <h5 className="mb-4 text-sm font-semibold text-white">
                        Cost components
                      </h5>

                      <div className="space-y-4">
                        <div>
                          <div className="mb-2 flex justify-between gap-3 text-sm">
                            <span className="text-slate-400">
                              Input cost
                            </span>

                            <span className="font-medium tabular-nums text-white">
                              {formatCurrency(breakdown.inputCost)}
                            </span>
                          </div>

                          <div className="h-2 overflow-hidden rounded-full bg-slate-800">
                            <div
                              className="h-full rounded-full bg-blue-600"
                              style={{
                                width: `${inputPercentage}%`,
                              }}
                            />
                          </div>
                        </div>

                        <div>
                          <div className="mb-2 flex justify-between gap-3 text-sm">
                            <span className="text-slate-400">
                              Output cost
                            </span>

                            <span className="font-medium tabular-nums text-white">
                              {formatCurrency(breakdown.outputCost)}
                            </span>
                          </div>

                          <div className="h-2 overflow-hidden rounded-full bg-slate-800">
                            <div
                              className="h-full rounded-full bg-indigo-500"
                              style={{
                                width: `${outputPercentage}%`,
                              }}
                            />
                          </div>
                        </div>

                        <dl className="space-y-2 pt-1 text-sm">
                          <div className="flex justify-between gap-3">
                            <dt className="text-slate-400">
                              Uncached input
                            </dt>

                            <dd className="tabular-nums text-white">
                              {formatCurrency(breakdown.uncachedInputCost)}
                            </dd>
                          </div>

                          <div className="flex justify-between gap-3">
                            <dt className="text-slate-400">
                              Cached input
                            </dt>

                            <dd className="tabular-nums text-white">
                              {formatCurrency(breakdown.cachedInputCost)}
                            </dd>
                          </div>

                          <div className="flex justify-between gap-3">
                            <dt className="text-slate-400">
                              Estimated caching savings
                            </dt>

                            <dd className="tabular-nums text-emerald-400">
                              {formatCurrency(breakdown.cachingSavings)}
                            </dd>
                          </div>

                          <div className="flex justify-between gap-3">
                            <dt className="text-slate-400">
                              Batch savings
                            </dt>

                            <dd className="tabular-nums text-white">
                              {formatCurrency(breakdown.batchSavings)}
                            </dd>
                          </div>
                        </dl>
                      </div>

                      <p className="mt-4 text-xs leading-5 text-slate-400">
                        {breakdown.cachingAssumption}
                      </p>
                    </div>

                    {/* MODEL ALTERNATIVES */}

                    <div className="mt-8 border-t border-slate-800 pt-6">
                      <h5 className="text-base font-semibold text-white">
                        Lower-cost model alternatives
                      </h5>

                      <p className="mt-2 text-sm text-slate-400">
                        Same-provider alternatives with a lower listed
                        model tier and a lower estimated monthly cost.
                      </p>

                      {alternatives.length === 0 ? (
                        <p className="mt-4 rounded-lg bg-slate-800/40 p-4 text-sm text-slate-400">
                          No qualifying lower-cost alternatives were
                          found for this workload.
                        </p>
                      ) : (
                        <div className="mt-4 overflow-x-auto rounded-xl border border-slate-800">
                          <table className="w-full min-w-[34rem] border-collapse text-sm">
                            <caption className="sr-only">
                              Lower-cost model alternatives with
                              estimated monthly cost and potential
                              savings
                            </caption>

                            <thead>
                              <tr className="bg-slate-800/40 text-slate-400">
                                <th
                                  scope="col"
                                  className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide"
                                >
                                  Model
                                </th>

                                <th
                                  scope="col"
                                  className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide"
                                >
                                  Tier
                                </th>

                                <th
                                  scope="col"
                                  className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide"
                                >
                                  Est. monthly cost
                                </th>

                                <th
                                  scope="col"
                                  className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide"
                                >
                                  Potential savings
                                </th>

                                <th
                                  scope="col"
                                  className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide"
                                >
                                  Savings
                                </th>
                              </tr>
                            </thead>

                            <tbody>
                              {alternatives.map((alternative) => (
                                <tr
                                  key={alternative.modelId}
                                  className="border-t border-slate-800"
                                >
                                  <th
                                    scope="row"
                                    className="px-4 py-3 text-left align-top font-medium text-white"
                                  >
                                    {alternative.modelName}

                                    {alternative.pricingNotes && (
                                      <span className="mt-1 block text-xs font-normal leading-5 text-slate-400">
                                        {alternative.pricingNotes}
                                      </span>
                                    )}
                                  </th>

                                  <td className="px-4 py-3 align-top text-slate-400">
                                    {alternative.tier}
                                  </td>

                                  <td className="px-4 py-3 text-right align-top tabular-nums text-white">
                                    {formatCurrency(
                                      alternative.monthlyCost,
                                    )}
                                  </td>

                                  <td className="px-4 py-3 text-right align-top tabular-nums text-emerald-400">
                                    {formatCurrency(
                                      alternative.potentialSavings,
                                    )}
                                  </td>

                                  <td className="px-4 py-3 text-right align-top tabular-nums text-emerald-400">
                                    {alternative.savingsPercent}%
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}

                      {bestAlternative && (
                        <p className="mt-4 text-sm text-emerald-400">
                          Lowest listed alternative:{" "}
                          {bestAlternative.modelName}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* ASSUMPTIONS */}

          <div className="mt-8 alert alert-warning">
            <InfoIcon />

            <div>
              <h3 className="font-semibold text-amber-300">
                Important pricing assumptions
              </h3>

              <ul className="mt-3 list-disc space-y-2 pl-5">
                <li>
                  All displayed costs are estimates in USD using
                  the prices stored in the TokenTuner model catalog.
                </li>

                <li>
                  Actual provider billing can differ because of
                  price changes, model availability, usage patterns,
                  taxes and additional provider charges.
                </li>

                <li>
                  Caching savings assume the configured repeated-prefix
                  share receives cache hits. Cache-write charges are
                  excluded by the current calculation engine.
                </li>

                <li>
                  Batch savings are currently disabled in the
                  calculation engine.
                </li>

                <li>
                  Lower-tier model alternatives are price comparisons,
                  not verified quality-equivalent recommendations.
                </li>

                <li>
                  Annual figures assume the monthly workload remains
                  constant for 12 months.
                </li>
              </ul>
            </div>
          </div>

          {/* ACTION */}

          <div className="mt-8 space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row">
              <button
                type="button"
                onClick={handleSaveReport}
                disabled={shareLoading}
                className="btn btn-primary"
              >
                {shareLoading ? (
                  <>
                    <SpinnerIcon />
                    Saving report...
                  </>
                ) : (
                  "Save & Share Report"
                )}
              </button>

              <button
                type="button"
                onClick={() => window.print()}
                className="btn btn-secondary"
              >
                Print cost report
              </button>

              <button
                type="button"
                onClick={() => {
                  setAnalysisResults([]);
                  setMessage(
                    "Results cleared. You can update your workloads.",
                  );
                  scrollToSection("manual-workload-fields");
                }}
                className="btn btn-secondary"
              >
                Edit workloads
              </button>
            </div>

            {shareError && (
              <p role="alert" className="alert alert-error">
                <AlertIcon />
                <span>{shareError}</span>
              </p>
            )}

            {shareUrl && (
              <div className="rounded-xl border border-slate-800 bg-slate-800/40 p-4">
                <p className="text-sm font-medium text-white">
                  Your report is saved and ready to share.
                </p>

                <div className="mt-3 flex flex-col gap-3 sm:flex-row">
                  <input
                    readOnly
                    value={shareUrl}
                    aria-label="Shareable report URL"
                    onFocus={(event) => event.target.select()}
                    className="field-control mt-0 min-w-0 flex-1 text-slate-400"
                  />

                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(shareUrl);
                        setMessage("Report link copied to clipboard.");
                      } catch {
                        setShareError(
                          "Could not copy automatically. Select and copy the report URL.",
                        );
                      }
                    }}
                    className="btn btn-secondary"
                  >
                    Copy link
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>
      )}
    </section>
  );
}
