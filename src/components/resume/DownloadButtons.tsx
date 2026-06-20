import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { useResumeStore } from "@/lib/resume/store";
import { useAuth } from "@/lib/auth-context";
import { useSiteSettings } from "@/components/SiteSettingsProvider";
import { DonationDialog } from "@/components/DonationDialog";
import { supabase } from "@/integrations/supabase/client";
import { Download, FileText, Loader2, Lock, ShieldCheck } from "lucide-react";
import { toast } from "sonner";

export function DownloadButtons() {
  const { data, selectedSections, templateId, currentResumeId, currentResumeName, setCurrentResume } = useResumeStore();
  const { user } = useAuth();
  const { settings } = useSiteSettings();
  const navigate = useNavigate();
  const [loading, setLoading] = useState<"pdf" | "docx" | null>(null);
  const [donationOpen, setDonationOpen] = useState(false);
  const [status, setStatus] = useState<"loading" | "approved" | "pending" | "rejected" | "none">("loading");

  const paymentRequired = settings.payment.enabled;

  const refreshStatus = async (resumeId: string | null) => {
    if (!paymentRequired) return setStatus("approved");
    if (!resumeId) return setStatus("none");
    const { data: pr } = await supabase
      .from("payment_requests")
      .select("status")
      .eq("resume_id", resumeId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    setStatus((pr?.status as never) ?? "none");
  };

  useEffect(() => {
    refreshStatus(currentResumeId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentResumeId, paymentRequired]);

  const saveToCloud = async (): Promise<string | null> => {
    if (!user) return null;
    const payload = {
      user_id: user.id,
      name: currentResumeName || data.personal.fullName || "Untitled Resume",
      data: data as never,
      selected_sections: selectedSections as never,
      template_id: templateId,
    };
    if (currentResumeId) {
      await supabase.from("resumes").update({
        name: payload.name,
        data: payload.data,
        selected_sections: payload.selected_sections,
        template_id: templateId,
      }).eq("id", currentResumeId);
      return currentResumeId;
    }
    const { data: ins } = await supabase.from("resumes").insert(payload).select("id,name").maybeSingle();
    if (ins) {
      setCurrentResume(ins.id, ins.name);
      return ins.id;
    }
    return null;
  };

  const goToPayment = async () => {
    const id = await saveToCloud();
    if (!id) return toast.error("Could not save resume");
    navigate({ to: "/payment/$resumeId", params: { resumeId: id } });
  };

  const runDownload = async (kind: "pdf" | "docx") => {
    if (paymentRequired && status !== "approved") {
      return goToPayment();
    }
    setLoading(kind);
    try {
      if (kind === "pdf") {
        const { pdf } = await import("@react-pdf/renderer");
        const { ResumePdf } = await import("@/components/resume/ResumePdf");
        const { saveAs } = await import("file-saver");
        const blob = await pdf(<ResumePdf data={data} selectedSections={selectedSections} templateId={templateId} />).toBlob();
        saveAs(blob, `${(data.personal.fullName || "resume").replace(/\s+/g, "_")}.pdf`);
      } else {
        const { exportDocx } = await import("@/lib/resume/docx-export");
        await exportDocx(data, selectedSections, templateId);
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

  if (paymentRequired && status !== "approved") {
    return (
      <div className="flex flex-col items-end gap-2">
        <Button onClick={goToPayment} className="gap-2">
          <Lock className="h-4 w-4" />
          {status === "pending" ? "Verification in progress" : status === "rejected" ? "Payment rejected — retry" : "Unlock Download"}
        </Button>
        <p className="text-xs text-muted-foreground flex items-center gap-1">
          <ShieldCheck className="h-3 w-3" /> Download unlocks after payment verification.
        </p>
      </div>
    );
  }

  return (
    <>
      <div className="flex flex-wrap gap-2">
        <Button onClick={() => runDownload("pdf")} disabled={loading !== null}>
          {loading === "pdf" ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Download className="mr-2 h-4 w-4" />}
          Download PDF
        </Button>
        <Button variant="outline" onClick={() => runDownload("docx")} disabled={loading !== null}>
          {loading === "docx" ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <FileText className="mr-2 h-4 w-4" />}
          Download DOCX
        </Button>
      </div>
      <DonationDialog open={donationOpen} onOpenChange={setDonationOpen} />
    </>
  );
}
