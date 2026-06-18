import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Pencil, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useResumeStore } from "@/lib/resume/store";
import { ResumePreview } from "@/components/resume/ResumePreview";
import { DownloadButtons } from "@/components/resume/DownloadButtons";
import { useHydrated } from "@/hooks/use-hydrated";
import { SECTIONS } from "@/lib/resume/types";
import { adminConfig } from "@/lib/resume/admin-config";

export const Route = createFileRoute("/_authenticated/build/review")({
  head: () => ({
    meta: [
      { title: "Review & download · Resume Builder Pro" },
      { name: "description", content: "Review your resume and download as PDF or DOCX." },
    ],
  }),
  component: Review,
});

function Review() {
  const hydrated = useHydrated();
  const { selectedSections, data, setStep, reset } = useResumeStore();
  const navigate = useNavigate();
  if (!hydrated) return <div className="grid min-h-dvh place-items-center text-muted-foreground">Loading…</div>;

  const jumpTo = (idx: number) => { setStep(idx); navigate({ to: "/build/form" }); };

  return (
    <div className="min-h-dvh bg-background">
      <header className="sticky top-0 z-30 border-b bg-background/80 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4">
          <Link to="/" className="font-semibold">{adminConfig.brand.name}</Link>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={() => { if (confirm("Reset your resume?")) reset(); }}>
              <RotateCcw className="mr-2 h-4 w-4" />Reset
            </Button>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-7xl gap-6 px-4 py-8 lg:grid-cols-[280px_minmax(0,1fr)]">
        <aside className="space-y-2">
          <h2 className="mb-2 text-sm font-semibold uppercase tracking-wider text-muted-foreground">Sections</h2>
          {selectedSections.map((key, idx) => {
            const meta = SECTIONS.find((s) => s.key === key);
            if (!meta) return null;
            return (
              <button
                key={key}
                onClick={() => jumpTo(idx)}
                className="flex w-full items-center justify-between rounded-lg border bg-card px-3 py-2 text-left text-sm transition hover:bg-accent"
              >
                {meta.title}
                <Pencil className="h-3.5 w-3.5 text-muted-foreground" />
              </button>
            );
          })}
          <div className="pt-4">
            <Button variant="outline" asChild className="w-full">
              <Link to="/build/sections"><ArrowLeft className="mr-2 h-4 w-4" />Change sections</Link>
            </Button>
          </div>
        </aside>

        <section>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Review & download</h1>
              <p className="text-sm text-muted-foreground">Click any section on the left to edit. Changes save automatically.</p>
            </div>
            <DownloadButtons />
          </div>
          <div className="overflow-auto rounded-2xl border bg-muted/20 p-4">
            <ResumePreview data={data} selectedSections={selectedSections} />
          </div>
        </section>
      </main>
    </div>
  );
}
