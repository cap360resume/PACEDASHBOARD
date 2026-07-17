import { useSyncExternalStore, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";

const KEY = "pace_impersonation";
const EVT = "pace_impersonation_change";

export type ImpersonationState = {
  clientId: string;
  ownerUserId: string | null;
  clientName: string;
} | null;

let cachedRaw: string | null = null;
let cachedState: ImpersonationState = null;

function read(): ImpersonationState {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw === cachedRaw) return cachedState;
    cachedRaw = raw;
    cachedState = raw ? (JSON.parse(raw) as ImpersonationState) : null;
    return cachedState;
  } catch {
    return null;
  }
}

function subscribe(cb: () => void) {
  if (typeof window === "undefined") return () => {};
  const handler = () => cb();
  window.addEventListener(EVT, handler);
  window.addEventListener("storage", handler);
  return () => {
    window.removeEventListener(EVT, handler);
    window.removeEventListener("storage", handler);
  };
}

function emit() {
  window.dispatchEvent(new Event(EVT));
}

export async function startImpersonation(s: NonNullable<ImpersonationState>) {
  localStorage.setItem(KEY, JSON.stringify(s));
  emit();
  const { data } = await supabase.auth.getUser();
  const admin = data.user;
  if (admin) {
    await supabase.from("impersonation_logs").insert({
      admin_user_id: admin.id,
      admin_email: admin.email ?? null,
      client_id: s.clientId,
      client_name: s.clientName,
      action: "start",
    } as any);
  }
}

export async function stopImpersonation() {
  const current = read();
  localStorage.removeItem(KEY);
  emit();
  const { data } = await supabase.auth.getUser();
  const admin = data.user;
  if (admin && current) {
    await supabase.from("impersonation_logs").insert({
      admin_user_id: admin.id,
      admin_email: admin.email ?? null,
      client_id: current.clientId,
      client_name: current.clientName,
      action: "stop",
    } as any);
  }
}

export function useImpersonation() {
  const state = useSyncExternalStore(subscribe, read, () => null);
  const stop = useCallback(async () => {
    await stopImpersonation();
  }, []);
  return { impersonation: state, isImpersonating: !!state, stop };
}
