import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { useEffect, useRef, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { ThemeProvider } from "@/lib/theme";
import { Toaster } from "@/components/ui/sonner";
import { AuthProvider } from "@/lib/auth-context";
import { SiteSettingsProvider } from "@/components/SiteSettingsProvider";

/* -------------------------------------------------------------------------- */
/*                                NOT FOUND                                   */
/* -------------------------------------------------------------------------- */

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="text-center">
        <h1 className="text-5xl font-bold">404</h1>

        <p className="mt-3 text-muted-foreground">
          Page not found
        </p>

        <Link
          to="/"
          className="mt-4 inline-block text-blue-600 underline"
        >
          Go Home
        </Link>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                              ERROR BOUNDARY                                */
/* -------------------------------------------------------------------------- */

function ErrorComponent({
  error,
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  const router = useRouter();
  const reportedRef = useRef(false);

  useEffect(() => {
    if (!reportedRef.current) {
      reportLovableError(error, {
        boundary: "root",
      });

      reportedRef.current = true;
    }
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <div className="text-center">
        <h1 className="text-xl font-semibold">
          Something went wrong
        </h1>

        <p className="mt-2 text-muted-foreground">
          An unexpected error occurred.
        </p>

        <button
          type="button"
          onClick={async () => {
            await router.invalidate();
            reset();
          }}
          className="mt-4 rounded bg-black px-4 py-2 text-white"
        >
          Retry
        </button>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*                                ROOT ROUTE                                  */
/* -------------------------------------------------------------------------- */

export const Route =
  createRootRouteWithContext<{
    queryClient: QueryClient;
  }>()({
    head: () => ({
      title: "Krative Resume Builder",

      meta: [
        {
          charSet: "utf-8",
        },
        {
          name: "viewport",
          content: "width=device-width, initial-scale=1",
        },
        {
          name: "description",
          content:
            "Build ATS-friendly resumes online with live preview.",
        },
      ],

      links: [
        {
          rel: "stylesheet",
          href: appCss,
        },
        {
          rel: "preconnect",
          href: "https://pagead2.googlesyndication.com",
        },
        {
          rel: "preconnect",
          href: "https://googleads.g.doubleclick.net",
        },
      ],
    }),

    shellComponent: RootShell,
    component: RootComponent,
    notFoundComponent: NotFoundComponent,
    errorComponent: ErrorComponent,
  });

/* -------------------------------------------------------------------------- */
/*                                ROOT SHELL                                  */
/* -------------------------------------------------------------------------- */

function RootShell({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
    >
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

/* -------------------------------------------------------------------------- */
/*                                ROOT APP                                    */
/* -------------------------------------------------------------------------- */

function RootComponent() {
  const { queryClient } = Route.useRouteContext();

  return (
    <QueryClientProvider client={queryClient}>
      <Toaster
        richColors
        position="top-center"
      />

      <ThemeProvider>
        <AuthProvider>
          <SiteSettingsProvider>
            <Outlet />
          </SiteSettingsProvider>
        </AuthProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}