import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo } from "react";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { ArrowLeft, ArrowRight, GripVertical, ListPlus, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ThemeToggle } from "@/components/ThemeToggle";
import { useResumeStore } from "@/lib/resume/store";
import { useHydrated } from "@/hooks/use-hydrated";
import { sectionTitle } from "@/lib/resume/all-sections";
import { isSectionFilled } from "@/lib/resume/helpers";
import { ResumePreview } from "@/components/resume/ResumePreview";
import type { SectionKey } from "@/lib/resume/types";

export const Route = createFileRoute("/_authenticated/build/order")({
  head: () => ({
    meta: [
      { title: "Order your sections · Resume Builder Pro" },
      {
        name: "description",
        content:
          "Drag your resume sections into the order that suits your profession before generating the final resume.",
      },
      { property: "og:title", content: "Order resume sections — Krative" },
      { property: "og:description", content: "Arrange your selected resume sections before creating your final document." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: OrderSections,
});

/**
 * Whole row is the drag surface: press and hold, then move and drop anywhere.
 * Keyboard users can focus a row (Tab), lift it with Space/Enter and reorder
 * with the arrow keys — no separate buttons needed.
 */
function SortableRow({ sKey, title }: { sKey: SectionKey; title: string }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: sKey });

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`flex touch-none select-none items-center gap-3 rounded-lg border bg-card p-3 ${
        isDragging ? "z-10 cursor-grabbing shadow-lg ring-2 ring-primary" : "cursor-grab active:cursor-grabbing"
      }`}
      aria-label={`Reorder ${title}`}
      {...attributes}
      {...listeners}
    >
      <GripVertical className="h-5 w-5 shrink-0 text-muted-foreground" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{title}</p>
      </div>
    </li>
  );
}

function OrderSections() {
  const hydrated = useHydrated();
  const navigate = useNavigate();
  const { selectedSections, setSelectedSections, data, templateId } = useResumeStore();

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  const orderable = useMemo<SectionKey[]>(
    () => selectedSections.filter((k) => k !== "personal" && isSectionFilled(k, data)),
    [data, selectedSections],
  );
  const unfilledSelected = useMemo<SectionKey[]>(
    () => selectedSections.filter((k) => k !== "personal" && !isSectionFilled(k, data)),
    [data, selectedSections],
  );

  useEffect(() => {
    if (hydrated && selectedSections.length === 0) navigate({ to: "/build/sections" });
  }, [hydrated, selectedSections.length, navigate]);

  if (!hydrated) {
    return <div className="grid min-h-dvh place-items-center text-muted-foreground">Loading…</div>;
  }

  const commit = (next: SectionKey[]) => setSelectedSections(["personal", ...next, ...unfilledSelected]);

  const onDragEnd = (e: DragEndEvent) => {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    const from = orderable.indexOf(active.id as SectionKey);
    const to = orderable.indexOf(over.id as SectionKey);
    if (from < 0 || to < 0) return;
    commit(arrayMove(orderable, from, to));
  };

  const rowTitle = (key: SectionKey) => (key === "custom" ? data.customTitle || "Custom Section" : sectionTitle(key));

  return (
    <div className="min-h-dvh bg-background">
      <header className="glass-panel sticky top-0 z-30 border-x-0 border-t-0">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
          <Button asChild variant="ghost" size="sm">
            <Link to="/build/form"><ArrowLeft className="mr-1 h-4 w-4" />Back</Link>
          </Button>
          <h1 className="font-semibold">Order Sections</h1>
          <ThemeToggle />
        </div>
      </header>

      <main className="mx-auto grid max-w-6xl gap-6 px-4 py-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,460px)]">
        <section>
          <div className="mb-5">
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">Arrange your resume</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Press and hold a section, drag it anywhere in the list and drop it — the downloaded PDF and DOCX follow
              exactly this order. Keyboard: Tab to a section, lift it with Space, then use the arrow keys. Different
              professions prioritise different sections (e.g. legal roles often lead with Education or Bar Admissions,
              while engineers lead with Skills).
            </p>
          </div>

          <ul className="space-y-2">
            <li className="flex items-center gap-3 rounded-xl border border-dashed bg-muted/30 p-3">
              <Lock className="h-4 w-4 text-muted-foreground" />
              <p className="flex-1 text-sm font-medium">Personal Information</p>
              <Badge variant="secondary" className="text-[10px]">Always first</Badge>
            </li>

            <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
              <SortableContext items={orderable} strategy={verticalListSortingStrategy}>
                {orderable.map((key) => (
                  <SortableRow key={key} sKey={key} title={rowTitle(key)} />
                ))}
              </SortableContext>
            </DndContext>

            {unfilledSelected.map((key) => (
              <li
                key={key}
                className="flex items-center gap-3 rounded-xl border border-dashed bg-muted/30 p-3 text-muted-foreground"
              >
                <GripVertical className="h-5 w-5 shrink-0 opacity-40" />
                <p className="truncate text-sm">{rowTitle(key)}</p>
                <span className="ml-auto shrink-0 text-xs">No content yet</span>
              </li>
            ))}
          </ul>

          <div className="mt-8 flex flex-wrap justify-between gap-2">
            <Button variant="outline" asChild>
              <Link to="/build/form"><ArrowLeft className="mr-2 h-4 w-4" />Back to editor</Link>
            </Button>
            <Button variant="outline" asChild>
              <Link to="/build/sections"><ListPlus className="mr-2 h-4 w-4" />Add or remove sections</Link>
            </Button>
            <Button onClick={() => navigate({ to: "/build/template" })}>
              Choose template<ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </div>
        </section>

        <aside className="hidden rounded-lg border border-border/70 bg-muted/25 p-3 lg:block">
          <p className="mb-2 px-1 text-xs text-muted-foreground">Live preview</p>
          <ResumePreview data={data} selectedSections={selectedSections} templateId={templateId} />
        </aside>
      </main>
    </div>
  );
}
