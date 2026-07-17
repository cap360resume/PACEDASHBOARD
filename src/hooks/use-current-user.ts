import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { User } from "@supabase/supabase-js";

export type Role = "admin" | "sub_admin" | "client" | null;

const ADMIN_EMAIL = "rohitdubey8may@gmail.com";

function resolveRole(
  email: string | undefined,
  roles: { role: string }[] | null,
): Exclude<Role, null> {
  if (email?.toLowerCase() === ADMIN_EMAIL) return "admin";
  if (roles?.some((r) => r.role === "admin")) return "admin";
  if (roles?.some((r) => r.role === "sub_admin")) return "sub_admin";
  return "client";
}

export function useCurrentUser() {
  const [user, setUser] = useState<User | null>(null);
  const [role, setRole] = useState<Role>(null);
  const [mustChangePassword, setMustChangePassword] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    const load = async (u: User | null) => {
      if (!u) {
        if (mounted) { setUser(null); setRole(null); setMustChangePassword(false); setLoading(false); }
        return;
      }
      const [{ data: rolesData }, { data: profile }] = await Promise.all([
        supabase.from("user_roles").select("role").eq("user_id", u.id),
        supabase.from("profiles").select("must_change_password").eq("id", u.id).maybeSingle(),
      ]);
      if (!mounted) return;
      setUser(u);
      setRole(resolveRole(u.email, rolesData));
      setMustChangePassword(Boolean((profile as any)?.must_change_password));
      setLoading(false);
    };

    supabase.auth.getSession().then(({ data }) => load(data.session?.user ?? null));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      load(session?.user ?? null);
    });
    return () => { mounted = false; sub.subscription.unsubscribe(); };
  }, []);

  return { user, role, loading, mustChangePassword };
}
