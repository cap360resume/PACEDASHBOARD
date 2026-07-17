import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { PageHeader } from "@/components/dashboard/primitives";
import { useCurrentUser } from "@/hooks/use-current-user";
import { assignClientsToSubAdmin, createSubAdmin, deleteSubAdmin, resetUserPassword, setUserStatus } from "@/lib/admin.functions";
import { KeyRound, Plus, Trash2, Users2, Power } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/sub-admins")({ component: SubAdminsPage });

function genPassword() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$";
  return Array.from({ length: 12 }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
}

function SubAdminsPage() {
  const { role, loading } = useCurrentUser();
  const qc = useQueryClient();
  const create = useServerFn(createSubAdmin);
  const del = useServerFn(deleteSubAdmin);
  const assign = useServerFn(assignClientsToSubAdmin);
  const resetPwd = useServerFn(resetUserPassword);
  const setStatus = useServerFn(setUserStatus);

  const [addOpen, setAddOpen] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", password: "", phone: "" });
  const [assignFor, setAssignFor] = useState<{ id: string; name: string } | null>(null);
  const [assignSel, setAssignSel] = useState<Set<string>>(new Set());
  const [busy, setBusy] = useState(false);

  // Sub admins: join user_roles + profiles
  const { data: subAdmins = [] } = useQuery({
    queryKey: ["sub-admins"],
    queryFn: async () => {
      const { data: roleRows } = await supabase.from("user_roles").select("user_id").eq("role", "sub_admin");
      const ids = (roleRows ?? []).map((r) => r.user_id);
      if (!ids.length) return [];
      const { data: profiles } = await supabase.from("profiles").select("id, full_name, email, phone, status").in("id", ids);
      const { data: assignments } = await supabase.from("sub_admin_clients").select("sub_admin_user_id, client_id").in("sub_admin_user_id", ids);
      const counts = new Map<string, number>();
      (assignments ?? []).forEach((a) => counts.set(a.sub_admin_user_id, (counts.get(a.sub_admin_user_id) ?? 0) + 1));
      return (profiles ?? []).map((p: any) => ({ ...p, client_count: counts.get(p.id) ?? 0 }));
    },
    enabled: role === "admin",
  });

  const { data: clients = [] } = useQuery({
    queryKey: ["clients-min"],
    queryFn: async () => (await supabase.from("clients").select("id, name, contact_person").order("name")).data ?? [],
    enabled: role === "admin",
  });

  const { data: assignmentMap = {} } = useQuery({
    queryKey: ["assignments-all"],
    queryFn: async () => {
      const { data } = await supabase.from("sub_admin_clients").select("sub_admin_user_id, client_id");
      const m: Record<string, string[]> = {};
      (data ?? []).forEach((r) => { (m[r.sub_admin_user_id] ??= []).push(r.client_id); });
      return m;
    },
    enabled: role === "admin",
  });

  const openAssign = (sa: { id: string; full_name?: string; email?: string }) => {
    setAssignFor({ id: sa.id, name: sa.full_name || sa.email || "Sub Admin" });
    setAssignSel(new Set(assignmentMap[sa.id] ?? []));
  };

  const submitCreate = async () => {
    if (!form.name || !form.email || !form.password) return toast.error("Name, email, password required");
    setBusy(true);
    try {
      await create({ data: { ...form, client_ids: [] } });
      toast.success("Sub Admin created");
      setAddOpen(false);
      setForm({ name: "", email: "", password: "", phone: "" });
      qc.invalidateQueries({ queryKey: ["sub-admins"] });
    } catch (e: any) { toast.error(e?.message ?? "Failed"); } finally { setBusy(false); }
  };

  const submitAssign = async () => {
    if (!assignFor) return;
    setBusy(true);
    try {
      await assign({ data: { sub_admin_user_id: assignFor.id, client_ids: Array.from(assignSel) } });
      toast.success("Assignments updated");
      setAssignFor(null);
      qc.invalidateQueries({ queryKey: ["assignments-all"] });
      qc.invalidateQueries({ queryKey: ["sub-admins"] });
    } catch (e: any) { toast.error(e?.message ?? "Failed"); } finally { setBusy(false); }
  };

  const handleDelete = async (id: string) => {
    try {
      await del({ data: { user_id: id } });
      toast.success("Sub Admin deleted");
      qc.invalidateQueries({ queryKey: ["sub-admins"] });
    } catch (e: any) { toast.error(e?.message ?? "Failed"); }
  };

  const handleReset = async (id: string) => {
    const pwd = genPassword();
    try {
      await resetPwd({ data: { user_id: id, new_password: pwd } });
      toast.success(`New temporary password: ${pwd}`, { duration: 15000 });
    } catch (e: any) { toast.error(e?.message ?? "Failed"); }
  };

  const handleToggle = async (id: string, active: boolean) => {
    try {
      await setStatus({ data: { user_id: id, active } });
      toast.success(active ? "Activated" : "Deactivated");
      qc.invalidateQueries({ queryKey: ["sub-admins"] });
    } catch (e: any) { toast.error(e?.message ?? "Failed"); }
  };

  const clientOptions = useMemo(() => clients as any[], [clients]);

  if (loading) return null;
  if (role !== "admin") {
    return <Card className="p-10 text-center text-sm text-muted-foreground">Admin only.</Card>;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Sub Admins"
        subtitle={`${subAdmins.length} sub admin account${subAdmins.length === 1 ? "" : "s"}`}
        action={
          <Dialog open={addOpen} onOpenChange={setAddOpen}>
            <DialogTrigger asChild>
              <Button style={{ background: "var(--gradient-primary)" }} className="text-primary-foreground">
                <Plus className="h-4 w-4 mr-2" />Add Sub Admin
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg">
              <DialogHeader>
                <DialogTitle>Create Sub Admin</DialogTitle>
                <DialogDescription>They will sign in with these credentials. Assign clients after creating.</DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="sm:col-span-2"><Label>Full name</Label><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
                <div><Label>Email</Label><Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
                <div><Label>Phone</Label><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
                <div className="sm:col-span-2">
                  <Label>Temporary password</Label>
                  <div className="flex gap-2">
                    <Input value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
                    <Button type="button" variant="outline" size="icon" onClick={() => setForm({ ...form, password: genPassword() })}><KeyRound className="h-4 w-4" /></Button>
                  </div>
                </div>
              </div>
              <DialogFooter>
                <Button onClick={submitCreate} disabled={busy}>{busy ? "Creating…" : "Create Sub Admin"}</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        }
      />

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {subAdmins.map((sa: any) => (
          <Card key={sa.id} className="p-5 border-0 shadow-[var(--shadow-card)]">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="font-semibold">{sa.full_name || sa.email}</h3>
                <p className="text-xs text-muted-foreground">{sa.email}</p>
                {sa.phone && <p className="text-xs text-muted-foreground">{sa.phone}</p>}
              </div>
              <span className={`text-[10px] px-2 py-1 rounded-full ${sa.status === "inactive" ? "bg-muted text-muted-foreground" : "bg-emerald-100 text-emerald-700"}`}>
                {sa.status ?? "active"}
              </span>
            </div>
            <div className="mt-4 flex items-center gap-2 text-sm text-muted-foreground">
              <Users2 className="h-4 w-4" />
              <span>{sa.client_count} assigned client{sa.client_count === 1 ? "" : "s"}</span>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              <Button size="sm" variant="outline" onClick={() => openAssign(sa)}>Manage Clients</Button>
              <Button size="sm" variant="outline" onClick={() => handleReset(sa.id)}><KeyRound className="h-3.5 w-3.5 mr-1" />Reset PW</Button>
              <Button size="sm" variant="outline" onClick={() => handleToggle(sa.id, sa.status === "inactive")}>
                <Power className="h-3.5 w-3.5 mr-1" />{sa.status === "inactive" ? "Activate" : "Deactivate"}
              </Button>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button size="sm" variant="ghost" className="text-destructive hover:text-destructive"><Trash2 className="h-3.5 w-3.5" /></Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Delete Sub Admin?</AlertDialogTitle>
                    <AlertDialogDescription>This removes {sa.full_name || sa.email} and all their client assignments. Client data stays.</AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={() => handleDelete(sa.id)}>Delete</AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          </Card>
        ))}
        {subAdmins.length === 0 && (
          <Card className="p-10 text-center text-sm text-muted-foreground border-dashed col-span-full">
            No sub admins yet. Click Add Sub Admin to create the first one.
          </Card>
        )}
      </div>

      {/* Assign clients dialog */}
      <Dialog open={!!assignFor} onOpenChange={(o) => !o && setAssignFor(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Assign clients to {assignFor?.name}</DialogTitle>
            <DialogDescription>Select the clients this Sub Admin should manage.</DialogDescription>
          </DialogHeader>
          <div className="max-h-96 overflow-y-auto space-y-2 py-2">
            {clientOptions.map((c) => {
              const checked = assignSel.has(c.id);
              return (
                <label key={c.id} className="flex items-center gap-3 p-2 rounded hover:bg-secondary cursor-pointer">
                  <Checkbox checked={checked} onCheckedChange={(v) => {
                    const s = new Set(assignSel);
                    if (v) s.add(c.id); else s.delete(c.id);
                    setAssignSel(s);
                  }} />
                  <div className="flex-1 min-w-0">
                    <div className="font-medium text-sm truncate">{c.name}</div>
                    {c.contact_person && <div className="text-xs text-muted-foreground truncate">{c.contact_person}</div>}
                  </div>
                </label>
              );
            })}
            {clientOptions.length === 0 && <div className="text-center text-sm text-muted-foreground py-6">No clients to assign.</div>}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAssignFor(null)}>Cancel</Button>
            <Button onClick={submitAssign} disabled={busy}>{busy ? "Saving…" : "Save Assignments"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
