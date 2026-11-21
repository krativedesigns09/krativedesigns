// ============================================================
// src/routes/_authenticated/dashboard.tsx
// ============================================================
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { ThemeToggle } from "@/components/ThemeToggle";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { useSiteSettings } from "@/components/SiteSettingsProvider";
import { useResumeStore } from "@/lib/resume/store";
import type { ResumeData, SectionKey } from "@/lib/resume/types";
import type { TemplateId } from "@/lib/resume/template-config";
import {
  isCorrectionWindowActive,
  correctionWindowRemainingMs,
  buildSnapshot,
} from "@/lib/resume/fingerprint";
import { toast } from "sonner";
import {
  CheckCircle2,
  Clock,
  Copy,
  Download,
  Edit,
  FileText,
  LogOut,
  Plus,
  Shield,
  Timer,
  Trash2,
  XCircle,
} from "lucide-react";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "My Resumes — Krative" },
      { name: "description", content: "View and continue editing your saved Krative resumes." },
      { property: "og:title", content: "My Resumes — Krative" },
      { property: "og:description", content: "View and continue editing your saved Krative resumes." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Dashboard,
});

interface ResumeRow {
  id: string;
  name: string;
  data: ResumeData;
  selected_sections: SectionKey[];
  template_id: string | null;
  updated_at: string;
  download_count: number;
}

interface PaymentStatus { resume_id: string; status: string; id: string }

// ---------------------------------------------------------------------------
// Correction-window countdown (live, per resume card)
// ---------------------------------------------------------------------------

function CorrectionCountdown({ firstDownloadAt }: { firstDownloadAt: string | null }) {
  const [ms, setMs] = useState(() => correctionWindowRemainingMs(firstDownloadAt));
  const ref = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!firstDownloadAt || !isCorrectionWindowActive(firstDownloadAt)) {
      setMs(0);
      return;
    }
    const tick = () => {
      const remaining = correctionWindowRemainingMs(firstDownloadAt);
      setMs(remaining);
      if (remaining <= 0 && ref.current) {
        clearInterval(ref.current);
        ref.current = null;
      }
    };
    tick();
    ref.current = setInterval(tick, 1000);
    return () => { if (ref.current) clearInterval(ref.current); };
  }, [firstDownloadAt]);

  if (ms <= 0) return null;

  const totalSeconds = Math.ceil(ms / 1000);
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;

  return (
    <p className="flex items-center gap-1 text-xs text-amber-600 dark:text-amber-400">
      <Timer className="h-3 w-3 shrink-0" />
      Correction window: {m}:{s.toString().padStart(2, "0")} left
    </p>
  );
}

// ---------------------------------------------------------------------------
// Dashboard
// ---------------------------------------------------------------------------

function Dashboard() {
  const { user, isAdmin, signOut } = useAuth();
  const { settings } = useSiteSettings();
  const navigate = useNavigate();
  const {
    setData, setSelectedSections, setTemplateId, reset,
    setCurrentResume, setBaselineSnapshot, setFirstDownloadAt,
    firstDownloadAt: storeFirstDownloadAt,
    currentResumeId,
  } = useResumeStore();

  const [resumes, setResumes] = useState<ResumeRow[]>([]);
  const [payments, setPayments] = useState<Record<string, PaymentStatus>>({});
  const [loading, setLoading] = useState(true);
  const [renameOpen, setRenameOpen] = useState<ResumeRow | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [approvedPopup, setApprovedPopup] = useState<ResumeRow | null>(null);
  const seenApprovalsRef = (typeof window !== "undefined" ? window.sessionStorage : null);

  const load = async () => {
    setLoading(true);
    const [{ data: rs }, { data: ps }] = await Promise.all([
      supabase.from("resumes").select("id,name,data,selected_sections,template_id,updated_at,download_count").order("updated_at", { ascending: false }),
      supabase.from("payment_requests").select("id,resume_id,status,created_at").order("created_at", { ascending: false }),
    ]);
    const latest: Record<string, PaymentStatus> = {};
    (ps ?? []).forEach((p) => {
      if (p.resume_id && !latest[p.resume_id]) latest[p.resume_id] = { id: p.id, resume_id: p.resume_id, status: p.status };
    });
    setPayments(latest);
    setResumes((rs ?? []) as unknown as ResumeRow[]);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  // Real-time subscription: when a payment row for me changes to approved, notify.
  useEffect(() => {
    if (!user || !settings.payment.enabled) return;
    const channel = supabase
      .channel("payment-updates")
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "payment_requests", filter: `user_id=eq.${user.id}` },
        (payload) => {
          const updated = payload.new as { id: string; resume_id: string; status: string };
          setPayments((prev) => ({ ...prev, [updated.resume_id]: { id: updated.id, resume_id: updated.resume_id, status: updated.status } }));
          if (updated.status === "approved") {
            const key = `approved-${updated.id}`;
            if (seenApprovalsRef && !seenApprovalsRef.getItem(key)) {
              seenApprovalsRef.setItem(key, "1");
              const r = resumes.find((x) => x.id === updated.resume_id);
              if (r) setApprovedPopup(r);
              toast.success("Payment approved — your resume is ready!");
            }
          } else if (updated.status === "rejected") {
            toast.error("Payment was rejected. Please retry.");
          }
        },
      )
      .subscribe();
    return () => { supabase.removeChannel(channel); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, resumes, settings.payment.enabled]);

  const openResume = (r: ResumeRow) => {
    reset();
    Object.entries(r.data).forEach(([k, v]) => setData(k as keyof ResumeData, v as never));
    setSelectedSections(r.selected_sections);
    if (r.template_id) setTemplateId(r.template_id as TemplateId);
    setCurrentResume(r.id, r.name);
    // Restore fingerprint baseline from the saved resume data (if any)
    const snapshot = buildSnapshot(r.data);
    setBaselineSnapshot(snapshot);
    // Restore correction window: if this is the resume currently in the store,
    // keep storeFirstDownloadAt; otherwise clear it (new context).
    if (currentResumeId !== r.id) setFirstDownloadAt(null);
    navigate({ to: "/build/form" });
  };

  const downloadResume = (r: ResumeRow) => {
    openResume(r);
    setTimeout(() => navigate({ to: "/build/review" }), 50);
  };

  const duplicate = async (r: ResumeRow) => {
    const { error } = await supabase.from("resumes").insert({
      user_id: user!.id,
      name: r.name + " (copy)",
      data: r.data as never,
      selected_sections: r.selected_sections as never,
      template_id: r.template_id ?? "ats-classic",
    });
    if (error) toast.error(error.message); else { toast.success("Duplicated"); load(); }
  };

  const remove = async (id: string) => {
    if (!confirm("Delete this resume?")) return;
    const { error } = await supabase.from("resumes").delete().eq("id", id);
    if (error) toast.error(error.message); else { toast.success("Deleted"); load(); }
  };

  const rename = async () => {
    if (!renameOpen) return;
    const { error } = await supabase.from("resumes").update({ name: renameValue }).eq("id", renameOpen.id);
    if (error) toast.error(error.message); else { toast.success("Renamed"); setRenameOpen(null); load(); }
  };

  const createNew = () => {
    reset();
    setCurrentResume(null, null);
    setBaselineSnapshot(null);
    setFirstDownloadAt(null);
    navigate({ to: "/build/sections" });
  };

  return (
    <div className="min-h-dvh bg-background">
      <header className="glass-panel sticky top-0 z-30 border-x-0 border-t-0">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
          <Link to="/" className="flex items-center gap-2 font-semibold">
            <FileText className="h-5 w-5" /> My Resumes
          </Link>
          <div className="flex items-center gap-2">
            {isAdmin && (
              <Button asChild variant="outline" size="sm">
                <Link to="/admin"><Shield className="mr-1 h-4 w-4" />Admin</Link>
              </Button>
            )}
            <ThemeToggle />
            <Button variant="ghost" size="sm" onClick={signOut}><LogOut className="h-4 w-4" /></Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-5 py-10 sm:px-8">
        <div className="mb-6 flex items-center justify-between">
          <div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Welcome back</h1>
            <p className="text-sm text-muted-foreground">{user?.email}</p>
          </div>
          <Button onClick={createNew}><Plus className="mr-2 h-4 w-4" />New Resume</Button>
        </div>

        {loading ? (
          <p className="text-sm text-muted-foreground">Loading…</p>
        ) : resumes.length === 0 ? (
          <Card><CardContent className="py-12 text-center">
            <p className="text-muted-foreground">No resumes yet.</p>
            <Button className="mt-4" onClick={createNew}><Plus className="mr-2 h-4 w-4" />Create your first resume</Button>
          </CardContent></Card>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {resumes.map((r) => {
              const pay = payments[r.id];
              // Show correction-window countdown only for the resume currently
              // in the store (the one the user last downloaded).
              const isCurrentResume = r.id === currentResumeId;
              const firstDlAt = isCurrentResume ? storeFirstDownloadAt : null;

              return (
                <Card key={r.id} className="overflow-hidden border-border/75 bg-card/75">
                  <CardContent className="space-y-3 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <p className="min-w-0 truncate font-semibold">{r.name}</p>
                      {settings.payment.enabled && pay && <StatusBadge status={pay.status} />}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Updated {new Date(r.updated_at).toLocaleDateString()} · {r.download_count} downloads
                    </p>

                    {/* Correction window countdown */}
                    {settings.payment.enabled && pay?.status === "approved" && isCurrentResume && (
                      <CorrectionCountdown firstDownloadAt={firstDlAt} />
                    )}

                    {(!settings.payment.enabled || pay?.status === "approved") && (
                      <Button size="sm" className="w-full" onClick={() => downloadResume(r)}>
                        <Download className="mr-2 h-3.5 w-3.5" />Download Resume
                      </Button>
                    )}
                    <div className="flex flex-wrap gap-1">
                      <Button size="sm" variant="default" onClick={() => openResume(r)}><Edit className="h-3.5 w-3.5" /></Button>
                      <Button size="sm" variant="outline" onClick={() => { setRenameOpen(r); setRenameValue(r.name); }}>Rename</Button>
                      <Button size="sm" variant="outline" onClick={() => duplicate(r)}><Copy className="h-3.5 w-3.5" /></Button>
                      <Button size="sm" variant="ghost" onClick={() => remove(r.id)}><Trash2 className="h-3.5 w-3.5 text-destructive" /></Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </main>

      <Dialog open={!!renameOpen} onOpenChange={(v) => !v && setRenameOpen(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>Rename resume</DialogTitle></DialogHeader>
          <Input value={renameValue} onChange={(e) => setRenameValue(e.target.value)} />
          <DialogFooter>
            <Button variant="ghost" onClick={() => setRenameOpen(null)}>Cancel</Button>
            <Button onClick={rename}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!approvedPopup} onOpenChange={(v) => !v && setApprovedPopup(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-green-600" /> Payment Approved!
            </DialogTitle>
            <DialogDescription>
              Your resume <strong>{approvedPopup?.name}</strong> is now ready for download.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setApprovedPopup(null)}>Close</Button>
            <Button onClick={() => { if (approvedPopup) downloadResume(approvedPopup); setApprovedPopup(null); }}>
              <Download className="mr-2 h-4 w-4" /> Download Resume
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  if (status === "approved") return <Badge className="gap-1 bg-green-600 hover:bg-green-600"><CheckCircle2 className="h-3 w-3" />Approved</Badge>;
  if (status === "rejected") return <Badge variant="destructive" className="gap-1"><XCircle className="h-3 w-3" />Rejected</Badge>;
  return <Badge variant="secondary" className="gap-1"><Clock className="h-3 w-3" />Pending</Badge>;
}