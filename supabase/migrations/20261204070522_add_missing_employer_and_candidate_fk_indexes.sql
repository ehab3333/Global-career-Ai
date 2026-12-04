-- REVIEW DRAFT ONLY. Not an applied migration.
-- Advisor identified 13 foreign keys without covering indexes on 2026-12-04.
-- Review table size, existing indexes, and write workload before applying.
-- For large/high-traffic tables, plan CREATE INDEX CONCURRENTLY as a separately
-- executed operational step; do not run CONCURRENTLY inside a transaction.
-- These indexes are outside the recovered historical migration sequence.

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
