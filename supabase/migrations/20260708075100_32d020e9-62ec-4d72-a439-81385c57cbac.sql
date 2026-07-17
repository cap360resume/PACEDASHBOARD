-- Step 1: extend enum (must commit separately before use)
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'sub_admin';

-- Add flag for first-login password change
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS must_change_password boolean NOT NULL DEFAULT false;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'active';