
create table if not exists public.employer_organizations (
  id uuid primary key default gen_random_uuid(),
  legal_name text not null,
  display_name text not null,
  country text not null,
  website text,
  industry text,
  verification_status text not null default 'pending'
    check (verification_status in ('pending','in_review','verified','rejected','suspended')),
  verification_notes text,
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.employer_members (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.employer_organizations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  member_role text not null default 'owner'
    check (member_role in ('owner','admin','recruiter')),
  member_status text not null default 'active'
    check (member_status in ('active','invited','suspended')),
  created_at timestamptz not null default now(),
  unique (organization_id,user_id)
);

create table if not exists public.employer_jobs (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.employer_organizations(id) on delete cascade,
  created_by uuid not null references auth.users(id) on delete restrict,
  title text not null,
  description text not null,
  country text not null,
  city text,
  work_mode text not null default 'onsite' check (work_mode in ('onsite','hybrid','remote')),
  employment_type text not null default 'full_time' check (employment_type in ('full_time','part_time','contract','temporary','internship')),
  experience_level text,
  salary_min numeric,
  salary_max numeric,
  salary_currency text,
  skills text[] not null default '{}',
  status text not null default 'draft' check (status in ('draft','pending_review','published','paused','closed','rejected')),
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (salary_min is null or salary_min >= 0),
  check (salary_max is null or salary_max >= 0),
  check (salary_min is null or salary_max is null or salary_max >= salary_min)
);

create table if not exists public.candidate_visibility_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  searchable_by_verified_employers boolean not null default false,
  updated_at timestamptz not null default now()
);

create table if not exists public.candidate_contact_requests (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.employer_organizations(id) on delete cascade,
  employer_job_id uuid references public.employer_jobs(id) on delete set null,
  candidate_user_id uuid not null references auth.users(id) on delete cascade,
  requested_by uuid not null references auth.users(id) on delete restrict,
  requested_fields text[] not null default '{}',
  message text,
  status text not null default 'pending' check (status in ('pending','accepted','rejected','withdrawn','expired')),
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (requested_fields <@ array['full_name','email','phone','cv','profile_links']::text[])
);

create table if not exists public.candidate_consents (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null unique references public.candidate_contact_requests(id) on delete cascade,
  candidate_user_id uuid not null references auth.users(id) on delete cascade,
  approved_fields text[] not null default '{}',
  consented_at timestamptz not null default now(),
  revoked_at timestamptz,
  check (approved_fields <@ array['full_name','email','phone','cv','profile_links']::text[])
);

create table if not exists public.candidate_disclosure_audit (
  id uuid primary key default gen_random_uuid(),
  request_id uuid references public.candidate_contact_requests(id) on delete set null,
  organization_id uuid references public.employer_organizations(id) on delete set null,
  candidate_user_id uuid references auth.users(id) on delete set null,
  disclosed_by uuid references auth.users(id) on delete set null,
  fields_disclosed text[] not null default '{}',
  action text not null check (action in ('request_created','consent_granted','consent_rejected','consent_revoked','data_accessed')),
  created_at timestamptz not null default now()
);

create index if not exists employer_members_user_status_idx on public.employer_members(user_id,member_status);
create index if not exists employer_jobs_org_status_created_idx on public.employer_jobs(organization_id,status,created_at desc);
create index if not exists candidate_contact_requests_candidate_status_idx on public.candidate_contact_requests(candidate_user_id,status,created_at desc);
create index if not exists candidate_contact_requests_org_status_idx on public.candidate_contact_requests(organization_id,status,created_at desc);
create index if not exists candidate_disclosure_audit_candidate_created_idx on public.candidate_disclosure_audit(candidate_user_id,created_at desc);

alter table public.employer_organizations enable row level security;
alter table public.employer_members enable row level security;
alter table public.employer_jobs enable row level security;
alter table public.candidate_visibility_settings enable row level security;
alter table public.candidate_contact_requests enable row level security;
alter table public.candidate_consents enable row level security;
alter table public.candidate_disclosure_audit enable row level security;

drop policy if exists employer_org_select_member on public.employer_organizations;
create policy employer_org_select_member on public.employer_organizations
for select to authenticated
using (
  created_by = (select auth.uid())
  or exists (
    select 1 from public.employer_members m
    where m.organization_id = id and m.user_id = (select auth.uid()) and m.member_status = 'active'
  )
);

drop policy if exists employer_org_insert_creator on public.employer_organizations;
create policy employer_org_insert_creator on public.employer_organizations
for insert to authenticated
with check (created_by = (select auth.uid()));

drop policy if exists employer_org_update_owner_admin on public.employer_organizations;
create policy employer_org_update_owner_admin on public.employer_organizations
for update to authenticated
using (
  created_by = (select auth.uid())
  or exists (
    select 1 from public.employer_members m
    where m.organization_id = id and m.user_id = (select auth.uid())
      and m.member_status = 'active' and m.member_role in ('owner','admin')
  )
)
with check (
  created_by = (select auth.uid())
  or exists (
    select 1 from public.employer_members m
    where m.organization_id = id and m.user_id = (select auth.uid())
      and m.member_status = 'active' and m.member_role in ('owner','admin')
  )
);

drop policy if exists employer_members_select_self on public.employer_members;
create policy employer_members_select_self on public.employer_members
for select to authenticated using (user_id = (select auth.uid()));

drop policy if exists employer_members_insert_initial_owner on public.employer_members;
create policy employer_members_insert_initial_owner on public.employer_members
for insert to authenticated
with check (
  user_id = (select auth.uid())
  and member_role = 'owner'
  and member_status = 'active'
  and exists (
    select 1 from public.employer_organizations o
    where o.id = organization_id and o.created_by = (select auth.uid())
  )
);

drop policy if exists employer_jobs_select_member on public.employer_jobs;
create policy employer_jobs_select_member on public.employer_jobs
for select to authenticated
using (
  exists (
    select 1 from public.employer_members m
    where m.organization_id = organization_id and m.user_id = (select auth.uid()) and m.member_status = 'active'
  )
);

drop policy if exists employer_jobs_insert_draft_member on public.employer_jobs;
create policy employer_jobs_insert_draft_member on public.employer_jobs
for insert to authenticated
with check (
  created_by = (select auth.uid())
  and status = 'draft'
  and exists (
    select 1 from public.employer_members m
    join public.employer_organizations o on o.id = m.organization_id
    where m.organization_id = employer_jobs.organization_id
      and m.user_id = (select auth.uid())
      and m.member_status = 'active'
      and o.verification_status = 'verified'
  )
);

drop policy if exists employer_jobs_update_draft_member on public.employer_jobs;
create policy employer_jobs_update_draft_member on public.employer_jobs
for update to authenticated
using (
  created_by = (select auth.uid())
  and status = 'draft'
  and exists (
    select 1 from public.employer_members m
    where m.organization_id = employer_jobs.organization_id
      and m.user_id = (select auth.uid()) and m.member_status = 'active'
  )
)
with check (
  created_by = (select auth.uid())
  and status in ('draft','pending_review')
  and exists (
    select 1 from public.employer_members m
    where m.organization_id = employer_jobs.organization_id
      and m.user_id = (select auth.uid()) and m.member_status = 'active'
  )
);

drop policy if exists candidate_visibility_owner_all on public.candidate_visibility_settings;
create policy candidate_visibility_owner_all on public.candidate_visibility_settings
for all to authenticated
using (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

drop policy if exists candidate_requests_employer_select on public.candidate_contact_requests;
create policy candidate_requests_employer_select on public.candidate_contact_requests
for select to authenticated
using (
  exists (
    select 1 from public.employer_members m
    where m.organization_id = organization_id and m.user_id = (select auth.uid()) and m.member_status = 'active'
  )
);

drop policy if exists candidate_requests_employer_insert on public.candidate_contact_requests;
create policy candidate_requests_employer_insert on public.candidate_contact_requests
for insert to authenticated
with check (
  requested_by = (select auth.uid())
  and status = 'pending'
  and exists (
    select 1 from public.employer_members m
    join public.employer_organizations o on o.id = m.organization_id
    where m.organization_id = candidate_contact_requests.organization_id
      and m.user_id = (select auth.uid()) and m.member_status = 'active'
      and o.verification_status = 'verified'
  )
  and exists (
    select 1 from public.candidate_visibility_settings v
    where v.user_id = candidate_user_id and v.searchable_by_verified_employers = true
  )
);

drop policy if exists candidate_requests_candidate_select on public.candidate_contact_requests;
create policy candidate_requests_candidate_select on public.candidate_contact_requests
for select to authenticated using (candidate_user_id = (select auth.uid()));

drop policy if exists candidate_requests_candidate_update on public.candidate_contact_requests;
create policy candidate_requests_candidate_update on public.candidate_contact_requests
for update to authenticated
using (candidate_user_id = (select auth.uid()) and status = 'pending')
with check (candidate_user_id = (select auth.uid()) and status in ('accepted','rejected'));

drop policy if exists candidate_consents_candidate_all on public.candidate_consents;
create policy candidate_consents_candidate_all on public.candidate_consents
for all to authenticated
using (candidate_user_id = (select auth.uid()))
with check (
  candidate_user_id = (select auth.uid())
  and exists (
    select 1 from public.candidate_contact_requests r
    where r.id = request_id and r.candidate_user_id = (select auth.uid()) and r.status = 'accepted'
  )
);

-- Disclosure audit is intentionally server-only: no browser role policies.

