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

const steps = [
  {
    title: "Describe your workloads",
    description:
      "Enter request volumes and token sizes, or describe your usage in plain English and let AI draft the fields.",
  },
  {
    title: "Compare model costs",
    description:
      "See the estimated monthly cost of your current model alongside same-provider alternatives with lower listed pricing.",
  },
  {
    title: "Review before applying",
    description:
      "Every field stays editable. Nothing is changed or applied until you confirm it yourself.",
  },
  {
    title: "Share the report",
    description:
      "Save the analysis to a link you can share with your team — no account or login required.",
  },
];

const features = [
  {
    title: "Model cost comparison",
    description:
      "Compare your current model against same-provider alternatives with lower listed pricing.",
    icon: (
      <path
        d="M4 19h16M7.5 19V10m4.5 9V5m4.5 14v-6"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    ),
  },
  {
    title: "Workload analysis",
    description:
      "Break down estimated monthly cost by input and output tokens for each individual workload.",
    icon: (
      <path
        d="M12 3.5a8.5 8.5 0 1 0 8.5 8.5H12V3.5Z"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    ),
  },
  {
    title: "AI-assisted intake",
    description:
      "Describe your usage in plain English and receive structured, editable workload fields.",
    icon: (
      <path
        d="M12 4.5 13.5 9 18 10.5 13.5 12 12 16.5 10.5 12 6 10.5 10.5 9 12 4.5Zm6 11 .8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8.8-2.2Z"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    ),
  },
  {
    title: "Review before applying",
    description:
      "AI suggestions and every value stay editable and are never applied without your confirmation.",
    icon: (
      <path
        d="M9 12.5l2 2 4-4.5M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17Z"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    ),
  },
  {
    title: "Shareable cost reports",
    description:
      "Save an analysis and share a single link. No login or configuration required.",
    icon: (
      <path
        d="M9 13.5l6 3.5m0-9-6 3.5M18 8a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Zm-12 9a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Zm12 9a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    ),
  },
];

export default function Home() {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-slate-950/80 backdrop-blur">
        <nav
          aria-label="Primary"
          className="page-shell flex h-16 items-center justify-between"
        >
          <Link
            href="/"
            aria-label="TokenTuner home"
            className="flex items-center gap-2.5"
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

          <div className="flex items-center gap-6">
            <a
              href="#how-it-works"
              className="hidden text-sm text-slate-400 transition-colors hover:text-white sm:block"
            >
              How it works
            </a>
            <a
              href="#capabilities"
              className="hidden text-sm text-slate-400 transition-colors hover:text-white sm:block"
            >
              Capabilities
            </a>
            <a href="#workload-analyzer" className="btn btn-primary btn-sm">
              Analyze your AI costs
            </a>
          </div>
        </nav>
      </header>

      <main className="flex-1">
        {/* HERO */}
        <section className="page-shell pb-16 pt-16 text-center sm:pb-24 sm:pt-24">
          <p className="eyebrow">LLM cost intelligence</p>

          <h1 className="mx-auto mt-5 max-w-4xl text-4xl font-bold leading-[1.06] tracking-tight text-white sm:text-5xl lg:text-6xl">
            Make every AI token <span className="text-blue-400">count.</span>
          </h1>

          <p className="mx-auto mt-6 max-w-2xl text-base leading-7 text-slate-400 sm:text-lg">
            Understand your LLM spending, compare model costs, and identify
            practical opportunities to reduce your AI infrastructure expenses.
          </p>

          <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <a
              href="#workload-analyzer"
              className="btn btn-primary btn-lg w-full sm:w-auto"
            >
              Analyze your AI costs
              <span aria-hidden="true">→</span>
            </a>
            <a
              href="#how-it-works"
              className="btn btn-secondary btn-lg w-full sm:w-auto"
            >
              Explore how it works
            </a>
          </div>

          <p className="mt-5 text-sm text-slate-400">
            Free to use · No login required · Nothing is applied without your
            review
          </p>

          {/* PROVIDER COVERAGE */}
          <div id="coverage" className="mx-auto mt-16 max-w-3xl scroll-mt-24">
            <p className="text-xs font-medium uppercase tracking-widest text-slate-400">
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

            <p className="mt-4 text-xs leading-5 text-slate-400">
              Estimates are calculated from a curated catalog of active models.
              Only models with verified pricing are included.
            </p>
          </div>
        </section>

        {/* HOW IT WORKS */}
        <section
          id="how-it-works"
          className="scroll-mt-20 border-t border-slate-800/70"
        >
          <div className="page-shell py-16 sm:py-20">
            <div className="mx-auto max-w-2xl text-center">
              <p className="eyebrow">How it works</p>
              <h2 className="mt-3 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                From workload description to cost decisions
              </h2>
              <p className="mt-4 leading-7 text-slate-400">
                Four steps, entirely in your browser and with no account
                required.
              </p>
            </div>

            <ol className="mt-12 grid gap-x-8 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
              {steps.map((step, index) => (
                <li key={step.title} className="border-t border-slate-800 pt-5">
                  <span className="text-sm font-semibold tabular-nums text-blue-400">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                  <h3 className="mt-3 text-base font-semibold text-white">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-sm leading-6 text-slate-400">
                    {step.description}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* CAPABILITIES */}
        <section
          id="capabilities"
          className="scroll-mt-20 border-t border-slate-800/70"
        >
          <div className="page-shell py-16 sm:py-20">
            <div className="mx-auto max-w-2xl text-center">
              <p className="eyebrow">Capabilities</p>
              <h2 className="mt-3 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                Built to make AI spend legible
              </h2>
              <p className="mt-4 leading-7 text-slate-400">
                The same analysis tools are used throughout the app — from
                intake through to the results dashboard and shared reports.
              </p>
            </div>

            <ul className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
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

                  <h3 className="mt-4 text-base font-semibold text-white">
                    {feature.title}
                  </h3>
                  <p className="mt-2 text-sm leading-6 text-slate-400">
                    {feature.description}
                  </p>
                </li>
              ))}

              <li className="flex flex-col justify-between rounded-xl border border-blue-900/50 bg-blue-950/30 p-6">
                <div>
                  <h3 className="text-base font-semibold text-white">
                    Start with your own workloads
                  </h3>
                  <p className="mt-2 text-sm leading-6 text-slate-300">
                    Estimate your current spend and potential savings in a few
                    minutes.
                  </p>
                </div>

                <a
                  href="#workload-analyzer"
                  className="btn btn-primary mt-6"
                >
                  Analyze your AI costs
                </a>
              </li>
            </ul>
          </div>
        </section>

        <WorkloadForm />
      </main>

      <footer className="border-t border-slate-800/80">
        <div className="page-shell flex flex-col gap-3 py-10 text-sm sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="font-semibold tracking-tight text-white">
              Token<span className="text-blue-400">Tuner</span>
            </span>
            <span className="text-slate-400">LLM Cost Intelligence</span>
          </div>
          <p className="text-xs text-slate-400">
            Estimates only — actual provider billing may differ.
          </p>
        </div>
      </footer>
    </div>
  );
}
