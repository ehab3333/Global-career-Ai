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
    'incomplete','trialing','active','past_due','canceled','unpaid','incomplete_expired','paused'
  )),
  trial_start timestamptz,
  trial_end timestamptz,
  current_period_start timestamptz,
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  canceled_at timestamptz,
  last_provider_event_id text,
  last_provider_event_created bigint,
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

-- Checkout context is available only to the service-role Edge Function.
create or replace function public.get_employer_checkout_context(
  p_organization_id uuid,
  p_actor_user_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_subscription private.employer_subscriptions%rowtype;
begin
  if (select auth.jwt() ->> 'role') is distinct from 'service_role' then
    raise exception 'Service role required' using errcode = '42501';
  end if;
  if p_organization_id is null or p_actor_user_id is null then
    raise exception 'Organization and actor are required' using errcode = '22023';
  end if;
  if not exists (
    select 1
    from public.employer_members m
    join public.employer_organizations o on o.id = m.organization_id
    where m.organization_id = p_organization_id
      and m.user_id = p_actor_user_id
      and m.member_status = 'active'
      and m.member_role in ('owner','admin')
      and o.verification_status = 'verified'
  ) then
    raise exception 'Verified organization and active owner/admin membership required' using errcode = '42501';
  end if;

  if not exists (
    select 1
    from public.employer_terms_acceptances t
    where t.organization_id = p_organization_id
      and t.user_id = p_actor_user_id
      and t.terms_version = '2026-12-03-v1'
  ) then
    raise exception 'Current employer declaration acceptance required' using errcode = '42501';
  end if;

  select * into v_subscription
  from private.employer_subscriptions
  where organization_id = p_organization_id;

  if found
     and v_subscription.status in ('active','trialing')
     and v_subscription.current_period_end is null then
    raise exception 'Employer subscription period verification failed' using errcode = '55000';
  end if;

  return pg_catalog.jsonb_build_object(
    'ok', true,
    'has_previous_subscription', found,
    'active', found
      and v_subscription.status in ('active','trialing')
      and v_subscription.current_period_end is not null
      and v_subscription.current_period_end > pg_catalog.now(),
    'provider_customer_id', case when found then v_subscription.provider_customer_id else null end
  );
end;
$function$;

revoke all on function public.get_employer_checkout_context(uuid,uuid) from public, anon, authenticated;
grant execute on function public.get_employer_checkout_context(uuid,uuid) to service_role;

-- Internal submission RPC. The Edge Function authenticates the user token,
-- then calls this RPC with the service-role client. Never grant it to anon or
-- authenticated; the function independently rechecks every entitlement.
create or replace function public.submit_employer_job_for_review(
  p_job_id uuid,
  p_actor_user_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_job public.employer_jobs%rowtype;
begin
  if (select auth.jwt() ->> 'role') is distinct from 'service_role' then
    raise exception 'Service role required' using errcode = '42501';
  end if;
  if p_job_id is null or p_actor_user_id is null then
    raise exception 'Job and actor are required' using errcode = '22023';
  end if;

  select * into v_job
  from public.employer_jobs
  where id = p_job_id
  for update;

  if not found or v_job.status <> 'draft' or v_job.created_by <> p_actor_user_id then
    raise exception 'Draft job not found or not owned by this user' using errcode = '42501';
  end if;

  if not exists (
    select 1
    from public.employer_members m
    where m.organization_id = v_job.organization_id
      and m.user_id = p_actor_user_id
      and m.member_status = 'active'
      and m.member_role in ('owner','admin')
  ) then
    raise exception 'Active employer owner/admin membership required' using errcode = '42501';
  end if;

  if not exists (
    select 1 from public.employer_organizations o
    where o.id = v_job.organization_id
      and o.verification_status = 'verified'
  ) then
    raise exception 'Verified employer organization required' using errcode = '42501';
  end if;

  if not exists (
    select 1 from public.employer_terms_acceptances t
    where t.organization_id = v_job.organization_id
      and t.user_id = p_actor_user_id
      and t.terms_version = '2026-12-03-v1'
  ) then
    raise exception 'Current employer declaration acceptance required' using errcode = '42501';
  end if;

  if not private.has_active_employer_entitlement(v_job.organization_id) then
    raise exception 'Active employer subscription required' using errcode = '42501';
  end if;

  update public.employer_jobs
  set status = 'pending_review', updated_at = pg_catalog.now()
  where id = p_job_id;

  return pg_catalog.jsonb_build_object('ok',true,'status','pending_review');
end;
$function$;

revoke all on function public.submit_employer_job_for_review(uuid,uuid) from public, anon, authenticated;
grant execute on function public.submit_employer_job_for_review(uuid,uuid) to service_role;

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
