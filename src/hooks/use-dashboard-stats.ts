import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export function useDashboardStats() {
  return useQuery({
    queryKey: ["dashboard-stats"],
    queryFn: async () => {
      const [clients, applications, candidates, follow_ups, hr_communications] = await Promise.all([
        supabase.from("clients").select("id, name, status"),
        supabase.from("applications").select("id, status, source, applied_date, job_title, candidate_id, client_id"),
        supabase.from("candidates").select("id, full_name, source, client_id"),
        supabase.from("follow_ups").select("id, contact_name, channel, scheduled_date, client_id"),
        supabase.from("hr_communications").select("id, hr_name, company, designation, email, phone, channel, connection_status, last_contact, client_id, created_at").order("created_at", { ascending: false }),
      ]);
      return {
        clients: clients.data ?? [],
        applications: applications.data ?? [],
        candidates: candidates.data ?? [],
        follow_ups: follow_ups.data ?? [],
        hr_communications: hr_communications.data ?? [],
      };
    },
  });
}
