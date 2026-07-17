import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

async function assertAdmin(supabase: any, userId: string) {
  const { data, error } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", userId)
    .eq("role", "admin")
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new Error("Forbidden: admin only");
}

async function audit(admin: any, actorId: string, action: string, targetType: string | null, targetId: string | null, details: Record<string, unknown> | null) {
  try {
    await admin.from("audit_logs").insert({
      actor_user_id: actorId, action, target_type: targetType, target_id: targetId, details: details as any,
    });
  } catch { /* audit failures shouldn't break the action */ }
}

// ============ Client user management ============

const CreateClientSchema = z.object({
  // account
  name: z.string().min(1).max(200),
  email: z.string().email(),
  password: z.string().min(8).max(72),
  // client (company) fields
  industry: z.string().max(120).optional().default(""),
  website: z.string().max(200).optional().default(""),
  phone: z.string().max(40).optional().default(""),
  location: z.string().max(200).optional().default(""),
  contact_person: z.string().max(200).optional().default(""),
  onboarded_date: z.string().optional().nullable(),
  service_end_date: z.string().optional().nullable(),
  // profile fields
  avatar_url: z.string().optional().default(""),
  linkedin: z.string().optional().default(""),
  current_company: z.string().optional().default(""),
  current_designation: z.string().optional().default(""),
  current_ctc: z.string().optional().default(""),
  expected_ctc: z.string().optional().default(""),
  notice_period: z.string().optional().default(""),
  target_designation: z.string().optional().default(""),
  date_of_birth: z.string().optional().nullable(),
  total_experience: z.string().optional().default(""),
  companies: z.string().optional().default(""),
  profile_industry: z.string().optional().default(""),
  education: z.string().optional().default(""),
  target_roles: z.string().optional().default(""),
  target_industries: z.string().optional().default(""),
  preferred_location: z.string().optional().default(""),
  open_to_relocation: z.boolean().optional().default(false),
  target_sectors: z.string().optional().default(""),
  key_strengths: z.string().optional().default(""),
  naukri_username: z.string().optional().default(""),
  naukri_password: z.string().optional().default(""),
  linkedin_username: z.string().optional().default(""),
  linkedin_password: z.string().optional().default(""),
  iimjobs_username: z.string().optional().default(""),
  iimjobs_password: z.string().optional().default(""),
  michael_page_username: z.string().optional().default(""),
  michael_page_password: z.string().optional().default(""),
});

export const createClientUser = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => CreateClientSchema.parse(data))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    await assertAdmin(supabase, userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: created, error: createErr } = await supabaseAdmin.auth.admin.createUser({
      email: data.email,
      password: data.password,
      email_confirm: true,
      user_metadata: { full_name: data.name },
    });
    if (createErr || !created.user) throw new Error(createErr?.message ?? "Could not create user");
    const newUserId = created.user.id;

    const { data: clientRow, error: clientErr } = await supabaseAdmin.from("clients").insert({
      name: data.name, email: data.email,
      industry: data.industry || null, website: data.website || null,
      phone: data.phone || null, location: data.location || null,
      contact_person: data.contact_person || null,
      onboarded_date: data.onboarded_date || null,
      service_end_date: data.service_end_date || null,
      owner_user_id: newUserId, status: "active",
    } as any).select("id").maybeSingle();
    if (clientErr) {
      await supabaseAdmin.auth.admin.deleteUser(newUserId);
      throw new Error(clientErr.message);
    }

    await supabaseAdmin.from("profiles").update({
      client_id: clientRow?.id ?? null,
      must_change_password: true,
      full_name: data.name,
      phone: data.phone || null,
      avatar_url: data.avatar_url || null,
      linkedin: data.linkedin || null,
      location: data.location || null,
      current_company: data.current_company || null,
      current_designation: data.current_designation || null,
      current_ctc: data.current_ctc || null,
      expected_ctc: data.expected_ctc || null,
      notice_period: data.notice_period || null,
      target_designation: data.target_designation || null,
      date_of_birth: data.date_of_birth || null,
      total_experience: data.total_experience || null,
      companies: data.companies || null,
      industry: data.profile_industry || data.industry || null,
      education: data.education || null,
      target_roles: data.target_roles || null,
      target_industries: data.target_industries || null,
      preferred_location: data.preferred_location || null,
      open_to_relocation: data.open_to_relocation ?? false,
      target_sectors: data.target_sectors || null,
      key_strengths: data.key_strengths || null,
      naukri_username: data.naukri_username || null,
      naukri_password: data.naukri_password || null,
      linkedin_username: data.linkedin_username || null,
      linkedin_password: data.linkedin_password || null,
      iimjobs_username: data.iimjobs_username || null,
      iimjobs_password: data.iimjobs_password || null,
      michael_page_username: data.michael_page_username || null,
      michael_page_password: data.michael_page_password || null,
    } as any).eq("id", newUserId);

    await audit(supabaseAdmin, userId, "create_client", "user", newUserId, { email: data.email });
    return { ok: true, userId: newUserId };
  });

const DeleteClientSchema = z.object({ client_id: z.string().uuid() });
export const deleteClientUser = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => DeleteClientSchema.parse(data))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    await assertAdmin(supabase, userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: client, error: fetchErr } = await supabaseAdmin
      .from("clients").select("id, owner_user_id").eq("id", data.client_id).maybeSingle();
    if (fetchErr) throw new Error(fetchErr.message);
    if (!client) throw new Error("Client not found");

    await supabaseAdmin.from("applications").delete().eq("client_id", client.id);
    await supabaseAdmin.from("hr_communications").delete().eq("client_id", client.id);
    await supabaseAdmin.from("follow_ups").delete().eq("client_id", client.id);
    await supabaseAdmin.from("calendar_events").delete().eq("client_id", client.id);
    await supabaseAdmin.from("sub_admin_clients").delete().eq("client_id", client.id);

    const { error: delErr } = await supabaseAdmin.from("clients").delete().eq("id", client.id);
    if (delErr) throw new Error(delErr.message);

    if (client.owner_user_id) {
      await supabaseAdmin.from("user_roles").delete().eq("user_id", client.owner_user_id);
      await supabaseAdmin.from("profiles").delete().eq("id", client.owner_user_id);
      await supabaseAdmin.auth.admin.deleteUser(client.owner_user_id);
    }

    await audit(supabaseAdmin, userId, "delete_client", "client", client.id, null);
    return { ok: true };
  });

// ============ Sub-admin user management ============

const CreateSubAdminSchema = z.object({
  name: z.string().min(1).max(200),
  email: z.string().email(),
  password: z.string().min(8).max(72),
  phone: z.string().max(40).optional().default(""),
  client_ids: z.array(z.string().uuid()).optional().default([]),
});

export const createSubAdmin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => CreateSubAdminSchema.parse(data))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    await assertAdmin(supabase, userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: created, error: createErr } = await supabaseAdmin.auth.admin.createUser({
      email: data.email, password: data.password, email_confirm: true,
      user_metadata: { full_name: data.name },
    });
    if (createErr || !created.user) throw new Error(createErr?.message ?? "Could not create user");
    const newUserId = created.user.id;

    // Trigger sets default role = client; promote to sub_admin
    await supabaseAdmin.from("user_roles").delete().eq("user_id", newUserId);
    const { error: roleErr } = await supabaseAdmin.from("user_roles").insert({ user_id: newUserId, role: "sub_admin" as any });
    if (roleErr) {
      await supabaseAdmin.auth.admin.deleteUser(newUserId);
      throw new Error(roleErr.message);
    }

    await supabaseAdmin.from("profiles").update({
      phone: data.phone || null, full_name: data.name, must_change_password: true,
    } as any).eq("id", newUserId);

    if (data.client_ids.length) {
      await supabaseAdmin.from("sub_admin_clients").insert(
        data.client_ids.map((cid) => ({ sub_admin_user_id: newUserId, client_id: cid, assigned_by: userId })),
      );
    }

    await audit(supabaseAdmin, userId, "create_sub_admin", "user", newUserId, { email: data.email, assigned: data.client_ids.length });
    return { ok: true, userId: newUserId };
  });

const DeleteSubAdminSchema = z.object({ user_id: z.string().uuid() });
export const deleteSubAdmin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => DeleteSubAdminSchema.parse(data))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    await assertAdmin(supabase, userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    await supabaseAdmin.from("sub_admin_clients").delete().eq("sub_admin_user_id", data.user_id);
    await supabaseAdmin.from("user_roles").delete().eq("user_id", data.user_id);
    await supabaseAdmin.from("profiles").delete().eq("id", data.user_id);
    await supabaseAdmin.auth.admin.deleteUser(data.user_id);

    await audit(supabaseAdmin, userId, "delete_sub_admin", "user", data.user_id, null);
    return { ok: true };
  });

const AssignSchema = z.object({
  sub_admin_user_id: z.string().uuid(),
  client_ids: z.array(z.string().uuid()),
});
export const assignClientsToSubAdmin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => AssignSchema.parse(data))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    await assertAdmin(supabase, userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    await supabaseAdmin.from("sub_admin_clients").delete().eq("sub_admin_user_id", data.sub_admin_user_id);
    if (data.client_ids.length) {
      const { error } = await supabaseAdmin.from("sub_admin_clients").insert(
        data.client_ids.map((cid) => ({ sub_admin_user_id: data.sub_admin_user_id, client_id: cid, assigned_by: userId })),
      );
      if (error) throw new Error(error.message);
    }
    await audit(supabaseAdmin, userId, "assign_clients", "user", data.sub_admin_user_id, { client_ids: data.client_ids });
    return { ok: true };
  });

const ResetPwdSchema = z.object({ user_id: z.string().uuid(), new_password: z.string().min(8).max(72) });
export const resetUserPassword = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => ResetPwdSchema.parse(data))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    await assertAdmin(supabase, userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.auth.admin.updateUserById(data.user_id, { password: data.new_password });
    if (error) throw new Error(error.message);
    await supabaseAdmin.from("profiles").update({ must_change_password: true } as any).eq("id", data.user_id);
    await audit(supabaseAdmin, userId, "reset_password", "user", data.user_id, null);
    return { ok: true };
  });

const StatusSchema = z.object({ user_id: z.string().uuid(), active: z.boolean() });
export const setUserStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data: unknown) => StatusSchema.parse(data))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    await assertAdmin(supabase, userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    // Ban / unban via GoTrue admin API
    const { error } = await supabaseAdmin.auth.admin.updateUserById(data.user_id, {
      ban_duration: data.active ? "none" : "876000h", // ~100 years = effectively disabled
    } as any);
    if (error) throw new Error(error.message);
    await supabaseAdmin.from("profiles").update({ status: data.active ? "active" : "inactive" } as any).eq("id", data.user_id);
    await audit(supabaseAdmin, userId, data.active ? "activate_user" : "deactivate_user", "user", data.user_id, null);
    return { ok: true };
  });
