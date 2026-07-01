// ============================================================
// src/lib/resume/fingerprint.ts
// Resume fingerprint engine — detects identity-level changes
// that require a new payment, vs minor edits that don't.
// ============================================================

import type { ResumeData } from "./types";

// ---------------------------------------------------------------------------
// Field weights
// ---------------------------------------------------------------------------

/**
 * HIGH-weight identity fields.
 * Changing these substantially almost always means a different person.
 * Combined weight: 60 points out of 100.
 */
const HIGH_FIELDS: Array<keyof ResumeData["personal"]> = [
  "fullName",
  "email",
  "phone",
  "address",   // maps to Location in the UI
  "title",     // Professional Headline
  "linkedin",
  "github",
  "portfolio",
];

/**
 * MEDIUM-weight content fields.
 * Large replacements push the similarity score down meaningfully.
 * Combined weight: 30 points out of 100.
 */
const MEDIUM_FIELDS: Array<keyof ResumeData> = [
  "experience",
  "education",
  "projects",
  "certifications",
];

/**
 * LOW-weight fields — never by themselves trigger a new resume ID.
 * Remaining 10 points split across everything else.
 */
// (all remaining fields are treated as low-weight by default)

// ---------------------------------------------------------------------------
// Text normalisation helpers
// ---------------------------------------------------------------------------

/** Collapse whitespace and lowercase for stable comparisons. */
function norm(s: string): string {
  return s.replace(/\s+/g, " ").trim().toLowerCase();
}

/** Stringify any value to a stable comparable string. */
function toText(v: unknown): string {
  if (v == null) return "";
  if (typeof v === "string") return norm(v);
  if (Array.isArray(v)) return v.map(toText).join(" | ");
  if (typeof v === "object") {
    return Object.values(v as Record<string, unknown>)
      .map(toText)
      .join(" ");
  }
  return String(v);
}

// ---------------------------------------------------------------------------
// Simple character-level similarity (Dice bigram coefficient)
// ---------------------------------------------------------------------------

function bigrams(s: string): Set<string> {
  const set = new Set<string>();
  for (let i = 0; i < s.length - 1; i++) set.add(s.slice(i, i + 2));
  return set;
}

function diceSimilarity(a: string, b: string): number {
  if (!a && !b) return 1;
  if (!a || !b) return 0;
  const ba = bigrams(a);
  const bb = bigrams(b);
  let intersection = 0;
  ba.forEach((bg) => { if (bb.has(bg)) intersection++; });
  return (2 * intersection) / (ba.size + bb.size);
}

// ---------------------------------------------------------------------------
// Per-field similarity
// ---------------------------------------------------------------------------

function fieldSim(a: unknown, b: unknown): number {
  return diceSimilarity(toText(a), toText(b));
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

export interface FingerprintResult {
  /** 0–100 overall similarity to the reference snapshot. */
  similarity: number;
  /** True when similarity drops to 50 or below — new resume required. */
  requiresNewResume: boolean;
  /** Snapshot string to persist in resumes.data._meta.fingerprint */
  snapshot: string;
}

/**
 * Build a stable snapshot string from a ResumeData object.
 * Stored whenever a new resume is saved (or a new ID is created).
 */
export function buildSnapshot(data: ResumeData): string {
  const parts: string[] = [];

  // High-weight fields
  HIGH_FIELDS.forEach((f) => {
    parts.push(`H:${f}=${toText((data.personal as unknown as Record<string, unknown>)[f as string])}`);
  });

  // Medium-weight fields
  MEDIUM_FIELDS.forEach((f) => {
    parts.push(`M:${f}=${toText(data[f])}`);
  });

  return parts.join("||");
}

/**
 * Compare the current ResumeData against a previously stored snapshot.
 * Returns a similarity score and whether a new resume ID is required.
 */
export function compareSnapshot(
  current: ResumeData,
  snapshot: string,
): FingerprintResult {
  if (!snapshot) {
    // No baseline — treat as identical (first save)
    return { similarity: 100, requiresNewResume: false, snapshot: buildSnapshot(current) };
  }

  // Parse the stored snapshot
  const stored: Record<string, string> = {};
  snapshot.split("||").forEach((part) => {
    const idx = part.indexOf("=");
    if (idx === -1) return;
    stored[part.slice(0, idx)] = part.slice(idx + 1);
  });

  // --- High-weight fields: 60 points total (7.5 each) ---
  let highScore = 0;
  const highWeight = 60 / HIGH_FIELDS.length;
  HIGH_FIELDS.forEach((f) => {
    const key = `H:${f}`;
    const currentVal = toText((current.personal as unknown as Record<string, unknown>)[f as string]);
    const storedVal = stored[key] ?? "";
    highScore += fieldSim(currentVal, storedVal) * highWeight;
  });

  // --- Medium-weight fields: 30 points total (7.5 each) ---
  let medScore = 0;
  const medWeight = 30 / MEDIUM_FIELDS.length;
  MEDIUM_FIELDS.forEach((f) => {
    const key = `M:${f}`;
    const currentVal = toText(current[f]);
    const storedVal = stored[key] ?? "";
    medScore += fieldSim(currentVal, storedVal) * medWeight;
  });

  // --- Low-weight implicit 10 points: give full credit (low fields never trigger) ---
  const lowScore = 10;

  const similarity = Math.round(highScore + medScore + lowScore);
  const requiresNewResume = similarity <= 50;

  return {
    similarity,
    requiresNewResume,
    snapshot: buildSnapshot(current),
  };
}

/**
 * Quick check: are any HIGH-weight identity fields meaningfully different?
 * Used to display the warning banner while the user is editing.
 * Returns true if at least one high-weight field has similarity < 70%.
 */
export function hasIdentityChange(
  current: ResumeData,
  snapshot: string,
): boolean {
  if (!snapshot) return false;
  const stored: Record<string, string> = {};
  snapshot.split("||").forEach((part) => {
    const idx = part.indexOf("=");
    if (idx === -1) return;
    stored[part.slice(0, idx)] = part.slice(idx + 1);
  });
  return HIGH_FIELDS.some((f) => {
    const key = `H:${f}`;
    const currentVal = toText((current.personal as unknown as Record<string, unknown>)[f as string]);
    const storedVal = stored[key] ?? "";
    // Only flag if there's an actual stored value (non-empty baseline)
    if (!storedVal) return false;
    return fieldSim(currentVal, storedVal) < 0.7;
  });
}

/**
 * One-hour correction window helpers.
 */
export const CORRECTION_WINDOW_MS = 60 * 60 * 1000; // 1 hour

export function isCorrectionWindowActive(firstDownloadAt: string | null | undefined): boolean {
  if (!firstDownloadAt) return false;
  const elapsed = Date.now() - new Date(firstDownloadAt).getTime();
  return elapsed < CORRECTION_WINDOW_MS;
}

export function correctionWindowRemainingMs(firstDownloadAt: string | null | undefined): number {
  if (!firstDownloadAt) return 0;
  const elapsed = Date.now() - new Date(firstDownloadAt).getTime();
  return Math.max(0, CORRECTION_WINDOW_MS - elapsed);
}
