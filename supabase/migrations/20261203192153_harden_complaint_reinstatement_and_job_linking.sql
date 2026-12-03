create or replace function public.admin_review_employer_complaint(
  p_complaint_id uuid,
  p_actor_user_id uuid,
  p_new_status text,
  p_company_action text,
  p_resolution_note text
)
returns jsonb
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
declare
  v_complaint public.employer_complaints%rowtype;
  v_previous_company_status text;
  v_new_company_status text;
  v_previous_status text;
begin
  if p_actor_user_id is null or not exists (select 1 from auth.users where id=p_actor_user_id) then
    raise exception 'Valid administrator identity is required' using errcode='42501';
  end if;
  if p_new_status not in ('under_review','resolved','dismissed') then
    raise exception 'Invalid complaint status' using errcode='22023';
  end if;
  if p_company_action not in ('none','suspend_company','reinstate_company') then
    raise exception 'Invalid company action' using errcode='22023';
  end if;
  if length(btrim(coalesce(p_resolution_note,''))) < 8 or length(p_resolution_note) > 2000 then
    raise exception 'A documented review note of 8 to 2000 characters is required' using errcode='23514';
  end if;

  select * into v_complaint from public.employer_complaints
  where id=p_complaint_id for update;
  if not found then raise exception 'Complaint not found' using errcode='P0002'; end if;
  v_previous_status := v_complaint.status;
  v_previous_company_status := null;
  v_new_company_status := null;

  if p_company_action in ('suspend_company','reinstate_company') then
    if v_complaint.organization_id is null then
      raise exception 'This complaint is not linked to a verified company record. Link and verify the company before applying company-level action.' using errcode='23514';
    end if;
    select verification_status into v_previous_company_status
      from public.employer_organizations where id=v_complaint.organization_id for update;
    if p_company_action='suspend_company' then
      if v_previous_company_status='suspended' then
        raise exception 'Company is already suspended' using errcode='23514';
      end if;
      update public.employer_organizations
        set verification_status='suspended', verification_notes=left(btrim(p_resolution_note),2000), updated_at=now()
        where id=v_complaint.organization_id;
      update public.employer_jobs
        set status='paused', updated_at=now()
        where organization_id=v_complaint.organization_id and status='published';
      v_new_company_status := 'suspended';
    else
      if p_new_status <> 'dismissed' then
        raise exception 'Company reinstatement requires a dismissed or unsubstantiated complaint' using errcode='23514';
      end if;
      if exists (
        select 1 from public.employer_complaints c
        where c.organization_id=v_complaint.organization_id
          and c.id<>p_complaint_id
          and c.status in ('pending_review','under_review')
      ) then
        raise exception 'Other open complaints exist for this company. Resolve them before requesting reverification.' using errcode='23514';
      end if;
      update public.employer_organizations
        set verification_status='pending', verification_notes=left('Reinstatement requested after complaint review: '||btrim(p_resolution_note),2000), updated_at=now()
        where id=v_complaint.organization_id;
      v_new_company_status := 'pending';
    end if;
  end if;

  update public.employer_complaints
    set status=p_new_status, reviewed_by=p_actor_user_id, reviewed_at=now(),
        resolution_note=btrim(p_resolution_note), updated_at=now()
    where id=p_complaint_id;

  insert into public.employer_complaint_audit
    (complaint_id,actor_user_id,action,previous_status,new_status,company_previous_status,company_new_status,note)
  values
    (p_complaint_id,p_actor_user_id,p_company_action,v_previous_status,p_new_status,
     v_previous_company_status,v_new_company_status,btrim(p_resolution_note));

  return jsonb_build_object(
    'ok',true,'complaint_id',p_complaint_id,'status',p_new_status,
    'company_action',p_company_action,'company_previous_status',v_previous_company_status,
    'company_new_status',v_new_company_status
  );
end;
$$;
revoke all on function public.admin_review_employer_complaint(uuid,uuid,text,text,text) from public, anon, authenticated;
grant execute on function public.admin_review_employer_complaint(uuid,uuid,text,text,text) to service_role;

create or replace function public.enforce_employer_complaint_job_match()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
declare
  v_org_id uuid;
  v_title text;
begin
  if new.employer_job_id is not null then
    select organization_id,title into v_org_id,v_title
    from public.employer_jobs where id=new.employer_job_id;
    if not found then raise exception 'Employer job record does not exist' using errcode='23503'; end if;
    if new.organization_id is not null and new.organization_id<>v_org_id then
      raise exception 'The selected company does not own the reported employer job' using errcode='23514';
    end if;
    new.organization_id:=v_org_id;
    if new.job_title is null then new.job_title:=v_title; end if;
  end if;
  return new;
end;
$$;
drop trigger if exists employer_complaint_job_match on public.employer_complaints;
create trigger employer_complaint_job_match
before insert or update of employer_job_id,organization_id,job_title on public.employer_complaints
for each row execute function public.enforce_employer_complaint_job_match();
