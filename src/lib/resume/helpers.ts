import type { ResumeData, SectionKey } from "./types";

export function isSectionFilled(key: SectionKey, data: ResumeData): boolean {
  switch (key) {
    case "personal":
      return !!data.personal.fullName.trim();
    case "summary":
      return !!data.summary.trim();
    case "experience":
      return data.experience.length > 0;
    case "education":
      return data.education.length > 0;
    case "skills":
      return data.skills.length > 0;
    case "projects":
      return data.projects.length > 0;
    case "certifications":
      return data.certifications.length > 0;
    case "achievements":
      return data.achievements.length > 0;
    case "languages":
      return data.languages.length > 0;
    case "volunteer":
      return data.volunteer.length > 0;
    case "interests":
      return data.interests.length > 0;
    case "references":
      return data.references.length > 0;
    case "social":
      return data.social.length > 0;
  }
}

export function visibleSections(selected: SectionKey[], data: ResumeData): SectionKey[] {
  return selected.filter((k) => isSectionFilled(k, data));
}

export function formatDateRange(start?: string, end?: string, current?: boolean): string {
  const s = start || "";
  const e = current ? "Present" : end || "";
  if (!s && !e) return "";
  return [s, e].filter(Boolean).join(" — ");
}

export function completionPercent(selected: SectionKey[], data: ResumeData): number {
  if (selected.length === 0) return 0;
  const filled = selected.filter((k) => isSectionFilled(k, data)).length;
  return Math.round((filled / selected.length) * 100);
}
