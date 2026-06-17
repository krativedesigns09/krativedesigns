import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useSiteSettings } from "@/components/SiteSettingsProvider";
import { Heart, Copy, ExternalLink } from "lucide-react";
import { toast } from "sonner";

export function DonationDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const { settings } = useSiteSettings();
  const d = settings.donation;

  if (!d.enabled) return null;

  const hasAny = d.paytmUrl || d.upiId || d.qrImageUrl;

  const openPaytm = () => d.paytmUrl && window.open(d.paytmUrl, "_blank");
  const openUpi = () => {
    if (!d.upiId) return;
    window.location.href = `upi://pay?pa=${encodeURIComponent(d.upiId)}&pn=${encodeURIComponent(settings.brand.name)}&cu=INR`;
  };
  const copyUpi = async () => {
    await navigator.clipboard.writeText(d.upiId);
    toast.success("UPI ID copied");
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="mb-2 grid h-10 w-10 place-items-center rounded-full bg-primary/10">
            <Heart className="h-5 w-5 text-primary" />
          </div>
          <DialogTitle>{d.title}</DialogTitle>
          <DialogDescription>{d.message}</DialogDescription>
        </DialogHeader>

        {hasAny && (
          <div className="space-y-3">
            {d.qrImageUrl && (
              <div className="flex justify-center rounded-lg border bg-muted/30 p-3">
                <img src={d.qrImageUrl} alt="Donation QR code" className="h-40 w-40 object-contain" />
              </div>
            )}
            {d.upiId && (
              <div className="flex items-center gap-2 rounded-lg border bg-muted/30 p-2">
                <code className="flex-1 px-2 text-sm">{d.upiId}</code>
                <Button size="sm" variant="ghost" onClick={copyUpi}><Copy className="h-4 w-4" /></Button>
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
          <p className="text-sm text-muted-foreground italic">No payment method configured yet.</p>
        )}

        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>{d.dismissText}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
