// ============================================================
// src/components/resume/DownloadButtons.tsx
// ============================================================
// Security & anti-abuse update:
//   1. Payment is per-resume-ID — new resumes always need their own approval.
//   2. Fingerprint detects identity-level changes → creates a new Resume ID.
//   3. One-hour correction window starts on FIRST download, not on approval.
//   4. Correction-window countdown shown to user in real time.
// ============================================================

import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { useResumeStore } from "@/lib/resume/store";
import { useAuth } from "@/lib/auth-context";
import { useSiteSettings } from "@/components/SiteSettingsProvider";
import { DonationDialog } from "@/components/DonationDialog";
import { supabase } from "@/integrations/supabase/client";
import {
  buildSnapshot,
  compareSnapshot,
  CORRECTION_WINDOW_MS,
  correctionWindowRemainingMs,
  isCorrectionWindowActive,
} from "@/lib/resume/fingerprint";
import { Download, FileText, Loader2, Lock, ShieldCheck, Timer } from "lucide-react";
import { toast } from "sonner";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function formatCountdown(ms: number): string {
  const totalSeconds = Math.ceil(ms / 1000);
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function DownloadButtons() {
  const {
    data,
    selectedSections,
    templateId,
    currentResumeId,
    currentResumeName,
    setCurrentResume,
    baselineSnapshot,
    setBaselineSnapshot,
    firstDownloadAt,
    setFirstDownloadAt,
  } = useResumeStore();
  const { user } = useAuth();
  const { settings } = useSiteSettings();
  const navigate = useNavigate();

  const [loading, setLoading] = useState<"pdf" | "docx" | null>(null);
  const [donationOpen, setDonationOpen] = useState(false);
  const [status, setStatus] = useState<"loading" | "approved" | "pending" | "rejected" | "none">("loading");
  /** Remaining ms in the correction window. 0 = window expired or not started. */
  const [correctionMs, setCorrectionMs] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const paymentRequired = settings.payment.enabled;

  // ── Fetch the payment status for the CURRENT resume ID only ──────────────
  const refreshStatus = useCallback(
    async (resumeId: string | null) => {
      if (!paymentRequired) return setStatus("approved");
      if (!resumeId) return setStatus("none");
      const { data: pr } = await supabase
        .from("payment_requests")
        .select("status")
        .eq("resume_id", resumeId)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      setStatus((pr?.status as "approved" | "pending" | "rejected") ?? "none");
    },
    [paymentRequired],
  );

  useEffect(() => {
    refreshStatus(currentResumeId);
  }, [currentResumeId, refreshStatus]);

  // ── Correction-window live countdown ─────────────────────────────────────
  useEffect(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    if (!firstDownloadAt || !isCorrectionWindowActive(firstDownloadAt)) {
      setCorrectionMs(0);
      return;
    }
    const tick = () => {
      const remaining = correctionWindowRemainingMs(firstDownloadAt);
      setCorrectionMs(remaining);
      if (remaining <= 0 && timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
    tick();
    timerRef.current = setInterval(tick, 1000);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [firstDownloadAt]);

  // ── Save resume to Supabase, handling fingerprint divergence ─────────────
  /**
   * Saves the current resume state.
   * - If no currentResumeId → inserts a new row (new resume, needs payment).
   * - If fingerprint has diverged beyond threshold → inserts a NEW row,
   *   preserving the old one in history, and clears payment status.
   * - If fingerprint is OK → updates the existing row.
   * Returns the final resume ID to use for the payment check.
   */
  const saveToCloud = async (): Promise<string | null> => {
    if (!user) return null;

    const currentSnapshot = buildSnapshot(data);

    // ── Case 1: Brand-new resume (no ID yet) ─────────────────────────────
    if (!currentResumeId) {
      const payload = {
        user_id: user.id,
        name: currentResumeName || data.personal.fullName || "Untitled Resume",
        data: data as never,
        selected_sections: selectedSections as never,
        template_id: templateId,
      };
      const { data: ins } = await supabase
        .from("resumes")
        .insert(payload)
        .select("id,name")
        .maybeSingle();
      if (ins) {
        setCurrentResume(ins.id, ins.name);
        setBaselineSnapshot(currentSnapshot);
        setFirstDownloadAt(null); // new resume → correction window not started
        return ins.id;
      }
      return null;
    }

    // ── Case 2: Existing resume — run fingerprint check ───────────────────
    const { requiresNewResume, similarity } = compareSnapshot(data, baselineSnapshot ?? "");

    if (requiresNewResume) {
      // Divergence too large — create a new resume ID
        toast.info(
          paymentRequired
            ? `Major identity changes detected (${similarity}% similarity). A new resume has been created requiring its own payment. Your previous resume is preserved in History.`
            : "Major identity changes detected. A new resume has been created, and your previous resume is preserved in History.",
          { duration: 8000 },
        );

      const payload = {
        user_id: user.id,
        name: currentResumeName || data.personal.fullName || "Untitled Resume",
        data: data as never,
        selected_sections: selectedSections as never,
        template_id: templateId,
      };
      const { data: ins } = await supabase
        .from("resumes")
        .insert(payload)
        .select("id,name")
        .maybeSingle();
      if (ins) {
        setCurrentResume(ins.id, ins.name);
        setBaselineSnapshot(currentSnapshot);
        setFirstDownloadAt(null); // new ID → correction window reset
        return ins.id;
      }
      return null;
    }

    // ── Case 3: Minor edit — update existing row ──────────────────────────
    await supabase
      .from("resumes")
      .update({
        name: currentResumeName || data.personal.fullName || "Untitled Resume",
        data: data as never,
        selected_sections: selectedSections as never,
        template_id: templateId,
      })
      .eq("id", currentResumeId);

    return currentResumeId;
  };

  // ── Navigate to payment page for the given resume ─────────────────────────
  const goToPayment = async () => {
    const id = await saveToCloud();
    if (!id) return toast.error("Could not save resume");
    navigate({ to: "/payment/$resumeId", params: { resumeId: id } });
  };

  // ── Perform the actual download ───────────────────────────────────────────
  const runDownload = async (kind: "pdf" | "docx") => {
    if (paymentRequired && status !== "approved") {
      return goToPayment();
    }

    // Fingerprint check before downloading — even within an approved window.
    // If the fingerprint has diverged, force a new resume + redirect to payment.
    if (paymentRequired && baselineSnapshot) {
      const { requiresNewResume } = compareSnapshot(data, baselineSnapshot);
      if (requiresNewResume) {
        // saveToCloud will create the new ID + show the toast
        await goToPayment();
        return;
      }
    }

    setLoading(kind);
    try {
      if (kind === "pdf") {
        const { pdf } = await import("@react-pdf/renderer");
        const { ResumePdf } = await import("@/components/resume/ResumePdf");
        const { saveAs } = await import("file-saver");
        const blob = await pdf(
          <ResumePdf data={data} selectedSections={selectedSections} templateId={templateId} />,
        ).toBlob();
        saveAs(blob, `${(data.personal.fullName || "resume").replace(/\s+/g, "_")}.pdf`);
      } else {
        const { exportDocx } = await import("@/lib/resume/docx-export");
        await exportDocx(data, selectedSections, templateId);
      }

      // Record the first download timestamp (starts the correction window)
      if (!firstDownloadAt) {
        const now = new Date().toISOString();
        setFirstDownloadAt(now);
        // Also store baseline snapshot now that this version is "official"
        setBaselineSnapshot(buildSnapshot(data));
        if (paymentRequired) {
          toast.info("Download successful! You have 1 hour to make minor corrections without repaying.", { duration: 6000 });
        }
      }

      // Increment download_count on the server (best-effort)
      if (currentResumeId) {
        await (supabase.rpc as unknown as (fn: string, args: Record<string, unknown>) => Promise<unknown> & { catch: (cb: (e: unknown) => void) => Promise<unknown> })("increment_download_count", { resume_id: currentResumeId }).catch(() => {
          // Fallback: manual increment
          supabase
            .from("resumes")
            .select("download_count")
            .eq("id", currentResumeId)
            .maybeSingle()
            .then(({ data: r }) => {
              if (r) {
                supabase
                  .from("resumes")
                  .update({ download_count: (r as { download_count: number }).download_count + 1 })
                  .eq("id", currentResumeId);
              }
            });
        });
      }

      await saveToCloud();
      toast.success(`${kind.toUpperCase()} downloaded`);
      if (settings.donation.enabled) setDonationOpen(true);
    } catch (e) {
      console.error(e);
      toast.error("Download failed.");
    } finally {
      setLoading(null);
    }
  };

  // ── Locked state (payment required, not approved) ─────────────────────────
  if (paymentRequired && status !== "approved") {
    return (
      <div className="flex flex-col items-end gap-2">
        <Button onClick={goToPayment} className="gap-2">
          <Lock className="h-4 w-4" />
          {status === "pending"
            ? "Verification in progress"
            : status === "rejected"
              ? "Payment rejected — retry"
              : "Unlock Download"}
        </Button>
        <p className="text-xs text-muted-foreground flex items-center gap-1">
          <ShieldCheck className="h-3 w-3" /> Download unlocks after payment verification.
        </p>
      </div>
    );
  }

  // ── Approved state ────────────────────────────────────────────────────────
  return (
    <>
      <div className="flex flex-col items-end gap-3">
        {/* Correction-window countdown banner */}
        {paymentRequired && correctionMs > 0 && (
          <div className="flex items-center gap-2 rounded-lg border border-amber-500/40 bg-amber-500/5 px-3 py-1.5 text-xs text-amber-700 dark:text-amber-400">
            <Timer className="h-3.5 w-3.5 shrink-0" />
            <span>
              Minor correction window:{" "}
              <strong>{formatCountdown(correctionMs)}</strong> remaining.
              Major identity changes will still require a new payment.
            </span>
          </div>
        )}

        {/* Download buttons */}
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => runDownload("pdf")} disabled={loading !== null}>
            {loading === "pdf" ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Download className="mr-2 h-4 w-4" />
            )}
            Download PDF
          </Button>
          <Button
            variant="outline"
            onClick={() => runDownload("docx")}
            disabled={loading !== null}
          >
            {loading === "docx" ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <FileText className="mr-2 h-4 w-4" />
            )}
            Download DOCX
          </Button>
        </div>
      </div>

      <DonationDialog open={donationOpen} onOpenChange={setDonationOpen} />
    </>
  );
}