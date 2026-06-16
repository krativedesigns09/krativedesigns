import { Document, Page, Text, View, StyleSheet } from "@react-pdf/renderer";
import type { ResumeData, SectionKey } from "@/lib/resume/types";
import { formatDateRange, visibleSections } from "@/lib/resume/helpers";
import { defaultTemplate as tpl } from "@/lib/resume/template-config";

const styles = StyleSheet.create({
  page: {
    paddingTop: tpl.margins.top,
    paddingRight: tpl.margins.right,
    paddingBottom: tpl.margins.bottom,
    paddingLeft: tpl.margins.left,
    fontFamily: "Helvetica",
    fontSize: tpl.font.sizeBase,
    color: tpl.color.text,
    lineHeight: tpl.spacing.lineHeight,
  },
  name: { fontSize: tpl.font.sizeName, fontWeight: 700, marginBottom: 2 },
  title: { color: tpl.color.muted, marginBottom: 4 },
  contact: { color: tpl.color.muted, fontSize: tpl.font.sizeBase - 1, marginBottom: 6 },
  divider: { borderBottomWidth: tpl.divider.thickness, borderBottomColor: tpl.divider.color, marginVertical: tpl.spacing.section / 2 },
  section: { marginBottom: tpl.spacing.section },
  sectionTitle: {
    fontSize: tpl.font.sizeHeading,
    fontWeight: 700,
    textTransform: tpl.sectionTitle.uppercase ? "uppercase" : "none",
    letterSpacing: tpl.sectionTitle.letterSpacing,
    borderBottomWidth: tpl.divider.thickness,
    borderBottomColor: tpl.divider.color,
    paddingBottom: 2,
    marginBottom: 4,
  },
  entry: { marginBottom: tpl.spacing.entry / 2 + 2 },
  rowBetween: { flexDirection: "row", justifyContent: "space-between" },
  bold: { fontWeight: 700 },
  muted: { color: tpl.color.muted },
  bullet: { flexDirection: "row", marginTop: 1 },
  bulletDot: { width: 8, fontSize: tpl.font.sizeBase },
});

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

export function ResumePdf({ data, selectedSections }: { data: ResumeData; selectedSections: SectionKey[] }) {
  const sections = visibleSections(selectedSections, data).filter((s) => s !== "personal");
  const p = data.personal;
  const contactItems = [p.email, p.phone, p.address, p.linkedin, p.github, p.portfolio].filter(Boolean);

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        {p.fullName.trim() ? (
          <View>
            <Text style={styles.name}>{p.fullName}</Text>
            {p.title ? <Text style={styles.title}>{p.title}</Text> : null}
            {contactItems.length ? <Text style={styles.contact}>{contactItems.join("  •  ")}</Text> : null}
            <View style={styles.divider} />
          </View>
        ) : null}

        {sections.map((key) => (
          <View key={key} style={styles.section} wrap={false}>
            <Text style={styles.sectionTitle}>{sectionTitleMap[key]}</Text>
            {renderSection(key, data)}
          </View>
        ))}
      </Page>
    </Document>
  );
}

function Bullets({ text }: { text: string }) {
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

function renderSection(key: SectionKey, data: ResumeData) {
  switch (key) {
    case "summary":
      return <Text>{data.summary}</Text>;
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
              {e.description ? <Bullets text={e.description} /> : null}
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
    case "skills":
      return <Text>{data.skills.join(" · ")}</Text>;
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
            <Text key={c.id}>
              • {c.name}{c.organization ? ` — ${c.organization}` : ""}{c.date ? ` (${c.date})` : ""}{c.link ? ` · ${c.link}` : ""}
            </Text>
          ))}
        </View>
      );
    case "achievements":
      return (
        <View>
          {data.achievements.map((a) => (
            <Text key={a.id}>
              • {a.title}{a.date ? ` (${a.date})` : ""}{a.description ? ` — ${a.description}` : ""}
            </Text>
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
    case "interests":
      return <Text>{data.interests.join(" · ")}</Text>;
    case "references":
      return (
        <View>
          {data.references.map((r) => (
            <Text key={r.id}>
              • {r.name}{r.relation ? ` — ${r.relation}` : ""}{r.contact ? ` · ${r.contact}` : ""}
            </Text>
          ))}
        </View>
      );
    case "social":
      return (
        <View>
          {data.social.map((s) => (
            <Text key={s.id}>• {s.label}: {s.url}</Text>
          ))}
        </View>
      );
    case "personal":
      return null;
  }
}
