// ============================================================
// src/routes/_authenticated/build.sections.tsx
// ============================================================
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { SectionsGuidePanel } from "@/components/builder/BuilderContentPanels";
import { motion } from "framer-motion";
import {
  ArrowRight, BadgeCheck, Briefcase, ChevronDown, ChevronRight,
  FileText, FolderGit2, GraduationCap, Heart, Languages, Link2,
  Lock, Sparkles, Star, User, Users, Wrench,
} from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useResumeStore } from "@/lib/resume/store";
import { SECTIONS, ADDITIONAL_SECTION_GROUPS } from "@/lib/resume/types";
import type { SectionKey } from "@/lib/resume/types";
import { adminConfig } from "@/lib/resume/admin-config";

export const Route = createFileRoute("/_authenticated/build/sections")({
  head: () => ({
    meta: [
      { title: "Choose sections · Resume Builder Pro" },
      { name: "description", content: "Pick the sections you want in your resume." },
      { property: "og:title", content: "Choose resume sections — Krative" },
      { property: "og:description", content: "Select the sections to include in your Krative resume." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: SectionsPicker,
});

const ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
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

interface SectionCardProps {
  sKey: SectionKey;
  title: string;
  description: string;
  mandatory?: boolean;
  on: boolean;
  onToggle: () => void;
  index: number;
}

function SectionCard({ sKey, title, description, mandatory, on, onToggle, index }: SectionCardProps) {
  const Icon = ICONS[sKey] ?? FileText;
  return (
    <motion.label
      key={sKey}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.015 }}
      className={`flex cursor-pointer items-start gap-4 rounded-lg border bg-card/75 p-4 transition-colors hover:bg-accent/35 ${on ? "ring-2 ring-primary/70" : ""}`}
    >
      <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
        <Icon className="h-5 w-5" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <p className="font-medium">{title}</p>
          {mandatory && (
            <Badge variant="secondary" className="gap-1">
              <Lock className="h-3 w-3" />Required
            </Badge>
          )}
        </div>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      <Switch
        checked={on}
        disabled={!!mandatory}
        onCheckedChange={onToggle}
        aria-label={`Toggle ${title}`}
      />
    </motion.label>
  );
}

function SectionsPicker() {
  const { selectedSections, setSelectedSections, setStep } = useResumeStore();
  const navigate = useNavigate();
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});

  const toggle = (key: SectionKey) => {
    if (key === "personal") return;
    setSelectedSections(
      selectedSections.includes(key)
        ? selectedSections.filter((k) => k !== key)
        : [...selectedSections, key],
    );
  };

  const toggleGroup = (group: string) =>
    setOpenGroups((prev) => ({ ...prev, [group]: !prev[group] }));

  const onContinue = () => {
    setStep(0);
    navigate({ to: "/build/form" });
  };

  let cardIndex = 0;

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

        {/* Core sections */}
        <div className="grid gap-3 sm:grid-cols-2">
          {SECTIONS.map((s) => {
            const on = selectedSections.includes(s.key);
            return (
              <SectionCard
                key={s.key}
                sKey={s.key}
                title={s.title}
                description={s.description}
                mandatory={s.mandatory}
                on={on}
                onToggle={() => toggle(s.key)}
                index={cardIndex++}
              />
            );
          })}
        </div>

        {/* Additional collapsible groups */}
        <div className="mt-8 space-y-3">
          <h2 className="text-lg font-semibold">Additional Sections</h2>
          {ADDITIONAL_SECTION_GROUPS.map((group) => {
            const isOpen = !!openGroups[group.group];
            const activeCount = group.sections.filter((s) => selectedSections.includes(s.key)).length;
            return (
              <div key={group.group} className="rounded-lg border border-border/75 bg-card/65">
                <button
                  type="button"
                  onClick={() => toggleGroup(group.group)}
                  className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left"
                >
                  <div className="flex items-center gap-3">
                    <span className="font-medium">{group.group}</span>
                    {activeCount > 0 && (
                      <Badge variant="default" className="h-5 px-1.5 text-xs">
                        {activeCount} selected
                      </Badge>
                    )}
                  </div>
                  {isOpen
                    ? <ChevronDown className="h-4 w-4 text-muted-foreground" />
                    : <ChevronRight className="h-4 w-4 text-muted-foreground" />
                  }
                </button>
                {isOpen && (
                  <div className="grid gap-3 border-t p-4 sm:grid-cols-2">
                    {group.sections.map((s) => {
                      const on = selectedSections.includes(s.key);
                      return (
                        <SectionCard
                          key={s.key}
                          sKey={s.key}
                          title={s.title}
                          description={s.description}
                          on={on}
                          onToggle={() => toggle(s.key)}
                          index={cardIndex++}
                        />
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="mt-8 flex justify-between">
          <Button variant="ghost" asChild><Link to="/services">Back</Link></Button>
          <Button size="lg" onClick={onContinue}>
            Continue <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
        </div>

        <SectionsGuidePanel />
      </main>
    </div>
  );
}
