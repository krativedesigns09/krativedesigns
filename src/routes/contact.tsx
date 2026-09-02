import { createFileRoute, Link } from "@tanstack/react-router";
import { useSiteSettings } from "@/components/SiteSettingsProvider";
import { SiteFooter } from "@/components/SiteFooter";
import { Button } from "@/components/ui/button";
import { Mail } from "lucide-react";
import { getPublicSiteSettings } from "@/lib/public-content.functions";
import { absoluteSiteUrl } from "@/lib/site-url";

export const Route = createFileRoute("/contact")({
  loader: () => getPublicSiteSettings(),
  head: () => ({
    meta: [
      { title: "Contact — Resume Builder Pro" },
      { name: "description", content: "Get in touch with the team." },
      { property: "og:title", content: "Contact — Resume Builder Pro" },
      { property: "og:description", content: "Get in touch with the team." },
      { property: "og:url", content: absoluteSiteUrl("/contact") },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: absoluteSiteUrl("/contact") }],
  }),
  component: Page,
});

function Page() {
  const settings = Route.useLoaderData() ?? useSiteSettings().settings;
  return (
    <div className="min-h-dvh bg-background">
      <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
        <Button asChild variant="ghost" size="sm" className="mb-4"><Link to="/">← Home</Link></Button>
        <h1 className="text-4xl font-bold tracking-tight">Contact us</h1>
        <p className="mt-6 text-muted-foreground">Have a question, suggestion or feedback? We'd love to hear from you.</p>
        <a href={`mailto:${settings.content.contactEmail}`} className="mt-6 inline-flex items-center gap-2 rounded-lg border bg-card px-4 py-3 text-sm font-medium hover:bg-accent">
          <Mail className="h-4 w-4" />
          {settings.content.contactEmail}
        </a>
      </div>
      <SiteFooter />
    </div>
  );
}
