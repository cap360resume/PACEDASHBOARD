import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useEffectiveClient } from "@/hooks/use-effective-client";
import { useCurrentUser } from "@/hooks/use-current-user";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/dashboard/primitives";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { toast } from "sonner";
import { Camera, ShieldAlert } from "lucide-react";
import { ProfileFormSections, EMPTY_PROFILE, type ProfileFormValues } from "@/components/client-profile/ProfileFormSections";

export const Route = createFileRoute("/_authenticated/my-profile")({ component: MyProfile });

type AdminFields = { onboarded_date: string; service_end_date: string };

function MyProfile() {
  const { clientId, ownerUserId, isImpersonating } = useEffectiveClient();
  const { role } = useCurrentUser();
  const readOnly = role === "client" && !isImpersonating;
  const canEditAdminFields = role === "admin" || role === "sub_admin";

  const [values, setValues] = useState<ProfileFormValues>(EMPTY_PROFILE);
  const [admin, setAdmin] = useState<AdminFields>({ onboarded_date: "", service_end_date: "" });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!ownerUserId) return;
    supabase.from("profiles").select("*").eq("id", ownerUserId).maybeSingle().then(({ data }) => {
      if (!data) return;
      const d: any = data;
      setValues({
        full_name: d.full_name ?? "",
        email: d.email ?? "",
        phone: d.phone ?? "",
        linkedin: d.linkedin ?? "",
        location: d.location ?? "",
        date_of_birth: d.date_of_birth ?? "",
        avatar_url: d.avatar_url ?? "",
        current_company: d.current_company ?? "",
        current_designation: d.current_designation ?? "",
        current_ctc: d.current_ctc ?? "",
        expected_ctc: d.expected_ctc ?? "",
        notice_period: d.notice_period ?? "",
        target_designation: d.target_designation ?? "",
        total_experience: d.total_experience ?? "",
        companies: d.companies ?? "",
        industry: d.industry ?? "",
        education: d.education ?? "",
        target_roles: d.target_roles ?? "",
        target_industries: d.target_industries ?? "",
        preferred_location: d.preferred_location ?? "",
        open_to_relocation: !!d.open_to_relocation,
        target_sectors: d.target_sectors ?? "",
        key_strengths: d.key_strengths ?? "",
        naukri_username: d.naukri_username ?? "",
        naukri_password: d.naukri_password ?? "",
        linkedin_username: d.linkedin_username ?? "",
        linkedin_password: d.linkedin_password ?? "",
        iimjobs_username: d.iimjobs_username ?? "",
        iimjobs_password: d.iimjobs_password ?? "",
        michael_page_username: d.michael_page_username ?? "",
        michael_page_password: d.michael_page_password ?? "",
      });
    });
  }, [ownerUserId]);

  useEffect(() => {
    if (!clientId || !canEditAdminFields) return;
    supabase.from("clients").select("onboarded_date, service_end_date").eq("id", clientId).maybeSingle().then(({ data }) => {
      if (!data) return;
      setAdmin({
        onboarded_date: (data as any).onboarded_date ?? "",
        service_end_date: (data as any).service_end_date ?? "",
      });
    });
  }, [clientId, canEditAdminFields]);

  const save = async () => {
    if (!ownerUserId) return;
    setSaving(true);
    const payload: any = { ...values };
    if (!payload.date_of_birth) payload.date_of_birth = null;
    delete payload.email;
    const { error } = await supabase.from("profiles").update(payload as any).eq("id", ownerUserId);

    let clientErr: any = null;
    if (canEditAdminFields && clientId) {
      const cRes = await supabase.from("clients").update({
        onboarded_date: admin.onboarded_date || null,
        service_end_date: admin.service_end_date || null,
      } as any).eq("id", clientId);
      clientErr = cRes.error;
    }
    setSaving(false);
    if (error) return toast.error(error.message);
    if (clientErr) return toast.error(clientErr.message);
    toast.success(isImpersonating ? "Client profile updated" : "Profile updated");
  };

  const onAvatar = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setValues(v => ({ ...v, avatar_url: String(reader.result) }));
    reader.readAsDataURL(file);
  };

  const initials = (values.full_name || values.email || "U").slice(0, 2).toUpperCase();

  return (
    <div className="space-y-6 max-w-5xl">
      <PageHeader title="My Profile" subtitle="Your personal & professional information" />

      {/* Hero */}
      <Card className="p-6 border-0 shadow-[var(--shadow-card)] overflow-hidden relative">
        <div className="absolute inset-0 opacity-10" style={{ background: "var(--gradient-primary)" }} />
        <div className="relative flex flex-col sm:flex-row sm:items-center gap-5">
          <div className="relative">
            <Avatar className="h-24 w-24 ring-4 ring-background shadow-lg">
              <AvatarImage src={values.avatar_url} />
              <AvatarFallback className="text-xl">{initials}</AvatarFallback>
            </Avatar>
            {!readOnly && (
              <label className="absolute -bottom-1 -right-1 h-8 w-8 rounded-full grid place-items-center cursor-pointer text-primary-foreground shadow-md" style={{ background: "var(--gradient-primary)" }}>
                <Camera className="h-4 w-4" />
                <input type="file" accept="image/*" className="hidden" onChange={onAvatar} />
              </label>
            )}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-2xl font-bold truncate">{values.full_name || "Your Name"}</div>
            <div className="text-sm text-muted-foreground">{values.email}</div>
            {(values.current_designation || values.current_company) && (
              <div className="text-sm mt-1">
                {values.current_designation}{values.current_designation && values.current_company ? " · " : ""}{values.current_company}
              </div>
            )}
          </div>
        </div>
      </Card>

      {canEditAdminFields && clientId && (
        <Card className="p-5 border-0 shadow-[var(--shadow-card)] bg-amber-50/40 dark:bg-amber-950/10">
          <div className="flex items-center gap-2 mb-3 text-sm font-semibold">
            <ShieldAlert className="h-4 w-4 text-amber-600" /> Service Details (Admin-only — hidden from client)
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div><Label>Client Onboarded Date</Label><Input type="date" value={admin.onboarded_date} onChange={e => setAdmin({ ...admin, onboarded_date: e.target.value })} /></div>
            <div><Label>Service End Date / Last Date</Label><Input type="date" value={admin.service_end_date} onChange={e => setAdmin({ ...admin, service_end_date: e.target.value })} /></div>
          </div>
        </Card>
      )}

      <ProfileFormSections values={values} onChange={setValues} disabled={readOnly} emailDisabled />

      {readOnly ? (
        <p className="text-xs text-muted-foreground">View-only access. Contact your admin to update your details.</p>
      ) : (
        <div className="flex justify-end">
          <Button onClick={save} disabled={saving} style={{ background: "var(--gradient-primary)" }} className="text-primary-foreground">
            {saving ? "Saving…" : "Save Changes"}
          </Button>
        </div>
      )}
    </div>
  );
}
