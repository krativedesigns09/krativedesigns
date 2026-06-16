import type { ResumeData, SectionKey } from "@/lib/resume/types";
import { formatDateRange, visibleSections } from "@/lib/resume/helpers";
import { defaultTemplate } from "@/lib/resume/template-config";

interface Props {
  data: ResumeData;
  selectedSections: SectionKey[];
}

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

export function ResumePreview({ data, selectedSections }: Props) {
  const tpl = defaultTemplate;
  const sections = visibleSections(selectedSections, data).filter((s) => s !== "personal");
  const hasPersonal = !!data.personal.fullName.trim();

  return (
    <div
      id="resume-preview-root"
      className="mx-auto bg-white text-neutral-900 shadow-sm"
      style={{
        width: "100%",
        maxWidth: 780,
        padding: `${tpl.margins.top}px ${tpl.margins.right}px ${tpl.margins.bottom}px ${tpl.margins.left}px`,
        fontFamily: "Helvetica, Arial, sans-serif",
        fontSize: tpl.font.sizeBase + 1,
        lineHeight: tpl.spacing.lineHeight,
      }}
    >
      {hasPersonal && (
        <header>
          <h1
            style={{
              fontSize: tpl.font.sizeName + 4,
              fontWeight: 700,
              margin: 0,
              letterSpacing: 0.5,
            }}
          >
            {data.personal.fullName}
          </h1>
          {data.personal.title && (
            <p style={{ margin: "4px 0 6px", color: tpl.color.muted }}>{data.personal.title}</p>
          )}
          <ContactLine personal={data.personal} />
          <Divider tpl={tpl} />
        </header>
      )}

      {sections.map((key) => (
        <Section key={key} title={sectionTitleMap[key]} tpl={tpl}>
          {renderSection(key, data)}
        </Section>
      ))}
    </div>
  );
}

function ContactLine({ personal }: { personal: ResumeData["personal"] }) {
  const items = [personal.email, personal.phone, personal.address, personal.linkedin, personal.github, personal.portfolio].filter(Boolean);
  if (!items.length) return null;
  return (
    <p style={{ margin: "4px 0 0", color: "#374151", fontSize: 11 }}>
      {items.join("  •  ")}
    </p>
  );
}

function Divider({ tpl }: { tpl: typeof defaultTemplate }) {
  return (
    <hr
      style={{
        border: 0,
        borderTop: `${tpl.divider.thickness}px solid ${tpl.divider.color}`,
        margin: `${tpl.spacing.section}px 0`,
      }}
    />
  );
}

function Section({ title, tpl, children }: { title: string; tpl: typeof defaultTemplate; children: React.ReactNode }) {
  return (
    <section style={{ marginBottom: tpl.spacing.section }}>
      <h2
        style={{
          fontSize: tpl.font.sizeHeading + 1,
          fontWeight: 700,
          margin: `0 0 6px`,
          textTransform: tpl.sectionTitle.uppercase ? "uppercase" : "none",
          letterSpacing: tpl.sectionTitle.letterSpacing,
          borderBottom: `${tpl.divider.thickness}px solid ${tpl.divider.color}`,
          paddingBottom: 3,
        }}
      >
        {title}
      </h2>
      {children}
    </section>
  );
}

function renderSection(key: SectionKey, data: ResumeData) {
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
            <li key={c.id}>
              <strong>{c.name}</strong>
              {c.organization ? ` — ${c.organization}` : ""}
              {c.date ? ` (${c.date})` : ""}
              {c.link ? ` · ${c.link}` : ""}
            </li>
          ))}
        </ul>
      );
    case "achievements":
      return (
        <ul style={{ margin: 0, paddingLeft: 16 }}>
          {data.achievements.map((a) => (
            <li key={a.id}>
              <strong>{a.title}</strong>{a.date ? ` (${a.date})` : ""}
              {a.description ? ` — ${a.description}` : ""}
            </li>
          ))}
        </ul>
      );
    case "languages":
      return (
        <p style={{ margin: 0 }}>
          {data.languages.map((l) => `${l.language}${l.proficiency ? ` (${l.proficiency})` : ""}`).join(" · ")}
        </p>
      );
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
            <li key={r.id}>
              <strong>{r.name}</strong>{r.relation ? ` — ${r.relation}` : ""}{r.contact ? ` · ${r.contact}` : ""}
            </li>
          ))}
        </ul>
      );
    case "social":
      return (
        <ul style={{ margin: 0, paddingLeft: 16 }}>
          {data.social.map((s) => (
            <li key={s.id}>
              {s.label}: {s.url}
            </li>
          ))}
        </ul>
      );
    case "personal":
      return null;
  }
}

function BulletList({ text }: { text: string }) {
  const lines = text.split("\n").map((l) => l.replace(/^[-•]\s*/, "").trim()).filter(Boolean);
  if (lines.length <= 1) return <p style={{ margin: "2px 0 0" }}>{text}</p>;
  return (
    <ul style={{ margin: "4px 0 0", paddingLeft: 16 }}>
      {lines.map((l, i) => (
        <li key={i}>{l}</li>
      ))}
    </ul>
  );
}
