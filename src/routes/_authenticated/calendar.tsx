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
import { CalendarDays, Plus, Video, MapPin, Phone, Link2, Clock, Search, Pencil, Trash2, ChevronLeft, ChevronRight } from "lucide-react";
import { toast } from "sonner";
import { useCurrentUser } from "@/hooks/use-current-user";
import { useImpersonation } from "@/hooks/use-impersonation";

export const Route = createFileRoute("/_authenticated/calendar")({ component: CalendarPage });

const TYPES = ["online", "offline", "phone"] as const;
const RECUR = ["none", "daily", "weekly", "monthly"] as const;
const STATUS = ["scheduled", "completed", "cancelled", "missed"] as const;

const typeIcon: Record<string, any> = { online: Video, offline: MapPin, phone: Phone };
const typeColor: Record<string, string> = {
  online: "bg-blue-500/15 text-blue-600 border-blue-500/30",
  offline: "bg-emerald-500/15 text-emerald-600 border-emerald-500/30",
  phone: "bg-purple-500/15 text-purple-600 border-purple-500/30",
};
const statusColor: Record<string, string> = {
  scheduled: "bg-primary/15 text-primary",
  completed: "bg-emerald-500/15 text-emerald-600",
  cancelled: "bg-muted text-muted-foreground",
  missed: "bg-destructive/15 text-destructive",
};

type View = "month" | "week" | "day" | "agenda";

const emptyForm = {
  title: "",
  client_id: "" as string,
  hr_contact_id: "" as string,
  event_date: new Date().toISOString().slice(0, 10),
  event_time: "10:00",
  duration_minutes: 30,
  meeting_type: "online" as string,
  meeting_link: "",
  location: "",
  agenda: "",
  notes: "",
  reminder_minutes: 15,
  recurrence: "none" as string,
  status: "scheduled" as string,
};

function CalendarPage() {
  const qc = useQueryClient();
  const { role } = useCurrentUser();
  const { isImpersonating } = useImpersonation();
  const canEdit = (role === "admin" || role === "sub_admin") && !isImpersonating;

  const [view, setView] = useState<View>("month");
  const [cursor, setCursor] = useState(new Date());
  const [search, setSearch] = useState("");
  const [clientFilter, setClientFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ ...emptyForm });
  const [editing, setEditing] = useState<string | null>(null);

  const { data: events = [] } = useQuery({
    queryKey: ["calendar-events"],
    queryFn: async () => (await supabase
      .from("calendar_events")
      .select("*, clients(name)")
      .order("event_date")
      .order("event_time")).data ?? [],
  });

  const { data: clients = [] } = useQuery({
    queryKey: ["clients-lookup-cal"],
    queryFn: async () => (await supabase.from("clients").select("id, name").order("name")).data ?? [],
  });

  const { data: hrContacts = [] } = useQuery({
    queryKey: ["hr-lookup-cal", form.client_id],
    enabled: !!form.client_id,
    queryFn: async () => (await supabase.from("hr_communications")
      .select("id, hr_name, company")
      .eq("client_id", form.client_id)
      .order("hr_name")).data ?? [],
  });

  useEffect(() => {
    const ch = supabase
      .channel("calendar-live")
      .on("postgres_changes", { event: "*", schema: "public", table: "calendar_events" }, () => {
        qc.invalidateQueries({ queryKey: ["calendar-events"] });
      })
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [qc]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (events as any[]).filter((e) => {
      if (clientFilter !== "all" && e.client_id !== clientFilter) return false;
      if (statusFilter !== "all" && e.status !== statusFilter) return false;
      if (!q) return true;
      return [e.title, e.clients?.name, e.location, e.agenda].some((v) => v && String(v).toLowerCase().includes(q));
    });
  }, [events, search, clientFilter, statusFilter]);

  const today = new Date().toISOString().slice(0, 10);
  const stats = useMemo(() => {
    const list = events as any[];
    return {
      today: list.filter((e) => e.event_date === today && e.status === "scheduled").length,
      upcoming: list.filter((e) => e.event_date > today && e.status === "scheduled").length,
      completed: list.filter((e) => e.status === "completed").length,
      missed: list.filter((e) => e.status === "missed" || (e.event_date < today && e.status === "scheduled")).length,
      total: list.length,
    };
  }, [events, today]);

  const openAdd = () => {
    setForm({ ...emptyForm });
    setEditing(null);
    setOpen(true);
  };

  const openEdit = (e: any) => {
    setForm({
      title: e.title ?? "",
      client_id: e.client_id ?? "",
      hr_contact_id: e.hr_contact_id ?? "",
      event_date: e.event_date ?? today,
      event_time: (e.event_time ?? "10:00").slice(0, 5),
      duration_minutes: e.duration_minutes ?? 30,
      meeting_type: e.meeting_type ?? "online",
      meeting_link: e.meeting_link ?? "",
      location: e.location ?? "",
      agenda: e.agenda ?? "",
      notes: e.notes ?? "",
      reminder_minutes: e.reminder_minutes ?? 15,
      recurrence: e.recurrence ?? "none",
      status: e.status ?? "scheduled",
    });
    setEditing(e.id);
    setOpen(true);
  };

  const save = async () => {
    if (!form.title.trim()) { toast.error("Title is required"); return; }
    if (!form.client_id) { toast.error("Select a client"); return; }
    const payload: any = {
      title: form.title.trim(),
      client_id: form.client_id,
      hr_contact_id: form.hr_contact_id || null,
      event_date: form.event_date,
      event_time: form.event_time || null,
      duration_minutes: Number(form.duration_minutes) || 30,
      meeting_type: form.meeting_type,
      meeting_link: form.meeting_link || null,
      location: form.location || null,
      agenda: form.agenda || null,
      notes: form.notes || null,
      reminder_minutes: Number(form.reminder_minutes) || 0,
      recurrence: form.recurrence,
      status: form.status,
    };
    if (editing) {
      const { error } = await supabase.from("calendar_events").update(payload).eq("id", editing);
      if (error) { toast.error(error.message); return; }
      toast.success("Meeting updated");
    } else {
      const { data: { user } } = await supabase.auth.getUser();
      payload.created_by = user?.id;
      const { error } = await supabase.from("calendar_events").insert(payload);
      if (error) { toast.error(error.message); return; }
      toast.success("Meeting scheduled");
    }
    setOpen(false);
    qc.invalidateQueries({ queryKey: ["calendar-events"] });
  };

  const remove = async (id: string) => {
    if (!confirm("Cancel this meeting?")) return;
    const { error } = await supabase.from("calendar_events").delete().eq("id", id);
    if (error) { toast.error(error.message); return; }
    toast.success("Meeting removed");
    qc.invalidateQueries({ queryKey: ["calendar-events"] });
  };

  // Build month grid
  const monthGrid = useMemo(() => {
    const y = cursor.getFullYear(), m = cursor.getMonth();
    const first = new Date(y, m, 1);
    const startDay = first.getDay();
    const daysInMonth = new Date(y, m + 1, 0).getDate();
    const cells: { date: string | null; day: number | null }[] = [];
    for (let i = 0; i < startDay; i++) cells.push({ date: null, day: null });
    for (let d = 1; d <= daysInMonth; d++) {
      const iso = new Date(y, m, d).toISOString().slice(0, 10);
      cells.push({ date: iso, day: d });
    }
    while (cells.length % 7) cells.push({ date: null, day: null });
    return cells;
  }, [cursor]);

  const eventsByDate = useMemo(() => {
    const map: Record<string, any[]> = {};
    filtered.forEach((e: any) => { (map[e.event_date] = map[e.event_date] ?? []).push(e); });
    return map;
  }, [filtered]);

  const monthLabel = cursor.toLocaleDateString(undefined, { month: "long", year: "numeric" });
  const shift = (n: number) => {
    const d = new Date(cursor);
    if (view === "day") d.setDate(d.getDate() + n);
    else if (view === "week") d.setDate(d.getDate() + n * 7);
    else d.setMonth(d.getMonth() + n);
    setCursor(d);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <PageHeader title="Calendar & Meetings" subtitle="Centralized meeting schedule — synced across all roles" />
        {canEdit && (
          <Button onClick={openAdd} style={{ background: "var(--gradient-primary)" }}>
            <Plus className="h-4 w-4 mr-2" />Schedule Meeting
          </Button>
        )}
      </div>

      <div className="grid gap-4 grid-cols-2 md:grid-cols-5">
        {[
          { l: "Today", v: stats.today, c: "text-primary" },
          { l: "Upcoming", v: stats.upcoming, c: "text-blue-600" },
          { l: "Completed", v: stats.completed, c: "text-emerald-600" },
          { l: "Missed", v: stats.missed, c: "text-destructive" },
          { l: "Total", v: stats.total, c: "text-foreground" },
        ].map((s) => (
          <Card key={s.l} className="p-5 border-0 shadow-[var(--shadow-card)]">
            <div className="text-xs text-muted-foreground">{s.l}</div>
            <div className={`text-3xl font-bold mt-1 ${s.c}`}>{s.v}</div>
          </Card>
        ))}
      </div>

      <Card className="p-4 border-0 shadow-[var(--shadow-card)]">
        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-1 border rounded-lg overflow-hidden">
            {(["month", "week", "day", "agenda"] as View[]).map((v) => (
              <button key={v} onClick={() => setView(v)}
                className={`px-3 py-1.5 text-sm capitalize ${view === v ? "bg-primary text-primary-foreground" : "hover:bg-secondary"}`}>
                {v}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1">
            <Button size="icon" variant="ghost" onClick={() => shift(-1)}><ChevronLeft className="h-4 w-4" /></Button>
            <div className="text-sm font-semibold min-w-[160px] text-center">{monthLabel}</div>
            <Button size="icon" variant="ghost" onClick={() => shift(1)}><ChevronRight className="h-4 w-4" /></Button>
            <Button size="sm" variant="outline" onClick={() => setCursor(new Date())}>Today</Button>
          </div>
          <div className="relative flex-1 min-w-[220px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Search meetings…" className="pl-9" value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <Select value={clientFilter} onValueChange={setClientFilter}>
            <SelectTrigger className="w-[160px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Clients</SelectItem>
              {(clients as any[]).map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[140px]"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              {STATUS.map((s) => <SelectItem key={s} value={s} className="capitalize">{s}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
      </Card>

      {view === "month" && (
        <Card className="p-4 border-0 shadow-[var(--shadow-card)]">
          <div className="grid grid-cols-7 gap-1 text-xs">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
              <div key={d} className="text-muted-foreground font-semibold py-2 text-center">{d}</div>
            ))}
            {monthGrid.map((cell, i) => {
              const dayEvents = cell.date ? eventsByDate[cell.date] ?? [] : [];
              const isToday = cell.date === today;
              return (
                <div key={i} className={`min-h-[110px] border rounded-lg p-1.5 ${cell.date ? "bg-card" : "bg-secondary/20"} ${isToday ? "ring-2 ring-primary" : ""}`}>
                  {cell.day && (
                    <>
                      <div className={`text-xs font-semibold mb-1 ${isToday ? "text-primary" : ""}`}>{cell.day}</div>
                      <div className="space-y-1">
                        {dayEvents.slice(0, 3).map((e: any) => {
                          const Icon = typeIcon[e.meeting_type] ?? Video;
                          return (
                            <button key={e.id} onClick={() => canEdit && openEdit(e)}
                              className={`w-full text-left text-[10px] px-1.5 py-1 rounded border ${typeColor[e.meeting_type] ?? typeColor.online} truncate flex items-center gap-1`}>
                              <Icon className="h-2.5 w-2.5 shrink-0" />
                              <span className="truncate">{e.event_time?.slice(0, 5)} {e.title}</span>
                            </button>
                          );
                        })}
                        {dayEvents.length > 3 && <div className="text-[10px] text-muted-foreground pl-1">+{dayEvents.length - 3} more</div>}
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {view !== "month" && (
        <Card className="p-4 border-0 shadow-[var(--shadow-card)]">
          <div className="space-y-3">
            {filtered.length === 0 && <p className="text-sm text-muted-foreground text-center py-8">No meetings match.</p>}
            {filtered.map((e: any) => {
              const Icon = typeIcon[e.meeting_type] ?? Video;
              return (
                <div key={e.id} className="flex items-center gap-3 p-3 rounded-lg border hover:bg-secondary/30">
                  <div className={`h-11 w-11 rounded-lg grid place-items-center border ${typeColor[e.meeting_type] ?? typeColor.online}`}>
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-medium flex items-center gap-2 flex-wrap">
                      {e.title}
                      <Badge variant="outline" className={`capitalize text-[10px] ${statusColor[e.status] ?? ""}`}>{e.status}</Badge>
                      {e.recurrence !== "none" && <Badge variant="outline" className="text-[10px] capitalize">{e.recurrence}</Badge>}
                    </div>
                    <div className="text-xs text-muted-foreground flex items-center gap-3 mt-1 flex-wrap">
                      <span className="inline-flex items-center gap-1"><CalendarDays className="h-3 w-3" />{e.event_date} {e.event_time?.slice(0, 5)}</span>
                      <span className="inline-flex items-center gap-1"><Clock className="h-3 w-3" />{e.duration_minutes}m</span>
                      {e.clients?.name && <span>• {e.clients.name}</span>}
                      {e.meeting_link && <a href={e.meeting_link} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-primary hover:underline"><Link2 className="h-3 w-3" />Join</a>}
                      {e.location && <span className="inline-flex items-center gap-1"><MapPin className="h-3 w-3" />{e.location}</span>}
                    </div>
                  </div>
                  {canEdit && (
                    <div className="flex gap-1">
                      <Button size="icon" variant="ghost" onClick={() => openEdit(e)}><Pencil className="h-4 w-4" /></Button>
                      <Button size="icon" variant="ghost" onClick={() => remove(e.id)}><Trash2 className="h-4 w-4 text-destructive" /></Button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </Card>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit Meeting" : "Schedule New Meeting"}</DialogTitle>
            <DialogDescription>Automatically synced with the client and assigned sub-admin.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-3">
            <div className="grid gap-1.5">
              <Label>Meeting Title *</Label>
              <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Interview Round 1" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="grid gap-1.5">
                <Label>Client *</Label>
                <Select value={form.client_id} onValueChange={(v) => setForm({ ...form, client_id: v, hr_contact_id: "" })}>
                  <SelectTrigger><SelectValue placeholder="Select client" /></SelectTrigger>
                  <SelectContent>{(clients as any[]).map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="grid gap-1.5">
                <Label>HR Contact</Label>
                <Select value={form.hr_contact_id || "none"} onValueChange={(v) => setForm({ ...form, hr_contact_id: v === "none" ? "" : v })} disabled={!form.client_id}>
                  <SelectTrigger><SelectValue placeholder="Optional" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">— None —</SelectItem>
                    {(hrContacts as any[]).map((h) => <SelectItem key={h.id} value={h.id}>{h.hr_name}{h.company ? ` · ${h.company}` : ""}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="grid gap-1.5"><Label>Date *</Label><Input type="date" value={form.event_date} onChange={(e) => setForm({ ...form, event_date: e.target.value })} /></div>
              <div className="grid gap-1.5"><Label>Time</Label><Input type="time" value={form.event_time} onChange={(e) => setForm({ ...form, event_time: e.target.value })} /></div>
              <div className="grid gap-1.5"><Label>Duration (min)</Label><Input type="number" value={form.duration_minutes} onChange={(e) => setForm({ ...form, duration_minutes: Number(e.target.value) })} /></div>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="grid gap-1.5">
                <Label>Type</Label>
                <Select value={form.meeting_type} onValueChange={(v) => setForm({ ...form, meeting_type: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{TYPES.map((t) => <SelectItem key={t} value={t} className="capitalize">{t}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="grid gap-1.5">
                <Label>Recurrence</Label>
                <Select value={form.recurrence} onValueChange={(v) => setForm({ ...form, recurrence: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{RECUR.map((r) => <SelectItem key={r} value={r} className="capitalize">{r}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="grid gap-1.5">
                <Label>Status</Label>
                <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{STATUS.map((s) => <SelectItem key={s} value={s} className="capitalize">{s}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
            {form.meeting_type === "online" && (
              <div className="grid gap-1.5"><Label>Meeting Link</Label><Input value={form.meeting_link} onChange={(e) => setForm({ ...form, meeting_link: e.target.value })} placeholder="https://meet.google.com/…" /></div>
            )}
            {form.meeting_type === "offline" && (
              <div className="grid gap-1.5"><Label>Location</Label><Input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="Office address" /></div>
            )}
            <div className="grid gap-1.5"><Label>Agenda</Label><Textarea rows={2} value={form.agenda} onChange={(e) => setForm({ ...form, agenda: e.target.value })} placeholder="What will be discussed" /></div>
            <div className="grid gap-1.5"><Label>Notes</Label><Textarea rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
            <div className="grid gap-1.5">
              <Label>Reminder (minutes before)</Label>
              <Input type="number" value={form.reminder_minutes} onChange={(e) => setForm({ ...form, reminder_minutes: Number(e.target.value) })} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={save}>{editing ? "Update Meeting" : "Schedule Meeting"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
