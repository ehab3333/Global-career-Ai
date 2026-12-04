-- REVIEW DRAFT ONLY. Apply only as part of the coordinated employer
-- billing rollout after disposable-database tests and matching Edge Function deploy.
-- This closes the lease-expiry race: a bound but not-yet-expired checkout session
-- must never be reclaimed merely because the 24-hour reservation lease elapsed.

begin;

alter table private.employer_trial_claims
  drop constraint if exists employer_trial_claim_state_check;

alter table private.employer_trial_claims
  drop constraint if exists employer_trial_claim_status_check;
alter table private.employer_trial_claims
  drop constraint if exists employer_trial_claims_claim_status_check;

alter table private.employer_trial_claims
  add constraint employer_trial_claim_state_check check (
    (claim_status = 'reserved' and reserved_until is not null and consumed_at is null)
    or (claim_status = 'consumed' and reserved_until is null and consumed_at is not null)
    or (claim_status = 'released' and reserved_until is null and consumed_at is null)
  );

alter table private.employer_trial_claims
  drop constraint if exists employer_trial_claim_status_check;

alter table private.employer_trial_claims
  add constraint employer_trial_claim_status_check
  check (claim_status in ('reserved','consumed','released'));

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
    where private.employer_trial_claims.claim_status = 'released'
       or (
         private.employer_trial_claims.claim_status = 'reserved'
         and private.employer_trial_claims.reserved_until <= pg_catalog.now()
         and private.employer_trial_claims.stripe_checkout_session_id is null
       )
  returning claim_id into v_claim;

  return pg_catalog.jsonb_build_object('acquired',v_claim = p_claim_id);
end;
$function$;

revoke all on function public.acquire_employer_trial_claim(uuid,uuid,uuid) from public, anon, authenticated;
grant execute on function public.acquire_employer_trial_claim(uuid,uuid,uuid) to service_role;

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
  set claim_status = 'released',
      reserved_until = null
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

commit;
