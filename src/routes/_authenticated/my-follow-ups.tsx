import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useEffectiveClient } from "@/hooks/use-effective-client";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/dashboard/primitives";
import { Phone, Mail, MessageCircle, Users } from "lucide-react";

const channelIcon: Record<string, any> = { email: Mail, phone: Phone, call: Phone, whatsapp: MessageCircle, meeting: Users };

export const Route = createFileRoute("/_authenticated/my-follow-ups")({ component: MyFollowUps });

function MyFollowUps() {
  const { clientId } = useEffectiveClient();
  const { data: follow = [] } = useQuery({
    queryKey: ["my-follow", clientId],
    enabled: !!clientId,
    queryFn: async () => (await supabase.from("follow_ups").select("*, clients(name)").eq("client_id", clientId!).order("scheduled_date")).data ?? [],
  });

  return (
    <div className="space-y-6">
      <PageHeader title="Follow Ups" subtitle="Your upcoming touchpoints" />
      <div className="grid gap-3">
        {follow.map((f: any) => {
          const Icon = channelIcon[f.channel] ?? Phone;
          return (
            <Card key={f.id} className="p-4 border-0 shadow-[var(--shadow-card)] flex items-center gap-4">
              <div className="h-12 w-12 rounded-xl grid place-items-center text-primary" style={{ background: "var(--primary-soft)" }}><Icon className="h-5 w-5" /></div>
              <div className="flex-1">
                <div className="font-medium">{f.contact_name}</div>
                <div className="text-xs text-muted-foreground">{f.clients?.name} • <span className="capitalize">{f.channel}</span></div>
              </div>
              <div className="text-sm font-semibold text-primary">{f.scheduled_date}</div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
