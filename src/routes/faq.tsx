import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { ChevronDown, ChevronUp, HelpCircle } from "lucide-react";
import { SiteFooter } from "@/components/SiteFooter";
import { AdSlot } from "@/components/AdSlot";
import { matchesLocation } from "@/lib/content-locations";
import { getPublicFaqs, getPublicSiteSettings } from "@/lib/public-content.functions";
import { absoluteSiteUrl } from "@/lib/site-url";
import { shouldShowContentWhenPaymentsDisabled } from "@/lib/payment-content";

export const Route = createFileRoute("/faq")({
  loader: async () => {
    const [faqs, settings] = await Promise.all([getPublicFaqs(), getPublicSiteSettings()]);
    return { faqs, paymentEnabled: settings.payment.enabled };
  },
  head: () => ({
    meta: [
      { title: "FAQ — Resume Builder Pro" },
      {
        name: "description",
        content:
          "Frequently asked questions about the Resume Builder Pro — how it works, ATS compatibility, downloads, and more.",
      },
      { property: "og:title", content: "FAQ — Resume Builder Pro" },
      {
        property: "og:description",
        content: "Answers to common questions about our resume builder.",
      },
      { property: "og:url", content: absoluteSiteUrl("/faq") },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: absoluteSiteUrl("/faq") }],
  }),
  component: FaqPage,
});

interface FaqItem {
  id: string;
  question: string;
  answer: string;
  category: string;
}

const breadcrumbSchema = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    { "@type": "ListItem", position: 1, name: "Home", item: absoluteSiteUrl() },
    { "@type": "ListItem", position: 2, name: "FAQ", item: absoluteSiteUrl("/faq") },
  ],
};

function FaqPage() {
  const { faqs: allFaqs, paymentEnabled } = Route.useLoaderData();
  const [open, setOpen] = useState<string | null>(null);
  const faqs = allFaqs.filter((faq) =>
    matchesLocation(faq.page_context, "faq") &&
    shouldShowContentWhenPaymentsDisabled(paymentEnabled, faq.question, faq.answer),
  );

  // Group by category
  const grouped = faqs.reduce<Record<string, FaqItem[]>>((acc, faq) => {
    const cat = faq.category || "General";
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(faq);
    return acc;
  }, {});

  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.question,
      acceptedAnswer: { "@type": "Answer", text: f.answer },
    })),
  };

  return (
    <div className="min-h-dvh bg-background">
      {faqs.length > 0 && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
        />
      )}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />

      {/* Header */}
      <div className="border-b border-border/70 bg-card/35">
        <div className="mx-auto max-w-4xl px-5 py-14 sm:px-8 sm:py-16">
          <nav className="mb-4 text-xs text-muted-foreground">
            <Link to="/" className="hover:underline">Home</Link>
            <span className="mx-1.5">›</span>
            <span>FAQ</span>
          </nav>
          <div className="flex items-center gap-3">
            <HelpCircle className="h-8 w-8 text-primary" />
            <div>
              <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
                Frequently Asked Questions
              </h1>
              <p className="mt-1 text-muted-foreground">
                Everything you need to know about Resume Builder Pro.
              </p>
            </div>
          </div>
          <AdSlot slot="faq" className="mt-6" />
        </div>
      </div>

      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        {faqs.length === 0 ? (
          <div className="py-16 text-center">
            <p className="text-muted-foreground">
              No FAQs published yet. Check back soon.
            </p>
          </div>
        ) : (
          <div className="space-y-10">
            {Object.entries(grouped).map(([category, items]) => (
              <div key={category}>
                {Object.keys(grouped).length > 1 && (
                  <h2 className="mb-4 text-lg font-semibold">{category}</h2>
                )}
                <div className="divide-y divide-border/70 border-y border-border/70">
                  {items.map((faq) => (
                    <div key={faq.id}>
                      <button
                        className="flex min-h-14 w-full items-center justify-between gap-4 py-4 text-left text-sm font-medium transition-colors hover:text-primary"
                        onClick={() => setOpen(open === faq.id ? null : faq.id)}
                        aria-expanded={open === faq.id}
                      >
                        <span>{faq.question}</span>
                        {open === faq.id ? (
                          <ChevronUp className="h-4 w-4 shrink-0 text-muted-foreground" />
                        ) : (
                          <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />
                        )}
                      </button>
                      {open === faq.id && (
                        <div className="max-w-3xl pb-5 pr-8 text-sm leading-7 text-muted-foreground">
                          {faq.answer}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="mt-12 border-t border-border/70 py-8">
          <p className="font-medium">Still have questions?</p>
          <p className="mt-1 text-sm text-muted-foreground">
            We're happy to help. Reach out via the contact page.
          </p>
          <Link
            to="/contact"
            className="mt-3 inline-block text-sm font-medium text-primary hover:underline"
          >
            Contact us →
          </Link>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}