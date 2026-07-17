import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/dashboard/primitives";
import { TimelineDialog } from "./TimelineDialog";
import { History } from "lucide-react";

export function BacktrackingTab({ clientId, search }: { clientId: string | null; search: string }) {
  const [open, setOpen] = useState<any>(null);

  const { data: apps = [] } = useQuery({
    queryKey: ["my-apps", clientId],
    enabled: !!clientId,
    queryFn: async () => (await supabase.from("applications").select("id,job_title,company_name,status,applied_date").eq("client_id", clientId!).order("applied_date", { ascending: false })).data ?? [],
  });
  const { data: latest = [] } = useQuery({
    queryKey: ["timeline-latest", clientId],
    enabled: !!clientId,
    queryFn: async () => (await (supabase as any).from("application_timeline").select("application_id,stage,event_date").eq("client_id", clientId!).order("event_date", { ascending: false })).data ?? [],
  });

  const latestByApp = useMemo(() => {
    const m = new Map<string, { stage: string; event_date: string }>();
    for (const e of latest as any[]) if (!m.has(e.application_id)) m.set(e.application_id, e);
    return m;
  }, [latest]);

  const filtered = useMemo(() => {
    const s = search.trim().toLowerCase();
    if (!s) return apps;
    return apps.filter((a: any) => `${a.job_title} ${a.company_name ?? ""}`.toLowerCase().includes(s));
  }, [apps, search]);

  return (
    <>
      <Card className="border-0 shadow-[var(--shadow-card)] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-secondary/60 text-xs uppercase text-muted-foreground">
              <tr className="text-left">
                <th className="px-4 py-3">Application</th>
                <th className="px-4 py-3">Company</th>
                <th className="px-4 py-3">Applied</th>
                <th className="px-4 py-3">Current Stage</th>
                <th className="px-4 py-3">Last Update</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 w-24"></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((a: any) => {
                const last = latestByApp.get(a.id);
                return (
                  <tr key={a.id} className="border-t hover:bg-secondary/30">
                    <td className="px-4 py-3 font-medium">{a.job_title}</td>
                    <td className="px-4 py-3">{a.company_name ?? "—"}</td>
                    <td className="px-4 py-3 text-muted-foreground">{a.applied_date}</td>
                    <td className="px-4 py-3">{last?.stage ?? "Application Submitted"}</td>
                    <td className="px-4 py-3 text-muted-foreground">{last ? new Date(last.event_date).toLocaleDateString() : "—"}</td>
                    <td className="px-4 py-3"><StatusBadge status={a.status} /></td>
                    <td className="px-4 py-3">
                      <Button size="sm" variant="outline" onClick={() => setOpen(a)}><History className="h-3.5 w-3.5 mr-1" />Timeline</Button>
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && <tr><td colSpan={7} className="py-10 text-center text-muted-foreground">No applications to track</td></tr>}
            </tbody>
          </table>
        </div>
      </Card>

      <TimelineDialog open={!!open} onOpenChange={(v) => !v && setOpen(null)} application={open} clientId={clientId} />
    </>
  );
}
