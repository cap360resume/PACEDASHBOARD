import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus } from "lucide-react";
import { PageHeader, StatusBadge } from "@/components/dashboard/primitives";
import { toast } from "sonner";

const STATUSES = ["applied","interview","interview_completed","shortlisted","offer_released","joined","rejected","on_hold"];
const SOURCES = ["LinkedIn","Naukri","Referral","Indeed","Company Website","Others"];

export const Route = createFileRoute("/_authenticated/applications")({ component: ApplicationsPage });

function ApplicationsPage() {
  const qc = useQueryClient();
  const [filter, setFilter] = useState("all");
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<any>({ candidate_id: "", client_id: "", job_title: "", status: "applied", source: "LinkedIn" });

  const { data: apps = [] } = useQuery({
    queryKey: ["applications"],
    queryFn: async () => (await supabase.from("applications").select("*, candidates(full_name), clients(name)").order("applied_date", { ascending: false })).data ?? [],
  });
  const { data: clients = [] } = useQuery({ queryKey: ["clients-list"], queryFn: async () => (await supabase.from("clients").select("id,name")).data ?? [] });
  const { data: candidates = [] } = useQuery({ queryKey: ["candidates-list"], queryFn: async () => (await supabase.from("candidates").select("id,full_name")).data ?? [] });

  const filtered = filter === "all" ? apps : apps.filter((a: any) => a.status === filter);

  const submit = async () => {
    const { error } = await supabase.from("applications").insert(form);
    if (error) return toast.error(error.message);
    toast.success("Application added");
    setOpen(false);
    qc.invalidateQueries({ queryKey: ["applications"] });
  };

  const updateStatus = async (id: string, status: string) => {
    const { error } = await supabase.from("applications").update({ status }).eq("id", id);
    if (error) return toast.error(error.message);
    qc.invalidateQueries({ queryKey: ["applications"] });
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Applications" subtitle={`${apps.length} total — ${apps.filter((a:any)=>a.status==='interview').length} in interview`}
        action={
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild><Button style={{ background: "var(--gradient-primary)" }} className="text-primary-foreground"><Plus className="h-4 w-4 mr-2" />Add Application</Button></DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>New Application</DialogTitle></DialogHeader>
              <div className="space-y-4">
                <div><Label>Job Title</Label><Input value={form.job_title} onChange={e=>setForm({...form,job_title:e.target.value})} /></div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Candidate</Label>
                    <Select value={form.candidate_id} onValueChange={v=>setForm({...form,candidate_id:v})}>
                      <SelectTrigger><SelectValue placeholder="Select..." /></SelectTrigger>
                      <SelectContent>{candidates.map((c:any)=><SelectItem key={c.id} value={c.id}>{c.full_name}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Client</Label>
                    <Select value={form.client_id} onValueChange={v=>setForm({...form,client_id:v})}>
                      <SelectTrigger><SelectValue placeholder="Select..." /></SelectTrigger>
                      <SelectContent>{clients.map((c:any)=><SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Status</Label>
                    <Select value={form.status} onValueChange={v=>setForm({...form,status:v})}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>{STATUSES.map(s=><SelectItem key={s} value={s} className="capitalize">{s.replace(/_/g," ")}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Source</Label>
                    <Select value={form.source} onValueChange={v=>setForm({...form,source:v})}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>{SOURCES.map(s=><SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                </div>
              </div>
              <DialogFooter><Button onClick={submit}>Create</Button></DialogFooter>
            </DialogContent>
          </Dialog>
        }
      />

      <div className="flex flex-wrap gap-2">
        <button onClick={()=>setFilter("all")} className={`px-3 py-1.5 text-sm rounded-md ${filter==="all"?"bg-primary text-primary-foreground":"bg-secondary text-secondary-foreground hover:bg-secondary/70"}`}>All ({apps.length})</button>
        {STATUSES.map(s => {
          const count = apps.filter((a:any)=>a.status===s).length;
          return <button key={s} onClick={()=>setFilter(s)} className={`px-3 py-1.5 text-sm rounded-md capitalize ${filter===s?"bg-primary text-primary-foreground":"bg-secondary text-secondary-foreground hover:bg-secondary/70"}`}>{s.replace(/_/g," ")} ({count})</button>;
        })}
      </div>

      <Card className="border-0 shadow-[var(--shadow-card)] overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-secondary/60 text-xs uppercase text-muted-foreground">
            <tr className="text-left">
              <th className="px-4 py-3 font-medium">Candidate</th>
              <th className="px-4 py-3 font-medium">Company</th>
              <th className="px-4 py-3 font-medium">Job Title</th>
              <th className="px-4 py-3 font-medium">Source</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Applied</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((a: any) => (
              <tr key={a.id} className="border-t hover:bg-secondary/30">
                <td className="px-4 py-3 font-medium">{a.candidates?.full_name}</td>
                <td className="px-4 py-3 text-muted-foreground">{a.clients?.name}</td>
                <td className="px-4 py-3">{a.job_title}</td>
                <td className="px-4 py-3 text-muted-foreground">{a.source}</td>
                <td className="px-4 py-3">
                  <Select value={a.status} onValueChange={(v) => updateStatus(a.id, v)}>
                    <SelectTrigger className="h-8 w-44 border-0 bg-transparent p-0"><StatusBadge status={a.status} /></SelectTrigger>
                    <SelectContent>{STATUSES.map(s => <SelectItem key={s} value={s} className="capitalize">{s.replace(/_/g," ")}</SelectItem>)}</SelectContent>
                  </Select>
                </td>
                <td className="px-4 py-3 text-muted-foreground">{a.applied_date}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
