import { createFileRoute, Link } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { useState } from "react";
import {
  ArrowRight,
  FileText,
  LayoutDashboard,
  Shield,
  Sparkles,
  Zap,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ThemeToggle } from "@/components/ThemeToggle";
import { adminConfig } from "@/lib/resume/admin-config";
import { useAuth } from "@/lib/auth-context";
import { SiteFooter } from "@/components/SiteFooter";
import { AdSlot } from "@/components/AdSlot";
import { matchesLocation } from "@/lib/content-locations";
import { getPublicFaqs } from "@/lib/public-content.functions";
import { getPublicSiteSettings } from "@/lib/public-content.functions";
import { absoluteSiteUrl } from "@/lib/site-url";
import { isPaymentSpecificContent } from "@/lib/payment-content";

export const Route = createFileRoute("/")(
  {
    loader: async () => {
      const [faqs, settings] = await Promise.all([getPublicFaqs(), getPublicSiteSettings()]);
      return { faqs, paymentEnabled: settings.payment.enabled };
    },
    head: () => ({
      meta: [
        { title: "Resume Builder Pro — ATS-friendly resumes in minutes" },
        {
          name: "description",
          content:
            "Generate a clean, ATS-friendly resume tailored to you. Pick only the sections you need — your layout adapts.",
        },
        { property: "og:title", content: "Resume Builder Pro" },
        {
          property: "og:description",
          content: "ATS-friendly resumes that adapt to the sections you choose.",
        },
        { property: "og:url", content: absoluteSiteUrl() },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary" },
      ],
      links: [{ rel: "canonical", href: absoluteSiteUrl() }],
    }),
    component: Landing,
  },
);

interface FaqItem {
  id: string;
  question: string;
  answer: string;
  category: string;
}

function Landing() {
  return (
    <div className="min-h-dvh bg-background text-foreground">
      <Nav />
      <Hero />
      <AdSlot slot="homepage" className="mx-auto max-w-6xl px-4 py-2" />
      <ProductCard />
      <Features />
      <HomepageFaqs />
      <SiteFooter />
    </div>
  );
}

function Nav() {
  const { user } = useAuth();
  return (
    <header className="sticky top-0 z-30 border-b border-border/60 bg-background/70 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link to="/" className="flex items-center gap-2 font-semibold">
          <span className="grid h-7 w-7 place-items-center rounded-lg bg-primary text-primary-foreground">
            <FileText className="h-4 w-4" />
          </span>
          {adminConfig.brand.name}
        </Link>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          {user ? (
            <Button asChild size="sm" variant="outline">
              <Link to="/dashboard">
                <LayoutDashboard className="mr-1 h-4 w-4" />Dashboard
              </Link>
            </Button>
          ) : (
            <Button asChild size="sm" variant="ghost">
              <Link to="/auth">Sign in</Link>
            </Button>
          )}
          <Button asChild size="sm">
            <Link to="/services">Get started</Link>
          </Button>
        </div>
      </div>
    </header>
  );
}

function Hero() {
  return (
    <section className="mx-auto max-w-6xl px-4 pt-16 pb-12 sm:px-6 sm:pt-24 sm:pb-20">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
        className="flex flex-col items-center text-center"
      >
        <Badge variant="secondary" className="mb-5 gap-1.5 rounded-full px-3 py-1">
          <Shield className="h-3.5 w-3.5" /> ATS-friendly · Single column · Selectable text
        </Badge>
        <h1 className="max-w-3xl text-balance text-4xl font-bold leading-tight tracking-tight sm:text-6xl">
          A resume that <span className="italic text-muted-foreground">adapts</span> to you.
        </h1>
        <p className="mt-5 max-w-xl text-balance text-muted-foreground sm:text-lg">
          Pick the sections you want. Skip the ones you don't. Your resume rebuilds
          itself — no blank space, no fixed template.
        </p>
        <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row">
          <Button asChild size="lg" className="rounded-full px-6">
            <Link to="/services">
              Start building <ArrowRight className="ml-2 h-4 w-4" />
            </Link>
          </Button>
          <p className="text-xs text-muted-foreground">Secure account · Sign in required</p>
        </div>
      </motion.div>
    </section>
  );
}

function ProductCard() {
  return (
    <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-80px" }}
        transition={{ duration: 0.5 }}
        className="overflow-hidden rounded-3xl border bg-card shadow-sm"
      >
        <div className="grid gap-8 p-6 sm:grid-cols-2 sm:p-10">
          <div className="flex flex-col justify-between gap-6">
            <div>
              <Badge className="mb-3 rounded-full" variant="secondary">
                Resume Builder
              </Badge>
              <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">
                Build a resume in minutes.
              </h2>
              <p className="mt-3 text-muted-foreground">
                Choose only the sections you need. Get a clean PDF and DOCX — both
                selectable, searchable, and recruiter-ready.
              </p>
            </div>
            <Button asChild size="lg" className="w-fit rounded-full">
              <Link to="/services">
                Start Building Resume <ArrowRight className="ml-2 h-4 w-4" />
              </Link>
            </Button>
          </div>
          <div className="relative rounded-2xl border bg-muted/30 p-5">
            <div className="rounded-xl bg-white p-5 text-neutral-900 shadow-md">
              <p className="text-lg font-bold">Jane Doe</p>
              <p className="text-xs text-neutral-500">Senior Product Designer</p>
              <hr className="my-3 border-neutral-200" />
              <p className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500">
                Experience
              </p>
              <p className="mt-1 text-sm font-medium">Lead Designer · Atlas</p>
              <p className="text-[10px] text-neutral-500">2022 — Present</p>
              <p className="mt-1 text-xs text-neutral-700">
                Led the redesign of the onboarding flow, boosting activation by 38%.
              </p>
              <hr className="my-3 border-neutral-200" />
              <p className="text-[10px] font-semibold uppercase tracking-wider text-neutral-500">
                Skills
              </p>
              <p className="mt-1 text-xs text-neutral-700">
                Figma · Prototyping · Research · Design Systems
              </p>
            </div>
          </div>
        </div>
      </motion.div>
    </section>
  );
}

function Features() {
  const items = [
    {
      icon: Sparkles,
      title: "Dynamic layout",
      text: "Sections you don't fill simply don't render. No awkward gaps.",
    },
    {
      icon: Shield,
      title: "ATS-friendly",
      text: "Single-column, selectable text, real PDF — passes recruiter scanners.",
    },
    {
      icon: Zap,
      title: "Instant export",
      text: "Download polished PDF and DOCX with one click.",
    },
  ];
  return (
    <section className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
      <div className="grid gap-4 sm:grid-cols-3">
        {items.map((f, i) => (
          <motion.div
            key={f.title}
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.05 }}
            className="rounded-2xl border bg-card p-6"
          >
            <f.icon className="h-5 w-5 text-primary" />
            <h3 className="mt-3 font-semibold">{f.title}</h3>
            <p className="mt-1 text-sm text-muted-foreground">{f.text}</p>
          </motion.div>
        ))}
      </div>
    </section>
  );
}

function HomepageFaqs() {
  const { faqs: allFaqs, paymentEnabled } = Route.useLoaderData();
  const [open, setOpen] = useState<string | null>(null);
  const faqs = allFaqs.filter((faq) =>
    matchesLocation(faq.page_context, "homepage") &&
    (paymentEnabled || !isPaymentSpecificContent(faq.question, faq.answer)),
  );

  if (faqs.length === 0) return null;

  // JSON-LD FAQ schema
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
    <section className="mx-auto max-w-3xl px-4 pb-20 sm:px-6">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />
      <h2 className="mb-6 text-2xl font-bold tracking-tight sm:text-3xl">
        Frequently asked questions
      </h2>
      <div className="divide-y rounded-2xl border">
        {faqs.map((faq) => (
          <div key={faq.id}>
            <button
              className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-medium"
              onClick={() => setOpen(open === faq.id ? null : faq.id)}
            >
              <span>{faq.question}</span>
              {open === faq.id ? (
                <ChevronUp className="h-4 w-4 shrink-0 text-muted-foreground" />
              ) : (
                <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" />
              )}
            </button>
            {open === faq.id && (
              <div className="px-5 pb-4 text-sm text-muted-foreground">
                {faq.answer}
              </div>
            )}
          </div>
        ))}
      </div>
      <div className="mt-4 text-center">
        <Link to="/faq" className="text-sm text-primary hover:underline">
          View all FAQs →
        </Link>
      </div>
    </section>
  );
}