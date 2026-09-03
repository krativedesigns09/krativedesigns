import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useSiteSettings } from "@/components/SiteSettingsProvider";
import { Heart, Copy, ExternalLink } from "lucide-react";
import { toast } from "sonner";

/** Seconds the polite "thank you" message stays on screen before it can be dismissed. */
const CLOSE_DELAY_SECONDS = 6;

export function DonationDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const { settings } = useSiteSettings();
  const d = settings.donation;
  const [remaining, setRemaining] = useState(CLOSE_DELAY_SECONDS);

  useEffect(() => {
    if (!open) return;
    setRemaining(CLOSE_DELAY_SECONDS);
    const id = setInterval(() => {
      setRemaining((r) => {
        if (r <= 1) {
          clearInterval(id);
          return 0;
        }
        return r - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [open]);

  if (!d.enabled) return null;

  const locked = remaining > 0;
  const hasAny = d.paytmUrl || d.upiId || d.qrImageUrl;

  const openPaytm = () => d.paytmUrl && window.open(d.paytmUrl, "_blank", "noopener");
  const openUpi = () => {
    if (!d.upiId) return;
    window.location.href = `upi://pay?pa=${encodeURIComponent(d.upiId)}&pn=${encodeURIComponent(settings.brand.name)}&cu=INR`;
  };
  const copyUpi = async () => {
    await navigator.clipboard.writeText(d.upiId);
    toast.success("UPI ID copied");
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v && locked) return; onOpenChange(v); }}>
      <DialogContent
        className={`sm:max-w-md ${locked ? "[&>button:last-child]:hidden" : ""}`}
        onEscapeKeyDown={(e) => { if (locked) e.preventDefault(); }}
        onInteractOutside={(e) => { if (locked) e.preventDefault(); }}
      >
        <DialogHeader>
          <div className="mb-2 grid h-10 w-10 place-items-center rounded-full bg-primary/10">
            <Heart className="h-5 w-5 text-primary" />
          </div>
          <DialogTitle>{d.title}</DialogTitle>
          <DialogDescription>
            {d.message}
            <span className="mt-2 block text-xs">
              Your download has already started — supporting us is completely optional.
            </span>
          </DialogDescription>
        </DialogHeader>

        {hasAny && (
          <div className="space-y-3">
            {d.qrImageUrl && (
              <div className="flex flex-col items-center gap-1 rounded-lg border bg-muted/30 p-3">
                <img
                  src={d.qrImageUrl}
                  alt="UPI QR code for donations"
                  className="h-44 w-44 rounded-md bg-white object-contain p-1"
                />
                <span className="text-xs text-muted-foreground">Scan with any UPI app</span>
              </div>
            )}
            {d.upiId && (
              <div className="flex items-center gap-2 rounded-lg border bg-muted/30 p-2">
                <code className="flex-1 truncate px-2 text-sm">{d.upiId}</code>
                <Button size="sm" variant="ghost" onClick={copyUpi} aria-label="Copy UPI ID"><Copy className="h-4 w-4" /></Button>
                <Button size="sm" variant="secondary" onClick={openUpi}>Pay via UPI</Button>
              </div>
            )}
            {d.paytmUrl && (
              <Button onClick={openPaytm} className="w-full">
                {d.buttonText} <ExternalLink className="ml-2 h-4 w-4" />
              </Button>
            )}
          </div>
        )}

        {!hasAny && (
          <p className="text-sm italic text-muted-foreground">Thank you for using the builder — good luck with your applications.</p>
        )}

        <DialogFooter>
          <Button variant="ghost" disabled={locked} onClick={() => onOpenChange(false)}>
            {locked ? `${d.dismissText} (${remaining}s)` : d.dismissText}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
