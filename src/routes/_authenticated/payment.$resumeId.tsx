import { createFileRoute, Link, useNavigate, useParams } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ThemeToggle } from "@/components/ThemeToggle";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { useSiteSettings } from "@/components/SiteSettingsProvider";
import { ArrowLeft, CheckCircle2, Copy, ImagePlus, Loader2, ShieldCheck, Upload, X } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/payment/$resumeId")({
  head: () => ({
    meta: [
      { title: "Payment Verification — Krative" },
      { name: "description", content: "Review the payment status for your Krative resume." },
      { property: "og:title", content: "Payment Verification — Krative" },
      { property: "og:description", content: "Review the payment status for your Krative resume." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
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
  const { settings, loading: settingsLoading } = useSiteSettings();
  const navigate = useNavigate();
  const p = settings.payment;

  const [step, setStep] = useState<"pay" | "form">("pay");
  const [resumeName, setResumeName] = useState("");
  const [existing, setExisting] = useState<PaymentRow | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState(user?.email ?? "");
  const [phone, setPhone] = useState("");
  const [utr, setUtr] = useState("");
  const [upiId, setUpiId] = useState("");
  const [notes, setNotes] = useState("");
  const [screenshotFile, setScreenshotFile] = useState<File | null>(null);
  const [screenshotPreview, setScreenshotPreview] = useState<string>("");
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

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

  useEffect(() => {
    if (!settingsLoading && !p.enabled) navigate({ to: "/build/review", replace: true });
  }, [p.enabled, settingsLoading, navigate]);

  const upiLink = useMemo(() => {
    if (p.upiLink) return p.upiLink;
    if (!p.upiId) return "";
    return `upi://pay?pa=${encodeURIComponent(p.upiId)}&pn=${encodeURIComponent(settings.brand.name)}&am=${p.amount}&cu=${p.currency}&tn=${encodeURIComponent("Resume " + resumeId.slice(0, 6))}`;
  }, [p, settings.brand.name, resumeId]);

  const copyUpi = async () => {
    await navigator.clipboard.writeText(p.upiId);
    toast.success("UPI ID copied");
  };

  const handleFile = (file: File | null) => {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) return toast.error("Max 5MB");
    if (!file.type.startsWith("image/")) return toast.error("Image files only");
    setScreenshotFile(file);
    const reader = new FileReader();
    reader.onload = () => setScreenshotPreview(String(reader.result));
    reader.readAsDataURL(file);
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
    handleFile(e.dataTransfer.files?.[0] ?? null);
  };

  const canSubmit = fullName.trim() && upiId.trim() && screenshotFile;

  const submit = async () => {
    if (!user) return;
    if (!canSubmit) return toast.error("Please fill required fields (Name, UPI ID, Screenshot)");
    setSubmitting(true);
    try {
      // Upload to storage
      const ext = screenshotFile!.name.split(".").pop()?.toLowerCase() || "png";
      const path = `screenshots/${user.id}/${Date.now()}.${ext}`;
      const { error: upErr } = await supabase.storage.from("payment-assets").upload(path, screenshotFile!, { upsert: false });
      if (upErr) throw upErr;
      const { data: signed } = await supabase.storage.from("payment-assets").createSignedUrl(path, 60 * 60 * 24 * 365);

      const { error } = await supabase.from("payment_requests").insert({
        user_id: user.id,
        resume_id: resumeId,
        resume_name: resumeName,
        full_name: fullName.trim(),
        email: email.trim() || user.email || "",
        phone: phone.trim() || null,
        transaction_id: utr.trim() || null,
        upi_id: upiId.trim(),
        notes: notes.trim() || null,
        amount: p.amount,
        screenshot_url: signed?.signedUrl ?? path,
        status: "pending",
      });
      if (error) throw error;
      toast.success("Verification request submitted");
      navigate({ to: "/dashboard" });
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Submission failed";
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  if (settingsLoading || !p.enabled) return null;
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
                <p className="text-sm text-muted-foreground">Submitted {new Date(existing.created_at).toLocaleString()}. Verified within 24 hours.</p>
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
              {upiLink && (
                <Button asChild className="w-full" size="lg">
                  <a href={upiLink}>Pay {p.currency} {p.amount} via UPI</a>
                </Button>
              )}
              {p.qrImageUrl && (
                <div className="flex flex-col items-center gap-2 rounded-lg border bg-muted/30 p-3">
                  <p className="text-xs text-muted-foreground">Or scan the QR code</p>
                  <img src={p.qrImageUrl} alt="UPI QR code" className="h-48 w-48 object-contain sm:h-56 sm:w-56" />
                </div>
              )}
              {p.upiId && !p.upiLink && (
                <div className="flex flex-wrap items-center gap-2 rounded-lg border bg-muted/30 p-2">
                  <code className="flex-1 px-2 text-xs sm:text-sm break-all">{p.upiId}</code>
                  <Button size="sm" variant="ghost" onClick={copyUpi}><Copy className="h-4 w-4" /></Button>
                </div>
              )}
              <p className="text-sm text-muted-foreground whitespace-pre-line">{p.instructions}</p>
              <Button variant="outline" className="w-full" onClick={() => setStep("form")}>I Have Made Payment</Button>
            </CardContent>
          </Card>
        )}

        {(!existing || existing.status === "rejected") && step === "form" && (
          <Card>
            <CardHeader><CardTitle>Step 2 · Submit Verification Details</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <div><Label>Full name *</Label><Input value={fullName} onChange={(e) => setFullName(e.target.value)} /></div>
                <div><Label>UPI ID used *</Label><Input value={upiId} onChange={(e) => setUpiId(e.target.value)} placeholder="yourname@upi" /></div>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div><Label>Email</Label><Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="optional" /></div>
                <div><Label>Phone</Label><Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="optional" /></div>
              </div>
              <div><Label>Transaction ID (UTR)</Label><Input value={utr} onChange={(e) => setUtr(e.target.value)} placeholder="optional — e.g. 412345678901" /></div>

              <div>
                <Label className="flex items-center gap-2"><Upload className="h-4 w-4" /> Payment Screenshot *</Label>
                <div
                  onDragOver={(e) => { e.preventDefault(); setDragActive(true); }}
                  onDragLeave={() => setDragActive(false)}
                  onDrop={onDrop}
                  onClick={() => fileInputRef.current?.click()}
                  className={`mt-1 cursor-pointer rounded-lg border-2 border-dashed p-6 text-center transition ${dragActive ? "border-primary bg-primary/5" : "border-muted-foreground/30 hover:border-primary/50"}`}
                >
                  {screenshotPreview ? (
                    <div className="relative inline-block">
                      <img src={screenshotPreview} alt="Preview" className="max-h-48 rounded border object-contain" />
                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); setScreenshotFile(null); setScreenshotPreview(""); }}
                        className="absolute -right-2 -top-2 grid h-6 w-6 place-items-center rounded-full bg-destructive text-destructive-foreground shadow"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center gap-2 text-muted-foreground">
                      <ImagePlus className="h-8 w-8" />
                      <p className="text-sm font-medium">Drag & drop or click to upload</p>
                      <p className="text-xs">PNG, JPG · max 5MB</p>
                    </div>
                  )}
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleFile(e.target.files?.[0] ?? null)}
                />
              </div>

              <div><Label>Notes (optional)</Label><Textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Anything else we should know?" /></div>

              <Button className="w-full" onClick={submit} disabled={submitting || !canSubmit}>
                {submitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Submit Verification Request
              </Button>
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  );
}
