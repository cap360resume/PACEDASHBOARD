import { useMemo, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { StatusBadge } from "@/components/dashboard/primitives";
import { TimelineDialog } from "./TimelineDialog";
import { Upload, Download, Plus, Trash2, Filter, History, Search } from "lucide-react";
import { toast } from "sonner";

const SOURCES = ["LinkedIn", "Naukri", "iimjobs", "Career Site", "Referral", "Other"];
const STATUSES = ["applied", "screening", "interview", "offer", "rejected", "withdrawn"];
const WORK_MODES = ["Onsite", "Hybrid", "Remote"];

const emptyForm = {
  job_title: "", company_name: "", location: "", ctc_offered: "", source: "LinkedIn",
  applied_date: new Date().toISOString().slice(0, 10), status: "applied",
  next_followup: "", work_mode: "", experience: "", recruiter: "", industry: "",
};

function parseCSV(text: string): Record<string, string>[] {
  const lines = text.split(/\r?\n/).filter((l) => l.trim().length);
  if (lines.length < 2) return [];
  const parseLine = (line: string) => {
    const out: string[] = []; let cur = "", inQ = false;
    for (let i = 0; i < line.length; i++) {
      const c = line[i];
      if (inQ) {
        if (c === '"' && line[i + 1] === '"') { cur += '"'; i++; }
        else if (c === '"') inQ = false;
        else cur += c;
      } else {
        if (c === '"') inQ = true;
        else if (c === ",") { out.push(cur); cur = ""; }
        else cur += c;
      }
    }
    out.push(cur);
    return out.map((s) => s.trim());
  };
  const headers = parseLine(lines[0]).map((h) => h.toLowerCase().replace(/\s+/g, "_"));
  return lines.slice(1).map((l) => {
    const vals = parseLine(l);
    const obj: Record<string, string> = {};
    headers.forEach((h, i) => (obj[h] = vals[i] ?? ""));
    return obj;
  });
}
function toCSV(rows: any[]): string {
  const headers = ["Position", "Company", "Location", "CTC", "Source", "Applied Date", "Status", "Next Followup"];
  const esc = (v: any) => {
    const s = v == null ? "" : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const body = rows.map((a) => [a.job_title, a.company_name ?? "", a.location ?? "", a.ctc_offered ?? "", a.source ?? "", a.applied_date ?? "", a.status ?? "", a.next_followup ?? ""].map(esc).join(","));
  return [headers.join(","), ...body].join("\n");
}

export function ApplicationsTab({ clientId, search }: { clientId: string | null; search: string }) {
  const qc = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ ...emptyForm });
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [timelineApp, setTimelineApp] = useState<any>(null);
  const [filters, setFilters] = useState({ status: "", source: "", location: "", work_mode: "", from: "", to: "" });

  const { data: apps = [] } = useQuery({
    queryKey: ["my-apps", clientId],
    enabled: !!clientId,
    queryFn: async () => (await supabase.from("applications").select("*, clients(name)").eq("client_id", clientId!).order("applied_date", { ascending: false })).data ?? [],
  });

  const filtered = useMemo(() => {
    const s = search.trim().toLowerCase();
    return apps.filter((a: any) => {
      if (s) {
        const hay = `${a.job_title} ${a.company_name ?? ""} ${a.location ?? ""} ${a.recruiter ?? ""} ${a.source ?? ""}`.toLowerCase();
        if (!hay.includes(s)) return false;
      }
      if (filters.status && a.status !== filters.status) return false;
      if (filters.source && a.source !== filters.source) return false;
      if (filters.work_mode && a.work_mode !== filters.work_mode) return false;
      if (filters.location && !(a.location ?? "").toLowerCase().includes(filters.location.toLowerCase())) return false;
      if (filters.from && a.applied_date < filters.from) return false;
      if (filters.to && a.applied_date > filters.to) return false;
      return true;
    });
  }, [apps, search, filters]);

  const activeFilters = Object.values(filters).filter(Boolean).length;

  const toggleAll = () => {
    if (selected.size === filtered.length) setSelected(new Set());
    else setSelected(new Set(filtered.map((a: any) => a.id)));
  };
  const toggle = (id: string) => {
    const n = new Set(selected); n.has(id) ? n.delete(id) : n.add(id); setSelected(n);
  };
  const bulkDelete = async () => {
    if (!selected.size || !confirm(`Delete ${selected.size} application(s)?`)) return;
    const { error } = await supabase.from("applications").delete().in("id", Array.from(selected));
    if (error) return toast.error(error.message);
    toast.success("Deleted"); setSelected(new Set());
    qc.invalidateQueries({ queryKey: ["my-apps"] });
  };
  const bulkStatus = async (status: string) => {
    if (!selected.size) return;
    const { error } = await supabase.from("applications").update({ status }).in("id", Array.from(selected));
    if (error) return toast.error(error.message);
    toast.success("Updated"); setSelected(new Set());
    qc.invalidateQueries({ queryKey: ["my-apps"] });
  };

  const exportCSV = () => {
    const blob = new Blob([toCSV(filtered)], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = "applications.csv"; a.click();
    URL.revokeObjectURL(url);
  };
  const downloadTemplate = () => {
    const csv = "job_title,company_name,location,ctc_offered,source,applied_date,status,next_followup\nSenior Developer,Acme,Bangalore,25 LPA,LinkedIn,2026-01-15,applied,2026-01-25";
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = "applications-template.csv"; a.click();
    URL.revokeObjectURL(url);
  };
  const onFile = async (file: File) => {
    if (!clientId) return toast.error("No client linked");
    setBusy(true);
    try {
      const rows = parseCSV(await file.text());
      const payload = rows.map((r) => ({
        client_id: clientId,
        job_title: r.job_title || r.position || "Untitled",
        company_name: r.company_name || r.company || null,
        location: r.location || null,
        ctc_offered: r.ctc_offered || r.ctc || null,
        source: r.source || "Other",
        applied_date: r.applied_date || r.date || new Date().toISOString().slice(0, 10),
        status: (r.status || "applied").toLowerCase(),
        next_followup: r.next_followup || null,
      })).filter((r) => r.job_title);
      const { error } = await supabase.from("applications").insert(payload as any);
      if (error) throw error;
      toast.success(`Imported ${payload.length}`);
      qc.invalidateQueries({ queryKey: ["my-apps"] });
    } catch (e: any) { toast.error(e.message ?? "Import failed"); }
    finally { setBusy(false); if (fileRef.current) fileRef.current.value = ""; }
  };
  const submitForm = async () => {
    if (!clientId) return toast.error("No client linked");
    if (!form.job_title.trim()) return toast.error("Position required");
    setBusy(true);
    try {
      const { data, error } = await supabase.from("applications").insert({
        client_id: clientId,
        job_title: form.job_title.trim(),
        company_name: form.company_name || null,
        location: form.location || null,
        ctc_offered: form.ctc_offered || null,
        source: form.source,
        applied_date: form.applied_date,
        status: form.status,
        next_followup: form.next_followup || null,
        work_mode: form.work_mode || null,
        experience: form.experience || null,
        recruiter: form.recruiter || null,
        industry: form.industry || null,
      } as any).select().single();
      if (error) throw error;
      // seed first timeline event
      if (data?.id) {
        await (supabase as any).from("application_timeline").insert({
          application_id: data.id, client_id: clientId, stage: "Application Submitted",
        });
      }
      toast.success("Application added");
      setOpen(false); setForm({ ...emptyForm });
      qc.invalidateQueries({ queryKey: ["my-apps"] });
    } catch (e: any) { toast.error(e.message ?? "Failed"); }
    finally { setBusy(false); }
  };
  const deleteRow = async (id: string) => {
    if (!confirm("Delete this application?")) return;
    const { error } = await supabase.from("applications").delete().eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Deleted");
    qc.invalidateQueries({ queryKey: ["my-apps"] });
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex items-center gap-2 flex-wrap">
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="outline" size="sm"><Filter className="h-4 w-4 mr-1.5" />Filters{activeFilters > 0 && <Badge className="ml-2" variant="secondary">{activeFilters}</Badge>}</Button>
          </PopoverTrigger>
          <PopoverContent className="w-80" align="start">
            <div className="grid gap-3">
              <div className="grid grid-cols-2 gap-2">
                <div className="grid gap-1"><Label className="text-xs">Status</Label>
                  <Select value={filters.status || "__all"} onValueChange={(v) => setFilters({ ...filters, status: v === "__all" ? "" : v })}>
                    <SelectTrigger className="h-8"><SelectValue placeholder="Any" /></SelectTrigger>
                    <SelectContent><SelectItem value="__all">Any</SelectItem>{STATUSES.map(s => <SelectItem key={s} value={s} className="capitalize">{s}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="grid gap-1"><Label className="text-xs">Source</Label>
                  <Select value={filters.source || "__all"} onValueChange={(v) => setFilters({ ...filters, source: v === "__all" ? "" : v })}>
                    <SelectTrigger className="h-8"><SelectValue placeholder="Any" /></SelectTrigger>
                    <SelectContent><SelectItem value="__all">Any</SelectItem>{SOURCES.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="grid gap-1"><Label className="text-xs">Work Mode</Label>
                  <Select value={filters.work_mode || "__all"} onValueChange={(v) => setFilters({ ...filters, work_mode: v === "__all" ? "" : v })}>
                    <SelectTrigger className="h-8"><SelectValue placeholder="Any" /></SelectTrigger>
                    <SelectContent><SelectItem value="__all">Any</SelectItem>{WORK_MODES.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="grid gap-1"><Label className="text-xs">Location</Label>
                  <Input value={filters.location} onChange={(e) => setFilters({ ...filters, location: e.target.value })} className="h-8" placeholder="City" />
                </div>
                <div className="grid gap-1"><Label className="text-xs">From</Label>
                  <Input type="date" value={filters.from} onChange={(e) => setFilters({ ...filters, from: e.target.value })} className="h-8" />
                </div>
                <div className="grid gap-1"><Label className="text-xs">To</Label>
                  <Input type="date" value={filters.to} onChange={(e) => setFilters({ ...filters, to: e.target.value })} className="h-8" />
                </div>
              </div>
              <Button variant="ghost" size="sm" onClick={() => setFilters({ status: "", source: "", location: "", work_mode: "", from: "", to: "" })}>Clear all</Button>
            </div>
          </PopoverContent>
        </Popover>

        {selected.size > 0 && (
          <>
            <div className="text-sm text-muted-foreground pl-1">{selected.size} selected</div>
            <Select onValueChange={bulkStatus}>
              <SelectTrigger className="h-8 w-40"><SelectValue placeholder="Set status…" /></SelectTrigger>
              <SelectContent>{STATUSES.map(s => <SelectItem key={s} value={s} className="capitalize">{s}</SelectItem>)}</SelectContent>
            </Select>
            <Button size="sm" variant="destructive" onClick={bulkDelete}><Trash2 className="h-4 w-4 mr-1" />Delete</Button>
          </>
        )}

        <div className="flex-1" />
        <Button variant="outline" size="sm" onClick={downloadTemplate}><Download className="h-4 w-4 mr-1" />Template</Button>
        <Button variant="outline" size="sm" onClick={exportCSV}><Download className="h-4 w-4 mr-1" />Export</Button>
        <input ref={fileRef} type="file" accept=".csv" className="hidden" onChange={(e) => e.target.files?.[0] && onFile(e.target.files[0])} />
        <Button variant="outline" size="sm" disabled={busy} onClick={() => fileRef.current?.click()}><Upload className="h-4 w-4 mr-1" />{busy ? "Importing…" : "Import"}</Button>
        <Button size="sm" onClick={() => setOpen(true)}><Plus className="h-4 w-4 mr-1" />Add Application</Button>
      </div>

      <Card className="border-0 shadow-[var(--shadow-card)] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-secondary/60 text-xs uppercase text-muted-foreground">
              <tr className="text-left">
                <th className="px-3 py-3 w-8"><Checkbox checked={filtered.length > 0 && selected.size === filtered.length} onCheckedChange={toggleAll} /></th>
                <th className="px-4 py-3">Position</th>
                <th className="px-4 py-3">Company</th>
                <th className="px-4 py-3">Location</th>
                <th className="px-4 py-3">CTC</th>
                <th className="px-4 py-3">Source</th>
                <th className="px-4 py-3">Applied</th>
                <th className="px-4 py-3">Next Follow-up</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 w-24"></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((a: any) => (
                <tr key={a.id} className="border-t hover:bg-secondary/30">
                  <td className="px-3 py-3"><Checkbox checked={selected.has(a.id)} onCheckedChange={() => toggle(a.id)} /></td>
                  <td className="px-4 py-3 font-medium">{a.job_title}</td>
                  <td className="px-4 py-3">{a.company_name ?? a.clients?.name ?? "—"}</td>
                  <td className="px-4 py-3 text-muted-foreground">{a.location ?? "—"}</td>
                  <td className="px-4 py-3">{a.ctc_offered ?? "—"}</td>
                  <td className="px-4 py-3"><Badge variant="outline" className="text-xs">{a.source ?? "—"}</Badge></td>
                  <td className="px-4 py-3 text-muted-foreground">{a.applied_date}</td>
                  <td className="px-4 py-3 text-muted-foreground">{a.next_followup ?? "—"}</td>
                  <td className="px-4 py-3"><StatusBadge status={a.status} /></td>
                  <td className="px-4 py-3">
                    <div className="flex gap-1">
                      <Button size="icon" variant="ghost" title="Timeline" onClick={() => setTimelineApp(a)}><History className="h-4 w-4" /></Button>
                      <Button size="icon" variant="ghost" onClick={() => deleteRow(a.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && <tr><td colSpan={10} className="py-10 text-center text-muted-foreground">No applications match.</td></tr>}
            </tbody>
          </table>
        </div>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Add Job Application</DialogTitle>
            <DialogDescription>Log a new application you've submitted.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-1.5"><Label>Position *</Label><Input value={form.job_title} onChange={(e) => setForm({ ...form, job_title: e.target.value })} /></div>
              <div className="grid gap-1.5"><Label>Company</Label><Input value={form.company_name} onChange={(e) => setForm({ ...form, company_name: e.target.value })} /></div>
              <div className="grid gap-1.5"><Label>Location</Label><Input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} /></div>
              <div className="grid gap-1.5"><Label>CTC / Package</Label><Input value={form.ctc_offered} onChange={(e) => setForm({ ...form, ctc_offered: e.target.value })} /></div>
              <div className="grid gap-1.5"><Label>Source</Label>
                <Select value={form.source} onValueChange={(v) => setForm({ ...form, source: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{SOURCES.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="grid gap-1.5"><Label>Work Mode</Label>
                <Select value={form.work_mode || "__none"} onValueChange={(v) => setForm({ ...form, work_mode: v === "__none" ? "" : v })}>
                  <SelectTrigger><SelectValue placeholder="—" /></SelectTrigger>
                  <SelectContent><SelectItem value="__none">—</SelectItem>{WORK_MODES.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="grid gap-1.5"><Label>Applied Date</Label><Input type="date" value={form.applied_date} onChange={(e) => setForm({ ...form, applied_date: e.target.value })} /></div>
              <div className="grid gap-1.5"><Label>Next Follow-up</Label><Input type="date" value={form.next_followup} onChange={(e) => setForm({ ...form, next_followup: e.target.value })} /></div>
              <div className="grid gap-1.5"><Label>Experience</Label><Input value={form.experience} onChange={(e) => setForm({ ...form, experience: e.target.value })} placeholder="e.g. 5 yrs" /></div>
              <div className="grid gap-1.5"><Label>Recruiter</Label><Input value={form.recruiter} onChange={(e) => setForm({ ...form, recruiter: e.target.value })} /></div>
              <div className="grid gap-1.5"><Label>Industry</Label><Input value={form.industry} onChange={(e) => setForm({ ...form, industry: e.target.value })} /></div>
              <div className="grid gap-1.5"><Label>Status</Label>
                <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{STATUSES.map(s => <SelectItem key={s} value={s} className="capitalize">{s}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={submitForm} disabled={busy}>{busy ? "Saving…" : "Save"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <TimelineDialog open={!!timelineApp} onOpenChange={(v) => !v && setTimelineApp(null)} application={timelineApp} clientId={clientId} />
    </div>
  );
}
