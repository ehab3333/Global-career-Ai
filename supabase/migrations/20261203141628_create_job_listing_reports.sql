create table if not exists public.job_listing_reports (
  id uuid primary key default gen_random_uuid(),
  job_id uuid null references public.jobs(id) on delete set null,
  reporter_user_id uuid not null references auth.users(id) on delete cascade,
  reason text not null check (reason in ('fake_or_scam','broken_or_wrong_link','expired_or_filled','misleading_details','duplicate_listing','other')),
  details text null check (details is null or char_length(details) <= 2000),
  reported_job_title text not null check (char_length(reported_job_title) between 1 and 300),
  reported_company text null check (reported_company is null or char_length(reported_company) <= 300),
  reported_url text null check (reported_url is null or (char_length(reported_url) <= 2048 and reported_url ~ '^https?://')),
  status text not null default 'pending_review' check (status in ('pending_review','under_review','resolved','dismissed')),
  created_at timestamptz not null default now()
);
create index if not exists job_listing_reports_created_at_idx on public.job_listing_reports (created_at desc);
create index if not exists job_listing_reports_job_id_idx on public.job_listing_reports (job_id);
alter table public.job_listing_reports enable row level security;
create policy "Users can submit job listing reports" on public.job_listing_reports for insert to authenticated with check ((select auth.uid()) = reporter_user_id);
grant insert on table public.job_listing_reports to authenticated;
