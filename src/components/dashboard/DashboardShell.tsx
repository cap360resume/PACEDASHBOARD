import { Link, useRouterState, useNavigate } from "@tanstack/react-router";
import { ReactNode, useState } from "react";
import {
  LayoutDashboard, Users, FileText, MessageSquare,
  Target, BarChart3, CalendarDays, Settings, LogOut, Menu, Search, Bell, ChevronDown, User as UserIcon, Eye, ArrowLeft
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useCurrentUser } from "@/hooks/use-current-user";
import { useImpersonation } from "@/hooks/use-impersonation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const adminNav = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard },
  { to: "/clients", label: "Clients", icon: Users },
  { to: "/sub-admins", label: "Sub Admins", icon: Users },
  { to: "/hr-tracking", label: "HR Tracking", icon: MessageSquare },
  { to: "/source-tracking", label: "Source Tracking", icon: Target },
  { to: "/reports", label: "Reports", icon: BarChart3 },
  { to: "/calendar", label: "Calendar", icon: CalendarDays },
  { to: "/settings", label: "Settings", icon: Settings },
] as const;

const subAdminNav = [
  { to: "/my-clients", label: "My Clients", icon: Users },
  { to: "/hr-tracking", label: "HR Connects", icon: MessageSquare },
  { to: "/calendar", label: "Calendar", icon: CalendarDays },
  { to: "/settings", label: "Settings", icon: Settings },
] as const;

const clientNav = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard },
  { to: "/my-profile", label: "My Profile", icon: UserIcon },
  { to: "/my-applications", label: "My Applications", icon: FileText },
  { to: "/my-hr-connects", label: "HR Connects", icon: MessageSquare },
  // { to: "/my-follow-ups", label: "Follow Ups", icon: CalendarDays },
  // { to: "/calendar", label: "Meetings", icon: CalendarDays },
  // { to: "/settings", label: "Settings", icon: Settings },
] as const;

export function DashboardShell({ children }: { children: ReactNode }) {
  const { user, role, loading } = useCurrentUser();
  const { impersonation, isImpersonating, stop } = useImpersonation();
  const [open, setOpen] = useState(true);
  const navigate = useNavigate();
  const path = useRouterState({ select: (s) => s.location.pathname });

  // When impersonating, always show client-side nav; otherwise use role's nav.
  const nav = isImpersonating
    ? clientNav
    : role === "admin"
      ? adminNav
      : role === "sub_admin"
        ? subAdminNav
        : clientNav;
  const initials = (user?.email ?? "U").slice(0, 2).toUpperCase();

  const signOut = async () => {
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  };

  const exitImpersonation = async () => {
    await stop();
    navigate({ to: role === "sub_admin" ? "/my-clients" : "/clients" });
  };

  if (loading) {
    return <div className="min-h-screen grid place-items-center text-muted-foreground">Loading…</div>;
  }

  return (
    <div className="min-h-screen flex w-full bg-background">
      <aside
        className={`${open ? "w-64" : "w-0 -ml-64 md:ml-0 md:w-20"} transition-all duration-300 shrink-0 text-sidebar-foreground flex flex-col sticky top-0 h-screen`}
      // 👆 ADDED: sticky top-0 h-screen — makes the sidebar fixed in place while main content scrolls
      // style={{ background: "var(--gradient-sidebar)" }}
      >
        {/* <aside
        className={`${open ? "w-64" : "w-0 -ml-64 md:ml-0 md:w-20"} transition-all duration-300 shrink-0 text-sidebar-foreground flex flex-col`}
        style={{ background: "var(--gradient-sidebar)" }}
      > */}
        <div className="p-5 border-b border-sidebar-border">
          <div className="flex items-center gap-2">
            <div className="h-9 w-9 rounded-lg grid place-items-center font-black text-lg" style={{ background: "var(--gradient-primary)" }}>P</div>
            {open && (
              <div>
                <div className="font-black tracking-widest text-lg leading-none">PACE</div>
                {/* <div className="text-[10px] tracking-[0.2em] text-sidebar-foreground/60 mt-0.5">SERVICES</div> */}
              </div>
            )}
          </div>
          {open && <p className="mt-2 text-[14px] text-sidebar-foreground/50">Professional Alignment & Career Enhancement</p>}
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {nav.map((item) => {
            const active = path === item.to;
            const Icon = item.icon;
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${active
                  ? "bg-sidebar-accent text-sidebar-accent-foreground shadow-lg"
                  : "text-sidebar-foreground/80 hover:bg-white/5 hover:text-sidebar-foreground"
                  }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {open && <span>{item.label}</span>}
              </Link>
            );
          })}
        </nav>

        <div className="p-3 border-t border-sidebar-border">
          <div className="flex items-center gap-2 p-2 rounded-lg bg-white/5">
            <div className="h-9 w-9 rounded-full bg-white/10 grid place-items-center font-semibold text-sm">{initials}</div>
            {open && (
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium truncate">{user?.email}</div>
                <div className="text-[11px] capitalize text-sidebar-foreground/60">{role}</div>
              </div>
            )}
            {open && (
              <button onClick={signOut} className="p-1.5 hover:bg-white/10 rounded" title="Sign out">
                <LogOut className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 border-b bg-card flex items-center gap-3 px-4 sticky top-0 z-10">
          <Button variant="ghost" size="icon" onClick={() => setOpen(!open)}>
            <Menu className="h-5 w-5" />
          </Button>
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Search anything…" className="pl-9 bg-secondary border-transparent" />
          </div>
          <div className="ml-auto flex items-center gap-3">
            <button className="relative p-2 hover:bg-secondary rounded-lg">
              <Bell className="h-5 w-5 text-muted-foreground" />
              <span className="absolute top-1 right-1 h-2 w-2 rounded-full bg-destructive" />
            </button>
            <div className="hidden md:flex items-center gap-2 pl-3 border-l">
              <div className="h-9 w-9 rounded-full grid place-items-center text-sm font-semibold text-primary-foreground" style={{ background: "var(--gradient-primary)" }}>
                {initials}
              </div>
              <div className="text-right hidden lg:block">
                <div className="text-sm font-semibold">{role === "admin" ? "Admin User" : "Client"}</div>
                <div className="text-xs text-muted-foreground capitalize">{role === "admin" ? "Super Admin" : "Member"}</div>
              </div>
              <ChevronDown className="h-4 w-4 text-muted-foreground" />
            </div>
          </div>
        </header>
        {isImpersonating && impersonation && (
          <div className="bg-amber-500 text-amber-950 px-4 py-2.5 flex items-center gap-3 text-sm font-medium border-b border-amber-600">
            <Eye className="h-4 w-4 shrink-0" />
            <span className="flex-1 truncate">
              Viewing Dashboard as: <span className="font-bold">{impersonation.clientName}</span> (Admin Mode)
            </span>
            <Button size="sm" variant="secondary" className="h-7 gap-1.5" onClick={exitImpersonation}>
              <ArrowLeft className="h-3.5 w-3.5" /> Return to Admin Panel
            </Button>
          </div>
        )}
        <main className="flex-1 overflow-auto p-6">{children}</main>
      </div>
    </div>
  );
}
