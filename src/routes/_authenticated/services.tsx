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
    ],
  }),
  component: Services,
});

const iconMap = { resume: FileText, "cover-letter": Layers, portfolio: Briefcase, cv: GraduationCap } as const;

function Services() {
  const navigate = useNavigate();
  return (
    <div className="min-h-dvh bg-background">
      <header className="border-b">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
          <Link to="/" className="font-semibold">{adminConfig.brand.name}</Link>
          <ThemeToggle />
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-12">
        <div className="mb-10 text-center">
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">What are we building today?</h1>
          <p className="mt-2 text-muted-foreground">Pick a service to get started. More coming soon.</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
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
                className="group relative flex flex-col items-start gap-4 rounded-2xl border bg-card p-6 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md disabled:cursor-not-allowed disabled:opacity-60"
              >
                <div className="grid h-11 w-11 place-items-center rounded-xl bg-primary/10 text-primary">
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
