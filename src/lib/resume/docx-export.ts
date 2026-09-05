// ============================================================
// src/lib/resume/docx-export.ts  — PART 1 of 2
// ============================================================
import type { ResumeData, SectionKey, GenericEntry } from "@/lib/resume/types";
import { formatDateRange, visibleSections } from "@/lib/resume/helpers";
import { getTemplate } from "@/lib/resume/template-config";

const sectionTitleMap: Record<SectionKey, string> = {
  personal: "",
  summary: "Professional Summary",
  experience: "Experience",
  education: "Education",
  skills: "Skills",
  projects: "Projects",
  certifications: "Certifications",
  achievements: "Achievements",
  languages: "Languages",
  volunteer: "Volunteer Work",
  interests: "Interests",
  references: "References",
  social: "Links",
  internships: "Internships",
  leadership: "Leadership Experience",
  positions: "Positions of Responsibility",
  teaching: "Teaching Experience",
  business: "Business Experience",
  sales: "Sales Experience",
  marketing: "Marketing Experience",
  legal: "Legal Experience",
  clinical: "Clinical Experience",
  military: "Military Service",
  international: "International Experience",
  research: "Research Experience",
  publications: "Publications",
  thesis: "Thesis / Dissertation",
  conferences: "Conferences",
  scholarships: "Scholarships",
  portfolio: "Portfolio",
  opensource: "Open Source Contributions",
  creative: "Creative Works",
  exhibitions: "Exhibitions",
  performances: "Performances",
  technicalSkills: "Technical Skills",
  softSkills: "Soft Skills",
  techStack: "Technology Stack",
  awards: "Awards",
  licenses: "Licenses",
  patents: "Patents",
  mediaFeatures: "Media Features",
  memberships: "Professional Memberships",
  speaking: "Speaking Engagements",
  entrepreneurship: "Entrepreneurship",
  careerObjective: "Career Objective",
  additionalInfo: "Additional Information",
  custom: "",
};

export async function exportDocx(data: ResumeData, selectedSections: SectionKey[], templateId?: string) {
  const docx = await import("docx");
  const { saveAs } = await import("file-saver");
  const { Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType, BorderStyle, ImageRun } = docx;
  const tpl = getTemplate(templateId);

  const p = data.personal;
  const children: InstanceType<typeof Paragraph>[] = [];

  if (p.fullName.trim()) {
    if (tpl.supportsPhoto && p.photo) {
      try {
        const image = await dataUrlToBytes(p.photo);
        if (image) {
          children.push(
            new Paragraph({
              alignment: AlignmentType.LEFT,
              spacing: { after: 120 },
              children: [
                new ImageRun({
                  data: image.bytes,
                  transformation: { width: 90, height: 90 },
                  type: image.type,
                } as unknown as ConstructorParameters<typeof ImageRun>[0]),
              ],
            }),
          );
        }
      } catch { /* ignore */ }
    }
    children.push(
      new Paragraph({ spacing: { after: 80 }, children: [new TextRun({ text: p.fullName, bold: true, size: 40 })], alignment: AlignmentType.LEFT }),
    );
    if (p.title)
      children.push(new Paragraph({ spacing: { after: 80 }, children: [new TextRun({ text: p.title, color: "555555", size: 24 })] }));
    const contactItems = [p.email, p.phone, p.address, p.linkedin, p.github, p.portfolio].filter(Boolean);
    if (contactItems.length)
      children.push(new Paragraph({ children: [new TextRun({ text: contactItems.join("  •  "), color: "555555", size: 18 })] }));
    children.push(new Paragraph({ border: { bottom: { color: "CCCCCC", space: 1, style: BorderStyle.SINGLE, size: 6 } } }));
  }

  const sections = visibleSections(selectedSections, data).filter((s) => s !== "personal");
  for (const key of sections) {
    const title = key === "custom" ? (data.customTitle || "Custom Section") : sectionTitleMap[key];
    children.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 200, after: 80 },
        children: [new TextRun({ text: title.toUpperCase(), bold: true, size: 22 })],
        border: { bottom: { color: "CCCCCC", space: 1, style: BorderStyle.SINGLE, size: 6 } },
      }),
    );
    renderDocxSection(key, data, children, Paragraph, TextRun);
  }

  const doc = new Document({
    sections: [{ properties: { page: { margin: { top: 720, right: 720, bottom: 720, left: 720 } } }, children }],
  });
  const blob = await Packer.toBlob(doc);
  saveAs(blob, `${(p.fullName || "resume").replace(/\s+/g, "_")}.docx`);
}

async function dataUrlToBytes(src: string): Promise<{ bytes: Uint8Array; type: "png" | "jpg" | "gif" } | null> {
  try {
    if (src.startsWith("data:")) {
      const mime = src.slice(5, src.indexOf(";"));
      const base64 = src.split(",")[1] ?? "";
      const bin = atob(base64);
      const arr = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
      return { bytes: arr, type: mime === "image/jpeg" ? "jpg" : mime === "image/gif" ? "gif" : "png" };
    }
    const res = await fetch(src);
    const buf = await res.arrayBuffer();
    const mime = res.headers.get("content-type") ?? "";
    return { bytes: new Uint8Array(buf), type: mime.includes("jpeg") ? "jpg" : mime.includes("gif") ? "gif" : "png" };
  } catch { return null; }
}
// ============================================================
// src/lib/resume/docx-export.ts  — PART 2 of 2
// (Paste directly AFTER Part 1 — remove this comment line)
// ============================================================

function addGenericEntries(
  entries: GenericEntry[],
  children: InstanceType<typeof import("docx").Paragraph>[],
  Paragraph: typeof import("docx").Paragraph,
  TextRun: typeof import("docx").TextRun,
) {
  const para = (text: string, opts: { bold?: boolean; color?: string } = {}) =>
    new Paragraph({ children: [new TextRun({ text, ...opts })] });

  entries.forEach((e) => {
    const datePart = (e.startDate || e.endDate || e.current) ? formatDateRange(e.startDate, e.endDate, e.current) : "";
    children.push(
      new Paragraph({
        children: [
          new TextRun({ text: `${e.title}${e.organization ? ` · ${e.organization}` : ""}`, bold: true }),
          datePart ? new TextRun({ text: `   ${datePart}`, color: "555555" }) : new TextRun({ text: "" }),
        ],
      }),
    );
    if (e.location) children.push(para(e.location, { color: "555555" }));
    if (e.extra)    children.push(para(e.extra,    { color: "555555" }));
    if (e.link)     children.push(para(e.link,     { color: "555555" }));
    if (e.description) children.push(para(e.description));
  });
}

function renderDocxSection(
  key: SectionKey,
  data: ResumeData,
  children: InstanceType<typeof import("docx").Paragraph>[],
  Paragraph: typeof import("docx").Paragraph,
  TextRun: typeof import("docx").TextRun,
) {
  const para = (text: string, opts: { bold?: boolean; color?: string } = {}) =>
    new Paragraph({ children: [new TextRun({ text, ...opts })] });

  switch (key) {
    // ── Original sections ────────────────────────────────────
    case "summary":
      children.push(para(data.summary)); break;
    case "experience":
      data.experience.forEach((e) => {
        children.push(
          new Paragraph({
            children: [
              new TextRun({ text: `${e.jobTitle}${e.organization ? ` · ${e.organization}` : ""}`, bold: true }),
              new TextRun({ text: `   ${formatDateRange(e.startDate, e.endDate, e.current)}`, color: "555555" }),
            ],
          }),
        );
        if (e.location) children.push(para(e.location, { color: "555555" }));
        if (e.description) e.description.split("\n").filter(Boolean).forEach((l) => children.push(para(`• ${l.replace(/^[-•]\s*/, "")}`)));
      }); break;
    case "education":
      data.education.forEach((e) => {
        children.push(
          new Paragraph({
            children: [
              new TextRun({ text: `${e.degree}${e.institution ? ` · ${e.institution}` : ""}`, bold: true }),
              new TextRun({ text: `   ${formatDateRange(e.startDate, e.endDate, e.current)}`, color: "555555" }),
            ],
          }),
        );
        if (e.location) children.push(para(e.location, { color: "555555" }));
        if (e.description) children.push(para(e.description));
      }); break;
    case "skills":
      children.push(para(data.skills.join(" · "))); break;
    case "projects":
      data.projects.forEach((p) => {
        children.push(
          new Paragraph({
            children: [
              new TextRun({ text: `${p.name}${p.technologies ? ` — ${p.technologies}` : ""}`, bold: true }),
              new TextRun({ text: p.duration ? `   ${p.duration}` : "", color: "555555" }),
            ],
          }),
        );
        if (p.link) children.push(para(p.link, { color: "555555" }));
        if (p.description) children.push(para(p.description));
      }); break;
    case "certifications":
      data.certifications.forEach((c) =>
        children.push(para(`• ${c.name}${c.organization ? ` — ${c.organization}` : ""}${c.date ? ` (${c.date})` : ""}${c.link ? ` · ${c.link}` : ""}`))
      ); break;
    case "achievements":
      data.achievements.forEach((a) =>
        children.push(para(`• ${a.title}${a.date ? ` (${a.date})` : ""}${a.description ? ` — ${a.description}` : ""}`))
      ); break;
    case "languages":
      children.push(para(data.languages.map((l) => `${l.language}${l.proficiency ? ` (${l.proficiency})` : ""}`).join(" · "))); break;
    case "volunteer":
      data.volunteer.forEach((v) => {
        children.push(
          new Paragraph({
            children: [
              new TextRun({ text: `${v.role} · ${v.organization}`, bold: true }),
              new TextRun({ text: `   ${formatDateRange(v.startDate, v.endDate, v.current)}`, color: "555555" }),
            ],
          }),
        );
        if (v.description) children.push(para(v.description));
      }); break;
    case "interests":
      children.push(para(data.interests.join(" · "))); break;
    case "references":
      data.references.forEach((r) =>
        children.push(para(`• ${r.name}${r.relation ? ` — ${r.relation}` : ""}${r.contact ? ` · ${r.contact}` : ""}`))
      ); break;
    case "social":
      data.social.forEach((s) => children.push(para(`• ${s.label}: ${s.url}`))); break;
    // ── Tag list sections ─────────────────────────────────────
    case "technicalSkills": children.push(para(data.technicalSkills.join(" · "))); break;
    case "softSkills":      children.push(para(data.softSkills.join(" · "))); break;
    case "techStack":       children.push(para(data.techStack.join(" · "))); break;
    // ── Text block sections ───────────────────────────────────
    case "careerObjective": children.push(para(data.careerObjective)); break;
    case "additionalInfo":  children.push(para(data.additionalInfo)); break;
    // ── Custom section ────────────────────────────────────────
    case "custom": children.push(para(data.customContent)); break;
    // ── Generic multi-entry sections ──────────────────────────
    case "internships":      addGenericEntries(data.internships, children, Paragraph, TextRun); break;
    case "leadership":       addGenericEntries(data.leadership, children, Paragraph, TextRun); break;
    case "positions":        addGenericEntries(data.positions, children, Paragraph, TextRun); break;
    case "teaching":         addGenericEntries(data.teaching, children, Paragraph, TextRun); break;
    case "business":         addGenericEntries(data.business, children, Paragraph, TextRun); break;
    case "sales":            addGenericEntries(data.sales, children, Paragraph, TextRun); break;
    case "marketing":        addGenericEntries(data.marketing, children, Paragraph, TextRun); break;
    case "legal":            addGenericEntries(data.legal, children, Paragraph, TextRun); break;
    case "clinical":         addGenericEntries(data.clinical, children, Paragraph, TextRun); break;
    case "military":         addGenericEntries(data.military, children, Paragraph, TextRun); break;
    case "international":    addGenericEntries(data.international, children, Paragraph, TextRun); break;
    case "research":         addGenericEntries(data.research, children, Paragraph, TextRun); break;
    case "publications":     addGenericEntries(data.publications, children, Paragraph, TextRun); break;
    case "thesis":           addGenericEntries(data.thesis, children, Paragraph, TextRun); break;
    case "conferences":      addGenericEntries(data.conferences, children, Paragraph, TextRun); break;
    case "scholarships":     addGenericEntries(data.scholarships, children, Paragraph, TextRun); break;
    case "portfolio":        addGenericEntries(data.portfolio, children, Paragraph, TextRun); break;
    case "opensource":       addGenericEntries(data.opensource, children, Paragraph, TextRun); break;
    case "creative":         addGenericEntries(data.creative, children, Paragraph, TextRun); break;
    case "exhibitions":      addGenericEntries(data.exhibitions, children, Paragraph, TextRun); break;
    case "performances":     addGenericEntries(data.performances, children, Paragraph, TextRun); break;
    case "awards":           addGenericEntries(data.awards, children, Paragraph, TextRun); break;
    case "licenses":         addGenericEntries(data.licenses, children, Paragraph, TextRun); break;
    case "patents":          addGenericEntries(data.patents, children, Paragraph, TextRun); break;
    case "mediaFeatures":    addGenericEntries(data.mediaFeatures, children, Paragraph, TextRun); break;
    case "memberships":      addGenericEntries(data.memberships, children, Paragraph, TextRun); break;
    case "speaking":         addGenericEntries(data.speaking, children, Paragraph, TextRun); break;
    case "entrepreneurship": addGenericEntries(data.entrepreneurship, children, Paragraph, TextRun); break;
    case "personal": break;
  }
}
