import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useResumeStore } from "@/lib/resume/store";
import { useAuth } from "@/lib/auth-context";
import { useSiteSettings } from "@/components/SiteSettingsProvider";
import { DonationDialog } from "@/components/DonationDialog";
import { supabase } from "@/integrations/supabase/client";
import { Download, FileText, Loader2 } from "lucide-react";
import { toast } from "sonner";

export function DownloadButtons() {
  const { data, selectedSections, currentResumeId, currentResumeName, setCurrentResume } = useResumeStore();
  const { user } = useAuth();
  const { settings } = useSiteSettings();
  const [loading, setLoading] = useState<"pdf" | "docx" | null>(null);
  const [donationOpen, setDonationOpen] = useState(false);

  const saveToCloud = async () => {
    if (!user) return;
    const payload = {
      user_id: user.id,
      name: currentResumeName || data.personal.fullName || "Untitled Resume",
      data: data as never,
      selected_sections: selectedSections as never,
    };
    if (currentResumeId) {
      await supabase.from("resumes").update({ ...payload, download_count: 1 }).eq("id", currentResumeId);
      await supabase.rpc as never;
      await supabase.from("resumes").update({ name: payload.name, data: payload.data, selected_sections: payload.selected_sections }).eq("id", currentResumeId);
    } else {
      const { data: ins } = await supabase.from("resumes").insert(payload).select("id,name").maybeSingle();
      if (ins) setCurrentResume(ins.id, ins.name);
    }
  };

  const runDownload = async (kind: "pdf" | "docx") => {
    setLoading(kind);
    try {
      if (kind === "pdf") {
        const { pdf } = await import("@react-pdf/renderer");
        const { ResumePdf } = await import("@/components/resume/ResumePdf");
        const { saveAs } = await import("file-saver");
        const blob = await pdf(<ResumePdf data={data} selectedSections={selectedSections} />).toBlob();
        saveAs(blob, `${(data.personal.fullName || "resume").replace(/\s+/g, "_")}.pdf`);
      } else {
        const { exportDocx } = await import("@/lib/resume/docx-export");
        await exportDocx(data, selectedSections);
      }
      if (user) await saveToCloud();
      toast.success(`${kind.toUpperCase()} downloaded`);
      if (settings.donation.enabled) setDonationOpen(true);
    } catch (e) {
      console.error(e);
      toast.error("Download failed.");
    } finally {
      setLoading(null);
    }
  };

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
