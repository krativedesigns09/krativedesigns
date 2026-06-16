import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { ArrowDown, ArrowUp, Plus, Trash2, X } from "lucide-react";
import { useResumeStore, uid } from "@/lib/resume/store";
import type {
  AchievementEntry,
  CertificationEntry,
  EducationEntry,
  ExperienceEntry,
  LanguageEntry,
  ProjectEntry,
  ReferenceEntry,
  SectionKey,
  SocialLink,
  VolunteerEntry,
} from "@/lib/resume/types";
import { useState } from "react";

interface Props {
  section: SectionKey;
}

export function SectionForm({ section }: Props) {
  switch (section) {
    case "personal":
      return <PersonalForm />;
    case "summary":
      return <SummaryForm />;
    case "experience":
      return <ExperienceForm />;
    case "education":
      return <EducationForm />;
    case "skills":
      return <ListChipsForm field="skills" placeholder="e.g. TypeScript" />;
    case "interests":
      return <ListChipsForm field="interests" placeholder="e.g. Photography" />;
    case "projects":
      return <ProjectsForm />;
    case "certifications":
      return <CertificationsForm />;
    case "achievements":
      return <AchievementsForm />;
    case "languages":
      return <LanguagesForm />;
    case "volunteer":
      return <VolunteerForm />;
    case "references":
      return <ReferencesForm />;
    case "social":
      return <SocialForm />;
  }
}

function Field({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <div className="grid gap-1.5">
      <Label className="text-sm font-medium">{label}</Label>
      {children}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

function EntryCard({
  children,
  onDelete,
  onUp,
  onDown,
  title,
}: {
  children: React.ReactNode;
  onDelete: () => void;
  onUp?: () => void;
  onDown?: () => void;
  title: string;
}) {
  return (
    <div className="rounded-xl border bg-card p-4 shadow-sm">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h4 className="text-sm font-semibold">{title}</h4>
        <div className="flex gap-1">
          {onUp && (
            <Button variant="ghost" size="icon" onClick={onUp} aria-label="Move up">
              <ArrowUp className="h-4 w-4" />
            </Button>
          )}
          {onDown && (
            <Button variant="ghost" size="icon" onClick={onDown} aria-label="Move down">
              <ArrowDown className="h-4 w-4" />
            </Button>
          )}
          <Button variant="ghost" size="icon" onClick={onDelete} aria-label="Delete">
            <Trash2 className="h-4 w-4 text-destructive" />
          </Button>
        </div>
      </div>
      <div className="grid gap-3">{children}</div>
    </div>
  );
}

function reorder<T>(list: T[], idx: number, dir: -1 | 1): T[] {
  const next = [...list];
  const target = idx + dir;
  if (target < 0 || target >= next.length) return next;
  [next[idx], next[target]] = [next[target], next[idx]];
  return next;
}

/* ------- Sections ------- */

function PersonalForm() {
  const { data, patchPersonal } = useResumeStore();
  const p = data.personal;
  const onPhoto = (file?: File) => {
    if (!file) return;
    const r = new FileReader();
    r.onload = () => patchPersonal({ photo: r.result as string });
    r.readAsDataURL(file);
  };
  return (
    <div className="grid gap-4">
      <Field label="Full name *">
        <Input value={p.fullName} onChange={(e) => patchPersonal({ fullName: e.target.value })} placeholder="Jane Doe" required />
      </Field>
      <Field label="Headline / Title">
        <Input value={p.title || ""} onChange={(e) => patchPersonal({ title: e.target.value })} placeholder="Senior Product Designer" />
      </Field>
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="Email">
          <Input type="email" value={p.email || ""} onChange={(e) => patchPersonal({ email: e.target.value })} />
        </Field>
        <Field label="Phone">
          <Input value={p.phone || ""} onChange={(e) => patchPersonal({ phone: e.target.value })} />
        </Field>
        <Field label="Address">
          <Input value={p.address || ""} onChange={(e) => patchPersonal({ address: e.target.value })} />
        </Field>
        <Field label="LinkedIn">
          <Input value={p.linkedin || ""} onChange={(e) => patchPersonal({ linkedin: e.target.value })} />
        </Field>
        <Field label="Portfolio">
          <Input value={p.portfolio || ""} onChange={(e) => patchPersonal({ portfolio: e.target.value })} />
        </Field>
        <Field label="GitHub">
          <Input value={p.github || ""} onChange={(e) => patchPersonal({ github: e.target.value })} />
        </Field>
      </div>
      <Field label="Profile photo (optional)">
        <Input type="file" accept="image/*" onChange={(e) => onPhoto(e.target.files?.[0])} />
      </Field>
    </div>
  );
}

function SummaryForm() {
  const { data, setData } = useResumeStore();
  const words = data.summary.trim().split(/\s+/).filter(Boolean).length;
  return (
    <Field label="Professional summary" hint={`${words} words — recommended 50–300`}>
      <Textarea
        value={data.summary}
        onChange={(e) => setData("summary", e.target.value)}
        rows={8}
        placeholder="Briefly describe who you are, what you do, and what you bring to the table."
      />
    </Field>
  );
}

function ExperienceForm() {
  const { data, setData } = useResumeStore();
  const list = data.experience;
  const update = (id: string, patch: Partial<ExperienceEntry>) =>
    setData("experience", list.map((e) => (e.id === id ? { ...e, ...patch } : e)));
  const add = () =>
    setData("experience", [...list, { id: uid(), jobTitle: "", organization: "" }]);
  return (
    <div className="grid gap-4">
      {list.map((e, i) => (
        <EntryCard
          key={e.id}
          title={e.jobTitle || `Experience ${i + 1}`}
          onDelete={() => setData("experience", list.filter((x) => x.id !== e.id))}
          onUp={i > 0 ? () => setData("experience", reorder(list, i, -1)) : undefined}
          onDown={i < list.length - 1 ? () => setData("experience", reorder(list, i, 1)) : undefined}
        >
          <div className="grid gap-3 md:grid-cols-2">
            <Field label="Job title"><Input value={e.jobTitle} onChange={(ev) => update(e.id, { jobTitle: ev.target.value })} /></Field>
            <Field label="Organization"><Input value={e.organization} onChange={(ev) => update(e.id, { organization: ev.target.value })} /></Field>
            <Field label="Location"><Input value={e.location || ""} onChange={(ev) => update(e.id, { location: ev.target.value })} /></Field>
            <div className="flex items-end gap-2"><Switch checked={!!e.current} onCheckedChange={(v) => update(e.id, { current: v })} /><span className="text-sm">Current role</span></div>
            <Field label="Start date"><Input value={e.startDate || ""} onChange={(ev) => update(e.id, { startDate: ev.target.value })} placeholder="Jan 2022" /></Field>
            <Field label="End date"><Input disabled={e.current} value={e.endDate || ""} onChange={(ev) => update(e.id, { endDate: ev.target.value })} placeholder="Dec 2024" /></Field>
          </div>
          <Field label="Description" hint="One bullet per line.">
            <Textarea rows={4} value={e.description || ""} onChange={(ev) => update(e.id, { description: ev.target.value })} placeholder={"Led a team of 5 to ship X\nImproved performance by Y%"} />
          </Field>
        </EntryCard>
      ))}
      <Button variant="secondary" onClick={add}><Plus className="mr-2 h-4 w-4" />Add experience</Button>
    </div>
  );
}

function EducationForm() {
  const { data, setData } = useResumeStore();
  const list = data.education;
  const update = (id: string, patch: Partial<EducationEntry>) =>
    setData("education", list.map((e) => (e.id === id ? { ...e, ...patch } : e)));
  const add = () => setData("education", [...list, { id: uid(), degree: "", institution: "" }]);
  return (
    <div className="grid gap-4">
      {list.map((e, i) => (
        <EntryCard
          key={e.id}
          title={e.degree || `Education ${i + 1}`}
          onDelete={() => setData("education", list.filter((x) => x.id !== e.id))}
          onUp={i > 0 ? () => setData("education", reorder(list, i, -1)) : undefined}
          onDown={i < list.length - 1 ? () => setData("education", reorder(list, i, 1)) : undefined}
        >
          <div className="grid gap-3 md:grid-cols-2">
            <Field label="Degree / Course"><Input value={e.degree} onChange={(ev) => update(e.id, { degree: ev.target.value })} /></Field>
            <Field label="Institution"><Input value={e.institution} onChange={(ev) => update(e.id, { institution: ev.target.value })} /></Field>
            <Field label="Location"><Input value={e.location || ""} onChange={(ev) => update(e.id, { location: ev.target.value })} /></Field>
            <div className="flex items-end gap-2"><Switch checked={!!e.current} onCheckedChange={(v) => update(e.id, { current: v })} /><span className="text-sm">Currently studying</span></div>
            <Field label="Start date"><Input value={e.startDate || ""} onChange={(ev) => update(e.id, { startDate: ev.target.value })} /></Field>
            <Field label="End date"><Input disabled={e.current} value={e.endDate || ""} onChange={(ev) => update(e.id, { endDate: ev.target.value })} /></Field>
          </div>
          <Field label="Description"><Textarea rows={3} value={e.description || ""} onChange={(ev) => update(e.id, { description: ev.target.value })} /></Field>
        </EntryCard>
      ))}
      <Button variant="secondary" onClick={add}><Plus className="mr-2 h-4 w-4" />Add education</Button>
    </div>
  );
}

function ListChipsForm({ field, placeholder }: { field: "skills" | "interests"; placeholder: string }) {
  const { data, setData } = useResumeStore();
  const list = data[field];
  const [val, setVal] = useState("");
  const add = () => {
    const v = val.trim();
    if (!v) return;
    setData(field, [...list, v]);
    setVal("");
  };
  return (
    <div className="grid gap-3">
      <div className="flex gap-2">
        <Input
          value={val}
          onChange={(e) => setVal(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") { e.preventDefault(); add(); }
          }}
          placeholder={placeholder}
        />
        <Button onClick={add}><Plus className="h-4 w-4" /></Button>
      </div>
      <div className="flex flex-wrap gap-2">
        {list.map((s, i) => (
          <Badge key={i} variant="secondary" className="gap-1 py-1.5 pl-3 pr-1.5 text-sm">
            {s}
            <button onClick={() => setData(field, list.filter((_, idx) => idx !== i))} aria-label={`Remove ${s}`} className="rounded-full p-0.5 hover:bg-muted-foreground/20">
              <X className="h-3 w-3" />
            </button>
          </Badge>
        ))}
      </div>
    </div>
  );
}

function ProjectsForm() {
  const { data, setData } = useResumeStore();
  const list = data.projects;
  const update = (id: string, patch: Partial<ProjectEntry>) => setData("projects", list.map((e) => (e.id === id ? { ...e, ...patch } : e)));
  const add = () => setData("projects", [...list, { id: uid(), name: "" }]);
  return (
    <div className="grid gap-4">
      {list.map((p, i) => (
        <EntryCard key={p.id} title={p.name || `Project ${i + 1}`}
          onDelete={() => setData("projects", list.filter((x) => x.id !== p.id))}
          onUp={i > 0 ? () => setData("projects", reorder(list, i, -1)) : undefined}
          onDown={i < list.length - 1 ? () => setData("projects", reorder(list, i, 1)) : undefined}>
          <div className="grid gap-3 md:grid-cols-2">
            <Field label="Project name"><Input value={p.name} onChange={(e) => update(p.id, { name: e.target.value })} /></Field>
            <Field label="Technologies"><Input value={p.technologies || ""} onChange={(e) => update(p.id, { technologies: e.target.value })} /></Field>
            <Field label="Duration"><Input value={p.duration || ""} onChange={(e) => update(p.id, { duration: e.target.value })} /></Field>
            <Field label="Link"><Input value={p.link || ""} onChange={(e) => update(p.id, { link: e.target.value })} /></Field>
          </div>
          <Field label="Description"><Textarea rows={3} value={p.description || ""} onChange={(e) => update(p.id, { description: e.target.value })} /></Field>
        </EntryCard>
      ))}
      <Button variant="secondary" onClick={add}><Plus className="mr-2 h-4 w-4" />Add project</Button>
    </div>
  );
}

function CertificationsForm() {
  const { data, setData } = useResumeStore();
  const list = data.certifications;
  const update = (id: string, patch: Partial<CertificationEntry>) => setData("certifications", list.map((e) => (e.id === id ? { ...e, ...patch } : e)));
  const add = () => setData("certifications", [...list, { id: uid(), name: "" }]);
  return (
    <div className="grid gap-4">
      {list.map((c, i) => (
        <EntryCard key={c.id} title={c.name || `Certification ${i + 1}`}
          onDelete={() => setData("certifications", list.filter((x) => x.id !== c.id))}>
          <div className="grid gap-3 md:grid-cols-2">
            <Field label="Name"><Input value={c.name} onChange={(e) => update(c.id, { name: e.target.value })} /></Field>
            <Field label="Organization"><Input value={c.organization || ""} onChange={(e) => update(c.id, { organization: e.target.value })} /></Field>
            <Field label="Date"><Input value={c.date || ""} onChange={(e) => update(c.id, { date: e.target.value })} /></Field>
            <Field label="Credential link"><Input value={c.link || ""} onChange={(e) => update(c.id, { link: e.target.value })} /></Field>
          </div>
        </EntryCard>
      ))}
      <Button variant="secondary" onClick={add}><Plus className="mr-2 h-4 w-4" />Add certification</Button>
    </div>
  );
}

function AchievementsForm() {
  const { data, setData } = useResumeStore();
  const list = data.achievements;
  const update = (id: string, patch: Partial<AchievementEntry>) => setData("achievements", list.map((e) => (e.id === id ? { ...e, ...patch } : e)));
  const add = () => setData("achievements", [...list, { id: uid(), title: "" }]);
  return (
    <div className="grid gap-4">
      {list.map((a, i) => (
        <EntryCard key={a.id} title={a.title || `Achievement ${i + 1}`} onDelete={() => setData("achievements", list.filter((x) => x.id !== a.id))}>
          <div className="grid gap-3 md:grid-cols-2">
            <Field label="Achievement"><Input value={a.title} onChange={(e) => update(a.id, { title: e.target.value })} /></Field>
            <Field label="Date"><Input value={a.date || ""} onChange={(e) => update(a.id, { date: e.target.value })} /></Field>
          </div>
          <Field label="Description"><Textarea rows={2} value={a.description || ""} onChange={(e) => update(a.id, { description: e.target.value })} /></Field>
        </EntryCard>
      ))}
      <Button variant="secondary" onClick={add}><Plus className="mr-2 h-4 w-4" />Add achievement</Button>
    </div>
  );
}

function LanguagesForm() {
  const { data, setData } = useResumeStore();
  const list = data.languages;
  const update = (id: string, patch: Partial<LanguageEntry>) => setData("languages", list.map((e) => (e.id === id ? { ...e, ...patch } : e)));
  const add = () => setData("languages", [...list, { id: uid(), language: "" }]);
  return (
    <div className="grid gap-4">
      {list.map((l, i) => (
        <EntryCard key={l.id} title={l.language || `Language ${i + 1}`} onDelete={() => setData("languages", list.filter((x) => x.id !== l.id))}>
          <div className="grid gap-3 md:grid-cols-2">
            <Field label="Language"><Input value={l.language} onChange={(e) => update(l.id, { language: e.target.value })} /></Field>
            <Field label="Proficiency"><Input value={l.proficiency || ""} onChange={(e) => update(l.id, { proficiency: e.target.value })} placeholder="Native / Fluent / Conversational" /></Field>
          </div>
        </EntryCard>
      ))}
      <Button variant="secondary" onClick={add}><Plus className="mr-2 h-4 w-4" />Add language</Button>
    </div>
  );
}

function VolunteerForm() {
  const { data, setData } = useResumeStore();
  const list = data.volunteer;
  const update = (id: string, patch: Partial<VolunteerEntry>) => setData("volunteer", list.map((e) => (e.id === id ? { ...e, ...patch } : e)));
  const add = () => setData("volunteer", [...list, { id: uid(), role: "", organization: "" }]);
  return (
    <div className="grid gap-4">
      {list.map((v, i) => (
        <EntryCard key={v.id} title={v.role || `Volunteer ${i + 1}`} onDelete={() => setData("volunteer", list.filter((x) => x.id !== v.id))}>
          <div className="grid gap-3 md:grid-cols-2">
            <Field label="Role"><Input value={v.role} onChange={(e) => update(v.id, { role: e.target.value })} /></Field>
            <Field label="Organization"><Input value={v.organization} onChange={(e) => update(v.id, { organization: e.target.value })} /></Field>
            <Field label="Start date"><Input value={v.startDate || ""} onChange={(e) => update(v.id, { startDate: e.target.value })} /></Field>
            <Field label="End date"><Input disabled={v.current} value={v.endDate || ""} onChange={(e) => update(v.id, { endDate: e.target.value })} /></Field>
            <div className="flex items-end gap-2 md:col-span-2"><Switch checked={!!v.current} onCheckedChange={(c) => update(v.id, { current: c })} /><span className="text-sm">Current</span></div>
          </div>
          <Field label="Description"><Textarea rows={2} value={v.description || ""} onChange={(e) => update(v.id, { description: e.target.value })} /></Field>
        </EntryCard>
      ))}
      <Button variant="secondary" onClick={add}><Plus className="mr-2 h-4 w-4" />Add entry</Button>
    </div>
  );
}

function ReferencesForm() {
  const { data, setData } = useResumeStore();
  const list = data.references;
  const update = (id: string, patch: Partial<ReferenceEntry>) => setData("references", list.map((e) => (e.id === id ? { ...e, ...patch } : e)));
  const add = () => setData("references", [...list, { id: uid(), name: "" }]);
  return (
    <div className="grid gap-4">
      {list.map((r, i) => (
        <EntryCard key={r.id} title={r.name || `Reference ${i + 1}`} onDelete={() => setData("references", list.filter((x) => x.id !== r.id))}>
          <div className="grid gap-3 md:grid-cols-2">
            <Field label="Name"><Input value={r.name} onChange={(e) => update(r.id, { name: e.target.value })} /></Field>
            <Field label="Relation"><Input value={r.relation || ""} onChange={(e) => update(r.id, { relation: e.target.value })} /></Field>
            <Field label="Contact"><Input value={r.contact || ""} onChange={(e) => update(r.id, { contact: e.target.value })} /></Field>
          </div>
        </EntryCard>
      ))}
      <Button variant="secondary" onClick={add}><Plus className="mr-2 h-4 w-4" />Add reference</Button>
    </div>
  );
}

function SocialForm() {
  const { data, setData } = useResumeStore();
  const list = data.social;
  const update = (id: string, patch: Partial<SocialLink>) => setData("social", list.map((e) => (e.id === id ? { ...e, ...patch } : e)));
  const add = () => setData("social", [...list, { id: uid(), label: "", url: "" }]);
  return (
    <div className="grid gap-4">
      {list.map((s, i) => (
        <EntryCard key={s.id} title={s.label || `Link ${i + 1}`} onDelete={() => setData("social", list.filter((x) => x.id !== s.id))}>
          <div className="grid gap-3 md:grid-cols-2">
            <Field label="Label"><Input value={s.label} onChange={(e) => update(s.id, { label: e.target.value })} placeholder="Dribbble" /></Field>
            <Field label="URL"><Input value={s.url} onChange={(e) => update(s.id, { url: e.target.value })} placeholder="https://…" /></Field>
          </div>
        </EntryCard>
      ))}
      <Button variant="secondary" onClick={add}><Plus className="mr-2 h-4 w-4" />Add link</Button>
    </div>
  );
}
