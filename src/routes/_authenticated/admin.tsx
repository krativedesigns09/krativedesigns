import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ThemeToggle } from "@/components/ThemeToggle";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { useSiteSettings } from "@/components/SiteSettingsProvider";
import { defaultSettings, type SiteSettings } from "@/lib/site-settings";
import { toast } from "sonner";
import {
  ArrowLeft, Save, Loader2, CheckCircle2, XCircle, Eye, Search,
  LayoutDashboard, CreditCard, Inbox, Users as UsersIcon, Palette, Heart,
  Megaphone, Search as SearchIcon, FileText as FileTextIcon, ToggleRight,
  Bell, Image as ImageIcon, X, Plus, Trash2, Edit, ExternalLink,
  HelpCircle, BookOpen, ChevronDown,
} from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { Checkbox } from "@/components/ui/checkbox";
import { LOCATION_OPTIONS, parseLocations, serializeLocations } from "@/lib/content-locations";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => ({
    meta: [
      { title: "Admin — Resume Builder Pro" },
      { name: "description", content: "Manage Krative site content and account settings." },
      { property: "og:title", content: "Admin — Krative" },
      { property: "og:description", content: "Manage Krative site content and account settings." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AdminPage,
});

// ─── Types ────────────────────────────────────────────────────────────────────

interface Stats {
  users: number; resumes: number; downloads: number; admins: number; pending: number;
}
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
interface ResourceCategory {
  id: string; name: string; slug: string; description: string; display_order: number;
}
interface Resource {
  id: string; title: string; slug: string; excerpt: string; content: string;
  category_id: string | null; status: string; published_at: string | null;
  meta_title: string; meta_description: string; created_at: string; updated_at: string;
  builder_context?: string | null;
  resource_categories?: { name: string; slug: string } | null;
}
interface Faq {
  id: string; question: string; answer: string; category: string;
  page_context: string; display_order: number; is_active: boolean;
}

type TabKey =
  | "overview" | "requests" | "payment" | "users" | "brand"
  | "donation" | "ads" | "seo" | "content" | "features" | "announce"
  | "resources" | "faqs";

const NAV: { key: TabKey; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { key: "overview",  label: "Overview",         icon: LayoutDashboard },
  { key: "requests",  label: "Payment Requests", icon: Inbox },
  { key: "payment",   label: "Payment Settings", icon: CreditCard },
  { key: "users",     label: "Users",            icon: UsersIcon },
  { key: "brand",     label: "Branding",         icon: Palette },
  { key: "donation",  label: "Donation",         icon: Heart },
  { key: "ads",       label: "AdSense",          icon: Megaphone },
  { key: "seo",       label: "SEO & Org",        icon: SearchIcon },
  { key: "content",   label: "Content",          icon: FileTextIcon },
  { key: "features",  label: "Features",         icon: ToggleRight },
  { key: "announce",  label: "Announce",         icon: Bell },
  { key: "resources", label: "Resources",        icon: BookOpen },
  { key: "faqs",      label: "FAQs",             icon: HelpCircle },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

function slugify(str: string) {
  return str.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

const defaultResourceForm = {
  title: "", slug: "", excerpt: "", content: "",
  category_id: "", status: "draft", published_at: "",
  meta_title: "", meta_description: "", builder_context: "",
};
const defaultCategoryForm = { name: "", slug: "", description: "" };
const defaultFaqForm = {
  question: "", answer: "", category: "General",
  page_context: "homepage", display_order: 0, is_active: true,
};

// ─── Mobile nav select ────────────────────────────────────────────────────────
// On mobile (<lg), we render a native <select> instead of 13 horizontal tabs.
// This avoids all horizontal overflow — native select is always viewport-width.
function MobileNavSelect({
  tab, setTab, pendingCount,
}: {
  tab: TabKey;
  setTab: (t: TabKey) => void;
  pendingCount: number;
}) {
  const current = NAV.find((n) => n.key === tab)!;
  const Icon = current.icon;
  return (
    <div className="relative lg:hidden">
      <div className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2">
        <Icon className="h-4 w-4 text-muted-foreground" />
      </div>
      <select
        value={tab}
        onChange={(e) => setTab(e.target.value as TabKey)}
        className="w-full appearance-none rounded-xl border bg-card py-3 pl-9 pr-10 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-ring"
        aria-label="Navigation section"
      >
        {NAV.map(({ key, label }) => (
          <option key={key} value={key}>
            {label}{key === "requests" && pendingCount > 0 ? ` (${pendingCount})` : ""}
          </option>
        ))}
      </select>
      <div className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2">
        <ChevronDown className="h-4 w-4 text-muted-foreground" />
      </div>
    </div>
  );
}

// ─── Admin page ───────────────────────────────────────────────────────────────

function AdminPage() {
  const { isAdmin, loading: authLoading, user } = useAuth();
  const { settings: live, refresh } = useSiteSettings();
  const navigate = useNavigate();
  const [settings, setSettings] = useState<SiteSettings>(defaultSettings);
  const [saving, setSaving] = useState(false);
  const [tab, setTab] = useState<TabKey>("overview");

  // stats & users
  const [stats, setStats] = useState<Stats>({ users: 0, resumes: 0, downloads: 0, admins: 0, pending: 0 });
  const [usersList, setUsersList] = useState<AdminUser[]>([]);

  // payment requests
  const [requests, setRequests] = useState<PaymentReq[]>([]);
  const [reqFilter, setReqFilter] = useState<"pending" | "approved" | "rejected" | "all">("pending");
  const [reqSearch, setReqSearch] = useState("");
  const [viewing, setViewing] = useState<PaymentReq | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [acting, setActing] = useState(false);
  const [qrUploading, setQrUploading] = useState(false);
  const qrInputRef = useRef<HTMLInputElement>(null);
  const [donationQrUploading, setDonationQrUploading] = useState(false);
  const donationQrInputRef = useRef<HTMLInputElement>(null);

  // resources
  const [resourcesList, setResourcesList] = useState<Resource[]>([]);
  const [categoriesList, setCategoriesList] = useState<ResourceCategory[]>([]);
  const [resourcesLoading, setResourcesLoading] = useState(false);
  const [resourceDialog, setResourceDialog] = useState(false);
  const [editingResource, setEditingResource] = useState<Resource | null>(null);
  const [resourceForm, setResourceForm] = useState({ ...defaultResourceForm });
  const [categoryDialog, setCategoryDialog] = useState(false);
  const [editingCategory, setEditingCategory] = useState<ResourceCategory | null>(null);
  const [categoryForm, setCategoryForm] = useState({ ...defaultCategoryForm });

  // faqs
  const [faqsList, setFaqsList] = useState<Faq[]>([]);
  const [faqsLoading, setFaqsLoading] = useState(false);
  const [faqDialog, setFaqDialog] = useState(false);
  const [editingFaq, setEditingFaq] = useState<Faq | null>(null);
  const [faqForm, setFaqForm] = useState({ ...defaultFaqForm });

  useEffect(() => { setSettings(live); }, [live]);
  useEffect(() => {
    if (!authLoading && !isAdmin) navigate({ to: "/dashboard" });
  }, [isAdmin, authLoading, navigate]);

  // load payment requests
  const loadRequests = async () => {
    let q = supabase.from("payment_requests").select("*").order("created_at", { ascending: false });
    if (reqFilter !== "all") q = q.eq("status", reqFilter);
    const { data } = await q;
    setRequests((data ?? []) as PaymentReq[]);
  };

  // load resources & categories
  const loadResources = async () => {
    setResourcesLoading(true);
    const [{ data: r }, { data: c }] = await Promise.all([
      supabase.from("resources").select("*, resource_categories(name, slug)").order("updated_at", { ascending: false }),
      supabase.from("resource_categories").select("*").order("display_order", { ascending: true }),
    ]);
    setResourcesList((r ?? []) as Resource[]);
    setCategoriesList((c ?? []) as ResourceCategory[]);
    setResourcesLoading(false);
  };

  // load FAQs
  const loadFaqs = async () => {
    setFaqsLoading(true);
    const { data } = await supabase.from("faqs").select("*").order("display_order", { ascending: true });
    setFaqsList((data ?? []) as Faq[]);
    setFaqsLoading(false);
  };

  // main stats load
  useEffect(() => {
    if (!isAdmin) return;
    (async () => {
      const [
        { count: u }, { count: r }, { data: dl }, { count: a }, { data: ul }, { count: p },
      ] = await Promise.all([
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

  // load resources or faqs when those tabs are opened
  useEffect(() => {
    if (!isAdmin) return;
    if (tab === "resources") loadResources();
    if (tab === "faqs") loadFaqs();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, isAdmin]);

  // ─── Payment actions ──────────────────────────────────────────────────────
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

  // ─── Save settings ────────────────────────────────────────────────────────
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

  // ─── QR upload ────────────────────────────────────────────────────────────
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
      toast.error(e instanceof Error ? e.message : "Upload failed");
    } finally { setQrUploading(false); }
  };

  const uploadDonationQr = async (file: File | null) => {
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) return toast.error("Max 2MB");
    if (!file.type.match(/^image\/(png|jpeg|webp)$/)) return toast.error("Use PNG, JPG or WebP");
    setDonationQrUploading(true);
    try {
      const ext = file.type === "image/jpeg" ? "jpg" : file.type.split("/")[1] || "png";
      const path = `qr/donation-qr-${Date.now()}.${ext}`;
      const { error: upErr } = await supabase.storage.from("payment-assets").upload(path, file, { upsert: true });
      if (upErr) throw upErr;
      const { data: signed } = await supabase.storage.from("payment-assets").createSignedUrl(path, 60 * 60 * 24 * 365 * 5);
      update("donation", { ...settings.donation, qrImageUrl: signed?.signedUrl ?? path });
      toast.success("Donation QR uploaded — remember to Save");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Upload failed");
    } finally { setDonationQrUploading(false); }
  };

  const filteredRequests = useMemo(() => {
    const q = reqSearch.trim().toLowerCase();
    if (!q) return requests;
    return requests.filter((r) =>
      [r.full_name, r.email, r.transaction_id ?? "", r.upi_id ?? ""].some((v) => v.toLowerCase().includes(q)),
    );
  }, [requests, reqSearch]);

  // ─── Resource CRUD ────────────────────────────────────────────────────────
  const openNewResource = () => {
    setEditingResource(null);
    setResourceForm({ ...defaultResourceForm });
    setResourceDialog(true);
  };
  const openEditResource = (r: Resource) => {
    setEditingResource(r);
    setResourceForm({
      title: r.title, slug: r.slug, excerpt: r.excerpt, content: r.content,
      category_id: r.category_id ?? "", status: r.status,
      published_at: r.published_at ? r.published_at.slice(0, 16) : "",
      meta_title: r.meta_title, meta_description: r.meta_description,
      builder_context: r.builder_context ?? "",
    });
    setResourceDialog(true);
  };
  const saveResource = async () => {
    if (!resourceForm.title.trim() || !resourceForm.slug.trim()) return toast.error("Title and slug are required");
    const payload = {
      title: resourceForm.title.trim(),
      slug: resourceForm.slug.trim(),
      excerpt: resourceForm.excerpt.trim(),
      content: resourceForm.content,
      category_id: resourceForm.category_id || null,
      status: resourceForm.status,
      published_at: resourceForm.status === "published"
        ? (resourceForm.published_at ? new Date(resourceForm.published_at).toISOString() : new Date().toISOString())
        : null,
      meta_title: resourceForm.meta_title.trim(),
      meta_description: resourceForm.meta_description.trim(),
      builder_context: resourceForm.builder_context || null,
      created_by: user?.id,
    };
    const { error } = editingResource
      ? await supabase.from("resources").update(payload).eq("id", editingResource.id)
      : await supabase.from("resources").insert(payload);
    if (error) return toast.error(error.message);
    toast.success(editingResource ? "Resource updated" : "Resource created");
    setResourceDialog(false);
    loadResources();
  };
  const deleteResource = async (id: string) => {
    if (!confirm("Delete this resource? This cannot be undone.")) return;
    const { error } = await supabase.from("resources").delete().eq("id", id);
    if (error) toast.error(error.message); else { toast.success("Deleted"); loadResources(); }
  };

  // ─── Category CRUD ────────────────────────────────────────────────────────
  const openNewCategory = () => { setEditingCategory(null); setCategoryForm({ ...defaultCategoryForm }); setCategoryDialog(true); };
  const openEditCategory = (c: ResourceCategory) => {
    setEditingCategory(c);
    setCategoryForm({ name: c.name, slug: c.slug, description: c.description });
    setCategoryDialog(true);
  };
  const saveCategory = async () => {
    if (!categoryForm.name.trim()) return toast.error("Name is required");
    const slug = categoryForm.slug.trim() || slugify(categoryForm.name);
    const payload = { name: categoryForm.name.trim(), slug, description: categoryForm.description.trim() };
    const { error } = editingCategory
      ? await supabase.from("resource_categories").update(payload).eq("id", editingCategory.id)
      : await supabase.from("resource_categories").insert(payload);
    if (error) return toast.error(error.message);
    toast.success(editingCategory ? "Category updated" : "Category created");
    setCategoryDialog(false);
    loadResources();
  };
  const deleteCategory = async (id: string) => {
    if (!confirm("Delete this category? Resources in it will become uncategorised.")) return;
    const { error } = await supabase.from("resource_categories").delete().eq("id", id);
    if (error) toast.error(error.message); else { toast.success("Deleted"); loadResources(); }
  };
// ─── FAQ CRUD ─────────────────────────────────────────────────────────────
  const openNewFaq = () => { setEditingFaq(null); setFaqForm({ ...defaultFaqForm }); setFaqDialog(true); };
  const openEditFaq = (f: Faq) => {
    setEditingFaq(f);
    setFaqForm({ question: f.question, answer: f.answer, category: f.category, page_context: f.page_context, display_order: f.display_order, is_active: f.is_active });
    setFaqDialog(true);
  };
  const saveFaq = async () => {
    if (!faqForm.question.trim() || !faqForm.answer.trim()) return toast.error("Question and answer are required");
    const payload = {
      question: faqForm.question.trim(), answer: faqForm.answer.trim(),
      category: faqForm.category.trim() || "General",
      page_context: faqForm.page_context,
      display_order: Number(faqForm.display_order) || 0,
      is_active: faqForm.is_active,
    };
    const { error } = editingFaq
      ? await supabase.from("faqs").update(payload).eq("id", editingFaq.id)
      : await supabase.from("faqs").insert(payload);
    if (error) return toast.error(error.message);
    toast.success(editingFaq ? "FAQ updated" : "FAQ created");
    setFaqDialog(false);
    loadFaqs();
  };
  const deleteFaq = async (id: string) => {
    if (!confirm("Delete this FAQ?")) return;
    const { error } = await supabase.from("faqs").delete().eq("id", id);
    if (error) toast.error(error.message); else { toast.success("Deleted"); loadFaqs(); }
  };

  if (authLoading || !isAdmin) {
    return <div className="grid min-h-dvh place-items-center text-muted-foreground">Loading…</div>;
  }

  return (
    <div className="min-h-dvh bg-background">
      {/* ── Header ── */}
      <header className="glass-panel sticky top-0 z-30 border-x-0 border-t-0">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-2 px-3 sm:px-4">
          <div className="flex min-w-0 items-center gap-2">
            <Button asChild variant="ghost" size="sm" className="shrink-0 px-2">
              <Link to="/dashboard"><ArrowLeft className="h-4 w-4" /></Link>
            </Button>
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

      {/*
        Layout strategy:
        - Mobile/tablet (<lg): stacked. Nav is a <select> dropdown (no overflow).
        - Desktop (lg+): side-by-side. Nav is a sticky sidebar list.
      */}
      <div className="mx-auto max-w-7xl px-3 py-4 sm:px-4 sm:py-6">
        {/* Mobile nav select — hidden on lg+ */}
        <div className="mb-4 lg:hidden">
          <MobileNavSelect tab={tab} setTab={setTab} pendingCount={stats.pending} />
        </div>

        <div className="lg:grid lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-6 xl:grid-cols-[240px_minmax(0,1fr)]">
          {/* Desktop sidebar — hidden below lg */}
          <aside className="hidden lg:block lg:sticky lg:top-20 lg:self-start">
            <nav className="flex flex-col gap-1 rounded-lg border border-border/70 bg-card/65 p-2">
              {NAV.map(({ key, label, icon: Icon }) => (
                <button
                  key={key}
                  onClick={() => setTab(key)}
                  className={cn(
                    "flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm transition-colors text-left",
                    tab === key
                      ? "bg-primary text-primary-foreground"
                      : "hover:bg-accent text-foreground",
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{label}</span>
                  {key === "requests" && stats.pending > 0 && (
                    <Badge variant="destructive" className="ml-auto h-5 shrink-0 px-1.5">{stats.pending}</Badge>
                  )}
                </button>
              ))}
            </nav>
          </aside>

          {/* ── Content area ── */}
          <div className="min-w-0 space-y-4">

            {/* Overview */}
            {tab === "overview" && (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-5">
                <Stat label="Total Users" value={stats.users} />
                <Stat label="Resumes Created" value={stats.resumes} />
                <Stat label="Total Downloads" value={stats.downloads} />
                <Stat label="Admins" value={stats.admins} />
                <Stat label="Pending Payments" value={stats.pending} />
              </div>
            )}

            {/* Payment Requests */}
            {tab === "requests" && (
              <SectionCard title="Payment Requests" desc="Review user payment submissions.">
                {/* Search + filter — stack on mobile, row on sm+ */}
                <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
                  <div className="relative w-full sm:flex-1">
                    <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      className="w-full pl-8"
                      placeholder="Search by name, UPI, UTR, email…"
                      value={reqSearch}
                      onChange={(e) => setReqSearch(e.target.value)}
                    />
                  </div>
                  {/* Filter buttons — wrap instead of overflow */}
                  <div className="flex flex-wrap gap-1.5">
                    {(["pending", "approved", "rejected", "all"] as const).map((f) => (
                      <Button
                        key={f}
                        size="sm"
                        variant={reqFilter === f ? "default" : "outline"}
                        onClick={() => setReqFilter(f)}
                        className="capitalize"
                      >
                        {f}
                      </Button>
                    ))}
                  </div>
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
                          <Badge variant={r.status === "approved" ? "default" : r.status === "rejected" ? "destructive" : "secondary"} className="shrink-0">
                            {r.status}
                          </Badge>
                        </div>
                        <div className="space-y-0.5 text-xs text-muted-foreground">
                          <p>UPI: <span className="font-mono text-foreground">{r.upi_id || "—"}</span></p>
                          <p>UTR: <span className="font-mono text-foreground">{r.transaction_id || "—"}</span></p>
                          <p>₹{r.amount} · {new Date(r.created_at).toLocaleString()}</p>
                          <p className="truncate text-[11px]">Resume ID: <span className="font-mono">{r.resume_id?.slice(0, 8) || "—"}</span></p>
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

            {/* Payment Settings */}
            {tab === "payment" && (
              <SectionCard title="Payment Settings" desc="Configure the paywall, UPI ID, QR code and instructions.">
                <Toggle label="Payment System (require payment before download)" value={settings.payment.enabled} onChange={(v) => update("payment", { ...settings.payment, enabled: v })} />
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <Label>Amount</Label>
                    <Input type="number" value={settings.payment.amount} onChange={(e) => update("payment", { ...settings.payment, amount: Number(e.target.value) })} />
                  </div>
                  <Field label="Currency" value={settings.payment.currency} onChange={(v) => update("payment", { ...settings.payment, currency: v })} />
                </div>
                <Field label="UPI Pay Link" value={settings.payment.upiLink} onChange={(v) => update("payment", { ...settings.payment, upiLink: v })} placeholder="upi://pay?pa=you@upi&pn=Brand&am=49&cu=INR" />
                <Field label="UPI ID (fallback)" value={settings.payment.upiId} onChange={(v) => update("payment", { ...settings.payment, upiId: v })} placeholder="yourname@upi" />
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
                      <p className="text-sm font-medium">{qrUploading ? "Uploading…" : "Tap to upload QR (PNG/JPG, max 2MB)"}</p>
                    </div>
                  )}
                  <input ref={qrInputRef} type="file" accept="image/*" className="hidden" onChange={(e) => uploadQr(e.target.files?.[0] ?? null)} />
                  <p className="text-xs text-muted-foreground">Customers will scan this QR on the payment page.</p>
                </div>
                <FieldArea label="Payment instructions" value={settings.payment.instructions} onChange={(v) => update("payment", { ...settings.payment, instructions: v })} rows={4} />
                <FieldArea label="Help contact note" value={settings.payment.contactNote} onChange={(v) => update("payment", { ...settings.payment, contactNote: v })} rows={2} />
              </SectionCard>
            )}

            {/* Users */}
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
                        <span className="col-span-2">Last seen: {u.last_login_at ? new Date(u.last_login_at).toLocaleString() : "—"}</span>
                      </div>
                    </div>
                  ))}
                  {usersList.length === 0 && <p className="col-span-full p-6 text-center text-sm text-muted-foreground">No users yet.</p>}
                </div>
              </SectionCard>
            )}

            {/* Branding */}
            {tab === "brand" && (
              <SectionCard title="Branding" desc="Site name and tagline used across the app.">
                <Field label="Brand name" value={settings.brand.name} onChange={(v) => update("brand", { ...settings.brand, name: v })} />
                <Field label="Tagline" value={settings.brand.tagline} onChange={(v) => update("brand", { ...settings.brand, tagline: v })} />
              </SectionCard>
            )}

            {/* Donation */}
            {tab === "donation" && (
              <SectionCard title="Donation Popup" desc="Optional post-download support prompt.">
                <Toggle label="Show donation popup after download" value={settings.donation.enabled} onChange={(v) => update("donation", { ...settings.donation, enabled: v })} />
                <Field label="Popup title" value={settings.donation.title} onChange={(v) => update("donation", { ...settings.donation, title: v })} />
                <FieldArea label="Popup message" value={settings.donation.message} onChange={(v) => update("donation", { ...settings.donation, message: v })} />
                <Field label="Support button text" value={settings.donation.buttonText} onChange={(v) => update("donation", { ...settings.donation, buttonText: v })} />
                <Field label="Dismiss button text" value={settings.donation.dismissText} onChange={(v) => update("donation", { ...settings.donation, dismissText: v })} />
                <Field label="Paytm payment URL" value={settings.donation.paytmUrl} onChange={(v) => update("donation", { ...settings.donation, paytmUrl: v })} />
                <Field label="Donation UPI ID" value={settings.donation.upiId} onChange={(v) => update("donation", { ...settings.donation, upiId: v })} />
                <div className="space-y-2">
                  <Label>Donation UPI QR image</Label>
                  {settings.donation.qrImageUrl ? (
                    <div className="flex flex-wrap items-end gap-3">
                      <div className="relative inline-block rounded-lg border bg-muted/30 p-3">
                        <img src={settings.donation.qrImageUrl} alt="Donation UPI QR code" className="h-40 w-40 object-contain" />
                        <button
                          type="button"
                          onClick={() => update("donation", { ...settings.donation, qrImageUrl: "" })}
                          className="absolute -right-2 -top-2 grid h-6 w-6 place-items-center rounded-full bg-destructive text-destructive-foreground shadow"
                          aria-label="Remove donation QR image"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                      <Button type="button" variant="outline" size="sm" onClick={() => donationQrInputRef.current?.click()} disabled={donationQrUploading}>
                        {donationQrUploading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <ImageIcon className="mr-2 h-4 w-4" />}
                        Replace image
                      </Button>
                    </div>
                  ) : (
                    <div
                      onClick={() => donationQrInputRef.current?.click()}
                      className="flex cursor-pointer flex-col items-center gap-2 rounded-lg border-2 border-dashed border-muted-foreground/30 p-6 text-center text-muted-foreground hover:border-primary/50"
                    >
                      <ImageIcon className="h-8 w-8" />
                      <p className="text-sm font-medium">{donationQrUploading ? "Uploading…" : "Upload donation QR (PNG/JPG/WebP, max 2MB)"}</p>
                    </div>
                  )}
                  <input ref={donationQrInputRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={(e) => uploadDonationQr(e.target.files?.[0] ?? null)} />
                  <p className="text-xs text-muted-foreground">This is an image for scanning, not a URL. It appears in the optional post-download support popup.</p>
                </div>
              </SectionCard>
            )}

            {/* AdSense */}
            {tab === "ads" && (
              <SectionCard title="AdSense" desc="Publisher ID, per-page toggles, and per-slot ad unit IDs.">
                <Field label="AdSense Publisher ID" value={settings.ads.publisherId} onChange={(v) => update("ads", { ...settings.ads, publisherId: v })} placeholder="ca-pub-XXXXXXXX" />
                <FieldArea label="Auto Ads code (script tag)" value={settings.ads.autoAdsCode} onChange={(v) => update("ads", { ...settings.ads, autoAdsCode: v })} />
                <p className="pt-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Page toggles</p>
                <Toggle label="Homepage ads" value={settings.ads.homepageEnabled} onChange={(v) => update("ads", { ...settings.ads, homepageEnabled: v })} />
                <Toggle label="Resume page ads" value={settings.ads.resumeEnabled} onChange={(v) => update("ads", { ...settings.ads, resumeEnabled: v })} />
                <Toggle label="Resources page ads" value={settings.ads.resourcesPageEnabled} onChange={(v) => update("ads", { ...settings.ads, resourcesPageEnabled: v })} />
                <Toggle label="FAQ page ads" value={settings.ads.faqPageEnabled} onChange={(v) => update("ads", { ...settings.ads, faqPageEnabled: v })} />
                <Toggle label="Footer ads" value={settings.ads.footerEnabled} onChange={(v) => update("ads", { ...settings.ads, footerEnabled: v })} />
                <p className="pt-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Device toggles</p>
                <Toggle label="Show on mobile" value={settings.ads.mobileEnabled} onChange={(v) => update("ads", { ...settings.ads, mobileEnabled: v })} />
                <Toggle label="Show on desktop" value={settings.ads.desktopEnabled} onChange={(v) => update("ads", { ...settings.ads, desktopEnabled: v })} />
                <p className="pt-1 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Ad unit IDs (optional — leave blank to let Auto Ads decide)</p>
                <Field label="Header / top ad unit" value={settings.ads.headerAdUnit} onChange={(v) => update("ads", { ...settings.ads, headerAdUnit: v })} placeholder="1234567890" />
                <Field label="In-content ad unit" value={settings.ads.inContentAdUnit} onChange={(v) => update("ads", { ...settings.ads, inContentAdUnit: v })} placeholder="1234567890" />
                <Field label="Footer ad unit" value={settings.ads.footerAdUnit} onChange={(v) => update("ads", { ...settings.ads, footerAdUnit: v })} placeholder="1234567890" />
              </SectionCard>
            )}

            {/* SEO */}
            {tab === "seo" && (
              <>
                <SectionCard title="SEO" desc="Meta tags, analytics ID, and canonical URL settings.">
                  <Field label="Site title" value={settings.seo.title} onChange={(v) => update("seo", { ...settings.seo, title: v })} />
                  <FieldArea label="Meta description" value={settings.seo.description} onChange={(v) => update("seo", { ...settings.seo, description: v })} />
                  <Field label="Keywords (comma-separated)" value={settings.seo.keywords} onChange={(v) => update("seo", { ...settings.seo, keywords: v })} />
                  <Field label="Site URL (for canonical links & schema)" value={settings.seo.siteUrl} onChange={(v) => update("seo", { ...settings.seo, siteUrl: v })} placeholder="https://yourdomain.com" />
                  <Field label="Default OG image URL" value={settings.seo.ogImage} onChange={(v) => update("seo", { ...settings.seo, ogImage: v })} placeholder="https://..." />
                  <Field label="Google Analytics ID" value={settings.analytics.googleAnalyticsId} onChange={(v) => update("analytics", { googleAnalyticsId: v })} placeholder="G-XXXXXXXX" />
                </SectionCard>
                <SectionCard title="Organisation" desc="Powers the schema.org Organisation structured data. Helps Google show your brand in search results.">
  <Field label="Organisation name" value={settings.organization.name} onChange={(v) => update("organization", { ...settings.organization, name: v })} />
                  <Field label="Organisation URL" value={settings.organization.url} onChange={(v) => update("organization", { ...settings.organization, url: v })} placeholder="https://yourdomain.com" />
                  <Field label="Logo URL (absolute)" value={settings.organization.logoUrl} onChange={(v) => update("organization", { ...settings.organization, logoUrl: v })} placeholder="https://yourdomain.com/logo.png" />
                  <Field label="Twitter handle (without @)" value={settings.organization.twitterHandle} onChange={(v) => update("organization", { ...settings.organization, twitterHandle: v })} placeholder="yourhandle" />
                  <Field label="Facebook page URL" value={settings.organization.facebookUrl} onChange={(v) => update("organization", { ...settings.organization, facebookUrl: v })} placeholder="https://facebook.com/..." />
                  <Field label="LinkedIn page URL" value={settings.organization.linkedinUrl} onChange={(v) => update("organization", { ...settings.organization, linkedinUrl: v })} placeholder="https://linkedin.com/company/..." />
                </SectionCard>
              </>
            )}

            {/* Content */}
            {tab === "content" && (
              <SectionCard title="Content Pages" desc="Editable legal and informational pages.">
                <FieldArea label="About page" value={settings.content.about} onChange={(v) => update("content", { ...settings.content, about: v })} rows={5} />
                <FieldArea label="Privacy policy" value={settings.content.privacy} onChange={(v) => update("content", { ...settings.content, privacy: v })} rows={8} />
                <FieldArea label="Terms of service" value={settings.content.terms} onChange={(v) => update("content", { ...settings.content, terms: v })} rows={8} />
                <FieldArea label="Disclaimer" value={settings.content.disclaimer} onChange={(v) => update("content", { ...settings.content, disclaimer: v })} rows={4} />
                <Field label="Contact email" value={settings.content.contactEmail} onChange={(v) => update("content", { ...settings.content, contactEmail: v })} />
              </SectionCard>
            )}

            {/* Features */}
            {tab === "features" && (
              <SectionCard title="Feature Toggles" desc="Enable or disable optional features.">
                <Toggle label="Resume history" value={settings.features.resumeHistory} onChange={(v) => update("features", { ...settings.features, resumeHistory: v })} />
                <Toggle label="Auto-save drafts" value={settings.features.autoSave} onChange={(v) => update("features", { ...settings.features, autoSave: v })} />
                <Toggle label="Feedback system" value={settings.features.feedback} onChange={(v) => update("features", { ...settings.features, feedback: v })} />
              </SectionCard>
            )}

            {/* Announcement */}
            {tab === "announce" && (
              <SectionCard title="Announcement Banner" desc="Site-wide notice shown to all visitors. Users can dismiss it per session.">
                <Toggle label="Show announcement banner" value={settings.announcement.enabled} onChange={(v) => update("announcement", { ...settings.announcement, enabled: v })} />
                <FieldArea label="Announcement message" value={settings.announcement.message} onChange={(v) => update("announcement", { ...settings.announcement, message: v })} />
              </SectionCard>
            )}

            {/* Resources */}
            {tab === "resources" && (
              <div className="space-y-4">
                <SectionCard title="Categories" desc="Organise resources into categories. Categories appear as filter tabs on the Resources page.">
                  <Button size="sm" onClick={openNewCategory}>
                    <Plus className="mr-1.5 h-4 w-4" />Add Category
                  </Button>
                  <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {categoriesList.map((c) => (
                      <div key={c.id} className="flex items-center justify-between gap-2 rounded-lg border p-3 text-sm">
                        <div className="min-w-0">
                          <p className="truncate font-medium">{c.name}</p>
                          <p className="truncate font-mono text-xs text-muted-foreground">{c.slug}</p>
                        </div>
                        <div className="flex shrink-0 gap-1">
                          <Button size="sm" variant="ghost" onClick={() => openEditCategory(c)}><Edit className="h-3.5 w-3.5" /></Button>
                          <Button size="sm" variant="ghost" onClick={() => deleteCategory(c.id)}><Trash2 className="h-3.5 w-3.5 text-destructive" /></Button>
                        </div>
                      </div>
                    ))}
                    {categoriesList.length === 0 && <p className="col-span-full text-sm text-muted-foreground">No categories yet.</p>}
                  </div>
                </SectionCard>

                <SectionCard title="Resources" desc="Create and manage knowledge base articles. Only 'Published' articles appear on the site.">
                  <Button size="sm" onClick={openNewResource}>
                    <Plus className="mr-1.5 h-4 w-4" />New Resource
                  </Button>
                  {resourcesLoading ? (
                    <p className="py-4 text-center text-sm text-muted-foreground">Loading…</p>
                  ) : resourcesList.length === 0 ? (
                    <p className="py-4 text-center text-sm text-muted-foreground">No resources yet. Create your first one above.</p>
                  ) : (
                    <div className="space-y-2">
                      {resourcesList.map((r) => (
                        <div key={r.id} className="flex items-center gap-3 rounded-lg border p-3 text-sm">
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="truncate font-medium">{r.title}</p>
                              <Badge variant={r.status === "published" ? "default" : "secondary"} className="shrink-0 text-[10px]">
                                {r.status}
                              </Badge>
                            </div>
                            <p className="truncate font-mono text-xs text-muted-foreground">/resources/{r.slug}</p>
                            {r.resource_categories && (
                              <Badge variant="outline" className="mt-1 text-[10px]">{r.resource_categories.name}</Badge>
                            )}
                          </div>
                          <div className="flex shrink-0 gap-1">
                            {r.status === "published" && (
                              <a href={`/resources/${r.slug}`} target="_blank" rel="noreferrer">
                                <Button size="sm" variant="ghost"><ExternalLink className="h-3.5 w-3.5" /></Button>
                              </a>
                            )}
                            <Button size="sm" variant="ghost" onClick={() => openEditResource(r)}><Edit className="h-3.5 w-3.5" /></Button>
                            <Button size="sm" variant="ghost" onClick={() => deleteResource(r.id)}><Trash2 className="h-3.5 w-3.5 text-destructive" /></Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </SectionCard>
              </div>
            )}

            {/* FAQs */}
            {tab === "faqs" && (
              <SectionCard title="FAQs" desc="Manage frequently asked questions. Set 'Page context' to control where each FAQ appears.">
                <div className="rounded-lg border bg-muted/20 p-3 text-xs text-muted-foreground space-y-1">
                  <p><strong>Page context values:</strong></p>
                  <ul className="ml-4 list-disc space-y-0.5">
                    <li><code>homepage</code> — homepage only</li>
                    <li><code>faq</code> — /faq page</li>
                    <li><code>resources</code> — /resources pages</li>
                    <li><code>sections_builder</code> — collapsible panel on the Pick Your Sections page</li>
                    <li><code>summary_builder</code> — collapsible panel on the Professional Summary form step</li>
                    <li><code>all</code> — everywhere</li>
                  </ul>
                </div>
                <Button size="sm" onClick={openNewFaq}>
                  <Plus className="mr-1.5 h-4 w-4" />Add FAQ
                </Button>
                {faqsLoading ? (
                  <p className="py-4 text-center text-sm text-muted-foreground">Loading…</p>
                ) : faqsList.length === 0 ? (
                  <p className="py-4 text-center text-sm text-muted-foreground">No FAQs yet. Add your first one above.</p>
                ) : (
                  <div className="space-y-2">
                    {faqsList.map((f) => (
                      <div key={f.id} className="flex items-start gap-3 rounded-lg border p-3 text-sm">
                        <div className="min-w-0 flex-1">
                          <p className="font-medium leading-snug">{f.question}</p>
                          <div className="mt-1 flex flex-wrap gap-1.5">
                            <Badge variant="outline" className="text-[10px]">{f.page_context}</Badge>
                            <Badge variant="secondary" className="text-[10px]">{f.category}</Badge>
                            {!f.is_active && <Badge variant="destructive" className="text-[10px]">Inactive</Badge>}
                            <span className="text-[10px] text-muted-foreground">Order: {f.display_order}</span>
                          </div>
                        </div>
                        <div className="flex shrink-0 gap-1">
                          <Button size="sm" variant="ghost" onClick={() => openEditFaq(f)}><Edit className="h-3.5 w-3.5" /></Button>
                          <Button size="sm" variant="ghost" onClick={() => deleteFaq(f.id)}><Trash2 className="h-3.5 w-3.5 text-destructive" /></Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </SectionCard>
            )}

          </div>{/* end content area */}
        </div>{/* end grid */}
      </div>{/* end outer container */}
{/* ── Payment review dialog ── */}
      <Dialog open={!!viewing} onOpenChange={(v) => { if (!v) { setViewing(null); setRejectReason(""); } }}>
        <DialogContent className="w-[calc(100vw-2rem)] max-w-lg">
          <DialogHeader>
            <DialogTitle>Payment Request</DialogTitle>
            <DialogDescription>Verify the transaction before approving.</DialogDescription>
          </DialogHeader>
          {viewing && (
            <div className="max-h-[60vh] space-y-2 overflow-y-auto text-sm">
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
          <DialogFooter className="flex-row justify-end gap-2">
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

      {/* ── Resource create/edit dialog ── */}
      <Dialog open={resourceDialog} onOpenChange={(v) => !v && setResourceDialog(false)}>
        <DialogContent className="w-[calc(100vw-2rem)] max-h-[90vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingResource ? "Edit Resource" : "New Resource"}</DialogTitle>
            <DialogDescription>Fill in the details below. Only 'Published' resources appear on the site.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label>Title *</Label>
                <Input
                  value={resourceForm.title}
                  onChange={(e) => {
                    const t = e.target.value;
                    setResourceForm((f) => ({
                      ...f, title: t,
                      slug: f.slug === slugify(f.title) || !f.slug ? slugify(t) : f.slug,
                    }));
                  }}
                  placeholder="How to write an ATS resume"
                />
              </div>
              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <Label>Slug *</Label>
                  <button className="text-xs text-primary hover:underline" type="button" onClick={() => setResourceForm((f) => ({ ...f, slug: slugify(f.title) }))}>Regenerate</button>
                </div>
                <Input
                  value={resourceForm.slug}
                  onChange={(e) => setResourceForm((f) => ({ ...f, slug: e.target.value }))}
                  placeholder="how-to-write-an-ats-resume"
                  className="font-mono text-xs"
                />
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label>Category</Label>
                <Select value={resourceForm.category_id} onValueChange={(v) => setResourceForm((f) => ({ ...f, category_id: v === "_none" ? "" : v }))}>
                  <SelectTrigger><SelectValue placeholder="No category" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="_none">No category</SelectItem>
                    {categoriesList.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Status</Label>
                <Select value={resourceForm.status} onValueChange={(v) => setResourceForm((f) => ({ ...f, status: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="draft">Draft</SelectItem>
                    <SelectItem value="published">Published</SelectItem>
                    <SelectItem value="scheduled">Scheduled</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            {resourceForm.status === "scheduled" && (
              <div className="space-y-1">
                <Label>Publish date/time</Label>
                <Input type="datetime-local" value={resourceForm.published_at} onChange={(e) => setResourceForm((f) => ({ ...f, published_at: e.target.value }))} />
              </div>
            )}
            <div className="space-y-2">
              <Label>Display locations</Label>
              <p className="text-xs text-muted-foreground">Select every page where this resource card should appear. Leave empty to only show on the standard article page.</p>
              <div className="grid grid-cols-1 gap-2 rounded-lg border p-3 sm:grid-cols-2">
                {LOCATION_OPTIONS.map((opt) => {
                  const active = parseLocations(resourceForm.builder_context).includes(opt.value);
                  return (
                    <label key={opt.value} className="flex items-center gap-2 text-sm cursor-pointer">
                      <Checkbox
                        checked={active}
                        onCheckedChange={(v) => {
                          const cur = parseLocations(resourceForm.builder_context);
                          const next = v ? [...cur, opt.value] : cur.filter((x) => x !== opt.value);
                          setResourceForm((f) => ({ ...f, builder_context: serializeLocations(next) }));
                        }}
                      />
                      <span>{opt.label}</span>
                    </label>
                  );
                })}
              </div>
            </div>
            <div className="space-y-1">
              <Label>Excerpt (short summary shown on listing)</Label>
              <Textarea value={resourceForm.excerpt} onChange={(e) => setResourceForm((f) => ({ ...f, excerpt: e.target.value }))} rows={2} placeholder="A brief description of what this resource covers…" />
            </div>
            <div className="space-y-1">
              <Label>Content</Label>
              <Textarea value={resourceForm.content} onChange={(e) => setResourceForm((f) => ({ ...f, content: e.target.value }))} rows={10} placeholder="Write the full content here. Use blank lines to separate paragraphs." className="font-mono text-xs" />
              <p className="text-xs text-muted-foreground">Separate paragraphs with a blank line. Content appears exactly as written.</p>
            </div>
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">SEO overrides (optional)</p>
            <div className="space-y-1">
              <Label>Meta title (leave blank to use article title)</Label>
              <Input value={resourceForm.meta_title} onChange={(e) => setResourceForm((f) => ({ ...f, meta_title: e.target.value }))} placeholder="Custom page title for search engines" />
            </div>
            <div className="space-y-1">
              <Label>Meta description (leave blank to use excerpt)</Label>
              <Textarea value={resourceForm.meta_description} onChange={(e) => setResourceForm((f) => ({ ...f, meta_description: e.target.value }))} rows={2} placeholder="Custom description for search engines (under 160 chars)" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setResourceDialog(false)}>Cancel</Button>
            <Button onClick={saveResource}><Save className="mr-1.5 h-4 w-4" />{editingResource ? "Update" : "Create"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── Category create/edit dialog ── */}
      <Dialog open={categoryDialog} onOpenChange={(v) => !v && setCategoryDialog(false)}>
        <DialogContent className="w-[calc(100vw-2rem)] max-w-sm">
          <DialogHeader>
            <DialogTitle>{editingCategory ? "Edit Category" : "New Category"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1">
              <Label>Name *</Label>
              <Input
                value={categoryForm.name}
                onChange={(e) => {
                  const n = e.target.value;
                  setCategoryForm((f) => ({
                    ...f, name: n,
                    slug: f.slug === slugify(f.name) || !f.slug ? slugify(n) : f.slug,
                  }));
                }}
                placeholder="Resume Tips"
              />
            </div>
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <Label>Slug</Label>
                <button className="text-xs text-primary hover:underline" type="button" onClick={() => setCategoryForm((f) => ({ ...f, slug: slugify(f.name) }))}>Regenerate</button>
              </div>
              <Input value={categoryForm.slug} onChange={(e) => setCategoryForm((f) => ({ ...f, slug: e.target.value }))} placeholder="resume-tips" className="font-mono text-xs" />
            </div>
            <div className="space-y-1">
              <Label>Description (optional)</Label>
              <Input value={categoryForm.description} onChange={(e) => setCategoryForm((f) => ({ ...f, description: e.target.value }))} placeholder="Tips and advice for writing better resumes" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setCategoryDialog(false)}>Cancel</Button>
            <Button onClick={saveCategory}><Save className="mr-1.5 h-4 w-4" />{editingCategory ? "Update" : "Create"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ── FAQ create/edit dialog ── */}
      <Dialog open={faqDialog} onOpenChange={(v) => !v && setFaqDialog(false)}>
        <DialogContent className="w-[calc(100vw-2rem)] max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingFaq ? "Edit FAQ" : "New FAQ"}</DialogTitle>
            <DialogDescription>FAQs with FAQ schema are automatically included in Google search results.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1">
              <Label>Question *</Label>
              <Input value={faqForm.question} onChange={(e) => setFaqForm((f) => ({ ...f, question: e.target.value }))} placeholder="How do I download my resume?" />
            </div>
            <div className="space-y-1">
              <Label>Answer *</Label>
              <Textarea value={faqForm.answer} onChange={(e) => setFaqForm((f) => ({ ...f, answer: e.target.value }))} rows={4} placeholder="After building your resume, click the Download button…" />
            </div>
            <div className="space-y-1">
              <Label>Category</Label>
              <Input value={faqForm.category} onChange={(e) => setFaqForm((f) => ({ ...f, category: e.target.value }))} placeholder="General" />
            </div>
            <div className="space-y-2">
              <Label>Display locations</Label>
              <p className="text-xs text-muted-foreground">Select every page where this FAQ should appear.</p>
              <div className="grid grid-cols-1 gap-2 rounded-lg border p-3 sm:grid-cols-2">
                {LOCATION_OPTIONS.map((opt) => {
                  const active = parseLocations(faqForm.page_context).includes(opt.value);
                  return (
                    <label key={opt.value} className="flex items-center gap-2 text-sm cursor-pointer">
                      <Checkbox
                        checked={active}
                        onCheckedChange={(v) => {
                          const cur = parseLocations(faqForm.page_context);
                          const next = v ? [...cur, opt.value] : cur.filter((x) => x !== opt.value);
                          setFaqForm((f) => ({ ...f, page_context: serializeLocations(next) || "homepage" }));
                        }}
                      />
                      <span>{opt.label}</span>
                    </label>
                  );
                })}
              </div>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <Label>Display order (lower = first)</Label>
                <Input type="number" value={faqForm.display_order} onChange={(e) => setFaqForm((f) => ({ ...f, display_order: Number(e.target.value) }))} />
              </div>
              <div className="flex items-center gap-3 rounded-lg border p-3">
                <Label className="flex-1 cursor-pointer text-sm">Active (visible on site)</Label>
                <Switch checked={faqForm.is_active} onCheckedChange={(v) => setFaqForm((f) => ({ ...f, is_active: v }))} />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setFaqDialog(false)}>Cancel</Button>
            <Button onClick={saveFaq}><Save className="mr-1.5 h-4 w-4" />{editingFaq ? "Update" : "Create"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ─── Small reusable UI helpers ────────────────────────────────────────────────

function SectionCard({ title, desc, children }: { title: string; desc?: string; children: React.ReactNode }) {
  return (
    <Card className="rounded-lg">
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
    <div className="flex flex-wrap justify-between gap-x-3 gap-y-0.5 border-b py-1">
      <span className="shrink-0 text-muted-foreground">{k}</span>
      <span className={cn("min-w-0 break-all text-right", mono ? "font-mono text-xs" : "")}>{v}</span>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <Card className="rounded-lg">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">{label}</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-3xl font-bold">{value}</p>
      </CardContent>
    </Card>
  );
}

function Field({ label, value, onChange, placeholder }: { label: string; value: string; onChange: (v: string) => void; placeholder?: string }) {
  return (
    <div className="space-y-1">
      <Label>{label}</Label>
      <Input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} />
    </div>
  );
}

function FieldArea({ label, value, onChange, rows = 3 }: { label: string; value: string; onChange: (v: string) => void; rows?: number }) {
  return (
    <div className="space-y-1">
      <Label>{label}</Label>
      <Textarea value={value} onChange={(e) => onChange(e.target.value)} rows={rows} />
    </div>
  );
}

function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border p-3">
      <Label className="min-w-0 flex-1 cursor-pointer text-sm leading-snug">{label}</Label>
      <Switch checked={value} onCheckedChange={onChange} className="shrink-0" />
    </div>
  );
}