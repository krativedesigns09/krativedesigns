export type SectionKey =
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
  | "social";

export interface SectionMeta {
  key: SectionKey;
  title: string;
  description: string;
  mandatory?: boolean;
}

export const SECTIONS: SectionMeta[] = [
  { key: "personal", title: "Personal Information", description: "Your name and contact details.", mandatory: true },
  { key: "summary", title: "Professional Summary", description: "A short pitch about you (50–300 words)." },
  { key: "experience", title: "Experience", description: "Roles, companies, and impact." },
  { key: "education", title: "Education", description: "Degrees, schools, and dates." },
  { key: "skills", title: "Skills", description: "Tools, technologies and soft skills." },
  { key: "projects", title: "Projects", description: "Things you've built or shipped." },
  { key: "certifications", title: "Certifications", description: "Courses and credentials." },
  { key: "achievements", title: "Achievements", description: "Awards and recognitions." },
  { key: "languages", title: "Languages", description: "Languages and proficiency." },
  { key: "volunteer", title: "Volunteer Work", description: "Causes you've contributed to." },
  { key: "interests", title: "Interests", description: "Hobbies and passions." },
  { key: "references", title: "References", description: "People who can vouch for you." },
  { key: "social", title: "Social Links", description: "Extra profiles and links." },
];

export interface Personal {
  fullName: string;
  title?: string;
  phone?: string;
  email?: string;
  address?: string;
  linkedin?: string;
  portfolio?: string;
  github?: string;
  photo?: string; // dataURL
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
  description?: string; // newline-separated bullets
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

export interface ResumeData {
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
};
