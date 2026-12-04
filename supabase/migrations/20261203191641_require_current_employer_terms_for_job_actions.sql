
create or replace function public.accept_employer_terms(p_organization_id uuid, p_terms_accepted boolean)
returns uuid
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
declare
  v_user_id uuid := auth.uid();
  v_acceptance_id uuid;
  v_terms_version constant text := '2026-12-03-v1';
  v_terms_text constant text := 'ENGLISH DECLARATION: The company confirms that its identity, details, vacancies and advertisements are accurate, complete and not misleading. The company accepts responsibility, as provided by applicable law, for fraud, manipulation, impersonation or misleading conduct by the company and its representatives or recruiters. The company must never request or collect money, fees, commissions, gifts or any benefit from an applicant in exchange for applying, interviewing, being accepted, receiving a job or speeding up recruitment. Fake vacancies, impersonation, unauthorized use of another entity name or logo, and concealment of material job conditions are prohibited. The company must not request passwords, verification codes, bank details or unnecessary documents, or misuse, sell or share candidate data without a lawful basis. The company must respect privacy, employment, recruitment, anti-fraud and data-protection laws applicable to its activities. Unlawful discrimination, harassment, threats and extortion are prohibited. The company must promptly report account compromise, fraud or misuse connected with its account. Global Career AI may review reports, investigate suspected violations, restrict, suspend or terminate access, and refer matters to competent authorities where legally appropriate. Use of the platform does not release the company from legal obligations. The company remains responsible for violations legally attributable to it. The company authorizes Global Career AI to retain an electronic record of the accepting account, company, acceptance time, and the exact declaration text and version for complaint review or legal proceedings as permitted by law. The person accepting confirms they are authorized to bind the company. ARABIC DECLARATION: تقر الشركة بصحة واكتمال بياناتها والوظائف والإعلانات، وعدم تضليل المتقدمين. وتتحمل الشركة، وفق القانون، مسؤولية الاحتيال أو التلاعب أو انتحال الصفة أو التضليل الصادر عنها أو عن ممثليها ومسؤولي التوظيف التابعين لها. يُحظر طلب أو تحصيل أي أموال أو رسوم أو عمولات أو هدايا أو منفعة من المتقدم، مباشرة أو بالواسطة، مقابل التقديم أو المقابلة أو القبول أو التوظيف أو تسريع إجراءاته. يُحظر نشر وظائف وهمية أو انتحال صفة جهة أو استخدام اسم أو شعار دون تصريح أو إخفاء شروط جوهرية للوظيفة. يُحظر طلب كلمات المرور أو رموز التحقق أو البيانات البنكية أو المستندات غير الضرورية، كما يُحظر إساءة استخدام بيانات المرشحين أو بيعها أو مشاركتها دون سند قانوني. تلتزم الشركة باحترام الخصوصية وقوانين العمل والتوظيف ومكافحة الاحتيال وحماية البيانات ذات الصلة. يُحظر التمييز غير المشروع أو التحرش أو التهديد أو الابتزاز. تلتزم الشركة بالإبلاغ فورًا عن اختراق الحساب أو الاحتيال أو إساءة الاستخدام المرتبطة به. يجوز للمنصة مراجعة البلاغات والتحقيق واتخاذ إجراءات التقييد أو التعليق أو إنهاء الوصول، وإحالة الوقائع للجهات المختصة عند الاقتضاء القانوني. لا يعفي استخدام المنصة الشركة من مسؤولياتها القانونية، وتظل مسؤولة عن المخالفات التي تثبت نسبتها إليها وفق القانون. توافق الشركة على احتفاظ Global Career AI بسجل إلكتروني يتضمن هوية الحساب والشركة ووقت الموافقة ونص التعهد وإصداره، لاستخدامه في مراجعة الشكاوى أو النزاعات أو الإجراءات القانونية وفق القانون. ويقر الشخص الموافق بأن لديه صلاحية الموافقة نيابة عن الشركة.';
begin
  if v_user_id is null then
    raise exception 'Authentication required' using errcode='42501';
  end if;
  if p_terms_accepted is distinct from true then
    raise exception 'Company declaration acceptance is required' using errcode='23514';
  end if;
  if not exists (
    select 1 from public.employer_members m
    where m.organization_id=p_organization_id
      and m.user_id=v_user_id and m.member_status='active'
  ) then
    raise exception 'Active company membership is required' using errcode='42501';
  end if;
  insert into public.employer_terms_acceptances
    (organization_id,user_id,terms_version,terms_text,acceptance_method)
  values (p_organization_id,v_user_id,v_terms_version,v_terms_text,'existing_company_reacceptance')
  on conflict (organization_id,user_id,terms_version)
  do update set accepted_at=now(),terms_text=excluded.terms_text,acceptance_method=excluded.acceptance_method
  returning id into v_acceptance_id;
  return v_acceptance_id;
end;
$$;
revoke all on function public.accept_employer_terms(uuid,boolean) from public, anon;
grant execute on function public.accept_employer_terms(uuid,boolean) to authenticated;

create or replace function public.enforce_employer_terms_before_job_write()
returns trigger
language plpgsql
security invoker
set search_path = public, auth, pg_temp
as $$
declare
  v_user_id uuid := auth.uid();
begin
  if v_user_id is null then
    return new;
  end if;
  if not exists (
    select 1 from public.employer_terms_acceptances a
    where a.organization_id=new.organization_id
      and a.user_id=v_user_id
      and a.terms_version='2026-12-03-v1'
  ) then
    raise exception 'Accept the current company declaration before creating or changing company jobs.'
      using errcode='42501';
  end if;
  return new;
end;
$$;

drop trigger if exists employer_jobs_require_current_terms on public.employer_jobs;
create trigger employer_jobs_require_current_terms
before insert or update on public.employer_jobs
for each row execute function public.enforce_employer_terms_before_job_write();

