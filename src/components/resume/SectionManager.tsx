// ============================================================
// src/components/resume/SectionManager.tsx
// Shared "Add or remove sections" control. Can be used at any
// builder stage (form entry, review, ordering). Removing a
// section only hides it — its data stays in the store, so
// re-adding it restores everything the user typed.
// ============================================================
import { ListPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useResumeStore } from "@/lib/resume/store";
import { ALL_SECTIONS } from "@/lib/resume/all-sections";
import type { SectionKey } from "@/lib/resume/types";
import { cn } from "@/lib/utils";

interface SectionManagerProps {
  className?: string;
  align?: "start" | "center" | "end";
}

export function SectionManager({ className, align = "end" }: SectionManagerProps) {
  const { selectedSections, setSelectedSections } = useResumeStore();

  const toggle = (key: SectionKey, on: boolean) => {
    if (key === "personal") return; // always present
    setSelectedSections(on ? [...selectedSections, key] : selectedSections.filter((k) => k !== key));
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" className={cn(className)}>
          <ListPlus className="mr-1.5 h-4 w-4" />
          Sections
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align={align} className="max-h-[70dvh] w-64 overflow-y-auto">
        <DropdownMenuLabel>Add or remove sections</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuCheckboxItem checked disabled>
          Personal Information
        </DropdownMenuCheckboxItem>
        {ALL_SECTIONS.filter((s) => s.key !== "personal").map((s) => (
          <DropdownMenuCheckboxItem
            key={s.key}
            checked={selectedSections.includes(s.key)}
            onCheckedChange={(v) => toggle(s.key, v === true)}
            onSelect={(e) => e.preventDefault()}
          >
            {s.title}
          </DropdownMenuCheckboxItem>
        ))}
        <DropdownMenuSeparator />
        <p className="px-2 py-1.5 text-xs text-muted-foreground">
          Content you've already entered is kept when a section is removed — switch it back on anytime.
        </p>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
