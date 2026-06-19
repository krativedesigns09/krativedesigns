/**
 * Template definitions. Templates are STRICTLY a visual layer — they never
 * influence which sections exist, their order, or their content. Sections
 * are user-defined and dynamic; templates only describe how they look.
 *
 * Add a template by appending to `templates` and giving it a unique id.
 * Both `ResumePreview` and `ResumePdf` branch on `template.style` and
 * `template.id` to apply the look.
 */

export type TemplateId = "executive-blue" | "minimal-modern" | "ats-pro" | "ats-classic";

export interface ResumeTemplate {
  id: TemplateId;
  name: string;
  description: string;
  /** "executive" = colored sidebar accents, photo round. "minimal" = whitespace, photo square.
   *  "ats-banner" = rectangular section title bars, no photo. "ats-classic" = traditional, no photo. */
  style: "executive" | "minimal" | "ats-banner" | "ats-classic";
  supportsPhoto: boolean;
  photoShape: "circle" | "square" | null;
  accent: string;       // hex
  mutedText: string;
  text: string;
  background: string;
  divider: string;
  font: { family: string; sizeBase: number; sizeHeading: number; sizeName: number };
  uppercaseHeadings: boolean;
}

export const templates: Record<TemplateId, ResumeTemplate> = {
  "executive-blue": {
    id: "executive-blue",
    name: "Executive Blue",
    description: "Corporate premium · photo enabled · blue accents · spacious",
    style: "executive",
    supportsPhoto: true,
    photoShape: "circle",
    accent: "#1e3a8a",
    mutedText: "#475569",
    text: "#0f172a",
    background: "#f1f5f9",
    divider: "#1e3a8a",
    font: { family: "Helvetica", sizeBase: 10, sizeHeading: 12, sizeName: 24 },
    uppercaseHeadings: true,
  },
  "minimal-modern": {
    id: "minimal-modern",
    name: "Minimal Modern",
    description: "Clean whitespace-first portfolio look · photo enabled (square)",
    style: "minimal",
    supportsPhoto: true,
    photoShape: "square",
    accent: "#111827",
    mutedText: "#6b7280",
    text: "#111827",
    background: "#ffffff",
    divider: "#e5e7eb",
    font: { family: "Helvetica", sizeBase: 10, sizeHeading: 11, sizeName: 22 },
    uppercaseHeadings: true,
  },
  "ats-pro": {
    id: "ats-pro",
    name: "ATS Pro",
    description: "Maximum machine-readability · section header bars · no photo",
    style: "ats-banner",
    supportsPhoto: false,
    photoShape: null,
    accent: "#1f2937",
    mutedText: "#374151",
    text: "#111827",
    background: "#ffffff",
    divider: "#1f2937",
    font: { family: "Helvetica", sizeBase: 10, sizeHeading: 11, sizeName: 20 },
    uppercaseHeadings: true,
  },
  "ats-classic": {
    id: "ats-classic",
    name: "ATS Classic",
    description: "Traditional black & white · recruiter-friendly · no photo",
    style: "ats-classic",
    supportsPhoto: false,
    photoShape: null,
    accent: "#000000",
    mutedText: "#4b5563",
    text: "#000000",
    background: "#ffffff",
    divider: "#000000",
    font: { family: "Times-Roman", sizeBase: 10, sizeHeading: 11, sizeName: 20 },
    uppercaseHeadings: true,
  },
};

export const templateList: ResumeTemplate[] = Object.values(templates);
export const defaultTemplate: ResumeTemplate = templates["ats-classic"];
export const getTemplate = (id: string | null | undefined): ResumeTemplate =>
  (id && (templates as Record<string, ResumeTemplate>)[id]) || defaultTemplate;
