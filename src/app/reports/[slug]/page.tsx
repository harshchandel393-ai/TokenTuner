import { Suspense } from "react";
import SharedReportViewer from "@/components/shared-report-viewer";

type PageProps = {
  params: Promise<{
    slug: string;
  }>;
};

async function ReportContent({ params }: PageProps) {
  const { slug } = await params;
  return <SharedReportViewer slug={slug} />;
}

export default function SharedReportPage({ params }: PageProps) {
  return (
    <Suspense
      fallback={
        <main className="page-shell py-24">
          <div
            role="status"
            aria-live="polite"
            className="surface flex flex-col items-center gap-4 p-12 text-center"
          >
            <span
              aria-hidden="true"
              className="h-8 w-8 animate-spin rounded-full border-2 border-slate-800 border-t-blue-500"
            />
            <p className="text-sm text-slate-400">Loading shared report…</p>
          </div>
        </main>
      }
    >
      <ReportContent params={params} />
    </Suspense>
  );
}
