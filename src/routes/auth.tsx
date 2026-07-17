import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { toast } from "sonner";

export const Route = createFileRoute("/auth")({
  ssr: false,
  validateSearch: (s: Record<string, unknown>) => ({
    next: typeof s.next === "string" && s.next.startsWith("/") ? s.next : undefined,
  }),
  head: () => ({ meta: [{ title: "Sign in — PACE Services" }] }),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      if (data.session) navigate({ to: "/", replace: true });
    });
  }, [navigate]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;

      // First-login password change gate
      const uid = data.user?.id;
      if (uid) {
        const { data: profile } = await supabase.from("profiles").select("must_change_password").eq("id", uid).maybeSingle();
        if ((profile as any)?.must_change_password) {
          toast.info("Please choose a new password");
          navigate({ to: "/change-password", replace: true });
          return;
        }
      }
      toast.success("Welcome back");
      navigate({ to: "/", replace: true });
    } catch (err: any) {
      toast.error(err.message ?? "Something went wrong");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2 bg-background">
      <div className="hidden lg:flex flex-col justify-between p-10 text-white relative overflow-hidden"
        style={{ background: "var(--gradient-sidebar)" }}>
        <div className="flex items-center gap-3">
          <div className="h-12 w-12 rounded-xl grid place-items-center font-black text-xl" style={{ background: "var(--gradient-primary)" }}>P</div>
          <div>
            <div className="font-black tracking-widest text-2xl">PACE</div>
            <div className="text-xs tracking-[0.25em] text-white/60">SERVICES</div>
          </div>
        </div>
        <div className="relative z-10">
          <h2 className="text-4xl font-bold leading-tight">Path Ahead Career Excellence</h2>
          <p className="mt-4 text-white/70 text-lg max-w-md">
            One workspace for placements, hiring partners and candidates. Track applications,
            schedule interviews, and close more roles.
          </p>
        </div>
        <div className="text-xs text-white/40">© {new Date().getFullYear()} PACE Services</div>
        <div className="absolute -bottom-32 -right-32 h-96 w-96 rounded-full opacity-30 blur-3xl" style={{ background: "var(--gradient-primary)" }} />
      </div>

      <div className="flex items-center justify-center p-6 sm:p-10">
        <Card className="w-full max-w-md p-8 border-0 shadow-[var(--shadow-elevated)]">
          <h1 className="text-2xl font-bold">Sign in</h1>
          <p className="text-sm text-muted-foreground mt-1">Sign in with the credentials your admin sent you.</p>
          <form onSubmit={submit} className="mt-5 space-y-4">
            <div>
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
            </div>
            <div>
              <Label htmlFor="password">Password</Label>
              <Input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} autoComplete="current-password" />
            </div>
            <Button type="submit" className="w-full h-11" disabled={busy} style={{ background: "var(--gradient-primary)" }}>
              {busy ? "Please wait…" : "Sign in"}
            </Button>
          </form>
          <div className="mt-6 rounded-lg bg-secondary/60 p-3 text-xs text-muted-foreground">
            Public sign-up is disabled. Accounts are created by an admin.
          </div>
        </Card>
      </div>
    </div>
  );
}
