// ============================================================
// src/lib/resume/types.ts
// ============================================================

export type SectionKey =
  // ── Core (original) ──────────────────────────────────────
  | "personal"
  | "summary"
  | "experience"
  | "education"
  | "skills"
  | "projects"
  | "certifications"
  | "achievements"
  | "languages"
  | "volunteer"
  | "interests"
  | "references"
  | "social"
  // ── Career & Experience ──────────────────────────────────
  | "internships"
  | "leadership"
  | "positions"
  | "teaching"
  | "business"
  | "sales"
  | "marketing"
  | "legal"
  | "clinical"
  | "military"
  | "international"
  // ── Academic & Research ──────────────────────────────────
  | "research"
  | "publications"
  | "thesis"
  | "conferences"
  | "scholarships"
  // ── Projects & Portfolio ─────────────────────────────────
  | "portfolio"
  | "opensource"
  | "creative"
  | "exhibitions"
  | "performances"
  // ── Skills & Technology ──────────────────────────────────
  | "technicalSkills"
  | "softSkills"
  | "techStack"
  // ── Recognition ─────────────────────────────────────────
  | "awards"
  | "licenses"
  | "patents"
  | "mediaFeatures"
  // ── Professional Presence ────────────────────────────────
  | "memberships"
  | "speaking"
  // ── Entrepreneurship ─────────────────────────────────────
  | "entrepreneurship"
  // ── Additional Information ───────────────────────────────
  | "careerObjective"
  | "additionalInfo"
  // ── Custom ───────────────────────────────────────────────
  | "custom";

export interface SectionMeta {
  key: SectionKey;
  title: string;
  description: string;
  mandatory?: boolean;
}

/** Core sections — always shown at the top of the picker. */
export const SECTIONS: SectionMeta[] = [
  { key: "personal",       title: "Personal Information",  description: "Your name and contact details.",             mandatory: true },
  { key: "summary",        title: "Professional Summary",  description: "A short pitch about you (50–300 words)." },
  { key: "experience",     title: "Experience",            description: "Roles, companies, and impact." },
  { key: "education",      title: "Education",             description: "Degrees, schools, and dates." },
  { key: "skills",         title: "Skills",                description: "Tools, technologies and soft skills." },
  { key: "projects",       title: "Projects",              description: "Things you've built or shipped." },
  { key: "certifications", title: "Certifications",        description: "Courses and credentials." },
  { key: "achievements",   title: "Achievements",          description: "Awards and recognitions." },
  { key: "languages",      title: "Languages",             description: "Languages and proficiency." },
  { key: "volunteer",      title: "Volunteer Work",        description: "Causes you've contributed to." },
  { key: "interests",      title: "Interests",             description: "Hobbies and passions." },
  { key: "references",     title: "References",            description: "People who can vouch for you." },
  { key: "social",         title: "Social Links",          description: "Extra profiles and links." },
];

/** Additional section groups — shown in collapsible accordions. */
export const ADDITIONAL_SECTION_GROUPS: { group: string; sections: SectionMeta[] }[] = [
  {
    group: "Career & Experience",
    sections: [
      { key: "internships",     title: "Internships",               description: "Internship roles and experience." },
      { key: "leadership",      title: "Leadership Experience",      description: "Leadership roles and responsibilities." },
      { key: "positions",       title: "Positions of Responsibility",description: "Elected or appointed positions." },
      { key: "teaching",        title: "Teaching Experience",        description: "Teaching, tutoring, or training roles." },
      { key: "business",        title: "Business Experience",        description: "Business ownership or management." },
      { key: "sales",           title: "Sales Experience",           description: "Sales roles and achievements." },
      { key: "marketing",       title: "Marketing Experience",       description: "Marketing campaigns and results." },
      { key: "legal",           title: "Legal Experience",           description: "Legal work, clerkships, advocacy." },
      { key: "clinical",        title: "Clinical Experience",        description: "Clinical rotations and patient care." },
      { key: "military",        title: "Military Service",           description: "Service, rank, and deployments." },
      { key: "international",   title: "International Experience",   description: "Work or study abroad." },
    ],
  },
  {
    group: "Academic & Research",
    sections: [
      { key: "research",        title: "Research Experience",        description: "Research projects and labs." },
      { key: "publications",    title: "Publications",               description: "Papers, articles, and books." },
      { key: "thesis",          title: "Thesis / Dissertation",      description: "Graduate research thesis." },
      { key: "conferences",     title: "Conferences",                description: "Conferences attended or presented at." },
      { key: "scholarships",    title: "Scholarships",               description: "Grants, fellowships, and scholarships." },
    ],
  },
  {
    group: "Projects & Portfolio",
    sections: [
      { key: "portfolio",       title: "Portfolio",                  description: "Design or creative portfolio." },
      { key: "opensource",      title: "Open Source Contributions",  description: "OSS projects and contributions." },
      { key: "creative",        title: "Creative Works",             description: "Films, music, writing, and art." },
      { key: "exhibitions",     title: "Exhibitions",                description: "Art shows and gallery displays." },
      { key: "performances",    title: "Performances",               description: "Theatre, music, and dance." },
    ],
  },
  {
    group: "Skills & Technology",
    sections: [
      { key: "technicalSkills", title: "Technical Skills",           description: "Programming, tools, and platforms." },
      { key: "softSkills",      title: "Soft Skills",                description: "Communication, leadership, teamwork." },
      { key: "techStack",       title: "Technology Stack",           description: "Frameworks, databases, cloud." },
    ],
  },
  {
    group: "Recognition",
    sections: [
      { key: "awards",          title: "Awards",                     description: "Honours and prizes received." },
      { key: "licenses",        title: "Licenses",                   description: "Professional licenses held." },
      { key: "patents",         title: "Patents",                    description: "Patents filed or granted." },
      { key: "mediaFeatures",   title: "Media Features",             description: "Press, podcasts, and interviews." },
    ],
  },
  {
    group: "Professional Presence",
    sections: [
      { key: "memberships",     title: "Professional Memberships",   description: "Associations and professional bodies." },
      { key: "speaking",        title: "Speaking Engagements",       description: "Talks, keynotes, and panels." },
    ],
  },
  {
    group: "Entrepreneurship",
    sections: [
      { key: "entrepreneurship",title: "Entrepreneurship",           description: "Startups and ventures you founded." },
    ],
  },
  {
    group: "Additional Information",
    sections: [
      { key: "careerObjective", title: "Career Objective",           description: "Brief statement of career goals." },
      { key: "additionalInfo",  title: "Additional Information",     description: "Anything else worth sharing." },
    ],
  },
  {
    group: "Custom Section",
    sections: [
      { key: "custom",          title: "User Defined Section",       description: "Your own section with custom title." },
    ],
  },
];

// ─── Core entry interfaces ────────────────────────────────────────────────────

export interface Personal {
  fullName: string;
  title?: string;
  phone?: string;
  email?: string;
  address?: string;
  linkedin?: string;
  portfolio?: string;
  github?: string;
  photo?: string;
}

export interface DatedEntry {
  startDate?: string;
  endDate?: string;
  current?: boolean;
}

export interface EducationEntry extends DatedEntry {
  id: string;
  degree: string;
  institution: string;
  location?: string;
  description?: string;
}

export interface ExperienceEntry extends DatedEntry {
  id: string;
  jobTitle: string;
  organization: string;
  location?: string;
  description?: string;
}

export interface ProjectEntry {
  id: string;
  name: string;
  technologies?: string;
  duration?: string;
  description?: string;
  link?: string;
}

export interface CertificationEntry {
  id: string;
  name: string;
  organization?: string;
  date?: string;
  link?: string;
}

export interface AchievementEntry {
  id: string;
  title: string;
  date?: string;
  description?: string;
}

export interface LanguageEntry {
  id: string;
  language: string;
  proficiency?: string;
}

export interface VolunteerEntry extends DatedEntry {
  id: string;
  role: string;
  organization: string;
  description?: string;
}

export interface ReferenceEntry {
  id: string;
  name: string;
  relation?: string;
  contact?: string;
}

export interface SocialLink {
  id: string;
  label: string;
  url: string;
}

// ─── Generic multi-entry (used by all new sections) ──────────────────────────

/** A flexible multi-entry type that covers every new section. */
export interface GenericEntry extends DatedEntry {
  id: string;
  title: string;         // Job title / Award name / Paper name / etc.
  organization?: string; // Company / Institution / Publisher / etc.
  location?: string;
  description?: string;
  link?: string;
  extra?: string;        // e.g. rank (military), ISBN, patent number
}

// ─── ResumeData ───────────────────────────────────────────────────────────────

export interface ResumeData {
  // Core
  personal: Personal;
  summary: string;
  experience: ExperienceEntry[];
  education: EducationEntry[];
  skills: string[];
  projects: ProjectEntry[];
  certifications: CertificationEntry[];
  achievements: AchievementEntry[];
  languages: LanguageEntry[];
  volunteer: VolunteerEntry[];
  interests: string[];
  references: ReferenceEntry[];
  social: SocialLink[];
  // Career & Experience
  internships: GenericEntry[];
  leadership: GenericEntry[];
  positions: GenericEntry[];
  teaching: GenericEntry[];
  business: GenericEntry[];
  sales: GenericEntry[];
  marketing: GenericEntry[];
  legal: GenericEntry[];
  clinical: GenericEntry[];
  military: GenericEntry[];
  international: GenericEntry[];
  // Academic & Research
  research: GenericEntry[];
  publications: GenericEntry[];
  thesis: GenericEntry[];
  conferences: GenericEntry[];
  scholarships: GenericEntry[];
  // Projects & Portfolio
  portfolio: GenericEntry[];
  opensource: GenericEntry[];
  creative: GenericEntry[];
  exhibitions: GenericEntry[];
  performances: GenericEntry[];
  // Skills & Technology (tag lists)
  technicalSkills: string[];
  softSkills: string[];
  techStack: string[];
  // Recognition
  awards: GenericEntry[];
  licenses: GenericEntry[];
  patents: GenericEntry[];
  mediaFeatures: GenericEntry[];
  // Professional Presence
  memberships: GenericEntry[];
  speaking: GenericEntry[];
  // Entrepreneurship
  entrepreneurship: GenericEntry[];
  // Additional Information (text blocks)
  careerObjective: string;
  additionalInfo: string;
  // Custom
  customTitle: string;
  customContent: string;
}

export const emptyResume: ResumeData = {
  personal: { fullName: "" },
  summary: "",
  experience: [],
  education: [],
  skills: [],
  projects: [],
  certifications: [],
  achievements: [],
  languages: [],
  volunteer: [],
  interests: [],
  references: [],
  social: [],
  internships: [],
  leadership: [],
  positions: [],
  teaching: [],
  business: [],
  sales: [],
  marketing: [],
  legal: [],
  clinical: [],
  military: [],
  international: [],
  research: [],
  publications: [],
  thesis: [],
  conferences: [],
  scholarships: [],
  portfolio: [],
  opensource: [],
  creative: [],
  exhibitions: [],
  performances: [],
  technicalSkills: [],
  softSkills: [],
  techStack: [],
  awards: [],
  licenses: [],
  patents: [],
  mediaFeatures: [],
  memberships: [],
  speaking: [],
  entrepreneurship: [],
  careerObjective: "",
  additionalInfo: "",
  customTitle: "",
  customContent: "",
};