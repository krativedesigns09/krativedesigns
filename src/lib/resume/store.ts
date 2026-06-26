// ============================================================
// src/lib/resume/store.ts
// ============================================================
import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { ResumeData, SectionKey } from "./types";
import { emptyResume } from "./types";
import type { TemplateId } from "./template-config";

interface ResumeState {
  selectedSections: SectionKey[];
  data: ResumeData;
  currentStep: number;
  currentResumeId: string | null;
  currentResumeName: string | null;
  templateId: TemplateId;
  setSelectedSections: (s: SectionKey[]) => void;
  setData: <K extends keyof ResumeData>(key: K, value: ResumeData[K]) => void;
  patchPersonal: (p: Partial<ResumeData["personal"]>) => void;
  reset: () => void;
  setStep: (n: number) => void;
  paid: boolean;
  setPaid: (v: boolean) => void;
  setCurrentResume: (id: string | null, name: string | null) => void;
  setTemplateId: (id: TemplateId) => void;

  // ── Fingerprint & correction window ──────────────────────────────────────
  /** Snapshot of the resume at the time the last payment was approved.
   *  Persisted in localStorage (mirrored into resumes.data._meta.fingerprint
   *  on cloud save).  Null means no baseline yet. */
  baselineSnapshot: string | null;
  setBaselineSnapshot: (s: string | null) => void;

  /** ISO timestamp of the user's first successful download for this resume.
   *  Null until the first download happens. */
  firstDownloadAt: string | null;
  setFirstDownloadAt: (t: string | null) => void;
}

export const useResumeStore = create<ResumeState>()(
  persist(
    (set) => ({
      selectedSections: ["personal"],
      data: emptyResume,
      currentStep: 0,
      paid: false,
      currentResumeId: null,
      currentResumeName: null,
      templateId: "ats-classic",
      baselineSnapshot: null,
      firstDownloadAt: null,

      setSelectedSections: (s) =>
        set(() => ({ selectedSections: s.includes("personal") ? s : ["personal", ...s] })),
      setData: (key, value) => set((state) => ({ data: { ...state.data, [key]: value } })),
      patchPersonal: (p) =>
        set((state) => ({ data: { ...state.data, personal: { ...state.data.personal, ...p } } })),
      reset: () =>
        set({
          selectedSections: ["personal"],
          data: emptyResume,
          currentStep: 0,
          paid: false,
          currentResumeId: null,
          currentResumeName: null,
          templateId: "ats-classic",
          baselineSnapshot: null,
          firstDownloadAt: null,
        }),
      setStep: (n) => set({ currentStep: n }),
      setPaid: (v) => set({ paid: v }),
      setCurrentResume: (id, name) => set({ currentResumeId: id, currentResumeName: name }),
      setTemplateId: (id) => set({ templateId: id }),
      setBaselineSnapshot: (s) => set({ baselineSnapshot: s }),
      setFirstDownloadAt: (t) => set({ firstDownloadAt: t }),
    }),
    {
      name: "resume-builder-pro",
      storage: createJSONStorage(() =>
        typeof window !== "undefined" ? window.localStorage : (undefined as unknown as Storage),
      ),
    },
  ),
);

export const uid = () => Math.random().toString(36).slice(2, 10);