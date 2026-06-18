import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { ArrowRight, BadgeCheck, Briefcase, FileText, FolderGit2, GraduationCap, Heart, Languages, Link2, Lock, Sparkles, Star, User, Users, Wrench } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useResumeStore } from "@/lib/resume/store";
import { SECTIONS } from "@/lib/resume/types";
import type { SectionKey } from "@/lib/resume/types";
import { adminConfig } from "@/lib/resume/admin-config";

export const Route = createFileRoute("/_authenticated/build/sections")({
  head: () => ({
    meta: [
      { title: "Choose sections · Resume Builder Pro" },
      { name: "description", content: "Pick the sections you want in your resume." },
    ],
  }),
  component: SectionsPicker,
});

const ICONS: Record<SectionKey, React.ComponentType<{ className?: string }>> = {
  personal: User,
  summary: Sparkles,
  experience: Briefcase,
  education: GraduationCap,
  skills: Wrench,
  projects: FolderGit2,
  certifications: BadgeCheck,
  achievements: Star,
  languages: Languages,
  volunteer: Heart,
  interests: Heart,
  references: Users,
  social: Link2,
};

function SectionsPicker() {
  const { selectedSections, setSelectedSections, setStep } = useResumeStore();
  const navigate = useNavigate();

  const toggle = (key: SectionKey) => {
    if (key === "personal") return;
    setSelectedSections(
      selectedSections.includes(key) ? selectedSections.filter((k) => k !== key) : [...selectedSections, key],
    );
  };

  const onContinue = () => {
    setStep(0);
    navigate({ to: "/build/form" });
  };

  return (
    <div className="min-h-dvh bg-background">
      <header className="border-b">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
          <Link to="/" className="font-semibold">{adminConfig.brand.name}</Link>
          <ThemeToggle />
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-10">
        <div className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Pick your sections</h1>
          <p className="mt-2 text-muted-foreground">Toggle on only what's relevant. Your resume rebuilds itself.</p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {SECTIONS.map((s, i) => {
            const Icon = ICONS[s.key] ?? FileText;
            const on = selectedSections.includes(s.key);
            return (
              <motion.label
                key={s.key}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.02 }}
                className={`flex cursor-pointer items-start gap-4 rounded-2xl border bg-card p-4 transition hover:shadow-sm ${on ? "ring-2 ring-primary" : ""}`}
              >
                <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                  <Icon className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="font-medium">{s.title}</p>
                    {s.mandatory && <Badge variant="secondary" className="gap-1"><Lock className="h-3 w-3" />Required</Badge>}
                  </div>
                  <p className="text-sm text-muted-foreground">{s.description}</p>
                </div>
                <Switch checked={on} disabled={!!s.mandatory} onCheckedChange={() => toggle(s.key)} aria-label={`Toggle ${s.title}`} />
              </motion.label>
            );
          })}
        </div>

        <div className="mt-8 flex justify-between">
          <Button variant="ghost" asChild><Link to="/services">Back</Link></Button>
          <Button size="lg" onClick={onContinue}>Continue <ArrowRight className="ml-2 h-4 w-4" /></Button>
        </div>
      </main>
    </div>
  );
}
