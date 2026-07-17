import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { PageHeader, StatusBadge } from "@/components/dashboard/primitives";
import { useCurrentUser } from "@/hooks/use-current-user";
import { startImpersonation } from "@/hooks/use-impersonation";
import { Mail, Phone, MapPin, Eye } from "lucide-react";

export const Route = createFileRoute("/_authenticated/my-clients")({ component: MyClientsPage });

function MyClientsPage() {
  const { user, role, loading } = useCurrentUser();
  const qc = useQueryClient();
  const navigate = useNavigate();

  const { data: clients = [], isLoading } = useQuery({
    queryKey: ["my-clients", user?.id],
    queryFn: async () => {
      if (!user) return [];
      const { data: assignments } = await supabase.from("sub_admin_clients").select("client_id").eq("sub_admin_user_id", user.id);
      const ids = (assignments ?? []).map((a) => a.client_id);
      if (!ids.length) return [];
      const { data } = await supabase.from("clients").select("*").in("id", ids).order("name");
      return data ?? [];
    },
    enabled: !!user && role === "sub_admin",
  });

  const openClient = async (c: any) => {
    await startImpersonation({
      clientId: c.id,
      ownerUserId: c.owner_user_id ?? null,
      clientName: c.name ?? "Client",
    });
    qc.invalidateQueries();
    navigate({ to: "/" });
  };

  if (loading) return null;
  if (role !== "sub_admin" && role !== "admin") {
    return <Card className="p-10 text-center text-sm text-muted-foreground">Not available.</Card>;
  }

  return (
    <div className="space-y-6">
      <PageHeader title="My Clients" subtitle={`${clients.length} assigned to you`} />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {clients.map((c: any) => (
          <Card key={c.id} onClick={() => openClient(c)} role="button" tabIndex={0}
            onKeyDown={(e) => { if (e.key === "Enter") openClient(c); }}
            className="p-5 border-0 shadow-[var(--shadow-card)] cursor-pointer hover:shadow-[var(--shadow-elevated)] transition-shadow">
            <div className="flex items-start gap-4">
              <div className="h-14 w-14 rounded-xl grid place-items-center text-lg font-bold text-primary" style={{ background: "var(--primary-soft)" }}>
                {(c.name ?? "?").slice(0, 2).toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-semibold truncate">{c.name}</h3>
                  <StatusBadge status={c.status} />
                </div>
                <p className="text-xs text-muted-foreground">{c.industry}</p>
              </div>
            </div>
            <div className="mt-4 space-y-2 text-sm text-muted-foreground">
              {c.email && <div className="flex items-center gap-2"><Mail className="h-3.5 w-3.5" />{c.email}</div>}
              {c.phone && <div className="flex items-center gap-2"><Phone className="h-3.5 w-3.5" />{c.phone}</div>}
              {c.location && <div className="flex items-center gap-2"><MapPin className="h-3.5 w-3.5" />{c.location}</div>}
            </div>
            <div className="mt-4 flex items-center gap-1.5 text-xs text-primary font-medium">
              <Eye className="h-3.5 w-3.5" /> Open client dashboard →
            </div>
          </Card>
        ))}
        {!isLoading && clients.length === 0 && (
          <Card className="p-10 text-center text-sm text-muted-foreground border-dashed col-span-full">
            No clients assigned to you yet. Ask an admin to assign clients.
          </Card>
        )}
      </div>
    </div>
  );
}
