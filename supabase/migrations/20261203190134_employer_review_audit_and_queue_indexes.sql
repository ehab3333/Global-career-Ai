
create table if not exists public.employer_review_audit (
  id uuid primary key default gen_random_uuid(),
  actor_user_id uuid not null references auth.users(id) on delete restrict,
  entity_type text not null check (entity_type in ('organization','job')),
  entity_id uuid not null,
  action text not null check (action in ('company_verified','company_rejected','company_suspended','job_published','job_rejected')),
  previous_status text,
  new_status text not null,
  note text,
  created_at timestamptz not null default now()
);
alter table public.employer_review_audit enable row level security;
revoke all on public.employer_review_audit from anon, authenticated;
grant select, insert on public.employer_review_audit to service_role;
create index if not exists employer_review_audit_entity_idx
  on public.employer_review_audit(entity_type, entity_id, created_at desc);
create index if not exists employer_org_review_queue_idx
  on public.employer_organizations(verification_status, created_at desc);
create index if not exists employer_jobs_review_queue_idx
  on public.employer_jobs(status, created_at desc);

