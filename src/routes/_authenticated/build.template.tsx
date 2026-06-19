import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ThemeToggle } from "@/components/ThemeToggle";
import { ResumePreview } from "@/components/resume/ResumePreview";
import { useResumeStore } from "@/lib/resume/store";
import { templateList, type TemplateId } from "@/lib/resume/template-config";
import { useHydrated } from "@/hooks/use-hydrated";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/build/template")({
  head: () => ({
    meta: [
      { title: "Choose template · Resume Builder Pro" },
      { name: "description", content: "Pick a visual style for your resume. Your data stays the same." },
    ],
  }),
  component: TemplatePicker,
});

function TemplatePicker() {
  const hydrated = useHydrated();
  const navigate = useNavigate();
  const { data, selectedSections, templateId, setTemplateId } = useResumeStore();

  if (!hydrated) return <div className="grid min-h-dvh place-items-center text-muted-foreground">Loading…</div>;

  const pick = (id: TemplateId) => setTemplateId(id);

  return (
    <div className="min-h-dvh bg-background">
      <header className="sticky top-0 z-30 border-b bg-background/80 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
          <Button asChild variant="ghost" size="sm">
            <Link to="/build/form"><ArrowLeft className="mr-1 h-4 w-4" />Back</Link>
          </Button>
          <h1 className="font-semibold">Choose Template</h1>
          <ThemeToggle />
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8">
        <div className="mb-6">
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">Pick your style</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Templates are visual only — your data, sections and order never change. You can switch any time.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {templateList.map((t) => {
            const selected = templateId === t.id;
            return (
              <Card
                key={t.id}
                onClick={() => pick(t.id)}
                className={cn(
                  "cursor-pointer overflow-hidden transition hover:shadow-md",
                  selected && "ring-2 ring-primary",
                )}
              >
                <div className="relative">
                  <ResumePreview data={data} selectedSections={selectedSections} templateId={t.id} thumbnail />
                  {selected && (
                    <div className="absolute right-2 top-2 grid h-7 w-7 place-items-center rounded-full bg-primary text-primary-foreground shadow">
                      <Check className="h-4 w-4" />
                    </div>
                  )}
                </div>
                <div className="space-y-1 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold">{t.name}</p>
                    {t.supportsPhoto ? (
                      <Badge variant="secondary" className="text-[10px]">Photo</Badge>
                    ) : (
                      <Badge variant="outline" className="text-[10px]">ATS</Badge>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground">{t.description}</p>
                </div>
              </Card>
            );
          })}
        </div>

        <div className="mt-8 flex justify-end gap-2">
          <Button variant="outline" asChild>
            <Link to="/build/form"><ArrowLeft className="mr-2 h-4 w-4" />Back to editor</Link>
          </Button>
          <Button onClick={() => navigate({ to: "/build/review" })}>
            Continue to Review<ArrowRight className="ml-2 h-4 w-4" />
          </Button>
        </div>
      </main>
    </div>
  );
}
