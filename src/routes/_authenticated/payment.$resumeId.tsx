import { createFileRoute, Link, useNavigate, useParams } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { ThemeToggle } from "@/components/ThemeToggle";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { useSiteSettings } from "@/components/SiteSettingsProvider";
import { ArrowLeft, CheckCircle2, Copy, HelpCircle, Loader2, ShieldCheck, Upload } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/payment/$resumeId")({
  head: () => ({ meta: [{ title: "Payment Verification — Resume Builder Pro" }, { name: "robots", content: "noindex" }] }),
  component: PaymentGate,
});

interface PaymentRow {
  id: string;
  status: string;
  reject_reason: string | null;
  created_at: string;
}

function PaymentGate() {
  const { resumeId } = useParams({ from: "/_authenticated/payment/$resumeId" });
  const { user } = useAuth();
  const { settings } = useSiteSettings();
  const navigate = useNavigate();
  const p = settings.payment;

  const [step, setStep] = useState<"pay" | "form">("pay");
  const [resumeName, setResumeName] = useState("");
  const [existing, setExisting] = useState<PaymentRow | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState(user?.email ?? "");
  const [utr, setUtr] = useState("");
  const [upiId, setUpiId] = useState("");
  const [screenshot, setScreenshot] = useState<string>("");

  useEffect(() => {
    (async () => {
      const [{ data: r }, { data: pr }] = await Promise.all([
        supabase.from("resumes").select("name").eq("id", resumeId).maybeSingle(),
        supabase
          .from("payment_requests")
          .select("id,status,reject_reason,created_at")
          .eq("resume_id", resumeId)
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle(),
      ]);
      if (r?.name) {
        setResumeName(r.name);
        setFullName((n) => n || r.name);
      }
      if (pr) setExisting(pr as PaymentRow);
      setLoading(false);
    })();
  }, [resumeId, user]);

  const upiLink = useMemo(() => {
    if (!p.upiId) return "";
    return `upi://pay?pa=${encodeURIComponent(p.upiId)}&pn=${encodeURIComponent(settings.brand.name)}&am=${p.amount}&cu=${p.currency}&tn=${encodeURIComponent("Resume " + resumeId.slice(0, 6))}`;
  }, [p, settings.brand.name, resumeId]);

  const copyUpi = async () => {
    await navigator.clipboard.writeText(p.upiId);
    toast.success("UPI ID copied");
  };

  const onScreenshot = async (file: File | null) => {
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) return toast.error("Max 2MB");
    const reader = new FileReader();
    reader.onload = () => setScreenshot(String(reader.result));
    reader.readAsDataURL(file);
  };

  const submit = async () => {
    if (!user) return;
    if (!fullName.trim() || !email.trim() || !utr.trim()) {
      return toast.error("Please fill required fields");
    }
    setSubmitting(true);
    const { error } = await supabase.from("payment_requests").insert({
      user_id: user.id,
      resume_id: resumeId,
      resume_name: resumeName,
      full_name: fullName.trim(),
      email: email.trim(),
      transaction_id: utr.trim(),
      upi_id: upiId.trim() || null,
      amount: p.amount,
      screenshot_url: screenshot || null,
      status: "pending",
    });
    setSubmitting(false);
    if (error) return toast.error(error.message);
    toast.success("Verification request submitted");
    navigate({ to: "/dashboard" });
  };

  if (loading) return <div className="grid min-h-dvh place-items-center text-muted-foreground">Loading…</div>;

  return (
    <div className="min-h-dvh bg-background">
      <header className="sticky top-0 z-30 border-b bg-background/80 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-3xl items-center justify-between px-4">
          <Button asChild variant="ghost" size="sm"><Link to="/dashboard"><ArrowLeft className="mr-1 h-4 w-4" />Back</Link></Button>
          <ThemeToggle />
        </div>
      </header>

      <main className="mx-auto max-w-3xl space-y-4 px-4 py-8">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-primary" />
          <h1 className="text-2xl font-bold tracking-tight">Payment Verification</h1>
        </div>
        <p className="text-sm text-muted-foreground">
          Resume: <span className="font-medium text-foreground">{resumeName || resumeId}</span>
        </p>

        {existing && existing.status === "pending" && (
          <Card className="border-amber-500/40 bg-amber-500/5">
            <CardContent className="flex items-start gap-3 p-4">
              <Loader2 className="mt-0.5 h-5 w-5 animate-spin text-amber-600" />
              <div>
                <p className="font-medium">Verification in progress</p>
                <p className="text-sm text-muted-foreground">We received your details on {new Date(existing.created_at).toLocaleString()}. Typical verification time is within 24 hours.</p>
              </div>
            </CardContent>
          </Card>
        )}
        {existing && existing.status === "approved" && (
          <Card className="border-green-500/40 bg-green-500/5">
            <CardContent className="flex items-start gap-3 p-4">
              <CheckCircle2 className="mt-0.5 h-5 w-5 text-green-600" />
              <div className="flex-1">
                <p className="font-medium">Payment approved</p>
                <p className="text-sm text-muted-foreground">Your download is unlocked.</p>
              </div>
              <Button size="sm" onClick={() => navigate({ to: "/build/review" })}>Download</Button>
            </CardContent>
          </Card>
        )}
        {existing && existing.status === "rejected" && (
          <Card className="border-destructive/40 bg-destructive/5">
            <CardContent className="p-4">
              <p className="font-medium text-destructive">Verification rejected</p>
              {existing.reject_reason && <p className="text-sm text-muted-foreground">Reason: {existing.reject_reason}</p>}
              <p className="mt-2 text-sm">You can submit a new request below.</p>
            </CardContent>
          </Card>
        )}

        {(!existing || existing.status === "rejected") && step === "pay" && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>Step 1 · Make Payment</span>
                <Badge variant="secondary">{p.currency} {p.amount}</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {p.qrImageUrl && (
                <div className="flex justify-center rounded-lg border bg-muted/30 p-3">
                  <img src={p.qrImageUrl} alt="UPI QR code" className="h-56 w-56 object-contain" />
                </div>
              )}
              {p.upiId && (
                <div className="flex items-center gap-2 rounded-lg border bg-muted/30 p-2">
                  <code className="flex-1 px-2 text-sm">{p.upiId}</code>
                  <Button size="sm" variant="ghost" onClick={copyUpi}><Copy className="h-4 w-4" /></Button>
                  {upiLink && (
                    <Button size="sm" variant="secondary" asChild>
                      <a href={upiLink}>Pay via UPI</a>
                    </Button>
                  )}
                </div>
              )}
              <p className="text-sm text-muted-foreground whitespace-pre-line">{p.instructions}</p>
              <Button className="w-full" onClick={() => setStep("form")}>I Have Made Payment</Button>
            </CardContent>
          </Card>
        )}

        {(!existing || existing.status === "rejected") && step === "form" && (
          <Card>
            <CardHeader><CardTitle>Step 2 · Submit Verification Details</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <div><Label>Full name *</Label><Input value={fullName} onChange={(e) => setFullName(e.target.value)} /></div>
                <div><Label>Email *</Label><Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
              </div>
              <div><Label>Resume ID</Label><Input value={resumeId} readOnly className="font-mono text-xs" /></div>
              <div><Label>Transaction ID (UTR) *</Label><Input value={utr} onChange={(e) => setUtr(e.target.value)} placeholder="e.g. 412345678901" /></div>
              <div><Label>UPI ID used for payment</Label><Input value={upiId} onChange={(e) => setUpiId(e.target.value)} placeholder="yourname@upi" /></div>
              <div>
                <Label className="flex items-center gap-2"><Upload className="h-4 w-4" /> Screenshot (optional, max 2MB)</Label>
                <Input type="file" accept="image/*" onChange={(e) => onScreenshot(e.target.files?.[0] ?? null)} />
                {screenshot && <img src={screenshot} alt="preview" className="mt-2 h-24 rounded border object-contain" />}
              </div>
              <Button className="w-full" onClick={submit} disabled={submitting}>
                {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Submit Verification Request
              </Button>
              <button type="button" onClick={() => setHelpOpen(true)} className="flex w-full items-center justify-center gap-1 text-xs text-muted-foreground hover:text-foreground">
                <HelpCircle className="h-3.5 w-3.5" /> Need help finding your payment details? Click here
              </button>
            </CardContent>
          </Card>
        )}

        <Card className="bg-muted/30">
          <CardContent className="p-4 text-xs text-muted-foreground">
            <p className="font-medium text-foreground">User Flow</p>
            <ol className="mt-1 list-decimal pl-4 space-y-0.5">
              <li>Create Resume ✔</li>
              <li>Review Resume ✔</li>
              <li>Make Payment via UPI</li>
              <li>Submit Payment Details</li>
              <li>Wait for Verification (max 24 hours)</li>
              <li>Download Unlocks Automatically</li>
            </ol>
          </CardContent>
        </Card>
      </main>

      <Dialog open={helpOpen} onOpenChange={setHelpOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>How to Submit Payment Details</DialogTitle>
            <DialogDescription>Provide the details exactly as they appear in your payment app.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3 text-sm">
            <div>
              <p className="font-semibold">1. Transaction ID (UTR) — Required</p>
              <p className="text-muted-foreground">Open your payment app (Paytm, PhonePe, Google Pay, BHIM), open the transaction, and look for <em>UTR Number / Transaction ID / Reference Number</em>. Copy it exactly.</p>
            </div>
            <div>
              <p className="font-semibold">2. UPI ID Used — Required</p>
              <p className="text-muted-foreground">Enter the UPI ID you paid from (e.g. yourname@paytm, mobile@ptyes, 9876543210@ybl). This helps verify the payment source.</p>
            </div>
            <div>
              <p className="font-semibold">3. Screenshot — Optional but recommended</p>
              <p className="text-muted-foreground">Upload a clear screenshot showing amount, transaction ID and payment status.</p>
            </div>
            <div>
              <p className="font-semibold">Verification time</p>
              <p className="text-muted-foreground">Manually verified within 24 hours.</p>
            </div>
            <div>
              <p className="font-semibold">Need help?</p>
              <p className="text-muted-foreground">{p.contactNote}</p>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
