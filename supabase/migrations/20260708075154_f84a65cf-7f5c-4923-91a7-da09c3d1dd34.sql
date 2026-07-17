
-- ============ Assignment table ============
CREATE TABLE IF NOT EXISTS public.sub_admin_clients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sub_admin_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  client_id uuid NOT NULL REFERENCES public.clients(id) ON DELETE CASCADE,
  assigned_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  assigned_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (sub_admin_user_id, client_id)
);

GRANT SELECT ON public.sub_admin_clients TO authenticated;
GRANT ALL ON public.sub_admin_clients TO service_role;

ALTER TABLE public.sub_admin_clients ENABLE ROW LEVEL SECURITY;

CREATE POLICY "admins manage sub_admin_clients" ON public.sub_admin_clients
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "sub_admins view own assignments" ON public.sub_admin_clients
  FOR SELECT TO authenticated
  USING (sub_admin_user_id = auth.uid());

-- ============ Audit log ============
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  action text NOT NULL,
  target_type text,
  target_id uuid,
  details jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.audit_logs TO authenticated;
GRANT ALL ON public.audit_logs TO service_role;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "admins view audit_logs" ON public.audit_logs
  FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role));
CREATE POLICY "authenticated insert audit_logs" ON public.audit_logs
  FOR INSERT TO authenticated
  WITH CHECK (actor_user_id = auth.uid());

-- ============ Helper functions ============
CREATE OR REPLACE FUNCTION public.sub_admin_has_client(_user_id uuid, _client_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.sub_admin_clients
    WHERE sub_admin_user_id = _user_id AND client_id = _client_id
  )
$$;

CREATE OR REPLACE FUNCTION public.can_access_client(_user_id uuid, _client_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT
    public.has_role(_user_id, 'admin'::app_role)
    OR EXISTS (SELECT 1 FROM public.clients WHERE id = _client_id AND owner_user_id = _user_id)
    OR public.sub_admin_has_client(_user_id, _client_id)
$$;

CREATE OR REPLACE FUNCTION public.can_write_client(_user_id uuid, _client_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT
    public.has_role(_user_id, 'admin'::app_role)
    OR public.sub_admin_has_client(_user_id, _client_id)
$$;

-- ============ RLS: clients ============
DROP POLICY IF EXISTS "admins manage clients" ON public.clients;
DROP POLICY IF EXISTS "clients view own company" ON public.clients;

CREATE POLICY "admins manage clients" ON public.clients
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "sub_admins view assigned clients" ON public.clients
  FOR SELECT TO authenticated
  USING (public.sub_admin_has_client(auth.uid(), id));

CREATE POLICY "sub_admins update assigned clients" ON public.clients
  FOR UPDATE TO authenticated
  USING (public.sub_admin_has_client(auth.uid(), id))
  WITH CHECK (public.sub_admin_has_client(auth.uid(), id));

CREATE POLICY "clients view own company" ON public.clients
  FOR SELECT TO authenticated
  USING (owner_user_id = auth.uid());

-- ============ RLS: applications ============
DROP POLICY IF EXISTS "admins manage applications" ON public.applications;
DROP POLICY IF EXISTS "clients manage own applications" ON public.applications;
DROP POLICY IF EXISTS "clients view own applications" ON public.applications;

CREATE POLICY "admins manage applications" ON public.applications
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "sub_admins manage assigned applications" ON public.applications
  FOR ALL TO authenticated
  USING (client_id IS NOT NULL AND public.sub_admin_has_client(auth.uid(), client_id))
  WITH CHECK (client_id IS NOT NULL AND public.sub_admin_has_client(auth.uid(), client_id));

CREATE POLICY "clients view own applications" ON public.applications
  FOR SELECT TO authenticated
  USING (client_id IN (SELECT id FROM public.clients WHERE owner_user_id = auth.uid()));

-- ============ RLS: hr_communications ============
DROP POLICY IF EXISTS "admins manage hr_comm" ON public.hr_communications;
DROP POLICY IF EXISTS "clients manage own hr_comm" ON public.hr_communications;
DROP POLICY IF EXISTS "clients view own hr_comm" ON public.hr_communications;

CREATE POLICY "admins manage hr_comm" ON public.hr_communications
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "sub_admins manage assigned hr_comm" ON public.hr_communications
  FOR ALL TO authenticated
  USING (client_id IS NOT NULL AND public.sub_admin_has_client(auth.uid(), client_id))
  WITH CHECK (client_id IS NOT NULL AND public.sub_admin_has_client(auth.uid(), client_id));

CREATE POLICY "clients view own hr_comm" ON public.hr_communications
  FOR SELECT TO authenticated
  USING (client_id IN (SELECT id FROM public.clients WHERE owner_user_id = auth.uid()));

-- ============ RLS: follow_ups ============
DO $$ BEGIN
  EXECUTE (SELECT string_agg('DROP POLICY IF EXISTS '||quote_ident(polname)||' ON public.follow_ups;', ' ')
    FROM pg_policy WHERE polrelid = 'public.follow_ups'::regclass);
END $$;

CREATE POLICY "admins manage follow_ups" ON public.follow_ups
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "sub_admins manage assigned follow_ups" ON public.follow_ups
  FOR ALL TO authenticated
  USING (client_id IS NOT NULL AND public.sub_admin_has_client(auth.uid(), client_id))
  WITH CHECK (client_id IS NOT NULL AND public.sub_admin_has_client(auth.uid(), client_id));

CREATE POLICY "clients view own follow_ups" ON public.follow_ups
  FOR SELECT TO authenticated
  USING (client_id IN (SELECT id FROM public.clients WHERE owner_user_id = auth.uid()));

-- ============ RLS: calendar_events ============
DO $$ BEGIN
  EXECUTE (SELECT string_agg('DROP POLICY IF EXISTS '||quote_ident(polname)||' ON public.calendar_events;', ' ')
    FROM pg_policy WHERE polrelid = 'public.calendar_events'::regclass);
END $$;

CREATE POLICY "admins manage calendar_events" ON public.calendar_events
  FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role))
  WITH CHECK (public.has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "sub_admins manage assigned calendar_events" ON public.calendar_events
  FOR ALL TO authenticated
  USING (client_id IS NOT NULL AND public.sub_admin_has_client(auth.uid(), client_id))
  WITH CHECK (client_id IS NOT NULL AND public.sub_admin_has_client(auth.uid(), client_id));

CREATE POLICY "clients view own calendar_events" ON public.calendar_events
  FOR SELECT TO authenticated
  USING (client_id IN (SELECT id FROM public.clients WHERE owner_user_id = auth.uid()));

-- ============ Extend user_roles visibility for sub_admins ============
DROP POLICY IF EXISTS "users view own roles" ON public.user_roles;
CREATE POLICY "users view own roles" ON public.user_roles
  FOR SELECT TO authenticated
  USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'::app_role));

-- ============ Profiles: allow sub_admins to view assigned client profiles ============
DROP POLICY IF EXISTS "users view own profile or admin" ON public.profiles;
CREATE POLICY "users view own profile or admin" ON public.profiles
  FOR SELECT TO authenticated
  USING (
    id = auth.uid()
    OR public.has_role(auth.uid(), 'admin'::app_role)
    OR (client_id IS NOT NULL AND public.sub_admin_has_client(auth.uid(), client_id))
  );
