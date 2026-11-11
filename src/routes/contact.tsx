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
      <div className="mx-auto max-w-3xl px-5 py-16 sm:px-8">
        <Button asChild variant="ghost" size="sm" className="mb-4"><Link to="/">← Home</Link></Button>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Contact us</h1>
        <p className="mt-6 leading-7 text-muted-foreground">Have a question, suggestion or feedback? We'd love to hear from you.</p>
        <a href={`mailto:${settings.content.contactEmail}`} className="mt-7 inline-flex min-h-11 items-center gap-2 rounded-lg border border-border/75 bg-card/65 px-4 py-3 text-sm font-medium transition-colors hover:bg-accent">
          <Mail className="h-4 w-4" />
          {settings.content.contactEmail}
        </a>
      </div>
      <SiteFooter />
    </div>
  );
}
