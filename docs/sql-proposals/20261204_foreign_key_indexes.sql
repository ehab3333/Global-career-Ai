-- APPLIED TO LIVE PRODUCTION on 2026-12-04 as migration
-- 20261204070522_add_missing_employer_and_candidate_fk_indexes.
-- Canonical migration source: supabase/migrations/20261204070522_add_missing_employer_and_candidate_fk_indexes.sql.
-- Tables were confirmed small (24-80 kB) before applying these ordinary transactional indexes.
-- Retained here as the review/proposal record; do not re-apply manually.

begin;

create index if not exists candidate_consents_candidate_user_id_idx
  on public.candidate_consents(candidate_user_id);

create index if not exists candidate_contact_requests_employer_job_id_idx
  on public.candidate_contact_requests(employer_job_id);

create index if not exists candidate_contact_requests_requested_by_idx
  on public.candidate_contact_requests(requested_by);

create index if not exists candidate_disclosure_audit_disclosed_by_idx
  on public.candidate_disclosure_audit(disclosed_by);

create index if not exists candidate_disclosure_audit_organization_id_idx
  on public.candidate_disclosure_audit(organization_id);

create index if not exists candidate_disclosure_audit_request_id_idx
  on public.candidate_disclosure_audit(request_id);

create index if not exists employer_complaint_audit_actor_user_id_idx
  on public.employer_complaint_audit(actor_user_id);

create index if not exists employer_complaints_employer_job_id_idx
  on public.employer_complaints(employer_job_id);

create index if not exists employer_complaints_reviewed_by_idx
  on public.employer_complaints(reviewed_by);

create index if not exists employer_jobs_created_by_idx
  on public.employer_jobs(created_by);

create index if not exists employer_organizations_created_by_idx
  on public.employer_organizations(created_by);

create index if not exists employer_review_audit_actor_user_id_idx
  on public.employer_review_audit(actor_user_id);

create index if not exists employer_terms_acceptances_user_id_idx
  on public.employer_terms_acceptances(user_id);

commit;
