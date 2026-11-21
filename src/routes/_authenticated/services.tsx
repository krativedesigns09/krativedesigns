import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { ArrowRight, FileText, Layers, Briefcase, GraduationCap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ThemeToggle } from "@/components/ThemeToggle";
import { adminConfig } from "@/lib/resume/admin-config";

export const Route = createFileRoute("/_authenticated/services")({
  head: () => ({
    meta: [
      { title: "Choose a service · Resume Builder Pro" },
      { name: "description", content: "Pick a service to start building." },
      { property: "og:title", content: "Choose a service — Krative" },
      { property: "og:description", content: "Choose a resume service to start building with Krative." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Services,
});

const iconMap = { resume: FileText, "cover-letter": Layers, portfolio: Briefcase, cv: GraduationCap } as const;

function Services() {
  const navigate = useNavigate();
  return (
    <div className="min-h-dvh bg-background">
      <header className="glass-panel sticky top-0 z-30 border-x-0 border-t-0">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
          <Link to="/" className="font-semibold">{adminConfig.brand.name}</Link>
          <ThemeToggle />
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-5 py-14 sm:px-8">
        <div className="mb-12 text-center">
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">What are we building today?</h1>
          <p className="mt-2 text-muted-foreground">Pick a service to get started. More coming soon.</p>
        </div>
        <div className="grid gap-x-8 gap-y-0 sm:grid-cols-2 lg:grid-cols-3">
          {adminConfig.services.map((svc, i) => {
            const Icon = iconMap[svc.id as keyof typeof iconMap] ?? FileText;
            return (
              <motion.button
                key={svc.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                disabled={!svc.available}
                onClick={() => svc.available && navigate({ to: svc.href })}
                className="group relative flex min-h-48 flex-col items-start gap-4 border-b border-border/70 bg-transparent p-5 text-left transition-colors hover:bg-accent/20 disabled:cursor-not-allowed disabled:opacity-60 sm:px-3"
              >
                <div className="grid h-10 w-10 place-items-center rounded-lg border border-border/70 bg-card/70 text-primary">
                  <Icon className="h-5 w-5" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold">{svc.title}</h3>
                    {!svc.available && <Badge variant="secondary">Soon</Badge>}
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">{svc.description}</p>
                </div>
                {svc.available && (
                  <span className="inline-flex items-center text-sm font-medium text-primary">
                    Start <ArrowRight className="ml-1 h-4 w-4 transition group-hover:translate-x-0.5" />
                  </span>
                )}
              </motion.button>
            );
          })}
        </div>
        <div className="mt-10 text-center">
          <Button variant="ghost" asChild><Link to="/">Back to home</Link></Button>
        </div>
      </main>
    </div>
  );
}
