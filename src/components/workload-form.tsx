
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

function loadInitialWorkloads(): Workload[] {
  if (typeof window === "undefined") {
    return [createWorkload()];
  }

  try {
    const saved = localStorage.getItem(STORAGE_KEY);

    if (saved) {
      const result = workloadListSchema.safeParse(
        JSON.parse(saved),
      );

      if (result.success) {
        return result.data;
      }
    }
  } catch {
    // Use default workload if saved data is invalid.
  }

  return [createWorkload()];
}

const inputClass =
  "mt-2 w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-3 text-sm text-white outline-none transition focus:border-blue-500";

const labelClass = "text-sm font-medium text-slate-300";

const cardClass =
  "rounded-2xl border border-slate-800 bg-slate-950 p-6 md:p-8";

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

export default function WorkloadForm() {
  const [workloads, setWorkloads] = useState<Workload[]>(
    loadInitialWorkloads,
  );

  const [message, setMessage] = useState("");

  const [aiDescription, setAiDescription] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState("");
  const [aiResults, setAiResults] = useState<AiIntakeItem[]>([]);

  const [analysisResults, setAnalysisResults] = useState<
    WorkloadAnalysis[]
  >([]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(workloads),
      );
    } catch (error) {
      console.error("Failed to save workloads:", error);
    }
  }, [workloads]);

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

    document
      .getElementById("manual-workload-fields")
      ?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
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
        document
          .getElementById("cost-results")
          ?.scrollIntoView({
            behavior: "smooth",
            block: "start",
          });
      }, 100);
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Cost calculation failed. Please review your workload details.",
      );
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
      className="mx-auto w-full max-w-5xl px-6 py-16"
    >
      <div className="mb-10">
        <p className="mb-3 text-sm font-semibold tracking-widest text-blue-400">
          WORKLOAD CONFIGURATION
        </p>

        <h2 className="text-3xl font-bold text-white md:text-4xl">
          Tell us about your AI workloads.
        </h2>

        <p className="mt-3 max-w-2xl text-slate-400">
          Describe your AI usage in plain English or enter
          your workload details manually.
        </p>
      </div>

      {/* AI INTAKE */}

      <div className="mb-10 rounded-2xl border border-blue-900/60 bg-slate-900/70 p-6 md:p-8">
        <div className="mb-5">
          <p className="text-sm font-semibold tracking-widest text-blue-400">
            AI-POWERED INTAKE
          </p>

          <h3 className="mt-2 text-xl font-semibold text-white">
            Describe your AI usage.
          </h3>

          <p className="mt-2 text-sm leading-6 text-slate-400">
            Tell us what you&apos;re building and which AI models
            you use, and approximately how much traffic you receive.
            TokenTuner will convert your description into
            editable workload fields.
          </p>
        </div>

        <label
          htmlFor="ai-workload-description"
          className={labelClass}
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
          placeholder="Example: I run a customer support chatbot using GPT models. It handles around 50,000 requests per month. Each request uses approximately 1,500 input tokens and 300 output tokens."
          className={`${inputClass} resize-y`}
        />

        <div className="mt-2 flex justify-between text-xs text-slate-500">
          <span>Minimum 10 characters · Maximum 3,000</span>
          <span>{aiDescription.length}/3000</span>
        </div>

        <button
          type="button"
          onClick={handleAiIntake}
          disabled={
            aiLoading || aiDescription.trim().length < 10
          }
          className="mt-5 rounded-lg bg-blue-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {aiLoading
            ? "Analyzing your workload..."
            : "Analyze with AI"}
        </button>

        {aiLoading && (
          <p
            className="mt-3 text-sm text-slate-400"
            role="status"
          >
            Analyzing your description. This may take a few seconds.
          </p>
        )}

        {aiError && (
          <p
            role="alert"
            className="mt-4 rounded-lg border border-red-900/60 bg-red-950/30 p-4 text-sm text-red-300"
          >
            {aiError}
          </p>
        )}

        {aiResults.length > 0 && (
          <div className="mt-8 border-t border-slate-700 pt-6">
            <div className="mb-5">
              <h4 className="text-lg font-semibold text-white">
                Review AI suggestions
              </h4>

              <p className="mt-2 text-sm text-slate-400">
                Check the generated values and inferred fields.
                Nothing is added to your workload form until
                you approve these suggestions.
              </p>
            </div>

            <div className="space-y-4">
              {aiResults.map((item, index) => (
                <div
                  key={`${item.data.name}-${index}`}
                  className="rounded-xl border border-slate-700 bg-slate-950 p-5"
                >
                  <h5 className="font-semibold text-white">
                    {item.data.name}
                  </h5>

                  <p className="mt-1 text-sm text-slate-400">
                    {item.data.provider} · {item.data.modelId}
                  </p>

                  <div className="mt-4 grid grid-cols-2 gap-3 text-sm md:grid-cols-3">
                    <div>
                      <p className="text-xs text-slate-500">
                        Monthly requests
                      </p>
                      <p className="mt-1 text-slate-200">
                        {formatNumber(item.data.monthlyRequests)}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-slate-500">
                        Input tokens
                      </p>
                      <p className="mt-1 text-slate-200">
                        {formatNumber(item.data.avgInputTokens)}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-slate-500">
                        Output tokens
                      </p>
                      <p className="mt-1 text-slate-200">
                        {formatNumber(item.data.avgOutputTokens)}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-slate-500">
                        Task type
                      </p>
                      <p className="mt-1 text-slate-200">
                        {item.data.taskType}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-slate-500">
                        Quality
                      </p>
                      <p className="mt-1 text-slate-200">
                        {item.data.qualityRequirement}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs text-slate-500">
                        Inferred fields
                      </p>
                      <p className="mt-1 text-slate-200">
                        {item.inferredFields.length}
                      </p>
                    </div>
                  </div>

                  {item.inferredFields.length > 0 && (
                    <div className="mt-5 rounded-lg border border-amber-900/50 bg-amber-950/20 p-4">
                      <p className="text-sm font-semibold text-amber-300">
                        AI-inferred values
                      </p>

                      <ul className="mt-3 space-y-2">
                        {item.inferredFields.map(
                          (field, fieldIndex) => (
                            <li
                              key={`${field.field}-${fieldIndex}`}
                              className="text-sm text-slate-300"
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
                </div>
              ))}
            </div>

            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <button
                type="button"
                onClick={applyAiResults}
                className="rounded-lg bg-blue-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-blue-500"
              >
                Use suggestions &amp; review fields
              </button>

              <button
                type="button"
                onClick={() => setAiResults([])}
                className="rounded-lg border border-slate-700 px-6 py-3 text-sm font-semibold text-slate-300 transition hover:border-slate-500 hover:text-white"
              >
                Discard suggestions
              </button>
            </div>
          </div>
        )}
      </div>

      {/* MANUAL WORKLOAD FORM */}

      <div
        id="manual-workload-fields"
        className="scroll-mt-8"
      >
        <div className="mb-6">
          <h3 className="text-xl font-semibold text-white">
            Manual workload configuration
          </h3>

          <p className="mt-2 text-sm text-slate-400">
            You can also enter, edit, or correct every value manually.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {workloads.map((workload, index) => {
            const availableModels = activeModels.filter(
              (model) => model.provider === workload.provider,
            );

            return (
              <div
                key={index}
                className={cardClass}
              >
                <div className="mb-7 flex items-center justify-between gap-4">
                  <div>
                    <h3 className="text-lg font-semibold text-white">
                      Workload {index + 1}
                    </h3>

                    <p className="mt-1 text-sm text-slate-500">
                      Configure your model usage
                    </p>
                  </div>

                  {workloads.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeWorkload(index)}
                      className="text-sm text-red-400 transition hover:text-red-300"
                    >
                      Remove
                    </button>
                  )}
                </div>

                <div className="grid gap-6 md:grid-cols-2">
                  <label className={labelClass}>
                    Workload name

                    <input
                      className={inputClass}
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

                  <label className={labelClass}>
                    AI provider

                    <select
                      className={inputClass}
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
                          {provider.charAt(0).toUpperCase() +
                            provider.slice(1)}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className={labelClass}>
                    Model

                    <select
                      className={inputClass}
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
                  </label>

                  <label className={labelClass}>
                    Monthly requests

                    <input
                      className={inputClass}
                      type="number"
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

                  <label className={labelClass}>
                    Average input tokens / request

                    <input
                      className={inputClass}
                      type="number"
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

                  <label className={labelClass}>
                    Average output tokens / request

                    <input
                      className={inputClass}
                      type="number"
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

                  <label className={labelClass}>
                    Task type

                    <select
                      className={inputClass}
                      value={workload.taskType}
                      onChange={(event) =>
                        updateWorkload(index, {
                          taskType: event.target.value as Workload["taskType"],
                        })
                      }
                    >
                      {taskTypes.map((task) => (
                        <option key={task} value={task}>
                          {task.charAt(0).toUpperCase() +
                            task.slice(1)}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className={labelClass}>
                    Quality requirement

                    <select
                      className={inputClass}
                      value={workload.qualityRequirement}
                      onChange={(event) =>
                        updateWorkload(index, {
                          qualityRequirement:
                            event.target.value as Workload["qualityRequirement"],
                        })
                      }
                    >
                      {qualityRequirements.map((quality) => (
                        <option key={quality} value={quality}>
                          {quality.charAt(0).toUpperCase() +
                            quality.slice(1)}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className={labelClass}>
                    Repeated prefix share (%)

                    <input
                      className={inputClass}
                      type="number"
                      min="0"
                      max="100"
                      value={workload.repeatedPrefixShare}
                      onChange={(event) =>
                        updateWorkload(index, {
                          repeatedPrefixShare: Number(event.target.value),
                        })
                      }
                      required
                    />

                    <span className="mt-1 block text-xs font-normal text-slate-500">
                      Percentage of input tokens repeated across requests.
                    </span>
                  </label>

                  <label className={labelClass}>
                    Batch-eligible share (%)

                    <input
                      className={inputClass}
                      type="number"
                      min="0"
                      max="100"
                      value={workload.batchEligibleShare}
                      onChange={(event) =>
                        updateWorkload(index, {
                          batchEligibleShare: Number(event.target.value),
                        })
                      }
                      required
                    />

                    <span className="mt-1 block text-xs font-normal text-slate-500">
                      Percentage of requests that can run in batches.
                    </span>
                  </label>
                </div>
              </div>
            );
          })}

          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <button
              type="button"
              onClick={addWorkload}
              disabled={workloads.length >= 20}
              className="rounded-lg border border-slate-700 px-5 py-3 text-sm font-semibold text-slate-200 transition hover:border-blue-500 hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
            >
              + Add another workload
            </button>

            <button
              type="submit"
              className="rounded-lg bg-blue-600 px-7 py-3 font-semibold text-white transition hover:bg-blue-500"
            >
              Calculate AI costs
            </button>
          </div>

          {message && (
            <p
              role="status"
              className="rounded-lg border border-slate-700 bg-slate-900 p-4 text-sm text-slate-300"
            >
              {message}
            </p>
          )}

          <p className="text-xs text-slate-500">
            Your workload configuration is saved in this browser.
            No account is required.
          </p>
        </form>
      </div>

      {/* COST RESULTS DASHBOARD */}

      {analysisResults.length > 0 && (
        <section
          id="cost-results"
          className="mt-16 scroll-mt-8"
        >
          <div className="mb-8">
            <p className="mb-3 text-sm font-semibold tracking-widest text-blue-400">
              COST INTELLIGENCE
            </p>

            <h2 className="text-3xl font-bold text-white md:text-4xl">
              Your AI spending overview.
            </h2>

            <p className="mt-3 text-slate-400">
              Estimated monthly costs based on your configured workloads
              and the pricing data in the model catalog.
            </p>
          </div>

          {/* SUMMARY CARDS */}

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
              <p className="text-sm text-slate-400">
                Current monthly spend
              </p>

              <p className="mt-3 text-2xl font-bold text-white">
                {formatCurrency(totalMonthlySpend)}
              </p>

              <p className="mt-2 text-xs text-slate-500">
                Across {analysisResults.length} workload(s)
              </p>
            </div>

            <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
              <p className="text-sm text-slate-400">
                Estimated annual spend
              </p>

              <p className="mt-3 text-2xl font-bold text-white">
                {formatCurrency(totalAnnualSpend)}
              </p>

              <p className="mt-2 text-xs text-slate-500">
                Current monthly spend × 12
              </p>
            </div>

            <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
              <p className="text-sm text-slate-400">
                Potential monthly savings
              </p>

              <p className="mt-3 text-2xl font-bold text-emerald-400">
                {formatCurrency(totalPotentialSavings)}
              </p>

              <p className="mt-2 text-xs text-slate-500">
                Based on the lowest-cost listed alternative per workload
              </p>
            </div>

            <div className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
              <p className="text-sm text-slate-400">
                Estimated optimized spend
              </p>

              <p className="mt-3 text-2xl font-bold text-white">
                {formatCurrency(estimatedOptimizedSpend)}
              </p>

              <p className="mt-2 text-xs text-slate-500">
                If the suggested alternatives are selected
              </p>
            </div>
          </div>

          {/* SAVINGS SUMMARY */}

          <div className="mt-6 rounded-2xl border border-emerald-900/50 bg-emerald-950/20 p-6">
            <p className="text-sm font-semibold text-emerald-300">
              Potential annual savings
            </p>

            <p className="mt-2 text-3xl font-bold text-white">
              {formatCurrency(estimatedAnnualSavings)}
            </p>

            <p className="mt-2 text-sm text-slate-400">
              This is a projection based on the best lower-cost
              alternative currently listed for each workload.
              It is not a guaranteed saving or quality-equivalent result.
            </p>
          </div>

          {/* CHARTS */}

          <div className="mt-8 grid gap-6 lg:grid-cols-2">
            {/* DONUT CHART */}

            <div className={cardClass}>
              <div>
                <p className="text-xs font-semibold tracking-widest text-blue-400">
                  COST COMPOSITION
                </p>

                <h3 className="mt-2 text-xl font-semibold text-white">
                  Where your AI spend goes
                </h3>

                <p className="mt-2 text-sm text-slate-400">
                  Input and output costs across all analyzed workloads.
                </p>
              </div>

              <div className="mt-7 flex flex-col items-center gap-6 sm:flex-row sm:justify-around">
                <div className="relative h-48 w-48 shrink-0">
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
                          stroke="#3b82f6"
                          strokeWidth="15"
                          strokeDasharray={`${inputDash} 100`}
                          pathLength="100"
                        />

                        <circle
                          cx="60"
                          cy="60"
                          r="46"
                          fill="none"
                          stroke="#818cf8"
                          strokeWidth="15"
                          strokeDasharray={`${outputDash} 100`}
                          strokeDashoffset={-inputDash}
                          pathLength="100"
                        />
                      </>
                    )}
                  </svg>

                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-xs text-slate-500">
                      Total token cost
                    </span>

                    <span className="mt-1 text-xl font-bold text-white">
                      {formatCurrency(totalTokenCost)}
                    </span>
                  </div>
                </div>

                <div className="w-full space-y-5 sm:max-w-44">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="h-3 w-3 rounded-sm bg-blue-500" />
                      <span className="text-sm text-slate-300">
                        Input cost
                      </span>
                    </div>

                    <p className="mt-1 text-lg font-semibold text-white">
                      {formatCurrency(totalInputCost)}
                    </p>

                    <p className="text-xs text-slate-500">
                      {inputShare.toFixed(1)}% of token cost
                    </p>
                  </div>

                  <div>
                    <div className="flex items-center gap-2">
                      <span className="h-3 w-3 rounded-sm bg-indigo-400" />
                      <span className="text-sm text-slate-300">
                        Output cost
                      </span>
                    </div>

                    <p className="mt-1 text-lg font-semibold text-white">
                      {formatCurrency(totalOutputCost)}
                    </p>

                    <p className="text-xs text-slate-500">
                      {outputShare.toFixed(1)}% of token cost
                    </p>
                  </div>
                </div>
              </div>

              {totalTokenCost === 0 && (
                <p className="mt-5 text-center text-xs text-slate-500">
                  No input or output token cost was calculated.
                </p>
              )}
            </div>

            {/* CURRENT VS OPTIMIZED SPEND */}

            <div className={cardClass}>
              <p className="text-xs font-semibold tracking-widest text-blue-400">
                OPTIMIZATION OVERVIEW
              </p>

              <h3 className="mt-2 text-xl font-semibold text-white">
                Current vs optimized spend
              </h3>

              <p className="mt-2 text-sm text-slate-400">
                Monthly cost comparison using the lowest-cost listed
                alternative for each workload.
              </p>

              <div className="mt-7 space-y-6">
                <div>
                  <div className="mb-2 flex justify-between gap-3 text-sm">
                    <span className="text-slate-300">
                      Current spend
                    </span>

                    <span className="font-semibold text-white">
                      {formatCurrency(totalMonthlySpend)}
                    </span>
                  </div>

                  <div className="h-3 overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full rounded-full bg-blue-500 transition-all duration-500"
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
                    <span className="text-slate-300">
                      Estimated optimized spend
                    </span>

                    <span className="font-semibold text-white">
                      {formatCurrency(estimatedOptimizedSpend)}
                    </span>
                  </div>

                  <div className="h-3 overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full rounded-full bg-emerald-500 transition-all duration-500"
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

              <div className="mt-7 rounded-xl border border-emerald-900/50 bg-emerald-950/20 p-4">
                <p className="text-sm text-emerald-300">
                  Potential monthly reduction
                </p>

                <p className="mt-1 text-2xl font-bold text-white">
                  {formatCurrency(totalPotentialSavings)}
                </p>

                <p className="mt-1 text-xs text-slate-500">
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

          <div className="mt-8 rounded-2xl border border-slate-800 bg-slate-950 p-6 md:p-8">
            <div className="mb-6">
              <p className="text-xs font-semibold tracking-widest text-blue-400">
                WORKLOAD COMPARISON
              </p>

              <h3 className="mt-2 text-xl font-semibold text-white">
                Cost by workload
              </h3>

              <p className="mt-2 text-sm text-slate-400">
                Compare current model costs with the lowest-cost
                listed alternative for each workload.
              </p>
            </div>

            <div className="space-y-7">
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

                      <p className="text-xs text-slate-500">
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

                          <span className="text-slate-200">
                            {formatCurrency(currentCost)}
                          </span>
                        </div>

                        <div className="h-3 overflow-hidden rounded-full bg-slate-800">
                          <div
                            className="h-full rounded-full bg-blue-500 transition-all duration-500"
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

                          <span className="text-slate-200">
                            {formatCurrency(optimizedCost)}
                          </span>
                        </div>

                        <div className="h-3 overflow-hidden rounded-full bg-slate-800">
                          <div
                            className="h-full rounded-full bg-emerald-500 transition-all duration-500"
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
                        {formatCurrency(bestAlternative.potentialSavings)}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="mt-6 flex flex-wrap gap-5 border-t border-slate-800 pt-5 text-xs text-slate-400">
              <span className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-sm bg-blue-500" />
                Current spend
              </span>

              <span className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" />
                Best listed alternative
              </span>
            </div>
          </div>

          {/* WORKLOAD BREAKDOWN */}

          <div className="mt-10">
            <h3 className="mb-5 text-xl font-semibold text-white">
              Workload cost breakdown
            </h3>

            <div className="space-y-6">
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
                    className={cardClass}
                  >
                    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                      <div>
                        <p className="text-xs font-semibold tracking-wider text-blue-400">
                          WORKLOAD {index + 1}
                        </p>

                        <h4 className="mt-2 text-xl font-semibold text-white">
                          {workload.name}
                        </h4>

                        <p className="mt-1 text-sm text-slate-400">
                          {breakdown.modelName} · {workload.provider}
                        </p>
                      </div>

                      <div className="sm:text-right">
                        <p className="text-xs text-slate-500">
                          Estimated monthly cost
                        </p>

                        <p className="mt-1 text-2xl font-bold text-white">
                          {formatCurrency(breakdown.total)}
                        </p>
                      </div>
                    </div>

                    {/* TOKEN VOLUME */}

                    <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-3">
                      <div className="rounded-lg bg-slate-900 p-4">
                        <p className="text-xs text-slate-500">
                          Monthly requests
                        </p>

                        <p className="mt-2 font-semibold text-white">
                          {formatNumber(workload.monthlyRequests)}
                        </p>
                      </div>

                      <div className="rounded-lg bg-slate-900 p-4">
                        <p className="text-xs text-slate-500">
                          Monthly input tokens
                        </p>

                        <p className="mt-2 font-semibold text-white">
                          {formatNumber(
                            workload.monthlyRequests *
                              workload.avgInputTokens,
                          )}
                        </p>
                      </div>

                      <div className="rounded-lg bg-slate-900 p-4">
                        <p className="text-xs text-slate-500">
                          Monthly output tokens
                        </p>

                        <p className="mt-2 font-semibold text-white">
                          {formatNumber(
                            workload.monthlyRequests *
                              workload.avgOutputTokens,
                          )}
                        </p>
                      </div>
                    </div>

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

                            <span className="font-medium text-white">
                              {formatCurrency(breakdown.inputCost)}
                            </span>
                          </div>

                          <div className="h-2 overflow-hidden rounded-full bg-slate-800">
                            <div
                              className="h-full rounded-full bg-blue-500"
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

                            <span className="font-medium text-white">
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

                        <div className="flex justify-between gap-3 text-sm">
                          <span className="text-slate-400">
                            Uncached input
                          </span>

                          <span className="text-white">
                            {formatCurrency(breakdown.uncachedInputCost)}
                          </span>
                        </div>

                        <div className="flex justify-between gap-3 text-sm">
                          <span className="text-slate-400">
                            Cached input
                          </span>

                          <span className="text-white">
                            {formatCurrency(breakdown.cachedInputCost)}
                          </span>
                        </div>

                        <div className="flex justify-between gap-3 text-sm">
                          <span className="text-slate-400">
                            Estimated caching savings
                          </span>

                          <span className="text-emerald-400">
                            {formatCurrency(breakdown.cachingSavings)}
                          </span>
                        </div>

                        <div className="flex justify-between gap-3 text-sm">
                          <span className="text-slate-400">
                            Batch savings
                          </span>

                          <span className="text-white">
                            {formatCurrency(breakdown.batchSavings)}
                          </span>
                        </div>
                      </div>

                      <p className="mt-4 text-xs leading-5 text-slate-500">
                        {breakdown.cachingAssumption}
                      </p>
                    </div>

                    {/* MODEL ALTERNATIVES */}

                    <div className="mt-8 border-t border-slate-800 pt-6">
                      <h5 className="text-lg font-semibold text-white">
                        Lower-cost model alternatives
                      </h5>

                      <p className="mt-2 text-sm text-slate-400">
                        Same-provider alternatives with a lower listed
                        model tier and a lower estimated monthly cost.
                      </p>

                      {alternatives.length === 0 ? (
                        <p className="mt-4 rounded-lg bg-slate-900 p-4 text-sm text-slate-400">
                          No qualifying lower-cost alternatives were
                          found for this workload.
                        </p>
                      ) : (
                        <div className="mt-4 space-y-3">
                          {alternatives.map((alternative) => (
                            <div
                              key={alternative.modelId}
                              className="rounded-xl border border-slate-700 bg-slate-900 p-4"
                            >
                              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                                <div>
                                  <p className="font-semibold text-white">
                                    {alternative.modelName}
                                  </p>

                                  <p className="mt-1 text-xs text-slate-500">
                                    {alternative.tier}
                                  </p>
                                </div>

                                <div className="sm:text-right">
                                  <p className="font-semibold text-white">
                                    {formatCurrency(
                                      alternative.monthlyCost,
                                    )}
                                  </p>

                                  <p className="mt-1 text-sm text-emerald-400">
                                    Save{" "}
                                    {formatCurrency(
                                      alternative.potentialSavings,
                                    )}{" "}
                                    ({alternative.savingsPercent}%)
                                  </p>
                                </div>
                              </div>

                              {alternative.pricingNotes && (
                                <p className="mt-3 text-xs leading-5 text-slate-500">
                                  {alternative.pricingNotes}
                                </p>
                              )}
                            </div>
                          ))}
                        </div>
                      )}

                      {bestAlternative && (
                        <p className="mt-4 text-sm text-emerald-300">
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

          <div className="mt-8 rounded-2xl border border-amber-900/50 bg-amber-950/20 p-6">
            <h3 className="font-semibold text-amber-300">
              Important pricing assumptions
            </h3>

            <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-6 text-slate-300">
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

          {/* ACTION */}

          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={() => {
                setAnalysisResults([]);
                setMessage("Results cleared. You can update your workloads.");
                document
                  .getElementById("manual-workload-fields")
                  ?.scrollIntoView({
                    behavior: "smooth",
                    block: "start",
                  });
              }}
              className="rounded-lg border border-slate-700 px-6 py-3 text-sm font-semibold text-slate-200 transition hover:border-blue-500 hover:text-white"
            >
              Edit workloads
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="rounded-lg bg-blue-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-blue-500"
            >
              Print cost report
            </button>
          </div>
        </section>
      )}
    </section>
  );
}
