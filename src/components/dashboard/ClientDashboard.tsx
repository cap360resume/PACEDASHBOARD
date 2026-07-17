import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  FileText, Hourglass, CalendarCheck, CheckCircle2, MessageSquare, User,
  CalendarDays, Mail, Phone, MessageCircle, Linkedin, Trash2, ArrowLeft,
  Building2, MapPin, Briefcase, IndianRupee,
  Inbox,
} from "lucide-react";
import {
  LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell,
  CartesianGrid, Legend, BarChart, Bar,
} from "recharts";
import { StatCard, PageHeader, StatusBadge } from "./primitives";
import { useCurrentUser } from "@/hooks/use-current-user";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useState } from "react";

const channelIcon: Record<string, any> = {
  email: Mail, phone: Phone, call: Phone, whatsapp: MessageCircle,
  linkedin: Linkedin, meeting: Phone,
};

const COLORS = ["#6366f1", "#0ea5e9", "#10b981", "#f59e0b", "#ec4899", "#94a3b8"];

const AVATAR_TONES = [
  "bg-blue-100 text-blue-700",
  "bg-cyan-100 text-cyan-700",
  "bg-green-100 text-green-700",
  "bg-amber-100 text-amber-700",
  "bg-pink-100 text-pink-700",
  "bg-slate-100 text-slate-700",
];

type Props = {
  /** When provided, dashboard is scoped to this client id (admin viewing another client). */
  clientId?: string;
  /** Show back-to-clients button (admin view). */
  showBack?: boolean;
};

export function ClientDashboard({ clientId, showBack }: Props = {}) {
  const { user } = useCurrentUser();
  const qc = useQueryClient();
  const isAdminView = !!clientId;

  const { data } = useQuery({
    queryKey: ["client-dash", clientId ?? user?.id],
    enabled: isAdminView || !!user,
    queryFn: async () => {
      // Resolve which client row we're looking at
      let clientRow: any = null;
      if (clientId) {
        clientRow = (await supabase.from("clients").select("*").eq("id", clientId).maybeSingle()).data;
      } else if (user) {
        clientRow = (await supabase.from("clients").select("*").eq("owner_user_id", user.id).maybeSingle()).data;
      }

      const ownerId = clientRow?.owner_user_id ?? user?.id;

      const [appsRes, hrRes, followRes, profileRes] = await Promise.all([
        clientRow
          ? supabase.from("applications").select("*").eq("client_id", clientRow.id).order("applied_date", { ascending: false })
          : supabase.from("applications").select("*").order("applied_date", { ascending: false }),
        clientRow
          ? supabase.from("hr_communications").select("*, clients(name)").eq("client_id", clientRow.id).order("next_follow_up", { ascending: true, nullsFirst: false }).limit(12)
          : supabase.from("hr_communications").select("*, clients(name)").order("next_follow_up", { ascending: true, nullsFirst: false }).limit(12),
        clientRow
          ? supabase.from("follow_ups").select("*").eq("client_id", clientRow.id)
          : supabase.from("follow_ups").select("*"),
        ownerId
          ? supabase.from("profiles").select("*").eq("id", ownerId).maybeSingle()
          : Promise.resolve({ data: null } as any),
      ]);

      return {
        client: clientRow,
        profile: profileRes.data,
        apps: appsRes.data ?? [],
        hr: hrRes.data ?? [],
        follow: followRes.data ?? [],
      };
    },
  });

  const apps = data?.apps ?? [];
  const hrConnects = data?.hr ?? [];
  const profile = data?.profile;
  const client = data?.client;

  const deleteHr = async (id: string) => {
    if (!confirm("Delete this contact?")) return;
    const { error } = await supabase.from("hr_communications").delete().eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Deleted");
    qc.invalidateQueries({ queryKey: ["client-dash"] });
  };
  const deleteApp = async (id: string) => {
    if (!confirm("Delete this application?")) return;
    const { error } = await supabase.from("applications").delete().eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Deleted");
    qc.invalidateQueries({ queryKey: ["client-dash"] });
  };

  const active = apps.filter((a: any) => !["joined", "rejected", "offer_released"].includes(a.status)).length;
  const interviews = apps.filter((a: any) => ["interview", "interview_scheduled", "interview_completed"].includes(a.status)).length;
  const offers = apps.filter((a: any) => ["offer_released", "joined"].includes(a.status)).length;

  const bySource = Object.entries(
    apps.reduce<Record<string, number>>((acc, a: any) => {
      const k = a.source ?? "Others";
      acc[k] = (acc[k] ?? 0) + 1;
      return acc;
    }, {}),
  ).map(([name, value]) => ({ name, value }));

  const byStatus = Object.entries(
    apps.reduce<Record<string, number>>((acc, a: any) => {
      acc[a.status] = (acc[a.status] ?? 0) + 1;
      return acc;
    }, {}),
  ).map(([name, value]) => ({ name: name.replace(/_/g, " "), value }));

  const days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const weekly = days.map((d, i) => ({
    name: d,
    Applications: 8 + ((i * 3) % 9),
    Interviews: 3 + (i % 4),
    Shortlisted: 2 + (i % 3),
  }));

  const displayName =
    profile?.full_name ??
    client?.contact_person ??
    client?.name ??
    user?.email ??
    "there";
  const firstName = displayName.split(" ")[0];
  const initials = displayName.split(" ").map((s: string) => s[0]).join("").slice(0, 2).toUpperCase();

  const ROWS_PER_PAGE = 6; // pagination: rows per page (5-7 range)
  const [appsPage, setAppsPage] = useState(1);
  const [hrPage, setHrPage] = useState(1);

  const appsTotalPages = Math.max(1, Math.ceil(apps.length / ROWS_PER_PAGE));
  const paginatedApps = apps.slice((appsPage - 1) * ROWS_PER_PAGE, appsPage * ROWS_PER_PAGE);

  const hrTotalPages = Math.max(1, Math.ceil(hrConnects.length / ROWS_PER_PAGE));
  const paginatedHr = hrConnects.slice((hrPage - 1) * ROWS_PER_PAGE, hrPage * ROWS_PER_PAGE);

  return (
    <div className="space-y-6">
      {showBack && (
        <Link to="/clients" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="h-4 w-4" /> Back to Clients
        </Link>
      )}

      {/* Hero */}
      <Card
        className="p-6 md:p-8 border-0 text-white relative overflow-hidden"
        style={{ background: "var(--gradient-primary)" }}
      >
        <div className="absolute -right-10 -top-10 h-56 w-56 rounded-full bg-white/10 blur-2xl" />
        <div className="absolute -right-24 bottom-0 h-64 w-64 rounded-full bg-white/5 blur-2xl" />
        <div className="relative flex flex-col md:flex-row md:items-center gap-6">
          <div className="h-20 w-20 rounded-2xl bg-white/20 backdrop-blur grid place-items-center text-2xl font-bold ring-2 ring-white/30 overflow-hidden">
            {profile?.avatar_url ? (
              <img src={profile.avatar_url} alt={displayName} className="h-full w-full object-cover" />
            ) : (initials || "?")}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-white/70 text-xs uppercase tracking-[0.2em] font-medium">
              {isAdminView ? "Client Dashboard" : "Welcome back"}
            </p>
            <h1 className="text-2xl md:text-3xl font-bold mt-1 truncate">
              {isAdminView ? displayName : `Hi ${firstName} 👋`}
            </h1>
            <p className="text-white/80 text-sm mt-1">
              {isAdminView
                ? "Complete profile, applications and HR activity."
                : "Here's what's happening with your profile and applications."}
            </p>
            <div className="flex flex-wrap gap-x-5 gap-y-2 mt-4 text-xs text-white/85">
              {profile?.email || client?.email ? (
                <span className="inline-flex items-center gap-1.5"><Mail className="h-3.5 w-3.5" />{profile?.email ?? client?.email}</span>
              ) : null}
              {profile?.phone || client?.phone ? (
                <span className="inline-flex items-center gap-1.5"><Phone className="h-3.5 w-3.5" />{profile?.phone ?? client?.phone}</span>
              ) : null}
              {profile?.current_company ? (
                <span className="inline-flex items-center gap-1.5"><Building2 className="h-3.5 w-3.5" />{profile.current_company}</span>
              ) : null}
              {profile?.current_ctc ? (
                <span className="inline-flex items-center gap-1.5"><IndianRupee className="h-3.5 w-3.5" />{profile.current_ctc}</span>
              ) : null}
              {client?.location ? (
                <span className="inline-flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5" />{client.location}</span>
              ) : null}
              {profile?.doj ? (
                <span className="inline-flex items-center gap-1.5"><CalendarDays className="h-3.5 w-3.5" />DOJ {profile.doj}</span>
              ) : null}
            </div>
          </div>
          {client?.status && (
            <div className="shrink-0">
              <StatusBadge status={client.status} />
            </div>
          )}
        </div>
      </Card>

      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total Jobs Applied" value={apps.length} icon={<FileText className="h-5 w-5" />} tone="primary" />
        <StatCard label="Active Applications" value={active} icon={<Hourglass className="h-5 w-5" />} tone="info" />
        <StatCard label="Interviews" value={interviews} icon={<CalendarCheck className="h-5 w-5" />} tone="warning" />
        <StatCard label="Offers Received" value={offers} icon={<CheckCircle2 className="h-5 w-5" />} tone="success" />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-1 p-5 border-0 shadow-[var(--shadow-card)]">
          <h3 className="font-semibold mb-4">Applications Trend (Weekly)</h3>
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={weekly}>
              <CartesianGrid strokeDasharray="3 3" stroke="#eef" />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Line dataKey="Applications" stroke="#6366f1" strokeWidth={2} />
              <Line dataKey="Interviews" stroke="#0ea5e9" strokeWidth={2} />
              <Line dataKey="Shortlisted" stroke="#10b981" strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </Card>

        <Card className="p-5 border-0 shadow-[var(--shadow-card)]">
          <h3 className="font-semibold mb-4">Applications by Status</h3>
          {byStatus.length > 0 ? (
            <ResponsiveContainer width="100%" height={240}>
              <PieChart>
                <Pie data={byStatus} dataKey="value" nameKey="name" innerRadius={45} outerRadius={80} paddingAngle={2}>
                  {byStatus.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Pie>
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[240px] grid place-items-center text-sm text-muted-foreground">No data yet</div>
          )}
        </Card>

        <Card className="p-5 border-0 shadow-[var(--shadow-card)]">
          <h3 className="font-semibold mb-4">Applications by Source</h3>
          {bySource.length > 0 ? (
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={bySource}>
                <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} />
                <Tooltip />
                <Bar dataKey="value" fill="#6366f1" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[240px] grid place-items-center text-sm text-muted-foreground">No data yet</div>
          )}
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {/* Applications table — kept tabular (too many columns for a list), reskinned */}
        <Card className="lg:col-span-2 p-5 md:p-6 border-0 shadow-[var(--shadow-card)] rounded-2xl">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold">Recent Applications</h3>
            {!isAdminView && (
              <Link to="/my-applications" className="text-xs font-medium text-primary hover:underline shrink-0">
                View all →
              </Link>
            )}
          </div>
          <div className="overflow-x-auto -mx-1 px-1">
            <table className="w-full text-sm">
              <thead className="text-[11px] text-muted-foreground border-b uppercase tracking-wide">
                <tr className="text-left">
                  <th className="pb-2.5 font-medium">Job Title</th>
                  <th className="pb-2.5 font-medium">Company</th>
                  <th className="pb-2.5 font-medium">Location</th>
                  <th className="pb-2.5 font-medium">CTC</th>
                  <th className="pb-2.5 font-medium">Applied</th>
                  <th className="pb-2.5 font-medium">Status</th>
                  {!isAdminView && <th className="pb-2.5 w-8"></th>}
                </tr>
              </thead>
              <tbody>
                {paginatedApps.map((a: any) => (
                  <tr key={a.id} className="border-b last:border-0 hover:bg-muted/30 transition-colors">
                    <td className="py-3.5 font-medium">{a.job_title}</td>
                    <td className="py-3.5">{a.company_name ?? "—"}</td>
                    <td className="py-3.5 text-muted-foreground">{a.location ?? "—"}</td>
                    <td className="py-3.5">{a.ctc_offered ?? "—"}</td>
                    <td className="py-3.5 text-muted-foreground">{a.applied_date ?? "—"}</td>
                    <td className="py-3.5"><StatusBadge status={a.status} /></td>
                    {!isAdminView && (
                      <td className="py-3.5">
                        <Button size="icon" variant="ghost" className="h-7 w-7 hover:bg-destructive/10" onClick={() => deleteApp(a.id)}>
                          <Trash2 className="h-3.5 w-3.5 text-destructive" />
                        </Button>
                      </td>
                    )}
                  </tr>
                ))}
                {apps.length === 0 && (
                  <tr>
                    <td colSpan={isAdminView ? 6 : 7} className="py-10">
                      <div className="flex flex-col items-center gap-2 text-muted-foreground">
                        <Inbox className="h-8 w-8 text-muted-foreground/40" />
                        <span className="text-sm">No applications yet</span>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          {apps.length > ROWS_PER_PAGE && (
           <div className="flex items-center justify-between mt-4 pt-3 border-t">
             <span className="text-xs text-muted-foreground">
               Page {appsPage} of {appsTotalPages}
              </span>
             <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  className="h-7 px-2.5 text-xs"
                  disabled={appsPage === 1}
                  onClick={() => setAppsPage((p) => Math.max(1, p - 1))}
                >
                  Previous
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-7 px-2.5 text-xs"
                  disabled={appsPage === appsTotalPages}
                onClick={() => setAppsPage((p) => Math.min(appsTotalPages, p + 1))}
                >
                  Next
               </Button>
             </div>
            </div>
       )}
        </Card>

        {/* HR Connects — reference "Transactions" list style instead of a table */}
        <Card className="p-5 md:p-6 border-0 shadow-[var(--shadow-card)] rounded-2xl">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold">HR Connects</h3>
            {!isAdminView && (
              <Link to="/my-hr-connects" className="text-xs font-medium text-primary hover:underline shrink-0">
                View all →
              </Link>
            )}
          </div>
          <div className="space-y-1.5">
            {paginatedHr.map((r: any, i: number) => {
              const Icon = channelIcon[String(r.channel).toLowerCase()] ?? Mail;
              const hrInitials = String(r.hr_name ?? "?").split(" ").map((s: string) => s[0]).join("").slice(0, 2).toUpperCase();
              return (
                <div key={r.id} className="flex items-center gap-3 p-2 rounded-xl hover:bg-muted/30 transition-colors group">
                  <div className={`h-10 w-10 rounded-full grid place-items-center text-xs font-semibold shrink-0 ${AVATAR_TONES[i % AVATAR_TONES.length]}`}>
                    {hrInitials}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{r.hr_name}</p>
                    <p className="text-xs text-muted-foreground truncate">
                      {r.designation ?? "—"} · {r.company ?? r.clients?.name ?? "—"}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <Badge variant="outline" className="capitalize text-[10px] font-normal px-2 py-0">
                      {r.connection_status ?? "pending"}
                    </Badge>
                    <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                      <Icon className="h-3 w-3" />{r.next_follow_up ?? "—"}
                    </span>
                  </div>
                  {!isAdminView && (
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-7 w-7 hover:bg-destructive/10 opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
                      onClick={() => deleteHr(r.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5 text-destructive" />
                    </Button>
                  )}
                </div>
              );
            })}
            {hrConnects.length === 0 && (
              <div className="py-10 flex flex-col items-center gap-2 text-muted-foreground">
                <Inbox className="h-8 w-8 text-muted-foreground/40" />
                <span className="text-sm">No HR connects yet</span>
              </div>
            )}
          </div>

          {hrConnects.length > ROWS_PER_PAGE && (
            <div className="flex items-center justify-between mt-4 pt-3 border-t">
              <span className="text-xs text-muted-foreground">
                Page {hrPage} of {hrTotalPages}
              </span>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  className="h-7 px-2.5 text-xs"
                  disabled={hrPage === 1}
                  onClick={() => setHrPage((p) => Math.max(1, p - 1))}
                >
                  Previous
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-7 px-2.5 text-xs"
                  disabled={hrPage === hrTotalPages}
                  onClick={() => setHrPage((p) => Math.min(hrTotalPages, p + 1))}
                >
                  Next
               </Button>
            </div>
            </div>
          )}
        </Card>
      </div>


      {!isAdminView && (
        <Card className="p-5 border-0 shadow-[var(--shadow-card)]">
          <h3 className="font-semibold mb-4">Quick Actions</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              { to: "/my-profile", icon: User, label: "Update Profile", tone: "bg-sky-100 text-sky-700" },
              { to: "/my-applications", icon: FileText, label: "My Applications", tone: "bg-violet-100 text-violet-700" },
              { to: "/my-hr-connects", icon: MessageSquare, label: "HR Connects", tone: "bg-emerald-100 text-emerald-700" },
              { to: "/my-follow-ups", icon: CalendarDays, label: "Follow Ups", tone: "bg-amber-100 text-amber-700" },
            ].map((a) => (
              <Link
                key={a.label}
                to={a.to}
                className="flex flex-col items-center gap-2 p-4 rounded-xl border hover:border-primary hover:shadow-md transition-all"
              >
                <div className={`h-10 w-10 rounded-lg grid place-items-center ${a.tone}`}>
                  <a.icon className="h-5 w-5" />
                </div>
                <span className="text-xs font-medium">{a.label}</span>
              </Link>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
