/**
 * Admin-tunable configuration. Change values here to update branding,
 * pricing, payment wall behaviour and available services.
 */
export const adminConfig = {
  brand: {
    name: "Resume Builder Pro",
    tagline: "Build an ATS-friendly resume in minutes.",
  },
  paywall: {
    enabled: false, // toggle to require payment before download
    price: 9,
    currency: "USD",
    providers: ["stripe", "razorpay"] as const,
  },
  services: [
    {
      id: "resume",
      title: "Resume Builder",
      description: "Generate a clean, ATS-friendly resume tailored to you.",
      available: true,
      href: "/build/sections",
    },
    {
      id: "cover-letter",
      title: "Cover Letter Builder",
      description: "Coming soon.",
      available: false,
      href: "#",
    },
    {
      id: "portfolio",
      title: "Portfolio Builder",
      description: "Coming soon.",
      available: false,
      href: "#",
    },
    {
      id: "cv",
      title: "CV Builder",
      description: "Coming soon.",
      available: false,
      href: "#",
    },
  ],
};

export type AdminConfig = typeof adminConfig;
