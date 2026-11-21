import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, useMemo } from "react";
import { ArrowLeft, ArrowRight, Eye, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle, DrawerTrigger } from "@/components/ui/drawer";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useResumeStore } from "@/lib/resume/store";
import { SECTIONS, ADDITIONAL_SECTION_GROUPS } from "@/lib/resume/types";
import { completionPercent } from "@/lib/resume/helpers";
import { SectionForm } from "@/components/resume/SectionForm";
import { ResumePreview } from "@/components/resume/ResumePreview";
import { SectionManager } from "@/components/resume/SectionManager";
import { useHydrated } from "@/hooks/use-hydrated";
import { adminConfig } from "@/lib/resume/admin-config";
import { SummaryGuidePanel } from "@/components/builder/BuilderContentPanels";

export const Route = createFileRoute("/_authenticated/build/form")({
  head: () => ({
    meta: [
      { title: "Build your resume · Resume Builder Pro" },
      { name: "description", content: "Fill in your details, one section at a time." },
      { property: "og:title", content: "Build your resume — Krative" },
      { property: "og:description", content: "Enter your resume information section by section with Krative." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: BuildForm,
});

// FIX: Merge core SECTIONS with all sections from ADDITIONAL_SECTION_GROUPS into
// a single flat lookup array. Previously, build.form.tsx only searched SECTIONS
// (13 core entries), so any "additional" section key selected in the picker
// (e.g. internships, leadership, research, awards...) returned undefined from
// SECTIONS.find() → !meta was true → the component was permanently stuck on
// the "Loading…" fallback screen.
const ALL_SECTIONS = [
  ...SECTIONS,
  ...ADDITIONAL_SECTION_GROUPS.flatMap((g) => g.sections),
];

function BuildForm() {
  const hydrated = useHydrated();
  const { selectedSections, data, currentStep, setStep } = useResumeStore();
  const navigate = useNavigate();

  // Follow the user's own section order (personal always first) so the form,
  // the preview and the exported files stay in sync.
  const orderedKeys = useMemo(
    () => ["personal" as const, ...selectedSections.filter((k) => k !== "personal")],
    [selectedSections],
  );

  const step = Math.min(currentStep, Math.max(0, orderedKeys.length - 1));
  const sectionKey = orderedKeys[step];
  const meta = ALL_SECTIONS.find((s) => s.key === sectionKey);
  const nextKey = orderedKeys[step + 1];
  const nextMeta = nextKey ? ALL_SECTIONS.find((s) => s.key === nextKey) : null;

  const percent = hydrated ? completionPercent(orderedKeys, data) : 0;

  useEffect(() => {
    if (hydrated && orderedKeys.length === 0) navigate({ to: "/build/sections" });
  }, [hydrated, orderedKeys.length, navigate]);

  if (!hydrated || !meta) {
    return (
      <div className="grid min-h-dvh place-items-center text-muted-foreground">Loading…</div>
    );
  }

  const goNext = () => {
    if (step >= orderedKeys.length - 1) navigate({ to: "/build/order" });
    else setStep(step + 1);
  };
  const goPrev = () => {
    if (step > 0) setStep(step - 1);
  };

  return (
    <div className="min-h-dvh bg-background">
      <header className="glass-panel sticky top-0 z-30 border-x-0 border-t-0">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <Link to="/" className="hidden font-semibold sm:block">{adminConfig.brand.name}</Link>
            <div className="text-sm text-muted-foreground">
              Step <span className="font-semibold text-foreground">{step + 1}</span> of {orderedKeys.length}
            </div>
          </div>
          <div className="flex items-center gap-3">
            <SectionManager />
            <div className="flex w-44 items-center gap-2 sm:w-64">
              <Progress value={percent} className="h-1.5" />
              <span className="text-xs tabular-nums text-muted-foreground">{percent}%</span>
            </div>
            <Drawer>
              <DrawerTrigger asChild>
                <Button variant="outline" size="sm" className="lg:hidden"><Eye className="mr-2 h-4 w-4" />Preview</Button>
              </DrawerTrigger>
              <DrawerContent className="max-h-[92dvh]">
                <DrawerHeader><DrawerTitle>Live preview</DrawerTitle></DrawerHeader>
                <div className="overflow-hidden p-2">
                  <ResumePreview data={data} selectedSections={orderedKeys} />
                </div>
              </DrawerContent>
            </Drawer>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-7xl gap-6 px-4 py-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,520px)]">
        {/* Form card stack */}
        <section className="relative">
          {nextMeta && (
            <motion.div
              key={`peek-${nextKey}`}
              initial={{ opacity: 0, y: 16, scale: 0.97 }}
              animate={{ opacity: 0.5, y: 16, scale: 0.97 }}
              className="pointer-events-none absolute inset-x-4 top-4 rounded-lg border bg-card p-6 shadow-none"
              aria-hidden
            >
              <p className="text-xs uppercase tracking-wider text-muted-foreground">Up next</p>
              <p className="mt-1 font-semibold">{nextMeta.title}</p>
            </motion.div>
          )}

          <AnimatePresence mode="wait">
            <motion.div
              key={sectionKey}
              initial={{ opacity: 0, y: 24, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -24, scale: 0.98 }}
              transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
              className="relative rounded-lg border bg-card p-6 shadow-none sm:p-8"
            >
              <div className="mb-6">
                <p className="text-xs uppercase tracking-wider text-muted-foreground">Section</p>
                <h2 className="mt-1 text-2xl font-semibold tracking-tight">{meta.title}</h2>
                <p className="mt-1 text-sm text-muted-foreground">{meta.description}</p>
              </div>

              <SectionForm section={sectionKey} />

              <div className="mt-8 flex items-center justify-between border-t pt-4">
                <Button variant="ghost" onClick={goPrev} disabled={step === 0}>
                  <ArrowLeft className="mr-2 h-4 w-4" />Back
                </Button>
                <Button onClick={goNext}>
                  {step >= orderedKeys.length - 1 ? "Review" : "Save & continue"}
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </div>
            </motion.div>
          </AnimatePresence>

          {sectionKey === "summary" && <SummaryGuidePanel />}
        </section>

        {/* Live preview (desktop) */}
        <aside className="sticky top-24 hidden h-[calc(100dvh-7rem)] overflow-auto rounded-lg border border-border/70 bg-muted/25 p-4 lg:block">
          <div className="mb-2 flex items-center gap-2 px-2 text-xs text-muted-foreground">
            <FileText className="h-3.5 w-3.5" /> Live preview
          </div>
          <ResumePreview data={data} selectedSections={orderedKeys} />
        </aside>
      </main>
    </div>
  );
}
