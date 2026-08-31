import { createFileRoute } from "@tanstack/react-router";
import type {} from "@tanstack/react-start";
import { PUBLIC_SITE_URL } from "@/lib/site-url";

const BASE_URL = PUBLIC_SITE_URL;

function escapeXml(value: string) {
  return value.replace(/[<>&'\"]/g, (character) => ({
    "<": "&lt;",
    ">": "&gt;",
    "&": "&amp;",
    "'": "&apos;",
    '"': "&quot;",
  })[character] ?? character);
}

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
        ];

        // Fetch published resources for dynamic URLs
        let resourceUrls: string[] = [];
        try {
          const { getPublishedResourceSitemapEntries } = await import("@/lib/public-content.server");
          const data = await getPublishedResourceSitemapEntries();
          resourceUrls = data.map((resource) =>
            `  <url>` +
            `<loc>${BASE_URL}/resources/${encodeURIComponent(resource.slug)}</loc>` +
            `<lastmod>${new Date(resource.updated_at).toISOString().split("T")[0]}</lastmod>` +
            `<changefreq>weekly</changefreq>` +
            `<priority>0.6</priority>` +
            `</url>`,
          );
        } catch {
          // Public content can be unavailable during a build; keep static URLs valid.
        }

        const staticXml = staticPaths
          .map(
            (p) =>
              `  <url>` +
              `<loc>${escapeXml(`${BASE_URL}${p.path}`)}</loc>` +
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