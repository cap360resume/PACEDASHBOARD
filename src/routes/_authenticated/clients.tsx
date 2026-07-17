import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogDescription,
} from "@/components/ui/dialog";
import { Plus, Search, Mail, Phone, MapPin, Globe, KeyRound, Trash2, Eye, Camera, ShieldAlert, Users, Building2, CalendarDays } from "lucide-react";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { PageHeader, StatusBadge } from "@/components/dashboard/primitives";
import { useCurrentUser } from "@/hooks/use-current-user";
import { startImpersonation } from "@/hooks/use-impersonation";
import { createClientUser, deleteClientUser } from "@/lib/admin.functions";
import { toast } from "sonner";
import { ProfileFormSections, EMPTY_PROFILE, type ProfileFormValues } from "@/components/client-profile/ProfileFormSections";

export const Route = createFileRoute("/_authenticated/clients")({ component: ClientsPage });

type CreateForm = ProfileFormValues & {
  password: string;
  website: string;
  contact_person: string;
  onboarded_date: string;
  service_end_date: string;
};

const emptyCreate: CreateForm = {
  ...EMPTY_PROFILE,
  password: "",
  website: "",
  contact_person: "",
  onboarded_date: "",
  service_end_date: "",
};

function genPassword() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$";
  return Array.from({ length: 12 }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
}

// ---- Small presentational helper (visual only, no data/logic changes) ----
function InfoRow({ icon: Icon, children }: { icon: any; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2.5 text-sm text-muted-foreground">
      <span className="grid h-6 w-6 shrink-0 place-items-center rounded-md bg-muted/70 text-foreground/60">
        <Icon className="h-3.5 w-3.5" />
      </span>
      <span className="truncate">{children}</span>
    </div>
  );
}

function ClientsPage() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const { role, loading } = useCurrentUser();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState<CreateForm>(emptyCreate);
  const createUser = useServerFn(createClientUser);
  const deleteUser = useServerFn(deleteClientUser);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const viewAsClient = async (c: any) => {
    await startImpersonation({
      clientId: c.id,
      ownerUserId: c.owner_user_id ?? null,
      clientName: c.name ?? c.contact_person ?? "Client",
    });
    qc.invalidateQueries();
    navigate({ to: "/" });
  };

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    try {
      await deleteUser({ data: { client_id: id } });
      toast.success("Client deleted");
      qc.invalidateQueries({ queryKey: ["clients"] });
    } catch (err: any) {
      toast.error(err?.message ?? "Could not delete client");
    } finally {
      setDeletingId(null);
    }
  };

  const { data: clients = [] } = useQuery({
    queryKey: ["clients"],
    queryFn: async () => (await supabase.from("clients").select("*").order("created_at", { ascending: false })).data ?? [],
  });

  const filtered = clients.filter((c: any) => (c.name ?? "").toLowerCase().includes(q.toLowerCase()));

  const onAvatar = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setForm(f => ({ ...f, avatar_url: String(reader.result) }));
    reader.readAsDataURL(file);
  };

  const submit = async () => {
    if (!form.full_name || !form.email || !form.password) {
      return toast.error("Name, email and password are required");
    }
    setBusy(true);
    try {
      await createUser({
        data: {
          name: form.full_name,
          email: form.email,
          password: form.password,
          industry: form.industry,
          website: form.website,
          phone: form.phone,
          location: form.location,
          contact_person: form.contact_person || form.full_name,
          onboarded_date: form.onboarded_date || null,
          service_end_date: form.service_end_date || null,
          avatar_url: form.avatar_url,
          linkedin: form.linkedin,
          current_company: form.current_company,
          current_designation: form.current_designation,
          current_ctc: form.current_ctc,
          expected_ctc: form.expected_ctc,
          notice_period: form.notice_period,
          target_designation: form.target_designation,
          date_of_birth: form.date_of_birth || null,
          total_experience: form.total_experience,
          companies: form.companies,
          profile_industry: form.industry,
          education: form.education,
          target_roles: form.target_roles,
          target_industries: form.target_industries,
          preferred_location: form.preferred_location,
          open_to_relocation: form.open_to_relocation,
          target_sectors: form.target_sectors,
          key_strengths: form.key_strengths,
          naukri_username: form.naukri_username,
          naukri_password: form.naukri_password,
          linkedin_username: form.linkedin_username,
          linkedin_password: form.linkedin_password,
          iimjobs_username: form.iimjobs_username,
          iimjobs_password: form.iimjobs_password,
          michael_page_username: form.michael_page_username,
          michael_page_password: form.michael_page_password,
        },
      });
      toast.success(`Client account created for ${form.email}`);
      setOpen(false);
      setForm(emptyCreate);
      qc.invalidateQueries({ queryKey: ["clients"] });
    } catch (err: any) {
      toast.error(err?.message ?? "Could not create client");
    } finally {
      setBusy(false);
    }
  };

  const isAdmin = role === "admin";

  if (loading) return null;
  if (role && role !== "admin") {
    return <Card className="p-10 text-center text-sm text-muted-foreground">Admin only. Sub Admins should use "My Clients".</Card>;
  }

  const initials = (form.full_name || form.email || "?").slice(0, 2).toUpperCase();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Clients"
        subtitle={`${clients.length} active hiring partners`}
        action={
          isAdmin ? (
            <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (!o) setForm(emptyCreate); }}>
              <DialogTrigger asChild>
                {/* CHANGED: added shadow + subtle hover lift on the primary CTA */}
                <Button
                  style={{ background: "var(--gradient-primary)" }}
                  className="text-primary-foreground shadow-md shadow-primary/20 transition-transform hover:-translate-y-0.5 hover:shadow-lg hover:shadow-primary/30"
                >
                  <Plus className="h-4 w-4 mr-2" />Add Client
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Create Client Account</DialogTitle>
                  <DialogDescription>
                    Creates a sign-in for the client. Share the login email and password — they can sign in via the Client portal and will be asked to change the password.
                  </DialogDescription>
                </DialogHeader>

                {/* Account + Photo */}
                <div className="rounded-xl border p-4 space-y-4">
                  <div className="flex items-center gap-4">
                    <div className="relative">
                      {/* CHANGED: added a soft ring around the avatar */}
                      <Avatar className="h-16 w-16 ring-4 ring-primary/10">
                        <AvatarImage src={form.avatar_url} />
                        <AvatarFallback className="text-base font-semibold">{initials}</AvatarFallback>
                      </Avatar>
                      <label className="absolute -bottom-1 -right-1 h-7 w-7 rounded-full grid place-items-center cursor-pointer text-primary-foreground shadow-sm ring-2 ring-background" style={{ background: "var(--gradient-primary)" }}>
                        <Camera className="h-3.5 w-3.5" />
                        <input type="file" accept="image/*" className="hidden" onChange={onAvatar} />
                      </label>
                    </div>
                    <div className="text-sm text-muted-foreground">Upload a profile photo. Shown on their dashboard.</div>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <Label>Login Email <span className="text-destructive">*</span></Label>
                      <Input type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} />
                    </div>
                    <div>
                      <Label>Temporary Password <span className="text-destructive">*</span></Label>
                      <div className="flex gap-2">
                        <Input value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} placeholder="min 8 chars" />
                        <Button type="button" variant="outline" size="icon" onClick={() => setForm({ ...form, password: genPassword() })} title="Generate">
                          <KeyRound className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                    <div className="sm:col-span-2"><Label>Company / Website</Label><Input value={form.website} onChange={e => setForm({ ...form, website: e.target.value })} placeholder="https://…" /></div>
                    <div className="sm:col-span-2"><Label>Company Contact Person</Label><Input value={form.contact_person} onChange={e => setForm({ ...form, contact_person: e.target.value })} placeholder="Defaults to Full Name" /></div>
                  </div>
                </div>

                {/* Admin-only service tracking */}
                <div className="rounded-xl border p-4 bg-amber-50/40 dark:bg-amber-950/10">
                  <div className="flex items-center gap-2 mb-3 text-sm font-semibold">
                    <ShieldAlert className="h-4 w-4 text-amber-600" /> Admin-only (hidden from client)
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div><Label>Client Onboarded Date</Label><Input type="date" value={form.onboarded_date} onChange={e => setForm({ ...form, onboarded_date: e.target.value })} /></div>
                    <div><Label>Service End Date / Last Date</Label><Input type="date" value={form.service_end_date} onChange={e => setForm({ ...form, service_end_date: e.target.value })} /></div>
                  </div>
                </div>

                {/* All profile sections */}
                <ProfileFormSections values={form} onChange={(v) => setForm({ ...form, ...v })} emailDisabled />

                <DialogFooter>
                  <Button onClick={submit} disabled={busy} style={{ background: "var(--gradient-primary)" }} className="text-primary-foreground">
                    {busy ? "Creating…" : "Create Account"}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          ) : null
        }
      />

      {/* CHANGED: added a small stat strip above the search bar for a more "dashboard" feel */}
      <div className="grid gap-3 sm:grid-cols-3">
        <Card className="flex items-center gap-3 border-0 p-4 shadow-[var(--shadow-card)]">
          <span className="grid h-10 w-10 place-items-center rounded-lg text-primary" style={{ background: "var(--primary-soft)" }}>
            <Users className="h-5 w-5" />
          </span>
          <div>
            <p className="text-2xl font-bold leading-none">{clients.length}</p>
            <p className="text-xs text-muted-foreground mt-1">Total clients</p>
          </div>
        </Card>
        <Card className="flex items-center gap-3 border-0 p-4 shadow-[var(--shadow-card)]">
          <span className="grid h-10 w-10 place-items-center rounded-lg text-primary" style={{ background: "var(--primary-soft)" }}>
            <Building2 className="h-5 w-5" />
          </span>
          <div>
            <p className="text-2xl font-bold leading-none">{new Set(clients.map((c: any) => c.industry).filter(Boolean)).size}</p>
            <p className="text-xs text-muted-foreground mt-1">Industries served</p>
          </div>
        </Card>
        <Card className="flex items-center gap-3 border-0 p-4 shadow-[var(--shadow-card)]">
          <span className="grid h-10 w-10 place-items-center rounded-lg text-primary" style={{ background: "var(--primary-soft)" }}>
            <CalendarDays className="h-5 w-5" />
          </span>
          <div>
            <p className="text-2xl font-bold leading-none">{clients.filter((c: any) => c.status === "active").length || clients.length}</p>
            <p className="text-xs text-muted-foreground mt-1">Currently active</p>
          </div>
        </Card>
      </div>
           {/* CHANGED: focus ring for a slightly more polished search field */}
      {/* <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Search clients..."
          value={q}
          onChange={e => setQ(e.target.value)}
          className="pl-9 transition-shadow focus-visible:ring-2 focus-visible:ring-primary/30"
        />
      </div> */}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {filtered.map((c: any) => {
          const onCardClick = () => { if (isAdmin) viewAsClient(c); };
          // CHANGED (equal card size): added h-full down the wrapper chain so every card stretches to the tallest one in its row
          return (
            <div key={c.id} className="relative group h-full">
              <div
                role={isAdmin ? "button" : undefined}
                tabIndex={isAdmin ? 0 : undefined}
                onClick={onCardClick}
                onKeyDown={(e) => { if (isAdmin && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); onCardClick(); } }}
                className="block h-full"
              >
                {/* CHANGED: card now lifts + gets a colored ring on hover instead of just a border color swap */}
                <Card
                  className={`relative overflow-hidden p-5 border-0 shadow-[var(--shadow-card)] transition-all duration-200 h-full flex flex-col ${isAdmin ? "cursor-pointer group-hover:-translate-y-1 group-hover:shadow-[var(--shadow-elevated)] group-hover:ring-2 group-hover:ring-primary/25" : ""
                    }`}
                >
                  {/* CHANGED: subtle top accent bar for visual polish */}
                  <div className="absolute inset-x-0 top-0 h-1" style={{ background: "var(--gradient-primary)" }} />

                  <div className="flex items-start gap-4">
                    {/* CHANGED: avatar block now shows an uploaded photo if present, with a soft ring; falls back to initials */}
                    <Avatar className="h-14 w-14 rounded-xl ring-2 ring-primary/10">
                      <AvatarImage src={c.avatar_url} className="rounded-xl" />
                      <AvatarFallback className="rounded-xl text-lg font-bold text-primary" style={{ background: "var(--primary-soft)" }}>
                        {(c.name ?? "?").slice(0, 2).toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      {/* CHANGED (reorder): header now leads with the client's name (contact_person), not the company */}
                      <div className={`flex items-center justify-between gap-2 ${isAdmin ? "pr-7" : ""}`}>
                        <h3 className="font-semibold truncate">{c.contact_person || c.name}</h3>
                        <StatusBadge status={c.status} />
                      </div>
                      <p className="text-xs text-muted-foreground">{c.industry}</p>
                    </div>
                  </div>
                  {/* CHANGED: info rows now use the InfoRow helper for consistent icon chips; company name moved here, after client name + industry */}
                  <div className="mt-4 space-y-2 flex-1">
                    {c.name && <div className="flex items-center gap-2 text-sm"><span className="font-medium text-foreground">{c.name}</span></div>}
                    {c.email && <InfoRow icon={Mail}>{c.email}</InfoRow>}
                    {c.phone && <InfoRow icon={Phone}>{c.phone}</InfoRow>}
                    {c.location && <InfoRow icon={MapPin}>{c.location}</InfoRow>}
                    {c.website && <InfoRow icon={Globe}>{c.website}</InfoRow>}
                  </div>
                  {isAdmin && (c.onboarded_date || c.service_end_date) && (
                    <div className="mt-3 pt-3 border-t flex flex-wrap gap-3 text-[11px] text-muted-foreground">
                      {c.onboarded_date && <span>Onboarded: <span className="text-foreground font-medium">{c.onboarded_date}</span></span>}
                      {c.service_end_date && <span>Ends: <span className="text-foreground font-medium">{c.service_end_date}</span></span>}
                    </div>
                  )}
                  {isAdmin && (
                    // CHANGED: "View as client" now slides in on hover for a bit of motion/delight
                    <div className="mt-4 flex items-center gap-1.5 text-xs text-primary font-medium opacity-70 transition-all group-hover:opacity-100 group-hover:gap-2.5">
                      <Eye className="h-3.5 w-3.5" /> View as client <span className="transition-transform group-hover:translate-x-0.5">→</span>
                    </div>
                  )}
                </Card>
              </div>
              {isAdmin && (
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="absolute top-3 right-3 h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10 opacity-0 group-hover:opacity-100 transition-opacity"
                      onClick={(e) => { e.preventDefault(); e.stopPropagation(); }}
                      title="Delete client"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent onClick={(e) => e.stopPropagation()}>
                    <AlertDialogHeader>
                      <AlertDialogTitle>Delete {c.name}?</AlertDialogTitle>
                      <AlertDialogDescription>
                        This permanently removes the client, their sign-in account, and all related applications, HR connects, and follow-ups. This cannot be undone.
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>Cancel</AlertDialogCancel>
                      <AlertDialogAction
                        className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                        disabled={deletingId === c.id}
                        onClick={(e) => { e.preventDefault(); handleDelete(c.id); }}
                      >
                        {deletingId === c.id ? "Deleting…" : "Delete"}
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              )}
            </div>
          );
        })}
        {filtered.length === 0 && (
          // CHANGED: empty state now has an icon + friendlier copy instead of plain text
          <Card className="col-span-full flex flex-col items-center gap-3 border-dashed p-10 text-center">
            <span className="grid h-12 w-12 place-items-center rounded-full" style={{ background: "var(--primary-soft)" }}>
              <Users className="h-6 w-6 text-primary" />
            </span>
            <div>
              <p className="text-sm font-medium">No clients yet</p>
              <p className="text-sm text-muted-foreground">{isAdmin ? "Click \"Add Client\" above to create the first login." : ""}</p>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}