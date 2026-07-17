import { ReactNode } from "react";
import { Card } from "@/components/ui/card";
import { TrendingUp, ArrowUpRight } from "lucide-react";
import { Link } from "@tanstack/react-router";

export function StatCard({
  label, value, delta, icon, tone = "primary", to,
}: {
  label: string;
  value: string | number;
  delta?: string;
  icon: ReactNode;
  tone?: "primary" | "success" | "warning" | "info" | "destructive";
  to?: string;
}) {
  const tones: Record<string, string> = {
    primary: "bg-primary-soft text-primary",
    success: "bg-emerald-100 text-emerald-700",
    warning: "bg-amber-100 text-amber-700",
    info: "bg-sky-100 text-sky-700",
    destructive: "bg-rose-100 text-rose-700",
  };
  const body = (
    <Card className={`p-5 border-0 shadow-[var(--shadow-card)] ${to ? "cursor-pointer hover:shadow-lg hover:-translate-y-0.5 transition-all" : ""}`}>
      <div className="flex items-start gap-4">
        <div className={`h-12 w-12 rounded-xl grid place-items-center ${tones[tone]}`}>{icon}</div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <div className="text-xs font-medium text-muted-foreground">{label}</div>
            {to && <ArrowUpRight className="h-4 w-4 text-muted-foreground" />}
          </div>
          <div className="text-2xl font-bold mt-1">{value}</div>
          {delta && (
            <div className="flex items-center gap-1 mt-1 text-xs text-emerald-600 font-medium">
              <TrendingUp className="h-3 w-3" /> {delta}
            </div>
          )}
        </div>
      </div>
    </Card>
  );
  if (to) return <Link to={to} className="block">{body}</Link>;
  return body;
}

export function PageHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <div className="flex items-center justify-between mb-6 gap-4 flex-wrap">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
        {subtitle && <p className="text-sm text-muted-foreground mt-1">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    applied: "bg-blue-100 text-blue-700",
    interview: "bg-violet-100 text-violet-700",
    interview_completed: "bg-amber-100 text-amber-700",
    shortlisted: "bg-emerald-100 text-emerald-700",
    offer_released: "bg-pink-100 text-pink-700",
    joined: "bg-teal-100 text-teal-700",
    rejected: "bg-rose-100 text-rose-700",
    on_hold: "bg-gray-200 text-gray-700",
    active: "bg-emerald-100 text-emerald-700",
  };
  const label = status.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
  return (
    <span className={`inline-flex px-2.5 py-1 rounded-md text-xs font-medium ${map[status] ?? "bg-secondary text-secondary-foreground"}`}>
      {label}
    </span>
  );
}
