import { createFileRoute, Link } from "@tanstack/react-router";
import { useSiteSettings } from "@/components/SiteSettingsProvider";
import { SiteFooter } from "@/components/SiteFooter";
import { Button } from "@/components/ui/button";
import { getPublicSiteSettings } from "@/lib/public-content.functions";
import { absoluteSiteUrl } from "@/lib/site-url";

export const Route = createFileRoute("/terms")({
  loader: () => getPublicSiteSettings(),
  head: () => ({
    meta: [
      { title: "Terms of Service — Resume Builder Pro" },
      { name: "description", content: "Terms of using the resume builder." },
      { property: "og:title", content: "Terms of Service — Resume Builder Pro" },
      { property: "og:description", content: "Terms of using the resume builder." },
      { property: "og:url", content: absoluteSiteUrl("/terms") },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: absoluteSiteUrl("/terms") }],
  }),
  component: Page,
});

function Page() {
  const settings = Route.useLoaderData() ?? useSiteSettings().settings;
  return (
    <div className="min-h-dvh bg-background">
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <Button asChild variant="ghost" size="sm" className="mb-4"><Link to="/">← Home</Link></Button>
        <h1 className="text-4xl font-bold tracking-tight">Terms of Service</h1>
        <p className="mt-6 whitespace-pre-wrap text-muted-foreground">{settings.content.terms}</p>
      </div>
      <SiteFooter />
    </div>
  );
}
