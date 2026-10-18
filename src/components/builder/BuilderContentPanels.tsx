// Collapsible content panels that pull FAQ/Resource entries from the CMS.
// Placement is driven by CSV location tags stored on each row.
import { useEffect, useState } from "react";
import { ChevronDown } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { supabase } from "@/integrations/supabase/client";
import { matchesLocation } from "@/lib/content-locations";
import { shouldShowContentWhenPaymentsDisabled } from "@/lib/payment-content";
import { useSiteSettings } from "@/components/SiteSettingsProvider";

type Faq = { id: string; question: string; answer: string; page_context: string | null };
type Resource = { id: string; title: string; slug: string; excerpt: string; builder_context: string | null };

function useFaqs(target: string) {
  const [faqs, setFaqs] = useState<Faq[] | null>(null);
  const { settings } = useSiteSettings();
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { data, error } = await supabase
          .from("faqs")
          .select("id, question, answer, page_context")
          .eq("is_active", true)
          .order("display_order", { ascending: true });
        if (cancelled) return;
        if (error) { setFaqs([]); return; }
        const filtered = ((data ?? []) as Faq[]).filter((f) =>
          matchesLocation(f.page_context, target) &&
          shouldShowContentWhenPaymentsDisabled(settings.payment.enabled, f.question, f.answer),
        );
        setFaqs(filtered);
      } catch {
        if (!cancelled) setFaqs([]);
      }
    })();
    return () => { cancelled = true; };
  }, [target, settings.payment.enabled]);
  return faqs;
}

function FaqCollapsiblePanel({
  ariaLabel, toggleLabel, target,
}: { ariaLabel: string; toggleLabel: string; target: string }) {
  const [open, setOpen] = useState(false);
  const faqs = useFaqs(target);
  if (!faqs || faqs.length === 0) return null;
  return (
    <section aria-label={ariaLabel} className="mt-10">
      <Collapsible open={open} onOpenChange={setOpen}>
        <CollapsibleTrigger className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline">
          {toggleLabel}
          <ChevronDown className={`h-3.5 w-3.5 transition-transform ${open ? "rotate-180" : ""}`} />
        </CollapsibleTrigger>
        <CollapsibleContent className="mt-3 rounded-xl border bg-card">
          <div className="divide-y">
            {faqs.map((f) => (
              <article key={f.id} className="p-4">
                <h3 className="font-semibold text-sm">{f.question}</h3>
                <p className="text-sm text-muted-foreground mt-1 whitespace-pre-wrap">{f.answer}</p>
              </article>
            ))}
          </div>
        </CollapsibleContent>
      </Collapsible>
    </section>
  );
}

export function SectionsGuidePanel() {
  return (
    <FaqCollapsiblePanel
      ariaLabel="Section selection guide"
      toggleLabel="Which sections should you choose?"
      target="sections_builder"
    />
  );
}

export function SummaryGuidePanel() {
  return (
    <FaqCollapsiblePanel
      ariaLabel="Professional summary writing guide"
      toggleLabel="How to write a strong professional summary"
      target="summary_builder"
    />
  );
}

export function BuilderFaqPanel() {
  return (
    <FaqCollapsiblePanel
      ariaLabel="Resume builder tips"
      toggleLabel="Tips while building your resume"
      target="resume_builder"
    />
  );
}

export function DownloadFaqPanel() {
  return (
    <FaqCollapsiblePanel
      ariaLabel="Download help"
      toggleLabel="Common questions before you download"
      target="download_success"
    />
  );
}

export function ResourceLinksPanel() {
  const [open, setOpen] = useState(false);
  const [resources, setResources] = useState<Resource[] | null>(null);
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { data, error } = await supabase
          .from("resources")
          .select("id, title, slug, excerpt, builder_context")
          .eq("status", "published")
          .order("published_at", { ascending: false });
        if (cancelled) return;
        if (error) { setResources([]); return; }
        const filtered = ((data ?? []) as Resource[]).filter(
          (r) => matchesLocation(r.builder_context, "download_success"),
        );
        setResources(filtered);
      } catch {
        if (!cancelled) setResources([]);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  if (!resources || resources.length === 0) return null;

  return (
    <section aria-label="Helpful resources" className="mt-8">
      <h2 className="text-lg font-semibold tracking-tight">Helpful resources</h2>
      <Collapsible open={open} onOpenChange={setOpen} className="mt-2">
        <CollapsibleTrigger className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline">
          More resources to help your job search
          <ChevronDown className={`h-3.5 w-3.5 transition-transform ${open ? "rotate-180" : ""}`} />
        </CollapsibleTrigger>
        <CollapsibleContent className="mt-3">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {resources.map((r) => (
              <Link
                key={r.id}
                to="/resources/$slug"
                params={{ slug: r.slug }}
                className="block rounded-xl border bg-card p-4 transition hover:border-primary/40 hover:shadow-sm"
              >
                <h3 className="font-semibold text-sm leading-snug">{r.title}</h3>
                {r.excerpt && (
                  <p className="mt-1.5 text-xs text-muted-foreground line-clamp-3">{r.excerpt}</p>
                )}
              </Link>
            ))}
          </div>
        </CollapsibleContent>
      </Collapsible>
    </section>
  );
}
