import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useEffectiveClient } from "@/hooks/use-effective-client";
import { PageHeader } from "@/components/dashboard/primitives";
import { PillTabs } from "@/components/my-apps/PillTabs";
import { Kpi } from "@/components/my-apps/KpiRow";
import { ApplicationsTab } from "@/components/my-apps/ApplicationsTab";
import { HRConnectsTab } from "@/components/my-apps/HRConnectsTab";
import { TargetCompaniesTab } from "@/components/my-apps/TargetCompaniesTab";
import { BacktrackingTab } from "@/components/my-apps/BacktrackingTab";
import { AnalyticsTab } from "@/components/my-apps/AnalyticsTab";
import { Briefcase, Activity, CalendarClock, Users, Building2, Award, XCircle, BellRing, TrendingUp, Percent } from "lucide-react";

export const Route = createFileRoute("/_authenticated/my-applications")({ component: MyApplicationsWorkspace });

const TABS = [
  { id: "applications", label: "Applications" },
  { id: "hr", label: "HR Connects" },
  { id: "companies", label: "Target Companies" },
  { id: "timeline", label: "Backtracking" },
  { id: "analytics", label: "Analytics" },
];

function MyApplicationsWorkspace() {
  const { clientId } = useEffectiveClient();
  const [tab, setTab] = useState("applications");
  const [search, setSearch] = useState("");

  const { data: apps = [] } = useQuery({
    queryKey: ["my-apps", clientId],
    enabled: !!clientId,
    queryFn: async () => (await supabase.from("applications").select("id,status,next_followup,applied_date").eq("client_id", clientId!)).data ?? [],
  });
  const { data: hrs = [] } = useQuery({
    queryKey: ["my-hr", clientId],
    enabled: !!clientId,
    queryFn: async () => (await supabase.from("hr_communications").select("id").eq("client_id", clientId!)).data ?? [],
  });
  const { data: companies = [] } = useQuery({
    queryKey: ["target-companies", clientId],
    enabled: !!clientId,
    queryFn: async () => (await (supabase as any).from("target_companies").select("id").eq("client_id", clientId!)).data ?? [],
  });

  const kpi = useMemo(() => {
    const total = apps.length;
    const active = apps.filter((a: any) => !["rejected", "withdrawn"].includes(a.status)).length;
    const interviews = apps.filter((a: any) => a.status === "interview").length;
    const offers = apps.filter((a: any) => a.status === "offer").length;
    const rejects = apps.filter((a: any) => a.status === "rejected").length;
    const today = new Date().toISOString().slice(0, 10);
    const dueSoon = apps.filter((a: any) => a.next_followup && a.next_followup <= today).length;
    const responded = apps.filter((a: any) => !["applied"].includes(a.status)).length;
    const responseRate = total ? Math.round((responded / total) * 100) : 0;
    const successRate = total ? Math.round((offers / total) * 100) : 0;
    return { total, active, interviews, offers, rejects, dueSoon, responseRate, successRate };
  }, [apps]);

  return (
    <div className="space-y-5">
      <PageHeader title="My Applications" subtitle="Track applications, HR connects, target companies and progress" />

      {/* KPI cards */}
      <div className="grid gap-3 grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
        <Kpi label="Total Applications" value={kpi.total} icon={<Briefcase className="h-5 w-5" />} tone="primary" />
        <Kpi label="Active" value={kpi.active} icon={<Activity className="h-5 w-5" />} tone="info" />
        <Kpi label="Interviews" value={kpi.interviews} icon={<CalendarClock className="h-5 w-5" />} tone="warning" />
        <Kpi label="HR Connects" value={hrs.length} icon={<Users className="h-5 w-5" />} tone="success" />
        <Kpi label="Target Companies" value={companies.length} icon={<Building2 className="h-5 w-5" />} tone="neutral" />
        <Kpi label="Offers" value={kpi.offers} icon={<Award className="h-5 w-5" />} tone="success" />
        <Kpi label="Rejections" value={kpi.rejects} icon={<XCircle className="h-5 w-5" />} tone="destructive" />
        <Kpi label="Follow-ups Due" value={kpi.dueSoon} icon={<BellRing className="h-5 w-5" />} tone="warning" />
        <Kpi label="Response Rate" value={`${kpi.responseRate}%`} icon={<TrendingUp className="h-5 w-5" />} tone="info" />
        <Kpi label="Success Rate" value={`${kpi.successRate}%`} icon={<Percent className="h-5 w-5" />} tone="primary" />
      </div>

      <PillTabs
        tabs={TABS}
        active={tab}
        onChange={setTab}
        search={search}
        onSearch={setSearch}
        searchPlaceholder="Search applications, companies, HR…"
      />

      {tab === "applications" && <ApplicationsTab clientId={clientId} search={search} />}
      {tab === "hr" && <HRConnectsTab clientId={clientId} search={search} />}
      {tab === "companies" && <TargetCompaniesTab clientId={clientId} search={search} />}
      {tab === "timeline" && <BacktrackingTab clientId={clientId} search={search} />}
      {tab === "analytics" && <AnalyticsTab clientId={clientId} />}
    </div>
  );
}
