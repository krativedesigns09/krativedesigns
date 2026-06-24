import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowLeft, Calendar, Tag } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { SiteFooter } from "@/components/SiteFooter";
import { AdSlot } from "@/components/AdSlot";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/resources/$slug")({
  head: () => ({
    meta: [
      { title: "Resource — Resume Builder Pro" },
      { name: "description", content: "Resume tips and career guidance." },
    ],
  }),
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
  resource_categories: { name: string; slug: string } | null;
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
  if (paragraphs.length === 0) return <p className="text-muted-foreground">(Content coming soon.)</p>;
  return (
    <>
      {paragraphs.map((para, i) => (
        <p key={i} className="mb-4 leading-relaxed">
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
  const [resource, setResource] = useState<Resource | null>(null);
  const [related, setRelated] = useState<RelatedResource[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      setNotFound(false);

      const { data } = await supabase
        .from("resources")
        .select("id, title, slug, excerpt, content, meta_title, meta_description, published_at, resource_categories(name, slug)")
        .eq("slug", slug)
        .eq("status", "published")
        .maybeSingle();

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

      // Fetch related resources from same category
      if ((data as Resource).resource_categories?.slug) {
        const { data: rel } = await supabase
          .from("resources")
          .select("id, title, slug, excerpt, resource_categories!inner(slug)")
          .eq("status", "published")
          .eq("resource_categories.slug", (data as Resource).resource_categories!.slug)
          .neq("slug", slug)
          .limit(3);
        setRelated((rel ?? []) as RelatedResource[]);
      }

      setLoading(false);
    };

    load();
  }, [slug]);

  if (loading) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-background">
        <p className="text-muted-foreground">Loading…</p>
      </div>
    );
  }

  if (notFound || !resource) {
    return (
      <div className="min-h-dvh bg-background">
        <div className="mx-auto max-w-3xl px-4 py-20 text-center sm:px-6">
          <h1 className="text-4xl font-bold">Resource not found</h1>
          <p className="mt-3 text-muted-foreground">
            This resource doesn't exist or hasn't been published yet.
          </p>
          <Link to="/resources" className="mt-6 inline-block text-sm text-primary hover:underline">
            ← Back to Resources
          </Link>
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
          <Link to="/" className="hover:underline">Home</Link>
          <span className="mx-1.5">›</span>
          <Link to="/resources" className="hover:underline">Resources</Link>
          <span className="mx-1.5">›</span>
          <span className="text-foreground">{resource.title}</span>
        </nav>

        {/* Back link */}
        <Link
          to="/resources"
          className="mb-6 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Resources
        </Link>

        {/* Category badge */}
        {resource.resource_categories && (
          <Badge variant="secondary" className="mb-4 rounded-full">
            <Tag className="mr-1 h-3 w-3" />
            {resource.resource_categories.name}
          </Badge>
        )}

        {/* Title */}
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">{resource.title}</h1>

        {/* Meta */}
        {resource.published_at && (
          <div className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground">
            <Calendar className="h-3.5 w-3.5" />
            {new Date(resource.published_at).toLocaleDateString("en-IN", {
              year: "numeric",
              month: "long",
              day: "numeric",
            })}
          </div>
        )}

        {/* Excerpt */}
        {resource.excerpt && (
          <p className="mt-4 text-lg text-muted-foreground">{resource.excerpt}</p>
        )}

        <hr className="my-8 border-border" />

        {/* Ad slot above content */}
        <AdSlot slot="resources" className="mb-8" />

        {/* Content */}
        <div className="prose-sm max-w-none text-foreground">
          <RenderContent text={resource.content} />
        </div>

        <hr className="my-10 border-border" />

        {/* Related */}
        {related.length > 0 && (
          <div className="mb-10">
            <h2 className="mb-4 text-lg font-semibold">Related resources</h2>
            <div className="grid gap-3 sm:grid-cols-3">
              {related.map((r) => (
                <Link
                  key={r.id}
                  to="/resources/$slug"
                  params={{ slug: r.slug }}
                  className="group rounded-xl border p-4 transition hover:bg-accent"
                >
                  <p className="text-sm font-medium group-hover:text-primary">{r.title}</p>
                  {r.excerpt && (
                    <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{r.excerpt}</p>
                  )}
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>

      <SiteFooter />
    </div>
  );
}