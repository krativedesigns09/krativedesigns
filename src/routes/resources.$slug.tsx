import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowLeft, Calendar, Tag } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { SiteFooter } from "@/components/SiteFooter";
import { AdSlot } from "@/components/AdSlot";
import { getPublicResource } from "@/lib/public-content.functions";
import { absoluteSiteUrl } from "@/lib/site-url";

export const Route = createFileRoute("/resources/$slug")({
  loader: async ({ params }) => {
    const result = await getPublicResource({ data: { slug: params.slug } });
    if (!result) throw notFound();
    return result;
  },
  head: ({ params, loaderData }) => ({
    meta: [
      { title: loaderData?.resource.meta_title || loaderData?.resource.title || "Resource — Resume Builder Pro" },
      {
        name: "description",
        content: loaderData?.resource.meta_description || loaderData?.resource.excerpt || "Resume tips and career guidance.",
      },
      { property: "og:title", content: loaderData?.resource.meta_title || loaderData?.resource.title || "Resource — Resume Builder Pro" },
      { property: "og:description", content: loaderData?.resource.meta_description || loaderData?.resource.excerpt || "Resume tips and career guidance." },
      { property: "og:type", content: "article" },
      { property: "og:url", content: absoluteSiteUrl(`/resources/${encodeURIComponent(params.slug)}`) },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: absoluteSiteUrl(`/resources/${encodeURIComponent(params.slug)}`) }],
    scripts: loaderData?.resource
      ? [{
          type: "application/ld+json",
          children: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Article",
            headline: loaderData.resource.title,
            description: loaderData.resource.excerpt,
            url: absoluteSiteUrl(`/resources/${encodeURIComponent(loaderData.resource.slug)}`),
            ...(loaderData.resource.published_at ? { datePublished: loaderData.resource.published_at } : {}),
            publisher: { "@type": "Organization", name: "Resume Builder Pro", url: absoluteSiteUrl() },
          }),
        }]
      : [],
  }),
  component: ResourceDetailPage,
});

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
  const { resource, related } = Route.useLoaderData();

  return (
    <div className="min-h-dvh bg-background">

      <div className="mx-auto max-w-3xl px-5 py-14 sm:px-8 sm:py-16">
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
        <Badge variant="secondary" className="mb-4 rounded-full font-medium">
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
            <div className="grid gap-x-6 gap-y-0 sm:grid-cols-3">
              {related.map((r) => (
                <Link
                  key={r.id}
                  to="/resources/$slug"
                  params={{ slug: r.slug }}
                  className="group border-t border-border/70 py-4 transition-colors hover:bg-accent/20 sm:px-3"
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
