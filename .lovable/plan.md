## Role-Based Access Control: Admin, Sub Admin, Client

Add a third role (`sub_admin`) to the existing Admin/Client system, with client assignment, scoped access, and view-only client mode.

### 1. Database (single migration)

- Extend `app_role` enum: add `'sub_admin'`.
- New table `public.sub_admin_clients` — links sub-admins to clients:
  - `sub_admin_user_id uuid → auth.users`, `client_id uuid → clients`, `assigned_by uuid`, `assigned_at`
  - Unique `(sub_admin_user_id, client_id)`
  - GRANTs + RLS: only admins can insert/delete/select; sub-admins can select their own rows.
- Add `must_change_password boolean default false` to `profiles` (for client first-login flow).
- Helper functions (SECURITY DEFINER):
  - `is_admin(uid)` — wraps `has_role(uid,'admin')`
  - `is_sub_admin(uid)` — wraps `has_role(uid,'sub_admin')`
  - `sub_admin_can_access_client(uid, client_id)` — checks assignment table
  - `can_access_client(uid, client_id)` — admin OR owner OR assigned sub-admin
- Update RLS policies on `clients`, `applications`, `hr_communications`, `follow_ups`, `calendar_events`:
  - SELECT/UPDATE allowed if `can_access_client(auth.uid(), client_id)`
  - INSERT/DELETE restricted to admin + assigned sub-admin (no client writes)
  - Client role → SELECT-only on their own rows (remove any existing update/delete-own policies for clients)
- Update `handle_new_user` trigger: default role stays `client`; admin email unchanged.
- Audit: extend `impersonation_logs` usage to also capture sub-admin actions (reuse table, add optional `action` values).

### 2. Server functions (`src/lib/admin.functions.ts`)

New/updated server functions, all guarded by `requireSupabaseAuth` + admin check:
- `createClientUser` (existing) — unchanged.
- `createSubAdminUser({ name, email, password, phone?, status })` — creates auth user, assigns `sub_admin` role, creates profile.
- `updateUserStatus({ user_id, active })` — soft-deactivate via `profiles.status` (add column) or ban via admin API.
- `resetUserPassword({ user_id, new_password })` — admin-only password reset; sets `must_change_password=true`.
- `deleteSubAdmin({ user_id })` — removes assignments, role, profile, auth user.
- `assignClientsToSubAdmin({ sub_admin_user_id, client_ids })` — replace set of assignments (transaction).
- `transferClient({ client_id, from_sub_admin, to_sub_admin })`.
- `listSubAdmins()` / `listSubAdminAssignments(sub_admin_user_id)` — admin-only helpers.

### 3. Client role plumbing

- `use-current-user.ts`: expand `Role` to `"admin" | "sub_admin" | "client"`. Fetch role from `user_roles`.
- `use-effective-client.ts`: for sub-admin, only allow impersonation of assigned clients; verify via query before setting.
- `DashboardShell.tsx`: add `subAdminNav` (Dashboard, My Clients, Calendar, Settings). Show correct nav per role. Show impersonation banner for both admin & sub-admin.
- New route `/_authenticated/sub-admins.tsx` (admin-only) — CRUD sub-admin accounts + assignment UI.
- New route `/_authenticated/my-clients.tsx` (sub-admin) — lists only assigned clients; click → impersonate.
- Update `_authenticated/index.tsx`:
  - admin → AdminDashboard
  - sub_admin → SubAdminDashboard (assigned clients overview)
  - client → ClientDashboard
- Update `_authenticated/clients_.$id.tsx` and `clients.tsx` to allow sub-admin access to assigned clients only (server RLS enforces; UI hides unassigned).
- Client view-only enforcement: in the client-facing `my-*` pages, hide edit/delete controls when `role === 'client'` (RLS also blocks server-side).

### 4. Auth flow updates

- `auth.tsx`: remove the two-tab Admin/Client portal; single sign-in form. After login, route by role.
- Confirm no sign-up UI exists (already disabled).
- First-login password change: if `profiles.must_change_password === true`, redirect to `/change-password` route (new) before any dashboard access. On successful `supabase.auth.updateUser({password})`, set flag to false.

### 5. Audit logs

- Reuse `impersonation_logs`, or rename/extend to `audit_logs` with `action` column: `impersonate_start`, `impersonate_stop`, `create_user`, `reset_password`, `deactivate_user`, `assign_clients`, `transfer_client`, `delete_user`. Write from server functions.

### 6. Security summary

- All privileged mutations run through `createServerFn` with admin check.
- Sub-admin write access to client data guarded by `sub_admin_can_access_client` in RLS.
- Client role has no INSERT/UPDATE/DELETE policies → server-enforced view-only.
- Direct URL access to admin routes blocked at route level (`beforeLoad` role check) + RLS.

### Technical notes

- Migration must include GRANTs on new table (`authenticated`, `service_role`).
- Enum change (`ALTER TYPE ... ADD VALUE`) cannot be in a transaction with usage of the new value in the same migration; split into two migrations OR use `ALTER TYPE ... ADD VALUE IF NOT EXISTS` at top and reference via cast. Safest: two migrations.
- After DB migration approval, regenerated `types.ts` unlocks TS use of `sub_admin`.
- Impersonation for sub-admin: same `useImpersonation` hook; server RLS gates data.

### Out of scope

- Granular per-module permissions beyond role level.
- Email delivery for password resets (admin sets password manually and shares).
- Multi-tenant separation beyond client ownership.

Ready to implement on approval.
