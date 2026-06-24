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
  HelpCircle, BookOpen,
} from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/admin")({
  head: () => ({
    meta: [
      { title: "Admin — Resume Builder Pro" },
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
  meta_title: "", meta_description: "",
};
const defaultCategoryForm = { name: "", slug: "", description: "" };
const defaultFaqForm = {
  question: "", answer: "", category: "General",
  page_context: "homepage", display_order: 0, is_active: true,
};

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
      {/* Header */}
      <header className="sticky top-0 z-30 border-b bg-background/80 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-2 px-3 sm:px-4">
          <div className="flex min-w-0 items-center gap-2">
            <Button asChild variant="ghost" size="sm" className="px-2">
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

        {/* Content area */}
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

          {tab === "requests" 
