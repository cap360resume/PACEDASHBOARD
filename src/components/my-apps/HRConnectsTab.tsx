import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Mail, Phone, Linkedin, Plus, Trash2, MessageCircle } from "lucide-react";
import { toast } from "sonner";

const CHANNELS = ["email", "phone", "whatsapp", "linkedin", "meeting", "call"];
const STATUSES = ["pending", "connected", "responded", "no_response", "not_interested"];
const iconMap: Record<string, any> = { email: Mail, phone: Phone, call: Phone, whatsapp: MessageCircle, linkedin: Linkedin, meeting: Phone };

const empty = { hr_name: "", designation: "", company: "", email: "", phone: "", channel: "email", connection_status: "pending", last_contact: "", next_follow_up: "", remarks: "" };

export function HRConnectsTab({ clientId, search }: { clientId: string | null; search: string }) {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ ...empty });
  const [busy, setBusy] = useState(false);

  const { data: rows = [] } = useQuery({
    queryKey: ["my-hr", clientId],
    enabled: !!clientId,
    queryFn: async () => (await supabase.from("hr_communications").select("*").eq("client_id", clientId!).order("next_follow_up", { ascending: true, nullsFirst: false })).data ?? [],
  });

  const filtered = useMemo(() => {
    const s = search.trim().toLowerCase();
    if (!s) return rows;
    return rows.filter((r: any) => `${r.hr_name} ${r.designation ?? ""} ${r.company ?? ""} ${r.email ?? ""} ${r.phone ?? ""}`.toLowerCase().includes(s));
  }, [rows, search]);

  const submit = async () => {
    if (!clientId) return toast.error("No client linked");
    if (!form.hr_name.trim()) return toast.error("Name required");
    setBusy(true);
    try {
      const { error } = await supabase.from("hr_communications").insert({
        client_id: clientId, hr_name: form.hr_name.trim(),
        designation: form.designation || null, company: form.company || null,
        email: form.email || null, phone: form.phone || null,
        channel: form.channel, connection_status: form.connection_status,
        last_contact: form.last_contact || null, next_follow_up: form.next_follow_up || null,
        remarks: form.remarks || null,
      } as any);
      if (error) throw error;
      toast.success("Contact added"); setOpen(false); setForm({ ...empty });
      qc.invalidateQueries({ queryKey: ["my-hr"] });
    } catch (e: any) { toast.error(e.message ?? "Failed"); } finally { setBusy(false); }
  };
  const del = async (id: string) => {
    if (!confirm("Delete contact?")) return;
    const { error } = await supabase.from("hr_communications").delete().eq("id", id);
    if (error) return toast.error(error.message);
    qc.invalidateQueries({ queryKey: ["my-hr"] });
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Button size="sm" onClick={() => setOpen(true)}><Plus className="h-4 w-4 mr-1" />Add HR Contact</Button>
      </div>
      <Card className="border-0 shadow-[var(--shadow-card)] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-secondary/60 text-xs uppercase text-muted-foreground">
              <tr className="text-left">
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Designation</th>
                <th className="px-4 py-3">Company</th>
                <th className="px-4 py-3">Email / Phone</th>
                <th className="px-4 py-3">Channel</th>
                <th className="px-4 py-3">Last Contact</th>
                <th className="px-4 py-3">Follow-up</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 w-12"></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((r: any) => {
                const Icon = iconMap[String(r.channel).toLowerCase()] ?? Mail;
                return (
                  <tr key={r.id} className="border-t hover:bg-secondary/30">
                    <td className="px-4 py-3 font-medium">{r.hr_name}</td>
                    <td className="px-4 py-3 text-muted-foreground">{r.designation ?? "—"}</td>
                    <td className="px-4 py-3">{r.company ?? "—"}</td>
                    <td className="px-4 py-3 text-xs text-muted-foreground">
                      {r.email && <div>{r.email}</div>}
                      {r.phone && <div>{r.phone}</div>}
                      {!r.email && !r.phone && "—"}
                    </td>
                    <td className="px-4 py-3"><span className="inline-flex items-center gap-1.5 capitalize"><Icon className="h-3.5 w-3.5" />{r.channel}</span></td>
                    <td className="px-4 py-3 text-muted-foreground">{r.last_contact ?? "—"}</td>
                    <td className="px-4 py-3 text-muted-foreground">{r.next_follow_up ?? "—"}</td>
                    <td className="px-4 py-3"><Badge variant="outline" className="capitalize">{r.connection_status ?? "pending"}</Badge></td>
                    <td className="px-4 py-3"><Button size="icon" variant="ghost" onClick={() => del(r.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button></td>
                  </tr>
                );
              })}
              {filtered.length === 0 && <tr><td colSpan={9} className="py-10 text-center text-muted-foreground">No HR contacts yet</td></tr>}
            </tbody>
          </table>
        </div>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader><DialogTitle>Add HR Contact</DialogTitle><DialogDescription>Multiple HRs can be added to the same company.</DialogDescription></DialogHeader>
          <div className="grid gap-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-1.5"><Label>Name *</Label><Input value={form.hr_name} onChange={(e) => setForm({ ...form, hr_name: e.target.value })} /></div>
              <div className="grid gap-1.5"><Label>Designation</Label><Input value={form.designation} onChange={(e) => setForm({ ...form, designation: e.target.value })} /></div>
              <div className="grid gap-1.5"><Label>Company</Label><Input value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} /></div>
              <div className="grid gap-1.5"><Label>Channel</Label>
                <Select value={form.channel} onValueChange={(v) => setForm({ ...form, channel: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{CHANNELS.map(c => <SelectItem key={c} value={c} className="capitalize">{c}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="grid gap-1.5"><Label>Email</Label><Input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
              <div className="grid gap-1.5"><Label>Phone</Label><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
              <div className="grid gap-1.5"><Label>Last Contact</Label><Input type="date" value={form.last_contact} onChange={(e) => setForm({ ...form, last_contact: e.target.value })} /></div>
              <div className="grid gap-1.5"><Label>Follow-up</Label><Input type="date" value={form.next_follow_up} onChange={(e) => setForm({ ...form, next_follow_up: e.target.value })} /></div>
              <div className="grid gap-1.5 col-span-2"><Label>Response Status</Label>
                <Select value={form.connection_status} onValueChange={(v) => setForm({ ...form, connection_status: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{STATUSES.map(s => <SelectItem key={s} value={s} className="capitalize">{s.replace(/_/g, " ")}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="grid gap-1.5 col-span-2"><Label>Notes</Label><Textarea rows={2} value={form.remarks} onChange={(e) => setForm({ ...form, remarks: e.target.value })} /></div>
            </div>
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
