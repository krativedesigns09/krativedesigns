import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ThemeToggle } from "@/components/ThemeToggle";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { useSiteSettings } from "@/components/SiteSettingsProvider";
import { defaultSettings, type SiteSettings } from "@/lib/site-settings";
import { toast } from "sonner";
import {
  ArrowLeft, Save, Loader2, CheckCircle2, XCircle, Eye, Search,
  LayoutDashboard, CreditCard, Inbox, Users as UsersIcon, Palette, Heart, Megaphone, Search as SearchIcon, FileText as FileTextIcon, ToggleRight, Bell, Upload, Image as ImageIcon, X,
} from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => ({ meta: [{ title: "Admin — Resume Builder Pro" }, { name: "robots", content: "noindex" }] }),
  component: AdminPage,
});

interface Stats { users: number; resumes: number; downloads: number; admins: number; pending: number }
interface PaymentReq {
  id: string; user_id: string; resume_id: string | null; resume_name: string | null;
  full_name: string; email: string; phone: string | null; transaction_id: string | null;
  upi_id: string | null; amount: number; screenshot_url: string | null; notes: string | null;
  status: string; reject_reason: string | null; created_at: string;
}
interface AdminUser {
  id: string; email: string; full_name: string; created_at: string;
  provider: string | null; last_login_at: string | null; login_count: number;
}

type TabKey = "overview" | "requests" | "payment" | "users" | "brand" | "donation" | "ads" | "seo" | "content" | "features" | "announce";

const NAV: { key: TabKey; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { key: "overview", label: "Overview", icon: LayoutDashboard },
  { key: "requests", label: "Payment Requests", icon: Inbox },
  { key: "payment", label: "Payment Settings", icon: CreditCard },
  { key: "users", label: "Users", icon: UsersIcon },
  { key: "brand", label: "Branding", icon: Palette },
  { key: "donation", label: "Donation", icon: Heart },
  { key: "ads", label: "AdSense", icon: Megaphone },
  { key: "seo", label: "SEO", icon: SearchIcon },
  { key: "content", label: "Content", icon: FileTextIcon },
  { key: "features", label: "Features", icon: ToggleRight },
  { key: "announce", label: "Announce", icon: Bell },
];

function AdminPage() {
  const { isAdmin, loading: authLoading, user } = useAuth();
  const { settings: live, refresh } = useSiteSettings();
  const navigate = useNavigate();
  const [settings, setSettings] = useState<SiteSettings>(defaultSettings);
  const [saving, setSaving] = useState(false);
  const [tab, setTab] = useState<TabKey>("overview");
  const [stats, setStats] = useState<Stats>({ users: 0, resumes: 0, downloads: 0, admins: 0, pending: 0 });
  const [usersList, setUsersList] = useState<AdminUser[]>([]);
  const [requests, setRequests] = useState<PaymentReq[]>([]);
  const [reqFilter, setReqFilter] = useState<"pending" | "approved" | "rejected" | "all">("pending");
  const [reqSearch, setReqSearch] = useState("");
  const [viewing, setViewing] = useState<PaymentReq | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [acting, setActing] = useState(false);
  const [qrUploading, setQrUploading] = useState(false);
  const qrInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { setSettings(live); }, [live]);
  useEffect(() => { if (!authLoading && !isAdmin) navigate({ to: "/dashboard" }); }, [isAdmin, authLoading, navigate]);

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
        supabase.from("profiles").select("id,email,full_name,created_at,provider,last_login_at,login_count").order("created_at", { ascending: false }).limit(100),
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
    setViewing(null); setRejectReason(""); loadRequests();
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

  const uploadQr = async (file: File | null) => {
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) return toast.error("Max 2MB");
    setQrUploading(true);
    try {
      const ext = file.name.split(".").pop()?.toLowerCase() || "png";
      const path = `qr/payment-qr-${Date.now()}.${ext}`;
      const { error: upErr } = await supabase.storage.from("payment-assets").upload(path, file, { upsert: true });
      if (upErr) throw upErr;
      const { data: signed } = await supabase.storage.from("payment-assets").createSignedUrl(path, 60 * 60 * 24 * 365 * 5);
      update("payment", { ...settings.payment, qrImageUrl: signed?.signedUrl ?? path });
      toast.success("QR uploaded — remember to Save");
    } catch (e) {
      const msg = e instanceof Error ? e.message : "Upload failed";
      toast.error(msg);
    } finally {
      setQrUploading(false);
    }
  };

  const filteredRequests = useMemo(() => {
    const q = reqSearch.trim().toLowerCase();
    if (!q) return requests;
    // Privacy: search only payment-related fields. Never resume content/name.
    return requests.filter((r) =>
      [r.full_name, r.email, r.transaction_id ?? "", r.upi_id ?? ""].some((v) => v.toLowerCase().includes(q)),
    );
  }, [requests, reqSearch]);

  if (authLoading || !isAdmin) return <div className="grid min-h-dvh place-items-center text-muted-foreground">Loading…</div>;

  return (
    <div className="min-h-dvh bg-background">
      <header className="sticky top-0 z-30 border-b bg-background/80 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-2 px-3 sm:px-4">
          <div className="flex min-w-0 items-center gap-2">
            <Button asChild variant="ghost" size="sm" className="px-2"><Link to="/dashboard"><ArrowLeft className="h-4 w-4" /></Link></Button>
            <h1 className="truncate text-sm font-semibold sm:text-base">Admin</h1>
            {stats.pending > 0 && (
              <Badge variant="destructive" className="h-5 shrink-0 gap-1 px-1.5">
                <Bell className="h-3 w-3" />{stats.pending}
              </Badge>
            )}
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <ThemeToggle />
            <Button size="sm" onClick={save} disabled={saving}>
              {saving ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Save className="mr-1.5 h-4 w-4" />}
              <span className="hidden sm:inline">Save changes</span>
              <span className="sm:hidden">Save</span>
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-7xl gap-4 px-3 py-4 sm:px-4 sm:py-6 lg:grid-cols-[240px_minmax(0,1fr)] lg:gap-6">
        {/* Sidebar */}
        <aside className="lg:sticky lg:top-20 lg:self-start">
          <nav className="flex flex-row overflow-x-auto rounded-xl border bg-card p-2 lg:flex-col lg:gap-1 lg:overflow-visible">
            {NAV.map(({ key, label, icon: Icon }) => (
              <button
                key={key}
                onClick={() => setTab(key)}
                className={cn(
                  "flex items-center gap-2 whitespace-nowrap rounded-lg px-3 py-2 text-sm transition",
                  tab === key ? "bg-primary text-primary-foreground" : "hover:bg-accent",
                )}
              >
                <Icon className="h-4 w-4" />
                <span>{label}</span>
                {key === "requests" && stats.pending > 0 && (
                  <Badge variant="destructive" className="ml-auto h-5 px-1.5">{stats.pending}</Badge>
                )}
              </button>
            ))}
          </nav>
        </aside>

        {/* Content */}
        <div className="min-w-0 space-y-4">
          {tab === "overview" && (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
              <Stat label="Total Users" value={stats.users} />
              <Stat label="Resumes Created" value={stats.resumes} />
              <Stat label="Total Downloads" value={stats.downloads} />
              <Stat label="Admins" value={stats.admins} />
              <Stat label="Pending Payments" value={stats.pending} />
            </div>
          )}

          {tab === "requests" && (
            <SectionCard title="Payment Requests" desc="Review user payment submissions. Search and filter to find specific entries.">
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="absolute left-2 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input className="pl-8" placeholder="Search by name, UPI, UTR, email…" value={reqSearch} onChange={(e) => setReqSearch(e.target.value)} />
                </div>
                {(["pending", "approved", "rejected", "all"] as const).map((f) => (
                  <Button key={f} size="sm" variant={reqFilter === f ? "default" : "outline"} onClick={() => setReqFilter(f)}>
                    {f}
                  </Button>
                ))}
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                {filteredRequests.map((r) => (
                  <Card key={r.id} className="overflow-hidden">
                    <CardContent className="space-y-2 p-4 text-sm">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate font-semibold">{r.full_name}</p>
                          <p className="truncate text-xs text-muted-foreground">{r.email}{r.phone ? ` · ${r.phone}` : ""}</p>
                        </div>
                        <Badge variant={r.status === "approved" ? "default" : r.status === "rejected" ? "destructive" : "secondary"}>{r.status}</Badge>
                      </div>
                      <div className="space-y-0.5 text-xs text-muted-foreground">
                        <p>UPI: <span className="font-mono text-foreground">{r.upi_id || "—"}</span></p>
                        <p>UTR: <span className="font-mono text-foreground">{r.transaction_id || "—"}</span></p>
                        <p>₹{r.amount} · {new Date(r.created_at).toLocaleString()}</p>
                        <p className="truncate text-[11px] text-muted-foreground">Resume ID: <span className="font-mono">{r.resume_id?.slice(0, 8) || "—"}</span></p>
                      </div>
                      {r.screenshot_url && (
                        <img src={r.screenshot_url} alt="screenshot" className="h-24 w-full rounded border object-cover" />
                      )}
                      <Button size="sm" variant="outline" className="w-full" onClick={() => setViewing(r)}>
                        <Eye className="mr-1 h-3.5 w-3.5" />Review
                      </Button>
                    </CardContent>
                  </Card>
                ))}
                {filteredRequests.length === 0 && (
                  <p className="col-span-full p-6 text-center text-sm text-muted-foreground">No requests.</p>
                )}
              </div>
            </SectionCard>
          )}

          {tab === "payment" && (
            <SectionCard title="Payment Settings" desc="Configure the paywall, UPI ID, QR code and instructions.">
              <Toggle label="Payment System (require payment before download)" value={settings.payment.enabled} onChange={(v) => update("payment", { ...settings.payment, enabled: v })} />
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <Label>Amount</Label>
                  <Input type="number" value={settings.payment.amount} onChange={(e) => update("payment", { ...settings.payment, amount: Number(e.target.value) })} />
                </div>
                <Field label="Currency" value={settings.payment.currency} onChange={(v) => update("payment", { ...settings.payment, currency: v })} />
              </div>
              <Field label="UPI Pay Link (recommended — prefilled amount)" value={settings.payment.upiLink} onChange={(v) => update("payment", { ...settings.payment, upiLink: v })} placeholder="upi://pay?pa=you@upi&pn=Brand&am=49&cu=INR" />
              <Field label="UPI ID (fallback if no link)" value={settings.payment.upiId} onChange={(v) => update("payment", { ...settings.payment, upiId: v })} placeholder="yourname@upi" />

              <div className="space-y-2">
                <Label>QR Code Image</Label>
                {settings.payment.qrImageUrl ? (
                  <div className="relative inline-block rounded-lg border bg-muted/30 p-3">
                    <img src={settings.payment.qrImageUrl} alt="QR" className="h-40 w-40 object-contain" />
                    <button
                      type="button"
                      onClick={() => update("payment", { ...settings.payment, qrImageUrl: "" })}
                      className="absolute -right-2 -top-2 grid h-6 w-6 place-items-center rounded-full bg-destructive text-destructive-foreground shadow"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ) : (
                  <div
                    onClick={() => qrInputRef.current?.click()}
                    className="flex cursor-pointer flex-col items-center gap-2 rounded-lg border-2 border-dashed border-muted-foreground/30 p-6 text-center text-muted-foreground hover:border-primary/50"
                  >
                    <ImageIcon className="h-8 w-8" />
                    <p className="text-sm font-medium">{qrUploading ? "Uploading…" : "Click to upload QR (PNG/JPG, max 2MB)"}</p>
                  </div>
                )}
                <input ref={qrInputRef} type="file" accept="image/*" className="hidden" onChange={(e) => uploadQr(e.target.files?.[0] ?? null)} />
                <p className="text-xs text-muted-foreground">Customers will scan this QR on the payment page.</p>
              </div>

              <FieldArea label="Payment instructions" value={settings.payment.instructions} onChange={(v) => update("payment", { ...settings.payment, instructions: v })} rows={4} />
              <FieldArea label="Help contact note" value={settings.payment.contactNote} onChange={(v) => update("payment", { ...settings.payment, contactNote: v })} rows={2} />
            </SectionCard>
          )}

          {tab === "users" && (
            <SectionCard title={`Users (${usersList.length})`} desc="Registered users — auth method, sign-in activity.">
              <div className="grid gap-2 sm:grid-cols-2">
                {usersList.map((u) => (
                  <div key={u.id} className="rounded-lg border p-3 text-sm">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate font-medium">{u.full_name || "(no name)"}</p>
                        <p className="truncate text-xs text-muted-foreground">{u.email}</p>
                      </div>
                      <Badge variant="outline" className="shrink-0 text-[10px] capitalize">{u.provider || "email"}</Badge>
                    </div>
                    <div className="mt-2 grid grid-cols-2 gap-1 text-[11px] text-muted-foreground">
                      <span>Joined: {new Date(u.created_at).toLocaleDateString()}</span>
                      <span>Logins: {u.login_count ?? 0}</span>
                      <span className="col-span-2">
                        Last seen: {u.last_login_at ? new Date(u.last_login_at).toLocaleString() : "—"}
                      </span>
                    </div>
                  </div>
                ))}
                {usersList.length === 0 && <p className="col-span-full p-6 text-center text-sm text-muted-foreground">No users yet.</p>}
              </div>
            </SectionCard>
          )}

          {tab === "brand" && (
            <SectionCard title="Branding" desc="Site name and tagline used across the app.">
              <Field label="Brand name" value={settings.brand.name} onChange={(v) => update("brand", { ...settings.brand, name: v })} />
              <Field label="Tagline" value={settings.brand.tagline} onChange={(v) => update("brand", { ...settings.brand, tagline: v })} />
            </SectionCard>
          )}

          {tab === "donation" && (
            <SectionCard title="Donation Popup" desc="Optional post-download support prompt.">
              <Toggle label="Show donation popup after download" value={settings.donation.enabled} onChange={(v) => update("donation", { ...settings.donation, enabled: v })} />
              <Field label="Popup title" value={settings.donation.title} onChange={(v) => update("donation", { ...settings.donation, title: v })} />
              <FieldArea label="Popup message" value={settings.donation.message} onChange={(v) => update("donation", { ...settings.donation, message: v })} />
              <Field label="Support button text" value={settings.donation.buttonText} onChange={(v) => update("donation", { ...settings.donation, buttonText: v })} />
              <Field label="Dismiss button text" value={settings.donation.dismissText} onChange={(v) => update("donation", { ...settings.donation, dismissText: v })} />
              <Field label="Paytm payment URL" value={settings.donation.paytmUrl} onChange={(v) => update("donation", { ...settings.donation, paytmUrl: v })} />
              <Field label="Donation UPI ID" value={settings.donation.upiId} onChange={(v) => update("donation", { ...settings.donation, upiId: v })} />
              <Field label="Donation QR URL" value={settings.donation.qrImageUrl} onChange={(v) => update("donation", { ...settings.donation, qrImageUrl: v })} />
            </SectionCard>
          )}

          {tab === "ads" && (
            <SectionCard title="AdSense" desc="Ad publisher ID and per-area toggles.">
              <Field label="AdSense Publisher ID" value={settings.ads.publisherId} onChange={(v) => update("ads", { ...settings.ads, publisherId: v })} placeholder="ca-pub-XXXXXXXX" />
              <FieldArea label="Auto Ads code (script tag)" value={settings.ads.autoAdsCode} onChange={(v) => update("ads", { ...settings.ads, autoAdsCode: v })} />
              <Toggle label="Homepage ads" value={settings.ads.homepageEnabled} onChange={(v) => update("ads", { ...settings.ads, homepageEnabled: v })} />
              <Toggle label="Resume page ads" value={settings.ads.resumeEnabled} onChange={(v) => update("ads", { ...settings.ads, resumeEnabled: v })} />
              <Toggle label="Footer ads" value={settings.ads.footerEnabled} onChange={(v) => update("ads", { ...settings.ads, footerEnabled: v })} />
              <Toggle label="Show on mobile" value={settings.ads.mobileEnabled} onChange={(v) => update("ads", { ...settings.ads, mobileEnabled: v })} />
              <Toggle label="Show on desktop" value={settings.ads.desktopEnabled} onChange={(v) => update("ads", { ...settings.ads, desktopEnabled: v })} />
            </SectionCard>
          )}

          {tab === "seo" && (
            <SectionCard title="SEO" desc="Meta tags and analytics.">
              <Field label="Site title" value={settings.seo.title} onChange={(v) => update("seo", { ...settings.seo, title: v })} />
              <FieldArea label="Meta description" value={settings.seo.description} onChange={(v) => update("seo", { ...settings.seo, description: v })} />
              <Field label="Keywords (comma-separated)" value={settings.seo.keywords} onChange={(v) => update("seo", { ...settings.seo, keywords: v })} />
              <Field label="Google Analytics ID" value={settings.analytics.googleAnalyticsId} onChange={(v) => update("analytics", { googleAnalyticsId: v })} placeholder="G-XXXXXXXX" />
            </SectionCard>
          )}

          {tab === "content" && (
            <SectionCard title="Content Pages" desc="Editable legal and informational pages.">
              <FieldArea label="About page" value={settings.content.about} onChange={(v) => update("content", { ...settings.content, about: v })} rows={5} />
              <FieldArea label="Privacy policy" value={settings.content.privacy} onChange={(v) => update("content", { ...settings.content, privacy: v })} rows={8} />
              <FieldArea label="Terms of service" value={settings.content.terms} onChange={(v) => update("content", { ...settings.content, terms: v })} rows={8} />
              <FieldArea label="Disclaimer" value={settings.content.disclaimer} onChange={(v) => update("content", { ...settings.content, disclaimer: v })} rows={4} />
              <Field label="Contact email" value={settings.content.contactEmail} onChange={(v) => update("content", { ...settings.content, contactEmail: v })} />
            </SectionCard>
          )}

          {tab === "features" && (
            <SectionCard title="Feature Toggles" desc="Enable or disable optional features.">
              <Toggle label="Resume history" value={settings.features.resumeHistory} onChange={(v) => update("features", { ...settings.features, resumeHistory: v })} />
              <Toggle label="Auto-save drafts" value={settings.features.autoSave} onChange={(v) => update("features", { ...settings.features, autoSave: v })} />
              <Toggle label="Feedback system" value={settings.features.feedback} onChange={(v) => update("features", { ...settings.features, feedback: v })} />
            </SectionCard>
          )}

          {tab === "announce" && (
            <SectionCard title="Announcement Banner" desc="Site-wide notice shown to all visitors.">
              <Toggle label="Show announcement banner" value={settings.announcement.enabled} onChange={(v) => update("announcement", { ...settings.announcement, enabled: v })} />
              <FieldArea label="Announcement message" value={settings.announcement.message} onChange={(v) => update("announcement", { ...settings.announcement, message: v })} />
            </SectionCard>
          )}
        </div>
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
              {viewing.phone && <Row k="Phone" v={viewing.phone} />}
              <Row k="UPI ID" v={viewing.upi_id ?? "—"} />
              <Row k="Transaction ID" v={viewing.transaction_id ?? "—"} mono />
              <Row k="Amount" v={`₹${viewing.amount}`} />
              <Row k="Resume ID" v={viewing.resume_id?.slice(0, 12) || "—"} mono />
              <Row k="Submitted" v={new Date(viewing.created_at).toLocaleString()} />
              <Row k="Status" v={viewing.status} />
              {viewing.notes && <div className="rounded border bg-muted/30 p-2 text-xs"><strong>Notes:</strong> {viewing.notes}</div>}
              {viewing.screenshot_url && (
                <a href={viewing.screenshot_url} target="_blank" rel="noreferrer">
                  <img src={viewing.screenshot_url} alt="Screenshot" className="mt-2 max-h-64 w-full rounded border object-contain" />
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

function SectionCard({ title, desc, children }: { title: string; desc?: string; children: React.ReactNode }) {
  return (
    <Card className="rounded-2xl">
      <CardHeader className="pb-3">
        <CardTitle className="text-base">{title}</CardTitle>
        {desc && <p className="text-xs text-muted-foreground">{desc}</p>}
      </CardHeader>
      <CardContent className="space-y-3">{children}</CardContent>
    </Card>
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
    <Card className="rounded-2xl">
      <CardHeader className="pb-2"><CardTitle className="text-sm font-medium text-muted-foreground">{label}</CardTitle></CardHeader>
      <CardContent><p className="text-3xl font-bold">{value}</p></CardContent>
    </Card>
  );
}

function Field({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string }) {
  return <div className="space-y-1"><Label>{label}</Label><Input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} /></div>;
}
function FieldArea({ label, value, onChange, rows = 3 }: { label: string; value: string; onChange: (v: string) => void; rows?: number }) {
  return <div className="space-y-1"><Label>{label}</Label><Textarea value={value} onChange={(e) => onChange(e.target.value)} rows={rows} /></div>;
}
function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border p-3">
      <Label className="min-w-0 flex-1 cursor-pointer text-sm leading-snug">{label}</Label>
      <Switch checked={value} onCheckedChange={onChange} className="shrink-0" />
    </div>
  );
}
