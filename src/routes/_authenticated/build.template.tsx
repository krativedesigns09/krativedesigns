import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ThemeToggle } from "@/components/ThemeToggle";
import { TemplateThumbnail } from "@/components/resume/TemplateThumbnail";
import { useResumeStore } from "@/lib/resume/store";
import { templateList, type TemplateId } from "@/lib/resume/template-config";
import { useHydrated } from "@/hooks/use-hydrated";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/build/template")({
  head: () => ({
    meta: [
      { title: "Choose template · Resume Builder Pro" },
      { name: "description", content: "Pick a visual style for your resume. Your data stays the same." },
      { property: "og:title", content: "Choose a resume template — Krative" },
      { property: "og:description", content: "Choose a visual style for your resume while keeping your content unchanged." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: TemplatePicker,
});

function TemplatePicker() {
  const hydrated = useHydrated();
  const navigate = useNavigate();
  const { selectedSections: _ss, templateId, setTemplateId } = useResumeStore();
  void _ss;

  if (!hydrated) return <div className="grid min-h-dvh place-items-center text-muted-foreground">Loading…</div>;

  const pick = (id: TemplateId) => setTemplateId(id);

  return (
    <div className="min-h-dvh bg-background">
      <header className="glass-panel sticky top-0 z-30 border-x-0 border-t-0">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
          <Button asChild variant="ghost" size="sm">
            <Link to="/build/order"><ArrowLeft className="mr-1 h-4 w-4" />Back</Link>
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

        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {templateList.map((t) => {
            const selected = templateId === t.id;
            return (
              <Card
                key={t.id}
                onClick={() => pick(t.id)}
                className={cn(
                  "cursor-pointer overflow-hidden p-2 transition-colors hover:bg-accent/30 sm:p-3",
                  selected && "ring-2 ring-primary",
                )}
              >
                <div className="relative">
                  <TemplateThumbnail tpl={t} />
                  {selected && (
                    <div className="absolute right-1.5 top-1.5 grid h-6 w-6 place-items-center rounded-full bg-primary text-primary-foreground shadow">
                      <Check className="h-3.5 w-3.5" />
                    </div>
                  )}
                </div>
                <div className="space-y-1 pt-2">
                  <div className="flex items-center justify-between gap-1.5">
                    <p className="truncate text-xs font-semibold sm:text-sm">{t.name}</p>
                    {t.supportsPhoto ? (
                      <Badge variant="secondary" className="shrink-0 text-[9px] sm:text-[10px]">Photo</Badge>
                    ) : (
                      <Badge variant="outline" className="shrink-0 text-[9px] sm:text-[10px]">ATS</Badge>
                    )}
                  </div>
                  <p className="line-clamp-2 text-[10px] leading-snug text-muted-foreground sm:text-xs">{t.description}</p>
                </div>
              </Card>
            );
          })}
        </div>

        <div className="mt-8 flex justify-end gap-2">
          <Button variant="outline" asChild>
            <Link to="/build/order"><ArrowLeft className="mr-2 h-4 w-4" />Reorder sections</Link>
          </Button>
          <Button onClick={() => navigate({ to: "/build/review" })}>
            Continue to Review<ArrowRight className="ml-2 h-4 w-4" />
          </Button>
        </div>
      </main>
    </div>
  );
}
