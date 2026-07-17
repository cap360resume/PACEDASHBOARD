
ALTER TABLE public.applications ALTER COLUMN candidate_id DROP NOT NULL;
ALTER TABLE public.applications ALTER COLUMN client_id DROP NOT NULL;

CREATE POLICY "clients manage own applications" ON public.applications
  FOR ALL TO authenticated
  USING (client_id IN (SELECT id FROM public.clients WHERE owner_user_id = auth.uid()))
  WITH CHECK (client_id IN (SELECT id FROM public.clients WHERE owner_user_id = auth.uid()));

CREATE POLICY "clients manage own hr_comm" ON public.hr_communications
  FOR ALL TO authenticated
  USING (client_id IN (SELECT id FROM public.clients WHERE owner_user_id = auth.uid()))
  WITH CHECK (client_id IN (SELECT id FROM public.clients WHERE owner_user_id = auth.uid()));
