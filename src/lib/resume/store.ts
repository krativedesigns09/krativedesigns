import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { ResumeData, SectionKey } from "./types";
import { emptyResume } from "./types";

interface ResumeState {
  selectedSections: SectionKey[];
  data: ResumeData;
  currentStep: number;
  currentResumeId: string | null;
  currentResumeName: string | null;
  setSelectedSections: (s: SectionKey[]) => void;
  setData: <K extends keyof ResumeData>(key: K, value: ResumeData[K]) => void;
  patchPersonal: (p: Partial<ResumeData["personal"]>) => void;
  reset: () => void;
  setStep: (n: number) => void;
  paid: boolean;
  setPaid: (v: boolean) => void;
  setCurrentResume: (id: string | null, name: string | null) => void;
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
      setSelectedSections: (s) =>
        set(() => ({ selectedSections: s.includes("personal") ? s : ["personal", ...s] })),
      setData: (key, value) =>
        set((state) => ({ data: { ...state.data, [key]: value } })),
      patchPersonal: (p) =>
        set((state) => ({ data: { ...state.data, personal: { ...state.data.personal, ...p } } })),
      reset: () => set({ selectedSections: ["personal"], data: emptyResume, currentStep: 0, paid: false, currentResumeId: null, currentResumeName: null }),
      setStep: (n) => set({ currentStep: n }),
      setPaid: (v) => set({ paid: v }),
      setCurrentResume: (id, name) => set({ currentResumeId: id, currentResumeName: name }),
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
