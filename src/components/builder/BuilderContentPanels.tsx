// Collapsible content panels that pull FAQ/Resource entries from the CMS.
// All three panels render nothing when the corresponding CMS collection is empty.
import { useEffect, useState } from "react";
import { ChevronDown } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { supabase } from "@/integrations/supabase/client";

type Faq = { id: string; question: string; answer: string };
type Resource = { id: string; title: string; slug: string; excerpt: string };

function useFaqs(pageContext: string) {
  const [faqs, setFaqs] = useState<Faq[] | null>(null);
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { data, error } = await supabase
          .from("faqs")
          .select("id, question, answer")
          .eq("page_context", pageContext)
          .eq("is_active", true)
          .order("display_order", { ascending: true });
        if (cancelled) return;
        if (error) { setFaqs([]); return; }
        setFaqs((data ?? []) as Faq[]);
      } catch {
        if (!cancelled) setFaqs([]);
      }
    })();
    return () => { cancelled = true; };
  }, [pageContext]);
  return faqs;
}

function FaqCollapsiblePanel({
  ariaLabel, toggleLabel, pageContext,
}: { ariaLabel: string; toggleLabel: string; pageContext: string }) {
  const [open, setOpen] = useState(false);
  const faqs = useFaqs(pageContext);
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
      pageContext="sections_builder"
    />
  );
}

export function SummaryGuidePanel() {
  return (
    <FaqCollapsiblePanel
      ariaLabel="Professional summary writing guide"
      toggleLabel="How to write a strong professional summary"
      pageContext="summary_builder"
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
          .select("id, title, slug, excerpt")
          .eq("status", "published")
          .eq("builder_context", "download")
          .order("published_at", { ascending: false });
        if (cancelled) return;
        if (error) { setResources([]); return; }
        setResources((data ?? []) as Resource[]);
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
