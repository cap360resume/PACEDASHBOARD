import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { useEffectiveClient } from "@/hooks/use-effective-client";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { PageHeader } from "@/components/dashboard/primitives";
import { Badge } from "@/components/ui/badge";
import { Mail, Phone, MessageCircle, Linkedin, Upload, Download, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/my-hr-connects")({ component: MyHRConnects });

const channelIcon: Record<string, any> = {
  email: Mail, phone: Phone, call: Phone, whatsapp: MessageCircle, linkedin: Linkedin, meeting: Phone,
};
const VALID_CHANNELS = ["email", "phone", "whatsapp", "meeting", "call", "linkedin"];
const STATUSES = ["pending", "connected", "responded", "no_response", "not_interested"];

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
  const headers = ["Hiring Manager", "Designation", "Company", "Channel", "Connection Status", "Follow Up", "Remarks"];
  const esc = (v: any) => {
    const s = v == null ? "" : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const body = rows.map((r) => [r.hr_name, r.designation ?? "", r.company ?? r.clients?.name ?? "", r.channel ?? "", r.connection_status ?? "", r.next_follow_up ?? "", r.remarks ?? r.notes ?? ""].map(esc).join(","));
  return [headers.join(","), ...body].join("\n");
}

const emptyForm = { hr_name: "", designation: "", company: "", channel: "email", connection_status: "pending", next_follow_up: "", last_contact: "", remarks: "" };

function MyHRConnects() {
  const qc = useQueryClient();
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ ...emptyForm });
  const { clientId } = useEffectiveClient();

  const { data: rows = [] } = useQuery({
    queryKey: ["my-hr-connects", clientId],
    enabled: !!clientId,
    queryFn: async () => (await supabase.from("hr_communications").select("*, clients(name)").eq("client_id", clientId!).order("next_follow_up", { ascending: true, nullsFirst: false })).data ?? [],
  });

  useEffect(() => {
    if (!clientId) return;
    const ch = supabase
      .channel(`hr-client-${clientId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "hr_communications", filter: `client_id=eq.${clientId}` }, () => {
        qc.invalidateQueries({ queryKey: ["my-hr-connects", clientId] });
      })
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [clientId, qc]);


  const exportCSV = () => {
    const blob = new Blob([toCSV(rows)], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = "hr-connects.csv"; a.click();
    URL.revokeObjectURL(url);
  };

  const downloadTemplate = () => {
    const csv = "hr_name,designation,company,channel,connection_status,next_follow_up,remarks\nJane Doe,Talent Acquisition Lead,Acme Corp,linkedin,pending,2026-02-01,Discussed JD";
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = "hr-connects-template.csv"; a.click();
    URL.revokeObjectURL(url);
  };

  const onFile = async (file: File) => {
    if (!clientId) { toast.error("Your account isn't linked to a client profile yet"); return; }
    setBusy(true);
    try {
      const parsed = parseCSV(await file.text());
      if (!parsed.length) { toast.error("No rows found"); return; }
      const payload = parsed.map((r) => {
        const ch = (r.channel || "email").toLowerCase();
        return {
          client_id: clientId,
          hr_name: r.hr_name || r.name || "",
          designation: r.designation || r.title || null,
          company: r.company || r.client || null,
          channel: VALID_CHANNELS.includes(ch) ? ch : "email",
          connection_status: r.connection_status || r.status || "pending",
          next_follow_up: r.next_follow_up || null,
          last_contact: r.last_contact || null,
          remarks: r.remarks || r.notes || null,
        };
      }).filter((r) => r.hr_name);
      const { error } = await supabase.from("hr_communications").insert(payload as any);
      if (error) throw error;
      toast.success(`Imported ${payload.length} contacts`);
      qc.invalidateQueries({ queryKey: ["my-hr-connects"] });
    } catch (e: any) {
      toast.error(e.message ?? "Import failed");
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const submitForm = async () => {
    if (!clientId) { toast.error("Your account isn't linked to a client profile yet"); return; }
    if (!form.hr_name.trim()) { toast.error("Hiring Manager name is required"); return; }
    setBusy(true);
    try {
      const { error } = await supabase.from("hr_communications").insert({
        client_id: clientId,
        hr_name: form.hr_name.trim(),
        designation: form.designation || null,
        company: form.company || null,
        channel: form.channel,
        connection_status: form.connection_status || "pending",
        next_follow_up: form.next_follow_up || null,
        last_contact: form.last_contact || null,
        remarks: form.remarks || null,
      } as any);
      if (error) throw error;
      toast.success("Contact added");
      setOpen(false);
      setForm({ ...emptyForm });
      qc.invalidateQueries({ queryKey: ["my-hr-connects"] });
    } catch (e: any) {
      toast.error(e.message ?? "Failed to add");
    } finally {
      setBusy(false);
    }
  };

  const deleteRow = async (id: string) => {
    if (!confirm("Delete this contact?")) return;
    const { error } = await supabase.from("hr_communications").delete().eq("id", id);
    if (error) { toast.error(error.message); return; }
    toast.success("Deleted");
    qc.invalidateQueries({ queryKey: ["my-hr-connects"] });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <PageHeader title="HR / Hiring Manager Connects" subtitle={`${rows.length} contacts`} />
        <div className="flex gap-2 flex-wrap">
          <Button variant="outline" size="sm" onClick={downloadTemplate}><Download className="h-4 w-4 mr-1" />Template</Button>
          <Button variant="outline" size="sm" onClick={exportCSV}><Download className="h-4 w-4 mr-1" />Export</Button>
          <input ref={fileRef} type="file" accept=".csv" className="hidden" onChange={(e) => e.target.files?.[0] && onFile(e.target.files[0])} />
          <Button variant="outline" size="sm" disabled={busy} onClick={() => fileRef.current?.click()}><Upload className="h-4 w-4 mr-1" />{busy ? "Importing…" : "Import"}</Button>
          <Button size="sm" onClick={() => setOpen(true)}><Plus className="h-4 w-4 mr-1" />Add Contact</Button>
        </div>
      </div>

      <Card className="border-0 shadow-[var(--shadow-card)] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-secondary/60 text-xs uppercase text-muted-foreground">
              <tr className="text-left">
                <th className="px-4 py-3">Hiring Manager</th>
                <th className="px-4 py-3">Designation</th>
                <th className="px-4 py-3">Company</th>
                <th className="px-4 py-3">Contact</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Follow-up</th>
                <th className="px-4 py-3">Remarks</th>
                <th className="px-4 py-3 w-12"></th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r: any) => {
                const Icon = channelIcon[String(r.channel).toLowerCase()] ?? Mail;
                return (
                  <tr key={r.id} className="border-t hover:bg-secondary/30">
                    <td className="px-4 py-3 font-medium">{r.hr_name}</td>
                    <td className="px-4 py-3 text-muted-foreground">{r.designation ?? "—"}</td>
                    <td className="px-4 py-3">{r.company ?? r.clients?.name ?? "—"}</td>
                    <td className="px-4 py-3"><span className="inline-flex items-center gap-1.5 capitalize"><Icon className="h-3.5 w-3.5" />{r.channel}</span></td>
                    <td className="px-4 py-3"><Badge variant="outline" className="capitalize">{r.connection_status ?? "pending"}</Badge></td>
                    <td className="px-4 py-3 text-muted-foreground">{r.next_follow_up ?? "—"}</td>
                    <td className="px-4 py-3 text-muted-foreground max-w-xs truncate">{r.remarks ?? r.notes ?? "—"}</td>
                    <td className="px-4 py-3"><Button size="icon" variant="ghost" onClick={() => deleteRow(r.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button></td>
                  </tr>
                );
              })}
              {rows.length === 0 && <tr><td colSpan={8} className="py-10 text-center text-muted-foreground">No HR connects yet</td></tr>}
            </tbody>
          </table>
        </div>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Add HR / Hiring Manager Contact</DialogTitle>
            <DialogDescription>Log a new outreach or relationship.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-3">
            <div className="grid gap-1.5">
              <Label>Hiring Manager Name *</Label>
              <Input value={form.hr_name} onChange={(e) => setForm({ ...form, hr_name: e.target.value })} placeholder="Jane Doe" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-1.5">
                <Label>Designation</Label>
                <Input value={form.designation} onChange={(e) => setForm({ ...form, designation: e.target.value })} placeholder="Talent Lead" />
              </div>
              <div className="grid gap-1.5">
                <Label>Company</Label>
                <Input value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} placeholder="Acme Corp" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-1.5">
                <Label>Contact Method</Label>
                <Select value={form.channel} onValueChange={(v) => setForm({ ...form, channel: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {VALID_CHANNELS.map((c) => <SelectItem key={c} value={c} className="capitalize">{c}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid gap-1.5">
                <Label>Status</Label>
                <Select value={form.connection_status} onValueChange={(v) => setForm({ ...form, connection_status: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {STATUSES.map((s) => <SelectItem key={s} value={s} className="capitalize">{s.replace(/_/g, " ")}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-1.5">
                <Label>Last Contact</Label>
                <Input type="date" value={form.last_contact} onChange={(e) => setForm({ ...form, last_contact: e.target.value })} />
              </div>
              <div className="grid gap-1.5">
                <Label>Follow-up Date</Label>
                <Input type="date" value={form.next_follow_up} onChange={(e) => setForm({ ...form, next_follow_up: e.target.value })} />
              </div>
            </div>
            <div className="grid gap-1.5">
              <Label>Remarks</Label>
              <Textarea rows={3} value={form.remarks} onChange={(e) => setForm({ ...form, remarks: e.target.value })} placeholder="Notes from the conversation" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)} disabled={busy}>Cancel</Button>
            <Button onClick={submitForm} disabled={busy}>{busy ? "Saving…" : "Save Contact"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
