import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Plus, Trash2, ExternalLink } from "lucide-react";
import { toast } from "sonner";

const HIRING_STATUS = ["researching", "actively_hiring", "not_hiring", "on_hold"];
const STAGES = ["target", "researching", "hr_connected", "applied", "in_process", "offer", "closed_won", "closed_lost"];
const stageTone: Record<string, string> = {
  target: "bg-neutral-100 text-neutral-700",
  researching: "bg-sky-100 text-sky-700",
  hr_connected: "bg-violet-100 text-violet-700",
  applied: "bg-blue-100 text-blue-700",
  in_process: "bg-amber-100 text-amber-700",
  offer: "bg-pink-100 text-pink-700",
  closed_won: "bg-emerald-100 text-emerald-700",
  closed_lost: "bg-rose-100 text-rose-700",
};

const empty = { company_name: "", industry: "", location: "", country: "", website: "", hiring_status: "researching", current_stage: "target", remarks: "" };

export function TargetCompaniesTab({ clientId, search }: { clientId: string | null; search: string }) {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ ...empty });
  const [busy, setBusy] = useState(false);

  const { data: rows = [] } = useQuery({
    queryKey: ["target-companies", clientId],
    enabled: !!clientId,
    queryFn: async () => (await (supabase as any).from("target_companies").select("*").eq("client_id", clientId!).order("last_activity", { ascending: false, nullsFirst: false })).data ?? [],
  });
  const { data: apps = [] } = useQuery({
    queryKey: ["my-apps", clientId],
    enabled: !!clientId,
    queryFn: async () => (await supabase.from("applications").select("company_name,id").eq("client_id", clientId!)).data ?? [],
  });
  const { data: hrs = [] } = useQuery({
    queryKey: ["my-hr", clientId],
    enabled: !!clientId,
    queryFn: async () => (await supabase.from("hr_communications").select("company,id").eq("client_id", clientId!)).data ?? [],
  });

  const enriched = useMemo(() => {
    const s = search.trim().toLowerCase();
    return rows
      .map((c: any) => {
        const name = String(c.company_name).toLowerCase();
        const appsCount = apps.filter((a: any) => (a.company_name ?? "").toLowerCase() === name).length;
        const hrCount = hrs.filter((h: any) => (h.company ?? "").toLowerCase() === name).length;
        return { ...c, appsCount, hrCount };
      })
      .filter((c: any) => !s || `${c.company_name} ${c.industry ?? ""} ${c.location ?? ""} ${c.country ?? ""}`.toLowerCase().includes(s));
  }, [rows, apps, hrs, search]);

  const submit = async () => {
    if (!clientId) return toast.error("No client linked");
    if (!form.company_name.trim()) return toast.error("Company required");
    setBusy(true);
    try {
      const { error } = await (supabase as any).from("target_companies").insert({
        ...form,
        company_name: form.company_name.trim(),
        client_id: clientId,
        last_activity: new Date().toISOString().slice(0, 10),
      });
      if (error) throw error;
      toast.success("Company added"); setOpen(false); setForm({ ...empty });
      qc.invalidateQueries({ queryKey: ["target-companies"] });
    } catch (e: any) { toast.error(e.message ?? "Failed"); } finally { setBusy(false); }
  };
  const del = async (id: string) => {
    if (!confirm("Remove company?")) return;
    const { error } = await (supabase as any).from("target_companies").delete().eq("id", id);
    if (error) return toast.error(error.message);
    qc.invalidateQueries({ queryKey: ["target-companies"] });
  };
  const updateStage = async (id: string, stage: string) => {
    const { error } = await (supabase as any).from("target_companies").update({ current_stage: stage, last_activity: new Date().toISOString().slice(0, 10) }).eq("id", id);
    if (error) return toast.error(error.message);
    qc.invalidateQueries({ queryKey: ["target-companies"] });
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button size="sm" onClick={() => setOpen(true)}><Plus className="h-4 w-4 mr-1" />Add Company</Button>
      </div>
      <Card className="border-0 shadow-[var(--shadow-card)] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-secondary/60 text-xs uppercase text-muted-foreground">
              <tr className="text-left">
                <th className="px-4 py-3">Company</th>
                <th className="px-4 py-3">Industry</th>
                <th className="px-4 py-3">Location</th>
                <th className="px-4 py-3">Country</th>
                <th className="px-4 py-3">Hiring</th>
                <th className="px-4 py-3">Applications</th>
                <th className="px-4 py-3">HR Connected</th>
                <th className="px-4 py-3">Last Activity</th>
                <th className="px-4 py-3">Stage</th>
                <th className="px-4 py-3 w-12"></th>
              </tr>
            </thead>
            <tbody>
              {enriched.map((c: any) => (
                <tr key={c.id} className="border-t hover:bg-secondary/30">
                  <td className="px-4 py-3 font-medium">
                    <div className="flex items-center gap-2">
                      {c.company_name}
                      {c.website && <a href={c.website.startsWith("http") ? c.website : `https://${c.website}`} target="_blank" rel="noreferrer"><ExternalLink className="h-3.5 w-3.5 text-muted-foreground" /></a>}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">{c.industry ?? "—"}</td>
                  <td className="px-4 py-3">{c.location ?? "—"}</td>
                  <td className="px-4 py-3 text-muted-foreground">{c.country ?? "—"}</td>
                  <td className="px-4 py-3"><Badge variant="outline" className="capitalize text-xs">{(c.hiring_status ?? "researching").replace(/_/g, " ")}</Badge></td>
                  <td className="px-4 py-3 text-center">{c.appsCount}</td>
                  <td className="px-4 py-3 text-center">{c.hrCount}</td>
                  <td className="px-4 py-3 text-muted-foreground">{c.last_activity ?? "—"}</td>
                  <td className="px-4 py-3">
                    <Select value={c.current_stage ?? "target"} onValueChange={(v) => updateStage(c.id, v)}>
                      <SelectTrigger className="h-7 border-0 p-0 bg-transparent">
                        <span className={`inline-flex px-2.5 py-1 rounded-md text-xs font-medium capitalize ${stageTone[c.current_stage ?? "target"] ?? "bg-secondary"}`}>{String(c.current_stage ?? "target").replace(/_/g, " ")}</span>
                      </SelectTrigger>
                      <SelectContent>{STAGES.map(s => <SelectItem key={s} value={s} className="capitalize">{s.replace(/_/g, " ")}</SelectItem>)}</SelectContent>
                    </Select>
                  </td>
                  <td className="px-4 py-3"><Button size="icon" variant="ghost" onClick={() => del(c.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button></td>
                </tr>
              ))}
              {enriched.length === 0 && <tr><td colSpan={10} className="py-10 text-center text-muted-foreground">No target companies yet</td></tr>}
            </tbody>
          </table>
        </div>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader><DialogTitle>Add Target Company</DialogTitle></DialogHeader>
          <div className="grid gap-3 grid-cols-2">
            <div className="grid gap-1.5 col-span-2"><Label>Company Name *</Label><Input value={form.company_name} onChange={(e) => setForm({ ...form, company_name: e.target.value })} /></div>
            <div className="grid gap-1.5"><Label>Industry</Label><Input value={form.industry} onChange={(e) => setForm({ ...form, industry: e.target.value })} /></div>
            <div className="grid gap-1.5"><Label>Website</Label><Input value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} placeholder="https://" /></div>
            <div className="grid gap-1.5"><Label>Location</Label><Input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} /></div>
            <div className="grid gap-1.5"><Label>Country</Label><Input value={form.country} onChange={(e) => setForm({ ...form, country: e.target.value })} /></div>
            <div className="grid gap-1.5"><Label>Hiring Status</Label>
              <Select value={form.hiring_status} onValueChange={(v) => setForm({ ...form, hiring_status: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{HIRING_STATUS.map(s => <SelectItem key={s} value={s} className="capitalize">{s.replace(/_/g, " ")}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="grid gap-1.5"><Label>Current Stage</Label>
              <Select value={form.current_stage} onValueChange={(v) => setForm({ ...form, current_stage: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{STAGES.map(s => <SelectItem key={s} value={s} className="capitalize">{s.replace(/_/g, " ")}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="grid gap-1.5 col-span-2"><Label>Remarks</Label><Textarea rows={2} value={form.remarks} onChange={(e) => setForm({ ...form, remarks: e.target.value })} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={submit} disabled={busy}>{busy ? "Saving…" : "Save"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
