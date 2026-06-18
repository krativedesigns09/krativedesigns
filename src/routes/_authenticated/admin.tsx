import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { ThemeToggle } from "@/components/ThemeToggle";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { useSiteSettings } from "@/components/SiteSettingsProvider";
import { defaultSettings, type SiteSettings } from "@/lib/site-settings";
import { toast } from "sonner";
import { ArrowLeft, Save, Loader2, CheckCircle2, XCircle, Eye } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => ({ meta: [{ title: "Admin — Resume Builder Pro" }, { name: "robots", content: "noindex" }] }),
  component: AdminPage,
});

interface Stats { users: number; resumes: number; downloads: number; admins: number; pending: number }

interface PaymentReq {
  id: string;
  user_id: string;
  resume_id: string | null;
  resume_name: string | null;
  full_name: string;
  email: string;
  transaction_id: string;
  upi_id: string | null;
  amount: number;
  screenshot_url: string | null;
  status: string;
  reject_reason: string | null;
  created_at: string;
}

function AdminPage() {
  const { isAdmin, loading: authLoading, user } = useAuth();
  const { settings: live, refresh } = useSiteSettings();
  const navigate = useNavigate();
  const [settings, setSettings] = useState<SiteSettings>(defaultSettings);
  const [saving, setSaving] = useState(false);
  const [stats, setStats] = useState<Stats>({ users: 0, resumes: 0, downloads: 0, admins: 0, pending: 0 });
  const [usersList, setUsersList] = useState<Array<{ id: string; email: string; full_name: string; created_at: string }>>([]);
  const [requests, setRequests] = useState<PaymentReq[]>([]);
  const [reqFilter, setReqFilter] = useState<"pending" | "approved" | "rejected" | "all">("pending");
  const [viewing, setViewing] = useState<PaymentReq | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [acting, setActing] = useState(false);

  useEffect(() => { setSettings(live); }, [live]);

  useEffect(() => {
    if (!authLoading && !isAdmin) navigate({ to: "/dashboard" });
  }, [isAdmin, authLoading, navigate]);

  const loadRequests = async () => {
    let q = supabase.from("payment_requests").select("*").order("created_at", { ascending: false });
    if (reqFilter !== "all") q = q.eq("status", reqFilter);
    const { data } = await q;
    setRequests((data ?? []) as PaymentReq[]);
  };

  useEffect(() => {
    if (!isAdmin) return;
    (async () => {
      const [{ count: u }, { count: r }, { data: dl }, { count: a }, { data: ul }, { count: p }] = await Promise.all([
        supabase.from("profiles").select("*", { count: "exact", head: true }),
        supabase.from("resumes").select("*", { count: "exact", head: true }),
        supabase.from("resumes").select("download_count"),
        supabase.from("user_roles").select("*", { count: "exact", head: true }).eq("role", "admin"),
        supabase.from("profiles").select("id,email,full_name,created_at").order("created_at", { ascending: false }).limit(50),
        supabase.from("payment_requests").select("*", { count: "exact", head: true }).eq("status", "pending"),
      ]);
      const downloads = (dl ?? []).reduce((s, x: { download_count: number }) => s + (x.download_count || 0), 0);
      setStats({ users: u ?? 0, resumes: r ?? 0, downloads, admins: a ?? 0, pending: p ?? 0 });
      setUsersList((ul ?? []) as never);
    })();
    loadRequests();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAdmin, reqFilter]);

  const decide = async (id: string, status: "approved" | "rejected", reason?: string) => {
    setActing(true);
    const { error } = await supabase
      .from("payment_requests")
      .update({ status, reject_reason: reason ?? null, reviewed_by: user?.id, reviewed_at: new Date().toISOString() })
      .eq("id", id);
    setActing(false);
    if (error) return toast.error(error.message);
    toast.success(`Request ${status}`);
    setViewing(null);
    setRejectReason("");
    loadRequests();
  };

  const save = async () => {
    setSaving(true);
    const { error } = await supabase
      .from("site_settings")
      .update({ settings: settings as unknown as never, updated_by: user?.id })
      .eq("id", 1);
    if (error) toast.error(error.message);
    else { toast.success("Settings saved"); refresh(); }
    setSaving(false);
  };

  const update = <K extends keyof SiteSettings>(key: K, value: SiteSettings[K]) =>
    setSettings((s) => ({ ...s, [key]: value }));

  if (authLoading || !isAdmin) return <div className="grid min-h-dvh place-items-center text-muted-foreground">Loading…</div>;

  return (
    <div className="min-h-dvh bg-background">
      <header className="sticky top-0 z-30 border-b bg-background/80 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
          <div className="flex items-center gap-3">
            <Button asChild variant="ghost" size="sm"><Link to="/dashboard"><ArrowLeft className="mr-1 h-4 w-4" />Back</Link></Button>
            <h1 className="font-semibold">Admin Dashboard</h1>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Button size="sm" onClick={save} disabled={saving}>
              {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
              Save changes
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6">
        <Tabs defaultValue="requests">
          <TabsList className="flex-wrap">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="requests">
              Payment Requests
              {stats.pending > 0 && <Badge variant="destructive" className="ml-2 h-5 px-1.5">{stats.pending}</Badge>}
            </TabsTrigger>
            <TabsTrigger value="payment">Payment Settings</TabsTrigger>
            <TabsTrigger value="users">Users</TabsTrigger>
            <TabsTrigger value="brand">Branding</TabsTrigger>
            <TabsTrigger value="donation">Donation</TabsTrigger>
            <TabsTrigger value="ads">AdSense</TabsTrigger>
            <TabsTrigger value="seo">SEO</TabsTrigger>
            <TabsTrigger value="content">Content</TabsTrigger>
            <TabsTrigger value="features">Features</TabsTrigger>
            <TabsTrigger value="announce">Announce</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="pt-4">
            <div className="grid gap-3 sm:grid-cols-5">
              <Stat label="Total Users" value={stats.users} />
              <Stat label="Resumes Created" value={stats.resumes} />
              <Stat label="Total Downloads" value={stats.downloads} />
              <Stat label="Admins" value={stats.admins} />
              <Stat label="Pending Payments" value={stats.pending} />
            </div>
          </TabsContent>

          <TabsContent value="requests" className="pt-4 space-y-3">
            <div className="flex flex-wrap gap-2">
              {(["pending", "approved", "rejected", "all"] as const).map((f) => (
                <Button key={f} size="sm" variant={reqFilter === f ? "default" : "outline"} onClick={() => setReqFilter(f)}>
                  {f}
                </Button>
              ))}
            </div>
            <Card><CardContent className="p-0">
              <div className="divide-y">
                {requests.map((r) => (
                  <div key={r.id} className="flex flex-wrap items-center justify-between gap-3 p-3 text-sm">
                    <div className="min-w-0 flex-1">
                      <p className="font-medium">{r.full_name} <span className="text-xs text-muted-foreground">· {r.email}</span></p>
                      <p className="text-xs text-muted-foreground">
                        UTR: <code className="font-mono">{r.transaction_id}</code> · ₹{r.amount} · {new Date(r.created_at).toLocaleString()}
                      </p>
                      <p className="text-xs text-muted-foreground truncate">Resume: {r.resume_name || r.resume_id}</p>
                    </div>
                    <Badge variant={r.status === "approved" ? "default" : r.status === "rejected" ? "destructive" : "secondary"}>{r.status}</Badge>
                    <Button size="sm" variant="outline" onClick={() => setViewing(r)}><Eye className="mr-1 h-3.5 w-3.5" />Review</Button>
                  </div>
                ))}
                {requests.length === 0 && <p className="p-6 text-center text-sm text-muted-foreground">No requests.</p>}
              </div>
            </CardContent></Card>
          </TabsContent>

          <TabsContent value="payment" className="space-y-3 pt-4">
            <Toggle label="Payment System (require payment before download)" value={settings.payment.enabled} onChange={(v) => update("payment", { ...settings.payment, enabled: v })} />
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label>Amount</Label>
                <Input type="number" value={settings.payment.amount} onChange={(e) => update("payment", { ...settings.payment, amount: Number(e.target.value) })} />
              </div>
              <Field label="Currency" value={settings.payment.currency} onChange={(v) => update("payment", { ...settings.payment, currency: v })} />
            </div>
            <Field label="UPI ID" value={settings.payment.upiId} onChange={(v) => update("payment", { ...settings.payment, upiId: v })} placeholder="yourname@upi" />
            <Field label="QR code image URL" value={settings.payment.qrImageUrl} onChange={(v) => update("payment", { ...settings.payment, qrImageUrl: v })} />
            <FieldArea label="Payment instructions" value={settings.payment.instructions} onChange={(v) => update("payment", { ...settings.payment, instructions: v })} rows={4} />
            <FieldArea label="Help contact note" value={settings.payment.contactNote} onChange={(v) => update("payment", { ...settings.payment, contactNote: v })} rows={2} />
          </TabsContent>


          <TabsContent value="users" className="pt-4">
            <Card><CardContent className="p-0">
              <div className="divide-y">
                {usersList.map((u) => (
                  <div key={u.id} className="flex items-center justify-between p-3 text-sm">
                    <div>
                      <p className="font-medium">{u.full_name || "(no name)"}</p>
                      <p className="text-xs text-muted-foreground">{u.email}</p>
                    </div>
                    <p className="text-xs text-muted-foreground">{new Date(u.created_at).toLocaleDateString()}</p>
                  </div>
                ))}
                {usersList.length === 0 && <p className="p-6 text-center text-sm text-muted-foreground">No users yet.</p>}
              </div>
            </CardContent></Card>
          </TabsContent>

          <TabsContent value="brand" className="space-y-3 pt-4">
            <Field label="Brand name" value={settings.brand.name} onChange={(v) => update("brand", { ...settings.brand, name: v })} />
            <Field label="Tagline" value={settings.brand.tagline} onChange={(v) => update("brand", { ...settings.brand, tagline: v })} />
          </TabsContent>

          <TabsContent value="donation" className="space-y-3 pt-4">
            <Toggle label="Show donation popup after download" value={settings.donation.enabled} onChange={(v) => update("donation", { ...settings.donation, enabled: v })} />
            <Field label="Popup title" value={settings.donation.title} onChange={(v) => update("donation", { ...settings.donation, title: v })} />
            <FieldArea label="Popup message" value={settings.donation.message} onChange={(v) => update("donation", { ...settings.donation, message: v })} />
            <Field label="Support button text" value={settings.donation.buttonText} onChange={(v) => update("donation", { ...settings.donation, buttonText: v })} />
            <Field label="Dismiss button text" value={settings.donation.dismissText} onChange={(v) => update("donation", { ...settings.donation, dismissText: v })} />
            <Field label="Paytm payment URL" value={settings.donation.paytmUrl} onChange={(v) => update("donation", { ...settings.donation, paytmUrl: v })} placeholder="https://paytm.me/..." />
            <Field label="UPI ID" value={settings.donation.upiId} onChange={(v) => update("donation", { ...settings.donation, upiId: v })} placeholder="yourname@upi" />
            <Field label="QR code image URL" value={settings.donation.qrImageUrl} onChange={(v) => update("donation", { ...settings.donation, qrImageUrl: v })} placeholder="https://..." />
          </TabsContent>

          <TabsContent value="ads" className="space-y-3 pt-4">
            <Field label="AdSense Publisher ID" value={settings.ads.publisherId} onChange={(v) => update("ads", { ...settings.ads, publisherId: v })} placeholder="ca-pub-XXXXXXXX" />
            <FieldArea label="Auto Ads code (script tag)" value={settings.ads.autoAdsCode} onChange={(v) => update("ads", { ...settings.ads, autoAdsCode: v })} />
            <Toggle label="Homepage ads" value={settings.ads.homepageEnabled} onChange={(v) => update("ads", { ...settings.ads, homepageEnabled: v })} />
            <Toggle label="Resume page ads" value={settings.ads.resumeEnabled} onChange={(v) => update("ads", { ...settings.ads, resumeEnabled: v })} />
            <Toggle label="Footer ads" value={settings.ads.footerEnabled} onChange={(v) => update("ads", { ...settings.ads, footerEnabled: v })} />
            <Toggle label="Show on mobile" value={settings.ads.mobileEnabled} onChange={(v) => update("ads", { ...settings.ads, mobileEnabled: v })} />
            <Toggle label="Show on desktop" value={settings.ads.desktopEnabled} onChange={(v) => update("ads", { ...settings.ads, desktopEnabled: v })} />
          </TabsContent>

          <TabsContent value="seo" className="space-y-3 pt-4">
            <Field label="Site title" value={settings.seo.title} onChange={(v) => update("seo", { ...settings.seo, title: v })} />
            <FieldArea label="Meta description" value={settings.seo.description} onChange={(v) => update("seo", { ...settings.seo, description: v })} />
            <Field label="Keywords (comma-separated)" value={settings.seo.keywords} onChange={(v) => update("seo", { ...settings.seo, keywords: v })} />
            <Field label="Google Analytics ID" value={settings.analytics.googleAnalyticsId} onChange={(v) => update("analytics", { googleAnalyticsId: v })} placeholder="G-XXXXXXXX" />
          </TabsContent>

          <TabsContent value="content" className="space-y-3 pt-4">
            <FieldArea label="About page" value={settings.content.about} onChange={(v) => update("content", { ...settings.content, about: v })} rows={5} />
            <FieldArea label="Privacy policy" value={settings.content.privacy} onChange={(v) => update("content", { ...settings.content, privacy: v })} rows={8} />
            <FieldArea label="Terms of service" value={settings.content.terms} onChange={(v) => update("content", { ...settings.content, terms: v })} rows={8} />
            <FieldArea label="Disclaimer" value={settings.content.disclaimer} onChange={(v) => update("content", { ...settings.content, disclaimer: v })} rows={4} />
            <Field label="Contact email" value={settings.content.contactEmail} onChange={(v) => update("content", { ...settings.content, contactEmail: v })} />
          </TabsContent>

          <TabsContent value="features" className="space-y-3 pt-4">
            <Toggle label="Resume history" value={settings.features.resumeHistory} onChange={(v) => update("features", { ...settings.features, resumeHistory: v })} />
            <Toggle label="Auto-save drafts" value={settings.features.autoSave} onChange={(v) => update("features", { ...settings.features, autoSave: v })} />
            <Toggle label="Feedback system" value={settings.features.feedback} onChange={(v) => update("features", { ...settings.features, feedback: v })} />
          </TabsContent>

          <TabsContent value="announce" className="space-y-3 pt-4">
            <Toggle label="Show announcement banner" value={settings.announcement.enabled} onChange={(v) => update("announcement", { ...settings.announcement, enabled: v })} />
            <FieldArea label="Announcement message" value={settings.announcement.message} onChange={(v) => update("announcement", { ...settings.announcement, message: v })} />
          </TabsContent>
        </Tabs>
      </main>

      <Dialog open={!!viewing} onOpenChange={(v) => { if (!v) { setViewing(null); setRejectReason(""); } }}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Payment Request</DialogTitle>
            <DialogDescription>Verify the transaction before approving.</DialogDescription>
          </DialogHeader>
          {viewing && (
            <div className="space-y-2 text-sm">
              <Row k="Name" v={viewing.full_name} />
              <Row k="Email" v={viewing.email} />
              <Row k="Transaction ID" v={viewing.transaction_id} mono />
              <Row k="UPI" v={viewing.upi_id ?? "—"} />
              <Row k="Amount" v={`${viewing.amount}`} />
              <Row k="Resume" v={viewing.resume_name || viewing.resume_id || "—"} />
              <Row k="Submitted" v={new Date(viewing.created_at).toLocaleString()} />
              <Row k="Status" v={viewing.status} />
              {viewing.screenshot_url && (
                <a href={viewing.screenshot_url} target="_blank" rel="noreferrer">
                  <img src={viewing.screenshot_url} alt="Screenshot" className="mt-2 max-h-64 rounded border object-contain" />
                </a>
              )}
              {viewing.status === "pending" && (
                <div className="pt-2">
                  <Label>Rejection reason (only if rejecting)</Label>
                  <Textarea value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} rows={2} placeholder="e.g. Invalid UTR" />
                </div>
              )}
            </div>
          )}
          <DialogFooter>
            {viewing?.status === "pending" && (
              <>
                <Button variant="destructive" disabled={acting} onClick={() => decide(viewing!.id, "rejected", rejectReason || "Not specified")}>
                  <XCircle className="mr-1 h-4 w-4" />Reject
                </Button>
                <Button disabled={acting} onClick={() => decide(viewing!.id, "approved")}>
                  <CheckCircle2 className="mr-1 h-4 w-4" />Approve
                </Button>
              </>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Row({ k, v, mono }: { k: string; v: string; mono?: boolean }) {
  return (
    <div className="flex justify-between gap-3 border-b py-1">
      <span className="text-muted-foreground">{k}</span>
      <span className={mono ? "font-mono text-xs" : ""}>{v}</span>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <Card>
      <CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground">{label}</CardTitle></CardHeader>
      <CardContent><p className="text-3xl font-bold">{value}</p></CardContent>
    </Card>
  );
}

function Field({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string }) {
  return <div><Label>{label}</Label><Input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} /></div>;
}
function FieldArea({ label, value, onChange, rows = 3 }: { label: string; value: string; onChange: (v: string) => void; rows?: number }) {
  return <div><Label>{label}</Label><Textarea value={value} onChange={(e) => onChange(e.target.value)} rows={rows} /></div>;
}
function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between rounded-lg border p-3">
      <Label>{label}</Label>
      <Switch checked={value} onCheckedChange={onChange} />
    </div>
  );
}
