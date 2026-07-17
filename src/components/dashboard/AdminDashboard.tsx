import { useMemo } from "react";
import { Card } from "@/components/ui/card";
import { Users, MessageSquare, CalendarDays, Target, BarChart3, Settings } from "lucide-react";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, BarChart, Bar, CartesianGrid, Legend } from "recharts";
import { StatCard, PageHeader } from "./primitives";
import { useDashboardStats } from "@/hooks/use-dashboard-stats";
import { Link } from "@tanstack/react-router";

const SOURCE_COLORS = ["#6366f1", "#0ea5e9", "#10b981", "#f59e0b", "#ec4899", "#94a3b8"];
const STATUS_COLORS: Record<string, string> = {
  connected: "#10b981",
  pending: "#f59e0b",
  responded: "#6366f1",
  no_response: "#94a3b8",
  rejected: "#ef4444",
};

export function AdminDashboard() {
  const { data, isLoading } = useDashboardStats();

  const stats = useMemo(() => {
    const clients = data?.clients ?? [];
    const hr = data?.hr_communications ?? [];
    const followUps = data?.follow_ups ?? [];

    const byChannel = Object.entries(
      hr.reduce<Record<string, number>>((acc, h) => {
        const k = h.channel ?? "Other";
        acc[k] = (acc[k] ?? 0) + 1;
        return acc;
      }, {})
    ).map(([name, value]) => ({ name, value }));

    const byStatus = Object.entries(
      hr.reduce<Record<string, number>>((acc, h) => {
        const k = h.connection_status ?? "pending";
        acc[k] = (acc[k] ?? 0) + 1;
        return acc;
      }, {})
    ).map(([name, value]) => ({ name, value }));

    const now = new Date();
    const months: { key: string; name: string }[] = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months.push({
        key: `${d.getFullYear()}-${d.getMonth()}`,
        name: d.toLocaleDateString(undefined, { month: "short", year: "2-digit" }),
      });
    }
    const trend = months.map((m) => {
      const hrCount = hr.filter((h) => {
        const d = new Date(h.created_at);
        return `${d.getFullYear()}-${d.getMonth()}` === m.key;
      }).length;
      const fuCount = followUps.filter((f) => {
        if (!f.scheduled_date) return false;
        const d = new Date(f.scheduled_date);
        return `${d.getFullYear()}-${d.getMonth()}` === m.key;
      }).length;
      return { name: m.name, "HR Connects": hrCount, "Follow Ups": fuCount };
    });

    const counts = hr.reduce<Record<string, number>>((acc, h) => {
      if (!h.client_id) return acc;
      acc[h.client_id] = (acc[h.client_id] ?? 0) + 1;
      return acc;
    }, {});
    const topClients = clients
      .map((c) => ({ id: c.id, name: c.name, count: counts[c.id] ?? 0 }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
    const topMax = Math.max(1, ...topClients.map((c) => c.count));

    const connected = hr.filter((h) => h.connection_status === "connected").length;

    return {
      clientsCount: clients.length,
      hrCount: hr.length,
      followUpsCount: followUps.length,
      connected,
      byChannel,
      byStatus,
      trend,
      topClients,
      topMax,
      recent: hr.slice(0, 6),
    };
  }, [data]);

  if (isLoading) return <div className="text-muted-foreground">Loading dashboard…</div>;

  return (
    <div className="space-y-6">
      <PageHeader title="Dashboard" subtitle="Live overview of clients and HR tracking activity" />

      <div className="grid gap-4 grid-cols-2 md:grid-cols-4">
        <StatCard label="Total Clients" value={stats.clientsCount} icon={<Users className="h-5 w-5" />} tone="primary" to="/clients" />
        <StatCard label="HR Communications" value={stats.hrCount} icon={<MessageSquare className="h-5 w-5" />} tone="success" to="/hr-tracking" />
        <StatCard label="Connected" value={stats.connected} icon={<Target className="h-5 w-5" />} tone="info" to="/source-tracking" />
        <StatCard label="Follow Ups" value={stats.followUpsCount} icon={<CalendarDays className="h-5 w-5" />} tone="warning" to="/calendar" />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2 p-5 border-0 shadow-[var(--shadow-card)]">
          <h3 className="font-semibold mb-4">Activity Trend (last 6 months)</h3>
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={stats.trend}>
              <CartesianGrid strokeDasharray="3 3" stroke="#eef" />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
              <Tooltip />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Line type="monotone" dataKey="HR Connects" stroke="#6366f1" strokeWidth={2} />
              <Line type="monotone" dataKey="Follow Ups" stroke="#10b981" strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </Card>

        <Card className="p-5 border-0 shadow-[var(--shadow-card)]">
          <h3 className="font-semibold mb-4">HR by Channel</h3>
          {stats.byChannel.length === 0 ? (
            <div className="text-sm text-muted-foreground py-10 text-center">No data yet</div>
          ) : (
            <div className="flex items-center gap-4">
              <ResponsiveContainer width="50%" height={200}>
                <PieChart>
                  <Pie data={stats.byChannel} dataKey="value" nameKey="name" innerRadius={40} outerRadius={70} paddingAngle={2}>
                    {stats.byChannel.map((_, i) => <Cell key={i} fill={SOURCE_COLORS[i % SOURCE_COLORS.length]} />)}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              <ul className="flex-1 space-y-2 text-sm">
                {stats.byChannel.map((s, i) => (
                  <li key={s.name} className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ background: SOURCE_COLORS[i % SOURCE_COLORS.length] }} />
                    <span className="flex-1 capitalize">{s.name}</span>
                    <span className="text-muted-foreground">{s.value}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2 p-5 border-0 shadow-[var(--shadow-card)]">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold">Recent HR Communications</h3>
            <Link to="/hr-tracking" className="text-sm text-primary font-medium hover:underline">View All</Link>
          </div>
          {stats.recent.length === 0 ? (
            <div className="text-sm text-muted-foreground py-10 text-center">No HR communications yet</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-xs text-muted-foreground border-b">
                  <tr className="text-left">
                    <th className="pb-2 font-medium">HR / Hiring Manager</th>
                    <th className="pb-2 font-medium">Company</th>
                    <th className="pb-2 font-medium">Designation</th>
                    <th className="pb-2 font-medium">Channel</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.recent.map((h) => (
                    <tr key={h.id} className="border-b last:border-0">
                      <td className="py-3 font-medium">{h.hr_name}</td>
                      <td className="py-3 text-muted-foreground">{h.company ?? "—"}</td>
                      <td className="py-3 text-muted-foreground">{h.designation ?? "—"}</td>
                      <td className="py-3 text-muted-foreground capitalize">{h.channel}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <Card className="p-5 border-0 shadow-[var(--shadow-card)]">
          <h3 className="font-semibold mb-4">Connection Status</h3>
          {stats.byStatus.length === 0 ? (
            <div className="text-sm text-muted-foreground py-10 text-center">No data yet</div>
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={stats.byStatus}>
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                  {stats.byStatus.map((s, i) => (
                    <Cell key={i} fill={STATUS_COLORS[s.name] ?? SOURCE_COLORS[i % SOURCE_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2 p-5 border-0 shadow-[var(--shadow-card)]">
          <h3 className="font-semibold mb-4">Top Clients by HR Communications</h3>
          {stats.topClients.length === 0 ? (
            <div className="text-sm text-muted-foreground py-10 text-center">No clients yet</div>
          ) : (
            <div className="space-y-3">
              {stats.topClients.map((c) => (
                <Link key={c.id} to="/clients_/$id" params={{ id: c.id }} className="block hover:opacity-80 transition-opacity">
                  <div className="flex justify-between text-sm mb-1">
                    <span className="font-medium">{c.name}</span>
                    <span className="font-semibold">{c.count}</span>
                  </div>
                  <div className="h-2 rounded-full bg-secondary overflow-hidden">
                    <div className="h-full rounded-full" style={{ width: `${(c.count / stats.topMax) * 100}%`, background: "var(--gradient-primary)" }} />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-5 border-0 shadow-[var(--shadow-card)]">
          <h3 className="font-semibold mb-4">Quick Actions</h3>
          <div className="grid grid-cols-2 gap-3">
            {[
              { to: "/clients", icon: Users, label: "Clients", tone: "bg-violet-100 text-violet-700" },
              { to: "/hr-tracking", icon: MessageSquare, label: "HR Tracking", tone: "bg-emerald-100 text-emerald-700" },
              { to: "/source-tracking", icon: Target, label: "Source Tracking", tone: "bg-sky-100 text-sky-700" },
              { to: "/reports", icon: BarChart3, label: "Reports", tone: "bg-rose-100 text-rose-700" },
              { to: "/calendar", icon: CalendarDays, label: "Calendar", tone: "bg-indigo-100 text-indigo-700" },
              { to: "/settings", icon: Settings, label: "Settings", tone: "bg-amber-100 text-amber-700" },
            ].map((a) => (
              <Link key={a.label} to={a.to} className="flex flex-col items-center gap-2 p-4 rounded-xl border hover:border-primary hover:shadow-md transition-all">
                <div className={`h-10 w-10 rounded-lg grid place-items-center ${a.tone}`}><a.icon className="h-5 w-5" /></div>
                <span className="text-xs font-medium text-center">{a.label}</span>
              </Link>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
