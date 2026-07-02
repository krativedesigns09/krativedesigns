// Shared helper for multi-location content placement.
// Stored as CSV string in faqs.page_context and resources.builder_context.

export const LOCATION_OPTIONS: { value: string; label: string }[] = [
  { value: "homepage", label: "Homepage" },
  { value: "resume_builder", label: "Resume Builder (all steps)" },
  { value: "sections_builder", label: "Section Picker (builder)" },
  { value: "summary_builder", label: "Summary step (builder)" },
  { value: "download_success", label: "Download / Review page" },
  { value: "faq", label: "FAQ page" },
  { value: "resources", label: "Resources page" },
  { value: "all_pages", label: "All pages" },
];

export function parseLocations(stored: string | null | undefined): string[] {
  return (stored ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

export function matchesLocation(stored: string | null | undefined, target: string): boolean {
  const tokens = parseLocations(stored);
  if (tokens.includes(target)) return true;
  if (tokens.includes("all_pages") || tokens.includes("all")) return true;
  // Backward-compat aliases
  if (target === "download_success" && tokens.includes("download")) return true;
  if (target === "resources" && tokens.includes("resources_page")) return true;
  return false;
}

export function serializeLocations(list: string[]): string {
  return Array.from(new Set(list.filter(Boolean))).join(",");
}
