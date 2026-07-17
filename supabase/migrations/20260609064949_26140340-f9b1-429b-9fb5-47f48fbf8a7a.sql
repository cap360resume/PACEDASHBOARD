
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS current_company text,
  ADD COLUMN IF NOT EXISTS current_ctc text,
  ADD COLUMN IF NOT EXISTS doj date;

ALTER TABLE public.applications
  ADD COLUMN IF NOT EXISTS company_name text,
  ADD COLUMN IF NOT EXISTS location text,
  ADD COLUMN IF NOT EXISTS ctc_offered text;

ALTER TABLE public.hr_communications
  ADD COLUMN IF NOT EXISTS company text,
  ADD COLUMN IF NOT EXISTS connection_status text,
  ADD COLUMN IF NOT EXISTS remarks text;

-- Allow clients to update their own profile fields (already covered) - no change needed.
