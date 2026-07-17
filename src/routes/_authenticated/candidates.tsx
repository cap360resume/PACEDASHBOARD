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
import { Plus, Search } from "lucide-react";
import { PageHeader } from "@/components/dashboard/primitives";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/candidates")({ component: CandidatesPage });

function CandidatesPage() {
  const qc = useQueryClient();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<any>({ full_name: "", email: "", phone: "", current_company: "", location: "", skills: "", source: "LinkedIn", client_id: "" });

  const { data: candidates = [] } = useQuery({
    queryKey: ["candidates"],
    queryFn: async () => (await supabase.from("candidates").select("*, clients(name)").order("created_at", { ascending: false })).data ?? [],
  });
  const { data: clients = [] } = useQuery({
    queryKey: ["clients-list"],
    queryFn: async () => (await supabase.from("clients").select("id, name")).data ?? [],
  });

  const filtered = candidates.filter((c: any) => c.full_name.toLowerCase().includes(q.toLowerCase()));

  const submit = async () => {
    const payload = { ...form };
    if (!payload.client_id) delete payload.client_id;
    const { error } = await supabase.from("candidates").insert(payload);
    if (error) return toast.error(error.message);
    toast.success("Candidate added");
    setOpen(false);
    qc.invalidateQueries({ queryKey: ["candidates"] });
  };

  return (
    <div className="space-y-6">
      <PageHeader title="Candidates" subtitle={`${candidates.length} candidates in pipeline`}
        action={
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild><Button style={{ background: "var(--gradient-primary)" }} className="text-primary-foreground"><Plus className="h-4 w-4 mr-2" />Add Candidate</Button></DialogTrigger>
            <DialogContent className="max-w-lg">
              <DialogHeader><DialogTitle>Add New Candidate</DialogTitle></DialogHeader>
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2"><Label>Full Name</Label><Input value={form.full_name} onChange={e=>setForm({...form,full_name:e.target.value})} /></div>
                <div><Label>Email</Label><Input value={form.email} onChange={e=>setForm({...form,email:e.target.value})} /></div>
                <div><Label>Phone</Label><Input value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})} /></div>
                <div><Label>Current Company</Label><Input value={form.current_company} onChange={e=>setForm({...form,current_company:e.target.value})} /></div>
                <div><Label>Location</Label><Input value={form.location} onChange={e=>setForm({...form,location:e.target.value})} /></div>
                <div className="col-span-2"><Label>Skills</Label><Input value={form.skills} onChange={e=>setForm({...form,skills:e.target.value})} /></div>
                <div>
                  <Label>Source</Label>
                  <Select value={form.source} onValueChange={v=>setForm({...form,source:v})}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{["LinkedIn","Naukri","Referral","Indeed","Company Website","Others"].map(s=><SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Client</Label>
                  <Select value={form.client_id} onValueChange={v=>setForm({...form,client_id:v})}>
                    <SelectTrigger><SelectValue placeholder="Choose client" /></SelectTrigger>
                    <SelectContent>{clients.map((c:any)=><SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
              </div>
              <DialogFooter><Button onClick={submit}>Save Candidate</Button></DialogFooter>
            </DialogContent>
          </Dialog>
        }
      />

      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input placeholder="Search candidates..." value={q} onChange={e => setQ(e.target.value)} className="pl-9" />
      </div>

      <Card className="border-0 shadow-[var(--shadow-card)] overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-secondary/60 text-xs uppercase text-muted-foreground">
            <tr className="text-left">
              <th className="px-4 py-3 font-medium">Candidate</th>
              <th className="px-4 py-3 font-medium">Contact</th>
              <th className="px-4 py-3 font-medium">Company</th>
              <th className="px-4 py-3 font-medium">Skills</th>
              <th className="px-4 py-3 font-medium">Source</th>
              <th className="px-4 py-3 font-medium">Client</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((c: any) => (
              <tr key={c.id} className="border-t hover:bg-secondary/30">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <div className="h-9 w-9 rounded-full grid place-items-center text-xs font-semibold text-primary" style={{ background: "var(--primary-soft)" }}>{c.full_name.split(" ").map((n: string) => n[0]).join("").slice(0,2)}</div>
                    <div>
                      <div className="font-medium">{c.full_name}</div>
                      <div className="text-xs text-muted-foreground">{c.location}</div>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-3 text-muted-foreground">
                  <div>{c.email}</div><div className="text-xs">{c.phone}</div>
                </td>
                <td className="px-4 py-3">{c.current_company}</td>
                <td className="px-4 py-3 text-muted-foreground">{c.skills}</td>
                <td className="px-4 py-3"><span className="text-xs px-2 py-1 rounded-md bg-secondary">{c.source}</span></td>
                <td className="px-4 py-3 text-muted-foreground">{c.clients?.name ?? "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
