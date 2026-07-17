
ALTER TABLE public.applications
  ADD COLUMN IF NOT EXISTS next_followup date,
  ADD COLUMN IF NOT EXISTS work_mode text,
  ADD COLUMN IF NOT EXISTS experience text,
  ADD COLUMN IF NOT EXISTS salary_min numeric,
  ADD COLUMN IF NOT EXISTS salary_max numeric,
  ADD COLUMN IF NOT EXISTS recruiter text,
  ADD COLUMN IF NOT EXISTS industry text;

-- Target companies
CREATE TABLE IF NOT EXISTS public.target_companies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id uuid REFERENCES public.clients(id) ON DELETE CASCADE,
  company_name text NOT NULL,
  industry text,
  location text,
  country text,
  website text,
  hiring_status text DEFAULT 'researching',
  current_stage text DEFAULT 'target',
  remarks text,
  last_activity date,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.target_companies TO authenticated;
GRANT ALL ON public.target_companies TO service_role;
ALTER TABLE public.target_companies ENABLE ROW LEVEL SECURITY;

CREATE POLICY "admins manage target_companies" ON public.target_companies
  TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "sub_admins manage assigned target_companies" ON public.target_companies
  TO authenticated
  USING (client_id IS NOT NULL AND sub_admin_has_client(auth.uid(), client_id))
  WITH CHECK (client_id IS NOT NULL AND sub_admin_has_client(auth.uid(), client_id));

CREATE POLICY "clients view own target_companies" ON public.target_companies
  FOR SELECT TO authenticated
  USING (client_id IN (SELECT id FROM public.clients WHERE owner_user_id = auth.uid()));

CREATE TRIGGER trg_target_companies_updated BEFORE UPDATE ON public.target_companies
  FOR EACH ROW EXECUTE FUNCTION touch_updated_at();

-- Application timeline
CREATE TABLE IF NOT EXISTS public.application_timeline (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id uuid NOT NULL REFERENCES public.applications(id) ON DELETE CASCADE,
  client_id uuid REFERENCES public.clients(id) ON DELETE CASCADE,
  stage text NOT NULL,
  event_date timestamptz NOT NULL DEFAULT now(),
  updated_by uuid,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_app_timeline_app ON public.application_timeline(application_id, event_date DESC);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.application_timeline TO authenticated;
GRANT ALL ON public.application_timeline TO service_role;
ALTER TABLE public.application_timeline ENABLE ROW LEVEL SECURITY;

CREATE POLICY "admins manage app_timeline" ON public.application_timeline
  TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "sub_admins manage assigned app_timeline" ON public.application_timeline
  TO authenticated
  USING (client_id IS NOT NULL AND sub_admin_has_client(auth.uid(), client_id))
  WITH CHECK (client_id IS NOT NULL AND sub_admin_has_client(auth.uid(), client_id));

CREATE POLICY "clients view own app_timeline" ON public.application_timeline
  FOR SELECT TO authenticated
  USING (client_id IN (SELECT id FROM public.clients WHERE owner_user_id = auth.uid()));
