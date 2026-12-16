
import WorkloadForm from "@/components/workload-form";

export default function Home() {
  return (
    <main className="min-h-screen bg-slate-950 text-white">
      <nav className="flex items-center justify-between border-b border-slate-800 px-8 py-6">
        <h1 className="text-2xl font-bold">
          Token<span className="text-blue-500">Tuner</span>
        </h1>

        <span className="text-sm text-slate-400">
          LLM Cost Intelligence
        </span>
      </nav>

      <section className="mx-auto max-w-5xl px-6 py-24 text-center">
        <p className="mb-5 font-medium text-blue-400">
          OPTIMIZE YOUR AI SPENDING
        </p>

        <h2 className="text-5xl font-bold leading-tight md:text-6xl">
          Stop overpaying for
          <span className="text-blue-500"> AI APIs.</span>
        </h2>

        <p className="mx-auto mt-6 max-w-2xl text-lg text-slate-400">
          Analyze your LLM workloads, discover cheaper models,
          and calculate your potential AI infrastructure savings.
        </p>

        <a
          href="#workload-analyzer"
          className="mt-10 inline-block rounded-lg bg-blue-600 px-8 py-4 font-semibold transition hover:bg-blue-500"
        >
          Analyze My AI Costs →
        </a>

        <p className="mt-5 text-sm text-slate-500">
          Free to use · No login required
        </p>
      </section>

      <WorkloadForm />

      <footer className="border-t border-slate-800 px-6 py-8 text-center text-sm text-slate-500">
        © 2026 TokenTuner. LLM Cost Intelligence.
      </footer>
    </main>
  );
}
