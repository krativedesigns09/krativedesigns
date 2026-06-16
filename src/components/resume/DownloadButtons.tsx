import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { useResumeStore } from "@/lib/resume/store";
import { adminConfig } from "@/lib/resume/admin-config";
import { Download, FileText, Loader2, Lock } from "lucide-react";
import { toast } from "sonner";

export function DownloadButtons() {
  const { data, selectedSections, paid, setPaid } = useResumeStore();
  const [loading, setLoading] = useState<"pdf" | "docx" | null>(null);
  const [payOpen, setPayOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<"pdf" | "docx" | null>(null);

  const isLocked = adminConfig.paywall.enabled && !paid;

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
      toast.success(`${kind.toUpperCase()} downloaded`);
    } catch (e) {
      console.error(e);
      toast.error("Download failed. Please try again.");
    } finally {
      setLoading(null);
    }
  };

  const handleClick = (kind: "pdf" | "docx") => {
    if (isLocked) {
      setPendingAction(kind);
      setPayOpen(true);
    } else {
      void runDownload(kind);
    }
  };

  const fakePay = () => {
    setPaid(true);
    setPayOpen(false);
    if (pendingAction) void runDownload(pendingAction);
  };

  return (
    <div className="flex flex-wrap gap-2">
      <Button onClick={() => handleClick("pdf")} disabled={loading !== null}>
        {loading === "pdf" ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : isLocked ? <Lock className="mr-2 h-4 w-4" /> : <Download className="mr-2 h-4 w-4" />}
        Download PDF
      </Button>
      <Button variant="outline" onClick={() => handleClick("docx")} disabled={loading !== null}>
        {loading === "docx" ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <FileText className="mr-2 h-4 w-4" />}
        Download DOCX
      </Button>

      <Dialog open={payOpen} onOpenChange={setPayOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Unlock your download</DialogTitle>
            <DialogDescription>
              Pay {adminConfig.paywall.currency} {adminConfig.paywall.price} to download unlimited PDF & DOCX exports.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-2">
            <Button onClick={fakePay}>Pay with Stripe (demo)</Button>
            <Button variant="outline" onClick={fakePay}>Pay with Razorpay (demo)</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
