import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowLeft, Calendar, Tag } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { SiteFooter } from "@/components/SiteFooter";
import { AdSlot } from "@/components/AdSlot";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/resources/$slug")({
  head: (context) => {
    const { resource } = context.context || {};
    return {
      meta: [
        { 
          title: resource?.meta_title || resource?.title || "Resource — Resume Builder Pro" 
        },
        { 
          name: "description", 
          content: resource?.meta_description || resource?.excerpt || "Resume tips and career guidance." 
        },
        ...(resource?.title ? [
          { property: "og:title", content: resource.meta_title || resource.title },
          { property: "og:description", content: resource.meta_description || resource.excerpt || "" },
        ] : []),
      ],
    };
  },
  component: ResourceDetailPage,
});

interface Resource {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  meta_title: string;
  meta_description: string;
  published_at: string | null;
  category_id: string | null;
  resource_categories: { id: string; name: string; slug: string } | null;
}

interface RelatedResource {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
}

// Render content: split by double-newline into paragraphs
function RenderContent({ text }: { text: string }) {
  const paragraphs = text.split(/\n\n+/).filter(Boolean);
  if (paragraphs.length === 0) {
    return <p className="text-muted-foreground italic">(Content coming soon.)</p>;
  }
  return (
    <>
      {paragraphs.map((para, i) => (
        <p key={i} className="mb-4 leading-relaxed text-foreground/90">
          {para.split("\n").map((line, j, arr) => (
            <span key={j}>
              {line}
              {j < arr.length - 1 && <br />}
            </span>
          ))}
        </p>
      ))}
    </>
  );
}

function ResourceDetailPage() {
  const { slug } = Route.useParams();
  const navigate = useNavigate();
  const [resource, setResource] = useState<Resource | null>(null);
  const [related, setRelated] = useState<RelatedResource[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setNotFound(false);
      setError(null);

      try {
        // Fetch resource with category details
        const { data, error: fetchError } = await supabase
          .from("resources")
          .select("id, title, slug, excerpt, content, meta_title, meta_description, published_at, category_id, resource_categories!left(id, name, slug)")
          .eq("slug", slug)
          .eq("status", "published")
          .maybeSingle();

        if (fetchError) {
          console.error("Error fetching resource:", fetchError);
          setError("Failed to load resource");
          setNotFound(true);
          setLoading(false);
          return;
        }

        if (!data) {
          setNotFound(true);
          setLoading(false);
          return;
        }

        setResource(data as Resource);

        // Update document meta dynamically
        document.title = data.meta_title || data.title;
        
        const metaDesc = document.querySelector('meta[name="description"]');
        if (metaDesc) {
          metaDesc.setAttribute("content", data.meta_description || data.excerpt || "");
        }

        const ogTitle = document.querySelector('meta[property="og:title"]');
        if (ogTitle) {
          ogTitle.setAttribute("content", data.meta_title || data.title);
        }

        const ogDesc = document.querySelector('meta[property="og:description"]');
        if (ogDesc) {
          ogDesc.setAttribute("content", data.meta_description || data.excerpt || "");
        }

        // Fetch related resources from same category
        if (data.category_id) {
          const { data: rel, error: relError } = await supabase
            .from("resources")
            .select("id, title, slug, excerpt")
            .eq("status", "published")
            .eq("category_id", data.category_id)
            .neq("slug", slug)
            .order("published_at", { ascending: false })
            .limit(3);

          if (!relError) {
            setRelated((rel ?? []) as RelatedResource[]);
          }
        }
      } catch (err) {
        console.error("Error loading resource:", err);
        setError("An unexpected error occurred");
        setNotFound(true);
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [slug]);

  if (loading) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-background">
        <div className="text-center">
          <p className="text-muted-foreground">Loading…</p>
        </div>
      </div>
    );
  }

  if (notFound || !resource) {
    return (
      <div className="min-h-dvh bg-background">
        <div className="mx-auto max-w-3xl px-4 py-20 text-center sm:px-6">
          <h1 className="text-4xl font-bold">Resource not found</h1>
          <p className="mt-3 text-muted-foreground">
            {error || "This resource doesn't exist or hasn't been published yet."}
          </p>
          <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
            <Button 
              variant="outline" 
              onClick={() => navigate({ to: "/resources" })}
              className="inline-flex items-center gap-1.5"
            >
              <ArrowLeft className="h-4 w-4" /> 
              Back to Resources
            </Button>
            <Link 
              to="/" 
              className="inline-flex items-center justify-center gap-1.5 rounded-md border border-input bg-background px-4 py-2 text-sm font-medium hover:bg-accent"
            >
              Go to Home
            </Link>
          </div>
        </div>
        <SiteFooter />
      </div>
    );
  }

  const siteUrl = "https://krativedesigns.lovable.app";

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: `${siteUrl}/` },
      { "@type": "ListItem", position: 2, name: "Resources", item: `${siteUrl}/resources` },
      { "@type": "ListItem", position: 3, name: resource.title, item: `${siteUrl}/resources/${resource.slug}` },
    ],
  };

  const articleSchema = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: resource.title,
    description: resource.excerpt,
    url: `${siteUrl}/resources/${resource.slug}`,
    ...(resource.published_at ? { datePublished: resource.published_at } : {}),
    publisher: {
      "@type": "Organization",
      name: "Resume Builder Pro",
      url: siteUrl,
    },
  };

  return (
    <div className="min-h-dvh bg-background">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleSchema) }}
      />

      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        {/* Breadcrumb nav */}
        <nav className="mb-6 text-xs text-muted-foreground">
          <Link to="/" className="hover:underline">
            Home
          </Link>
          <span className="mx-1.5">›</span>
          <Link to="/resources" className="hover:underline">
            Resources
          </Link>
          <span className="mx-1.5">›</span>
          <span className="text-foreground">{resource.title}</span>
        </nav>

        {/* Back link */}
        <Link
          to="/resources"
          className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition"
        >
          <ArrowLeft className="h-4 w-4" /> 
          Back to Resources
        </Link>

        {/* Category badge */}
        {resource.resource_categories && (
          <Badge variant="secondary" className="mb-4 rounded-full">
            <Tag className="mr-1 h-3 w-3" />
            {resource.resource_categories.name}
          </Badge>
        )}

        {/* Title */}
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl text-foreground">
          {resource.title}
        </h1>

        {/* Meta */}
        {resource.published_at && (
          <div className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground">
            <Calendar className="h-3.5 w-3.5" />
            {new Date(resource.published_at).toLocaleDateString("en-US", {
              year: "numeric",
              month: "long",
              day: "numeric",
            })}
          </div>
        )}

        {/* Excerpt */}
        {resource.excerpt && (
          <p className="mt-4 text-lg text-muted-foreground leading-relaxed">
            {resource.excerpt}
          </p>
        )}

        <hr className="my-8 border-border" />

        {/* Ad slot above content */}
        <AdSlot slot="resources" className="mb-8" />

        {/* Content */}
        <div className="prose-sm max-w-none">
          <RenderContent text={resource.content || ""} />
        </div>

        <hr className="my-10 border-border" />

        {/* Related */}
        {related.length > 0 && (
          <section className="mb-10">
            <h2 className="mb-4 text-lg font-semibold text-foreground">Related resources</h2>
            <div className="grid gap-3 sm:grid-cols-3">
              {related.map((r) => (
                <Link
                  key={r.id}
                  to="/resources/$slug"
                  params={{ slug: r.slug }}
                  className="group rounded-xl border bg-card p-4 transition hover:bg-accent hover:border-primary/30"
                >
                  <p className="text-sm font-medium text-foreground group-hover:text-primary transition">
                    {r.title}
                  </p>
                  {r.excerpt && (
                    <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                      {r.excerpt}
                    </p>
                  )}
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>

      <SiteFooter />
    </div>
  );
}
