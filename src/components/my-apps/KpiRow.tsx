import { Card } from "@/components/ui/card";
import { ReactNode } from "react";

export function Kpi({
  label, value, icon, tone = "primary",
}: { label: string; value: string | number; icon: ReactNode; tone?: "primary" | "success" | "warning" | "info" | "destructive" | "neutral" }) {
  const tones: Record<string, string> = {
    primary: "bg-primary-soft text-primary",
    success: "bg-emerald-100 text-emerald-700",
    warning: "bg-amber-100 text-amber-700",
    info: "bg-sky-100 text-sky-700",
    destructive: "bg-rose-100 text-rose-700",
    neutral: "bg-neutral-100 text-neutral-700",
  };
  return (
    <Card className="p-4 border-0 shadow-[var(--shadow-card)]">
      <div className="flex items-center gap-3">
        <div className={`h-10 w-10 rounded-lg grid place-items-center ${tones[tone]}`}>{icon}</div>
        <div className="min-w-0">
          <div className="text-[11px] font-medium text-muted-foreground uppercase tracking-wide truncate">{label}</div>
          <div className="text-xl font-bold leading-tight">{value}</div>
        </div>
      </div>
    </Card>
  );
}
