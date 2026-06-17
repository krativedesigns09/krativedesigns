export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "Krative Resume Builder" },
      {
        name: "description",
        content:
          "Build professional ATS-friendly resumes online. Choose sections, enter information through an interactive form, preview your resume in real time, and download",
      },
      { name: "author", content: "Lovable" },
      { property: "og:title", content: "Krative Resume Builder" },
      {
        property: "og:description",
        content:
          "Build professional ATS-friendly resumes online. Choose sections, enter information through an interactive form, preview your resume in real time, and download",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "twitter:site", content: "@Lovable" },
      { name: "twitter:title", content: "Krative Resume Builder" },
      {
        name: "twitter:description",
        content:
          "Build professional ATS-friendly resumes online. Choose sections, enter information through an interactive form, preview your resume in real time, and download",
      },
      {
        property: "og:image",
        content:
          "https://storage.googleapis.com/gpt-engineer-file-uploads/PnmJc9R7A8a311UayLgYke33FoH3/social-images/social-1781601560849-1000084139.webp",
      },
      {
        name: "twitter:image",
        content:
          "https://storage.googleapis.com/gpt-engineer-file-uploads/PnmJc9R7A8a311UayLgYke33FoH3/social-images/social-1781601560849-1000084139.webp",
      },
    ],

    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
    ],

    scripts: [
      {
        src: "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-2486019032025370",
        async: true,
        crossOrigin: "anonymous",
      },
    ],
  }),

  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});