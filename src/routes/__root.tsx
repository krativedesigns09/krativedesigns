import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { ThemeProvider } from "@/lib/theme";
import { Toaster } from "@/components/ui/sonner";
import { AuthProvider } from "@/lib/auth-context";
import { SiteSettingsProvider, useSiteSettings } from "@/components/SiteSettingsProvider";
import { AnnouncementBanner } from "@/components/AnnouncementBanner";
import { PUBLIC_SITE_URL } from "@/lib/site-url";

// ── Analytics injector ────────────────────────────────────────────────────────
function AnalyticsInjector() {
  const { settings } = useSiteSettings();
  useEffect(() => {
    const id = settings.analytics.googleAnalyticsId;
    if (!id || document.getElementById("ga4-script")) return;
    const s1 = document.createElement("script");
    s1.id = "ga4-script";
    s1.async = true;
    s1.src = `https://www.googletagmanager.com/gtag/js?id=${id}`;
    document.head.appendChild(s1);
    const s2 = document.createElement("script");
    s2.id = "ga4-init";
    s2.text = `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','${id}');`;
    document.head.appendChild(s2);
  }, [settings.analytics.googleAnalyticsId]);
  return null;
}

// ── Website + Organization JSON-LD ───────────────────────────────────────────
function SiteStructuredData() {
  const { settings } = useSiteSettings();
  const org = settings.organization;
  const seo = settings.seo;
  const siteUrl = PUBLIC_SITE_URL;

  const websiteSchema = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: settings.brand.name,
    url: siteUrl,
    description: seo.description,
    potentialAction: {
      "@type": "SearchAction",
      target: `${siteUrl}/resources?q={search_term_string}`,
      "query-input": "required name=search_term_string",
    },
  };

  const orgSchema = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: org.name || settings.brand.name,
    url: org.url || siteUrl,
    ...(org.logoUrl ? { logo: org.logoUrl } : {}),
    sameAs: [
      org.twitterHandle ? `https://twitter.com/${org.twitterHandle.replace("@", "")}` : null,
      org.facebookUrl || null,
      org.linkedinUrl || null,
    ].filter(Boolean),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(orgSchema) }}
      />
    </>
  );
}

// ── 404 ──────────────────────────────────────────────────────────────────────
function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">Page not found</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Go home
          </Link>
        </div>
      </div>
    </div>
  );
}

// ── Error boundary ────────────────────────────────────────────────────────────
function ErrorComponent({ error, reset }: ErrorComponentProps) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          This page didn't load
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Something went wrong on our end. You can try refreshing or head back home.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => { router.invalidate(); reset(); }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            Try again
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            Go home
          </a>
        </div>
      </div>
    </div>
  );
}

// ── Route definition ──────────────────────────────────────────────────────────
export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()(
  {
    head: () => ({
      meta: [
        { charSet: "utf-8" },
        { name: "viewport", content: "width=device-width, initial-scale=1" },
        { title: "Krative Resume Builder" },
        {
          name: "description",
          content:
            "Build professional ATS-friendly resumes online. Choose sections, enter information through an interactive form, preview your resume in real time, and download.",
        },
        { name: "author", content: "Krative Designs" },
        {
          name: "google-site-verification",
          content: "hQqRw5NNwl5oxo0sa69lqLu6pGYZTM65M_0EyrtDG7k",
        },
        { name: "theme-color", content: "#06251a" },
        { name: "apple-mobile-web-app-capable", content: "yes" },
        { name: "apple-mobile-web-app-title", content: "Krative" },
        { name: "mobile-web-app-capable", content: "yes" },
        { property: "og:title", content: "Krative Resume Builder" },
        {
          property: "og:description",
          content:
            "Build professional ATS-friendly resumes online. Choose sections, enter information through an interactive form, preview your resume in real time, and download.",
        },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary" },
        { name: "twitter:title", content: "Krative Resume Builder" },
        {
          name: "twitter:description",
          content:
            "Build professional ATS-friendly resumes online. Choose sections, enter information through an interactive form, preview your resume in real time, and download.",
        },
      ],
      links: [
        { rel: "stylesheet", href: appCss },
        { rel: "manifest", href: "/manifest.webmanifest" },
        { rel: "icon", type: "image/png", href: "/favicon.png" },
        { rel: "apple-touch-icon", href: "/icons/kkrative-apple-touch-icon.png" },
      ],
    }),
    shellComponent: RootShell,
    component: RootComponent,
    notFoundComponent: NotFoundComponent,
    errorComponent: ErrorComponent,
  },
);

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
        <script
          async
          src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-2486019032025370"
          crossOrigin="anonymous"
        />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <AuthProvider>
          <SiteSettingsProvider>
            <AnnouncementBanner />
            <SiteStructuredData />
            <AnalyticsInjector />
            {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
            <Outlet />
            <Toaster richColors position="top-center" />
          </SiteSettingsProvider>
        </AuthProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}