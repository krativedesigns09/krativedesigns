import { createFileRoute, Link } from "@tanstack/react-router";
import { useSiteSettings } from "@/components/SiteSettingsProvider";
import { SiteFooter } from "@/components/SiteFooter";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/disclaimer")({
  head: () => ({
    meta: [{ title: "Disclaimer — Resume Builder Pro" }, { name: "description", content: "Disclaimer of liability." }],
    links: [{ rel: "canonical", href: "https://krativedesigns.lovable.app/disclaimer" }],
  }),
  component: Page,
});

function Page() {
  const { settings } = useSiteSettings();
  return (
    <div className="min-h-dvh bg-background">
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <Button asChild variant="ghost" size="sm" className="mb-4"><Link to="/">← Home</Link></Button>
        <h1 className="text-4xl font-bold tracking-tight">Disclaimer</h1>
        <p className="mt-6 whitespace-pre-wrap text-muted-foreground">{settings.content.disclaimer}</p>
      </div>
      <SiteFooter />
    </div>
  );
}
