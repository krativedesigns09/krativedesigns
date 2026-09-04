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
import { ArrowLeft, ArrowRight, ChevronDown, ChevronUp, GripVertical, Lock } from "lucide-react";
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
    ],
  }),
  component: OrderSections,
});

function SortableRow({
  sKey,
  title,
  filled,
  onUp,
  onDown,
  isFirst,
  isLast,
}: {
  sKey: SectionKey;
  title: string;
  filled: boolean;
  onUp: () => void;
  onDown: () => void;
  isFirst: boolean;
  isLast: boolean;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: sKey });

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`flex items-center gap-3 rounded-xl border bg-card p-3 ${isDragging ? "z-10 shadow-lg" : ""}`}
    >
      <button
        type="button"
        className="cursor-grab touch-none rounded-md p-1 text-muted-foreground hover:bg-accent active:cursor-grabbing"
        aria-label={`Drag ${title}`}
        {...attributes}
        {...listeners}
      >
        <GripVertical className="h-5 w-5" />
      </button>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-medium">{title}</p>
               {!filled && <p className="text-xs text-muted-foreground">No content added yet — it will be placed after filled sections.</p>}
      </div>
      <div className="flex flex-col">
        <Button variant="ghost" size="icon" className="h-6 w-6" onClick={onUp} disabled={isFirst} aria-label={`Move ${title} up`}>
          <ChevronUp className="h-4 w-4" />
        </Button>
        <Button variant="ghost" size="icon" className="h-6 w-6" onClick={onDown} disabled={isLast} aria-label={`Move ${title} down`}>
          <ChevronDown className="h-4 w-4" />
        </Button>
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

  const move = (index: number, delta: number) => {
    const to = index + delta;
    if (to < 0 || to >= orderable.length) return;
    commit(arrayMove(orderable, index, to));
  };

  return (
    <div className="min-h-dvh bg-background">
      <header className="sticky top-0 z-30 border-b bg-background/80 backdrop-blur">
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
              Drag sections up or down — the downloaded PDF and DOCX follow exactly this order. Different
              professions prioritise different sections (e.g. legal roles often lead with Education or Bar
              Admissions, while engineers lead with Skills).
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
                {orderable.map((key, i) => (
                  <SortableRow
                    key={key}
                    sKey={key}
                    title={key === "custom" ? data.customTitle || "Custom Section" : sectionTitle(key)}
                    filled={isSectionFilled(key, data)}
                    onUp={() => move(i, -1)}
                    onDown={() => move(i, 1)}
                    isFirst={i === 0}
                    isLast={i === orderable.length - 1}
                  />
                ))}
              </SortableContext>
            </DndContext>
          </ul>

          <div className="mt-8 flex justify-between gap-2">
            <Button variant="outline" asChild>
              <Link to="/build/form"><ArrowLeft className="mr-2 h-4 w-4" />Back to editor</Link>
            </Button>
            <Button onClick={() => navigate({ to: "/build/template" })}>
              Choose template<ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </div>
        </section>

        <aside className="hidden rounded-2xl border bg-muted/20 p-3 lg:block">
          <p className="mb-2 px-1 text-xs text-muted-foreground">Live preview</p>
          <ResumePreview data={data} selectedSections={selectedSections} templateId={templateId} />
        </aside>
      </main>
    </div>
  );
}
