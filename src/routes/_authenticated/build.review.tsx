import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, ArrowUpDown, LayoutTemplate, Pencil, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useResumeStore } from "@/lib/resume/store";
import { ResumePreview } from "@/components/resume/ResumePreview";
import { DownloadButtons } from "@/components/resume/DownloadButtons";
import { SectionManager } from "@/components/resume/SectionManager";
import { useHydrated } from "@/hooks/use-hydrated";
import { SECTIONS, ADDITIONAL_SECTION_GROUPS } from "@/lib/resume/types";
import { adminConfig } from "@/lib/resume/admin-config";
import { getTemplate } from "@/lib/resume/template-config";
import { ResourceLinksPanel, DownloadFaqPanel } from "@/components/builder/BuilderContentPanels";

export const Route = createFileRoute("/_authenticated/build/review")({
  head: () => ({
    meta: [
      { title: "Review & download · Resume Builder Pro" },
      { name: "description", content: "Review your resume and download as PDF or DOCX." },
      { property: "og:title", content: "Review your resume — Krative" },
      { property: "og:description", content: "Review your resume and download your finished document." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Review,
});

// FIX: Same root cause as build.form.tsx — SECTIONS only contains 13 core entries.
// Additional sections selected from ADDITIONAL_SECTION_GROUPS would not be found
// by SECTIONS.find(), causing those section buttons to silently disappear from
// the review sidebar (the `if (!meta) return null` guard hid them instead of
// crashing, but the edit buttons for e.g. "Leadership", "Research" were missing).
const ALL_SECTIONS = [
  ...SECTIONS,
  ...ADDITIONAL_SECTION_GROUPS.flatMap((g) => g.sections),
];

function Review() {
  const hydrated = useHydrated();
  const { selectedSections, data, templateId, setStep, reset } = useResumeStore();
  const navigate = useNavigate();
  if (!hydrated) return <div className="grid min-h-dvh place-items-center text-muted-foreground">Loading…</div>;

  const jumpTo = (idx: number) => { setStep(idx); navigate({ to: "/build/form" }); };
  const tpl = getTemplate(templateId);

  return (
    <div className="min-h-dvh bg-background">
      <header className="glass-panel sticky top-0 z-30 border-x-0 border-t-0">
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
          <div className="rounded-lg border border-border/70 bg-card/70 p-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Template</p>
            <div className="mt-1 flex items-center justify-between gap-2">
              <p className="truncate text-sm font-medium">{tpl.name}</p>
              <Badge variant="secondary" className="text-[10px]">{tpl.supportsPhoto ? "Photo" : "ATS"}</Badge>
            </div>
            <Button asChild size="sm" variant="outline" className="mt-2 w-full">
              <Link to="/build/template"><LayoutTemplate className="mr-1.5 h-3.5 w-3.5" />Change template</Link>
            </Button>
          </div>

          <h2 className="mb-2 pt-2 text-sm font-semibold uppercase tracking-wider text-muted-foreground">Sections</h2>
          {selectedSections.map((key, idx) => {
            const meta = ALL_SECTIONS.find((s) => s.key === key);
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
          <div className="space-y-2 pt-4">
            <SectionManager className="w-full" align="start" />
            <Button variant="outline" asChild className="w-full">
              <Link to="/build/order"><ArrowUpDown className="mr-2 h-4 w-4" />Reorder sections</Link>
            </Button>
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
          <div className="overflow-auto border border-border/70 bg-muted/20 p-2 sm:p-4">
            <ResumePreview data={data} selectedSections={selectedSections} templateId={templateId} />
          </div>

          <ResourceLinksPanel />
          <DownloadFaqPanel />
        </section>
      </main>
    </div>
  );
}
