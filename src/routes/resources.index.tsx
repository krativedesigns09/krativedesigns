import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Search, BookOpen, ArrowRight, Tag } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SiteFooter } from "@/components/SiteFooter";
import { AdSlot } from "@/components/AdSlot";
import { getPublicResources } from "@/lib/public-content.functions";
import { absoluteSiteUrl } from "@/lib/site-url";

export const Route = createFileRoute("/resources/")({
  loader: () => getPublicResources(),
  head: () => ({
    meta: [
      { title: "Resources — Resume Builder Pro" },
      {
        name: "description",
        content:
          "Guides, tips, and resources to help you build a better resume and land your next job.",
      },
      { property: "og:title", content: "Resources — Resume Builder Pro" },
      {
        property: "og:description",
        content: "Guides, tips, and resources to help you build a better resume.",
      },
      { property: "og:url", content: absoluteSiteUrl("/resources") },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: absoluteSiteUrl("/resources") }],
  }),
  component: ResourcesPage,
});

interface Resource {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  published_at: string | null;
  category_id: string | null;
  resource_categories: { id: string; name: string; slug: string } | null;
}

interface Category {
  id: string;
  name: string;
  slug: string;
}

// Breadcrumb JSON-LD
const breadcrumbSchema = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    { "@type": "ListItem", position: 1, name: "Home", item: absoluteSiteUrl() },
    { "@type": "ListItem", position: 2, name: "Resources", item: absoluteSiteUrl("/resources") },
  ],
};

function ResourcesPage() {
  const { resources, categories } = Route.useLoaderData();
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState<string>("all");

  const filtered = resources.filter((r) => {
    const matchesSearch =
      !search ||
      r.title.toLowerCase().includes(search.toLowerCase()) ||
      r.excerpt.toLowerCase().includes(search.toLowerCase());
    const matchesCategory =
      activeCategory === "all" ||
      (r.resource_categories && r.resource_categories.slug === activeCategory);
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="min-h-dvh bg-background">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      {/* Header */}
      <div className="border-b border-border/70 bg-card/35">
        <div className="mx-auto max-w-6xl px-5 py-14 sm:px-8 sm:py-16">
          <nav className="mb-4 text-xs text-muted-foreground">
            <Link to="/" className="hover:underline">Home</Link>
            <span className="mx-1.5">›</span>
            <span>Resources</span>
          </nav>
          <div className="flex items-center gap-3">
            <BookOpen className="h-8 w-8 text-primary" />
            <div>
              <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Resources</h1>
              <p className="mt-1 text-muted-foreground">
                Guides and tips to help you land your next job.
              </p>
            </div>
          </div>
          <AdSlot slot="resources" className="mt-6" />
        </div>
      </div>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        {/* Search + filter */}
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              className="pl-9"
              placeholder="Search resources…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="flex flex-wrap gap-1.5">
            <button
              onClick={() => setActiveCategory("all")}
              className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                activeCategory === "all"
                  ? "bg-primary text-primary-foreground border-primary"
                  : "hover:bg-accent"
              }`}
            >
              All
            </button>
            {categories.map((c) => (
              <button
                key={c.id}
                onClick={() => setActiveCategory(c.slug)}
                className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                  activeCategory === c.slug
                    ? "bg-primary text-primary-foreground border-primary"
                    : "hover:bg-accent"
                }`}
              >
                {c.name}
              </button>
            ))}
          </div>
        </div>

        {/* Results */}
        {filtered.length === 0 ? (
          <div className="py-16 text-center">
            <Tag className="mx-auto mb-3 h-8 w-8 text-muted-foreground/50" />
            <p className="text-muted-foreground">
              {search ? `No results for "${search}"` : "No resources published yet. Check back soon."}
            </p>
            {search && (
              <Button variant="ghost" className="mt-3" onClick={() => setSearch("")}>
                Clear search
              </Button>
            )}
          </div>
        ) : (
          <div className="grid gap-x-8 gap-y-0 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((r) => (
              <Link
                key={r.id}
                to="/resources/$slug"
                params={{ slug: r.slug }}
                className="group flex flex-col border-b border-border/70 py-6 transition-colors hover:bg-accent/20 sm:px-3"
              >
                {r.resource_categories && (
                  <Badge variant="secondary" className="mb-3 w-fit rounded-full text-xs font-medium">
                    {r.resource_categories.name}
                  </Badge>
                )}
                <h2 className="font-semibold leading-snug group-hover:text-primary">
                  {r.title}
                </h2>
                {r.excerpt && (
                  <p className="mt-2 line-clamp-3 text-sm text-muted-foreground">
                    {r.excerpt}
                  </p>
                )}
                <div className="mt-auto flex items-center justify-between pt-4">
                  {r.published_at && (
                    <span className="text-xs text-muted-foreground">
                      {new Date(r.published_at).toLocaleDateString()}
                    </span>
                  )}
                  <ArrowRight className="ml-auto h-4 w-4 text-muted-foreground group-hover:text-primary" />
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>

      <SiteFooter />
    </div>
  );
}