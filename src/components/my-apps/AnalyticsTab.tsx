import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip, PieChart, Pie, Cell, LineChart, Line, CartesianGrid, Legend } from "recharts";

const COLORS = ["#84cc16", "#3b82f6", "#f59e0b", "#ec4899", "#8b5cf6", "#14b8a6", "#ef4444", "#6366f1"];

export function AnalyticsTab({ clientId }: { clientId: string | null }) {
  const { data: apps = [] } = useQuery({
    queryKey: ["my-apps", clientId],
    enabled: !!clientId,
    queryFn: async () => (await supabase.from("applications").select("status,source,applied_date").eq("client_id", clientId!)).data ?? [],
  });

  const byMonth = useMemo(() => {
    const map = new Map<string, number>();
    for (const a of apps as any[]) {
      const d = new Date(a.applied_date);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      map.set(key, (map.get(key) ?? 0) + 1);
    }
    return Array.from(map.entries()).sort(([a], [b]) => a.localeCompare(b)).map(([month, count]) => ({ month, count }));
  }, [apps]);

  const bySource = useMemo(() => {
    const map = new Map<string, number>();
    for (const a of apps as any[]) map.set(a.source ?? "Other", (map.get(a.source ?? "Other") ?? 0) + 1);
    return Array.from(map.entries()).map(([name, value]) => ({ name, value }));
  }, [apps]);

  const byStatus = useMemo(() => {
    const map = new Map<string, number>();
    for (const a of apps as any[]) map.set(a.status ?? "applied", (map.get(a.status ?? "applied") ?? 0) + 1);
    return Array.from(map.entries()).map(([name, value]) => ({ name, value }));
  }, [apps]);

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card className="p-5 border-0 shadow-[var(--shadow-card)] lg:col-span-2">
        <h3 className="font-semibold mb-4">Applications by Month</h3>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={byMonth}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
              <XAxis dataKey="month" tick={{ fontSize: 12 }} />
              <YAxis tick={{ fontSize: 12 }} allowDecimals={false} />
              <Tooltip />
              <Line type="monotone" dataKey="count" stroke="#84cc16" strokeWidth={2} dot={{ r: 4 }} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </Card>
      <Card className="p-5 border-0 shadow-[var(--shadow-card)]">
        <h3 className="font-semibold mb-4">Applications by Source</h3>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={bySource} dataKey="value" nameKey="name" outerRadius={90} label>
                {bySource.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
              </Pie>
              <Legend />
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </Card>
      <Card className="p-5 border-0 shadow-[var(--shadow-card)]">
        <h3 className="font-semibold mb-4">Applications by Status</h3>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={byStatus}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 12 }} allowDecimals={false} />
              <Tooltip />
              <Bar dataKey="value" fill="#3b82f6" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </div>
  );
}
