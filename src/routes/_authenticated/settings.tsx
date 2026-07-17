import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useCurrentUser } from "@/hooks/use-current-user";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/dashboard/primitives";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/settings")({ component: SettingsPage });

function SettingsPage() {
  const { user, role } = useCurrentUser();
  const [profile, setProfile] = useState<any>({ full_name: "", phone: "" });

  useEffect(() => {
    if (!user) return;
    supabase.from("profiles").select("*").eq("id", user.id).maybeSingle().then(({ data }) => {
      if (data) setProfile({ full_name: data.full_name ?? "", phone: data.phone ?? "" });
    });
  }, [user]);

  const save = async () => {
    if (!user) return;
    const { error } = await supabase.from("profiles").update(profile).eq("id", user.id);
    if (error) return toast.error(error.message);
    toast.success("Profile updated");
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <PageHeader title="Settings" subtitle="Account & profile" />
      <Card className="p-6 border-0 shadow-[var(--shadow-card)] space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div><Label>Email</Label><Input value={user?.email ?? ""} disabled /></div>
          <div><Label>Role</Label><Input value={role ?? ""} disabled className="capitalize" /></div>
          <div><Label>Full Name</Label><Input value={profile.full_name} onChange={e=>setProfile({...profile,full_name:e.target.value})} /></div>
          <div><Label>Phone</Label><Input value={profile.phone} onChange={e=>setProfile({...profile,phone:e.target.value})} /></div>
        </div>
        <Button onClick={save} style={{ background: "var(--gradient-primary)" }} className="text-primary-foreground">Save Changes</Button>
      </Card>
    </div>
  );
}
