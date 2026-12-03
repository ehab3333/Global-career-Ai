
create or replace function public.admin_review_employer_entity(
  p_entity_type text,
  p_entity_id uuid,
  p_decision text,
  p_note text,
  p_actor_user_id uuid
) returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_previous text;
  v_next text;
  v_org_id uuid;
  v_action text;
begin
  if p_actor_user_id is null then
    raise exception 'A review actor is required.';
  end if;
  if length(coalesce(p_note,'')) > 2000 then
    raise exception 'Review note is too long.';
  end if;

  if p_entity_type = 'organization' then
    if p_decision not in ('verify','reject','suspend') then
      raise exception 'Invalid company decision.';
    end if;
    select verification_status into v_previous
      from public.employer_organizations where id = p_entity_id for update;
    if not found then raise exception 'Company not found.'; end if;
    v_next := case p_decision when 'verify' then 'verified' when 'reject' then 'rejected' else 'suspended' end;
    update public.employer_organizations
      set verification_status = v_next,
          verification_notes = nullif(btrim(coalesce(p_note,'')), ''),
          updated_at = now()
      where id = p_entity_id;
    v_action := case p_decision when 'verify' then 'company_verified' when 'reject' then 'company_rejected' else 'company_suspended' end;
    if p_decision = 'suspend' then
      update public.employer_jobs set status='paused', updated_at=now()
      where organization_id=p_entity_id and status='published';
    end if;
  elsif p_entity_type = 'job' then
    if p_decision not in ('publish','reject') then
      raise exception 'Invalid job decision.';
    end if;
    select status, organization_id into v_previous, v_org_id
      from public.employer_jobs where id=p_entity_id for update;
    if not found then raise exception 'Job not found.'; end if;
    if p_decision='publish' then
      if not exists(select 1 from public.employer_organizations where id=v_org_id and verification_status='verified') then
        raise exception 'The company must be verified before publishing its job.';
      end if;
      v_next := 'published';
      update public.employer_jobs set status='published', published_at=now(), updated_at=now()
      where id=p_entity_id;
      v_action := 'job_published';
    else
      v_next := 'rejected';
      update public.employer_jobs set status='rejected', updated_at=now()
      where id=p_entity_id;
      v_action := 'job_rejected';
    end if;
  else
    raise exception 'Invalid entity type.';
  end if;

  insert into public.employer_review_audit(
    actor_user_id, entity_type, entity_id, action, previous_status, new_status, note
  ) values (
    p_actor_user_id, p_entity_type, p_entity_id, v_action, v_previous, v_next,
    nullif(btrim(coalesce(p_note,'')), '')
  );

  return jsonb_build_object('ok',true,'entity_type',p_entity_type,'entity_id',p_entity_id,
    'previous_status',v_previous,'new_status',v_next,'action',v_action);
end;
$$;
revoke all on function public.admin_review_employer_entity(text,uuid,text,text,uuid) from public, anon, authenticated;
grant execute on function public.admin_review_employer_entity(text,uuid,text,text,uuid) to service_role;

