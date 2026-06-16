/**
 * JSON-style template configuration. Add new templates by appending to
 * the `templates` object and selecting them via `defaultTemplate`.
 */
export interface ResumeTemplate {
  id: string;
  name: string;
  font: { family: string; sizeBase: number; sizeHeading: number; sizeName: number };
  spacing: { section: number; entry: number; lineHeight: number };
  margins: { top: number; right: number; bottom: number; left: number };
  divider: { color: string; thickness: number };
  sectionTitle: { uppercase: boolean; letterSpacing: number };
  color: { text: string; muted: string; accent: string };
}

export const templates: Record<string, ResumeTemplate> = {
  classic: {
    id: "classic",
    name: "Classic ATS",
    font: { family: "Helvetica", sizeBase: 10, sizeHeading: 11, sizeName: 20 },
    spacing: { section: 12, entry: 8, lineHeight: 1.4 },
    margins: { top: 36, right: 40, bottom: 36, left: 40 },
    divider: { color: "#d1d5db", thickness: 0.6 },
    sectionTitle: { uppercase: true, letterSpacing: 1.2 },
    color: { text: "#111827", muted: "#4b5563", accent: "#111827" },
  },
};

export const defaultTemplate = templates.classic;
