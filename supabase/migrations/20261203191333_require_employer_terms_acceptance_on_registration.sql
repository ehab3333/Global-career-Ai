
create table if not exists public.employer_terms_acceptances (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.employer_organizations(id) on delete restrict,
  user_id uuid not null references auth.users(id) on delete restrict,
  terms_version text not null,
  terms_text text not null,
  accepted_at timestamptz not null default now(),
  acceptance_method text not null default 'company_registration',
  created_at timestamptz not null default now(),
  constraint employer_terms_acceptances_org_user_version_key unique (organization_id,user_id,terms_version)
);

alter table public.employer_terms_acceptances enable row level security;
revoke all on public.employer_terms_acceptances from anon, authenticated;
grant select on public.employer_terms_acceptances to authenticated;

create policy employer_terms_acceptances_select_member
on public.employer_terms_acceptances
for select to authenticated
using (
  user_id = (select auth.uid())
  and exists (
    select 1 from public.employer_members m
    where m.organization_id = employer_terms_acceptances.organization_id
      and m.user_id = (select auth.uid())
      and m.member_status = 'active'
  )
);

drop policy if exists employer_org_insert_creator on public.employer_organizations;
drop policy if exists employer_members_insert_initial_owner on public.employer_members;

create or replace function public.register_employer_organization(
  p_legal_name text,
  p_display_name text,
  p_country text,
  p_website text default null,
  p_industry text default null,
  p_terms_accepted boolean default false
)
returns uuid
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
declare
  v_user_id uuid := auth.uid();
  v_org_id uuid;
  v_terms_version constant text := '2026-12-03-v1';
  v_terms_text constant text := 'إقرار وتعهد الشركات – Global Career AI. أقر بصفتي ممثلاً مفوضاً عن الشركة وأتعهد: (1) صحة واكتمال بيانات الشركة والوظائف والإعلانات وعدم تضليل المتقدمين. (2) تحمل الشركة مسؤولية تصرفاتها وتصرفات ممثليها وموظفي التوظيف التابعين لها، وفق القانون. (3) عدم طلب أو تحصيل أي رسوم أو عمولات أو هدايا أو منفعة من المتقدم، مباشرة أو بالواسطة، مقابل التقديم أو المقابلة أو القبول أو التوظيف أو تسريع إجراءاته. (4) عدم نشر وظائف وهمية أو انتحال صفة جهة أو استخدام اسم أو شعار دون تصريح أو إخفاء شروط جوهرية. (5) عدم طلب كلمات مرور أو رموز تحقق أو بيانات بنكية أو مستندات غير لازمة، وعدم إساءة استخدام بيانات المرشحين أو بيعها أو مشاركتها دون سند قانوني. (6) احترام الخصوصية وقوانين العمل والتوظيف ومكافحة الاحتيال وحماية البيانات في الدول ذات الصلة. (7) عدم التمييز غير المشروع أو التحرش أو التهديد أو الابتزاز. (8) الإبلاغ عن الاختراقات والاحتيال وإساءة استخدام الحساب. (9) قبول مراجعة البلاغات والتحقيق واتخاذ المنصة إجراءات التقييد أو التعليق أو الإنهاء، والإحالة للجهات المختصة متى لزم قانوناً. (10) لا يعفي استخدام المنصة الشركة من مسؤولياتها القانونية، وتتحمل ما يثبت نسبته إليها وفق القانون. أفوض المنصة بالاحتفاظ بسجل إلكتروني يتضمن هوية الحساب والشركة ووقت الموافقة وإصدار ونص التعهد لاستخدامه في مراجعة الشكاوى والنزاعات والإجراءات القانونية وفق القانون. أؤكد أن لدي صلاحية الموافقة نيابة عن الشركة.';
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;
  if p_terms_accepted is distinct from true then
    raise exception 'Company declaration acceptance is required' using errcode = '23514';
  end if;
  if nullif(btrim(p_legal_name),'') is null
     or nullif(btrim(p_display_name),'') is null
     or nullif(btrim(p_country),'') is null then
    raise exception 'Legal name, public name and country are required' using errcode = '23514';
  end if;
  if length(p_legal_name) > 200 or length(p_display_name) > 160
     or length(p_country) > 100 or length(coalesce(p_website,'')) > 500
     or length(coalesce(p_industry,'')) > 120 then
    raise exception 'One or more company fields exceed the allowed length' using errcode = '22001';
  end if;

  insert into public.employer_organizations
    (legal_name,display_name,country,website,industry,created_by)
  values
    (btrim(p_legal_name),btrim(p_display_name),btrim(p_country),nullif(btrim(p_website),''),nullif(btrim(p_industry),''),v_user_id)
  returning id into v_org_id;

  insert into public.employer_members
    (organization_id,user_id,member_role,member_status)
  values (v_org_id,v_user_id,'owner','active');

  insert into public.employer_terms_acceptances
    (organization_id,user_id,terms_version,terms_text)
  values (v_org_id,v_user_id,v_terms_version,v_terms_text);

  return v_org_id;
end;
$$;

revoke all on function public.register_employer_organization(text,text,text,text,text,boolean) from public, anon;
grant execute on function public.register_employer_organization(text,text,text,text,text,boolean) to authenticated;

