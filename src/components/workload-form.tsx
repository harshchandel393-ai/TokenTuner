
"use client";

import { useEffect, useState } from "react";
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

const STORAGE_KEY = "tokentuner-workloads";

const activeModels = modelCatalog.filter(
  (model) => model.status === "active",
);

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

export default function WorkloadForm() {
  const [workloads, setWorkloads] = useState<Workload[]>(
    loadInitialWorkloads,
  );
  const [message, setMessage] = useState("");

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
  }

  function removeWorkload(index: number) {
    setWorkloads((current) =>
      current.filter((_, currentIndex) => currentIndex !== index),
    );

    setMessage("");
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const result = workloadListSchema.safeParse(workloads);

    if (!result.success) {
      setMessage(
        result.error.issues[0]?.message ??
          "Please check your workload details.",
      );
      return;
    }

    setMessage(
      `${result.data.length} workload(s) validated and saved successfully.`,
    );
  }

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
          Add your LLM usage details to understand where your
          infrastructure costs can be optimized.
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
              className="rounded-2xl border border-slate-800 bg-slate-950 p-6 md:p-8"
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
                      const provider = event.target.value as Provider;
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
                      <option key={provider} value={provider}>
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
                      <option key={model.id} value={model.id}>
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
                        {task.charAt(0).toUpperCase() + task.slice(1)}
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
                        qualityRequirement: event.target.value as Workload["qualityRequirement"],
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
            Validate workloads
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
    </section>
  );
}
