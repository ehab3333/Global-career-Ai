create or replace function public.admin_link_employer_complaint(
  p_complaint_id uuid,
  p_organization_id uuid,
  p_actor_user_id uuid,
  p_note text
)
returns jsonb
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
declare
  v_complaint public.employer_complaints%rowtype;
  v_company public.employer_organizations%rowtype;
begin
  if p_actor_user_id is null or not exists(select 1 from auth.users where id=p_actor_user_id) then
    raise exception 'Valid administrator identity is required' using errcode='42501';
  end if;
  if length(btrim(coalesce(p_note,''))) < 8 or length(p_note)>2000 then
    raise exception 'Document why this company record is being linked' using errcode='23514';
  end if;
  select * into v_complaint from public.employer_complaints where id=p_complaint_id for update;
  if not found then raise exception 'Complaint not found' using errcode='P0002'; end if;
  select * into v_company from public.employer_organizations where id=p_organization_id;
  if not found then raise exception 'Company record not found' using errcode='P0002'; end if;
  if lower(btrim(v_complaint.company_name)) not in (lower(btrim(v_company.legal_name)),lower(btrim(v_company.display_name))) then
    raise exception 'The reported company name does not exactly match the selected legal or public company name. Verify identity before linking.' using errcode='23514';
  end if;
  update public.employer_complaints set organization_id=p_organization_id,updated_at=now() where id=p_complaint_id;
  insert into public.employer_complaint_audit
    (complaint_id,actor_user_id,action,previous_status,new_status,note)
  values (p_complaint_id,p_actor_user_id,'link_company_record',v_complaint.status,v_complaint.status,btrim(p_note));
  return jsonb_build_object('ok',true,'complaint_id',p_complaint_id,'organization_id',p_organization_id);
end;
$$;
revoke all on function public.admin_link_employer_complaint(uuid,uuid,uuid,text) from public,anon,authenticated;
grant execute on function public.admin_link_employer_complaint(uuid,uuid,uuid,text) to service_role;
