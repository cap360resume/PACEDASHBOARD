import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { useCurrentUser } from "@/hooks/use-current-user";
import { useImpersonation } from "@/hooks/use-impersonation";
import { AdminDashboard } from "@/components/dashboard/AdminDashboard";
import { ClientDashboard } from "@/components/dashboard/ClientDashboard";

export const Route = createFileRoute("/_authenticated/")({
  component: Home,
});

function Home() {
  const { role, loading, mustChangePassword } = useCurrentUser();
  const { impersonation, isImpersonating } = useImpersonation();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && mustChangePassword && !isImpersonating) {
      navigate({ to: "/change-password", replace: true });
    }
  }, [loading, mustChangePassword, isImpersonating, navigate]);

  if (loading) return null;
  if (isImpersonating && impersonation) {
    return <ClientDashboard clientId={impersonation.clientId} />;
  }
  if (role === "admin") return <AdminDashboard />;
  if (role === "sub_admin") {
    // Redirect sub-admins straight to their client list
    navigate({ to: "/my-clients", replace: true });
    return null;
  }
  return <ClientDashboard />;
}
