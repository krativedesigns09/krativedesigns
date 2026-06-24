import { createFileRoute } from "@tanstack/react-router";
import type {} from "@tanstack/react-start";

const BASE_URL = "https://krativedesigns.lovable.app";

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async () => {
        // Static public paths
        const staticPaths = [
          { path: "/", freq: "daily", priority: "1.0" },
          { path: "/about", freq: "monthly", priority: "0.5" },
          { path: "/contact", freq: "monthly", priority: "0.5" },
          { path: "/privacy", freq: "monthly", priority: "0.3" },
          { path: "/terms", freq: "monthly", priority: "0.3" },
          { path: "/disclaimer", freq: "monthly", priority: "0.3" },
          { path: "/resources", freq: "weekly", priority: "0.8" },
          { path: "/faq", freq: "weekly", priority: "0.7" },
          { path: "/auth", freq: "monthly", priority: "0.4" },
        ];

        // Fetch published resources for dynamic URLs
        let resourceUrls: string[] = [];
        try {
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          const { data } = await supabaseAdmin
            .from("resources")
            .select("slug, updated_at")
            .eq("status", "published")
            .order("published_at", { ascending: false });

          if (data) {
            resourceUrls = data.map(
              (r: { slug: string; updated_at: string }) =>
                `  <url>` +
                `<loc>${BASE_URL}/resources/${r.slug}</loc>` +
                `<lastmod>${new Date(r.updated_at).toISOString().split("T")[0]}</lastmod>` +
                `<changefreq>weekly</changefreq>` +
                `<priority>0.6</priority>` +
                `</url>`,
            );
          }
        } catch {
          // Supabase not available during build — skip dynamic URLs
        }

        const staticXml = staticPaths
          .map(
            (p) =>
              `  <url>` +
              `<loc>${BASE_URL}${p.path}</loc>` +
              `<changefreq>${p.freq}</changefreq>` +
              `<priority>${p.priority}</priority>` +
              `</url>`,
          )
          .join("\n");

        const dynamicXml = resourceUrls.join("\n");

        const xml =
          `<?xml version="1.0" encoding="UTF-8"?>\n` +
          `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
          staticXml +
          (dynamicXml ? "\n" + dynamicXml : "") +
          `\n</urlset>`;

        return new Response(xml, {
          headers: {
            "Content-Type": "application/xml",
            "Cache-Control": "public, max-age=3600",
          },
        });
      },
    },
  },
});