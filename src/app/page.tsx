
export default function Home() {
  return (
    <main className="min-h-screen bg-slate-950 text-white">
      <nav className="flex items-center justify-between px-8 py-6 border-b border-slate-800">
        <h1 className="text-2xl font-bold">
          Token<span className="text-blue-500">Tuner</span>
        </h1>
        <span className="text-sm text-slate-400">
          LLM Cost Intelligence
        </span>
      </nav>

      <section className="max-w-5xl mx-auto px-6 py-24 text-center">
        <p className="text-blue-400 font-medium mb-5">
          OPTIMIZE YOUR AI SPENDING
        </p>

        <h2 className="text-5xl md:text-6xl font-bold leading-tight">
          Stop overpaying for
          <span className="text-blue-500"> AI APIs.</span>
        </h2>

        <p className="mt-6 text-slate-400 text-lg max-w-2xl mx-auto">
          Analyze your LLM workloads, discover cheaper models,
          and calculate your potential AI infrastructure savings.
        </p>

        <button className="mt-10 rounded-lg bg-blue-600 px-8 py-4 font-semibold hover:bg-blue-500">
          Analyze My AI Costs →
        </button>

        <p className="mt-5 text-sm text-slate-500">
          Free to use · No login required
        </p>
      </section>
    </main>
  );
}
