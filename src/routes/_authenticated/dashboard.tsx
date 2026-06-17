import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { ThemeToggle } from "@/components/ThemeToggle";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { useResumeStore } from "@/lib/resume/store";
import type { ResumeData, SectionKey } from "@/lib/resume/types";
import { emptyResume } from "@/lib/resume/types";
import { toast } from "sonner";
import { Copy, Edit, FileText, LogOut, Plus, Shield, Trash2 } from "lucide-react";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [{ title: "My Resumes — Dashboard" }] }),
  component: Dashboard,
});

interface ResumeRow {
  id: string;
  name: string;
  data: ResumeData;
  selected_sections: SectionKey[];
  updated_at: string;
  download_count: number;
}

function Dashboard() {
  const { user, isAdmin, signOut } = useAuth();
  const navigate = useNavigate();
  const { setData, setSelectedSections, reset, setCurrentResume } = useResumeStore();
  const [resumes, setResumes] = useState<ResumeRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [renameOpen, setRenameOpen] = useState<ResumeRow | null>(null);
  const [renameValue, setRenameValue] = useState("");

  const load = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("resumes")
      .select("id,name,data,selected_sections,updated_at,download_count")
      .order("updated_at", { ascending: false });
    if (error) toast.error(error.message);
    else setResumes((data ?? []) as unknown as ResumeRow[]);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const openResume = (r: ResumeRow) => {
    reset();
    Object.entries(r.data).forEach(([k, v]) => setData(k as keyof ResumeData, v as never));
    setSelectedSections(r.selected_sections);
    useResumeStore.setState({ currentResumeId: r.id, currentResumeName: r.name } as never);
    navigate({ to: "/build/form" });
  };

  const duplicate = async (r: ResumeRow) => {
    const { error } = await supabase.from("resumes").insert({
      user_id: user!.id,
      name: r.name + " (copy)",
      data: r.data as never,
      selected_sections: r.selected_sections as never,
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
    useResumeStore.setState({ currentResumeId: null, currentResumeName: null } as never);
    navigate({ to: "/build/sections" });
  };

  return (
    <div className="min-h-dvh bg-background">
      <header className="sticky top-0 z-30 border-b bg-background/80 backdrop-blur">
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

      <main className="mx-auto max-w-6xl px-4 py-8">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold sm:text-3xl">Welcome back</h1>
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
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {resumes.map((r) => (
              <Card key={r.id}>
                <CardContent className="p-4">
                  <p className="font-semibold truncate">{r.name}</p>
                  <p className="text-xs text-muted-foreground">
                    Updated {new Date(r.updated_at).toLocaleDateString()} · {r.download_count} downloads
                  </p>
                  <div className="mt-3 flex flex-wrap gap-1">
                    <Button size="sm" variant="default" onClick={() => openResume(r)}><Edit className="h-3.5 w-3.5" /></Button>
                    <Button size="sm" variant="outline" onClick={() => { setRenameOpen(r); setRenameValue(r.name); }}>Rename</Button>
                    <Button size="sm" variant="outline" onClick={() => duplicate(r)}><Copy className="h-3.5 w-3.5" /></Button>
                    <Button size="sm" variant="ghost" onClick={() => remove(r.id)}><Trash2 className="h-3.5 w-3.5 text-destructive" /></Button>
                  </div>
                </CardContent>
              </Card>
            ))}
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
    </div>
  );
}

// Make emptyResume reachable for tree-shaking checks
void emptyResume;
