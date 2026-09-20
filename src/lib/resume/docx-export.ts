import type { GenericEntry, ResumeData, SectionKey } from "@/lib/resume/types";
import { formatDateRange, visibleSections } from "@/lib/resume/helpers";
import { getTemplate, type ResumeTemplate } from "@/lib/resume/template-config";
import { A4_HEIGHT_DXA, A4_WIDTH_DXA, EXPORT_CONTENT_DXA, EXPORT_MARGIN_DXA, exportFont, halfPoints, withoutHash } from "@/lib/resume/export-theme";

const sectionTitleMap: Record<SectionKey, string> = {
  personal: "", summary: "Professional Summary", experience: "Experience", education: "Education",
  skills: "Skills", projects: "Projects", certifications: "Certifications", achievements: "Achievements",
  languages: "Languages", volunteer: "Volunteer Work", interests: "Interests", references: "References",
  social: "Links", internships: "Internships", leadership: "Leadership Experience",
  positions: "Positions of Responsibility", teaching: "Teaching Experience", business: "Business Experience",
  sales: "Sales Experience", marketing: "Marketing Experience", legal: "Legal Experience",
  clinical: "Clinical Experience", military: "Military Service", international: "International Experience",
  research: "Research Experience", publications: "Publications", thesis: "Thesis / Dissertation",
  conferences: "Conferences", scholarships: "Scholarships", portfolio: "Portfolio",
  opensource: "Open Source Contributions", creative: "Creative Works", exhibitions: "Exhibitions",
  performances: "Performances", technicalSkills: "Technical Skills", softSkills: "Soft Skills",
  techStack: "Technology Stack", awards: "Awards", licenses: "Licenses", patents: "Patents",
  mediaFeatures: "Media Features", memberships: "Professional Memberships", speaking: "Speaking Engagements",
  entrepreneurship: "Entrepreneurship", careerObjective: "Career Objective",
  additionalInfo: "Additional Information", custom: "",
};

type DocxModule = typeof import("docx");
type Block = InstanceType<DocxModule["Paragraph"]> | InstanceType<DocxModule["Table"]>;

type Context = {
  d: DocxModule;
  tpl: ResumeTemplate;
  font: string;
  accent: string;
  muted: string;
  divider: string;
  baseSize: number;
  bulletRef: string;
};

const noBorders = {
  top: { style: "nil", size: 0, color: "FFFFFF" },
  bottom: { style: "nil", size: 0, color: "FFFFFF" },
  left: { style: "nil", size: 0, color: "FFFFFF" },
  right: { style: "nil", size: 0, color: "FFFFFF" },
  insideHorizontal: { style: "nil", size: 0, color: "FFFFFF" },
  insideVertical: { style: "nil", size: 0, color: "FFFFFF" },
} as const;

export async function exportDocx(data: ResumeData, selectedSections: SectionKey[], templateId?: string) {
  const { saveAs } = await import("file-saver");
  const blob = await createDocxBlob(data, selectedSections, templateId);
  saveAs(blob, `${(data.personal.fullName || "resume").replace(/\s+/g, "_")}.docx`);
}

export async function createDocxBlob(data: ResumeData, selectedSections: SectionKey[], templateId?: string) {
  const d = await import("docx");
  const tpl = getTemplate(templateId);
  const ctx: Context = {
    d,
    tpl,
    font: exportFont(tpl),
    accent: withoutHash(tpl.accent),
    muted: withoutHash(tpl.mutedText),
    divider: withoutHash(tpl.divider),
    baseSize: halfPoints(tpl.font.sizeBase + 1),
    bulletRef: `resume-bullets-${tpl.id}`,
  };

  const children: Block[] = [];
  children.push(...await buildHeader(data, ctx));
  for (const key of visibleSections(selectedSections, data).filter((section) => section !== "personal")) {
    const title = key === "custom" ? (data.customTitle || "Custom Section") : sectionTitleMap[key];
    children.push(sectionHeading(title, ctx), ...renderSection(key, data, ctx));
  }

  const doc = new d.Document({
    styles: {
      default: {
        document: {
          run: { font: ctx.font, size: ctx.baseSize, color: withoutHash(tpl.text) },
          paragraph: { spacing: { line: 360, after: 0 } },
        },
      },
    },
    numbering: {
      config: [{
        reference: ctx.bulletRef,
        levels: [{
          level: 0,
          format: d.LevelFormat.BULLET,
          text: "•",
          alignment: d.AlignmentType.LEFT,
          style: { paragraph: { indent: { left: 300, hanging: 180 } } },
        }],
      }],
    },
    sections: [{
      properties: {
        page: {
          size: { width: A4_WIDTH_DXA, height: A4_HEIGHT_DXA },
          margin: { top: EXPORT_MARGIN_DXA, right: EXPORT_MARGIN_DXA, bottom: EXPORT_MARGIN_DXA, left: EXPORT_MARGIN_DXA },
        },
      },
      children,
    }],
  });

  return d.Packer.toBlob(doc);
}

async function buildHeader(data: ResumeData, ctx: Context): Promise<Block[]> {
  const { d, tpl } = ctx;
  const p = data.personal;
  if (!p.fullName.trim()) return [];
  const contact = [p.email, p.phone, p.address, p.linkedin, p.github, p.portfolio].filter(Boolean).join(
    tpl.style === "minimal" ? "   ·   " : tpl.style === "executive" ? "  •  " : "  |  ",
  );
  const centered = tpl.style === "ats-classic";
  const nameText = tpl.style === "ats-banner" || tpl.style === "ats-classic" ? p.fullName.toUpperCase() : p.fullName;
  const copy = [
    paragraph(ctx, [{ text: nameText, bold: true, color: tpl.style === "executive" ? ctx.accent : withoutHash(tpl.text), size: halfPoints(tpl.font.sizeName + (tpl.style === "executive" || tpl.style === "minimal" ? 6 : 8)) }], {
      alignment: centered ? d.AlignmentType.CENTER : d.AlignmentType.LEFT,
      spacing: { after: 80, line: 300 },
      keepNext: true,
    }),
    ...(p.title ? [paragraph(ctx, [{ text: p.title, bold: tpl.style !== "minimal", color: ctx.muted, size: halfPoints(tpl.font.sizeBase + 2) }], {
      alignment: centered ? d.AlignmentType.CENTER : d.AlignmentType.LEFT,
      spacing: { after: 80 },
      keepNext: true,
    })] : []),
    ...(contact ? [paragraph(ctx, [{ text: contact, color: ctx.muted, size: halfPoints(11) }], {
      alignment: centered ? d.AlignmentType.CENTER : d.AlignmentType.LEFT,
      spacing: { after: 0, line: 320 },
    })] : []),
  ];

  const image = tpl.supportsPhoto && p.photo ? await photoRun(p.photo, tpl.photoShape === "circle", ctx) : null;
  if (image) {
    const photoWidth = 1500;
    const copyWidth = EXPORT_CONTENT_DXA - photoWidth;
    return [new d.Table({
      width: { size: EXPORT_CONTENT_DXA, type: d.WidthType.DXA },
      columnWidths: [photoWidth, copyWidth],
      layout: d.TableLayoutType.FIXED,
      borders: noBorders,
      rows: [new d.TableRow({
        cantSplit: true,
        children: [
          new d.TableCell({ width: { size: photoWidth, type: d.WidthType.DXA }, borders: noBorders, verticalAlign: d.VerticalAlign.CENTER, margins: { top: 80, bottom: 80, left: 0, right: 180 }, children: [new d.Paragraph({ children: [image] })] }),
          new d.TableCell({ width: { size: copyWidth, type: d.WidthType.DXA }, borders: noBorders, verticalAlign: d.VerticalAlign.CENTER, margins: { top: 80, bottom: 80, left: 0, right: 0 }, children: copy }),
        ],
      })],
    }), spacer(ctx, 180)];
  }

  return [...copy, rule(ctx, tpl.style === "ats-banner" ? ctx.divider : ctx.divider, 12, 140)];
}

function sectionHeading(title: string, ctx: Context): InstanceType<DocxModule["Paragraph"]> {
  const { d, tpl } = ctx;
  const banner = tpl.style === "ats-banner";
  const color = banner ? "FFFFFF" : tpl.style === "executive" ? ctx.accent : withoutHash(tpl.text);
  return new d.Paragraph({
    keepNext: true,
    keepLines: true,
    spacing: { before: 180, after: 100, line: 260 },
    shading: banner ? { fill: ctx.accent, type: d.ShadingType.CLEAR } : undefined,
    border: banner ? undefined : { bottom: { color: tpl.style === "executive" ? ctx.accent : ctx.divider, space: 2, style: d.BorderStyle.SINGLE, size: tpl.style === "executive" ? 12 : 6 } },
    indent: banner ? { left: 100, right: 100 } : undefined,
    children: [new d.TextRun({ text: tpl.uppercaseHeadings ? title.toUpperCase() : title, bold: true, font: ctx.font, color, size: halfPoints(tpl.font.sizeHeading + 1) })],
  });
}

function paragraph(ctx: Context, runs: Array<{ text: string; bold?: boolean; color?: string; size?: number }>, options: Record<string, unknown> = {}) {
  return new ctx.d.Paragraph({
    spacing: { line: 360, after: 30 },
    ...options,
    children: runs.map((run) => new ctx.d.TextRun({ font: ctx.font, size: ctx.baseSize, ...run })),
  });
}

function spacer(ctx: Context, after: number) {
  return new ctx.d.Paragraph({ spacing: { after }, children: [] });
}

function rule(ctx: Context, color: string, size: number, after: number) {
  return new ctx.d.Paragraph({ border: { bottom: { color, space: 1, style: ctx.d.BorderStyle.SINGLE, size } }, spacing: { after }, children: [] });
}

function titleDateRow(title: string, date: string, ctx: Context) {
  const { d } = ctx;
  const titleWidth = 7500;
  const dateWidth = EXPORT_CONTENT_DXA - titleWidth;
  return new d.Table({
    width: { size: EXPORT_CONTENT_DXA, type: d.WidthType.DXA },
    columnWidths: [titleWidth, dateWidth],
    layout: d.TableLayoutType.FIXED,
    borders: noBorders,
    rows: [new d.TableRow({
      cantSplit: true,
      children: [
        new d.TableCell({ width: { size: titleWidth, type: d.WidthType.DXA }, borders: noBorders, margins: { top: 0, bottom: 0, left: 0, right: 100 }, children: [paragraph(ctx, [{ text: title, bold: true }], { keepNext: true, keepLines: true })] }),
        new d.TableCell({ width: { size: dateWidth, type: d.WidthType.DXA }, borders: noBorders, margins: { top: 0, bottom: 0, left: 100, right: 0 }, children: [paragraph(ctx, [{ text: date, color: ctx.muted, size: halfPoints(10) }], { alignment: d.AlignmentType.RIGHT, keepNext: true, keepLines: true })] }),
      ],
    })],
  });
}

function detail(text: string, ctx: Context, muted = false) {
  return paragraph(ctx, [{ text, color: muted ? ctx.muted : undefined, size: muted ? halfPoints(10) : undefined }], { keepLines: true });
}

function bullets(text: string, ctx: Context): Block[] {
  const lines = text.split("\n").map((line) => line.replace(/^[-•]\s*/, "").trim()).filter(Boolean);
  if (lines.length <= 1) return lines.length ? [detail(lines[0], ctx)] : [];
  return lines.map((line) => new ctx.d.Paragraph({
    numbering: { reference: ctx.bulletRef, level: 0 },
    spacing: { line: 360, after: 20 },
    keepLines: true,
    children: [new ctx.d.TextRun({ text: line, font: ctx.font, size: ctx.baseSize })],
  }));
}

function entry(title: string, date: string, details: Array<{ text?: string; muted?: boolean; bullets?: boolean }>, ctx: Context): Block[] {
  return [
    titleDateRow(title, date, ctx),
    ...details.flatMap((item) => item.text ? (item.bullets ? bullets(item.text, ctx) : [detail(item.text, ctx, item.muted)]) : []),
    spacer(ctx, 70),
  ];
}

function genericEntries(entries: GenericEntry[], ctx: Context): Block[] {
  return entries.flatMap((item) => entry(
    `${item.title}${item.organization ? ` · ${item.organization}` : ""}`,
    item.startDate || item.endDate || item.current ? formatDateRange(item.startDate, item.endDate, item.current) : "",
    [
      { text: item.location, muted: true },
      { text: item.extra, muted: true },
      { text: item.link, muted: true },
      { text: item.description },
    ],
    ctx,
  ));
}

function listItems(items: string[], ctx: Context): Block[] {
  return items.map((text) => new ctx.d.Paragraph({
    numbering: { reference: ctx.bulletRef, level: 0 },
    spacing: { line: 360, after: 20 },
    keepLines: true,
    children: [new ctx.d.TextRun({ text, font: ctx.font, size: ctx.baseSize })],
  }));
}

function renderSection(key: SectionKey, data: ResumeData, ctx: Context): Block[] {
  switch (key) {
    case "summary": return [detail(data.summary, ctx)];
    case "experience": return data.experience.flatMap((item) => entry(`${item.jobTitle}${item.organization ? ` · ${item.organization}` : ""}`, formatDateRange(item.startDate, item.endDate, item.current), [{ text: item.location, muted: true }, { text: item.description, bullets: true }], ctx));
    case "education": return data.education.flatMap((item) => entry(`${item.degree}${item.institution ? ` · ${item.institution}` : ""}`, formatDateRange(item.startDate, item.endDate, item.current), [{ text: item.location, muted: true }, { text: item.description }], ctx));
    case "skills": return [detail(data.skills.join(" · "), ctx)];
    case "projects": return data.projects.flatMap((item) => entry(`${item.name}${item.technologies ? ` — ${item.technologies}` : ""}`, item.duration || "", [{ text: item.link, muted: true }, { text: item.description }], ctx));
    case "certifications": return listItems(data.certifications.map((item) => `${item.name}${item.organization ? ` — ${item.organization}` : ""}${item.date ? ` (${item.date})` : ""}${item.link ? ` · ${item.link}` : ""}`), ctx);
    case "achievements": return listItems(data.achievements.map((item) => `${item.title}${item.date ? ` (${item.date})` : ""}${item.description ? ` — ${item.description}` : ""}`), ctx);
    case "languages": return [detail(data.languages.map((item) => `${item.language}${item.proficiency ? ` (${item.proficiency})` : ""}`).join(" · "), ctx)];
    case "volunteer": return data.volunteer.flatMap((item) => entry(`${item.role} · ${item.organization}`, formatDateRange(item.startDate, item.endDate, item.current), [{ text: item.description }], ctx));
    case "interests": return [detail(data.interests.join(" · "), ctx)];
    case "references": return listItems(data.references.map((item) => `${item.name}${item.relation ? ` — ${item.relation}` : ""}${item.contact ? ` · ${item.contact}` : ""}`), ctx);
    case "social": return listItems(data.social.map((item) => `${item.label}: ${item.url}`), ctx);
    case "technicalSkills": return [detail(data.technicalSkills.join(" · "), ctx)];
    case "softSkills": return [detail(data.softSkills.join(" · "), ctx)];
    case "techStack": return [detail(data.techStack.join(" · "), ctx)];
    case "careerObjective": return [detail(data.careerObjective, ctx)];
    case "additionalInfo": return [detail(data.additionalInfo, ctx)];
    case "custom": return [detail(data.customContent, ctx)];
    case "internships": case "leadership": case "positions": case "teaching": case "business":
    case "sales": case "marketing": case "legal": case "clinical": case "military": case "international":
    case "research": case "publications": case "thesis": case "conferences": case "scholarships":
    case "portfolio": case "opensource": case "creative": case "exhibitions": case "performances":
    case "awards": case "licenses": case "patents": case "mediaFeatures": case "memberships":
    case "speaking": case "entrepreneurship": return genericEntries(data[key], ctx);
    case "personal": return [];
  }
}

async function photoRun(src: string, circle: boolean, ctx: Context) {
  const image = await preparePhoto(src, circle);
  if (!image) return null;
  return new ctx.d.ImageRun({
    data: image,
    type: "png",
    transformation: { width: circle ? 96 : 92, height: circle ? 96 : 92 },
    altText: { title: "Profile photo", description: "Resume profile photo", name: "Profile photo" },
  });
}

async function preparePhoto(src: string, circle: boolean): Promise<Uint8Array | null> {
  try {
    const image = document.createElement("img");
    image.crossOrigin = "anonymous";
    image.src = src;
    await image.decode();
    const size = 384;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const context = canvas.getContext("2d");
    if (!context) return null;
    if (circle) {
      context.beginPath();
      context.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
      context.clip();
    }
    const sourceRatio = image.naturalWidth / image.naturalHeight;
    const sourceWidth = sourceRatio > 1 ? image.naturalHeight : image.naturalWidth;
    const sourceHeight = sourceRatio > 1 ? image.naturalHeight : image.naturalWidth;
    const sourceX = (image.naturalWidth - sourceWidth) / 2;
    const sourceY = (image.naturalHeight - sourceHeight) / 2;
    context.drawImage(image, sourceX, sourceY, sourceWidth, sourceHeight, 0, 0, size, size);
    const response = await fetch(canvas.toDataURL("image/png"));
    return new Uint8Array(await response.arrayBuffer());
  } catch {
    return null;
  }
}
