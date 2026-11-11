import { createFileRoute, Link } from "@tanstack/react-router";
import { useSiteSettings } from "@/components/SiteSettingsProvider";
import { SiteFooter } from "@/components/SiteFooter";
import { Button } from "@/components/ui/button";
import { getPublicSiteSettings } from "@/lib/public-content.functions";
import { absoluteSiteUrl } from "@/lib/site-url";

export const Route = createFileRoute("/about")({
  loader: () => getPublicSiteSettings(),
  head: () => ({
    meta: [
      { title: "About — Resume Builder Pro" },
      { name: "description", content: "Learn about Resume Builder Pro and our mission." },
      { property: "og:title", content: "About — Resume Builder Pro" },
      { property: "og:description", content: "Learn about Resume Builder Pro and our mission." },
      { property: "og:url", content: absoluteSiteUrl("/about") },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: absoluteSiteUrl("/about") }],
  }),
  component: AboutPage,
});

function AboutPage() {
  const settings = Route.useLoaderData() ?? useSiteSettings().settings;
  return (
    <div className="min-h-dvh bg-background">
      <div className="mx-auto max-w-3xl px-5 py-16 sm:px-8">
        <Button asChild variant="ghost" size="sm" className="mb-4"><Link to="/">← Home</Link></Button>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">About {settings.brand.name}</h1>
        <p className="mt-7 whitespace-pre-wrap text-[15px] leading-7 text-muted-foreground">{settings.content.about}</p>
      </div>
      <SiteFooter />
    </div>
  );
}
