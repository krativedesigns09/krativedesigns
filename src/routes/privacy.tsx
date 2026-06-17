import { createFileRoute, Link } from "@tanstack/react-router";
import { useSiteSettings } from "@/components/SiteSettingsProvider";
import { SiteFooter } from "@/components/SiteFooter";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [{ title: "Privacy Policy — Resume Builder Pro" }, { name: "description", content: "How we handle your data." }],
    links: [{ rel: "canonical", href: "https://krativedesigns.lovable.app/privacy" }],
  }),
  component: Page,
});

function Page() {
  const { settings } = useSiteSettings();
  return (
    <div className="min-h-dvh bg-background">
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <Button asChild variant="ghost" size="sm" className="mb-4"><Link to="/">← Home</Link></Button>
        <h1 className="text-4xl font-bold tracking-tight">Privacy Policy</h1>
        <p className="mt-6 whitespace-pre-wrap text-muted-foreground">{settings.content.privacy}</p>
      </div>
      <SiteFooter />
    </div>
  );
}
