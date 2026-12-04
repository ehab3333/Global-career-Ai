
create index if not exists admin_audit_logs_actor_user_id_idx
  on public.admin_audit_logs (actor_user_id);
create index if not exists admin_audit_logs_target_user_id_idx
  on public.admin_audit_logs (target_user_id);
create index if not exists job_listing_reports_reporter_user_id_idx
  on public.job_listing_reports (reporter_user_id);
create index if not exists job_listing_reports_reviewed_by_idx
  on public.job_listing_reports (reviewed_by);
create index if not exists job_moderation_audit_actor_user_id_idx
  on public.job_moderation_audit (actor_user_id);
create index if not exists job_moderation_audit_report_id_idx
  on public.job_moderation_audit (report_id);

