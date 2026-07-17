import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { useState } from "react";
import { format } from "date-fns";

export const TIMELINE_STAGES = [
  "Application Submitted",
  "Resume Viewed",
  "HR Contacted",
  "Recruiter Response",
  "Interview Scheduled",
  "Interview Completed",
  "Feedback Received",
  "Offer Released",
  "Offer Accepted",
  "Offer Rejected",
  "Joined",
];

export function TimelineDialog({
  open, onOpenChange, application, clientId,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  application: { id: string; job_title: string; company_name?: string | null } | null;
  clientId: string | null;
}) {
  const qc = useQueryClient();
  const [stage, setStage] = useState(TIMELINE_STAGES[0]);
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);

  const { data: events = [] } = useQuery({
    queryKey: ["app-timeline", application?.id],
    enabled: !!application?.id && open,
    queryFn: async () => (await (supabase as any).from("application_timeline")
      .select("*").eq("application_id", application!.id).order("event_date", { ascending: false })).data ?? [],
  });

  const addEvent = async () => {
    if (!application) return;
    setBusy(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      const { error } = await (supabase as any).from("application_timeline").insert({
        application_id: application.id,
        client_id: clientId,
        stage,
        notes: notes || null,
        updated_by: user?.id ?? null,
      });
      if (error) throw error;
      setNotes("");
      toast.success("Timeline updated");
      qc.invalidateQueries({ queryKey: ["app-timeline", application.id] });
    } catch (e: any) {
      toast.error(e.message ?? "Failed");
    } finally { setBusy(false); }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle>{application?.job_title ?? "Timeline"}</DialogTitle>
          <DialogDescription>{application?.company_name ?? "—"} · complete application history</DialogDescription>
        </DialogHeader>

        <div className="grid gap-3 rounded-lg border p-3 bg-secondary/30">
          <Label className="text-xs uppercase tracking-wide text-muted-foreground">Add timeline event</Label>
          <div className="grid grid-cols-[1fr_auto] gap-2">
            <Select value={stage} onValueChange={setStage}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {TIMELINE_STAGES.map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}
              </SelectContent>
            </Select>
            <Button onClick={addEvent} disabled={busy}>Add</Button>
          </div>
          <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Notes (optional)" rows={2} />
        </div>

        <div className="flex-1 overflow-y-auto -mx-1 px-1">
          {events.length === 0 ? (
            <div className="py-10 text-center text-sm text-muted-foreground">No timeline events yet.</div>
          ) : (
            <ol className="relative border-l-2 border-primary/20 pl-6 pt-4 space-y-5">
              {events.map((e: any) => (
                <li key={e.id} className="relative">
                  <div className="absolute -left-[29px] top-1 h-4 w-4 rounded-full bg-primary ring-4 ring-primary/15" />
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div className="font-semibold">{e.stage}</div>
                    <div className="text-xs text-muted-foreground">
                      {format(new Date(e.event_date), "dd MMM yyyy · h:mm a")}
                    </div>
                  </div>
                  {e.notes && <div className="text-sm text-muted-foreground mt-1">{e.notes}</div>}
                </li>
              ))}
            </ol>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Close</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
