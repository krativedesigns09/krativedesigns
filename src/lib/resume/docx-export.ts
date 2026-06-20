import type { ResumeData, SectionKey } from "@/lib/resume/types";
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
};

export async function exportDocx(data: ResumeData, selectedSections: SectionKey[], templateId?: string) {
  const docx = await import("docx");
  const { saveAs } = await import("file-saver");
  const { Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType, BorderStyle, ImageRun } = docx;
  const tpl = getTemplate(templateId);

  const p = data.personal;
  const children: InstanceType<typeof Paragraph>[] = [];

  if (p.fullName.trim()) {
    // Photo (if template supports it and user provided one)
    if (tpl.supportsPhoto && p.photo) {
      try {
        const bytes = await dataUrlToBytes(p.photo);
        if (bytes) {
          children.push(
            new Paragraph({
              alignment: AlignmentType.LEFT,
              spacing: { after: 120 },
              children: [
                new ImageRun({
                  data: bytes,
                  transformation: { width: 90, height: 90 },
                  type: "png",
                } as unknown as ConstructorParameters<typeof ImageRun>[0]),
                }),
              ],
            }),
          );
        }
      } catch {
        // ignore image failure — keep export resilient
      }
    }
    children.push(
      new Paragraph({
        spacing: { after: 80 },
        children: [new TextRun({ text: p.fullName, bold: true, size: 40 })],
        alignment: AlignmentType.LEFT,
      }),
    );
    if (p.title)
      children.push(
        new Paragraph({
          spacing: { after: 80 },
          children: [new TextRun({ text: p.title, color: "555555", size: 24 })],
        }),
      );
    const contactItems = [p.email, p.phone, p.address, p.linkedin, p.github, p.portfolio].filter(Boolean);
    if (contactItems.length)
      children.push(new Paragraph({ children: [new TextRun({ text: contactItems.join("  •  "), color: "555555", size: 18 })] }));
    children.push(
      new Paragraph({
        border: { bottom: { color: "CCCCCC", space: 1, style: BorderStyle.SINGLE, size: 6 } },
      }),
    );
  }

  const sections = visibleSections(selectedSections, data).filter((s) => s !== "personal");
  for (const key of sections) {
    children.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 200, after: 80 },
        children: [new TextRun({ text: sectionTitleMap[key].toUpperCase(), bold: true, size: 22 })],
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
    case "summary":
      children.push(para(data.summary));
      break;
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
        if (e.description)
          e.description.split("\n").filter(Boolean).forEach((l) => children.push(para(`• ${l.replace(/^[-•]\s*/, "")}`)));
      });
      break;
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
      });
      break;
    case "skills":
      children.push(para(data.skills.join(" · ")));
      break;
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
      });
      break;
    case "certifications":
      data.certifications.forEach((c) =>
        children.push(
          para(`• ${c.name}${c.organization ? ` — ${c.organization}` : ""}${c.date ? ` (${c.date})` : ""}${c.link ? ` · ${c.link}` : ""}`),
        ),
      );
      break;
    case "achievements":
      data.achievements.forEach((a) =>
        children.push(para(`• ${a.title}${a.date ? ` (${a.date})` : ""}${a.description ? ` — ${a.description}` : ""}`)),
      );
      break;
    case "languages":
      children.push(para(data.languages.map((l) => `${l.language}${l.proficiency ? ` (${l.proficiency})` : ""}`).join(" · ")));
      break;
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
      });
      break;
    case "interests":
      children.push(para(data.interests.join(" · ")));
      break;
    case "references":
      data.references.forEach((r) =>
        children.push(para(`• ${r.name}${r.relation ? ` — ${r.relation}` : ""}${r.contact ? ` · ${r.contact}` : ""}`)),
      );
      break;
    case "social":
      data.social.forEach((s) => children.push(para(`• ${s.label}: ${s.url}`)));
      break;
    case "personal":
      break;
  }
}

async function dataUrlToBytes(src: string): Promise<Uint8Array | null> {
  try {
    if (src.startsWith("data:")) {
      const base64 = src.split(",")[1] ?? "";
      const bin = atob(base64);
      const arr = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
      return arr;
    }
    const res = await fetch(src);
    const buf = await res.arrayBuffer();
    return new Uint8Array(buf);
  } catch {
    return null;
  }
}
