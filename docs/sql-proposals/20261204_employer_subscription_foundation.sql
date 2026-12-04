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
-- Internal helper is called only from the owner-controlled SECURITY DEFINER RPC below.
-- No API role receives schema USAGE or direct EXECUTE access to this private helper.


-- One-time monthly trial reservation. The organization primary key makes
-- simultaneous checkout attempts serialize to a single winner.
create table if not exists private.employer_trial_claims (
  organization_id uuid primary key
    references public.employer_organizations(id) on delete cascade,
  claim_id uuid not null unique,
  claim_status text not null default 'reserved'
    check (claim_status in ('reserved','consumed')),
  reserved_until timestamptz,
  stripe_checkout_session_id text unique,
  created_at timestamptz not null default now(),
  consumed_at timestamptz,
  constraint employer_trial_claim_state_check check (
    (claim_status = 'reserved' and reserved_until is not null and consumed_at is null)
    or (claim_status = 'consumed' and reserved_until is null and consumed_at is not null)
  )
);

alter table private.employer_trial_claims enable row level security;
revoke all on private.employer_trial_claims from public, anon, authenticated;

create or replace function public.acquire_employer_trial_claim(
  p_organization_id uuid,
  p_actor_user_id uuid,
  p_claim_id uuid
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_claim uuid;
begin
  if (select auth.jwt() ->> 'role') is distinct from 'service_role' then
    raise exception 'Service role required' using errcode = '42501';
  end if;
  if p_organization_id is null or p_actor_user_id is null or p_claim_id is null then
    raise exception 'Organization, actor and claim are required' using errcode = '22023';
  end if;
  if not exists (
    select 1
    from public.employer_members m
    join public.employer_organizations o on o.id = m.organization_id
    join public.employer_terms_acceptances t
      on t.organization_id = o.id
     and t.user_id = p_actor_user_id
     and t.terms_version = '2026-12-03-v1'
    where m.organization_id = p_organization_id
      and m.user_id = p_actor_user_id
      and m.member_status = 'active'
      and m.member_role in ('owner','admin')
      and o.verification_status = 'verified'
  ) then
    raise exception 'Verified organization, declaration and owner/admin membership required'
      using errcode = '42501';
  end if;
  if exists (
    select 1 from private.employer_subscriptions s
    where s.organization_id = p_organization_id
  ) then
    return pg_catalog.jsonb_build_object('acquired',false,'reason','previous_subscription');
  end if;

  insert into private.employer_trial_claims (
    organization_id, claim_id, claim_status, reserved_until
  ) values (
    p_organization_id, p_claim_id, 'reserved', pg_catalog.now() + interval '24 hours'
  )
  on conflict (organization_id) do update
    set claim_id = excluded.claim_id,
        claim_status = 'reserved',
        reserved_until = excluded.reserved_until,
        stripe_checkout_session_id = null,
        created_at = pg_catalog.now(),
        consumed_at = null
    where private.employer_trial_claims.claim_status = 'reserved'
      and private.employer_trial_claims.reserved_until <= pg_catalog.now()
  returning claim_id into v_claim;

  return pg_catalog.jsonb_build_object('acquired',v_claim = p_claim_id);
end;
$function$;

revoke all on function public.acquire_employer_trial_claim(uuid,uuid,uuid) from public, anon, authenticated;
grant execute on function public.acquire_employer_trial_claim(uuid,uuid,uuid) to service_role;

create or replace function public.attach_employer_trial_checkout_session(
  p_organization_id uuid,
  p_claim_id uuid,
  p_checkout_session_id text
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_count integer;
begin
  if (select auth.jwt() ->> 'role') is distinct from 'service_role' then
    raise exception 'Service role required' using errcode = '42501';
  end if;
  if p_organization_id is null or p_claim_id is null
     or p_checkout_session_id is null or pg_catalog.length(p_checkout_session_id) > 255 then
    raise exception 'Organization, claim and checkout session are required' using errcode = '22023';
  end if;
  update private.employer_trial_claims
  set stripe_checkout_session_id = p_checkout_session_id
  where organization_id = p_organization_id
    and claim_id = p_claim_id
    and claim_status in ('reserved','consumed')
    and (stripe_checkout_session_id is null or stripe_checkout_session_id = p_checkout_session_id);
  get diagnostics v_count = row_count;
  return v_count = 1;
end;
$function$;

revoke all on function public.attach_employer_trial_checkout_session(uuid,uuid,text) from public, anon, authenticated;
grant execute on function public.attach_employer_trial_checkout_session(uuid,uuid,text) to service_role;

create or replace function public.release_employer_trial_claim(
  p_organization_id uuid,
  p_claim_id uuid
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_count integer;
begin
  if (select auth.jwt() ->> 'role') is distinct from 'service_role' then
    raise exception 'Service role required' using errcode = '42501';
  end if;
  update private.employer_trial_claims
  set reserved_until = pg_catalog.now()
  where organization_id = p_organization_id
    and claim_id = p_claim_id
    and claim_status = 'reserved'
    and stripe_checkout_session_id is null;
  get diagnostics v_count = row_count;
  return v_count = 1;
end;
$function$;

revoke all on function public.release_employer_trial_claim(uuid,uuid) from public, anon, authenticated;
grant execute on function public.release_employer_trial_claim(uuid,uuid) to service_role;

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
