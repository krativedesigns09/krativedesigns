// ============================================================
// src/components/resume/ResumePreview.tsx  — PART 1 of 2
// ============================================================
import { useEffect, useRef, useState } from "react";
import type { ResumeData, SectionKey } from "@/lib/resume/types";
import { formatDateRange, visibleSections } from "@/lib/resume/helpers";
import { getTemplate, type ResumeTemplate } from "@/lib/resume/template-config";

interface Props {
  data: ResumeData;
  selectedSections: SectionKey[];
  templateId?: string;
  thumbnail?: boolean;
}

// Titles for every section key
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
  // New sections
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
  custom: "", // title comes from data.customTitle
};

const A4_WIDTH_PX = 794;
const A4_HEIGHT_PX = 1123;

export function ResumePreview({ data, selectedSections, templateId, thumbnail }: Props) {
  const tpl = getTemplate(templateId);
  const sections = visibleSections(selectedSections, data).filter((s) => s !== "personal");
  const hasPersonal = !!data.personal.fullName.trim();

  const page = (
    <div
      id={thumbnail ? undefined : "resume-preview-root"}
      style={{
        width: A4_WIDTH_PX,
        minHeight: thumbnail ? undefined : A4_HEIGHT_PX,
        background: tpl.background,
        color: tpl.text,
        padding: "56px 56px",
        fontFamily:
          tpl.style === "ats-classic"
            ? "Georgia, 'Times New Roman', serif"
            : "Helvetica, Arial, sans-serif",
        fontSize: tpl.font.sizeBase + 1,
        lineHeight: 1.5,
        boxShadow: thumbnail ? "none" : "0 4px 24px rgba(0,0,0,0.10)",
      }}
    >
      {hasPersonal && <Header data={data} tpl={tpl} />}
      {sections.map((key) => {
        const title = key === "custom" ? (data.customTitle || "Custom Section") : sectionTitleMap[key];
        return (
          <Section key={key} title={title} tpl={tpl}>
            {renderSection(key, data)}
          </Section>
        );
      })}
    </div>
  );

  if (thumbnail) {
    return (
      <div className="relative overflow-hidden rounded-md border bg-white" style={{ aspectRatio: "210/297" }}>
        <div style={{ transform: "scale(0.34)", transformOrigin: "top left", width: A4_WIDTH_PX, pointerEvents: "none" }}>
          {page}
        </div>
      </div>
    );
  }

  return <ResponsiveA4>{page}</ResponsiveA4>;
}

function ResponsiveA4({ children }: { children: React.ReactNode }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const [contentHeight, setContentHeight] = useState(A4_HEIGHT_PX);
  const [scale, setScale] = useState(() => {
    if (typeof window === "undefined") return 1;
    const w = Math.min(window.innerWidth - 32, A4_WIDTH_PX);
    return Math.min(1, Math.max(0.2, w / A4_WIDTH_PX));
  });

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const calc = () => {
      const w = el.clientWidth;
      if (w > 0) setScale(Math.min(1, w / A4_WIDTH_PX));
      const measured = contentRef.current?.scrollHeight ?? A4_HEIGHT_PX;
      setContentHeight(Math.max(A4_HEIGHT_PX, measured));
    };
    calc();
    const ro = new ResizeObserver(calc);
    ro.observe(el);
    if (contentRef.current) ro.observe(contentRef.current);
    return () => ro.disconnect();
  }, []);

  return (
    <div ref={wrapRef} className="w-full max-w-full overflow-hidden">
      <div style={{ width: A4_WIDTH_PX * scale, height: contentHeight * scale, maxWidth: "100%", margin: "0 auto", overflow: "hidden" }}>
        <div ref={contentRef} style={{ transform: `scale(${scale})`, transformOrigin: "top left", width: A4_WIDTH_PX }}>
          {children}
        </div>
      </div>
    </div>
  );
}

function Header({ data, tpl }: { data: ResumeData; tpl: ResumeTemplate }) {
  const p = data.personal;
  const contact = [p.email, p.phone, p.address, p.linkedin, p.github, p.portfolio].filter(Boolean);
  const photo = tpl.supportsPhoto && p.photo ? p.photo : null;

  if (tpl.style === "executive") {
    return (
      <header style={{ display: "flex", gap: 22, alignItems: "center", background: "#ffffff", padding: 22, borderRadius: 8, borderLeft: `6px solid ${tpl.accent}`, marginBottom: 24 }}>
        {photo && <img src={photo} alt="" style={{ width: 96, height: 96, borderRadius: "50%", objectFit: "cover", border: `3px solid ${tpl.accent}`, flexShrink: 0 }} />}
        <div style={{ minWidth: 0 }}>
          <h1 style={{ margin: 0, fontSize: tpl.font.sizeName + 6, fontWeight: 800, color: tpl.accent, letterSpacing: 0.5, lineHeight: 1.1 }}>{p.fullName}</h1>
          {p.title && <p style={{ margin: "8px 0 12px", color: tpl.mutedText, fontWeight: 600, fontSize: tpl.font.sizeBase + 2 }}>{p.title}</p>}
          {!!contact.length && <p style={{ margin: 0, color: tpl.mutedText, fontSize: 11, lineHeight: 1.6 }}>{contact.join("  •  ")}</p>}
        </div>
      </header>
    );
  }

  if (tpl.style === "minimal") {
    return (
      <header style={{ display: "flex", gap: 20, alignItems: "center", marginBottom: 24 }}>
        {photo && <img src={photo} alt="" style={{ width: 92, height: 92, borderRadius: 6, objectFit: "cover", flexShrink: 0 }} />}
        <div style={{ minWidth: 0 }}>
          <h1 style={{ margin: 0, fontSize: tpl.font.sizeName + 6, fontWeight: 700, letterSpacing: 1, lineHeight: 1.1 }}>{p.fullName}</h1>
          {p.title && <p style={{ margin: "8px 0 12px", color: tpl.mutedText, fontWeight: 400, fontSize: tpl.font.sizeBase + 2, letterSpacing: 0.5 }}>{p.title}</p>}
          {!!contact.length && <p style={{ margin: 0, color: tpl.mutedText, fontSize: 11, lineHeight: 1.6 }}>{contact.join("   ·   ")}</p>}
        </div>
      </header>
    );
  }

  return (
    <header style={{ marginBottom: 22, textAlign: tpl.style === "ats-classic" ? "center" : "left" }}>
      <h1 style={{ margin: 0, fontSize: tpl.font.sizeName + 8, fontWeight: 800, letterSpacing: 1.5, textTransform: "uppercase", lineHeight: 1.1 }}>{p.fullName}</h1>
      {p.title && <p style={{ margin: "10px 0 10px", color: tpl.mutedText, fontWeight: 600, fontSize: tpl.font.sizeBase + 2, textTransform: tpl.style === "ats-banner" ? "uppercase" : "none", letterSpacing: 0.5 }}>{p.title}</p>}
      {!!contact.length && <p style={{ margin: 0, color: tpl.mutedText, fontSize: 11, lineHeight: 1.7 }}>{contact.join("  |  ")}</p>}
      <hr style={{ border: 0, borderTop: `1.5px solid ${tpl.divider}`, marginTop: 14 }} />
    </header>
  );
}

function Section({ title, tpl, children }: { title: string; tpl: ResumeTemplate; children: React.ReactNode }) {
  const headingStyle: React.CSSProperties = {
    fontSize: tpl.font.sizeHeading + 1, fontWeight: 700, margin: "0 0 8px",
    textTransform: tpl.uppercaseHeadings ? "uppercase" : "none", letterSpacing: 1, color: tpl.accent,
  };
  if (tpl.style === "executive") {
    headingStyle.borderBottom = `2px solid ${tpl.accent}`; headingStyle.paddingBottom = 3;
  } else if (tpl.style === "minimal") {
    headingStyle.borderBottom = `1px solid ${tpl.divider}`; headingStyle.paddingBottom = 4; headingStyle.color = tpl.text;
  } else if (tpl.style === "ats-banner") {
    headingStyle.background = tpl.accent; headingStyle.color = "#ffffff"; headingStyle.padding = "4px 8px";
  } else {
    headingStyle.borderBottom = `1px solid ${tpl.divider}`; headingStyle.paddingBottom = 2; headingStyle.color = tpl.text;
  }
  return (
    <section style={{ marginBottom: 14 }}>
      <h2 style={headingStyle}>{title}</h2>
      {children}
    </section>
  );
}

function BulletList({ text }: { text: string }) {
  const lines = text.split("\n").map((l) => l.replace(/^[-•]\s*/, "").trim()).filter(Boolean);
  if (lines.length <= 1) return <p style={{ margin: "2px 0 0" }}>{text}</p>;
  return (
    <ul style={{ margin: "4px 0 0", paddingLeft: 16 }}>
      {lines.map((l, i) => <li key={i}>{l}</li>)}
    </ul>
  );
}
// ============================================================
// src/components/resume/ResumePreview.tsx  — PART 2 of 2
// (Paste directly AFTER Part 1 — remove this comment line)
// ============================================================
import type { GenericEntry } from "@/lib/resume/types";

function GenericList({ entries }: { entries: GenericEntry[] }) {
  return (
    <div>
      {entries.map((e) => (
        <div key={e.id} style={{ marginBottom: 8 }}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
            <strong>
              {e.title}
              {e.organization ? ` · ${e.organization}` : ""}
            </strong>
            <span style={{ color: "#4b5563" }}>
              {(e.startDate || e.endDate || e.current)
                ? formatDateRange(e.startDate, e.endDate, e.current)
                : ""}
            </span>
          </div>
          {e.location && <div style={{ color: "#4b5563", fontSize: 10 }}>{e.location}</div>}
          {e.extra && <div style={{ color: "#4b5563", fontSize: 10 }}>{e.extra}</div>}
          {e.link && <div style={{ color: "#4b5563", fontSize: 10 }}>{e.link}</div>}
          {e.description && <p style={{ margin: "2px 0 0" }}>{e.description}</p>}
        </div>
      ))}
    </div>
  );
}

function renderSection(key: SectionKey, data: ResumeData): React.ReactNode {
  // ── Original sections ───────────────────────────────────────
  switch (key) {
    case "summary":
      return <p style={{ margin: 0, whiteSpace: "pre-wrap" }}>{data.summary}</p>;
    case "experience":
      return (
        <div>
          {data.experience.map((e) => (
            <div key={e.id} style={{ marginBottom: 8 }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                <strong>{e.jobTitle}{e.organization ? ` · ${e.organization}` : ""}</strong>
                <span style={{ color: "#4b5563" }}>{formatDateRange(e.startDate, e.endDate, e.current)}</span>
              </div>
              {e.location && <div style={{ color: "#4b5563", fontSize: 10 }}>{e.location}</div>}
              {e.description && <BulletList text={e.description} />}
            </div>
          ))}
        </div>
      );
    case "education":
      return (
        <div>
          {data.education.map((e) => (
            <div key={e.id} style={{ marginBottom: 8 }}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                <strong>{e.degree}{e.institution ? ` · ${e.institution}` : ""}</strong>
                <span style={{ color: "#4b5563" }}>{formatDateRange(e.startDate, e.endDate, e.current)}</span>
              </div>
              {e.location && <div style={{ color: "#4b5563", fontSize: 10 }}>{e.location}</div>}
              {e.description && <p style={{ margin: "2px 0 0" }}>{e.description}</p>}
            </div>
          ))}
        </div>
      );
    case "skills":
      return <p style={{ margin: 0 }}>{data.skills.join(" · ")}</p>;
    case "projects":
      return (
        <div>
          {data.projects.map((p) => (
            <div key={p.id} style={{ marginBottom: 8 }}>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <strong>{p.name}{p.technologies ? ` — ${p.technologies}` : ""}</strong>
                <span style={{ color: "#4b5563" }}>{p.duration}</span>
              </div>
              {p.link && <div style={{ color: "#4b5563", fontSize: 10 }}>{p.link}</div>}
              {p.description && <p style={{ margin: "2px 0 0" }}>{p.description}</p>}
            </div>
          ))}
        </div>
      );
    case "certifications":
      return (
        <ul style={{ margin: 0, paddingLeft: 16 }}>
          {data.certifications.map((c) => (
            <li key={c.id}><strong>{c.name}</strong>{c.organization ? ` — ${c.organization}` : ""}{c.date ? ` (${c.date})` : ""}{c.link ? ` · ${c.link}` : ""}</li>
          ))}
        </ul>
      );
    case "achievements":
      return (
        <ul style={{ margin: 0, paddingLeft: 16 }}>
          {data.achievements.map((a) => (
            <li key={a.id}><strong>{a.title}</strong>{a.date ? ` (${a.date})` : ""}{a.description ? ` — ${a.description}` : ""}</li>
          ))}
        </ul>
      );
    case "languages":
      return <p style={{ margin: 0 }}>{data.languages.map((l) => `${l.language}${l.proficiency ? ` (${l.proficiency})` : ""}`).join(" · ")}</p>;
    case "volunteer":
      return (
        <div>
          {data.volunteer.map((v) => (
            <div key={v.id} style={{ marginBottom: 8 }}>
              <div style={{ display: "flex", justifyContent: "space-between" }}>
                <strong>{v.role} · {v.organization}</strong>
                <span style={{ color: "#4b5563" }}>{formatDateRange(v.startDate, v.endDate, v.current)}</span>
              </div>
              {v.description && <p style={{ margin: "2px 0 0" }}>{v.description}</p>}
            </div>
          ))}
        </div>
      );
    case "interests":
      return <p style={{ margin: 0 }}>{data.interests.join(" · ")}</p>;
    case "references":
      return (
        <ul style={{ margin: 0, paddingLeft: 16 }}>
          {data.references.map((r) => (
            <li key={r.id}><strong>{r.name}</strong>{r.relation ? ` — ${r.relation}` : ""}{r.contact ? ` · ${r.contact}` : ""}</li>
          ))}
        </ul>
      );
    case "social":
      return (
        <ul style={{ margin: 0, paddingLeft: 16 }}>
          {data.social.map((s) => <li key={s.id}>{s.label}: {s.url}</li>)}
        </ul>
      );
    // ── Tag list sections ───────────────────────────────────
    case "technicalSkills": return <p style={{ margin: 0 }}>{data.technicalSkills.join(" · ")}</p>;
    case "softSkills":      return <p style={{ margin: 0 }}>{data.softSkills.join(" · ")}</p>;
    case "techStack":       return <p style={{ margin: 0 }}>{data.techStack.join(" · ")}</p>;
    // ── Text block sections ─────────────────────────────────
    case "careerObjective": return <p style={{ margin: 0, whiteSpace: "pre-wrap" }}>{data.careerObjective}</p>;
    case "additionalInfo":  return <p style={{ margin: 0, whiteSpace: "pre-wrap" }}>{data.additionalInfo}</p>;
    // ── Custom section ──────────────────────────────────────
    case "custom":
      return <p style={{ margin: 0, whiteSpace: "pre-wrap" }}>{data.customContent}</p>;
    // ── Generic multi-entry sections ────────────────────────
    case "internships":      return <GenericList entries={data.internships} />;
    case "leadership":       return <GenericList entries={data.leadership} />;
    case "positions":        return <GenericList entries={data.positions} />;
    case "teaching":         return <GenericList entries={data.teaching} />;
    case "business":         return <GenericList entries={data.business} />;
    case "sales":            return <GenericList entries={data.sales} />;
    case "marketing":        return <GenericList entries={data.marketing} />;
    case "legal":            return <GenericList entries={data.legal} />;
    case "clinical":         return <GenericList entries={data.clinical} />;
    case "military":         return <GenericList entries={data.military} />;
    case "international":    return <GenericList entries={data.international} />;
    case "research":         return <GenericList entries={data.research} />;
    case "publications":     return <GenericList entries={data.publications} />;
    case "thesis":           return <GenericList entries={data.thesis} />;
    case "conferences":      return <GenericList entries={data.conferences} />;
    case "scholarships":     return <GenericList entries={data.scholarships} />;
    case "portfolio":        return <GenericList entries={data.portfolio} />;
    case "opensource":       return <GenericList entries={data.opensource} />;
    case "creative":         return <GenericList entries={data.creative} />;
    case "exhibitions":      return <GenericList entries={data.exhibitions} />;
    case "performances":     return <GenericList entries={data.performances} />;
    case "awards":           return <GenericList entries={data.awards} />;
    case "licenses":         return <GenericList entries={data.licenses} />;
    case "patents":          return <GenericList entries={data.patents} />;
    case "mediaFeatures":    return <GenericList entries={data.mediaFeatures} />;
    case "memberships":      return <GenericList entries={data.memberships} />;
    case "speaking":         return <GenericList entries={data.speaking} />;
    case "entrepreneurship": return <GenericList entries={data.entrepreneurship} />;
    case "personal":
      return null;
  }
}
