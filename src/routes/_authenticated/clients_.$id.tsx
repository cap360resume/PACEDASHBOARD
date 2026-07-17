import { createFileRoute } from "@tanstack/react-router";
import { Card } from "@/components/ui/card";
import { ClientDashboard } from "@/components/dashboard/ClientDashboard";
import { useCurrentUser } from "@/hooks/use-current-user";

export const Route = createFileRoute("/_authenticated/clients_/$id")({
  component: ClientDetailPage,
});

function ClientDetailPage() {
  const { id } = Route.useParams();
  const { role, loading } = useCurrentUser();

  if (loading) return null;
  if (role !== "admin") {
    return <Card className="p-10 text-center text-sm text-muted-foreground">Admin only.</Card>;
  }
  return <ClientDashboard clientId={id} showBack />;
}
