
CREATE TABLE public.impersonation_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_user_id uuid NOT NULL,
  admin_email text,
  client_id uuid NOT NULL,
  client_name text,
  action text NOT NULL CHECK (action IN ('start','stop')),
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.impersonation_logs TO authenticated;
GRANT ALL ON public.impersonation_logs TO service_role;
ALTER TABLE public.impersonation_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "admins insert impersonation logs" ON public.impersonation_logs
  FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'admin') AND admin_user_id = auth.uid());
CREATE POLICY "admins read impersonation logs" ON public.impersonation_logs
  FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));
