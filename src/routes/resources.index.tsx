import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Search, BookOpen, ArrowRight, Tag } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SiteFooter } from "@/components/SiteFooter";
import { AdSlot } from "@/components/AdSlot";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/resources/")({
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
    ],
    links: [{ rel: "canonical", href: "https://krativedesigns.lovable.app/resources" }],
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
    { "@type": "ListItem", position: 1, name: "Home", item: "https://krativedesigns.lovable.app/" },
    { "@type": "ListItem", position: 2, name: "Resources", item: "https://krativedesigns.lovable.app/resources" },
  ],
};

function ResourcesPage() {
  const [resources, setResources] = useState<Resource[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState<string>("all");

  useEffect(() => {
    const load = async () => {
      try {
        // Fetch resources with LEFT JOIN to categories
        const { data: r, error: resourcesError } = await supabase
          .from("resources")
          .select("id, title, slug, excerpt, published_at, category_id, resource_categories!left(id, name, slug)")
          .eq("status", "published")
          .order("published_at", { ascending: false });

        if (resourcesError) {
          console.error("Error fetching resources:", resourcesError);
          setResources([]);
        } else {
          setResources((r ?? []) as Resource[]);
        }

        // Fetch categories
        const { data: c, error: categoriesError } = await supabase
          .from("resource_categories")
          .select("id, name, slug")
          .order("display_order", { ascending: true });

        if (categoriesError) {
          console.error("Error fetching categories:", categoriesError);
          setCategories([]);
        } else {
          setCategories((c ?? []) as Category[]);
        }
      } catch (error) {
        console.error("Error loading resources:", error);
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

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
      <div className="border-b bg-muted/20">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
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
        <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              className="pl-9"
              placeholder="Search resources…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => setActiveCategory("all")}
              className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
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
                className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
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
        {loading ? (
          <p className="py-12 text-center text-sm text-muted-foreground">Loading…</p>
        ) : filtered.length === 0 ? (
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
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((r) => (
              <Link
                key={r.id}
                to="/resources/$slug"
                params={{ slug: r.slug }}
                className="group flex flex-col rounded-2xl border bg-card p-5 transition hover:-translate-y-0.5 hover:shadow-sm"
              >
                {r.resource_categories && (
                  <Badge variant="secondary" className="mb-3 w-fit rounded-full text-xs">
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