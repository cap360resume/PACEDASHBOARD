import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/dashboard/primitives";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend, BarChart, Bar, PieChart, Pie, Cell } from "recharts";
import { Download, FileBarChart2 } from "lucide-react";
import { Button } from "@/components/ui/button";

const COLORS = ["#6366f1","#10b981","#f59e0b","#0ea5e9","#ec4899"];

export const Route = createFileRoute("/_authenticated/reports")({ component: ReportsPage });

function ReportsPage() {
  const { data: apps = [] } = useQuery({ queryKey: ["report-apps"], queryFn: async () => (await supabase.from("applications").select("*")).data ?? [] });
  const { data: clients = [] } = useQuery({ queryKey: ["report-clients"], queryFn: async () => (await supabase.from("clients").select("*")).data ?? [] });

  const months = ["Nov","Dec","Jan","Feb","Mar","Apr"];
  const trend = months.map((m,i)=>({ name: m, Applications: 320+i*60, Joined: 20+i*5 }));
  const byStatus = Object.entries(apps.reduce<Record<string,number>>((a,x:any)=>{a[x.status]=(a[x.status]??0)+1;return a;},{})).map(([n,v])=>({ name:n, value:v }));

  const exportCsv = () => {
    const rows = [["Job Title","Candidate","Client","Status","Source","Applied"], ...apps.map((a:any)=>[a.job_title,a.candidates?.full_name??"",a.clients?.name??"",a.status,a.source,a.applied_date])];
    const csv = rows.map(r=>r.map(c=>`"${String(c).replace(/"/g,'""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob); a.download = "pace-report.csv"; a.click();
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Reports" subtitle="Insights across clients, candidates and pipeline"
        action={<Button onClick={exportCsv} variant="outline"><Download className="h-4 w-4 mr-2" />Export CSV</Button>} />

      <div className="grid gap-4 md:grid-cols-4">
        {[
          { label: "Total Applications", value: apps.length, tone: "text-primary" },
          { label: "Active Clients", value: clients.length, tone: "text-emerald-600" },
          { label: "Selected", value: apps.filter((a:any)=>["shortlisted","offer_released"].includes(a.status)).length, tone: "text-amber-600" },
          { label: "Joined", value: apps.filter((a:any)=>a.status==="joined").length, tone: "text-rose-600" },
        ].map(s => (
          <Card key={s.label} className="p-5 border-0 shadow-[var(--shadow-card)]">
            <FileBarChart2 className={`h-5 w-5 ${s.tone} mb-2`} />
            <div className="text-xs text-muted-foreground">{s.label}</div>
            <div className="text-3xl font-bold mt-1">{s.value}</div>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2 p-5 border-0 shadow-[var(--shadow-card)]">
          <h3 className="font-semibold mb-4">Pipeline Trend</h3>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={trend}>
              <CartesianGrid strokeDasharray="3 3" stroke="#eef" />
              <XAxis dataKey="name" /><YAxis /><Tooltip /><Legend />
              <Line dataKey="Applications" stroke="#6366f1" strokeWidth={2} />
              <Line dataKey="Joined" stroke="#10b981" strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </Card>
        <Card className="p-5 border-0 shadow-[var(--shadow-card)]">
          <h3 className="font-semibold mb-4">Status Mix</h3>
          <ResponsiveContainer width="100%" height={260}>
            <PieChart>
              <Pie data={byStatus} dataKey="value" nameKey="name" outerRadius={90}>
                {byStatus.map((_,i)=><Cell key={i} fill={COLORS[i%COLORS.length]} />)}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </Card>
      </div>

      <Card className="p-5 border-0 shadow-[var(--shadow-card)]">
        <h3 className="font-semibold mb-4">Monthly Applications</h3>
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={trend}>
            <CartesianGrid strokeDasharray="3 3" stroke="#eef" />
            <XAxis dataKey="name" /><YAxis /><Tooltip />
            <Bar dataKey="Applications" fill="#6366f1" radius={[6,6,0,0]} />
          </BarChart>
        </ResponsiveContainer>
      </Card>
    </div>
  );
}
