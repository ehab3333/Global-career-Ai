create table if not exists public.admin_audit_logs (
    id uuid primary key default gen_random_uuid(),
    actor_user_id uuid not null references auth.users(id) on delete restrict,
    action text not null check (action in ('admin_granted','admin_revoked')),
    target_user_id uuid not null references auth.users(id) on delete restrict,
    target_email text not null,
    target_admin_level text not null check (target_admin_level in ('admin','super_admin')),
    created_at timestamptz not null default now()
  );
  create index if not exists admin_audit_logs_created_at_idx on public.admin_audit_logs(created_at desc);
  alter table public.admin_audit_logs enable row level security;
  revoke all on public.admin_audit_logs from anon, authenticated;
