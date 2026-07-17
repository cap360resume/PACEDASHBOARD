import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { PageHeader } from "@/components/dashboard/primitives";
import { Mail, Phone, MessageCircle, Users, Download, Search, Pencil, Linkedin, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { useCurrentUser } from "@/hooks/use-current-user";

export const Route = createFileRoute("/_authenticated/hr-tracking")({ component: HrTracking });

const channelIcon: Record<string, any> = { email: Mail, phone: Phone, whatsapp: MessageCircle, meeting: Users, call: Phone, linkedin: Linkedin };
const CHANNELS = ["email", "phone", "whatsapp", "meeting", "call", "linkedin"];
const STATUSES = ["pending", "connected", "responded", "no_response", "not_interested"];

function toCSV(rows: any[]): string {
  const headers = ["Client", "Company", "HR Name", "Designation", "Email", "Phone", "LinkedIn", "Status", "Last Updated By", "Last Updated"];
  const esc = (v: any) => {
    const s = v == null ? "" : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const body = rows.map((r) => [
    r.clients?.name ?? "", r.company ?? "", r.hr_name, r.designation ?? "", r.email ?? "",
    r.phone ?? "", r.linkedin ?? "", r.connection_status ?? "", r.updater_email ?? "", r.updated_at ?? "",
  ].map(esc).join(","));
  return [headers.join(","), ...body].join("\n");
}

function HrTracking() {
  const qc = useQueryClient();
  const { role } = useCurrentUser();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [clientFilter, setClientFilter] = useState<string>("all");
  const [editRow, setEditRow] = useState<any | null>(null);

  const canManage = role === "admin" || role === "sub_admin";

  const { data: rows = [] } = useQuery({
    queryKey: ["hr-comm-all"],
    queryFn: async () => {
      const { data } = await supabase
        .from("hr_communications")
        .select("*, clients(name)")
        .order("updated_at", { ascending: false });
      const list = (data ?? []) as any[];
      const ids = Array.from(new Set(list.map((r) => r.updated_by).filter(Boolean)));
      if (ids.length) {
        const { data: profs } = await supabase.from("profiles").select("id, email, full_name").in("id", ids);
        const map = new Map<string, any>((profs ?? []).map((p: any) => [p.id, p]));
        list.forEach((r) => {
          const p = map.get(r.updated_by);
          r.updater_email = p?.full_name || p?.email || null;
        });
      }
      return list;
    },
  });

  // Realtime sync
  useEffect(() => {
    const ch = supabase
      .channel("hr-comm-live")
      .on("postgres_changes", { event: "*", schema: "public", table: "hr_communications" }, () => {
        qc.invalidateQueries({ queryKey: ["hr-comm-all"] });
      })
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [qc]);

  const clientOptions = useMemo(() => {
    const m = new Map<string, string>();
    rows.forEach((r: any) => r.clients?.name && m.set(r.client_id, r.clients.name));
    return Array.from(m, ([id, name]) => ({ id, name }));
  }, [rows]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r: any) => {
      if (statusFilter !== "all" && r.connection_status !== statusFilter) return false;
      if (clientFilter !== "all" && r.client_id !== clientFilter) return false;
      if (!q) return true;
      return [r.hr_name, r.company, r.clients?.name, r.designation, r.email, r.phone, r.linkedin]
        .some((v) => v && String(v).toLowerCase().includes(q));
    });
  }, [rows, search, statusFilter, clientFilter]);

  const stats = useMemo(() => {
    const g: Record<string, number> = {};
    rows.forEach((r: any) => { g[r.channel] = (g[r.channel] ?? 0) + 1; });
    return g;
  }, [rows]);

  const exportCSV = () => {
    const blob = new Blob([toCSV(filtered)], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = "hr-connects.csv"; a.click();
    URL.revokeObjectURL(url);
  };

  const saveEdit = async () => {
    if (!editRow) return;
    const { id, clients, updater_email, ...patch } = editRow;
    const { error } = await supabase.from("hr_communications").update(patch).eq("id", id);
    if (error) { toast.error(error.message); return; }
    toast.success("Updated — synced to client dashboard");
    setEditRow(null);
    qc.invalidateQueries({ queryKey: ["hr-comm-all"] });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <PageHeader title="HR Connects (Centralized)" subtitle="All HR contacts across every client — synced live" />
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => qc.invalidateQueries({ queryKey: ["hr-comm-all"] })}>
            <RefreshCw className="h-4 w-4 mr-2" />Refresh
          </Button>
          <Button onClick={exportCSV} style={{ background: "var(--gradient-primary)" }}>
            <Download className="h-4 w-4 mr-2" />Export
          </Button>
        </div>
      </div>

      <div className="grid gap-4 grid-cols-2 md:grid-cols-5">
        <Card className="p-5 border-0 shadow-[var(--shadow-card)]">
          <div className="text-xs text-muted-foreground">Total Contacts</div>
          <div className="text-3xl font-bold mt-1">{rows.length}</div>
        </Card>
        {Object.entries(stats).slice(0, 4).map(([ch, n]) => {
          const Icon = channelIcon[ch] ?? Mail;
          return (
            <Card key={ch} className="p-5 border-0 shadow-[var(--shadow-card)]">
              <div className="flex items-center gap-3">
                <div className="h-11 w-11 rounded-xl grid place-items-center text-primary" style={{ background: "var(--primary-soft)" }}>
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <div className="text-xs text-muted-foreground capitalize">{ch}</div>
                  <div className="text-2xl font-bold">{n}</div>
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      <Card className="p-4 border-0 shadow-[var(--shadow-card)]">
        <div className="flex gap-3 flex-wrap items-center">
          <div className="relative flex-1 min-w-[240px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Search HR, company, email, phone…" className="pl-9" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <Select value={clientFilter} onValueChange={setClientFilter}>
            <SelectTrigger className="w-[180px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Clients</SelectItem>
              {clientOptions.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[180px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              {STATUSES.map((s) => <SelectItem key={s} value={s} className="capitalize">{s.replace(/_/g, " ")}</SelectItem>)}
            </SelectContent>
          </Select>
          <div className="text-xs text-muted-foreground ml-auto">{filtered.length} of {rows.length}</div>
        </div>
      </Card>

      <Card className="border-0 shadow-[var(--shadow-card)] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-secondary/60 text-xs uppercase text-muted-foreground">
              <tr className="text-left">
                <th className="px-4 py-3 font-medium">Client</th>
                <th className="px-4 py-3 font-medium">Company</th>
                <th className="px-4 py-3 font-medium">HR Name</th>
                <th className="px-4 py-3 font-medium">Designation</th>
                <th className="px-4 py-3 font-medium">Email</th>
                <th className="px-4 py-3 font-medium">Phone</th>
                <th className="px-4 py-3 font-medium">LinkedIn</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Updated By</th>
                <th className="px-4 py-3 font-medium">Updated</th>
                <th className="px-4 py-3 w-12"></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((r: any) => (
                <tr key={r.id} className="border-t hover:bg-secondary/30">
                  <td className="px-4 py-3 font-medium">{r.clients?.name ?? "—"}</td>
                  <td className="px-4 py-3 text-muted-foreground">{r.company ?? "—"}</td>
                  <td className="px-4 py-3">{r.hr_name}</td>
                  <td className="px-4 py-3 text-muted-foreground">{r.designation ?? "—"}</td>
                  <td className="px-4 py-3">
                    {r.email ? <a href={`mailto:${r.email}`} className="text-primary hover:underline">{r.email}</a> : "—"}
                  </td>
                  <td className="px-4 py-3">{r.phone ?? "—"}</td>
                  <td className="px-4 py-3">
                    {r.linkedin ? <a href={r.linkedin} target="_blank" rel="noreferrer" className="text-primary inline-flex items-center gap-1 hover:underline"><Linkedin className="h-3.5 w-3.5" />Profile</a> : "—"}
                  </td>
                  <td className="px-4 py-3"><Badge variant="outline" className="capitalize">{r.connection_status ?? "pending"}</Badge></td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">{r.updater_email ?? "—"}</td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">{r.updated_at ? new Date(r.updated_at).toLocaleString() : "—"}</td>
                  <td className="px-4 py-3">
                    {canManage && (
                      <Button size="icon" variant="ghost" onClick={() => setEditRow({ ...r })}><Pencil className="h-4 w-4" /></Button>
                    )}
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr><td colSpan={11} className="py-10 text-center text-muted-foreground">No HR contacts match your filters</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <Dialog open={!!editRow} onOpenChange={(o) => !o && setEditRow(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit HR Contact</DialogTitle>
            <DialogDescription>Changes sync in real time to the client's dashboard.</DialogDescription>
          </DialogHeader>
          {editRow && (
            <div className="grid gap-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="grid gap-1.5"><Label>HR Name</Label><Input value={editRow.hr_name ?? ""} onChange={(e) => setEditRow({ ...editRow, hr_name: e.target.value })} /></div>
                <div className="grid gap-1.5"><Label>Designation</Label><Input value={editRow.designation ?? ""} onChange={(e) => setEditRow({ ...editRow, designation: e.target.value })} /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="grid gap-1.5"><Label>Company</Label><Input value={editRow.company ?? ""} onChange={(e) => setEditRow({ ...editRow, company: e.target.value })} /></div>
                <div className="grid gap-1.5">
                  <Label>Channel</Label>
                  <Select value={editRow.channel ?? "email"} onValueChange={(v) => setEditRow({ ...editRow, channel: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{CHANNELS.map((c) => <SelectItem key={c} value={c} className="capitalize">{c}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="grid gap-1.5"><Label>Email</Label><Input value={editRow.email ?? ""} onChange={(e) => setEditRow({ ...editRow, email: e.target.value })} /></div>
                <div className="grid gap-1.5"><Label>Phone</Label><Input value={editRow.phone ?? ""} onChange={(e) => setEditRow({ ...editRow, phone: e.target.value })} /></div>
              </div>
              <div className="grid gap-1.5"><Label>LinkedIn URL</Label><Input value={editRow.linkedin ?? ""} onChange={(e) => setEditRow({ ...editRow, linkedin: e.target.value })} placeholder="https://linkedin.com/in/…" /></div>
              <div className="grid grid-cols-2 gap-3">
                <div className="grid gap-1.5">
                  <Label>Status</Label>
                  <Select value={editRow.connection_status ?? "pending"} onValueChange={(v) => setEditRow({ ...editRow, connection_status: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{STATUSES.map((s) => <SelectItem key={s} value={s} className="capitalize">{s.replace(/_/g, " ")}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="grid gap-1.5"><Label>Next Follow-up</Label><Input type="date" value={editRow.next_follow_up ?? ""} onChange={(e) => setEditRow({ ...editRow, next_follow_up: e.target.value || null })} /></div>
              </div>
              <div className="grid gap-1.5"><Label>Notes / Remarks</Label><Textarea rows={3} value={editRow.remarks ?? editRow.notes ?? ""} onChange={(e) => setEditRow({ ...editRow, remarks: e.target.value })} /></div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditRow(null)}>Cancel</Button>
            <Button onClick={saveEdit}>Save & Sync</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
