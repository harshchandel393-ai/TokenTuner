"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";

type SharedReportData = {
  result?: {
    summary?: {
      currency?: string;
      currentMonthlySpend?: number;
      optimizedMonthlySpend?: number;
      potentialMonthlySavings?: number;
      annualSavings?: number;
      assumptions?: string[];
    };
    analysisResults?: Array<{
      workload?: {
        name?: string;
        provider?: string;
        modelId?: string;
        monthlyRequests?: number;
        avgInputTokens?: number;
        avgOutputTokens?: number;
      };
      breakdown?: {
        total?: number;
        inputCost?: number;
        outputCost?: number;
        cachingSavings?: number;
      };
      alternatives?: Array<{
        modelId?: string;
        potentialSavings?: number;
      }>;
    }>;
  };
  currentSpend?: number;
  optimizedSpend?: number;
  annualSavings?: number;
  createdAt?: string;
};

type ApiResponse = {
  success?: boolean;
  report?: SharedReportData;
  error?: string;
};

type LeadForm = {
  email: string;
  company: string;
  role: string;
  spendBand: string;
};

function formatCurrency(value: number, currency = "USD") {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

function formatNumber(value: number) {
  return value.toLocaleString("en-US");
}

export default function SharedReportViewer({ slug }: { slug: string }) {
  const [report, setReport] = useState<SharedReportData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [leadForm, setLeadForm] = useState<LeadForm>({
    email: "",
    company: "",
    role: "",
    spendBand: "",
  });
  const [leadLoading, setLeadLoading] = useState(false);
  const [leadError, setLeadError] = useState("");
  const [leadSuccess, setLeadSuccess] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    async function loadReport() {
      try {
        const response = await fetch(
          `/api/reports/${encodeURIComponent(slug)}`,
          { signal: controller.signal },
        );

        const data = (await response.json()) as ApiResponse;

        if (!response.ok || !data.report) {
          throw new Error(data.error ?? "This report could not be found.");
        }

        setReport(data.report);
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") {
          return;
        }

        setError(
          err instanceof Error
            ? err.message
            : "Unable to load this report. Please try again.",
        );
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void loadReport();

    return () => controller.abort();
  }, [slug]);

  async function handleLeadSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLeadLoading(true);
    setLeadError("");

    try {
      const response = await fetch("/api/leads", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...leadForm,
          reportSlug: slug,
        }),
      });

      const data = (await response.json()) as {
        success?: boolean;
        error?: string;
      };

      if (!response.ok || !data.success) {
        throw new Error(data.error ?? "Unable to submit your details.");
      }

      setLeadSuccess(true);
      setLeadForm({
        email: "",
        company: "",
        role: "",
        spendBand: "",
      });
    } catch (err) {
      setLeadError(
        err instanceof Error
          ? err.message
          : "Something went wrong. Please try again.",
      );
    } finally {
      setLeadLoading(false);
    }
  }

  if (loading) {
    return (
      <main className="page-shell py-24">
        <div
          role="status"
          aria-live="polite"
          className="surface flex flex-col items-center gap-4 p-12 text-center"
        >
          <span
            aria-hidden="true"
            className="h-8 w-8 animate-spin rounded-full border-2 border-slate-700 border-t-blue-500"
          />
          <p className="text-sm text-slate-400">Loading shared report…</p>
        </div>
      </main>
    );
  }

  if (error || !report) {
    return (
      <main className="page-shell flex min-h-screen flex-col items-center justify-center py-24 text-center">
        <span
          aria-hidden="true"
          className="grid h-12 w-12 place-items-center rounded-full border border-red-900/60 bg-red-950/40 text-red-300"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            className="h-6 w-6"
          >
            <path
              d="M12 8v5m0 3h.01M10.3 3.9 2.4 17.1A1.8 1.8 0 0 0 4 19.8h16a1.8 1.8 0 0 0 1.6-2.7L13.7 3.9a1.8 1.8 0 0 0-3.4 0Z"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </span>

        <h1 className="mt-5 text-2xl font-bold text-white sm:text-3xl">
          This report is unavailable
        </h1>
        <p className="mt-3 max-w-md text-sm leading-6 text-slate-400">
          {error || "The link may be broken or the report may have expired."}
        </p>

        <Link href="/" className="btn btn-primary mt-8">
          Analyze your AI costs
        </Link>
      </main>
    );
  }

  const summary = report.result?.summary;
  const analysisResults = report.result?.analysisResults ?? [];
  const currency = summary?.currency ?? "USD";

  const currentSpend =
    summary?.currentMonthlySpend ?? report.currentSpend ?? 0;
  const optimizedSpend =
    summary?.optimizedMonthlySpend ?? report.optimizedSpend ?? 0;
  const monthlySavings =
    summary?.potentialMonthlySavings ??
    Math.max(0, currentSpend - optimizedSpend);
  const annualSavings =
    summary?.annualSavings ?? report.annualSavings ?? monthlySavings * 12;

  const summaryItems = [
    {
      label: "Current monthly spend",
      value: currentSpend,
      accent: "text-white",
    },
    {
      label: "Optimized monthly spend",
      value: optimizedSpend,
      accent: "text-white",
    },
    {
      label: "Potential monthly savings",
      value: monthlySavings,
      accent: "text-emerald-400",
    },
    {
      label: "Potential annual savings",
      value: annualSavings,
      accent: "text-emerald-400",
    },
  ];

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-slate-800/80">
        <div className="page-shell flex h-16 items-center justify-between">
          <Link
            href="/"
            className="flex items-center gap-2.5"
            aria-label="TokenTuner home"
          >
            <span
              aria-hidden="true"
              className="grid h-8 w-8 place-items-center rounded-lg bg-blue-600 text-sm font-bold text-white"
            >
              T
            </span>
            <span className="text-lg font-semibold tracking-tight text-white">
              Token<span className="text-blue-400">Tuner</span>
            </span>
          </Link>

          <Link href="/" className="btn btn-secondary btn-sm">
            Analyze another workload
          </Link>
        </div>
      </header>

      <main className="page-shell flex-1 py-12 sm:py-16">
        {/* REPORT HEADER */}
        <div className="max-w-3xl">
          <p className="eyebrow">Shared cost report</p>
          <h1 className="mt-4 text-3xl font-bold tracking-tight text-white sm:text-4xl">
            AI workload cost analysis
          </h1>
          <p className="mt-4 text-base leading-7 text-slate-400">
            Estimated current spend, lower-cost alternatives from the
            TokenTuner catalog, and the resulting potential savings for each
            workload.
          </p>
        </div>

        {/* SAVINGS SUMMARY */}
        <section aria-labelledby="summary-heading" className="mt-10">
          <h2 id="summary-heading" className="sr-only">
            Savings summary
          </h2>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {summaryItems.map((item) => (
              <article key={item.label} className="stat-card">
                <p className="text-sm text-slate-400">{item.label}</p>
                <p
                  className={`mt-3 text-2xl font-bold tabular-nums ${item.accent}`}
                >
                  {formatCurrency(item.value, currency)}
                </p>
              </article>
            ))}
          </div>

          <p className="mt-4 text-xs leading-5 text-slate-500">
            Projections use the lowest-cost listed alternative for each
            workload. They are not guaranteed savings, and they are not
            verified quality-equivalent recommendations.
          </p>
        </section>

        {/* WORKLOADS */}
        <section aria-labelledby="workloads-heading" className="mt-12">
          <h2
            id="workloads-heading"
            className="text-xl font-semibold text-white"
          >
            Analyzed workloads
          </h2>

          {analysisResults.length === 0 ? (
            <p className="surface mt-4 p-6 text-sm text-slate-400">
              No workload details are available in this report.
            </p>
          ) : (
            <ul className="mt-5 space-y-4">
              {analysisResults.map((item, index) => (
                <li
                  key={`${item.workload?.modelId ?? "workload"}-${index}`}
                  className="surface-plain p-5 sm:p-6"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <h3 className="font-semibold text-white">
                        {item.workload?.name ?? `Workload ${index + 1}`}
                      </h3>
                      <p className="mt-1 truncate text-sm text-slate-400">
                        {item.workload?.provider ?? "Provider"} ·{" "}
                        {item.workload?.modelId ?? "Model"}
                      </p>
                    </div>

                    <p className="shrink-0 text-lg font-bold tabular-nums text-white">
                      {formatCurrency(item.breakdown?.total ?? 0, currency)}
                      <span className="ml-1 text-xs font-normal text-slate-400">
                        / month
                      </span>
                    </p>
                  </div>

                  <dl className="mt-5 grid gap-4 border-t border-slate-800 pt-4 text-sm sm:grid-cols-3">
                    <div>
                      <dt className="text-xs uppercase tracking-wide text-slate-500">
                        Requests / month
                      </dt>
                      <dd className="mt-1 font-medium tabular-nums text-slate-200">
                        {formatNumber(item.workload?.monthlyRequests ?? 0)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs uppercase tracking-wide text-slate-500">
                        Avg input tokens
                      </dt>
                      <dd className="mt-1 font-medium tabular-nums text-slate-200">
                        {formatNumber(item.workload?.avgInputTokens ?? 0)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs uppercase tracking-wide text-slate-500">
                        Avg output tokens
                      </dt>
                      <dd className="mt-1 font-medium tabular-nums text-slate-200">
                        {formatNumber(item.workload?.avgOutputTokens ?? 0)}
                      </dd>
                    </div>
                  </dl>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* LEAD CAPTURE */}
        <section
          aria-labelledby="contact-heading"
          className="surface mt-12 p-6 sm:p-8"
        >
          <div className="max-w-2xl">
            <p className="eyebrow">Talk to our team</p>
            <h2
              id="contact-heading"
              className="mt-3 text-2xl font-bold text-white"
            >
              Want help optimizing your AI costs?
            </h2>
            <p className="mt-3 text-sm leading-6 text-slate-400">
              Share your details if you would like to discuss your AI workload
              and potential cost optimizations.
            </p>
          </div>

          {leadSuccess ? (
            <div
              role="status"
              className="alert alert-success mt-6 flex-col items-start sm:flex-row"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                className="h-5 w-5 shrink-0"
              >
                <path
                  d="m5 13 4 4L19 7"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <div>
                <h3 className="font-semibold">Thank you for your interest</h3>
                <p className="mt-1 text-sm opacity-90">
                  Your details have been submitted successfully.
                </p>
              </div>
            </div>
          ) : (
            <form onSubmit={handleLeadSubmit} className="mt-6 grid gap-5 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="lead-email" className="field-label">
                  Work email{" "}
                  <span className="text-blue-400" aria-hidden="true">
                    *
                  </span>
                  <span className="sr-only">(required)</span>
                </label>
                <input
                  id="lead-email"
                  type="email"
                  required
                  maxLength={254}
                  autoComplete="email"
                  value={leadForm.email}
                  onChange={(event) =>
                    setLeadForm((current) => ({
                      ...current,
                      email: event.target.value,
                    }))
                  }
                  placeholder="you@company.com"
                  className="field-control"
                />
              </div>

              <div>
                <label htmlFor="lead-company" className="field-label">
                  Company
                </label>
                <input
                  id="lead-company"
                  type="text"
                  maxLength={120}
                  autoComplete="organization"
                  value={leadForm.company}
                  onChange={(event) =>
                    setLeadForm((current) => ({
                      ...current,
                      company: event.target.value,
                    }))
                  }
                  placeholder="Company name"
                  className="field-control"
                />
              </div>

              <div>
                <label htmlFor="lead-role" className="field-label">
                  Your role
                </label>
                <input
                  id="lead-role"
                  type="text"
                  maxLength={120}
                  autoComplete="organization-title"
                  value={leadForm.role}
                  onChange={(event) =>
                    setLeadForm((current) => ({
                      ...current,
                      role: event.target.value,
                    }))
                  }
                  placeholder="e.g. Engineering Manager"
                  className="field-control"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="lead-spend" className="field-label">
                  Approximate monthly AI spend
                </label>
                <select
                  id="lead-spend"
                  value={leadForm.spendBand}
                  onChange={(event) =>
                    setLeadForm((current) => ({
                      ...current,
                      spendBand: event.target.value,
                    }))
                  }
                  className="field-control"
                >
                  <option value="">Select a range (optional)</option>
                  <option value="Under $100">Under $100</option>
                  <option value="$100-$1,000">$100–$1,000</option>
                  <option value="$1,000-$10,000">$1,000–$10,000</option>
                  <option value="$10,000+">$10,000+</option>
                </select>
              </div>

              {leadError && (
                <div
                  role="alert"
                  aria-live="assertive"
                  className="alert alert-error sm:col-span-2"
                >
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    className="h-5 w-5 shrink-0"
                  >
                    <path
                      d="M12 8v5m0 3h.01M10.3 3.9 2.4 17.1A1.8 1.8 0 0 0 4 19.8h16a1.8 1.8 0 0 0 1.6-2.7L13.7 3.9a1.8 1.8 0 0 0-3.4 0Z"
                      strokeWidth="1.75"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                  <span>{leadError}</span>
                </div>
              )}

              <div className="sm:col-span-2">
                <button
                  type="submit"
                  disabled={leadLoading}
                  className="btn btn-primary w-full sm:w-auto"
                >
                  {leadLoading && (
                    <span
                      aria-hidden="true"
                      className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white"
                    />
                  )}
                  {leadLoading ? "Submitting…" : "Submit details"}
                </button>
                <p className="mt-3 text-xs text-slate-500">
                  Your details will be associated with this shared report.
                </p>
              </div>
            </form>
          )}
        </section>

        {/* ASSUMPTIONS */}
        {summary?.assumptions && summary.assumptions.length > 0 && (
          <section
            aria-labelledby="assumptions-heading"
            className="surface-plain mt-12 p-6"
          >
            <h2
              id="assumptions-heading"
              className="text-lg font-semibold text-white"
            >
              Assumptions &amp; limitations
            </h2>
            <ul className="mt-4 space-y-3 text-sm leading-6 text-slate-400">
              {summary.assumptions.map((assumption, index) => (
                <li key={index} className="flex gap-3">
                  <span
                    aria-hidden="true"
                    className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-slate-600"
                  />
                  <span>{assumption}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* CTA */}
        <section className="mt-12 flex flex-col items-center gap-4 rounded-2xl border border-slate-800 bg-slate-900 p-8 text-center">
          <h2 className="text-xl font-semibold text-white">
            Want to analyze your own workloads?
          </h2>
          <p className="max-w-md text-sm leading-6 text-slate-400">
            Run the free analyzer to estimate your own current spend and
            potential savings.
          </p>
          <Link href="/" className="btn btn-primary">
            Analyze My AI Costs
            <span aria-hidden="true">→</span>
          </Link>
        </section>
      </main>

      <footer className="border-t border-slate-800/80">
        <div className="page-shell flex flex-col gap-2 py-8 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <p>
            Estimates are based on the TokenTuner model catalog and may differ
            from actual provider billing.
          </p>
          {report.createdAt && (
            <p>Report created: {new Date(report.createdAt).toLocaleString()}</p>
          )}
        </div>
      </footer>
    </div>
  );
}
