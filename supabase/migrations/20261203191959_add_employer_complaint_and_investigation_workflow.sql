
create table if not exists public.employer_complaints (
  id uuid primary key default gen_random_uuid(),
  reporter_user_id uuid not null references auth.users(id) on delete restrict,
  organization_id uuid null references public.employer_organizations(id) on delete set null,
  employer_job_id uuid null references public.employer_jobs(id) on delete set null,
  company_name text not null,
  job_title text null,
  job_url text null,
  complaint_type text not null check (complaint_type in (
    'applicant_fee','fake_job','impersonation','payment_or_bank_details',
    'identity_document_misuse','misleading_offer','harassment_or_threats','other'
  )),
  details text not null check (length(btrim(details)) between 20 and 4000),
  requested_amount numeric(12,2) null check (requested_amount is null or requested_amount >= 0),
  requested_currency text null,
  evidence_url text null,
  status text not null default 'pending_review' check (status in ('pending_review','under_review','resolved','dismissed')),
  risk_level text not null default 'normal' check (risk_level in ('normal','high','critical')),
  reviewed_by uuid null references auth.users(id) on delete set null,
  reviewed_at timestamptz null,
  resolution_note text null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists employer_complaints_status_created_idx
  on public.employer_complaints(status, created_at desc);
create index if not exists employer_complaints_reporter_created_idx
  on public.employer_complaints(reporter_user_id, created_at desc);
create index if not exists employer_complaints_org_created_idx
  on public.employer_complaints(organization_id, created_at desc);

alter table public.employer_complaints enable row level security;
revoke all on public.employer_complaints from anon, authenticated;
grant select, insert, update on public.employer_complaints to service_role;

create table if not exists public.employer_complaint_audit (
  id uuid primary key default gen_random_uuid(),
  complaint_id uuid not null references public.employer_complaints(id) on delete restrict,
  actor_user_id uuid not null references auth.users(id) on delete restrict,
  action text not null,
  previous_status text null,
  new_status text not null,
  company_previous_status text null,
  company_new_status text null,
  note text not null,
  created_at timestamptz not null default now()
);
create index if not exists employer_complaint_audit_complaint_idx
  on public.employer_complaint_audit(complaint_id, created_at desc);
alter table public.employer_complaint_audit enable row level security;
revoke all on public.employer_complaint_audit from anon, authenticated;
grant select, insert on public.employer_complaint_audit to service_role;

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
      update public.employer_organizations
        set verification_status='suspended', verification_notes=left(btrim(p_resolution_note),2000), updated_at=now()
        where id=v_complaint.organization_id;
      update public.employer_jobs
        set status='paused', updated_at=now()
        where organization_id=v_complaint.organization_id and status='published';
      v_new_company_status := 'suspended';
    else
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

