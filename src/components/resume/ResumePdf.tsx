// ============================================================
// src/components/resume/ResumePdf.tsx  — PART 1 of 2
// ============================================================
import { Document, Page, Text, View, StyleSheet, Image } from "@react-pdf/renderer";
import type { ResumeData, SectionKey, GenericEntry } from "@/lib/resume/types";
import { formatDateRange, visibleSections } from "@/lib/resume/helpers";
import { getTemplate, type ResumeTemplate } from "@/lib/resume/template-config";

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

const makeStyles = (tpl: ResumeTemplate) =>
  StyleSheet.create({
    page: { paddingTop: 36, paddingRight: 40, paddingBottom: 36, paddingLeft: 40, fontFamily: tpl.font.family, fontSize: tpl.font.sizeBase, color: tpl.text, lineHeight: 1.4, backgroundColor: tpl.background },
    headerExec: { flexDirection: "row", gap: 16, alignItems: "center", backgroundColor: "#ffffff", padding: 14, borderRadius: 4, borderLeftWidth: 4, borderLeftColor: tpl.accent, marginBottom: 18 },
    headerMin: { flexDirection: "row", gap: 14, alignItems: "center", marginBottom: 18 },
    headerAts: { marginBottom: 16 },
    photoCircle: { width: 72, height: 72, borderRadius: 36, objectFit: "cover" },
    photoSquare: { width: 72, height: 72, borderRadius: 4, objectFit: "cover" },
    name: { fontSize: tpl.font.sizeName, fontWeight: 700, color: tpl.accent },
    nameAts: { fontSize: tpl.font.sizeName + 2, fontWeight: 700, color: tpl.text, letterSpacing: 1 },
    title: { color: tpl.mutedText, marginTop: 6, marginBottom: 4, fontSize: tpl.font.sizeBase + 1 },
    contact: { color: tpl.mutedText, fontSize: tpl.font.sizeBase - 1, marginTop: 4, lineHeight: 1.5 },
    section: { marginBottom: 10 },
    sectionTitleExec: { fontSize: tpl.font.sizeHeading, fontWeight: 700, color: tpl.accent, textTransform: "uppercase", letterSpacing: 1, borderBottomWidth: 1.5, borderBottomColor: tpl.accent, paddingBottom: 2, marginBottom: 4 },
    sectionTitleMin: { fontSize: tpl.font.sizeHeading, fontWeight: 700, textTransform: "uppercase", letterSpacing: 1, borderBottomWidth: 0.6, borderBottomColor: tpl.divider, paddingBottom: 2, marginBottom: 4 },
    sectionTitleBanner: { fontSize: tpl.font.sizeHeading, fontWeight: 700, color: "#ffffff", backgroundColor: tpl.accent, textTransform: "uppercase", letterSpacing: 1, padding: 4, marginBottom: 4 },
    sectionTitleClassic: { fontSize: tpl.font.sizeHeading, fontWeight: 700, textTransform: "uppercase", letterSpacing: 1, borderBottomWidth: 0.6, borderBottomColor: tpl.divider, paddingBottom: 2, marginBottom: 4 },
    entry: { marginBottom: 6 },
    rowBetween: { flexDirection: "row", justifyContent: "space-between" },
    bold: { fontWeight: 700 },
    muted: { color: tpl.mutedText },
    bullet: { flexDirection: "row", marginTop: 1 },
    bulletDot: { width: 8 },
    divider: { borderBottomWidth: 0.6, borderBottomColor: tpl.divider, marginVertical: 6 },
  });

export function ResumePdf({ data, selectedSections, templateId }: { data: ResumeData; selectedSections: SectionKey[]; templateId?: string }) {
  const tpl = getTemplate(templateId);
  const styles = makeStyles(tpl);
  const sections = visibleSections(selectedSections, data).filter((s) => s !== "personal");
  const p = data.personal;
  const contact = [p.email, p.phone, p.address, p.linkedin, p.github, p.portfolio].filter(Boolean);
  const photo = tpl.supportsPhoto && p.photo ? p.photo : null;

  const headerNode = () => {
    if (tpl.style === "executive") {
      return (
        <View style={styles.headerExec}>
          {photo && <Image src={photo} style={styles.photoCircle} />}
          <View>
            <Text style={styles.name}>{p.fullName}</Text>
            {p.title ? <Text style={styles.title}>{p.title}</Text> : null}
            {contact.length ? <Text style={styles.contact}>{contact.join("  •  ")}</Text> : null}
          </View>
        </View>
      );
    }
    if (tpl.style === "minimal") {
      return (
        <View style={styles.headerMin}>
          {photo && <Image src={photo} style={styles.photoSquare} />}
          <View>
            <Text style={styles.nameAts}>{p.fullName}</Text>
            {p.title ? <Text style={styles.title}>{p.title}</Text> : null}
            {contact.length ? <Text style={styles.contact}>{contact.join("  ·  ")}</Text> : null}
          </View>
        </View>
      );
    }
    return (
      <View style={styles.headerAts}>
        <Text style={[styles.nameAts, { textAlign: tpl.style === "ats-classic" ? "center" : "left" }]}>{p.fullName.toUpperCase()}</Text>
        {p.title ? <Text style={[styles.title, { textAlign: tpl.style === "ats-classic" ? "center" : "left" }]}>{p.title}</Text> : null}
        {contact.length ? <Text style={[styles.contact, { textAlign: tpl.style === "ats-classic" ? "center" : "left" }]}>{contact.join(" | ")}</Text> : null}
        <View style={styles.divider} />
      </View>
    );
  };

  const titleStyle =
    tpl.style === "executive" ? styles.sectionTitleExec
    : tpl.style === "minimal" ? styles.sectionTitleMin
    : tpl.style === "ats-banner" ? styles.sectionTitleBanner
    : styles.sectionTitleClassic;

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        {p.fullName.trim() ? headerNode() : null}
        {sections.map((key) => {
          const title = key === "custom" ? (data.customTitle || "Custom Section") : sectionTitleMap[key];
          return (
            <View key={key} style={styles.section} wrap={false}>
              <Text style={titleStyle}>{title}</Text>
              {renderSection(key, data, styles)}
            </View>
          );
        })}
      </Page>
    </Document>
  );
}

function Bullets({ text, styles }: { text: string; styles: ReturnType<typeof makeStyles> }) {
  const lines = text.split("\n").map((l) => l.replace(/^[-•]\s*/, "").trim()).filter(Boolean);
  if (lines.length <= 1) return <Text>{text}</Text>;
  return (
    <View>
      {lines.map((l, i) => (
        <View key={i} style={styles.bullet}>
          <Text style={styles.bulletDot}>•</Text>
          <Text style={{ flex: 1 }}>{l}</Text>
        </View>
      ))}
    </View>
  );
}

function GenericPdfList({ entries, styles }: { entries: GenericEntry[]; styles: ReturnType<typeof makeStyles> }) {
  return (
    <View>
      {entries.map((e) => (
        <View key={e.id} style={styles.entry}>
          <View style={styles.rowBetween}>
            <Text style={styles.bold}>{e.title}{e.organization ? ` · ${e.organization}` : ""}</Text>
            <Text style={styles.muted}>
              {(e.startDate || e.endDate || e.current) ? formatDateRange(e.startDate, e.endDate, e.current) : ""}
            </Text>
          </View>
          {e.location ? <Text style={styles.muted}>{e.location}</Text> : null}
          {e.extra ? <Text style={styles.muted}>{e.extra}</Text> : null}
          {e.link ? <Text style={styles.muted}>{e.link}</Text> : null}
          {e.description ? <Text>{e.description}</Text> : null}
        </View>
      ))}
    </View>
  );
}
// ============================================================
// src/components/resume/ResumePdf.tsx  — PART 2 of 2
// (Paste directly AFTER Part 1 — remove this comment line)
// ============================================================

function renderSection(key: SectionKey, data: ResumeData, styles: ReturnType<typeof makeStyles>): React.ReactNode {
  switch (key) {
    // ── Original sections ───────────────────────────────────
    case "summary": return <Text>{data.summary}</Text>;
    case "experience":
      return (
        <View>
          {data.experience.map((e) => (
            <View key={e.id} style={styles.entry}>
              <View style={styles.rowBetween}>
                <Text style={styles.bold}>{e.jobTitle}{e.organization ? ` · ${e.organization}` : ""}</Text>
                <Text style={styles.muted}>{formatDateRange(e.startDate, e.endDate, e.current)}</Text>
              </View>
              {e.location ? <Text style={styles.muted}>{e.location}</Text> : null}
              {e.description ? <Bullets text={e.description} styles={styles} /> : null}
            </View>
          ))}
        </View>
      );
    case "education":
      return (
        <View>
          {data.education.map((e) => (
            <View key={e.id} style={styles.entry}>
              <View style={styles.rowBetween}>
                <Text style={styles.bold}>{e.degree}{e.institution ? ` · ${e.institution}` : ""}</Text>
                <Text style={styles.muted}>{formatDateRange(e.startDate, e.endDate, e.current)}</Text>
              </View>
              {e.location ? <Text style={styles.muted}>{e.location}</Text> : null}
              {e.description ? <Text>{e.description}</Text> : null}
            </View>
          ))}
        </View>
      );
    case "skills":    return <Text>{data.skills.join(" · ")}</Text>;
    case "projects":
      return (
        <View>
          {data.projects.map((p) => (
            <View key={p.id} style={styles.entry}>
              <View style={styles.rowBetween}>
                <Text style={styles.bold}>{p.name}{p.technologies ? ` — ${p.technologies}` : ""}</Text>
                <Text style={styles.muted}>{p.duration}</Text>
              </View>
              {p.link ? <Text style={styles.muted}>{p.link}</Text> : null}
              {p.description ? <Text>{p.description}</Text> : null}
            </View>
          ))}
        </View>
      );
    case "certifications":
      return (
        <View>
          {data.certifications.map((c) => (
            <Text key={c.id}>• {c.name}{c.organization ? ` — ${c.organization}` : ""}{c.date ? ` (${c.date})` : ""}{c.link ? ` · ${c.link}` : ""}</Text>
          ))}
        </View>
      );
    case "achievements":
      return (
        <View>
          {data.achievements.map((a) => (
            <Text key={a.id}>• {a.title}{a.date ? ` (${a.date})` : ""}{a.description ? ` — ${a.description}` : ""}</Text>
          ))}
        </View>
      );
    case "languages":
      return <Text>{data.languages.map((l) => `${l.language}${l.proficiency ? ` (${l.proficiency})` : ""}`).join(" · ")}</Text>;
    case "volunteer":
      return (
        <View>
          {data.volunteer.map((v) => (
            <View key={v.id} style={styles.entry}>
              <View style={styles.rowBetween}>
                <Text style={styles.bold}>{v.role} · {v.organization}</Text>
                <Text style={styles.muted}>{formatDateRange(v.startDate, v.endDate, v.current)}</Text>
              </View>
              {v.description ? <Text>{v.description}</Text> : null}
            </View>
          ))}
        </View>
      );
    case "interests": return <Text>{data.interests.join(" · ")}</Text>;
    case "references":
      return (
        <View>
          {data.references.map((r) => (
            <Text key={r.id}>• {r.name}{r.relation ? ` — ${r.relation}` : ""}{r.contact ? ` · ${r.contact}` : ""}</Text>
          ))}
        </View>
      );
    case "social":
      return (
        <View>
          {data.social.map((s) => <Text key={s.id}>• {s.label}: {s.url}</Text>)}
        </View>
      );
    // ── Tag list sections ────────────────────────────────────
    case "technicalSkills": return <Text>{data.technicalSkills.join(" · ")}</Text>;
    case "softSkills":      return <Text>{data.softSkills.join(" · ")}</Text>;
    case "techStack":       return <Text>{data.techStack.join(" · ")}</Text>;
    // ── Text block sections ──────────────────────────────────
    case "careerObjective": return <Text>{data.careerObjective}</Text>;
    case "additionalInfo":  return <Text>{data.additionalInfo}</Text>;
    // ── Custom section ───────────────────────────────────────
    case "custom": return <Text>{data.customContent}</Text>;
    // ── Generic multi-entry sections ─────────────────────────
    case "internships":      return <GenericPdfList entries={data.internships} styles={styles} />;
    case "leadership":       return <GenericPdfList entries={data.leadership} styles={styles} />;
    case "positions":        return <GenericPdfList entries={data.positions} styles={styles} />;
    case "teaching":         return <GenericPdfList entries={data.teaching} styles={styles} />;
    case "business":         return <GenericPdfList entries={data.business} styles={styles} />;
    case "sales":            return <GenericPdfList entries={data.sales} styles={styles} />;
    case "marketing":        return <GenericPdfList entries={data.marketing} styles={styles} />;
    case "legal":            return <GenericPdfList entries={data.legal} styles={styles} />;
    case "clinical":         return <GenericPdfList entries={data.clinical} styles={styles} />;
    case "military":         return <GenericPdfList entries={data.military} styles={styles} />;
    case "international":    return <GenericPdfList entries={data.international} styles={styles} />;
    case "research":         return <GenericPdfList entries={data.research} styles={styles} />;
    case "publications":     return <GenericPdfList entries={data.publications} styles={styles} />;
    case "thesis":           return <GenericPdfList entries={data.thesis} styles={styles} />;
    case "conferences":      return <GenericPdfList entries={data.conferences} styles={styles} />;
    case "scholarships":     return <GenericPdfList entries={data.scholarships} styles={styles} />;
    case "portfolio":        return <GenericPdfList entries={data.portfolio} styles={styles} />;
    case "opensource":       return <GenericPdfList entries={data.opensource} styles={styles} />;
    case "creative":         return <GenericPdfList entries={data.creative} styles={styles} />;
    case "exhibitions":      return <GenericPdfList entries={data.exhibitions} styles={styles} />;
    case "performances":     return <GenericPdfList entries={data.performances} styles={styles} />;
    case "awards":           return <GenericPdfList entries={data.awards} styles={styles} />;
    case "licenses":         return <GenericPdfList entries={data.licenses} styles={styles} />;
    case "patents":          return <GenericPdfList entries={data.patents} styles={styles} />;
    case "mediaFeatures":    return <GenericPdfList entries={data.mediaFeatures} styles={styles} />;
    case "memberships":      return <GenericPdfList entries={data.memberships} styles={styles} />;
    case "speaking":         return <GenericPdfList entries={data.speaking} styles={styles} />;
    case "entrepreneurship": return <GenericPdfList entries={data.entrepreneurship} styles={styles} />;
    case "personal": return null;
  }
}
