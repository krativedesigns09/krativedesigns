import { SECTIONS, ADDITIONAL_SECTION_GROUPS, type SectionKey, type SectionMeta } from "./types";

/** Flat lookup of every section (core + additional). */
export const ALL_SECTIONS: SectionMeta[] = [
  ...SECTIONS,
  ...ADDITIONAL_SECTION_GROUPS.flatMap((g) => g.sections),
];

export const sectionMeta = (key: SectionKey): SectionMeta | undefined =>
  ALL_SECTIONS.find((s) => s.key === key);

export const sectionTitle = (key: SectionKey): string => sectionMeta(key)?.title ?? key;
