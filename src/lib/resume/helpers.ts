// ============================================================
// src/lib/resume/helpers.ts
// ============================================================
import type { ResumeData, SectionKey } from "./types";

/** Keys whose data lives in a string field (text blocks). */
const TEXT_BLOCK_KEYS: SectionKey[] = ["summary", "careerObjective", "additionalInfo"];

/** Keys whose data is a string[] (tag lists). */
const TAG_LIST_KEYS: SectionKey[] = ["skills", "interests", "technicalSkills", "softSkills", "techStack"];

/** Keys whose data is a GenericEntry[] (multi-entry). */
const GENERIC_ENTRY_KEYS: SectionKey[] = [
  "internships","leadership","positions","teaching","business","sales",
  "marketing","legal","clinical","military","international",
  "research","publications","thesis","conferences","scholarships",
  "portfolio","opensource","creative","exhibitions","performances",
  "awards","licenses","patents","mediaFeatures",
  "memberships","speaking","entrepreneurship",
];

export function isSectionFilled(key: SectionKey, data: ResumeData): boolean {
  // Original sections
  switch (key) {
    case "personal":       return !!data.personal.fullName.trim();
    case "summary":        return !!data.summary.trim();
    case "experience":     return data.experience.length > 0;
    case "education":      return data.education.length > 0;
    case "skills":         return data.skills.length > 0;
    case "projects":       return data.projects.length > 0;
    case "certifications": return data.certifications.length > 0;
    case "achievements":   return data.achievements.length > 0;
    case "languages":      return data.languages.length > 0;
    case "volunteer":      return data.volunteer.length > 0;
    case "interests":      return data.interests.length > 0;
    case "references":     return data.references.length > 0;
    case "social":         return data.social.length > 0;
    // Text blocks
    case "careerObjective": return !!data.careerObjective.trim();
    case "additionalInfo":  return !!data.additionalInfo.trim();
    // Custom section
    case "custom": return !!(data.customTitle?.trim() || data.customContent?.trim());
    default: break;
  }
  // Tag list sections
  if (TAG_LIST_KEYS.includes(key)) {
    const arr = data[key as keyof ResumeData];
    return Array.isArray(arr) && (arr as unknown[]).length > 0;
  }
  // Generic entry sections
  if (GENERIC_ENTRY_KEYS.includes(key)) {
    const arr = data[key as keyof ResumeData];
    return Array.isArray(arr) && (arr as unknown[]).length > 0;
  }
  return false;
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