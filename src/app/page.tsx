import Link from "next/link";

import WorkloadForm from "@/components/workload-form";
import { providers } from "@/lib/workload-schema";

const providerLabels: Record<(typeof providers)[number], string> = {
  openai: "OpenAI",
  anthropic: "Anthropic",
  google: "Google",
  mistral: "Mistral",
  deepseek: "DeepSeek",
  together: "Together AI",
};

const features = [
  {
    title: "Model-by-model comparison",
    description:
      "Compare your current model against the lower-cost alternatives listed in the TokenTuner catalog for the same provider.",
    icon: (
      <path
        d="M4 19h16M7 16V9m5 7V5m5 11v-4"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    ),
  },
  {
    title: "Review before you apply",
    description:
      "AI suggestions and every input stay fully editable. Nothing is added to your workloads until you approve it.",
    icon: (
      <path
        d="M9 12l2 2 4-4m-3-6.5A8.5 8.5 0 1 0 20.5 12 8.5 8.5 0 0 0 12 3.5Z"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    ),
  },
  {
    title: "Shareable reports",
    description:
      "Save an analysis and send a single link. No account, login, or configuration required.",
    icon: (
      <path
        d="M8.7 13.3 15.3 17m0-10-6.6 3.7M18 8a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Zm-12 9a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Zm12 9a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    ),
  },
];

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-20 border-b border-slate-800/80 bg-slate-950/80 backdrop-blur">
        <nav
          aria-label="Primary"
          className="page-shell flex h-16 items-center justify-between"
        >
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

          <span className="hidden text-sm text-slate-400 sm:block">
            LLM Cost Intelligence
          </span>
        </nav>
      </header>

      <main className="flex-1">
        {/* HERO */}
        <section className="page-shell pb-16 pt-16 text-center sm:pb-20 sm:pt-24">
          <p className="eyebrow">LLM Cost Intelligence</p>

          <h1 className="mx-auto mt-5 max-w-4xl text-4xl font-bold leading-[1.08] tracking-tight text-white sm:text-5xl lg:text-6xl">
            Stop overpaying for
            <span className="text-blue-400"> AI APIs.</span>
          </h1>

          <p className="mx-auto mt-6 max-w-2xl text-base leading-7 text-slate-400 sm:text-lg">
            TokenTuner analyzes your LLM workloads, compares your current
            models against lower-cost alternatives, and estimates your
            potential monthly and annual savings.
          </p>

          <div className="mt-10 flex flex-col items-center gap-4">
            <Link
              href="#workload-analyzer"
              className="btn btn-primary btn-lg w-full sm:w-auto"
            >
              Analyze My AI Costs
              <span aria-hidden="true">→</span>
            </Link>

            <p className="text-sm text-slate-500">
              Free to use · No login required · Nothing is applied without your
              review
            </p>
          </div>

          {/* PROVIDER COVERAGE */}
          <div className="mx-auto mt-14 max-w-3xl">
            <p className="text-xs font-medium uppercase tracking-widest text-slate-500">
              Pricing coverage
            </p>

            <ul className="mt-4 flex flex-wrap items-center justify-center gap-x-3 gap-y-2">
              {providers.map((provider) => (
                <li
                  key={provider}
                  className="rounded-full border border-slate-800 bg-slate-900/60 px-3.5 py-1.5 text-sm text-slate-300"
                >
                  {providerLabels[provider]}
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* VALUE PROPOSITION */}
        <section className="page-shell pb-4">
          <ul className="grid gap-4 sm:grid-cols-3">
            {features.map((feature) => (
              <li key={feature.title} className="surface p-6">
                <span
                  aria-hidden="true"
                  className="grid h-10 w-10 place-items-center rounded-lg border border-slate-800 bg-slate-950 text-blue-400"
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    className="h-5 w-5"
                  >
                    {feature.icon}
                  </svg>
                </span>

                <h2 className="mt-4 text-base font-semibold text-white">
                  {feature.title}
                </h2>

                <p className="mt-2 text-sm leading-6 text-slate-400">
                  {feature.description}
                </p>
              </li>
            ))}
          </ul>
        </section>

        <WorkloadForm />
      </main>

      <footer className="border-t border-slate-800/80">
        <div className="page-shell flex flex-col items-center justify-between gap-2 py-8 text-sm text-slate-500 sm:flex-row">
          <p>© 2026 TokenTuner · LLM Cost Intelligence</p>
          <p className="text-xs">
            Estimates only — actual provider billing may differ.
          </p>
        </div>
      </footer>
    </div>
  );
}
