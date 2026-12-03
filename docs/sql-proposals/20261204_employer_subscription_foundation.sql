-- REVIEW DRAFT ONLY. Do not apply until migration history is recovered,
-- the provider webhook implementation is ready, and this design is tested on
-- a disposable Supabase project. This is deliberately outside supabase/migrations.

begin;

create table if not exists private.employer_subscriptions (
  organization_id uuid primary key
    references public.employer_organizations(id) on delete cascade,
  provider text not null check (provider in ('stripe')),
  provider_customer_id text,
  provider_subscription_id text unique,
  provider_price_id text,
  plan_code text not null,
  billing_interval text not null check (billing_interval in ('month','year')),
  status text not null check (status in (
    'incomplete','trialing','active','past_due','canceled','unpaid','incomplete_expired'
  )),
  trial_start timestamptz,
  trial_end timestamptz,
  current_period_start timestamptz,
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  canceled_at timestamptz,
  last_provider_event_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint employer_subscription_active_period_check
    check (status not in ('active','trialing') or current_period_end is not null)
);

create index if not exists employer_subscriptions_status_period_idx
  on private.employer_subscriptions(status,current_period_end);

create table if not exists private.employer_billing_events (
  id uuid primary key default gen_random_uuid(),
  provider text not null check (provider in ('stripe')),
  provider_event_id text not null,
  event_type text not null,
  organization_id uuid references public.employer_organizations(id) on delete set null,
  payload_sha256 text,
  received_at timestamptz not null default now(),
  processed_at timestamptz,
  processing_status text not null default 'received'
    check (processing_status in ('received','processed','ignored','failed')),
  failure_code text,
  unique(provider,provider_event_id)
);

create index if not exists employer_billing_events_org_received_idx
  on private.employer_billing_events(organization_id,received_at desc);

alter table private.employer_subscriptions enable row level security;
alter table private.employer_billing_events enable row level security;

revoke all on private.employer_subscriptions from anon, authenticated;
revoke all on private.employer_billing_events from anon, authenticated;
grant select,insert,update,delete on private.employer_subscriptions to service_role;
grant select,insert,update,delete on private.employer_billing_events to service_role;

create or replace function private.has_active_employer_entitlement(p_organization_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select exists (
    select 1
    from private.employer_subscriptions s
    join public.employer_organizations o on o.id = s.organization_id
    where s.organization_id = p_organization_id
      and o.verification_status = 'verified'
      and s.status in ('active','trialing')
      and s.current_period_end is not null
      and s.current_period_end > pg_catalog.now()
  );
$function$;

revoke all on function private.has_active_employer_entitlement(uuid) from public, anon, authenticated;
grant execute on function private.has_active_employer_entitlement(uuid) to service_role;

-- Browser users must not be able to transition a draft into a paid workflow
-- state. Keep direct edits limited to drafts; a server-side endpoint must
-- authenticate the user, verify active membership/role, current declaration,
-- organization verification, and private.has_active_employer_entitlement(),
-- then move the job to pending_review using the service role.
drop policy if exists employer_jobs_update_draft_member on public.employer_jobs;
create policy employer_jobs_update_draft_member
on public.employer_jobs
for update to authenticated
using (
  created_by = (select auth.uid())
  and status = 'draft'
  and exists (
    select 1 from public.employer_members m
    where m.organization_id = employer_jobs.organization_id
      and m.user_id = (select auth.uid())
      and m.member_status = 'active'
  )
)
with check (
  created_by = (select auth.uid())
  and status = 'draft'
  and exists (
    select 1 from public.employer_members m
    where m.organization_id = employer_jobs.organization_id
      and m.user_id = (select auth.uid())
      and m.member_status = 'active'
  )
);

commit;
