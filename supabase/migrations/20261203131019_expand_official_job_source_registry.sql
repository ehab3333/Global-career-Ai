alter table public.job_sources
  add column if not exists source_url text,
  add column if not exists country_code text,
  add column if not exists source_category text,
  add column if not exists sync_status text not null default 'not_connected',
  add column if not exists last_sync_at timestamptz,
  add column if not exists last_sync_count integer not null default 0,
  add column if not exists notes text;

insert into public.job_sources
  (name, source_type, terms_url, integration_method, is_enabled, source_url, country_code, source_category, sync_status, notes)
select v.name, v.source_type, v.terms_url, v.integration_method, false, v.source_url, v.country_code, v.source_category, 'discovery', v.notes
from (values
  ('Marriott Careers','company_careers',null,'Oracle Recruiting Cloud Candidate Experience public jobs endpoint','https://careers.marriott.com/jobs',null,'hospitality','Official global careers portal; public vacancies only; adapter and usage terms review required.'),
  ('Hilton Careers','company_careers',null,'Oracle Recruiting Cloud Candidate Experience public jobs endpoint','https://efet.fa.us2.oraclecloud.com/hcmUI/CandidateExperience/en/sites/CX_1009/jobs',null,'hospitality','Official Hilton career search portal; public vacancies only; adapter and usage terms review required.'),
  ('Accor Careers','company_careers',null,'Official Accor careers platform; connector discovery required','https://careers.accor.com/jobs',null,'hospitality','Official global careers portal; public vacancies visible across multiple countries and job families; ingestion method and reuse terms require review.'),
  ('Egypt Ministry of Labour - Egyptian Work Platform','government_jobs',null,'Official government portal; public feed/API discovery required','https://egywork.labour.gov.eg/', 'EG','government','Official Ministry of Labour platform; shows domestic and overseas opportunities; ingestion method and republication terms require review.'),
  ('Egypt Government Jobs Portal - CAOA','government_jobs',null,'Official government portal; public feed/API discovery required','https://jobs.caoa.gov.eg/Index.aspx','EG','government','Official Central Agency for Organization and Administration government vacancies portal.'),
  ('UK Find a Job','government_jobs',null,'Official GOV.UK job search service; API/feed access review required','https://www.gov.uk/find-a-job','GB','government','Official UK government job search portal for England, Scotland and Wales.'),
  ('Workforce Australia','government_jobs',null,'Official government job search service; API/feed access review required','https://www.workforceaustralia.gov.au/individuals/jobs/search','AU','government','Official Australian government employment service with broad occupational coverage.'),
  ('Germany Bundesagentur für Arbeit Jobsuche','government_jobs',null,'Official government job search service; API terms and access review required','https://www.arbeitsagentur.de/jobsuche/','DE','government','Federal Employment Agency job search portal; validate permitted programmatic access before ingestion.'),
  ('Singapore MyCareersFuture','government_jobs',null,'Official government career portal; API/feed access review required','https://www.mycareersfuture.gov.sg/','SG','government','Government job portal operated with GovTech Singapore.')
) as v(name,source_type,terms_url,integration_method,source_url,country_code,source_category,notes)
where not exists (select 1 from public.job_sources s where lower(s.name)=lower(v.name));
