alter table public.jobs
  add column if not exists moderation_status text not null default 'clear'
  check (moderation_status in ('clear','suspended'));

alter table public.job_listing_reports
  add column if not exists reviewed_by uuid references auth.users(id) on delete set null,
  add column if not exists reviewed_at timestamptz,
  add column if not exists resolution_note text;

create index if not exists job_listing_reports_status_created_idx
  on public.job_listing_reports(status, created_at desc);
create index if not exists jobs_moderation_status_idx
  on public.jobs(moderation_status) where moderation_status <> 'clear';

drop policy if exists "active jobs public read" on public.jobs;
create policy "active jobs public read"
on public.jobs for select
to anon, authenticated
using (status = 'active' and moderation_status = 'clear');

create table if not exists public.job_moderation_audit (
  id uuid primary key default gen_random_uuid(),
  actor_user_id uuid not null references auth.users(id) on delete restrict,
  job_id uuid not null references public.jobs(id) on delete restrict,
  report_id uuid references public.job_listing_reports(id) on delete set null,
  action text not null check (action in ('job_suspended','job_restored','report_reviewed')),
  previous_moderation_status text check (previous_moderation_status in ('clear','suspended')),
  new_moderation_status text check (new_moderation_status in ('clear','suspended')),
  reason text not null,
  created_at timestamptz not null default now()
);
create index if not exists job_moderation_audit_job_created_idx
  on public.job_moderation_audit(job_id, created_at desc);
alter table public.job_moderation_audit enable row level security;
revoke all on public.job_moderation_audit from anon, authenticated;
grant insert on public.job_moderation_audit to service_role;
