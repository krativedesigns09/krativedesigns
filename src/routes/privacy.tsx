import { createFileRoute, Link } from "@tanstack/react-router";
import { useSiteSettings } from "@/components/SiteSettingsProvider";
import { SiteFooter } from "@/components/SiteFooter";
import { Button } from "@/components/ui/button";
import { getPublicSiteSettings } from "@/lib/public-content.functions";
import { absoluteSiteUrl } from "@/lib/site-url";

export const Route = createFileRoute("/privacy")({
  loader: () => getPublicSiteSettings(),
  head: () => ({
    meta: [
      { title: "Privacy Policy — Resume Builder Pro" },
      { name: "description", content: "How we handle your data." },
      { property: "og:title", content: "Privacy Policy — Resume Builder Pro" },
      { property: "og:description", content: "How we handle your data." },
      { property: "og:url", content: absoluteSiteUrl("/privacy") },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: absoluteSiteUrl("/privacy") }],
  }),
  component: Page,
});

function Page() {
  const settings = Route.useLoaderData() ?? useSiteSettings().settings;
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
