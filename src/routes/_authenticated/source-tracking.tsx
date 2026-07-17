import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/dashboard/primitives";
import { PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Legend, CartesianGrid } from "recharts";
import { TrendingUp, Layers, Trophy, Sparkles } from "lucide-react";

const COLORS = ["#6366f1","#0ea5e9","#10b981","#f59e0b","#ec4899","#94a3b8"];

export const Route = createFileRoute("/_authenticated/source-tracking")({ component: SourceTracking });

// CHANGED: small themed tooltip so chart hovers match the rest of the dashboard instead of the default recharts box
function ChartTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg border bg-background px-3 py-2 text-xs shadow-lg">
      {label && <p className="mb-1 font-medium">{label}</p>}
      {payload.map((p: any, i: number) => (
        <div key={i} className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full" style={{ background: p.color ?? p.fill }} />
          <span className="text-muted-foreground">{p.name}:</span>
          <span className="font-medium text-foreground">{p.value}</span>
        </div>
      ))}
    </div>
  );
}

function SourceTracking() {
  const { data: apps = [] } = useQuery({
    queryKey: ["apps-source"],
    queryFn: async () => (await supabase.from("applications").select("source, status")).data ?? [],
  });

  const bySource = Object.entries(apps.reduce<Record<string, number>>((a, x: any) => { a[x.source ?? "Others"] = (a[x.source ?? "Others"] ?? 0) + 1; return a; }, {})).map(([name, value]) => ({ name, value }));
  const conversion = Object.entries(apps.reduce<Record<string, { total: number; joined: number }>>((a, x: any) => {
    const k = x.source ?? "Others";
    a[k] = a[k] ?? { total: 0, joined: 0 };
    a[k].total += 1;
    if (x.status === "joined") a[k].joined += 1;
    return a;
  }, {})).map(([name, v]) => ({ name, Joined: v.joined, Applied: v.total }));

  // CHANGED: derived (display-only) summary stats from the same data already being fetched — no new queries
  const totalApplications = apps.length;
  const totalSources = bySource.length;
  const topSource = [...bySource].sort((a, b) => b.value - a.value)[0];
  const totalJoined = apps.filter((x: any) => x.status === "joined").length;

  return (
    <div className="space-y-6">
      <PageHeader title="Source Tracking" subtitle="Where your best hires come from" />

      {/* CHANGED: added a quick-glance stat strip above the charts */}
      <div className="grid gap-3 sm:grid-cols-3">
        <Card className="flex items-center gap-3 border-0 p-4 shadow-[var(--shadow-card)]">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg text-primary" style={{ background: "var(--primary-soft)" }}>
            <TrendingUp className="h-5 w-5" />
          </span>
          <div>
            <p className="text-2xl font-bold leading-none">{totalApplications}</p>
            <p className="text-xs text-muted-foreground mt-1">Total applications</p>
          </div>
        </Card>
        <Card className="flex items-center gap-3 border-0 p-4 shadow-[var(--shadow-card)]">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg text-primary" style={{ background: "var(--primary-soft)" }}>
            <Layers className="h-5 w-5" />
          </span>
          <div>
            <p className="text-2xl font-bold leading-none">{totalSources}</p>
            <p className="text-xs text-muted-foreground mt-1">Active sources</p>
          </div>
        </Card>
        <Card className="flex items-center gap-3 border-0 p-4 shadow-[var(--shadow-card)]">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg text-primary" style={{ background: "var(--primary-soft)" }}>
            <Trophy className="h-5 w-5" />
          </span>
          <div>
            <p className="text-2xl font-bold leading-none truncate">{topSource?.name ?? "—"}</p>
            <p className="text-xs text-muted-foreground mt-1">Top source{topSource ? ` · ${topSource.value} apps` : ""}</p>
          </div>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* CHANGED: card gets a top accent bar + hover shadow lift, matching the rest of the dashboard's card styling */}
        <Card className="relative overflow-hidden p-5 border-0 shadow-[var(--shadow-card)] transition-shadow hover:shadow-[var(--shadow-elevated)]">
          <div className="absolute inset-x-0 top-0 h-1" style={{ background: "var(--gradient-primary)" }} />
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-semibold">Applications by Source</h3>
            <Sparkles className="h-4 w-4 text-muted-foreground" />
          </div>
          {bySource.length === 0 ? (
            // CHANGED: friendlier empty state instead of an empty chart canvas
            <div className="flex h-[300px] flex-col items-center justify-center gap-2 text-center text-muted-foreground">
              <Layers className="h-8 w-8 opacity-40" />
              <p className="text-sm">No applications yet</p>
            </div>
          ) : (
            <div className="relative">
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie data={bySource} dataKey="value" nameKey="name" innerRadius={70} outerRadius={110} paddingAngle={3}>
                    {bySource.map((_, i) => (
                      <Cell key={i} fill={COLORS[i % COLORS.length]} stroke="var(--background)" strokeWidth={2} />
                    ))}
                  </Pie>
                  <Tooltip content={<ChartTooltip />} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
              {/* CHANGED: center label inside the donut showing the total, purely visual */}
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center" style={{ marginBottom: 32 }}>
                <span className="text-2xl font-bold leading-none">{totalApplications}</span>
                <span className="text-[11px] text-muted-foreground mt-1">Total</span>
              </div>
            </div>
          )}
        </Card>

        <Card className="relative overflow-hidden p-5 border-0 shadow-[var(--shadow-card)] transition-shadow hover:shadow-[var(--shadow-elevated)]">
          <div className="absolute inset-x-0 top-0 h-1" style={{ background: "var(--gradient-primary)" }} />
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-semibold">Conversion by Source</h3>
            {/* CHANGED: small joined-count chip for a quick read without digging into the chart */}
            <span className="rounded-full px-2.5 py-0.5 text-[11px] font-medium text-emerald-700 bg-emerald-100 dark:bg-emerald-950/40 dark:text-emerald-400">
              {totalJoined} joined
            </span>
          </div>
          {conversion.length === 0 ? (
            <div className="flex h-[300px] flex-col items-center justify-center gap-2 text-center text-muted-foreground">
              <TrendingUp className="h-8 w-8 opacity-40" />
              <p className="text-sm">No conversion data yet</p>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={conversion}>
                <CartesianGrid strokeDasharray="3 3" stroke="#eef" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                <Tooltip content={<ChartTooltip />} cursor={{ fill: "var(--primary-soft)", opacity: 0.4 }} />
                <Legend />
                <Bar dataKey="Applied" fill="#6366f1" radius={[6,6,0,0]} />
                <Bar dataKey="Joined" fill="#10b981" radius={[6,6,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </Card>
      </div>
    </div>
  );
}