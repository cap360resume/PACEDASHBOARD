import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useImpersonation } from "./use-impersonation";

/** Returns the client_id + owner user id that the current view should act on.
 *  Falls back to impersonated client for admins, else the signed-in user's own client. */
export function useEffectiveClient() {
  const { impersonation, isImpersonating } = useImpersonation();
  const [clientId, setClientId] = useState<string | null>(
    impersonation?.clientId ?? null,
  );
  const [ownerUserId, setOwnerUserId] = useState<string | null>(
    impersonation?.ownerUserId ?? null,
  );

  useEffect(() => {
    if (isImpersonating && impersonation) {
      setClientId(impersonation.clientId);
      setOwnerUserId(impersonation.ownerUserId);
      return;
    }
    let cancelled = false;
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        if (!cancelled) { setClientId(null); setOwnerUserId(null); }
        return;
      }
      const { data } = await supabase
        .from("clients").select("id").eq("owner_user_id", user.id).maybeSingle();
      if (cancelled) return;
      setClientId(data?.id ?? null);
      setOwnerUserId(user.id);
    })();
    return () => { cancelled = true; };
  }, [isImpersonating, impersonation?.clientId, impersonation?.ownerUserId]);

  return { clientId, ownerUserId, isImpersonating };
}
